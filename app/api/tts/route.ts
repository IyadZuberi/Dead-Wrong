import { hostAuth, limited } from "@/lib/server";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const auth = await hostAuth(body);
  if (!auth) return new Response("forbidden", { status: 403 });
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return new Response("tts not configured", { status: 501 }); // client falls back to browser speech
  if (limited(`tts:${auth.code}`, 30, 60_000)) return new Response("slow down", { status: 429 });
  const text = String((body as { text?: unknown }).text ?? "").slice(0, 220);
  if (!text) return new Response("bad request", { status: 400 });
  const voice = process.env.ELEVENLABS_VOICE_ID || "JBFqnCBsd6RMkjVDRZzb";
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_64`, {
    method: "POST",
    headers: { "xi-api-key": key, "content-type": "application/json" },
    body: JSON.stringify({ text, model_id: "eleven_flash_v2_5" }),
    signal: AbortSignal.timeout(12_000),
  }).catch(() => null);
  if (!r?.ok) return new Response("tts failed", { status: 502 });
  return new Response(r.body, { headers: { "content-type": "audio/mpeg", "cache-control": "no-store" } });
}
