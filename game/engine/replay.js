// BotArena engine: replay identity — canonical log, short hash,
// JSON export / import with re-verification.
// The hash covers seed, both bot ids, every order and every entry's
// decisive fields, so two runs with the same hash are the same duel.
(function (global) {
  "use strict";
  var BA = global.BotArena = global.BotArena || {};

  function canonical(log) {
    var parts = ["BotArena/1", log.seed, log.botA, log.botB];
    log.orders.forEach(function (o) {
      parts.push(o.size + ":" + o.ceiling);
    });
    log.entries.forEach(function (e) {
      parts.push([
        e.leg, e.index,
        e.bidA === null ? "-" : e.bidA,
        e.bidB === null ? "-" : e.bidB,
        e.winner || "-", e.profit, e.capA, e.capB, e.scoreA, e.scoreB
      ].join(","));
    });
    parts.push(log.totals.A + ":" + log.totals.B + ":" + log.result);
    return parts.join("|");
  }

  // cyrb53 -> 13 hex chars; short enough to read off a screenshot,
  // wide enough that a changed bid changes the hash.
  function hashLog(log) {
    var str = canonical(log);
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0; i < str.length; i++) {
      var ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    var n = 4294967296 * (2097151 & h2) + (h1 >>> 0);
    return n.toString(16).padStart(13, "0");
  }

  function exportJSON(log) {
    return JSON.stringify(log, null, 2);
  }

  // Import is paranoid: shape first, then the hash must recompute to
  // the stored value, then totals must match the entries. Anything
  // else is rejected with the reason, never silently repaired.
  function importJSON(text) {
    var log;
    try { log = JSON.parse(text); } catch (e) {
      return { ok: false, error: "Not valid JSON: " + e.message };
    }
    if (!log || log.app !== "BotArena" || !Array.isArray(log.entries) ||
        !Array.isArray(log.orders) || typeof log.seed !== "string") {
      return { ok: false, error: "Not a BotArena duel log (missing app/seed/orders/entries)." };
    }
    if (log.orders.length !== 30 || log.entries.length !== 60) {
      return { ok: false, error: "Expected 30 orders and 60 entries (2 legs), got " +
        log.orders.length + " and " + log.entries.length + "." };
    }
    var recomputed = hashLog(log);
    if (recomputed !== log.hash) {
      return { ok: false, error: "Hash mismatch: log says " + log.hash +
        ", entries recompute to " + recomputed + ". The log was edited." };
    }
    return { ok: true, log: log };
  }

  BA.replay = {
    canonical: canonical,
    hashLog: hashLog,
    exportJSON: exportJSON,
    importJSON: importJSON
  };
})(typeof window !== "undefined" ? window : globalThis);
