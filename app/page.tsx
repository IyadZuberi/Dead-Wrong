"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { Blob } from "@/components/Blob";
import { supabase } from "@/lib/supabase";
import type { Hat } from "@/lib/types";

type Hall = { id: number; name: string; score: number; won: boolean };

const CAST: { color: string; hat: Hat; ghost?: boolean; x: string; y: string; size: number; d: number }[] = [
  { color: "#ee3453", hat: "crown", x: "3%", y: "78%", size: 110, d: 0 },
  { color: "#35e0ff", hat: "mug", x: "80%", y: "4%", size: 96, d: 0.6 },
  { color: "#8fa8ff", hat: "propeller", ghost: true, x: "88%", y: "74%", size: 120, d: 1.1 },
  { color: "#afea37", hat: "cone", x: "44%", y: "82%", size: 84, d: 0.3 },
];
const STEPS = [
  { n: "1", t: "Everyone bluffs", d: "A real tech fact shows up with a blank. Write a lie so good your friends (and the AI) believe it." },
  { n: "2", t: "Find the truth", d: "Vote for what's real. Fool people to race ahead, find the truth to bank points." },
  { n: "3", t: "Die. Haunt.", d: "Score nothing twice, or sit dead last three times, and you become a ghost who sabotages the living." },
];
const TICKER = ["Clippy would be embarrassed", "That lie has big Cybertruck-window energy", "Bard demo confidence, zero accuracy", "Pushed to prod on a Friday", "Juicero would squeeze harder", "404: believable lie not found"];

export default function Home() {
  const router = useRouter();
  const calm = useReducedMotion();
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [hosting, setHosting] = useState(false);
  const [seats, setSeats] = useState(8);
  const [rounds, setRounds] = useState(5);
  const [busy, setBusy] = useState(false);
  const [hall, setHall] = useState<Hall[]>([]);

  useEffect(() => {
    supabase.from("hall").select("id,name,score,won").order("score", { ascending: false }).limit(8).then(({ data }) => setHall((data as Hall[]) ?? []));
  }, []);

  function join(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[A-Z]{4}$/.test(code)) { setErr("Room codes are 4 letters."); return; }
    router.push(`/play?code=${code}`);
  }
  async function host() {
    setBusy(true); setErr("");
    const { data, error } = await supabase.rpc("create_room", { p_max: seats, p_rounds: rounds });
    if (error || !data) { setErr("Couldn't create a room. Try again."); setBusy(false); return; }
    localStorage.setItem(`dw-host-${data.code}`, data.host_token);
    router.push(`/host/${data.code}`);
  }

  return (
    <main className="stage" data-theme="menu">
      {/* HERO */}
      <section className="relative mx-auto grid min-h-dvh max-w-6xl items-center gap-10 px-6 py-12 lg:grid-cols-[1.25fr_1fr]">
        {CAST.map((c, i) => (
          <motion.div key={i} aria-hidden className="pointer-events-none absolute hidden lg:block" style={{ left: c.x, top: c.y }}
            animate={calm ? undefined : { y: [0, -14, 0], rotate: [-4, 4, -4] }} transition={{ duration: 4 + i, repeat: Infinity, ease: "easeInOut", delay: c.d }}>
            <Blob color={c.color} hat={c.hat} ghost={c.ghost} size={c.size} />
          </motion.div>
        ))}
        <div className="relative z-10 space-y-6">
          <p className="badge text-sm tracking-[.3em]">THE PARTY GAME FOR PEOPLE WHO LIVE ON TECH TWITTER</p>
          <h1 className="text-[clamp(4rem,14vw,10rem)] font-extrabold uppercase leading-[.82] tracking-tight" style={{ transform: "rotate(-4deg)", textShadow: "0 7px 0 var(--ink)" }}>
            Dead<br /><span style={{ color: "var(--lime)" }}>Wrong</span>
          </h1>
          <p className="max-w-xl text-xl font-semibold sm:text-2xl">Bluff your friends with fake tech facts. Wrong answers kill you. The dead haunt the living.</p>
          <p className="max-w-xl opacity-90">No app. One screen for the room, everyone else plays on their phone. 4–8 players, AI joins in.</p>
        </div>

        <div className="relative z-10 space-y-5">
          <form onSubmit={join} className="card space-y-3 p-6" aria-label="Join a game">
            <label htmlFor="code" className="block text-sm tracking-[.25em]">HAVE A ROOM CODE?</label>
            <input id="code" value={code} onChange={(e) => { setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4)); setErr(""); }} autoCapitalize="characters" autoComplete="off" placeholder="ABCD" inputMode="text"
              className="w-full rounded-xl bg-[var(--paper)] px-4 py-4 text-center text-5xl font-extrabold uppercase tracking-[.3em] text-[var(--ink)] placeholder:opacity-25" />
            <button className="btn w-full py-4 text-2xl">Join game</button>
            {err && <p role="alert" className="badge">{err}</p>}
          </form>

          {!hosting ? (
            <button className="btn w-full py-4 text-2xl" onClick={() => setHosting(true)}>Host a game on this screen</button>
          ) : (
            <form className="card space-y-4 p-5" onSubmit={(e) => { e.preventDefault(); void host(); }}>
              <fieldset><legend className="mb-2 text-sm tracking-[.25em]">SEATS</legend>
                <div className="flex flex-wrap gap-2">{[4, 5, 6, 7, 8].map((n) => <button type="button" key={n} aria-pressed={seats === n} className="btn px-5 py-2 text-xl" style={seats === n ? { background: "var(--mint)", color: "var(--ink)" } : undefined} onClick={() => setSeats(n)}>{n}</button>)}</div></fieldset>
              <fieldset><legend className="mb-2 text-sm tracking-[.25em]">ROUNDS</legend>
                <div className="flex flex-wrap gap-2">{[3, 5, 7].map((n) => <button type="button" key={n} aria-pressed={rounds === n} className="btn px-5 py-2 text-xl" style={rounds === n ? { background: "var(--mint)", color: "var(--ink)" } : undefined} onClick={() => setRounds(n)}>{n}</button>)}</div></fieldset>
              <div className="flex gap-3"><button className="btn flex-1 py-3 text-xl" disabled={busy}>{busy ? "Creating…" : "Create room"}</button><button type="button" className="btn px-5 py-3 text-xl" onClick={() => setHosting(false)}>Back</button></div>
            </form>
          )}
        </div>
      </section>

      {/* TICKER */}
      <div className="overflow-hidden bg-[var(--ink)] py-3" aria-hidden>
        <motion.div className="flex w-max gap-12 whitespace-nowrap text-lg uppercase tracking-widest" animate={calm ? undefined : { x: ["0%", "-50%"] }} transition={{ duration: 28, repeat: Infinity, ease: "linear" }}>
          {[...TICKER, ...TICKER, ...TICKER, ...TICKER].map((t, i) => <span key={i} className="mint">★ {t}</span>)}
        </motion.div>
      </div>

      {/* HOW IT WORKS */}
      <section className="mx-auto max-w-6xl px-6 py-20" aria-labelledby="how">
        <h2 id="how" className="text-5xl font-extrabold uppercase" style={{ transform: "rotate(-2deg)", textShadow: "0 5px 0 rgba(12,13,8,.5)" }}>How it works</h2>
        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <motion.li key={s.n} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1, duration: 0.4 }}
              className="strip p-7" style={{ transform: `rotate(${i === 1 ? 1.5 : -1.2}deg)` }}>
              <span className="mint text-6xl font-extrabold">{s.n}</span>
              <h3 className="mt-2 text-3xl font-extrabold">{s.t}</h3>
              <p className="mt-2 text-lg font-semibold normal-case opacity-90">{s.d}</p>
            </motion.li>
          ))}
        </ol>
      </section>

      {/* HALL OF FAME */}
      <section className="mx-auto max-w-3xl px-6 pb-20" aria-labelledby="hof">
        <div className="card p-7">
          <h2 id="hof" className="text-3xl font-extrabold uppercase">Hall of fame</h2>
          {hall.length === 0 ? <p className="mt-3 opacity-80">No finished games yet. Be the first name up here.</p> : (
            <ol className="mt-4 space-y-2">{hall.map((h, i) => (
              <li key={h.id} className="flex items-center gap-3 text-xl"><span className="w-6 opacity-70">{i + 1}</span><span className="flex-1 truncate">{h.name}{h.won && " 👑"}</span><span className="mint tabular-nums">{h.score}</span></li>
            ))}</ol>
          )}
        </div>
      </section>
      <footer className="pb-10 text-center text-sm opacity-70">Dead Wrong · built for Supabase Builder Day London</footer>
    </main>
  );
}
