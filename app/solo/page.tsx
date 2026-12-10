"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Track } from "@/components/Track";
import { Blob } from "@/components/Blob";
import { supabase, type Question } from "@/lib/supabase";
import { FINISH, HAUNTS, ROUND_SECONDS, gain, makeRacers, rand, roast, shuffle, speak, type Haunt, type Racer } from "@/lib/game";

type Phase = "loading" | "ready" | "question" | "reveal" | "over";
const LETTERS = ["A", "B", "C", "D"];
const TILT = [-1.6, 1.2, -0.8, 1.8];

export default function Solo() {
  const [phase, setPhase] = useState<Phase>("loading");
  const [error, setError] = useState("");
  const [qs, setQs] = useState<Question[]>([]);
  const [qi, setQi] = useState(0);
  const [racers, setRacers] = useState<Racer[]>([]);
  const [order, setOrder] = useState([0, 1, 2, 3]); // display slot -> option index
  const [picked, setPicked] = useState<number | null>(null);
  const [correct, setCorrect] = useState<number | null>(null);
  const [left, setLeft] = useState(ROUND_SECONDS);
  const [haunt, setHaunt] = useState<Haunt | null>(null);
  const [bubble, setBubble] = useState("");
  const [energy, setEnergy] = useState(3);
  const [sound, setSound] = useState(false);
  const [calm, setCalm] = useState(false);
  const [placement, setPlacement] = useState(0);
  const start = useRef(0);
  const botPlan = useRef<Record<string, { ok: boolean; t: number }>>({});
  const forced = useRef<Set<string>>(new Set());
  const racersRef = useRef<Racer[]>([]);
  useEffect(() => { racersRef.current = racers; });
  const say = useCallback((t: string) => { if (sound) speak(t); }, [sound]);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from("questions").select("id,category,text,options");
    if (error || !data?.length) { setError(error?.message ?? "No questions found"); return; }
    setQs(shuffle(data as Question[]).slice(0, 10)); setQi(0); setRacers(makeRacers("YOU")); setEnergy(3); setBubble("");
    setPhase("ready");
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch
  useEffect(() => { void load(); }, [load]);
  const retry = () => { setPhase("loading"); setError(""); void load(); };

  const me = racers.find((r) => r.you);
  const ghostMode = !!me?.ghost;
  const q = qs[qi];

  const beginQuestion = useCallback(() => {
    forced.current = new Set();
    const live = racersRef.current.filter((r) => !r.ghost && !r.you);
    botPlan.current = Object.fromEntries(live.map((b) => [b.id, { ok: Math.random() < 0.45 + (b.name.length % 5) * 0.07, t: 2 + Math.random() * 10 }]));
    const deadBots = racersRef.current.some((r) => r.ghost && !r.you);
    const youLive = !racersRef.current.find((r) => r.you)?.ghost;
    const h = youLive && deadBots && Math.random() < 0.7 ? HAUNTS[rand(HAUNTS.length)].kind : null;
    setHaunt(h);
    setOrder(h === "scramble" ? shuffle([0, 1, 2, 3]) : [0, 1, 2, 3]);
    setPicked(null); setCorrect(null); setLeft(ROUND_SECONDS); setBubble("");
    start.current = performance.now();
    setPhase("question");
  }, []);

  // countdown
  useEffect(() => {
    if (phase !== "question") return;
    const id = setInterval(() => {
      const l = ROUND_SECONDS - (performance.now() - start.current) / 1000;
      setLeft(Math.max(0, l));
      if (l <= 0) revealRef.current(null);
    }, 100);
    return () => clearInterval(id);
  }, [phase]);

  const revealRef = useRef<(c: number | null) => void>(() => {});
  const reveal = useCallback(async (choice: number | null) => {
    if (phase !== "question") return;
    const used = Math.min(ROUND_SECONDS, (performance.now() - start.current) / 1000);
    setPhase("reveal"); setPicked(choice);
    const { data } = await supabase.rpc("check_answer", { qid: q.id, choice: choice ?? 0 });
    const right = typeof data === "number" ? data : 0;
    setCorrect(right);
    const youOk = choice !== null && choice === right;
    let youDied = false, bubbleText = "";
    const next = racersRef.current.map((r) => {
      if (r.ghost) return r;
      const plan = botPlan.current[r.id];
      const ok = r.you ? youOk : !!plan?.ok && !forced.current.has(r.id);
      const t = r.you ? used : plan?.t ?? 10;
      if (ok) return { ...r, progress: r.progress + gain(t) };
      const strikes = r.strikes + 1;
      const ghost = strikes >= 3;
      if (r.you && ghost) { youDied = true; bubbleText = roast(choice === null); }
      else if (ghost && !bubbleText) bubbleText = `${r.name} is dead. ${roast(false)}`;
      return { ...r, progress: Math.max(0, r.progress - 2), strikes, ghost };
    });
    setRacers(next);
    if (bubbleText) { setBubble(bubbleText); say(bubbleText); }
    setEnergy((e) => Math.min(3, e + 1));
    const winner = next.find((r) => r.progress >= FINISH && !r.ghost);
    const living = next.filter((r) => !r.ghost);
    const lastQ = qi + 1 >= qs.length;
    if (winner || living.length === 0 || lastQ || (youDied && living.length === 0)) {
      const rank = [...next].sort((a, b) => b.progress - a.progress).findIndex((r) => r.you) + 1;
      setPlacement(rank);
      supabase.from("runs").insert({ mode: "solo", placement: Math.min(6, Math.max(1, rank)), died: !!next.find((r) => r.you)?.ghost }).then(() => {});
      setTimeout(() => setPhase("over"), 2800);
    }
  }, [phase, q, qi, qs.length, say]);

  // eslint-disable-next-line react-hooks/immutability -- latest-callback ref for the timer
  useEffect(() => { revealRef.current = reveal; }, [reveal]);

  const nextQ = () => { setQi((i) => i + 1); beginQuestion(); };

  const cast = (kind: Haunt) => {
    if (energy < 1 || phase !== "question") return;
    const targets = racersRef.current.filter((r) => !r.ghost && !r.you && !forced.current.has(r.id));
    if (!targets.length) return;
    const t = targets[rand(targets.length)];
    forced.current.add(t.id);
    setEnergy((e) => e - 1);
    setBubble(`You ${kind.replace("_", " ")}ed ${t.name}. They won't know what hit them.`);
  };

  const resolved = phase === "reveal" || phase === "over";
  const ring = useMemo(() => 2 * Math.PI * 30, []);
  const urgent = left <= 3;
  const theme = ghostMode ? "ghost" : phase === "reveal" ? (picked === correct ? "reveal" : "death") : "prompt";

  return (
    <main className={`stage ${calm ? "reduce-motion" : ""} ${haunt === "flip" && phase === "question" ? "haunt-flip" : ""}`} data-theme={theme}>
      <div className="mx-auto max-w-6xl px-4 py-5 sm:px-8">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="badge text-sm tracking-widest">DEAD WRONG · SOLO</Link>
          <div className="flex items-center gap-3 text-sm">
            <button className="btn px-4 py-2" aria-pressed={sound} onClick={() => { setSound(!sound); if (!sound) speak("Sound on. Try not to die."); }}>{sound ? "Sound on" : "Enable sound"}</button>
            <button className="btn px-4 py-2" aria-pressed={calm} onClick={() => setCalm(!calm)}>{calm ? "Motion off" : "Reduce motion"}</button>
          </div>
        </header>

        <div className="mt-5"><Track racers={racers} /></div>

        <div className="mt-3 flex flex-wrap items-center gap-3" aria-label="Your status">
          {me && <><Blob color={me.color} hat={me.hat} ghost={me.ghost} size={44} />
          <span className="text-lg" aria-label={`${me.strikes} of 3 strikes`}>{[0, 1, 2].map((i) => <span key={i} aria-hidden>{i < me.strikes ? "💀" : "▫️"}</span>)}</span>
          {ghostMode && <span className="badge">GHOST · energy {energy}/3</span>}</>}
          <span className="ml-auto text-sm opacity-90">Q{Math.min(qi + 1, qs.length)}/{qs.length}</span>
        </div>

        {phase === "loading" && !error && <p className="mt-10 text-3xl">Summoning questions…</p>}
        {error && <div role="alert" className="mt-10 card p-6"><p className="text-xl">Couldn’t load questions: {error}</p><button className="btn mt-4 px-6 py-3" onClick={retry}>Retry</button></div>}

        {phase === "ready" && (
          <div className="mt-10 card p-8">
            <h2 className="text-4xl font-extrabold uppercase">You vs 5 bots</h2>
            <p className="mt-2 text-lg">Answer fast to race ahead. Three strikes and you’re a ghost. Cross the finish first.</p>
            <button className="btn mt-6 px-10 py-5 text-3xl" onClick={beginQuestion}>Start race</button>
          </div>
        )}

        {(phase === "question" || phase === "reveal") && q && (
          <section className="mt-8" aria-live="polite">
            <p className="badge mb-3 text-sm tracking-widest">{q.category.toUpperCase()}</p>
            <div className="flex items-start gap-5">
              <h2 className="flex-1 text-[clamp(1.8rem,5vw,3.6rem)] font-extrabold leading-[1.05]" style={{ transform: "rotate(-2.5deg)", transformOrigin: "left top", textShadow: "0 4px 0 rgba(12,13,8,.55)" }}>{q.text}</h2>
              <svg width="76" height="76" viewBox="0 0 76 76" role="timer" aria-label={`${Math.ceil(haunt === "fake_timer" ? left * 0.4 : left)} seconds left`}>
                <circle cx="38" cy="38" r="30" fill="none" stroke="rgba(12,13,8,.6)" strokeWidth="9" />
                <circle cx="38" cy="38" r="30" fill="none" stroke={urgent ? "var(--danger)" : "var(--paper)"} strokeWidth="9" strokeLinecap="round" strokeDasharray={ring} strokeDashoffset={ring * (1 - (haunt === "fake_timer" ? Math.min(1, (left / ROUND_SECONDS) * 0.4) : left / ROUND_SECONDS))} transform="rotate(-90 38 38)" />
                <text x="38" y="46" textAnchor="middle" fontSize="24" fontWeight="800" fill="#fffffc">{Math.ceil(haunt === "fake_timer" ? left * 0.4 : left)}</text>
              </svg>
            </div>
            {haunt && phase === "question" && <p role="status" className="badge mt-3 text-sm">👻 a ghost is haunting you: {haunt.replace("_", " ")}</p>}

            <div className={`mt-6 grid gap-5 sm:grid-cols-2 ${haunt === "blur" && phase === "question" ? "haunt-blur" : ""} ${resolved && picked !== null && picked !== correct ? "shake" : ""}`}>
              <AnimatePresence>
                {order.map((optIdx, slot) => {
                  const isRight = resolved && correct === optIdx;
                  const isWrongPick = resolved && picked === optIdx && correct !== optIdx;
                  return (
                    <motion.button key={`${qi}-${optIdx}`} initial={{ opacity: 0, scale: 0.8, rotate: TILT[slot] * 3 }} animate={{ opacity: resolved && !isRight && !isWrongPick ? 0.45 : 1, scale: isRight ? 1.05 : 1, rotate: TILT[slot] }} transition={{ type: "spring", stiffness: 300, damping: 18, delay: slot * 0.06 }}
                      className="btn flex min-h-20 items-center gap-4 px-6 py-4 text-left text-xl sm:text-2xl" style={{ background: isRight ? "var(--mint)" : isWrongPick ? "var(--danger)" : undefined, color: isRight ? "var(--ink)" : undefined }}
                      disabled={phase !== "question" || ghostMode} onClick={() => reveal(optIdx)} aria-label={`${LETTERS[slot]}: ${q.options[optIdx]}`}>
                      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[var(--paper)] text-2xl text-[var(--ink)]">{LETTERS[slot]}</span>
                      <span>{q.options[optIdx]}</span>
                    </motion.button>
                  );
                })}
              </AnimatePresence>
            </div>

            {ghostMode && phase === "question" && (
              <div className="mt-6">
                <p className="mb-2 text-lg">You’re a ghost. Haunt a bot (1 energy each):</p>
                <div className="flex flex-wrap gap-3">{HAUNTS.map((h) => <button key={h.kind} className="btn px-5 py-3" disabled={energy < 1} onClick={() => cast(h.kind)} title={h.blurb}>{h.label}</button>)}</div>
              </div>
            )}

            <AnimatePresence>
              {bubble && <motion.div initial={{ y: 40, opacity: 0, rotate: -3 }} animate={{ y: 0, opacity: 1, rotate: -1 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 300, damping: 18 }} className="strip mt-6 px-8 py-5 text-xl sm:text-2xl" role="status"><span className="mint">{bubble}</span></motion.div>}
            </AnimatePresence>

            {phase === "reveal" && qi + 1 < qs.length && !racers.some((r) => r.progress >= FINISH) && (
              <button className="btn mt-6 px-8 py-4 text-2xl" onClick={nextQ} autoFocus>Next question</button>
            )}
          </section>
        )}

        {phase === "over" && (
          <div className="mt-10 card p-8" role="status">
            <h2 className="text-5xl font-extrabold uppercase">{placement === 1 ? "You win!" : ghostMode ? "You died." : "Race over"}</h2>
            <p className="mt-2 text-2xl">You finished <span className="mint">#{placement}</span> of 6.</p>
            <div className="mt-6 flex flex-wrap gap-4"><button className="btn px-8 py-4 text-2xl" onClick={retry}>Race again</button><Link href="/" className="btn px-8 py-4 text-2xl">Home</Link></div>
          </div>
        )}
      </div>
    </main>
  );
}
