"use client";
import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { Blob } from "./Blob";
import { splitBlank } from "@/lib/game";
import type { Player } from "@/lib/types";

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

export function Prompt({ text, category, small }: { text: string; category?: string; small?: boolean }) {
  const [a, b] = splitBlank(text);
  return (
    <div>
      {category && <Badge>{category.toUpperCase()}</Badge>}
      <h2 className={`${small ? "text-[clamp(1.4rem,3.2vw,2.4rem)]" : "text-[clamp(2rem,5.4vw,4.4rem)]"} mt-4 font-extrabold leading-[1.08]`}
        style={{ transform: "rotate(-3deg)", transformOrigin: "left top", textShadow: "0 4px 0 rgba(12,13,8,.5)" }}>
        {a}<span className="mx-1 inline-block min-w-[3ch] border-b-[6px] border-[var(--paper)] align-baseline">&nbsp;&nbsp;&nbsp;&nbsp;</span>{b}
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

export function Sticker({ p, done, size = 64, label = true }: { p: Pick<Player, "name" | "color" | "hat" | "status">; done?: boolean; size?: number; label?: boolean }) {
  const ghost = p.status === "ghost";
  return (
    <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 18 }} className="flex flex-col items-center gap-1">
      <div className="rounded-full p-1" style={{ background: done === false ? "rgba(255,255,252,.85)" : "transparent", filter: done === false ? "grayscale(1) brightness(1.6)" : undefined }}>
        <Blob color={p.color} hat={p.hat} ghost={ghost} size={size} />
      </div>
      {label && <span className="strip max-w-28 truncate px-2 py-0.5 text-xs">{p.name}</span>}
    </motion.div>
  );
}
