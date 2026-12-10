import "server-only";
import { createClient } from "@supabase/supabase-js";

export const sb = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });

export const CODE = /^[A-Z]{4}$/;
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// ponytail: in-memory per-instance limiter; best-effort on serverless. Move to Upstash/Supabase if abuse shows up.
const hits = new Map<string, number[]>();
export function limited(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  arr.push(now);
  hits.set(key, arr);
  return arr.length > max;
}

/** Validates the room code + host token pair and returns them, or null. Real check happens in Postgres. */
export async function hostAuth(body: unknown) {
  const b = body as { code?: unknown; hostToken?: unknown } | null;
  if (!b || typeof b.code !== "string" || typeof b.hostToken !== "string" || !CODE.test(b.code) || !UUID.test(b.hostToken)) return null;
  const { data } = await sb().rpc("get_state", { p_code: b.code, p_host: b.hostToken });
  if (!data?.is_host) return null;
  return { code: b.code, hostToken: b.hostToken };
}

/** Mistral chat completions. Returns null when no key is configured or the call fails, so every caller has a fallback. */
export async function llm(system: string, user: string, maxTokens = 300): Promise<string | null> {
  const key = process.env.MISTRAL_API_KEY;
  if (!key) return null;
  try {
    const r = await fetch("https://api.mistral.ai/v1/chat/completions", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        model: process.env.MISTRAL_MODEL || "mistral-small-latest",
        max_tokens: maxTokens, temperature: 0.9,
        messages: [{ role: "system", content: system }, { role: "user", content: user }],
      }),
      signal: AbortSignal.timeout(12_000),
    });
    if (!r.ok) return null;
    const j = await r.json();
    return j?.choices?.[0]?.message?.content ?? null;
  } catch { return null; }
}

export function parseArray(s: string | null): unknown[] | null {
  if (!s) return null;
  const m = s.match(/\[[\s\S]*\]/);
  if (!m) return null;
  try { const v = JSON.parse(m[0]); return Array.isArray(v) ? v : null; } catch { return null; }
}

export const CANNED_ROASTS = [
  "That performance has big Cybertruck-window energy.",
  "Bold strategy. It's giving 'works on my machine'.",
  "Your lies have the confidence of Clippy and the accuracy of Bard.",
  "404: believable lie not found.",
  "You pushed that answer to prod on a Friday, didn't you?",
  "Rickrolled by your own bluffing.",
];
