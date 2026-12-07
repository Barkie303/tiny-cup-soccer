# Tiny Cup: Marmot Striker

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Barkie303/tiny-cup-soccer/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Barkie303/tiny-cup-soccer/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A 5v5 arcade soccer final under the lights: the Marmots in orange against the Penguins in ice blue, one striped pitch, a bouncing crowd, and ninety seconds to lift a very small trophy.

## The match

You control the marmot nearest the ball. Dribble past penguin defenders, thread passes to teammates making runs, charge up a shot and beat a diving keeper. The penguins press, tackle, and counter-attack; both keepers track the ball, dive at shots, and punt the ball back into play. Goals bring confetti, a roaring crowd, and a kickoff for the team that conceded. The clock runs 0' to 90' over ninety real seconds, then full time decides who lifts the Tiny Cup.

Everything is drawn and synthesised in code: the mow-striped pitch with full markings and netted goals, marmots with ears and tails, penguins with beaks and flippers, a spinning pentagon ball, and WebAudio whistles, thumps, post dings, and goal cheers. No assets, no network, no libraries.

## Controls

| Input | Action |
| --- | --- |
| WASD / arrow keys | Move the highlighted marmot |
| Space | Pass to the teammate in the direction you face |
| Hold X or K, release | Charge and shoot (the meter fills green to red) |
| Shift | Sprint (drains the stamina bar) |
| Q or Tab | Switch to the next-nearest marmot |
| Mouse | Aim passes and shots; click to pass to a point |
| P or Esc | Pause |
| Enter | Kick off / play again |

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Or serve the `game/` folder with any static file server and open `game/index.html`. The game plays offline in a desktop browser from its own files.

Hand the entry in locally (writes `out/dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshot scenes: `?shot=start`, `?shot=play`, `?shot=end` (add `&seed=N` for a fixed match).

## License

MIT — see [LICENSE](LICENSE).
