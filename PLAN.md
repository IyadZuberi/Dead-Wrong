# Build Plan

Window: 18:00 to 19:30 (UTC, London time). Submit around 19:10. Do not resubmit.

## Build order

1. Setup and schema (about 15 min)
   - Next.js app, Tailwind, framer-motion, Fredoka font.
   - Supabase project connected, migration applied, anonymous auth on.
   - Seed 30 trivia questions, verify by hand.
   - Push to a public GitHub repo, import to Vercel, add env vars.
2. Solo race (about 10 min)
   - SVG track, racer dots positioned by `getPointAtLength(progress)`.
   - 15s question loop, countdown ring, bots, strikes, death.
   - Persist each run to Supabase.
   - Homepage hook animation. Deploy.
3. Multiplayer (about 15 min)
   - Host page: QR, room code, lobby with Presence, track.
   - Phone page: join, avatar, answer tiles.
   - Host drives phases through the `rooms` row.
   - Answers go through the `submit_answer` RPC.
   - Bots fill empty slots.
4. Ghosts and haunts (about 15 min)
   - Ghost phone UI, spell cards, energy and cooldowns, ghost vote.
   - Private Realtime channel with Realtime Authorization.
   - Ghost's eye view toggle on the host screen.
5. Traps and disputes (about 10 min)
   - Hidden traps hidden by RLS, resolved by a security-definer function.
   - Flag-question button.
6. Roasts and narrator (about 15 min)
   - `roast` and `narrate` Edge Functions, Storage cache, fallback to browser speech.
   - Pre-generate next round's lines during the current round.
7. Preview and polish (last 10 min)
   - Title, description, icon, hook clip, reduce-motion toggle, 3-tab test.

Submit once steps 1 to 3 work and the homepage hook is in. Keep pushing steps 4 to 7 to the live site afterwards.

## Cut order if time runs short

1. Trap system
2. ElevenLabs (use browser speech)
3. Roast variety and spice setting
4. Real-or-fake mini-game

Never cut: solo mode, deaths, ghosts and haunts, the UI polish on the main loop.

## Vercel

- Repo is public on GitHub, imported into Vercel.
- Environment variables in Vercel:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (the anon/publishable key)
- Server-only keys (ElevenLabs, LLM) live in Supabase Edge Function secrets, never in the browser and never in the repo.
- Keep `.env.local` in `.gitignore`.
- Every push to `main` redeploys. Use it as your commit rhythm.

## Demo script (top 3 pitch, 3 minutes)

1. Show the QR code and have the room join.
2. Play two fast questions.
3. First death: narrator and roast.
4. Ghosts haunt the living (screen flip, scramble).
5. Toggle ghost's eye view to show RLS blocking the living from the ghost channel.
6. Finish line and winner.

## Risks

- Venue wifi: phones can use mobile data; keep payloads tiny.
- Realtime limits: check plan limits; the host page is the only fan-out; keep inputs low-rate.
- Autoplay: browsers block audio until a tap.
- Wrong trivia answers: verify the seed, add the dispute button.
- Roast tone: PG-13 default, never target a real person's character.
