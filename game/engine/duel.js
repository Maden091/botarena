// BotArena engine: one duel = the same 30-order sequence played
// twice with the seats swapped (brief rule). Seat 0 wins tied bids,
// so swapping seats is what makes the duel fair. Higher total score
// across both legs wins; equal totals are a draw.
(function (global) {
  "use strict";
  var BA = global.BotArena = global.BotArena || {};
  var RULES = BA.orders.RULES;

  function visibleState(order, capacity, score, wins, leg) {
    return {
      orderIndex: order.index,
      ordersTotal: RULES.ordersPerDuel,
      ordersLeft: RULES.ordersPerDuel - order.index,
      size: order.size,
      ceiling: order.ceiling,
      cost: order.cost,
      capacity: capacity,
      myScore: score,
      myWins: wins,
      leg: leg
    };
  }

  function explain(entry, nameA, nameB) {
    var a = entry.bidA, b = entry.bidB;
    if (a === null && b === null) return "Both passed — order unfilled, nobody spends capacity.";
    if (b === null) return nameA + " wins unopposed at " + a + " (profit " + entry.profit + ").";
    if (a === null) return nameB + " wins unopposed at " + b + " (profit " + entry.profit + ").";
    if (a === b) return "Tied at " + a + " — fixed seat priority gives it to seat 0 (" +
      (entry.winnerSeat === 0 ? nameA : nameB) + "), profit " + entry.profit + ".";
    var winnerName = entry.winner === "A" ? nameA : nameB;
    var winBid = entry.winner === "A" ? a : b;
    var loseBid = entry.winner === "A" ? b : a;
    return winnerName + " underbids " + loseBid + " with " + winBid +
      " and banks " + entry.profit + " profit.";
  }

  // botA / botB are bot objects from BA.bots. Returns the full log:
  // every order of both legs, with bids, winner, capacity and score
  // after the order, and a human-readable why for the replay screen.
  function runDuel(seed, botA, botB) {
    var orders = BA.orders.generate(seed);
    var entries = [];
    var totals = { A: 0, B: 0 };
    var wins = { A: 0, B: 0 };

    for (var leg = 0; leg < RULES.legs; leg++) {
      // Leg 0: A sits in seat 0. Leg 1: seats swapped, B has priority.
      var seatOf = leg === 0 ? { A: 0, B: 1 } : { A: 1, B: 0 };
      var cap = { A: RULES.startCapacity, B: RULES.startCapacity };
      var legScore = { A: 0, B: 0 };
      var legWins = { A: 0, B: 0 };

      for (var i = 0; i < orders.length; i++) {
        var order = orders[i];
        var bid = {};
        bid.A = botA.decide(
          visibleState(order, cap.A, legScore.A, legWins.A, leg),
          BA.rng.botStream(seed, botA.id, leg, i));
        bid.B = botB.decide(
          visibleState(order, cap.B, legScore.B, legWins.B, leg),
          BA.rng.botStream(seed, botB.id, leg, i));

        // The arena, not the bot, is the referee: illegal bids are
        // recorded as rejected and treated as a pass.
        var problem = {
          A: BA.orders.bidProblem(bid.A, order, cap.A),
          B: BA.orders.bidProblem(bid.B, order, cap.B)
        };
        var validA = problem.A === null, validB = problem.B === null;

        var winner = null, profit = 0;
        if (validA && validB) {
          if (bid.A < bid.B) winner = "A";
          else if (bid.B < bid.A) winner = "B";
          else winner = seatOf.A === 0 ? "A" : "B"; // tie -> seat 0
        } else if (validA) winner = "A";
        else if (validB) winner = "B";

        if (winner) {
          profit = bid[winner] - order.cost;
          cap[winner] -= order.size;
          legScore[winner] += profit;
          legWins[winner] += 1;
        }

        var entry = {
          leg: leg, index: i, orderId: order.id,
          size: order.size, cost: order.cost, ceiling: order.ceiling,
          bidA: validA ? bid.A : null, bidB: validB ? bid.B : null,
          rawBidA: bid.A, rawBidB: bid.B,
          problemA: problem.A, problemB: problem.B,
          seatA: seatOf.A,
          winner: winner,
          winnerSeat: winner ? seatOf[winner] : null,
          profit: profit,
          capA: cap.A, capB: cap.B,
          scoreA: totals.A + legScore.A, scoreB: totals.B + legScore.B,
          legScoreA: legScore.A, legScoreB: legScore.B
        };
        entry.why = explain(entry, BA.bots.label(botA), BA.bots.label(botB));
        entries.push(entry);
      }
      totals.A += legScore.A; totals.B += legScore.B;
      wins.A += legWins.A; wins.B += legWins.B;
    }

    var result = totals.A > totals.B ? "A" : totals.B > totals.A ? "B" : "draw";
    var log = {
      app: "BotArena", version: 1,
      seed: String(seed),
      botA: botA.id, botB: botB.id,
      orders: orders, entries: entries,
      totals: totals, orderWins: wins, result: result
    };
    log.hash = BA.replay.hashLog(log);
    return log;
  }

  BA.duel = { run: runDuel, explain: explain };
})(typeof window !== "undefined" ? window : globalThis);
