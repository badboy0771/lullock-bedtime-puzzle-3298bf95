[![Lullock: the bedtime puzzle that dims you to sleep](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/competitions/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/badboy0771/lullock-bedtime-puzzle-3298bf95/rank.svg)](https://make.fun/competitions/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/badboy0771/lullock-bedtime-puzzle-3298bf95/reward.svg)](https://make.fun/competitions/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

# Lullock — The Slow Tide

A bedtime puzzle that dims you to sleep. One slow wheel, three crescent moons
riding it, three cradles fixed to the sky. Turn the wheel — drag it, or hold
← → — as slowly as you like. Each crescent that drifts into its cradle settles
there with a soft chime, the night grows one step darker, and the low tide-drone
grows one step quieter. When the third tide settles, the wheel stills, the moon
rises, and three slow breaths (in for four, out for six) close the night with
"sleep well".

There is no score, no timer, no fail state, and nothing fast. The whole point
is a calm wind-down for an adult who plays to switch off.

## How to open it

Serve `game/` with any static HTTP server and open `index.html` in desktop
Chrome. No install, no network — every file the app loads lives under `game/`,
and every sound is synthesised in the browser (WebAudio: a low drone and a soft
chime; nothing recorded).

```sh
node serve.ts
# open http://localhost:8080
```

## How a session goes

1. **Begin** — the night opens bright, the wheel barely turned, "begin the
   night" waiting. Sound starts on this first gesture, as browsers ask.
2. **Turn** — the wheel never turns faster than a slow drift (0.18 rad/s),
   however hard the player drags. The cradles sit 130° and 140° apart while
   the crescents ride 120° apart, so the three settle one at a time, each a
   small turn after the last. The awake cradle glows brighter as its crescent
   nears.
3. **Settle** — each settling dims the night one step (overlay 0 → 0.18 →
   0.36 → 0.55, eased over four seconds, never a jump) and quiets the drone
   one step (0.50 → 0.36 → 0.24 → 0.14, faded over four seconds).
4. **Breathe** — after a short rest, a circle swells for a four-second
   inhale and shrinks for a six-second exhale, three breaths, then "sleep
   well" and a soft "begin again".

## Method notes

- `game/src/puzzle.js` holds the session: the wheel, the three crescents, the
  settling rule, and the dim steps.
- `game/src/breathing.js` holds the closing cue: three breaths, in 4 s / out
  6 s, and the circle's swell.
- `game/src/audio.js` holds the sound: a synthesised drone (two low sines
  plus filtered noise like a faraway tide) and the settle chime.
- `game/src/render.js` paints one canvas: sky, stars, sea, wheel, cradles,
  crescents, moon, breathing circle, and the few words the night speaks.
- `game/src/input.js` reads drags and arrow keys, clamped so a yank still
  only asks for a gentle turn.
- `game/src/shots.js` stages the three screenshot scenes from the real
  session rules, at a fixed seed, so the same seed always gives the same
  frame: the opening, two tides settled, the breathing cue.

## Verification notes

- Headless play-through (Node, seeded): all three crescents settle in turn,
  dim rises 0 → 0.18 → 0.36 → 0.55, and the session reaches the breathing cue
  and then "sleep well".
- `main.ts` run from `/tmp` exits 0 and writes a valid `dossier.json`
  (11 source files, 3 screenshots).
- Screenshots taken in headless desktop Chrome at 1280×800, seed 1, and
  checked by eye: the opening, the dimmed middle, and the breathing cue each
  read at a glance.
