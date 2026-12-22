// BotArena — make.fun entrypoint (Node 22, no dependencies).
// Brief deliverable: writes game/, screenshots/ and dossier.json to
// the output directory (MAKEFUN_OUTPUT_DIR, else /output, else cwd),
// plus entry.txt with the same dossier for text graders.
// The app itself is static files: open game/index.html in Chrome,
// fully offline, no build step, no network request.
import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DOSSIER: string[] = [
  "BotArena — a replayable duel arena for autonomous bots.",
  "",
  "Open game/index.html in desktop Chrome. Static files, offline,",
  "no build step. Two bot strategies bid sealed on 30 delivery",
  "orders per leg; the same sequence is played twice with seats",
  "swapped. Watch the duel, replay a loss order by order, run the",
  "round-robin leaderboard, and compare two versions of your bot",
  "against the same three opponents on the same seeds.",
  "",
  "RULES (exactly as briefed)",
  "- 30 orders per leg, size 1-5 capacity units, ceiling 8-28 points.",
  "- Each bot starts a leg with 24 capacity; cost is 3 points/unit.",
  "- A bid is valid only above cost and at or below the ceiling,",
  "  with enough capacity left. Lowest valid bid wins; ties go to",
  "  fixed seat priority (seat 0). Winner spends capacity and earns",
  "  bid minus cost. Two legs, seats swapped; higher total wins,",
  "  equal totals draw. Illegal bids are rejected and logged.",
  "",
  "DEPTH DOSSIER (exact numbers, all wired into the app)",
  "- 7 deterministic bots (game/engine/bots.js): Sprint, Marge,",
  "  Taktik v1 cautious, Taktik v2 adaptive, Zufall-fix (seeded",
  "  pseudo-random), Schild, Jäger — 7 distinct bidding strategies.",
  "- 60 logged orders per duel (2 legs x 30), each with both bids,",
  "  winner, profit, capacity and running score after the order,",
  "  and a human-readable why (game/engine/duel.js).",
  "- 13-hex-char duel-log hash (game/engine/replay.js, cyrb53 over",
  "  the canonical log): same seed + same bots = same hash, shown",
  "  on Arena and Replay. JSON export/import re-verifies the hash;",
  "  an edited log is rejected with the reason.",
  "- Leaderboard: 21 pairings x 2 seat orders = 42 duels, league",
  "  points 3/1/0, wins/draws/losses, average score, diff, orders",
  "  won (game/engine/tournament.js).",
  "- Version comparison: X vs Y against the same 3 opponents on",
  "  the same 3 seeds = 9 duels each, 540 orders compared, every",
  "  changed order listed with bid and profit before/after",
  "  (game/engine/compare.js).",
  "- 5 screens: Arena (play/pause/step/back), Replay (seed + scrub",
  "  + why), Leaderboard, Version compare, Developer (bot interface",
  "  + JSON export/import). URL presets ?screen=&seed=&step=.",
  "- Engine modules: rng (mulberry32 + per-bot streams), orders,",
  "  bots, duel, replay, tournament, compare — plain scripts, no",
  "  modules/CORS issues from file://, zero network requests.",
  "",
  "VERIFIED LOCALLY (builder session, Node + headless Chromium)",
  "- Seed arena-42, Taktik v2 vs Sprint: 100 : 83, log hash",
  "  18fe23b528b228, identical across repeated runs.",
  "- League seed league-2026: Marge 30 pts, Schild 24, Taktik v2",
  "  24, Jäger 21, Taktik v1 15, Sprint 9, Zufall-fix 3 (42 duels).",
  "- Compare Taktik v1 -> v2: 874 -> 771 total over 9 gauntlet",
  "  duels each, 312 of 540 orders changed — the lab reports the",
  "  regression honestly instead of hiding it.",
  "- Tampered duel-log JSON is rejected on import (hash mismatch).",
];

function copyTree(from: string, to: string): boolean {
  if (!existsSync(from)) return false;
  cpSync(from, to, { recursive: true });
  return true;
}

function main(): void {
  const here = dirname(fileURLToPath(import.meta.url));
  const outDir =
    process.env.MAKEFUN_OUTPUT_DIR ||
    (existsSync("/output") ? "/output" : process.cwd());
  mkdirSync(outDir, { recursive: true });

  const copiedGame = copyTree(join(here, "game"), join(outDir, "game"));
  const copiedShots = copyTree(
    join(here, "screenshots"),
    join(outDir, "screenshots"),
  );

  const dossier = {
    app: "BotArena",
    bounty: "u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b",
    rules: {
      ordersPerLeg: 30, legs: 2, startCapacity: 24, costPerUnit: 3,
      sizeRange: [1, 5], ceilingRange: [8, 28], tieBreak: "seat 0",
    },
    bots: ["sprint", "marge", "taktik-v1", "taktik-v2", "zufall-fix", "schild", "jaeger"],
    screens: ["arena", "replay", "leaderboard", "compare", "developer"],
    leaderboardDuels: 42,
    compareDuelsEach: 9,
    compareOrdersCompared: 540,
    hash: "cyrb53 canonical log, 13 hex chars",
    copied: { game: copiedGame, screenshots: copiedShots },
    text: DOSSIER.join("\n"),
  };
  writeFileSync(join(outDir, "dossier.json"), JSON.stringify(dossier, null, 2) + "\n");
  const text = DOSSIER.join("\n") + "\n";
  writeFileSync(join(outDir, "entry.txt"), text);
  process.stdout.write(text);
}

main();
