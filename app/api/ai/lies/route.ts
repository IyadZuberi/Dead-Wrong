import { NextResponse } from "next/server";
import { sb, hostAuth, llm, parseArray, limited } from "@/lib/server";

type Ctx = { format?: string; text?: string; truth?: string | null; bots: { id: string; name: string }[] };

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const auth = await hostAuth(body);
  if (!auth) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  if (limited(`lies:${auth.code}`, 10, 60_000)) return NextResponse.json({ error: "slow down" }, { status: 429 });

  const db = sb();
  const { data } = await db.rpc("bot_context", { p_code: auth.code, p_host: auth.hostToken });
  const ctx = data as Ctx | null;
  if (!ctx?.bots?.length) return NextResponse.json({ ok: true, n: 0 });

  const raw = ctx.format === "caption"
    ? await llm(
        "You are AI players in a party game. Each writes ONE funny caption for a photo of a human player's pet (you cannot see it, so keep captions that fit any pet). Tech-meme humour welcome. Max 40 characters, PG-13, never about a real person. Reply with only a JSON array of strings, one per player.",
        `Players: ${ctx.bots.length}`)
    : await llm(
        "You are AI players in a bluffing trivia game about tech culture. For the blank (___) write ONE believable but FALSE answer per player. Match the real answer's format, length and units. Never write the real answer. No explanations. Max 30 characters each. PG-13. Reply with only a JSON array of strings.",
        `Statement: ${ctx.text}
Real answer (do NOT use): ${ctx.truth}
Players: ${ctx.bots.length}`);
  const lies = parseArray(raw);
  let n = 0;
  if (lies) {
    for (let i = 0; i < ctx.bots.length; i++) {
      const t = lies[i];
      if (typeof t === "string" && t.trim()) {
        await db.rpc("bot_submit_lie", { p_code: auth.code, p_host: auth.hostToken, p_bot: ctx.bots[i].id, p_text: t });
        n++;
      }
    }
  }
  return NextResponse.json({ ok: true, ai: !!lies, n }); // bots without a lie get a stored decoy when voting opens
}
