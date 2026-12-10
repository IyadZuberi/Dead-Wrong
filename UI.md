# UI Design System

Original cartoon-sticker style. Bright, bouncy, high contrast. Do not copy any existing game's art, logos or characters.

## Colour tokens

- `--bg` #1B1146 deep indigo
- `--panel` #2A1B6B
- `--ink` #0E0830 outlines and shadows
- `--yellow` #FFD93D primary
- `--magenta` #FF4FA3
- `--cyan` #35E0FF
- `--lime` #8CFF4D correct
- `--danger` #FF5A5F wrong and death
- `--ghost` #8FA8FF ghost glow
- `--text` #FFF8E7

Answer tile colours: A magenta, B cyan, C yellow, D lime. Each tile also shows a big letter so colour is never the only cue.

## Type

- Display and buttons: Fredoka (700), via `next/font`.
- Body: Fredoka (500) or a plain sans.
- Big screen text at least 32px. Phone body at least 16px. Tap targets at least 56px.

## Style rules

- Flat fills, no gradients.
- 4px dark outline on every card, tile and avatar.
- Hard offset shadow: `box-shadow: 0 6px 0 var(--ink)`, no blur.
- Rounded corners, 20px on cards and 16px on tiles.
- Press effect: tiles move down 6px and lose their shadow.

## Motion (framer-motion)

- Spring transitions: stiffness around 300, damping around 18.
- Tiles pop in staggered 60ms apart.
- Idle wobble on avatars.
- Countdown ring that drains and turns red in the last 3 seconds.
- Reveal: the correct tile scales up with confetti, wrong tiles shake.
- Crash: screen shake, skid mark on the track.
- Death card: slides in like an emergency meeting card with a bounce.
- A "reduce motion" toggle removes shake and confetti.

## Screens

### Title (/)
Big logo "DEAD WRONG" with a cracked tombstone. Three chunky buttons: Play solo vs bots, Host a room, Join with code. Looping hook clip behind or beside the buttons (a death, then a ghost haunt).

### Big screen (/host/[code])
- Lobby: dark spaceship-style room, giant room code, QR code, jelly-blob avatars popping in.
- Race: top-down winding SVG track with kerbs, checkered finish line and start grid. Racers are avatar dots with name tags, positioned by `getPointAtLength(progress)`.
- Question: large question text at the top, four big answer tiles, countdown ring.
- Reveal: correct answer highlight, spin-outs animate on the track.
- Death card: avatar, name, narrator subtitle and roast line in a speech bubble.
- Ghosts: translucent avatars with trailing wisps along the track edge.
- Eye view toggle: shows the RLS policy blocking the living from the ghost channel.
- Ghost counter in a corner ("12 ghosts watching").

### Phone (/play/[code])
- Join: name field, avatar picker (random hats).
- Question: four huge tiles stacked, countdown ring at the top, strikes shown as three skulls.
- Result: quick correct or wrong flash and your rank.
- Ghost mode: whole screen desaturates to blue-purple with a glow. Spell cards (Scramble, Flip, Fake Timer, Blur, Trap) with cooldown bars and an energy meter. Ghost chat strip at the bottom.
- Haunted state (living players): the real effect happens (options reorder, screen flips, timer lies, options blur) with a small "a ghost is haunting you" toast.

### Solo (/solo)
Same race on one screen against 5 bots. Fast to start, one tap. Shows strikes, a ghost haunting you, and the narrator subtitles.

## Characters

Original jelly-blob avatars drawn in SVG: rounded body, two eyes, a random hat (crown, cone, propeller, mug, traffic cone), a body colour from the palette. No existing game's characters.

## Copy and tone

Short and punchy, all caps for titles, friendly and slightly unhinged. Roast lines under 20 words, PG-13. Example style: "That answer has big Cybertruck-window energy."

## Accessibility

- Contrast at least 4.5:1 for text.
- Letters on every answer tile.
- Reduce-motion toggle.
- Subtitles for every narrator line.
- Sound is optional and starts only after a tap.

## Sound

Narrator voice via ElevenLabs. Optional short effects for correct, wrong, death and haunt. Everything muted until the user taps "enable sound".
