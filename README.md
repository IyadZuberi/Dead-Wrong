# Dead Wrong

A geek-trivia **bluffing race** where fooling people moves you forward, falling behind kills you, and the ghosts of the dead haunt the living.

Phones join by QR code or 4-letter room code. A host screen (TV/laptop) runs the show. 4–8 seats; AI players fill empty seats.

## How it plays
1. A tech-culture fact appears with a blank. Everyone **writes a believable lie** (AI players write lies too).
2. Everyone **votes for the truth** (the AI players vote from their own knowledge; they never see which option is true).
3. Truth = +15. Each player you fool = +8. Points move your racer along the track. First to 100 (or best after the last round) wins.
4. **Die = become a ghost**: score nothing two rounds running, or sit in dead last three rounds running.
5. Ghosts **scramble answers, flip screens, fake the timer, blur the options** and **plant hidden traps** that cost the first living racer to reach that score 6 points.

## Stack
Next.js (App Router) + TypeScript + Tailwind + framer-motion on Vercel. Supabase Postgres + Realtime. All game rules live in Postgres RPCs (applied to the Supabase project; SQL not yet exported to the repo): clients never write tables, secrets (the truth, lies before voting, votes, tokens) are never readable until revealed.
Optional AI: Anthropic (AI player lies/votes, roasts) and ElevenLabs (narrator). Without keys the game still works: stored decoy lies, canned roasts, browser speech.

## Run
```
cp .env.example .env.local   # fill Supabase URL + publishable key (+ optional AI keys)
npm install
npm run dev
```
Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; server-only and optional: `ANTHROPIC_API_KEY`, `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID`.

## Known limits
- Anyone with the publishable key can create rooms (rooms older than 12 h are purged on create). Rate limits on AI routes are per-instance in memory.
- Player names are user-typed and shown in the hall of fame: no profanity filter yet.
- The 24 prompts were written from memory of public events and need a fact-check pass.
