# Harbor Lights FC

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/mq050831/soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/mq050831/soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A 5-a-side top-down soccer game built for the [make.fun $100 best soccer game bounty](https://make.fun/bounty/best-soccer-game-20261207-1600).

**Harbor Lights FC vs Cinder Foxes** — a 3-minute match under the harbor lights. Original code, original canvas art, synthesised WebAudio sound. No network at runtime, no copied assets.

## Play

Open `game/index.html` in a desktop browser, or run `node serve.ts` and visit http://localhost:8080.

- **WASD / arrows** — move (control auto-switches to the home outfield player nearest the ball)
- **Space / J** — pass to the best-placed teammate
- **Click** — pass toward the click
- **K** — shoot; hold up to 0.6s to charge power (the ball rises)
- **Shift** — sprint (drains stamina; tired players are slower)
- **M** — mute
- **Enter / R** — kick off, restart after full time

Kick-off follows every goal (2.6s celebration), with throw-ins, goal kicks and corners. The away side plays with a full AI: pressing defenders, support runs, a goalkeeper that shadows the ball and dives at fast shots.

## Screenshots

Deterministic scenes via `?shot=start|play|goal|end&seed=1` — see `shots.json`.

## Layout

- `game/` — the playable game (static files, `index.html` at the root)
- `game/src/` — config, seeded RNG, input, audio, physics, teams/AI, render, shot scenes, main loop
- `main.ts` — entrypoint: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `serve.ts` — static server on :8080 (stdlib only)
- `screenshots/` — the four bounty screenshots

## License

MIT — see [LICENSE](LICENSE).
