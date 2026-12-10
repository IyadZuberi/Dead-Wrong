# Dead Wrong

A tech-culture **bluffing race**. Fool people to move forward, fall behind and you die, and the ghosts of the dead haunt the living.

Phones join by QR code or 4-letter room code (no app to install). A host screen (TV or laptop) runs the show. 4 to 8 seats; AI players fill empty seats, write lies, vote, and roast you.

**Live:** https://dead-wrong.vercel.app

![Landing page](docs/landing.png)

| Host lobby: scan the QR or type the code | Host voting screen |
|---|---|
| ![Host lobby](docs/host-lobby.png) | ![Host voting](docs/host-voting.png) |

| Phone controller | Caption the pet reveal |
|---|---|
| <img src="docs/phone-vote.png" width="260" alt="Phone voting screen"> | ![Caption reveal](docs/caption-reveal.png) |

## How it plays
A game mixes three round formats in blocks (for example 2 Bluff, then 2 Real-or-Fake, then 1 Caption):

1. **Bluff.** A tech fact or a famous tweet appears with a blank. Everyone writes a believable lie, then votes for the truth. AI players write lies too and vote from their own knowledge; they never see which option is true. Truth +15, each player you fool +8.
2. **Real or fake?** A tech headline. Everyone votes real or fake. The fake ones are about invented companies, never fake quotes from real people. Correct call +15.
3. **Caption the pet.** A player's photo is the prompt. Everyone writes a caption and votes for the funniest (you can't vote for your own). +10 per vote.

Points move your racer along the track. First to 100, or best after the last round, wins.

**Die and become a ghost** by scoring nothing two rounds running, or by sitting in dead last three rounds running. Ghosts scramble answers, flip screens, fake the timer, blur the options, and plant hidden traps that cost the first living racer to reach that score 6 points.

## Photos
Players can add a photo from their phone. It is cropped to a small square in the browser, held only for the length of the game, and deleted from the database when the game ends. Nothing is kept between games, so players upload again next time.

## Stack
Next.js (App Router), TypeScript, Tailwind, framer-motion on Vercel. Supabase Postgres and Realtime.

All game rules live in Postgres RPCs (`security definer`): clients never write tables, and the secrets (the truth, lies before voting, votes, player tokens) are never readable until revealed. Any client can nudge the phase machine, so a host leaving does not stall a game. The SQL is applied to the Supabase project and is not yet exported to this repo.

Optional AI, all server-side: Mistral (AI player lies and votes, roasts) and ElevenLabs (narrator voice). Without keys the game still works with stored decoy lies, canned roasts and browser speech.

## Run
```
cp .env.example .env.local   # fill Supabase URL + publishable key (+ optional AI keys)
npm install
npm run dev
```
Public env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
Server-only, optional: `MISTRAL_API_KEY`, `MISTRAL_MODEL` (default `mistral-small-latest`), `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID`.

## Known limits
- Anyone with the publishable key can create rooms (rooms older than 12 h are purged on create). Rate limits on the AI routes are per-instance, in memory.
- Player names are user-typed and shown in the hall of fame. There is no profanity filter yet.
- Prompts, tweets and headlines were written from memory of public events and still need a fact-check pass.
- Photos are not moderated; players are told not to upload anything they wouldn't show the room.
- Not yet tested on a large number of real phones at once.
