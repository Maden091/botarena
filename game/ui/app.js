// BotArena UI: five screens over the deterministic engine.
// Arena (live duel, play/pause/step/back), Replay (seed + scrub +
// why), Leaderboard (round-robin), Version compare (gauntlet),
// Developer (interface + JSON export/import).
(function () {
  "use strict";
  var BA = window.BotArena;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  };

  function fillBotSelect(sel, selectedId) {
    sel.innerHTML = BA.bots.all.map(function (b) {
      return '<option value="' + b.id + '"' +
        (b.id === selectedId ? " selected" : "") + ">" +
        esc(BA.bots.label(b)) + "</option>";
    }).join("");
  }
  fillBotSelect($("arena-bot-a"), "taktik-v2");
  fillBotSelect($("arena-bot-b"), "sprint");
  fillBotSelect($("replay-bot-a"), "taktik-v2");
  fillBotSelect($("replay-bot-b"), "sprint");
  fillBotSelect($("compare-x"), "taktik-v1");
  fillBotSelect($("compare-y"), "taktik-v2");

  // ---------- shared duel stage rendering ----------
  function botCard(side, bot, entry, log) {
    var bid = side === "A" ? entry.bidA : entry.bidB;
    var cap = side === "A" ? entry.capA : entry.capB;
    var score = side === "A" ? entry.scoreA : entry.scoreB;
    var isWinner = entry.winner === side;
    return '<div class="card bot-card' + (isWinner ? " winner" : "") +
      '" style="--bot:' + bot.color + '">' +
      '<div class="avatar"></div>' +
      '<div class="bot-name">' + esc(BA.bots.label(bot)) + "</div>" +
      '<div class="bot-tag">' + esc(bot.tagline) + "</div>" +
      '<div class="bid">' + (bid === null ? "pass" : bid) +
      " <small>" + (bid === null ? "no bid" : "points bid") + "</small></div>" +
      '<div class="score">Score ' + score + " · seat " +
      (side === "A" ? entry.seatA : 1 - entry.seatA) +
      (isWinner ? " · ★ wins order (+" + entry.profit + ")" : "") + "</div>" +
      '<div class="meter"><i style="width:' + (cap / 24 * 100) + '%"></i></div>' +
      '<div class="hint">Capacity left: <b>' + cap + " / 24</b></div></div>";
  }

  function stageHTML(log, step) {
    var entry = log.entries[step];
    var botA = BA.bots.byId(log.botA), botB = BA.bots.byId(log.botB);
    var crates = "";
    for (var i = 0; i < entry.size; i++) crates += '<div class="crate"></div>';
    var chips = "", lastLeg = -1;
    log.entries.forEach(function (e, idx) {
      if (e.leg !== lastLeg) {
        chips += '<div class="leg-sep">LEG ' + (e.leg + 1) +
          (e.leg === 0 ? " — A has seat priority" : " — seats swapped, B has seat priority") + "</div>";
        lastLeg = e.leg;
      }
      var cls = "chip";
      if (idx < step || idx === step) {
        cls += e.winner === "A" ? " done-a" : e.winner === "B" ? " done-b" : " done-none";
      }
      if (idx === step) cls += " now";
      chips += '<button class="' + cls + '" data-step="' + idx + '" title="' +
        e.orderId + '">' + (e.index + 1) + "</button>";
    });
    var finished = step === log.entries.length - 1;
    var banner = "";
    if (finished) {
      banner = '<div class="result-banner">' +
        (log.result === "draw"
          ? "Draw — " + log.totals.A + " : " + log.totals.B
          : esc(BA.bots.label(log.result === "A" ? botA : botB)) + " wins the duel " +
            log.totals.A + " : " + log.totals.B) + "</div>";
    }
    return '<div class="duel-head">' +
      '<span class="seedline">seed <b>' + esc(log.seed) + '</b> · log hash <b>' +
      log.hash + "</b></span>" +
      '<span class="legline">Leg ' + (entry.leg + 1) + " / 2 · Order " +
      (entry.index + 1) + " / 30 · step " + (step + 1) + " / 60</span></div>" +
      '<div class="stage-grid">' + botCard("A", botA, entry, log) +
      '<div class="card order-card"><div class="order-id">' + entry.orderId +
      ' · sealed bids revealed</div>' +
      '<div class="order-size">' + entry.size + " <small>capacity units</small></div>" +
      '<div class="crates">' + crates + "</div>" +
      '<div class="order-facts"><span class="fact">ceiling ' + entry.ceiling +
      '</span><span class="fact">cost ' + entry.cost +
      '</span><span class="fact">margin room ' + (entry.ceiling - entry.cost) +
      "</span></div>" +
      '<div class="why">' + esc(entry.why) + "</div></div>" +
      botCard("B", botB, entry, log) + "</div>" + banner +
      '<div class="timeline">' + chips + "</div>";
  }

  // ---------- Arena ----------
  var arena = { log: null, step: 0, timer: null };
  function arenaRender() {
    $("arena-stage").innerHTML = stageHTML(arena.log, arena.step);
    $("arena-stage").querySelectorAll(".chip").forEach(function (chip) {
      chip.addEventListener("click", function () {
        arenaPause(); arena.step = Number(chip.dataset.step); arenaRender();
      });
    });
  }
  function arenaNew() {
    arenaPause();
    arena.log = BA.duel.run($("arena-seed").value || "arena-42",
      BA.bots.byId($("arena-bot-a").value), BA.bots.byId($("arena-bot-b").value));
    arena.step = 0; arenaRender();
  }
  function arenaPause() {
    if (arena.timer) { clearInterval(arena.timer); arena.timer = null; }
    $("arena-play").textContent = "▶ Play";
  }
  $("arena-new").addEventListener("click", arenaNew);
  $("arena-swap").addEventListener("click", function () {
    var a = $("arena-bot-a").value;
    $("arena-bot-a").value = $("arena-bot-b").value;
    $("arena-bot-b").value = a; arenaNew();
  });
  $("arena-step").addEventListener("click", function () {
    arenaPause();
    arena.step = Math.min(59, arena.step + 1); arenaRender();
  });
  $("arena-back").addEventListener("click", function () {
    arenaPause();
    arena.step = Math.max(0, arena.step - 1); arenaRender();
  });
  $("arena-play").addEventListener("click", function () {
    if (arena.timer) { arenaPause(); return; }
    if (arena.step >= 59) arena.step = 0;
    $("arena-play").textContent = "⏸ Pause";
    arena.timer = setInterval(function () {
      if (arena.step >= 59) { arenaPause(); return; }
      arena.step++; arenaRender();
    }, Number($("arena-speed").value));
  });

  // ---------- Replay ----------
  var replay = { log: null, step: 0 };
  function replayRender() {
    $("replay-stage").innerHTML = stageHTML(replay.log, replay.step);
    $("replay-scrub").value = replay.step;
    $("replay-stage").querySelectorAll(".chip").forEach(function (chip) {
      chip.addEventListener("click", function () {
        replay.step = Number(chip.dataset.step); replayRender();
      });
    });
  }
  function replayOpen(log) {
    replay.log = log || BA.duel.run($("replay-seed").value || "arena-42",
      BA.bots.byId($("replay-bot-a").value), BA.bots.byId($("replay-bot-b").value));
    replay.step = 0; replayRender();
  }
  $("replay-open").addEventListener("click", function () { replayOpen(null); });
  $("replay-step").addEventListener("click", function () {
    replay.step = Math.min(59, replay.step + 1); replayRender();
  });
  $("replay-back").addEventListener("click", function () {
    replay.step = Math.max(0, replay.step - 1); replayRender();
  });
  $("replay-scrub").addEventListener("input", function () {
    replay.step = Number(this.value); replayRender();
  });

  // ---------- Leaderboard ----------
  function leagueRun() {
    var seed = $("league-seed").value || "league-2026";
    var result = BA.tournament.runRoundRobin(seed);
    $("league-meta").textContent = result.duels.length + " duels · " +
      BA.bots.all.length + " bots · every pair, both seat orders · seed " + seed;
    var rows = result.table.map(function (r, i) {
      return '<tr class="' + (i === 0 ? "top" : "") + '"><td>' + (i + 1) +
        '. <span class="dot" style="background:' + r.color + '"></span>' +
        esc(r.label) + "</td><td>" + r.played + "</td><td>" + r.wins +
        "</td><td>" + r.draws + "</td><td>" + r.losses + "</td><td><b>" +
        r.points + "</b></td><td>" + r.avgScore.toFixed(1) + "</td><td>" +
        (r.diff >= 0 ? "+" : "") + r.diff + "</td><td>" + r.orderWins +
        "</td></tr>";
    }).join("");
    $("leaderboard-stage").innerHTML = '<div class="card"><table><thead><tr>' +
      "<th>Bot</th><th>Played</th><th>W</th><th>D</th><th>L</th>" +
      "<th>League pts (3/1/0)</th><th>Avg score</th><th>Diff</th>" +
      "<th>Orders won</th></tr></thead><tbody>" + rows + "</tbody></table>" +
      '<p class="hint">Deterministic: re-running with seed “' + esc(seed) +
      '” reproduces this table exactly. Change the seed to reshuffle the order books.</p></div>';
  }
  $("league-run").addEventListener("click", leagueRun);

  // ---------- Version comparison ----------
  function compareRun() {
    var botX = BA.bots.byId($("compare-x").value);
    var botY = BA.bots.byId($("compare-y").value);
    var r = BA.compare.run(botX, botY);
    function sumRow(label, s) {
      return "<tr><td>" + esc(label) + "</td><td>" + s.duels + "</td><td>" +
        s.wins + "</td><td>" + s.draws + "</td><td>" + s.losses +
        "</td><td><b>" + s.score + "</b></td><td>" + s.avgScore.toFixed(1) +
        "</td></tr>";
    }
    var d = r.delta;
    var deltaCls = d.score >= 0 ? "delta-pos" : "delta-neg";
    var changedRows = r.changed.slice(0, 60).map(function (c) {
      return "<tr><td>" + esc(c.opponent) + " · " + esc(c.seed) +
        "</td><td>leg " + (c.leg + 1) + " " + c.orderId + "</td><td>" +
        c.size + "u / ceil " + c.ceiling + "</td><td>" +
        (c.bidX === null ? "pass" : c.bidX) + " → " +
        (c.bidY === null ? "pass" : c.bidY) + "</td><td>" +
        (c.bidOpp === null ? "pass" : c.bidOpp) + "</td><td>" +
        c.profitX + " → " + c.profitY + "</td></tr>";
    }).join("");
    $("compare-stage").innerHTML =
      '<div class="card"><table><thead><tr><th>Version</th><th>Duels</th>' +
      "<th>W</th><th>D</th><th>L</th><th>Total score</th><th>Avg</th></tr></thead>" +
      "<tbody>" + sumRow("X · " + BA.bots.label(botX), r.summaryX) +
      sumRow("Y · " + BA.bots.label(botY), r.summaryY) + "</tbody></table>" +
      '<p>Difference (Y − X): <span class="' + deltaCls + '">' +
      (d.score >= 0 ? "+" : "") + d.score + " total score</span> (" +
      (d.avgScore >= 0 ? "+" : "") + d.avgScore.toFixed(1) + " per duel, " +
      (d.wins >= 0 ? "+" : "") + d.wins + " wins). " + r.changed.length +
      " of 540 orders changed outcome between versions.</p></div>" +
      '<div class="card changed" style="margin-top:14px"><h3>Orders where the result changed' +
      (r.changed.length > 60 ? " (first 60)" : "") + "</h3>" +
      "<table><thead><tr><th>Duel</th><th>Order</th><th>Size / ceiling</th>" +
      "<th>Our bid X → Y</th><th>Opponent bid</th><th>Our profit X → Y</th>" +
      "</tr></thead><tbody>" + changedRows + "</tbody></table></div>";
  }
  $("compare-run").addEventListener("click", compareRun);

  // ---------- Developer export / import ----------
  $("dev-export").addEventListener("click", function () {
    $("dev-json").value = BA.replay.exportJSON(arena.log);
    $("dev-status").textContent = "Exported duel " + arena.log.hash +
      " (" + arena.log.entries.length + " entries).";
  });
  $("dev-download").addEventListener("click", function () {
    if (!$("dev-json").value) $("dev-export").click();
    var blob = new Blob([$("dev-json").value], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "botarena-duel-" + arena.log.hash + ".json";
    a.click(); URL.revokeObjectURL(a.href);
  });
  $("dev-import").addEventListener("click", function () {
    var res = BA.replay.importJSON($("dev-json").value);
    if (!res.ok) { $("dev-status").textContent = "Import rejected: " + res.error; return; }
    $("dev-status").textContent = "Imported and hash-verified: " + res.log.hash;
    replayOpen(res.log); showScreen("replay");
  });

  // ---------- tabs + URL presets (also used for screenshots) ----------
  function showScreen(name) {
    document.querySelectorAll(".tab").forEach(function (t) {
      t.classList.toggle("active", t.dataset.screen === name);
    });
    document.querySelectorAll(".screen").forEach(function (s) {
      s.classList.toggle("active", s.id === "screen-" + name);
    });
  }
  document.querySelectorAll(".tab").forEach(function (t) {
    t.addEventListener("click", function () { showScreen(t.dataset.screen); });
  });

  arenaNew(); replayOpen(null); leagueRun(); compareRun();
  var q = new URLSearchParams(location.search);
  if (q.get("seed")) { $("arena-seed").value = q.get("seed"); $("replay-seed").value = q.get("seed"); arenaNew(); replayOpen(null); }
  if (q.get("step")) {
    arena.step = Math.max(0, Math.min(59, Number(q.get("step")))); arenaRender();
    replay.step = arena.step; replayRender();
  }
  if (q.get("screen")) showScreen(q.get("screen"));
})();
