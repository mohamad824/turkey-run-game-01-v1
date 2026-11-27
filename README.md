# turkey-run-game-01-v1 — GOBBLE DASH: The Great Thanksgiving Escape

[![turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/mohamad824/turkey-run-game-01-v1/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/mohamad824/turkey-run-game-01-v1/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

Gus the turkey flees Farmer Bram on Thanksgiving morning. Run automatically
to the right, jump fences and rolling pumpkins, slide under low branches and
thrown nets, dash through danger, and dodge falling carving knives — all the
way 1200 m to the wild woods. Three stumbles and dinner is served.

## How to play

- **Space / W / ↑** — jump
- **Shift / X** — dash (burst of speed, smashes through one obstacle)
- **↓ / S** — slide under branches and nets
- **M** — mute · **Mouse** — click menu buttons · **R / Enter** — restart

Pick up corn (+10) and rare golden feathers (+50). Watch the danger meter:
mud and stumbles let Farmer Bram close in. Three stages — Farmyard,
Cornfield, Wild Woods — each faster and meaner than the last.

## Run it

Serve `game/` with any static server, then open `game/index.html`:

```sh
python3 -m http.server 8000 --directory game
# open http://localhost:8000/index.html
```

Build the submission dossier:

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Tech

Pure canvas + vanilla JS, no libraries, no network requests, no external
assets — every sprite is vector art drawn in code, every sound is
synthesized with WebAudio. Source is split one job per file under
`game/src/`: `main.js` (loop + states), `turkey.js`, `farmer.js`,
`world.js`, `obstacles.js`, `pickups.js`, `hud.js`, `audio.js`, `input.js`.
