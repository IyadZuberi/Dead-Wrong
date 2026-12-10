"use client";
import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { Avatar } from "./Avatar";
import { FORMAT_LABEL, splitBlank } from "@/lib/game";
import type { Format, Player } from "@/lib/types";

export function Badge({ children }: { children: ReactNode }) { return <span className="badge text-sm tracking-widest">{children}</span>; }

export function RoomBadge({ code, count }: { code: string; count: number }) {
  return (
    <div className="badge" aria-label={`Room code ${code}`}>
      <div className="text-[10px] tracking-[.3em] opacity-70">JOIN · ROOM CODE</div>
      <div className="text-3xl font-extrabold tracking-[.18em]">{code}</div>
      <div className="text-xs opacity-70">{count} in the room</div>
    </div>
  );
}

export function Prompt({ prompt, format, photo, owner, small }: { prompt: { text: string; category?: string; handle?: string | null; display_name?: string | null }; format?: Format; photo?: string; owner?: string; small?: boolean }) {
  const [a, b] = splitBlank(prompt.text);
  const size = small ? "text-[clamp(1.3rem,3vw,2.2rem)]" : "text-[clamp(1.8rem,4.8vw,3.8rem)]";
  const blank = <span className="mx-1 inline-block min-w-[3ch] border-b-[6px] border-current align-baseline">&nbsp;&nbsp;&nbsp;&nbsp;</span>;
  const chip = format ? <Badge>{FORMAT_LABEL[format].toUpperCase()}</Badge> : prompt.category ? <Badge>{prompt.category.toUpperCase()}</Badge> : null;

  if (format === "caption") {
    return (
      <div className="flex flex-col items-start gap-3">
        {chip}
        <div className="rotate-[-3deg] rounded-md bg-[var(--paper)] p-3 pb-8 shadow-[0_8px_0_var(--ink)]">
          {photo
            // eslint-disable-next-line @next/next/no-img-element -- player photo as data URL
            ? <img src={photo} alt={`${owner ?? "A player"}'s pet`} className={small ? "size-40 object-cover" : "size-56 object-cover sm:size-72"} />
            : <div className={`grid place-items-center text-6xl ${small ? "size-40" : "size-56 sm:size-72"} bg-[var(--purple)]`} aria-label="No photo">🐾</div>}
          <p className="mt-2 text-center text-lg font-extrabold text-[var(--ink)]">{owner ? `${owner}'s pet` : "Mystery creature"}</p>
        </div>
      </div>
    );
  }
  if (format === "fake") {
    return (
      <div>
        {chip}
        <figure className="mt-4 max-w-3xl rotate-[-1.5deg] rounded-lg bg-[var(--paper)] p-5 text-[var(--ink)] shadow-[0_8px_0_var(--ink)]">
          <figcaption className="mb-2 text-xs font-extrabold uppercase tracking-[.3em] opacity-60">📰 Tech news · breaking</figcaption>
          <blockquote className={`${size} font-extrabold leading-[1.1]`}>{prompt.text}</blockquote>
        </figure>
      </div>
    );
  }
  if (prompt.handle) {
    return (
      <div>
        {chip}
        <figure className="mt-4 max-w-3xl rotate-[-1.5deg] rounded-2xl bg-[var(--paper)] p-5 text-[var(--ink)] shadow-[0_8px_0_var(--ink)]">
          <figcaption className="mb-3 flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-full bg-[var(--ink)] text-lg font-extrabold text-[var(--paper)]" aria-hidden>{(prompt.display_name ?? "?")[0]}</span>
            <span className="leading-tight"><span className="block font-extrabold">{prompt.display_name}</span><span className="block text-sm opacity-60">{prompt.handle}</span></span>
            <span className="ml-auto text-2xl" aria-hidden>𝕏</span>
          </figcaption>
          <blockquote className={`${size} font-semibold leading-[1.15]`}>{a}{blank}{b}</blockquote>
        </figure>
      </div>
    );
  }
  return (
    <div>
      {chip}
      <h2 className={`${small ? "text-[clamp(1.4rem,3.2vw,2.4rem)]" : "text-[clamp(2rem,5.4vw,4.4rem)]"} mt-4 font-extrabold leading-[1.08]`} style={{ transform: "rotate(-3deg)", transformOrigin: "left top", textShadow: "0 4px 0 rgba(12,13,8,.5)" }}>
        {a}{blank}{b}
      </h2>
    </div>
  );
}

/** Wavy ribbon that drains; turns red in the last 5 s. `speed` > 1 makes a haunted clock lie. */
export function Ribbon({ remaining, total, speed = 1 }: { remaining: number; total: number; speed?: number }) {
  const shown = Math.max(0, remaining / speed);
  const frac = Math.max(0, Math.min(1, shown / total));
  const L = 1000;
  return (
    <div role="timer" aria-label={`${Math.ceil(shown)} seconds left`} className="flex items-center gap-4">
      <svg viewBox="0 0 1000 40" preserveAspectRatio="none" className="h-8 w-full" aria-hidden>
        <path d="M0 20 Q 62 0 125 20 T 250 20 T 375 20 T 500 20 T 625 20 T 750 20 T 875 20 T 1000 20" fill="none" stroke="rgba(12,13,8,.45)" strokeWidth="10" strokeLinecap="round" />
        <path d="M0 20 Q 62 0 125 20 T 250 20 T 375 20 T 500 20 T 625 20 T 750 20 T 875 20 T 1000 20" fill="none" stroke={shown <= 5 ? "var(--danger)" : "var(--paper)"} strokeWidth="10" strokeLinecap="round"
          strokeDasharray={L * 1.04} strokeDashoffset={L * 1.04 * (1 - frac)} />
      </svg>
      <span className="w-12 text-right text-3xl font-extrabold tabular-nums">{Math.ceil(shown)}</span>
    </div>
  );
}

export function Sticker({ p, done, size = 64, label = true }: { p: Pick<Player, "name" | "color" | "hat" | "status"> & { id?: string }; done?: boolean; size?: number; label?: boolean }) {
  const ghost = p.status === "ghost";
  return (
    <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 18 }} className="flex flex-col items-center gap-1">
      <div className="rounded-full p-1" style={{ background: done === false ? "rgba(255,255,252,.85)" : "transparent", filter: done === false ? "grayscale(1) brightness(1.6)" : undefined }}>
        <Avatar id={p.id} color={p.color} hat={p.hat} ghost={ghost} size={size} />
      </div>
      {label && <span className="strip max-w-28 truncate px-2 py-0.5 text-xs">{p.name}</span>}
    </motion.div>
  );
}
