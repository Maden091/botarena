// BotArena engine: leaderboard round-robin.
// Every pair of built-in bots plays both seat orders: duel 1 with
// A named first on the base seed, duel 2 with B named first on
// base seed + "-swap". Each duel already swaps seats internally
// across its two legs, so seat priority can never decide a table.
// League points: 3 per win, 1 per draw (brief rule).
(function (global) {
  "use strict";
  var BA = global.BotArena = global.BotArena || {};

  function emptyRow(bot) {
    return {
      botId: bot.id, label: BA.bots.label(bot), color: bot.color,
      played: 0, wins: 0, draws: 0, losses: 0,
      points: 0, scoreFor: 0, scoreAgainst: 0, orderWins: 0
    };
  }

  function record(rows, log) {
    var a = rows[log.botA], b = rows[log.botB];
    a.played++; b.played++;
    a.scoreFor += log.totals.A; a.scoreAgainst += log.totals.B;
    b.scoreFor += log.totals.B; b.scoreAgainst += log.totals.A;
    a.orderWins += log.orderWins.A; b.orderWins += log.orderWins.B;
    if (log.result === "A") { a.wins++; b.losses++; a.points += 3; }
    else if (log.result === "B") { b.wins++; a.losses++; b.points += 3; }
    else { a.draws++; b.draws++; a.points += 1; b.points += 1; }
  }

  function runRoundRobin(baseSeed) {
    var bots = BA.bots.all;
    var rows = {};
    bots.forEach(function (b) { rows[b.id] = emptyRow(b); });
    var duels = [];
    for (var i = 0; i < bots.length; i++) {
      for (var j = i + 1; j < bots.length; j++) {
        var first = BA.duel.run(baseSeed + ":" + bots[i].id + "-vs-" + bots[j].id, bots[i], bots[j]);
        var second = BA.duel.run(baseSeed + "-swap:" + bots[j].id + "-vs-" + bots[i].id, bots[j], bots[i]);
        record(rows, first); record(rows, second);
        duels.push(first, second);
      }
    }
    var table = Object.keys(rows).map(function (id) {
      var r = rows[id];
      r.avgScore = r.played ? r.scoreFor / r.played : 0;
      r.diff = r.scoreFor - r.scoreAgainst;
      return r;
    });
    table.sort(function (x, y) {
      return y.points - x.points || y.diff - x.diff ||
        y.avgScore - x.avgScore || x.label.localeCompare(y.label);
    });
    return { baseSeed: String(baseSeed), table: table, duels: duels };
  }

  BA.tournament = { runRoundRobin: runRoundRobin };
})(typeof window !== "undefined" ? window : globalThis);
