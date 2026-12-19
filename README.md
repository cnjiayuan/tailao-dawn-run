# Tailao Dawn Run

A golden-hour browser flight game: thread twelve glowing gates over granite peaks, stepped
tea terraces, a river valley and a misty coastline at dawn, then land on the headland
runway. Original code, no libraries, no network requests — Canvas 2D pseudo-3D terrain,
a hand-drawn vintage tourer, lit cockpit gauges and synthesized WebAudio engine/wind/chimes.

## Play

Open `game/index.html` in a desktop browser (or `node serve.ts`, then http://localhost:8080).

- **W/S** pitch (stick forward = nose down) · **A/D** bank · **Q/E** rudder
- **Shift/Ctrl** throttle · **Space** boost · mouse also steers
- **C** cockpit/chase camera · **P** pause · **M** mute · **T** restart · **Enter** start

Score: 100+ per gate (centre bonus), 250 for landing, time bonus under the 2:30 par.
Pulsing stall warning below ~58 kt, plus a pulsing PULL UP ground-proximity warning when low and sinking;
terrain and sea are unforgiving.

## Layout

- `main.ts` — entry program (Node 22, stdlib only): copies `game/` + `screenshots/` to
  `$MAKEFUN_OUTPUT_DIR` (default `/output`) and writes `dossier.json` via the vendored
  `vendor/makefun-game.ts` (copied unchanged from the make.fun kit).
- `game/src/` — `config.js` constants, `terrain.js` analytic heightfield + biome lighting,
  `course.js` gates/runway, `render.js` pseudo-3D renderer, `aircraft.js` chase-view plane,
  `hud.js` flight HUD + cockpit, `input.js`, `audio.js`, `shots.js` staged screenshot scenes,
  `main.js` flight model + game states.
- `screenshots/` — 4 real renders of the game (`?shot=1..4`), 1280×720 JPEG.
- `shots.json` — how each screenshot was staged.

MIT licensed (see `LICENSE`).
