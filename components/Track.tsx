"use client";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Avatar } from "./Avatar";
import type { Hat } from "@/lib/types";

const FINISH = 100;
export type Racer = { id: string; name: string; color: string; hat: Hat; progress: number; ghost: boolean; you?: boolean };

const PATH = "M60 330 C 60 230, 200 250, 240 190 S 330 70, 420 100 S 520 250, 600 220 S 740 90, 740 60";

export function Track({ racers, traps = [] }: { racers: Racer[]; traps?: number[] }) {
  const ref = useRef<SVGPathElement>(null);
  const [pts, setPts] = useState<{ x: number; y: number }[]>([]);
  const [marks, setMarks] = useState<{ x: number; y: number }[]>([]);

  useEffect(() => {
    const p = ref.current; if (!p) return;
    const len = p.getTotalLength();
    setMarks(traps.map((t) => { const q = p.getPointAtLength((Math.min(t, FINISH) / FINISH) * len); return { x: q.x, y: q.y }; }));
    setPts(racers.map((r, i) => {
      const pt = p.getPointAtLength((Math.min(r.progress, FINISH) / FINISH) * len);
      return { x: pt.x, y: pt.y + (i - 2.5) * 7 };
    }));
  }, [racers, traps]);

  return (
    <svg viewBox="0 0 800 380" className="w-full h-auto card" role="img" aria-label="Race track">
      <path d={PATH} fill="none" stroke="#0e0830" strokeWidth="46" strokeLinecap="round" />
      <path d={PATH} fill="none" stroke="#4a3a9a" strokeWidth="36" strokeLinecap="round" />
      <path ref={ref} d={PATH} fill="none" stroke="#fff8e7" strokeWidth="3" strokeDasharray="4 16" strokeLinecap="round" />
      <g transform="translate(722 28)">
        {[0, 1, 2, 3].map((r) => [0, 1].map((c) => (
          <rect key={`${r}${c}`} x={c * 10} y={r * 10} width="10" height="10" fill={(r + c) % 2 ? "#fff8e7" : "#0e0830"} />
        )))}
      </g>
      {marks.map((m, i) => <text key={i} x={m.x} y={m.y + 8} textAnchor="middle" fontSize="24" aria-label="trap">💥</text>)}
      {racers.map((r, i) => pts[i] && (
        <motion.g key={r.id} initial={false} animate={{ x: pts[i].x - 24, y: pts[i].y - 40 }} transition={{ type: "spring", stiffness: 120, damping: 16 }}>
          <foreignObject width="48" height="48" overflow="visible">
            <Avatar id={r.id} color={r.color} hat={r.hat} ghost={r.ghost} size={48} />
          </foreignObject>
          <text x="24" y="60" textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff8e7" stroke="#0e0830" strokeWidth="3" paintOrder="stroke">{r.you ? "YOU" : r.name}</text>
        </motion.g>
      ))}
    </svg>
  );
}
