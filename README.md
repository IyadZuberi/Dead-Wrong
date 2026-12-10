# Dead Wrong

A geek-culture trivia race where wrong answers kill you and the ghosts of the dead haunt the living. An AI narrator announces every death and an AI roasts you with a meme reference.

Built for Supabase Builder Day London (10 Dec 2026), solo, 90 minutes. Hosted on Vercel.

## One-sentence pitch

Everyone joins from their phone, answers geek-trivia to move their racer around a shared track, and when you die you become a ghost who scrambles the living players' screens and plants hidden traps.

## Why it works for judges and voters

- Clear in seconds: "trivia race, and the dead haunt you".
- Whole room participates, plus a 10-second solo mode (vs bots) so a voter can try it with nobody else online.
- Real Supabase use: anonymous Auth, Postgres with RLS, an RPC for scoring, Realtime (Postgres Changes, Presence, private Broadcast channels with Realtime Authorization), Edge Functions, Storage.
- Demo on stage: deaths, ghost haunts, the narrator.

## Game loop

1. Lobby: host screen shows a QR code and room code. Phones join (anonymous auth), pick a name and a jelly-blob avatar.
2. Question (15s): question on the big screen and phones. Pick A-D.
3. Reveal: correct answer shown. Fast correct answers move your racer the furthest. Slow or wrong answers spin you out and add a strike.
4. Death: three strikes and you are a ghost. The narrator announces it and the AI roasts you.
5. Haunt window: ghosts vote on one big haunt and spend energy on small ones.
6. Repeat until someone crosses the finish line or only ghosts remain.

## Modes

- Solo (`/solo`): you vs 5 bots. Bots can die and haunt. Works with no other players. This is what voters try.
- Multiplayer (`/host/[code]`, `/play/[code]`): host-driven rooms, bots fill empty slots.

## Ghost powers

- Scramble a living player's answer order.
- Flip a living player's screen.
- Fake the countdown.
- Blur the options.
- Plant a hidden oil-slick trap on a track segment (hidden from the living by RLS until triggered).
- Flag a question as wrong (3 flags skips it).
- Energy bar with cooldowns. Ghosts vote on one big haunt per round so it stays fair.

## Roasts and narrator

- Roast: one line of 20 words max, PG-13, includes a text-only meme reference, roasts the player (never a real person's character).
- Narrator: ElevenLabs text to speech. Fallback to browser speech synthesis. Needs a "tap to enable sound" step.
- Roast spice setting: wholesome, PG-13, savage.

## Trivia content

Geek culture only: tech drama, famous launch and demo fails, internet memes, gaming and hardware lore, Silicon Valley rebrands, and a "real or fake?" mini-game. Only well-documented public events. No rumours or private lives. Each question has one verifiable answer. Seed 30, verify by hand.

## Stack

- Next.js (App Router), TypeScript, Tailwind CSS, framer-motion
- Supabase: Auth, Postgres, Realtime, Edge Functions, Storage
- ElevenLabs (text to speech) and an LLM API (roasts), called only from Edge Functions
- Vercel for hosting

## Docs

- PLAN.md: build order and timeline
- SUPABASE.md: schema, RLS, RPC, Realtime, Edge Functions
- UI.md: visual design system
- CLAUDE.md: instructions for Claude Code

## Submission

- Public GitHub repo, live Vercel URL, connected Supabase project.
- Homepage title: "Dead Wrong".
- Homepage description: "A geek-trivia race where wrong answers kill you and the ghosts of the dead haunt the living."
- Homepage shows a looping hook clip (a death and a ghost haunt).
- Commit often. Do not resubmit (votes reset).
