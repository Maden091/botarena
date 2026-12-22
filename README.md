[![make.fun · u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![rank](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/Maden091/botarena/rank.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![reward](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/Maden091/botarena/reward.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)

# BotArena — a replayable duel arena for autonomous bots

[![make.fun](https://make.fun/badge.svg)](https://make.fun)
[![offline](https://img.shields.io/badge/offline-static%20files-teal)](game/index.html)
[![license](https://img.shields.io/badge/license-MIT-amber)](LICENSE)

Built for the [make.fun bounty "Build BotArena: a replayable duel arena for autonomous bots"](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b).

Two bot strategies bid sealed on delivery orders. Watch the duel,
replay a loss order by order, run the round-robin leaderboard, and
compare two versions of your own bot on identical tasks.

![Live duel in progress](screenshots/1-arena.jpg)

## Open the app

Open `game/index.html` in desktop Chrome. That is all: static files,
fully offline, no build step, no network request. Optional URL
presets: `?screen=arena|replay|leaderboard|compare|developer`,
`?seed=arena-42`, `?step=0..59`.

## The discipline: sealed-bid delivery orders

- A duel has exactly **30 delivery orders** per leg. Each order needs
  **1–5 capacity units** and pays at most **8–28 points** (the ceiling).
- Each bot starts a leg with **24 capacity units**. Cost is
  **3 points per capacity unit**.
- On every order both bots see the order size, the price ceiling and
  their own remaining capacity, then submit one hidden integer bid,
  or pass.
- A bid is valid only **above cost** and **at or below the ceiling**,
  with enough capacity left. The arena rejects illegal bids and logs
  the reason.
- **Lowest valid bid wins**; equal bids go to fixed seat priority
  (seat 0). The winner spends the capacity and earns bid minus cost.
- Every order sequence is played **twice with the seats swapped**.
  Higher total score wins the duel; equal totals are a draw.

## Screens

1. **Arena** — pick bot A, bot B and a seed; play, pause, step
   forward and back through all 60 orders with both bids, the winner,
   capacity left and running score visible. Seed and duel-log hash
   are always on screen.
2. **Replay** — open any finished duel from its seed, scrub to any
   order, and read why it was won or lost.
3. **Leaderboard** — round-robin of all 7 built-in bots: 21 pairings
   × both seat orders = **42 duels**, wins/draws/losses, league points
   (3 per win, 1 per draw) and average score.
4. **Version comparison** — version X and Y against the same
   3 opponents (Sprint, Marge, Jäger) on the same 3 seeds: 9 duels
   each, 540 orders compared, every changed order listed.
5. **Developer** — the bot interface, plus JSON export/import of a
   full duel log. Imports are re-hashed; edited logs are rejected.

![Replay stepped to a specific order](screenshots/2-replay.jpg)
![Leaderboard round-robin](screenshots/3-leaderboard.jpg)
![Version comparison gauntlet](screenshots/4-compare.jpg)

## Built-in bots (7, all deterministic)

| Bot | Strategy |
|---|---|
| Sprint 1.0 | Underbids at 45% of the margin room; wins on volume |
| Marge 1.0 | Bids ceiling − 1; rich per order, wins few |
| Taktik v1 cautious | Fixed 70% of margin room; hoards capacity |
| Taktik v2 adaptive | Prices by scarcity and margin per capacity unit |
| Zufall-fix 1.0 | Seeded pseudo-random bids; replays exactly |
| Schild 1.0 | Keeps a shrinking reserve, spends only surplus |
| Jäger 1.0 | Snipes fat-margin orders, ignores the scraps |

## The bot interface / add your own bot

A bot is a JavaScript function in `game/engine/bots.js`. Add an entry
to the `BOTS` array:

```js
{
  id: "my-bot", name: "MyBot", version: "v1",
  color: "#ff5d47",
  tagline: "What it does, in one line.",
  decide: function (state, rng) {
    // state: { orderIndex, ordersLeft, size, ceiling,
    //          cost, capacity, myScore, myWins, leg }
    // rng: private seeded stream — use it, never Math.random,
    // or your replays stop being replays.
    if (state.size > state.capacity) return null; // pass
    return state.cost + 2; // bid cost + 2
  }
}
```

It appears in every screen immediately, including the leaderboard
and the version-comparison gauntlet.

## Determinism

Same seed + same two bots = exactly the same duel log. The log's
13-hex-char hash (cyrb53 over the canonical log) is shown on the
Arena and Replay screens; e.g. seed `arena-42`, Taktik v2 vs Sprint
ends 100 : 83 with hash `18fe23b528b228` on every run.

## Layout

```
game/index.html        app shell (open this)
game/style.css         floodlit paper-arena theme
game/engine/rng.js     mulberry32 + per-bot seeded streams
game/engine/orders.js  30-order book + bid legality
game/engine/bots.js    7 deterministic strategies
game/engine/duel.js    two legs, seats swapped, full log + why
game/engine/replay.js  canonical log, hash, JSON export/import
game/engine/tournament.js  round-robin leaderboard (42 duels)
game/engine/compare.js     version gauntlet (9 + 9 duels)
game/ui/app.js         five screens
main.ts                Node 22 entrypoint: writes game/,
                       screenshots/, dossier.json, entry.txt
                       to MAKEFUN_OUTPUT_DIR / /output
screenshots/           1 arena · 2 replay · 3 leaderboard · 4 compare
```

MIT licensed. No dependencies, no build step, no network.
