// BotArena engine: the delivery-order book.
// Brief rules, exactly: a duel has exactly 30 delivery orders, each
// needs 1 to 5 capacity units and pays at most 8 to 28 points.
// Cost is 3 points per capacity unit, so a ceiling must sit above
// cost or no valid bid could ever exist on that order.
(function (global) {
  "use strict";
  var BA = global.BotArena = global.BotArena || {};

  var RULES = {
    ordersPerDuel: 30,
    startCapacity: 24,
    costPerUnit: 3,
    minSize: 1,
    maxSize: 5,
    minCeiling: 8,
    maxCeiling: 28,
    legs: 2 // same sequence twice, seats swapped
  };

  function costOf(size) { return size * RULES.costPerUnit; }

  // Deterministic order book for a seed. Ceilings are drawn as
  // cost + margin, then clamped into the brief's 8..28 band; the
  // margin is at least 2 so the cheapest legal bid (cost + 1)
  // always fits under the ceiling.
  function generateOrders(seed) {
    var rng = BA.rng.fromSeed("orders:" + seed);
    var orders = [];
    for (var i = 0; i < RULES.ordersPerDuel; i++) {
      var size = BA.rng.intIn(rng, RULES.minSize, RULES.maxSize);
      var cost = costOf(size);
      var margin = BA.rng.intIn(rng, 2, 13);
      var ceiling = cost + margin;
      if (ceiling < RULES.minCeiling) ceiling = RULES.minCeiling;
      if (ceiling > RULES.maxCeiling) ceiling = RULES.maxCeiling;
      if (ceiling <= cost) ceiling = cost + 1; // size 5, cost 15: never binds, kept as a guard
      orders.push({
        index: i,
        id: "ORD-" + String(i + 1).padStart(2, "0"),
        size: size,
        cost: cost,
        ceiling: ceiling,
        marginRoom: ceiling - cost
      });
    }
    return orders;
  }

  // Why a bid is or is not legal. Returns null when valid.
  function bidProblem(bid, order, capacityLeft) {
    if (bid === null || bid === undefined) return "pass";
    if (!Number.isInteger(bid)) return "not an integer";
    if (bid <= order.cost) return "at or below cost " + order.cost;
    if (bid > order.ceiling) return "above ceiling " + order.ceiling;
    if (order.size > capacityLeft) return "needs " + order.size + " capacity, only " + capacityLeft + " left";
    return null;
  }

  BA.orders = {
    RULES: RULES,
    costOf: costOf,
    generate: generateOrders,
    bidProblem: bidProblem
  };
})(typeof window !== "undefined" ? window : globalThis);
