# Instructions for Claude Code

Build "Dead Wrong" exactly as described in README.md, PLAN.md, SUPABASE.md and UI.md in this folder.

## Rules

- Follow the build order in PLAN.md. Get solo mode working and deployed before multiplayer.
- Stack: Next.js App Router, TypeScript, Tailwind, framer-motion, Supabase, Vercel.
- Use the schema, RLS, RPCs, Realtime and Edge Functions in SUPABASE.md.
- Follow UI.md for every screen. Original art only. Do not copy any existing game's UI, characters or logos.
- Commit after every meaningful step with a clear message. Push to the public GitHub repo so Vercel redeploys.
- Never commit secrets. Server-side keys go in Supabase Edge Function secrets. Only the Supabase URL and publishable key go in Vercel env vars.
- Correct answers must never reach the client before reveal.
- All game state changes go through RPCs.
- Keep the app working at every step. If a feature is not ready, hide it behind a flag rather than breaking the main loop.
- Verify the 30 seeded trivia questions and list them for me to check. Only well-documented public events.
- Roasts are PG-13 and roast the player, never a real person's character.
- If time runs short, cut in this order: traps, ElevenLabs (use browser speech), roast variety, real-or-fake mini-game.

## Definition of done for the first submission

- Public GitHub repo and live Vercel URL.
- /solo works with bots, strikes, death and a ghost haunt.
- Multiplayer lobby and answering work from two browser tabs.
- Homepage has the title, one-line description, icon and the looping hook clip.
