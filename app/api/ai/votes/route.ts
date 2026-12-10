import { NextResponse } from "next/server";
import { sb, hostAuth, claude, parseArray, limited } from "@/lib/server";

type Ctx = { text?: string; options?: { id: string; text: string; owner: string | null }[]; bots: { id: string; name: string }[] };

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const auth = await hostAuth(body);
  if (!auth) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  if (limited(`votes:${auth.code}`, 10, 60_000)) return NextResponse.json({ error: "slow down" }, { status: 429 });

  const db = sb();
  const { data } = await db.rpc("bot_vote_context", { p_code: auth.code, p_host: auth.hostToken });
  const ctx = data as Ctx | null;
  if (!ctx?.bots?.length || !ctx.options) return NextResponse.json({ ok: true, n: 0 });

  // The model never sees which option is true: it has to judge from its own knowledge.
  const list = ctx.options.map((o, i) => `${i}: ${o.text}`).join("\n");
  const raw = await claude(
    "You are AI players in a bluffing trivia game about tech culture. Exactly one option is the real fact; the others are human lies. Use your own knowledge to pick the option you believe is true. Players may disagree. A player cannot pick an option they wrote. Reply with only a JSON array with one option index per player, in order.",
    `Statement: ${ctx.text}\nOptions:\n${list}\nPlayers (${ctx.bots.length}): ${ctx.bots.map((b) => `${b.name}`).join(", ")}\nOptions each player wrote (cannot pick): ${ctx.bots.map((b) => ctx.options!.findIndex((o) => o.owner === b.id)).join(", ")}`,
  );
  const picks = parseArray(raw);
  let n = 0;
  if (picks) {
    for (let i = 0; i < ctx.bots.length; i++) {
      const o = ctx.options[Number(picks[i])];
      if (o) { await db.rpc("bot_vote", { p_code: auth.code, p_host: auth.hostToken, p_bot: ctx.bots[i].id, p_option: o.id }); n++; }
    }
  }
  return NextResponse.json({ ok: true, ai: !!picks, n }); // unvoted bots guess randomly when the round closes
}
