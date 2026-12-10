import Link from "next/link";
import { Blob } from "@/components/Blob";

export default function Home() {
  return (
    <main className="stage" data-theme="menu">
      <div className="mx-auto flex min-h-dvh max-w-5xl flex-col justify-center gap-10 px-6 py-12">
        <div className="flex items-end gap-4">
          <div className="hidden sm:flex -space-x-4" aria-hidden>
            <Blob color="#ff4fa3" hat="crown" size={96} />
            <Blob color="#8fa8ff" hat="propeller" ghost size={96} />
          </div>
          <div>
            <p className="badge mb-3 text-sm tracking-widest">GEEK TRIVIA RACE</p>
            <h1 className="text-[clamp(3.5rem,13vw,9rem)] font-extrabold uppercase leading-[.85] tracking-tight" style={{ transform: "rotate(-4deg)", textShadow: "0 6px 0 var(--ink)" }}>
              Dead<br /><span style={{ color: "var(--lime)" }}>Wrong</span>
            </h1>
          </div>
        </div>
        <p className="max-w-xl text-xl font-semibold sm:text-2xl">
          A geek-trivia race where wrong answers kill you and the ghosts of the dead haunt the living.
        </p>
        <nav className="flex flex-wrap gap-5" aria-label="Game modes">
          <Link href="/solo" className="btn px-8 py-5 text-2xl">Play solo vs bots</Link>
          <button className="btn px-8 py-5 text-2xl" disabled title="Coming soon">Host a room (soon)</button>
          <button className="btn px-8 py-5 text-2xl" disabled title="Coming soon">Join with code (soon)</button>
        </nav>
      </div>
    </main>
  );
}
