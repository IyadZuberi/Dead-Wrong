"use client";
import { Suspense, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabase";
import { useGame } from "@/lib/useGame";
import { COLORS, FORMAT_HINT, HATS, HAUNTS, LETTERS, photoToDataUrl, seededOrder } from "@/lib/game";
import type { GameState, Hat, HauntKind } from "@/lib/types";
import { Avatar, PhotosContext } from "@/components/Avatar";
import { Badge, Prompt, Ribbon, Sticker } from "@/components/ui";

type Saved = { playerId: string; token: string };
const key = (code: string) => `dw-player-${code}`;
const load = (code: string): Saved | null => { try { return JSON.parse(localStorage.getItem(key(code)) ?? "null"); } catch { return null; } };

export default function PlayPage() { return <Suspense><Play /></Suspense>; }

function Play() {
  const sp = useSearchParams();
  const router = useRouter();
  const [code, setCode] = useState((sp.get("code") ?? "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4));
  const [saved, setSaved] = useState<Saved | null>(null);
  const valid = /^[A-Z]{4}$/.test(code);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- restore session saved in this browser
  useEffect(() => { setSaved(valid ? load(code) : null); }, [code, valid]);

  if (!valid || !saved) return <JoinForm code={code} setCode={setCode} onJoined={(s) => { localStorage.setItem(key(code), JSON.stringify(s)); setSaved(s); }} />;
  return <Controller code={code} creds={saved} leave={() => { localStorage.removeItem(key(code)); router.push("/"); }} />;
}

function JoinForm({ code, setCode, onJoined }: { code: string; setCode: (c: string) => void; onJoined: (s: Saved) => void }) {
  const [name, setName] = useState("");
  const [color, setColor] = useState(COLORS[0]);
  const [hat, setHat] = useState<Hat>("crown");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [photo, setPhoto] = useState<string>("");
  const fileRef = useRef<HTMLInputElement>(null);
  const MSG: Record<string, string> = { no_room: "No room with that code.", already_started: "That game already started.", room_full: "That room is full.", name_taken: "Someone already has that name.", bad_name: "Pick a name.", bad_photo: "That photo didn't work. Try another." };

  async function go(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    const { data, error } = await supabase.rpc("join_room", { p_code: code, p_name: name, p_color: color, p_hat: hat, p_photo: photo || null });
    setBusy(false);
    if (error || !data) { setErr(MSG[Object.keys(MSG).find((k) => error?.message.includes(k)) ?? ""] ?? "Couldn't join. Check the code and try again."); return; }
    onJoined({ playerId: data.player_id, token: data.token });
  }
  return (
    <main className="stage" data-theme="menu">
      <form onSubmit={go} className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-5 p-6">
        <h1 className="text-5xl font-extrabold uppercase leading-[.9]" style={{ transform: "rotate(-3deg)", textShadow: "0 4px 0 var(--ink)" }}>Dead<br /><span style={{ color: "var(--lime)" }}>Wrong</span></h1>
        <label className="block"><span className="mb-1 block text-sm tracking-widest">ROOM CODE</span>
          <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4))} autoCapitalize="characters" autoComplete="off" placeholder="ABCD" required
            className="w-full rounded-xl bg-[var(--paper)] px-4 py-3 text-center text-3xl font-extrabold uppercase tracking-[.3em] text-[var(--ink)] placeholder:opacity-30" /></label>
        <label className="block"><span className="mb-1 block text-sm tracking-widest">YOUR NAME</span>
          <input value={name} onChange={(e) => setName(e.target.value.slice(0, 12))} autoComplete="nickname" placeholder="ENTER YOUR NAME" required maxLength={12}
            className="w-full rounded-xl bg-[var(--paper)] px-4 py-3 text-2xl font-extrabold uppercase text-[var(--ink)] placeholder:opacity-30" /></label>
        <fieldset><legend className="mb-2 text-sm tracking-widest">PICK YOUR STICKER</legend>
          <div className="flex items-center gap-4"><Avatar color={color} hat={hat} size={92} src={photo || undefined} />
            <div className="space-y-3"><div className="flex flex-wrap gap-2">{COLORS.map((c) => <button type="button" key={c} aria-label={`Colour ${c}`} aria-pressed={color === c} onClick={() => setColor(c)} className="size-9 rounded-full border-4" style={{ background: c, borderColor: color === c ? "var(--paper)" : "var(--ink)" }} />)}</div>
              <div className="flex flex-wrap gap-2">{HATS.map((h) => <button type="button" key={h} aria-pressed={hat === h} onClick={() => setHat(h)} className="btn px-3 py-1 text-xs" style={hat === h ? { background: "var(--mint)", color: "var(--ink)" } : undefined}>{h}</button>)}</div></div></div>
          <input ref={fileRef} type="file" accept="image/*" className="sr-only" aria-label="Upload a photo" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { try { setPhoto(await photoToDataUrl(f)); } catch { setErr("Couldn't read that photo."); } } }} />
          <div className="mt-3 flex gap-2"><button type="button" className="btn flex-1 px-3 py-2 text-sm" onClick={() => fileRef.current?.click()}>{photo ? "📷 Change photo" : "📷 Add your pet or face"}</button>{photo && <button type="button" className="btn px-3 py-2 text-sm" onClick={() => setPhoto("")}>Remove</button>}</div>
          <p className="mt-2 text-xs opacity-90">Optional. Your photo is only used during this game. We don&apos;t save it: it&apos;s deleted when the game ends, so you&apos;ll upload again next time. Don&apos;t upload anything you wouldn&apos;t show the room.</p></fieldset>
        {err && <p role="alert" className="badge">{err}</p>}
        <button className="btn py-4 text-2xl" disabled={busy}>{busy ? "Joining…" : "Play"}</button>
      </form>
    </main>
  );
}

function Controller({ code, creds, leave }: { code: string; creds: Saved; leave: () => void }) {
  const { state, missing, now, refresh, photos } = useGame(code, creds);
  const [, force] = useState(0);
  useEffect(() => { const id = setInterval(() => force((n) => n + 1), 250); return () => clearInterval(id); }, []);

  if (missing) return <Shell theme="menu"><p className="card p-6 text-xl">That room has ended.</p><button className="btn mt-4 py-3 text-xl" onClick={leave}>Home</button></Shell>;
  if (!state || !state.me) return <Shell theme="menu"><p className="text-2xl">Connecting…</p></Shell>;

  const { room, me } = state;
  const mePlayer = state.players.find((p) => p.id === me.id);
  const haunts = state.my?.haunts ?? [];
  const ghost = me.status === "ghost";
  const remaining = room.deadline ? Math.max(0, (Date.parse(room.deadline) - now()) / 1000) : 0;
  const theme = ghost ? "ghost" : room.phase === "reveal" || room.phase === "scoreboard" ? "reveal" : room.phase === "lobby" ? "menu" : "prompt";
  const flip = haunts.includes("flip") && (room.phase === "writing" || room.phase === "voting");

  return (
    <PhotosContext.Provider value={photos}>
    <Shell theme={theme} flip={flip}>
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">{mePlayer && <Avatar id={mePlayer.id} color={mePlayer.color} hat={mePlayer.hat} ghost={ghost} size={44} />}<span className="font-extrabold">{mePlayer?.name}</span></div>
        <div className="flex items-center gap-2"><Badge>{code}</Badge><span className="badge text-sm tabular-nums">{me.score} pts</span></div>
      </header>
      {haunts.length > 0 && (room.phase === "writing" || room.phase === "voting") && <p role="status" className="badge text-sm">👻 a ghost is haunting you</p>}

      {room.phase === "lobby" && <Lobby state={state} />}
      {room.phase === "writing" && state.prompt && (ghost ? <GhostConsole state={state} code={code} creds={creds} remaining={remaining} onDone={refresh} />
        : <Write state={state} code={code} creds={creds} remaining={remaining} haunts={haunts} onDone={refresh} />)}
      {room.phase === "voting" && state.prompt && (ghost ? <GhostConsole state={state} code={code} creds={creds} remaining={remaining} onDone={refresh} />
        : <Vote state={state} code={code} creds={creds} remaining={remaining} haunts={haunts} onDone={refresh} />)}
      {(room.phase === "reveal" || room.phase === "scoreboard") && (<>
        <Result state={state} />
        {ghost && <GhostConsole state={state} code={code} creds={creds} remaining={remaining} onDone={refresh} />}
      </>)}
      {room.phase === "finished" && <Done state={state} leave={leave} />}
    </Shell>
    </PhotosContext.Provider>
  );
}

function PromptView({ state, small }: { state: GameState; small?: boolean }) {
  const photos = useContext(PhotosContext);
  const f = state.room.format;
  const owner = state.players.find((p) => p.id === state.room.caption_player)?.name;
  return <Prompt prompt={state.prompt!} format={f === "bluff" ? undefined : f} photo={state.room.caption_player ? photos[state.room.caption_player] : undefined} owner={owner} small={small} />;
}

function Shell({ children, theme, flip }: { children: React.ReactNode; theme: string; flip?: boolean }) {
  return <main className="stage" data-theme={theme}><div className={`mx-auto flex min-h-dvh max-w-md flex-col gap-4 p-4 ${flip ? "haunt-flip" : ""}`}>{children}</div></main>;
}

function Lobby({ state }: { state: GameState }) {
  return (
    <section className="card space-y-4 p-5 text-center">
      <h2 className="text-3xl font-extrabold uppercase">You&apos;re in!</h2>
      <p>Waiting for the host to start. Look at the big screen.</p>
      <ul className="flex flex-wrap justify-center gap-3">{state.players.map((p) => <li key={p.id}><Sticker p={p} size={52} /></li>)}</ul>
    </section>
  );
}

function Write({ state, code, creds, remaining, haunts, onDone }: { state: GameState; code: string; creds: Saved; remaining: number; haunts: HauntKind[]; onDone: () => void }) {
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const locked = state.my?.lie ?? null;
  async function submit(e: React.FormEvent) {
    e.preventDefault(); if (!text.trim()) return;
    setBusy(true); setMsg("");
    const { data, error } = await supabase.rpc("submit_lie", { p_code: code, p_id: creds.playerId, p_token: creds.token, p_text: text });
    setBusy(false);
    if (error) { setMsg("Too late, round's over."); return; }
    if (!data.ok) { setMsg("Too close to the truth! Try a different lie."); return; }
    setText(""); onDone();
  }
  return (
    <section className={`flex flex-1 flex-col gap-4 ${haunts.includes("blur") ? "haunt-blur" : ""}`}>
      <PromptView state={state} small />
      <Ribbon remaining={remaining} total={state.room.phase_secs} speed={haunts.includes("fake_timer") ? 0.4 : 1} />
      <form onSubmit={submit} className="space-y-3">
        <label className="block text-lg font-extrabold uppercase tracking-widest" htmlFor="lie">{FORMAT_HINT[state.room.format]}</label>
        <input id="lie" value={text} onChange={(e) => setText(e.target.value.slice(0, 40))} maxLength={40} autoComplete="off" placeholder={locked ? "Change it…" : state.room.format === "caption" ? "Make the room laugh" : "Make it believable"}
          className="w-full rounded-xl bg-[var(--paper)] px-4 py-4 text-2xl font-extrabold text-[var(--ink)] placeholder:font-semibold placeholder:opacity-40" />
        <button className="btn w-full py-4 text-2xl" disabled={busy || !text.trim()}>{locked ? "Update" : "Lock it in"}</button>
        {msg && <p role="alert" className="badge">{msg}</p>}
      </form>
      {locked && <p role="status" className="card p-4 text-center">✅ Locked in: <b className="mint">{locked}</b><br /><span className="text-sm opacity-80">Waiting for everyone else…</span></p>}
    </section>
  );
}

function Vote({ state, code, creds, remaining, haunts, onDone }: { state: GameState; code: string; creds: Saved; remaining: number; haunts: HauntKind[]; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const opts = useMemo(() => state.options ?? [], [state.options]);
  const order = useMemo(() => (haunts.includes("scramble") ? seededOrder(opts.length, `${code}${state.room.round}${creds.playerId}`) : opts.map((_, i) => i)), [haunts, opts, code, state.room.round, creds.playerId]);
  const voted = state.my?.vote ?? null;
  const cast = useCallback(async (id: string) => {
    setBusy(true); setErr("");
    const { error } = await supabase.rpc("cast_vote", { p_code: code, p_id: creds.playerId, p_token: creds.token, p_option: id });
    setBusy(false);
    if (error) setErr("Couldn't vote."); else onDone();
  }, [code, creds, onDone]);
  return (
    <section className="flex flex-1 flex-col gap-4">
      <PromptView state={state} small />
      <Ribbon remaining={remaining} total={state.room.phase_secs} speed={haunts.includes("fake_timer") ? 0.4 : 1} />
      <p className="text-center text-xl font-extrabold uppercase tracking-widest">{state.room.format === "caption" ? "Vote the funniest!" : state.room.format === "fake" ? "Real or fake?" : "Pick the truth!"}</p>
      <ul className={`flex flex-col gap-3 ${haunts.includes("blur") ? "haunt-blur" : ""}`}>
        {order.map((oi, slot) => { const o = opts[oi]; const picked = voted === o.id; return (
          <li key={o.id}><motion.button initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: slot * 0.05 }}
            className="btn flex w-full items-center gap-3 px-4 py-4 text-left text-xl" style={picked ? { background: "var(--mint)", color: "var(--ink)" } : undefined}
            disabled={busy || !!voted || o.mine} onClick={() => cast(o.id)} aria-label={`${LETTERS[slot]}: ${o.text}${o.mine ? " (your lie)" : ""}`}>
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--paper)] text-lg text-[var(--ink)]">{state.room.format === "fake" ? (o.text === "REAL" ? "✅" : "❌") : LETTERS[slot]}</span><span className="flex-1">{o.text}</span>{o.mine && <span className="text-xs opacity-70">your lie</span>}
          </motion.button></li>); })}
      </ul>
      {voted && <p role="status" className="card p-3 text-center">Vote locked. Eyes on the big screen.</p>}
      {err && <p role="alert" className="badge">{err}</p>}
    </section>
  );
}

function Result({ state }: { state: GameState }) {
  const me = state.me!;
  const r = state.results?.find((x) => x.player_id === me.id);
  const rank = [...state.players].sort((a, b) => b.score - a.score).findIndex((p) => p.id === me.id) + 1;
  return (
    <section className="card space-y-3 p-5 text-center" aria-live="polite">
      {r ? <>
        <p className="text-sm tracking-widest opacity-80">THIS ROUND</p>
        <p className="mint text-6xl font-extrabold">+{Math.max(0, r.gain - r.trap_loss)}</p>
        <p>{state.room.format === "caption" ? (r.fooled > 0 ? `Your caption got ${r.fooled} vote${r.fooled === 1 ? "" : "s"}.` : "Your caption got no votes.") : state.room.format === "fake" ? (r.found_truth ? "You called it!" : "Wrong call.") : <>{r.found_truth ? "You found the truth. " : "You fell for a lie. "}{r.fooled > 0 ? `You fooled ${r.fooled}.` : "You fooled nobody."}</>}{r.trap_loss ? " 💥 You hit a ghost trap (−6)." : ""}</p>
      </> : <p>{me.status === "ghost" ? "You're a ghost. Haunt the living." : "Watch the big screen."}</p>}
      <p className="text-lg">You&apos;re <b>#{rank}</b> of {state.players.length} · {me.score} pts</p>
      {state.room.phase === "scoreboard" && me.status === "alive" && (() => { const p = state.players.find((x) => x.id === me.id)!; return p.zero_streak > 0 ? <p className="badge">⚠ Score nothing again and you die</p> : p.last_streak > 0 ? <p className="badge">⚠ Last place ×{p.last_streak}. Three strikes and you die</p> : null; })()}
    </section>
  );
}

function GhostConsole({ state, code, creds, remaining, onDone }: { state: GameState; code: string; creds: Saved; remaining: number; onDone: () => void }) {
  const [target, setTarget] = useState<string>("");
  const [at, setAt] = useState(50);
  const [msg, setMsg] = useState("");
  const phase = state.room.phase;
  const canHaunt = phase === "writing" || phase === "voting";
  const living = state.players.filter((p) => p.status === "alive" && !p.is_bot);
  const energy = state.me!.energy;
  const mine = state.my?.traps ?? [];
  const run = async (fn: string, args: Record<string, unknown>, ok: string) => {
    setMsg("");
    const { error } = await supabase.rpc(fn, { p_code: code, p_id: creds.playerId, p_token: creds.token, ...args });
    setMsg(error ? "Not enough power, or the moment passed." : ok); onDone();
  };
  return (
    <section className="card flex flex-1 flex-col gap-4 p-4">
      <div className="flex items-center justify-between"><h2 className="text-2xl font-extrabold uppercase">👻 Ghost mode</h2><span className="badge text-sm" aria-label={`${energy} energy`}>{"⚡".repeat(energy) || "no energy"}</span></div>
      {(phase === "writing" || phase === "voting") && <Ribbon remaining={remaining} total={state.room.phase_secs} />}
      <p className="text-sm opacity-90">You died. Haunt the living and plant hidden traps. Energy refills each round.</p>
      <fieldset disabled={!canHaunt} className="space-y-2"><legend className="text-sm tracking-widest">1 · PICK A VICTIM</legend>
        <div className="flex flex-wrap gap-2">{living.map((p) => <button key={p.id} className="btn px-3 py-2 text-sm" aria-pressed={target === p.id} style={target === p.id ? { background: "var(--mint)", color: "var(--ink)" } : undefined} onClick={() => setTarget(p.id)}>{p.name}</button>)}{living.length === 0 && <span className="text-sm opacity-70">No living players left.</span>}</div>
        <legend className="pt-2 text-sm tracking-widest">2 · CAST</legend>
        <div className="grid grid-cols-2 gap-2">{HAUNTS.map((h) => <button key={h.kind} className="btn px-3 py-3 text-left" disabled={!target || energy < 1} onClick={() => run("haunt", { p_target: target, p_kind: h.kind }, `Cast ${h.label}!`)}><span className="block text-lg">{h.label}</span><span className="block text-xs font-semibold normal-case opacity-70">{h.blurb}</span></button>)}</div>
        {!canHaunt && <p className="text-xs opacity-80">Haunts open while players are writing or voting.</p>}
      </fieldset>
      <div className="space-y-2"><p className="text-sm tracking-widest">PLANT A HIDDEN TRAP</p>
        <p className="text-xs opacity-80">The first living racer to reach this score loses 6 points. Only ghosts can see it.</p>
        <div className="flex items-center gap-3"><input aria-label="Trap score" type="range" min={10} max={state.room.finish_score - 5} step={5} value={at} onChange={(e) => setAt(Number(e.target.value))} className="flex-1 accent-[var(--mint)]" /><span className="w-10 text-right text-xl tabular-nums">{at}</span></div>
        <button className="btn w-full py-3 text-lg" disabled={energy < 1 || mine.length >= 3} onClick={() => run("place_trap", { p_at: at }, `Trap set at ${at}.`)}>💥 Plant trap</button>
        {mine.length > 0 && <p className="text-xs">Active traps: {mine.join(", ")}</p>}</div>
      {msg && <p role="status" className="badge">{msg}</p>}
    </section>
  );
}

function Done({ state, leave }: { state: GameState; leave: () => void }) {
  const ranked = [...state.players].sort((a, b) => b.score - a.score);
  const won = state.winner === state.me?.id;
  return (
    <section className="card space-y-4 p-5 text-center">
      <h2 className="text-4xl font-extrabold uppercase">{won ? "You win! 👑" : "Game over"}</h2>
      <ol className="space-y-2 text-left">{ranked.map((p, i) => <li key={p.id} className="flex items-center gap-2 text-lg"><span className="w-5 opacity-70">{i + 1}</span><span className="flex-1 truncate">{p.name}{p.status === "ghost" && " 👻"}</span><span className="mint tabular-nums">{p.score}</span></li>)}</ol>
      <button className="btn w-full py-3 text-xl" onClick={leave}>Home</button>
    </section>
  );
}
