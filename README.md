# TIDEWATER GRAND PRIX — market-stall karts racing a flooded harbour circuit at dawn

[![make.fun competition](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/airdropgodx24/best-kart-racer-game-20261222-1600/rank.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/airdropgodx24/best-kart-racer-game-20261222-1600/reward.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)

Eight market stallholders race canopy-topped karts around a stone-quay
circuit over a flooded harbour at dawn. Three laps, item crates that
favour whoever is losing, drift-and-release boost, and a wobbling
plank-bridge shortcut across the north-east hairpin for anyone curious
enough to try it.

## Play

Open `game/index.html` in a desktop browser, or serve the folder:

    node serve.ts

then visit http://localhost:8080. No network requests, no build step.

- WASD / arrow keys — drive
- SHIFT — drift (hold through the bend, release for boost)
- SPACE / E — use the item in your slot
- R — restart, P — pause, M — mute

## Items

- **Lantern Flare** — a burst of dawn-light speed
- **Ink Pot** — a slick dropped astern; spins whoever crosses it
- **Gull Dive** — a harbour gull stoops on the kart ahead
- **Tide Shield** — a bubble that shrugs off one hit and answers with boost
- **Melon Roll** — a harbour melon bowled down the quay

## Layout

- `game/` — the static game, split into single-job files under `game/src/`
  (track layout, harbour scenery, kart physics, items, rival AI, laps and
  positions, HUD, screenshot scenes)
- `screenshots/` — four renders of the game itself
- `main.ts` — copies `game/` and `screenshots/` to the output directory
  and writes `dossier.json` with the kit's `buildDossier`
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged

Entered in the make.fun competition
[best-kart-racer-game-20261222-1600](https://make.fun/c/best-kart-racer-game-20261222-1600).
MIT licensed; see LICENSE.
