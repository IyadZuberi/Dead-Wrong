export type Hat = "crown" | "cone" | "propeller" | "mug" | "traffic";
export type Racer = {
  id: string; name: string; color: string; hat: Hat;
  progress: number; strikes: number; ghost: boolean; you: boolean;
};

export const FINISH = 100;
export const ROUND_SECONDS = 15;
export const HATS: Hat[] = ["crown", "cone", "propeller", "mug", "traffic"];
export const COLORS = ["#ff4fa3", "#35e0ff", "#ffd93d", "#8cff4d", "#ff9a3d", "#b58cff"];
const BOT_NAMES = ["Glitchy", "NullPtr", "Bobby Tables", "Lagsworth", "Segfault Sam", "Karen.exe", "Pixel Pete", "Cache Me"];

export const rand = (n: number) => Math.floor(Math.random() * n);
export const shuffle = <T,>(a: T[]) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = rand(i + 1); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
};

export function makeRacers(youName: string): Racer[] {
  const names = shuffle(BOT_NAMES).slice(0, 5);
  const hats = shuffle(HATS);
  const colors = shuffle(COLORS);
  return [youName, ...names].map((name, i) => ({
    id: i === 0 ? "you" : `bot${i}`, name, color: colors[i], hat: hats[i % hats.length],
    progress: 0, strikes: 0, ghost: false, you: i === 0,
  }));
}

/** Points for a correct answer: 8 base + up to 8 for speed. */
export const gain = (secondsUsed: number) => 8 + Math.round(((ROUND_SECONDS - secondsUsed) / ROUND_SECONDS) * 8);

// PG-13, roasts the player's answer not a real person. Text-only meme refs.
const ROASTS = [
  "That answer has big Cybertruck-window energy.",
  "Bold. Wrong, but bold. Very 'it works on my machine'.",
  "You just pushed to prod on a Friday, didn't you?",
  "Did you ask Clippy? Even Clippy is embarrassed.",
  "404: brain not found.",
  "That guess is the 'Red Ring of Death' of trivia.",
  "Ctrl+Z that answer. Actually, no, leave it. It's funny.",
  "You held it wrong. The answer, I mean.",
  "Stack Overflow would close that as a duplicate of bad ideas.",
  "Rickrolled by your own confidence.",
  "The cake was a lie. So was that answer.",
  "Have you tried turning your brain off and on again?",
];
const TIMEOUT_ROASTS = [
  "Buffering... still buffering... you died buffering.",
  "Dial-up speeds detected. Thanks for playing.",
  "You froze like Windows 95 on a screensaver.",
];
export const roast = (timedOut: boolean) => {
  const pool = timedOut ? TIMEOUT_ROASTS : ROASTS;
  return pool[rand(pool.length)];
};

export type Haunt = "scramble" | "flip" | "fake_timer" | "blur";
export const HAUNTS: { kind: Haunt; label: string; blurb: string }[] = [
  { kind: "scramble", label: "Scramble", blurb: "Shuffle their answers" },
  { kind: "flip", label: "Flip", blurb: "Turn their world upside down" },
  { kind: "fake_timer", label: "Fake timer", blurb: "Make the clock lie" },
  { kind: "blur", label: "Blur", blurb: "Smudge the options" },
];

export function speak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 1.05; u.pitch = 0.8;
  window.speechSynthesis.speak(u);
}
