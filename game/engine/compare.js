// BotArena engine: version comparison.
// Version X and version Y of your bot face the SAME three opponents
// on the SAME seeds (brief rule), so every difference in the report
// is caused by the version change, never by luck of the draw.
// The report lists each order whose outcome changed between versions.
(function (global) {
  "use strict";
  var BA = global.BotArena = global.BotArena || {};

  // Default gauntlet: three opponents with opposite temperaments.
  var DEFAULT_OPPONENTS = ["sprint", "marge", "jaeger"];
  var DEFAULT_SEEDS = ["gauntlet-1", "gauntlet-2", "gauntlet-3"];

  function runGauntlet(bot, opponents, seeds) {
    var runs = [];
    opponents.forEach(function (opp) {
      seeds.forEach(function (seed) {
        var log = BA.duel.run(seed, bot, opp);
        runs.push({ opponent: opp.id, seed: seed, log: log });
      });
    });
    return runs;
  }

  function summarise(runs) {
    var s = { duels: runs.length, wins: 0, draws: 0, losses: 0, score: 0, conceded: 0 };
    runs.forEach(function (r) {
      s.score += r.log.totals.A;
      s.conceded += r.log.totals.B;
      if (r.log.result === "A") s.wins++;
      else if (r.log.result === "B") s.losses++;
      else s.draws++;
    });
    s.avgScore = s.duels ? s.score / s.duels : 0;
    return s;
  }

  // An order "changed" when the winner, the winning profit, or our
  // own bid differs between the X run and the Y run of the same duel.
  function changedOrders(runsX, runsY) {
    var changed = [];
    for (var k = 0; k < runsX.length; k++) {
      var ex = runsX[k].log.entries, ey = runsY[k].log.entries;
      for (var i = 0; i < ex.length; i++) {
        if (ex[i].winner !== ey[i].winner || ex[i].profit !== ey[i].profit ||
            ex[i].bidA !== ey[i].bidA) {
          changed.push({
            opponent: runsX[k].opponent, seed: runsX[k].seed,
            leg: ex[i].leg, index: ex[i].index, orderId: ex[i].orderId,
            size: ex[i].size, ceiling: ex[i].ceiling,
            bidX: ex[i].bidA, bidY: ey[i].bidA, bidOpp: ex[i].bidB,
            winnerX: ex[i].winner, winnerY: ey[i].winner,
            profitX: ex[i].winner === "A" ? ex[i].profit : 0,
            profitY: ey[i].winner === "A" ? ey[i].profit : 0
          });
        }
      }
    }
    return changed;
  }

  function compare(botX, botY, opponentIds, seeds) {
    var opponents = (opponentIds || DEFAULT_OPPONENTS).map(function (id) {
      return BA.bots.byId(id);
    }).filter(Boolean);
    var seedList = seeds || DEFAULT_SEEDS;
    var runsX = runGauntlet(botX, opponents, seedList);
    var runsY = runGauntlet(botY, opponents, seedList);
    var sumX = summarise(runsX), sumY = summarise(runsY);
    return {
      botX: botX.id, botY: botY.id,
      opponents: opponents.map(function (o) { return o.id; }),
      seeds: seedList,
      runsX: runsX, runsY: runsY,
      summaryX: sumX, summaryY: sumY,
      delta: {
        score: sumY.score - sumX.score,
        avgScore: sumY.avgScore - sumX.avgScore,
        wins: sumY.wins - sumX.wins,
        losses: sumY.losses - sumX.losses
      },
      changed: changedOrders(runsX, runsY)
    };
  }

  BA.compare = {
    run: compare,
    DEFAULT_OPPONENTS: DEFAULT_OPPONENTS,
    DEFAULT_SEEDS: DEFAULT_SEEDS
  };
})(typeof window !== "undefined" ? window : globalThis);
