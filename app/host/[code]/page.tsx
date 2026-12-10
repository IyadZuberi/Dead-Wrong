"use client";
import { Suspense, use, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import { supabase } from "@/lib/supabase";
import { useGame } from "@/lib/useGame";
import { FORMAT_HINT, LETTERS } from "@/lib/game";
import type { GameEvent, GameState, Player, RevealItem } from "@/lib/types";
import { Track } from "@/components/Track";
import { Avatar, PhotosContext } from "@/components/Avatar";
import { Badge, Prompt, RoomBadge, Ribbon, Sticker } from "@/components/ui";

const noop = () => () => {};
const THEME = { lobby: "menu", writing: "prompt", voting: "prompt", reveal: "reveal", scoreboard: "death", finished: "menu" } as const;

/** Narrator: ElevenLabs via /api/tts, falling back to browser speech. Needs one click to unlock audio. */
function useNarrator(code: string, hostToken: string) {
  const [on, setOn] = useState(false);
  const onRef = useRef(false);
  const queue = useRef<string[]>([]);
  const playing = useRef(false);
  useEffect(() => { onRef.current = on; }, [on]);

  const speakOne = useCallback(async (text: string) => {
    try {
      const r = await fetch("/api/tts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code, hostToken, text }) });
      if (r.ok) {
        const url = URL.createObjectURL(await r.blob());
        await new Promise<void>((res) => { const a = new Audio(url); a.onended = () => res(); a.onerror = () => res(); a.play().catch(() => res()); });
        URL.revokeObjectURL(url);
        return;
      }
    } catch { /* fall through to browser speech */ }
    if ("speechSynthesis" in window) {
      await new Promise<void>((res) => { const u = new SpeechSynthesisUtterance(text); u.rate = 1.05; u.pitch = 0.8; u.onend = () => res(); u.onerror = () => res(); setTimeout(res, 8000); window.speechSynthesis.speak(u); });
    }
  }, [code, hostToken]);

  const say = useCallback((text: string) => {
    if (!onRef.current) return;
    queue.current.push(text);
    if (playing.current) return;
    playing.current = true;
    void (async () => { while (queue.current.length) await speakOne(queue.current.shift()!); playing.current = false; })();
  }, [speakOne]);
  return { on, setOn, say };
}

export default function Page({ params }: { params: Promise<{ code: string }> }) {
  return <Suspense fallback={<Centered>Loading room…</Centered>}><Host params={params} /></Suspense>;
}

function Host({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const router = useRouter();
  const hostToken = useSyncExternalStore(noop, () => localStorage.getItem(`dw-host-${code}`) ?? "", () => "");
  const origin = useSyncExternalStore(noop, () => location.origin, () => "");
  const { state, missing, now, photos } = useGame(code, { hostToken });
  const { on, setOn, say } = useNarrator(code, hostToken);
  const [banner, setBanner] = useState<GameEvent | null>(null);
  const seen = useRef<number | null>(null);
  const aiKey = useRef("");
  const [, force] = useState(0);

  // 10 Hz clock for the ribbon
  useEffect(() => { const id = setInterval(() => force((n) => n + 1), 200); return () => clearInterval(id); }, []);

  // AI agent players: write lies / cast votes server-side so the truth never reaches this browser.
  useEffect(() => {
    if (!state || !hostToken) return;
    const { phase, round } = state.room;
    if (phase !== "writing" && phase !== "voting") return;
    const key = `${round}:${phase}`;
    if (aiKey.current === key) return;
    aiKey.current = key;
    void fetch(phase === "writing" ? "/api/ai/lies" : "/api/ai/votes", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code, hostToken }) }).catch(() => {});
  }, [state, hostToken, code]);

  // react to new game events: banners, narration, AI roasts
  const events = state?.events;
  const players = state?.players;
  useEffect(() => {
    if (!events || !players) return;
    const maxId = events.reduce((m, e) => Math.max(m, e.id), 0);
    if (seen.current === null) { seen.current = maxId; return; }
    const fresh = events.filter((e) => e.id > (seen.current ?? 0)).sort((a, b) => a.id - b.id);
    if (!fresh.length) return;
    seen.current = maxId;
    for (const e of fresh) {
      setBanner(e);
      if (e.kind !== "haunt") say(e.text);
      if (e.kind === "death" || e.kind === "trap") {
        const p = players.find((x) => x.id === e.player_id);
        if (p) void fetch("/api/roast", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code, hostToken, playerId: p.id, name: p.name, reason: e.text }) }).catch(() => {});
      }
    }
  }, [events, players, say, code, hostToken]);
  useEffect(() => { if (!banner) return; const id = setTimeout(() => setBanner(null), 7000); return () => clearTimeout(id); }, [banner]);

  if (missing) return <Centered>Room {code} not found. <button className="btn ml-3 px-5 py-2" onClick={() => router.push("/")}>Home</button></Centered>;
  if (!state) return <Centered>Loading room…</Centered>;
  if (!state.is_host) return <Centered>This screen isn’t the host of room {code}. <button className="btn ml-3 px-5 py-2" onClick={() => router.push("/")}>Home</button></Centered>;

  const { room } = state;
  const humans = state.players.filter((p) => !p.is_bot);
  const remaining = room.deadline ? Math.max(0, (Date.parse(room.deadline) - now()) / 1000) : 0;
  const total = room.phase_secs || 30;

  return (
    <PhotosContext.Provider value={photos}>
    <main className="stage" data-theme={THEME[room.phase]}>
      <div className="mx-auto flex min-h-dvh max-w-7xl flex-col gap-5 px-6 py-5">
        <header className="flex items-start justify-between gap-4">
          <RoomBadge code={code} count={humans.length} />
          <div className="flex items-center gap-3">
            {room.phase !== "lobby" && room.phase !== "finished" && <Badge>ROUND {room.round}/{room.rounds}</Badge>}
            <button className="btn px-4 py-2 text-sm" aria-pressed={on} onClick={() => { setOn(!on); }}>{on ? "🔊 Narrator on" : "🔇 Enable narrator"}</button>
            {(room.phase === "reveal" || room.phase === "scoreboard") && <button className="btn px-5 py-2 text-sm" onClick={() => void supabase.rpc("host_next", { p_code: code, p_host: hostToken })}>Skip ▶</button>}
          </div>
        </header>

        <div className="flex-1">
          {room.phase === "lobby" && <Lobby state={state} code={code} origin={origin} hostToken={hostToken} unlock={() => setOn(true)} />}
          {room.phase === "writing" && state.prompt && <Writing state={state} remaining={remaining} total={total} />}
          {room.phase === "voting" && state.prompt && <Voting state={state} remaining={remaining} total={total} />}
          {room.phase === "reveal" && <Reveal key={room.round} state={state} />}
          {room.phase === "scoreboard" && <Scoreboard state={state} />}
          {room.phase === "finished" && <Finished state={state} onAgain={() => router.push("/")} />}
        </div>

        <AnimatePresence>
          {banner && (
            <motion.div key={banner.id} initial={{ y: 60, opacity: 0, rotate: -2 }} animate={{ y: 0, opacity: 1, rotate: -1 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 300, damping: 20 }}
              role="status" className="strip fixed inset-x-6 bottom-5 z-10 mx-auto max-w-4xl px-8 py-5 text-center text-2xl sm:text-3xl">
              <span className="mr-3">{banner.kind === "death" ? "💀" : banner.kind === "haunt" ? "👻" : banner.kind === "trap" ? "💥" : banner.kind === "winner" ? "👑" : "🎤"}</span>
              <span className={banner.kind === "roast" ? "mint" : ""}>{banner.text}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
    </PhotosContext.Provider>
  );
}

function PromptView({ state, small }: { state: GameState; small?: boolean }) {
  const photos = useContext(PhotosContext);
  const f = state.room.format;
  const owner = state.players.find((p) => p.id === state.room.caption_player)?.name;
  return <Prompt prompt={state.prompt!} format={f === "bluff" ? undefined : f} photo={state.room.caption_player ? photos[state.room.caption_player] : undefined} owner={owner} small={small} />;
}

function Centered({ children }: { children: React.ReactNode }) {
  return <main className="stage grid place-items-center p-8" data-theme="menu"><p className="card p-8 text-2xl">{children}</p></main>;
}

function Lobby({ state, code, origin, hostToken, unlock }: { state: GameState; code: string; origin: string; hostToken: string; unlock: () => void }) {
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const humans = state.players.filter((p) => !p.is_bot);
  const seats = state.room.max_players;
  const url = `${origin}/play?code=${code}`;
  async function start() {
    setBusy(true); setErr(""); unlock();
    const { error } = await supabase.rpc("start_game", { p_code: code, p_host: hostToken });
    if (error) setErr(error.message.includes("need_players") ? "Need at least 2 players." : "Couldn't start. Try again.");
    setBusy(false);
  }
  return (
    <div className="grid items-center gap-10 lg:grid-cols-[auto_1fr]">
      <section className="card flex flex-col items-center gap-4 p-7" aria-label="Join instructions">
        <p className="text-xl">Scan to join, or go to</p>
        <p className="text-2xl font-extrabold">{origin.replace(/^https?:\/\//, "")}/play</p>
        <div className="rounded-2xl bg-[var(--paper)] p-4">{origin && <QRCodeSVG value={url} size={220} level="M" />}</div>
        <p className="text-lg opacity-80">Room code</p>
        <p className="text-7xl font-extrabold tracking-[.2em]">{code}</p>
      </section>
      <section>
        <h1 className="text-[clamp(2.4rem,6vw,5rem)] font-extrabold uppercase leading-[.9]" style={{ transform: "rotate(-3deg)", textShadow: "0 5px 0 rgba(12,13,8,.5)" }}>Who&apos;s lying<br />tonight?</h1>
        <ul className="mt-8 grid grid-cols-2 gap-5 sm:grid-cols-4" aria-label="Players">
          {Array.from({ length: seats }, (_, i) => {
            const p = humans[i];
            const aiSeat = i === seats - 1;
            return (
              <li key={i} className="flex flex-col items-center gap-1">
                {p ? <Sticker p={{ ...p, status: "alive" }} size={84} /> : (
                  <div className="grid size-[84px] place-items-center rounded-[42%_58%_55%_45%] bg-[var(--paper)] text-3xl font-extrabold text-[var(--ink)]/50" aria-label={aiSeat ? "AI seat" : `Empty seat ${i + 1}`}>{aiSeat ? "AI" : i + 1}</div>
                )}
              </li>
            );
          })}
        </ul>
        <p className="mt-5 text-lg opacity-90">{seats} seats · {state.room.rounds} rounds · AI players fill up to at least 4. Fall behind and you become a ghost.</p>
        <div className="mt-5 flex items-center gap-4">
          <button className="btn px-10 py-5 text-3xl" disabled={humans.length < 2 || busy} onClick={start}>{humans.length < 2 ? `Need ${2 - humans.length} more…` : "Start game"}</button>
          {err && <span role="alert" className="badge">{err}</span>}
        </div>
      </section>
    </div>
  );
}

function Stickers({ players, flag }: { players: Player[]; flag: "wrote" | "voted" }) {
  return (
    <ul className="flex flex-wrap items-end justify-center gap-4" aria-label="Player status">
      {players.map((p) => <li key={p.id}><Sticker p={p} size={60} done={p.status === "ghost" ? undefined : p[flag]} /></li>)}
    </ul>
  );
}

function Writing({ state, remaining, total }: { state: GameState; remaining: number; total: number }) {
  const alive = state.players.filter((p) => p.status === "alive");
  const ghosts = state.players.filter((p) => p.status === "ghost");
  return (
    <div className="flex h-full flex-col justify-between gap-8">
      <PromptView state={state} />
      <div className="space-y-5">
        <p className="text-center text-3xl font-extrabold uppercase tracking-[.25em]" style={{ transform: "rotate(-1.5deg)" }}>{FORMAT_HINT[state.room.format]}</p>
        <Ribbon remaining={remaining} total={total} />
        <Stickers players={alive} flag="wrote" />
        {ghosts.length > 0 && <p className="text-center text-lg opacity-90">👻 {ghosts.map((g) => g.name).join(", ")} {ghosts.length > 1 ? "are" : "is"} haunting the living</p>}
      </div>
    </div>
  );
}

function Voting({ state, remaining, total }: { state: GameState; remaining: number; total: number }) {
  const alive = state.players.filter((p) => p.status === "alive");
  const opts = state.options ?? [];
  return (
    <div className="flex h-full flex-col gap-6">
      <PromptView state={state} small />
      <p className="text-center text-3xl font-extrabold uppercase tracking-[.25em]" style={{ transform: "rotate(1deg)" }}>{state.room.format === "caption" ? "Vote the funniest!" : state.room.format === "fake" ? "Real or fake?" : "Pick the truth!"}</p>
      <ul className="mx-auto grid w-full max-w-5xl gap-4 sm:grid-cols-2" aria-label="Answers">
        {opts.map((o, i) => (
          <motion.li key={o.id} initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1, rotate: i % 2 ? 1.3 : -1.3 }} transition={{ type: "spring", stiffness: 300, damping: 18, delay: i * 0.06 }}
            className="strip flex items-center gap-4 px-7 py-5 text-[clamp(1.2rem,2.6vw,2rem)] font-extrabold">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--paper)] text-xl text-[var(--ink)]">{state.room.format === "fake" ? (o.text === "REAL" ? "✅" : "❌") : LETTERS[i]}</span>{o.text}
          </motion.li>
        ))}
      </ul>
      <Ribbon remaining={remaining} total={total} />
      <Stickers players={alive} flag="voted" />
    </div>
  );
}

function Reveal({ state }: { state: GameState }) {
  const fmt = state.room.format;
  const rev = (state.reveal ?? []).filter((r) => fmt !== "fake" || r.kind === "truth");
  const [step, setStep] = useState(0);
  useEffect(() => { const id = setInterval(() => setStep((s) => s + 1), 3800); return () => clearInterval(id); }, []);
  const done = step >= rev.length;
  const item: RevealItem | undefined = rev[Math.min(step, rev.length - 1)];
  const byId = Object.fromEntries(state.players.map((p) => [p.id, p]));
  return (
    <div className="flex h-full flex-col gap-6">
      <div className="opacity-40"><PromptView state={state} small /></div>
      {!done && item && (
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} className="mx-auto flex w-full max-w-4xl flex-col items-center gap-5">
            {item.kind === "lie" ? (
              <>
                {item.author_id && byId[item.author_id] && <motion.div initial={{ y: 40 }} animate={{ y: 0 }} transition={{ duration: 0.35 }}><Avatar id={item.author_id} color={byId[item.author_id].color} hat={byId[item.author_id].hat} size={110} ghost={byId[item.author_id].status === "ghost"} /></motion.div>}
                <div className="strip w-full px-8 py-8 text-center text-[clamp(2rem,6vw,4.5rem)] font-extrabold leading-none">{item.text}</div>
                <p className="mint text-3xl font-extrabold">{item.author}&apos;s {fmt === "caption" ? `caption · ${item.fooled.length} vote${item.fooled.length === 1 ? "" : "s"}` : "lie"}</p>
                <ul className="flex flex-wrap justify-center gap-3" aria-label="Fooled">{item.fooled.map((f, i) => byId[f.id] && <motion.li key={f.id} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2 * (i + 1), type: "spring", stiffness: 300, damping: 18 }}><Sticker p={byId[f.id]} size={56} /></motion.li>)}</ul>
                {item.fooled.length === 0 && <p className="text-xl opacity-80">{fmt === "caption" ? "Crickets." : "Nobody fell for it."}</p>}
              </>
            ) : (
              <>
                <p className="mint text-3xl font-extrabold uppercase tracking-[.3em]">{fmt === "fake" ? "The verdict" : "The truth"}</p>
                <div className="strip w-full px-8 py-8 text-center text-[clamp(2.2rem,7vw,5.5rem)] font-extrabold leading-none">{item.text}</div>
                <ul className="flex flex-wrap justify-center gap-3" aria-label="Found the truth">{item.found.map((f, i) => byId[f.id] && <motion.li key={f.id} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2 * (i + 1), type: "spring", stiffness: 300, damping: 18 }}><Sticker p={byId[f.id]} size={56} /></motion.li>)}</ul>
                {item.found.length === 0 && <p className="text-xl opacity-80">Nobody got it. Brutal.</p>}
                {state.prompt?.note && <p className="max-w-2xl text-center text-xl font-semibold opacity-90">{state.prompt.note}</p>}
              </>
            )}
          </motion.div>
        </AnimatePresence>
      )}
      {done && <Gains state={state} />}
    </div>
  );
}

function Gains({ state }: { state: GameState }) {
  const res = state.results ?? [];
  const rows = res.map((r) => ({ r, p: state.players.find((p) => p.id === r.player_id)! })).filter((x) => x.p).sort((a, b) => b.r.gain - a.r.gain);
  return (
    <motion.ul initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="card mx-auto w-full max-w-2xl space-y-2 p-6" aria-label="Round points">
      {rows.map(({ r, p }) => (
        <li key={p.id} className="flex items-center gap-3 text-2xl"><Avatar id={p.id} color={p.color} hat={p.hat} size={40} /><span className="flex-1 truncate">{p.name}</span>
          <span className="text-base opacity-70">{r.found_truth ? (state.room.format === "fake" ? "called it " : "found the truth ") : ""}{r.fooled ? (state.room.format === "caption" ? `${r.fooled} vote${r.fooled === 1 ? "" : "s"}` : `fooled ${r.fooled}`) : ""}{r.trap_loss ? " 💥 trap" : ""}</span>
          <span className="mint w-16 text-right font-extrabold">+{Math.max(0, r.gain - r.trap_loss)}</span></li>
      ))}
    </motion.ul>
  );
}

function Scoreboard({ state }: { state: GameState }) {
  const ranked = [...state.players].sort((a, b) => b.score - a.score);
  const racers = state.players.map((p) => ({ id: p.id, name: p.name, color: p.color, hat: p.hat, progress: p.score, ghost: p.status === "ghost" }));
  const top = Math.max(1, state.room.finish_score);
  return (
    <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
      <section aria-label="Race"><h2 className="mb-3 text-3xl font-extrabold uppercase">The race</h2><Track racers={racers} traps={state.traps_hit} /><p className="mt-2 text-sm opacity-80">First to {top} wins · {state.room.rounds - state.room.round} round(s) left</p></section>
      <section aria-label="Leaderboard" className="card p-5">
        <h2 className="mb-3 text-3xl font-extrabold uppercase">Leaderboard</h2>
        <ol className="space-y-3">{ranked.map((p, i) => (
          <li key={p.id} className="flex items-center gap-3">
            <span className="w-6 text-xl opacity-70">{i + 1}</span><Avatar id={p.id} color={p.color} hat={p.hat} ghost={p.status === "ghost"} size={40} />
            <div className="flex-1"><div className="flex justify-between text-lg"><span className="truncate">{p.name}{p.is_bot && " 🤖"}{p.status === "ghost" && " 👻"}</span><span className="tabular-nums">{p.score}</span></div>
              <div className="h-2 rounded bg-black/40"><div className="h-2 rounded" style={{ width: `${Math.min(100, (p.score / top) * 100)}%`, background: p.color }} /></div>
              {p.status === "alive" && (p.zero_streak > 0 || p.last_streak > 0) && <p className="text-xs text-[var(--coral)]">{p.zero_streak > 0 ? "⚠ no points last round" : ""}{p.last_streak > 0 ? ` ⚠ last place ×${p.last_streak}` : ""}</p>}</div>
          </li>
        ))}</ol>
      </section>
    </div>
  );
}

function Finished({ state, onAgain }: { state: GameState; onAgain: () => void }) {
  const ranked = [...state.players].sort((a, b) => b.score - a.score);
  const w = state.players.find((p) => p.id === state.winner);
  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 text-center">
      {w && <><motion.div initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 200, damping: 12 }}><Avatar id={w.id} color={w.color} hat="crown" size={170} /></motion.div>
        <h1 className="text-[clamp(2.6rem,8vw,6rem)] font-extrabold uppercase leading-none" style={{ textShadow: "0 5px 0 var(--ink)" }}>{w.name} wins!</h1></>}
      <ol className="card w-full space-y-2 p-6 text-left">{ranked.map((p, i) => (
        <li key={p.id} className="flex items-center gap-3 text-2xl"><span className="w-8 opacity-70">{i + 1}</span><Avatar id={p.id} color={p.color} hat={p.hat} ghost={p.status === "ghost"} size={40} /><span className="flex-1 truncate">{p.name}{p.is_bot && " 🤖"}{p.status === "ghost" && " 👻"}</span><span className="mint tabular-nums">{p.score}</span></li>
      ))}</ol>
      <button className="btn px-10 py-5 text-3xl" onClick={onAgain}>Play again</button>
    </div>
  );
}
