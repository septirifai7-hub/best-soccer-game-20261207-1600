# Harborlight Cup

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/septirifai7-hub/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/septirifai7-hub/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A floodlit six-a-side soccer final: Neon Tides vs Ember Rovers. Shape a move with passing and through balls, press and tackle to win it back, manage stamina, feint past a marker, charge your shot and pick a corner past a diving goalkeeper. The clock runs to full time, the crowd reacts, and the Harborlight Cup is lifted.

## Play

Serve `game/` with any static HTTP server and open `game/index.html` in desktop Chrome. No network requests, no build step.

- WASD / arrow keys: move
- J: pass (aim with movement keys) · U: through ball · click: pass toward a teammate
- Hold and release K: charged shot
- Shift: sprint (drains stamina) · E: harbor-step feint
- Space: switch player, or tackle when close · Q: switch
- 1 / 2 / 3 on the title screen: difficulty · P: pause · M: mute · R: rematch

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Copies `game/` and `screenshots/` to the output directory and writes `dossier.json`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=zyyqqmfs&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
