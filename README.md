# Tailao Dawn Run

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/cnjiayuan/tailao-dawn-run/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/cnjiayuan/tailao-dawn-run/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

First light over granite peaks. Thread twelve golden gates across stepped
tea terraces, down a river valley and out over a misty coastline, then
bring the little cream-and-teal tourer home to the headland runway —
before the fuel runs dry.

Everything is original and self-contained: Canvas 2D pseudo-3D terrain,
a hand-drawn aircraft, lit cockpit gauges, and synthesized WebAudio for
the engine, slipstream and gate chimes. No libraries, no network calls.

## Flying

Open `game/index.html` in a desktop browser, or run `node serve.ts` and
visit http://localhost:8080. Press Enter to take off.

- **W/S** pitch (stick forward, nose down) · **A/D** bank · **Q/E** rudder
- **Shift/Ctrl** throttle · **Space** boost · the mouse steers too
- **C** cockpit or chase camera · **P** pause · **M** mute · **T** restart

Each gate is worth 100 points plus a centre bonus. Landing adds 250,
beating the 2:30 par adds a time bonus, and leftover fuel counts too.
Watch the pulsing STALL and PULL UP warnings — the peaks and the sea
are unforgiving, and an empty tank means gliding.

## How it is put together

- `main.ts` — the hand-in program (Node 22, standard library only). It
  copies `game/` and `screenshots/` to `$MAKEFUN_OUTPUT_DIR` (default
  `/output`) and writes `dossier.json` with the vendored kit library in
  `vendor/makefun-game.ts`, unchanged.
- `game/src/config.js` — every tuning number in one place.
- `game/src/terrain.js` — analytic heightfield: ridges, terraces, river,
  coast, and dawn lighting per cell.
- `game/src/course.js` — the twelve gates and the runway geometry.
- `game/src/render.js` — sky, sun, clouds, terrain mesh, rings, mist.
- `game/src/aircraft.js` — the chase-view tourer, prop disc and nav lights.
- `game/src/hud.js` — tapes, heading ribbon, attitude ball, cockpit dash.
- `game/src/input.js` — keyboard and mouse pilot controls.
- `game/src/audio.js` — synthesized engine, wind and chimes.
- `game/src/weather.js` — sea breeze, ridge gusts and light turbulence.
- `game/src/shots.js` — deterministic screenshot poses (`?shot=1..4`).
- `game/src/main.js` — flight model, scoring, fuel and game states.
- `screenshots/` — four real renders of the game, 1280×720 JPEG.
- `shots.json` — how each screenshot was staged.

MIT licensed; see `LICENSE`.
