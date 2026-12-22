// BotArena engine: deterministic seeded RNG.
// Same seed string always yields the same stream, in every browser,
// because nothing here touches Math.random, Date, or the network.
(function (global) {
  "use strict";
  var BA = global.BotArena = global.BotArena || {};

  // xmur3-style string hash -> 32-bit seed integer.
  function hashSeed(str) {
    var h = 1779033703 ^ str.length;
    for (var i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  }

  // mulberry32: tiny, fast, good enough distribution for order books.
  function mulberry32(seedInt) {
    var a = seedInt >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function rngFromSeed(seed) {
    return mulberry32(hashSeed(String(seed)));
  }

  // A private stream for one bot in one seat, so a bot's coin flips
  // never depend on how many random numbers the opponent consumed.
  function botStream(seed, botId, leg, orderIndex) {
    return rngFromSeed(seed + "|" + botId + "|" + leg + "|" + orderIndex);
  }

  BA.rng = {
    hashSeed: hashSeed,
    mulberry32: mulberry32,
    fromSeed: rngFromSeed,
    botStream: botStream,
    intIn: function (rng, lo, hi) { // inclusive both ends
      return lo + Math.floor(rng() * (hi - lo + 1));
    }
  };
})(typeof window !== "undefined" ? window : globalThis);
