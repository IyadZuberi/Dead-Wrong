import { NextResponse } from "next/server";
import { sb, hostAuth, claude, limited, CANNED_ROASTS, UUID } from "@/lib/server";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const auth = await hostAuth(body);
  if (!auth) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  if (limited(`roast:${auth.code}`, 20, 60_000)) return NextResponse.json({ error: "slow down" }, { status: 429 });
  const b = body as { name?: unknown; reason?: unknown; playerId?: unknown };
  const name = String(b.name ?? "").replace(/[^\p{L}\p{N} _.-]/gu, "").slice(0, 12);
  const reason = String(b.reason ?? "").replace(/[\r\n]+/g, " ").slice(0, 120);
  if (!name) return NextResponse.json({ error: "bad request" }, { status: 400 });

  const ai = await claude(
    "You are the savage-but-friendly narrator of a tech-trivia bluffing game. Write ONE roast line, max 20 words, PG-13, with a text-only tech meme reference (Clippy, Cybertruck window, Bard demo, Juicero, blue screen, etc). Roast the player's game performance only, never a real person's character. Output only the line.",
    `Player: ${name}\nWhat happened: ${reason}`, 80,
  );
  const text = (ai ?? CANNED_ROASTS[Math.floor(Math.random() * CANNED_ROASTS.length)]).replace(/["\n]/g, "").trim().slice(0, 160);
  const pid = typeof b.playerId === "string" && UUID.test(b.playerId) ? b.playerId : null;
  await sb().rpc("add_event", { p_code: auth.code, p_host: auth.hostToken, p_kind: "roast", p_player: pid, p_text: text });
  return NextResponse.json({ ok: true, text, ai: !!ai });
}
