export type Hat = "crown" | "cone" | "propeller" | "mug" | "traffic";
export type Format = "bluff" | "fake" | "caption";
export type Phase = "lobby" | "writing" | "voting" | "reveal" | "scoreboard" | "finished";
export type HauntKind = "scramble" | "flip" | "fake_timer" | "blur";

export type Player = {
  id: string; name: string; color: string; hat: Hat; is_bot: boolean; score: number;
  status: "alive" | "ghost"; energy: number; zero_streak: number; last_streak: number;
  has_photo: boolean; wrote: boolean; voted: boolean;
};
export type RevealItem =
  | { kind: "lie"; id: string; text: string; author: string; author_id: string | null; fooled: { id: string; name: string }[] }
  | { kind: "truth"; text: string; found: { id: string; name: string }[] };
export type GameEvent = { id: number; kind: "death" | "trap" | "haunt" | "roast" | "winner"; text: string; player_id: string | null; round: number };
export type GameState = {
  now: string;
  room: { code: string; phase: Phase; round: number; rounds: number; max_players: number; finish_score: number; deadline: string | null; version: number; format: Format; caption_player: string | null; phase_secs: number };
  is_host: boolean;
  me: { id: string; status: "alive" | "ghost"; energy: number; score: number } | null;
  players: Player[];
  events: GameEvent[];
  traps_hit: number[];
  prompt?: { category: string; text: string; truth: string | null; handle: string | null; display_name: string | null; note: string | null };
  options?: { id: string; text: string; mine: boolean }[];
  reveal?: RevealItem[];
  results?: { player_id: string; gain: number; found_truth: boolean; fooled: number; trap_loss: number }[];
  winner?: string;
  my?: { lie: string | null; vote: string | null; haunts: HauntKind[]; traps: number[] };
};
