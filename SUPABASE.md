# Supabase Integration

## Features used

Auth (anonymous sign-in), Database with RLS, Postgres RPC, Realtime (Postgres Changes, Presence, private Broadcast with Realtime Authorization), Edge Functions, Storage.

## Tables

- `rooms(code text primary key, phase text, question_index int, phase_deadline timestamptz, created_at timestamptz)`
  - phase: lobby, question, reveal, haunt, finished
- `players(id uuid primary key references auth.users, room_code text, name text, avatar jsonb, progress int default 0, strikes int default 0, status text default 'alive' check (status in ('alive','ghost')), is_bot bool default false, energy int default 3)`
- `questions(id int primary key, category text, text text, options jsonb)`
  - public select, no answers stored here
- `question_keys(question_id int primary key references questions, correct_index int)`
  - RLS enabled with no policies, so clients cannot read it
- `haunts(id bigint generated always as identity, room_code text, ghost_id uuid, target_id uuid, kind text, created_at timestamptz default now())`
  - kinds: scramble, flip, fake_timer, blur
- `traps(id bigint generated always as identity, room_code text, ghost_id uuid, segment int, triggered bool default false)`
- `disputes(question_id int, player_id uuid, primary key (question_id, player_id))`
- `runs(id bigint generated always as identity, player_id uuid, mode text, placement int, created_at timestamptz default now())`
  - solo and multiplayer results

## RLS rules

- `players`: anyone in a room can select rows of that room. A player can update only their own row (name, avatar). Progress, strikes and status change only through RPCs.
- `haunts` and `traps`: insert allowed only if the caller is a ghost in that room (exists on players where id = auth.uid() and status = 'ghost').
- `traps` select: ghosts see all rows in their room; living players see only rows where triggered = true.
- `questions`: public select. `question_keys`: no policies.
- `disputes`: insert only for the caller's own player id.

## RPCs (security definer)

- `submit_answer(question_id int, choice int, room_code text)`
  - Checks the deadline, compares with `question_keys`, adds progress for a fast correct answer (more for faster), adds a strike for wrong or slow, sets status to ghost at 3 strikes, returns the result.
- `place_trap(room_code text, segment int)`
  - Ghost only, spends energy.
- `resolve_traps(room_code text)`
  - Called after progress updates. Marks traps triggered when a living player's progress passes the segment, applies the spin-out.
- `cast_haunt(room_code text, target uuid, kind text)`
  - Ghost only, checks energy and cooldown.

## Realtime

- Postgres Changes on `players` and `rooms` drive the track and phases.
- Presence on the room channel shows who is in the lobby.
- Private Broadcast channel `ghosts:{room_code}` for ghost chat and haunt votes. Clients subscribe with `config: { private: true }`. Realtime Authorization uses RLS on `realtime.messages` so only ghosts in that room can join.
- Host page is the single fan-out for game state.

## Edge Functions

- `roast`: input question text, the player's answer, the correct answer, response time, strikes. Output one line of 20 words max, PG-13, text-only meme reference, roasting the player and never a real person's character. Calls an LLM, key in a secret.
- `narrate`: input text. Calls ElevenLabs text to speech with the voice ID from a secret, caches the audio in Storage keyed by a hash of text and voice, returns a URL. Host plays it. Fallback is browser speech synthesis.
- Pre-generate the next round's lines while the current round plays.

## Secrets

Edge Function secrets: `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID`, `LLM_API_KEY`.
Vercel env: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
Never commit keys.

## Storage

Bucket `narration` (public read) for cached narrator audio.

## Security notes

- Correct answers are never sent to clients before reveal.
- All state-changing game actions go through RPCs, not direct table writes.
- Rate-limit haunts through energy and cooldown in the RPC.
