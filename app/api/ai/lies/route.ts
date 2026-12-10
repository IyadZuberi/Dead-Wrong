import { NextResponse } from "next/server";
import { sb, hostAuth, claude, parseArray, limited } from "@/lib/server";

type Ctx = { text?: string; truth?: string; bots: { id: string; name: string }[] };

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const auth = await hostAuth(body);
  if (!auth) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  if (limited(`lies:${auth.code}`, 10, 60_000)) return NextResponse.json({ error: "slow down" }, { status: 429 });

  const db = sb();
  const { data } = await db.rpc("bot_context", { p_code: auth.code, p_host: auth.hostToken });
  const ctx = data as Ctx | null;
  if (!ctx?.bots?.length) return NextResponse.json({ ok: true, n: 0 });

  const raw = await claude(
    "You are AI players in a bluffing trivia game about tech culture. For the blank (___) write ONE believable but FALSE answer per player. Match the real answer's format, length and units. Never write the real answer. No explanations. Max 30 characters each. PG-13. Reply with only a JSON array of strings.",
    `Statement: ${ctx.text}\nReal answer (do NOT use): ${ctx.truth}\nPlayers: ${ctx.bots.length}`,
  );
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
