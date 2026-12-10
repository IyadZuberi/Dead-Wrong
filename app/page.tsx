"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Blob } from "@/components/Blob";
import { supabase } from "@/lib/supabase";

type Hall = { id: number; name: string; score: number; won: boolean };

export default function Home() {
  const router = useRouter();
  const [mode, setMode] = useState<"menu" | "host" | "join">("menu");
  const [seats, setSeats] = useState(8);
  const [rounds, setRounds] = useState(5);
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [hall, setHall] = useState<Hall[]>([]);

  useEffect(() => {
    supabase.from("hall").select("id,name,score,won").order("score", { ascending: false }).limit(8).then(({ data }) => setHall((data as Hall[]) ?? []));
  }, []);

  async function host() {
    setBusy(true); setErr("");
    const { data, error } = await supabase.rpc("create_room", { p_max: seats, p_rounds: rounds });
    if (error || !data) { setErr("Couldn't create a room. Try again."); setBusy(false); return; }
    localStorage.setItem(`dw-host-${data.code}`, data.host_token);
    router.push(`/host/${data.code}`);
  }
  function join() {
    const c = code.trim().toUpperCase();
    if (!/^[A-Z]{4}$/.test(c)) { setErr("Room codes are 4 letters."); return; }
    router.push(`/play?code=${c}`);
  }

  return (
    <main className="stage" data-theme="menu">
      <div className="mx-auto grid min-h-dvh max-w-6xl items-center gap-10 px-6 py-10 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-7">
          <div className="flex items-end gap-4">
            <div className="hidden sm:flex -space-x-5" aria-hidden>
              <Blob color="#ee3453" hat="crown" size={110} />
              <Blob color="#8fa8ff" hat="propeller" ghost size={110} />
            </div>
            <h1 className="text-[clamp(3.6rem,12vw,8.5rem)] font-extrabold uppercase leading-[.85] tracking-tight" style={{ transform: "rotate(-4deg)", textShadow: "0 6px 0 var(--ink)" }}>
              Dead<br /><span style={{ color: "var(--lime)" }}>Wrong</span>
            </h1>
          </div>
          <p className="max-w-xl text-xl font-semibold sm:text-2xl">
            A geek-trivia race where wrong answers kill you and the ghosts of the dead haunt the living.
          </p>
          <p className="max-w-xl text-base opacity-90">Bluff your friends (and an AI) with fake tech facts. Fool them to race ahead. Fall behind and you come back as a ghost.</p>

          {mode === "menu" && (
            <nav className="flex flex-wrap gap-5" aria-label="Start">
              <button className="btn px-8 py-5 text-2xl" onClick={() => setMode("host")}>Host a game</button>
              <button className="btn px-8 py-5 text-2xl" onClick={() => setMode("join")}>Join with code</button>
            </nav>
          )}

          {mode === "host" && (
            <form className="card max-w-lg space-y-5 p-6" onSubmit={(e) => { e.preventDefault(); void host(); }}>
              <fieldset><legend className="mb-2 text-lg">Seats <span className="text-sm opacity-70">(you + friends + AI, 4–8)</span></legend>
                <div className="flex flex-wrap gap-2">{[4, 5, 6, 7, 8].map((n) => <button type="button" key={n} aria-pressed={seats === n} className="btn px-5 py-2 text-xl" style={seats === n ? { background: "var(--mint)", color: "var(--ink)" } : undefined} onClick={() => setSeats(n)}>{n}</button>)}</div></fieldset>
              <fieldset><legend className="mb-2 text-lg">Rounds</legend>
                <div className="flex flex-wrap gap-2">{[3, 5, 7].map((n) => <button type="button" key={n} aria-pressed={rounds === n} className="btn px-5 py-2 text-xl" style={rounds === n ? { background: "var(--mint)", color: "var(--ink)" } : undefined} onClick={() => setRounds(n)}>{n}</button>)}</div></fieldset>
              <div className="flex gap-3"><button className="btn px-7 py-3 text-xl" disabled={busy}>{busy ? "Creating…" : "Create room"}</button><button type="button" className="btn px-5 py-3 text-xl" onClick={() => setMode("menu")}>Back</button></div>
            </form>
          )}

          {mode === "join" && (
            <form className="card max-w-lg space-y-4 p-6" onSubmit={(e) => { e.preventDefault(); join(); }}>
              <label className="block text-lg" htmlFor="code">Room code</label>
              <input id="code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4))} autoFocus autoCapitalize="characters" autoComplete="off" inputMode="text" placeholder="ABCD"
                className="w-full rounded-xl bg-[var(--paper)] px-4 py-3 text-center text-4xl font-extrabold uppercase tracking-[.3em] text-[var(--ink)] placeholder:opacity-30" />
              <div className="flex gap-3"><button className="btn px-7 py-3 text-xl">Join</button><button type="button" className="btn px-5 py-3 text-xl" onClick={() => setMode("menu")}>Back</button></div>
            </form>
          )}
          {err && <p role="alert" className="badge">{err}</p>}
        </div>

        <aside className="card p-6" aria-label="Hall of fame">
          <h2 className="text-2xl font-extrabold uppercase">Hall of fame</h2>
          {hall.length === 0 ? <p className="mt-3 opacity-80">No games finished yet. Be the first.</p> : (
            <ol className="mt-3 space-y-2">{hall.map((h, i) => (
              <li key={h.id} className="flex items-center gap-3 text-lg"><span className="w-6 opacity-70">{i + 1}</span><span className="flex-1 truncate">{h.name}{h.won && " 👑"}</span><span className="mint tabular-nums">{h.score}</span></li>
            ))}</ol>
          )}
        </aside>
      </div>
    </main>
  );
}
