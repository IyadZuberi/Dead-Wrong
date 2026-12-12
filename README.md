<h1 align="center">Dead Wrong</h1>

<p align="center">
  <b>A tech-culture bluffing race.</b> Fool people to move forward, fall behind and you die, and the ghosts of the dead haunt the living.
</p>

<p align="center">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-App%20Router-000000?logo=nextdotjs&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white">
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Postgres%20%2B%20Realtime-3ECF8E?logo=supabase&logoColor=white">
  <img alt="Deployed on Vercel" src="https://img.shields.io/badge/deployed%20on-Vercel-000000?logo=vercel&logoColor=white">
  <img alt="Players" src="https://img.shields.io/badge/players-4%E2%80%938-informational">
</p>

<p align="center">
  <a href="https://dead-wrong.vercel.app"><b>Play it live: dead-wrong.vercel.app</b></a>
</p>

<p align="center">
  <img src="docs/landing.png" width="900" alt="Dead Wrong landing page">
</p>

---

## Table of contents
- [What it is](#what-it-is)
- [Screenshots](#screenshots)
- [How it plays](#how-it-plays)
- [How it works](#how-it-works)
- [Getting started](#getting-started)
- [Project structure](#project-structure)
- [Tech stack](#tech-stack)
- [Privacy and safety](#privacy-and-safety)
- [Known limits](#known-limits)
- [Roadmap](#roadmap)
- [Team](#team)
- [License](#license)

---

## What it is

Phones join by QR code or a 4-letter room code, with no app to install. A host screen (TV or laptop) runs the show. 4 to 8 seats; **AI players** fill empty seats, write lies, vote, and roast you.

---

## Screenshots

| Host lobby: scan the QR or type the code | Host voting screen |
|---|---|
| ![Host lobby](docs/host-lobby.png) | ![Host voting](docs/host-voting.png) |

| Phone controller | Caption the pet reveal |
|---|---|
| <img src="docs/phone-vote.png" width="260" alt="Phone voting screen"> | ![Caption reveal](docs/caption-reveal.png) |

---

## How it plays

A game mixes three round formats in blocks (for example 2 Bluff, then 2 Real-or-Fake, then 1 Caption):

1. **Bluff.** A tech fact or a famous tweet appears with a blank. Everyone writes a believable lie, then votes for the truth. AI players write lies too and vote from their own knowledge; they never see which option is true. Truth +15, each player you fool +8.
2. **Real or fake?** A tech headline. Everyone votes real or fake. The fake ones are about invented companies, never fake quotes from real people. Correct call +15.
3. **Caption the pet.** A player's photo is the prompt. Everyone writes a caption and votes for the funniest (you can't vote for your own). +10 per vote.

Points move your racer along the track. First to 100, or best after the last round, wins.

**Die and become a ghost** by scoring nothing two rounds running, or by sitting in dead last three rounds running. Ghosts scramble answers, flip screens, fake the timer, blur the options, and plant hidden traps that cost the first living racer to reach that score 6 points.

---

## How it works

```mermaid
flowchart LR
  subgraph Browsers
    H["Host screen<br/>TV or laptop<br/>/host/CODE"]
    P["Phones<br/>/play, QR or 4-letter code"]
  end
  subgraph SB["Supabase"]
    DB[("Postgres<br/>game rules in security definer RPCs<br/>RLS: clients never write tables")]
    RT["Realtime<br/>change pings"]
  end
  subgraph API["Next.js API routes (Vercel)"]
    L["/api/ai/lies"]
    V["/api/ai/votes"]
    R["/api/roast"]
    T["/api/tts"]
  end
  P -- "RPC: join, submit, vote" --> DB
  H -- "RPC: get_state, tick" --> DB
  DB --> RT
  RT -- "rooms, players, events" --> H
  RT -- "rooms, players, events" --> P
  H -- "host token" --> API
  L --> M["Mistral<br/>AI lies, votes, roasts"]
  V --> M
  R --> M
  T --> E["ElevenLabs<br/>narrator voice"]
  API -- "bot_* RPCs" --> DB
```

- **All game rules live in Postgres RPCs** (`security definer`). Clients never write tables, and the secrets (the truth, lies before voting, votes, player tokens) are never readable until revealed.
- **One hook, `useGame`, drives both the TV and the phones.** Realtime pings plus a 2.5 s poll call `get_state`. Any client may call `tick`, which advances the phase machine when the server clock or everyone's submissions say so, so a host leaving does not stall a game.
- **AI is optional and server-side.** The AI routes check the host token, are rate limited per room, and fall back to stored decoy lies, canned roasts and browser speech when there is no key or a call fails.

---

## Getting started

### Requirements
- Node.js and npm
- A Supabase project (URL and publishable key)
- Optional: Mistral and ElevenLabs API keys

### Run it locally
```bash
cp .env.example .env.local   # fill in the Supabase URL and publishable key (+ optional AI keys)
npm install
npm run dev
```

### Environment variables

| Variable | Where | Needed |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | public | yes |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | public | yes |
| `MISTRAL_API_KEY` | server only | optional (AI players, roasts) |
| `MISTRAL_MODEL` | server only | optional, default `mistral-small-latest` |
| `ELEVENLABS_API_KEY` | server only | optional (narrator voice) |
| `ELEVENLABS_VOICE_ID` | server only | optional |

> The database schema and RPCs live in the Supabase project and are not yet exported to this repo (see [Roadmap](#roadmap)), so running your own copy needs that SQL first. [`SUPABASE.md`](SUPABASE.md) is the original design note.

---

## Project structure

```
.
├── app/
│   ├── page.tsx                 Landing page
│   ├── host/[code]/page.tsx     Host screen (TV or laptop)
│   ├── play/page.tsx            Phone controller
│   └── api/
│       ├── ai/lies/             AI players write lies
│       ├── ai/votes/            AI players vote
│       ├── roast/               Narrator roast lines
│       └── tts/                 ElevenLabs narrator voice
├── components/                  Avatar, Blob, Track, shared UI
├── lib/
│   ├── useGame.ts               Realtime + poll hook shared by host and phones
│   ├── game.ts                  Round labels, haunts, seeded shuffle, photo crop
│   ├── server.ts                Host auth, rate limit, Mistral client, canned fallbacks
│   ├── supabase.ts              Browser client
│   └── types.ts                 Shared types
├── docs/                        Screenshots
└── PLAN.md · SUPABASE.md · UI.md   Build plan, backend design note, UI spec
```

---

## Tech stack

| Layer | Choice |
|---|---|
| App | Next.js (App Router), React 19, TypeScript |
| Styling and motion | Tailwind CSS 4, framer-motion |
| Backend | Supabase Postgres and Realtime. Game rules in `security definer` RPCs; RLS blocks direct writes |
| AI (optional) | Mistral for AI player lies, votes and roasts; ElevenLabs for the narrator voice |
| Joining | `qrcode.react` for the lobby QR code |
| Hosting | Vercel |

---

## Privacy and safety

- **Photos:** players can add a photo from their phone. It is cropped to a small square in the browser, held only for the length of the game, and deleted from the database when the game ends. Nothing is kept between games, so players upload again next time.
- **Secrets stay hidden:** the truth, lies before voting, votes and player tokens are not readable until revealed.
- **Keys:** AI and voice keys are server-side only; only the Supabase URL and publishable key reach the browser.

---

## Known limits

- Anyone with the publishable key can create rooms (rooms older than 12 h are purged on create). Rate limits on the AI routes are per-instance, in memory.
- Player names are user-typed and shown in the hall of fame. There is no profanity filter yet.
- Prompts, tweets and headlines were written from memory of public events and still need a fact-check pass.
- Photos are not moderated; players are told not to upload anything they wouldn't show the room.
- Not yet tested on a large number of real phones at once.

---

## Roadmap

- [x] Three round formats: Bluff, Real or fake, Caption the pet
- [x] AI players that write lies, vote and roast
- [x] Ghosts with haunts and hidden traps
- [x] Phones join by QR or room code, with no app to install
- [x] Narrator voice with a browser-speech fallback
- [ ] Export the SQL schema and RPCs into this repo
- [ ] Profanity filter on player names
- [ ] Fact-check pass over every prompt, tweet and headline
- [ ] Photo moderation
- [ ] Shared (not per-instance) rate limits on the AI routes
- [ ] Test with a large number of real phones at once

---

## Team

Built by [@IyadZuberi](https://github.com/IyadZuberi).

## License

No licence has been chosen yet, so all rights are reserved for now.
