import type { Hat, HauntKind } from "./types";

export const HATS: Hat[] = ["crown", "cone", "propeller", "mug", "traffic"];
export const COLORS = ["#ee3453", "#35e0ff", "#e8b02f", "#afea37", "#ff9a3d", "#8d6fd9", "#55f49a", "#fb9a7c"];
export const HAUNTS: { kind: HauntKind; label: string; blurb: string }[] = [
  { kind: "scramble", label: "Scramble", blurb: "Shuffle their answers" },
  { kind: "flip", label: "Flip", blurb: "Turn their screen upside down" },
  { kind: "fake_timer", label: "Fake timer", blurb: "Make their clock lie" },
  { kind: "blur", label: "Blur", blurb: "Smudge everything" },
];
export const LETTERS = "ABCDEFGH";
export const rand = (n: number) => Math.floor(Math.random() * n);

/** Seeded shuffle so a haunted phone shows a stable (but different) order within a round. */
export function seededOrder(n: number, seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    const j = h % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Split a prompt at its blank so the UI can draw a real underline. */
export const splitBlank = (t: string) => { const i = t.indexOf("___"); return i < 0 ? [t, ""] : [t.slice(0, i), t.slice(i + 3)]; };
