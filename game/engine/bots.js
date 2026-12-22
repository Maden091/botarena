// BotArena engine: the built-in bot roster.
// A bot is a pure function: decide(state, rng) -> integer bid | null (pass).
// state is only what the brief lets a bot see: the order size, the price
// ceiling, its own remaining capacity, plus bookkeeping it could keep
// itself (order index, own score, own wins). rng is a private seeded
// stream, so even the "random" bot replays bit-for-bit.
//
// Balance note from league testing: capacity (24) is scarcer than
// orders (30, average size 3), so profit per capacity unit beats
// raw volume. Bots that bid too cheap win early, starve, and hand
// the fat late orders to whoever kept capacity in reserve.
(function (global) {
  "use strict";
  var BA = global.BotArena = global.BotArena || {};

  function clampBid(target, s) {
    if (s.size > s.capacity) return null;
    var bid = Math.round(target);
    if (bid < s.cost + 1) bid = s.cost + 1;
    if (bid > s.ceiling) bid = s.ceiling;
    return bid;
  }
  function room(s) { return s.ceiling - s.cost; }

  var BOTS = [
    {
      id: "sprint", name: "Sprint", version: "1.0", color: "#ff5d47",
      tagline: "Underbids the field at 45% of the margin room; wins on volume.",
      decide: function (s) {
        if (s.size === 5 && s.capacity <= 8 && s.ordersLeft > 6) return null;
        return clampBid(s.cost + Math.max(1, Math.round(room(s) * 0.45)), s);
      }
    },
    {
      id: "marge", name: "Marge", version: "1.0", color: "#ffb703",
      tagline: "Bids a hair under the ceiling. Rich per order, wins few.",
      decide: function (s) {
        if (room(s) < 6) return null; // not worth the capacity
        if (s.ordersLeft <= 4) return clampBid(s.cost + Math.ceil(room(s) * 0.5), s);
        return clampBid(s.ceiling - 1, s);
      }
    },
    {
      id: "taktik-v1", name: "Taktik", version: "v1 cautious", color: "#4cc9f0",
      tagline: "Fixed 70% of the margin room; hoards capacity for small orders.",
      decide: function (s) {
        if (s.size >= 4 && s.capacity < 10 && s.ordersLeft > 5) return null;
        return clampBid(s.cost + Math.ceil(room(s) * 0.70), s);
      }
    },
    {
      id: "taktik-v2", name: "Taktik", version: "v2 adaptive", color: "#4361ee",
      tagline: "Prices by scarcity: capacity left vs orders left sets the margin.",
      decide: function (s) {
        var scarcity = (s.ordersLeft * 3) / Math.max(1, s.capacity);
        // v2 lesson over v1: margin per capacity unit decides.
        // Thin orders are skipped while capacity is scarce, fat
        // orders are contested harder, and the bid fraction orbits
        // v1's fixed 70% instead of underbidding it.
        var perUnit = room(s) / s.size;
        if (perUnit < 1.3 && scarcity > 1.6 && s.ordersLeft > 6) return null;
        var frac = scarcity > 2.2 ? 0.62 : scarcity > 1.4 ? 0.72 : 0.80;
        if (perUnit >= 3) frac -= 0.08; // fight for the fat ones
        if (s.ordersLeft <= 3) frac = 0.45; // spend it or lose it
        if (room(s) <= 2 && scarcity > 2.2 && s.ordersLeft > 4) return null;
        return clampBid(s.cost + Math.max(1, Math.round(room(s) * frac)), s);
      }
    },
    {
      id: "zufall-fix", name: "Zufall-fix", version: "1.0", color: "#b5179e",
      tagline: "Seeded pseudo-random bids. Chaotic, but replays exactly.",
      decide: function (s, rng) {
        if (rng() < 0.15) return null;
        return clampBid(s.cost + 1 + Math.floor(rng() * room(s)), s);
      }
    },
    {
      id: "schild", name: "Schild", version: "1.0", color: "#2a9d8f",
      tagline: "Keeps a shrinking reserve; only spends surplus capacity.",
      decide: function (s) {
        var reserve = Math.max(0, Math.floor((s.ordersLeft - 1) * 0.55));
        if (s.capacity - s.size < reserve && room(s) < 9) return null;
        return clampBid(s.cost + Math.ceil(room(s) * 0.60), s);
      }
    },
    {
      id: "jaeger", name: "Jäger", version: "1.0", color: "#7209b7",
      tagline: "Snipes fat-margin orders, ignores the scraps.",
      decide: function (s) {
        var late = s.ordersLeft <= 5;
        if (room(s) >= 8) return clampBid(s.cost + Math.round(room(s) * 0.45), s);
        if (late && room(s) >= 4) return clampBid(s.cost + Math.round(room(s) * 0.5), s);
        if (s.ordersLeft <= 2) return clampBid(s.cost + Math.max(1, Math.round(room(s) * 0.45)), s);
        return null;
      }
    }
  ];

  var byId = {};
  BOTS.forEach(function (b) { byId[b.id] = b; });

  BA.bots = {
    all: BOTS,
    byId: function (id) { return byId[id] || null; },
    label: function (b) { return b.name + " " + b.version; }
  };
})(typeof window !== "undefined" ? window : globalThis);
