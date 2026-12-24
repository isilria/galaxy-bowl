/* 올려 둔 것이 다 되면 다른 손질을 하는 중에도 바로 불을 꺼요 (국 냄비, 찜통, 오븐)
   예전에는 '국 내리기' 차례가 와야만 끌 수 있어서, 고기를 굽는 동안 국이 넘게 끓었어요.
   끈 순간의 점수를 b.off 에 적어 두고, 차례가 오면(S.collect, js/cook/steps.js) 그 점수로 바로 넘어가요 */
GB.cookEarly = (function () {
  var K = GB.cookKit, U = GB.sart, SAY = { soup: "국 다 됐어요! 톡 눌러 불 끄기", steam: "다 쪄졌어요! 톡 눌러 불 끄기", oven: "다 구워졌어요! 톡 눌러 끄기" }, pill = null;
  function at(X, st) { return st === "soup" ? K.small(X.lv.burner)[0] : st === "oven" ? { x: K.OV.mx, y: K.OV.my } : K.S; }
  function near(X, st, q) { var p = at(X, st); return st === "oven" ? Math.abs(q.x - p.x) < 320 && q.y < 460 : K.hyp(q.x - p.x, q.y - p.y) < K.near(st === "soup" ? 100 : 260); }
  function lever(st, q) { if (st === "oven") return false; var s = GB.cookLever.spot(st === "soup" ? "small" : "main"); return K.hyp(q.x - s.x, q.y - s.y) < K.near(s.r + 24); }
  // 다 된 뒤 얼마나 지났나로 매겨요. 1 딱 맞게, 0.65 조금 늦음, 0.4 너무 오래
  function score(g) { var e = g.t - g.dur; return e <= g.win ? 1 : e <= g.win * 2 ? 0.65 : 0.4; }
  function word(s) { return s === 1 ? "딱 맞게!" : s > 0.6 ? "조금 늦었어요" : "너무 오래 뒀어요"; }
  // 불을 끄고 조리대 상태(b)를 바꿔요. 오븐은 문만 열어 두고, 꺼내는 건 제 차례에
  function off(b, st, s, obj) {
    if (st === "oven") obj.c = s === 1 ? 0.85 : s > 0.6 ? 1.05 : 1.2;
    else if (st === "steam") { if (b.steam) b.steam.c = 0.85; if (b.vessel) b.vessel.P.forEach(function (z) { z.c = 0.85; }); }
    else b.soup = 1;
    b.bg = null; b.off = { st: st, s: s, obj: obj || null };
  }
  function ready(X) { var g = X.b.bg; return g && g.t >= g.dur && X.m && X.m.kind !== "collect" && X.m.kind !== "simmer" && X.m.kind !== "lid" ? g : null; }
  function press(X, x, y) {
    var g = ready(X), q; if (!g || X.held) return false; q = K.toWorld(x, y);
    if (!(pill && Math.abs(x - pill.x) < pill.w / 2 + 8 && Math.abs(y - pill.y) < pill.h / 2 + 10) && !near(X, g.st, q) && !lever(g.st, q)) return false;
    var s = score(g), p = at(X, g.st); off(X.b, g.st, s, g.obj); GB.sfx.play("steam", 0.6); K.buzz(12); K.word(word(s), p.x, p.y - 120, s === 1 ? "#ffd95a" : "#ffd0c8", 1); if (g.st === "steam") X.lidOff = { t: 0 };
    for (var i = 0; i < 14; i++) GB.cookEngine.smoke(X, p.x + K.rnd(-120, 120), p.y + K.rnd(-90, 90)); return true;
  }
  function tick(X, dt) { if (X.lidOff && (X.lidOff.t += dt * 2) >= 1) X.lidOff = null; }
  function over(c, X, t) {      // 조리대 좌표
    var l = X.lidOff, g = ready(X), p; if (l) { c.save(); c.globalAlpha = 1 - l.t; GB.cookArt.put(c, "ck_steamer_lid", K.S.x + l.t * 240, K.S.y - l.t * 260, { rot: l.t }); c.restore(); }
    if (g) { p = at(X, g.st); K.target(c, p.x, p.y, g.st === "soup" ? 96 : g.st === "oven" ? 200 : 268, t); }
  }
  // 화면 좌표. 그 자리가 화면 밖이면 가장자리에 붙어서 언제나 누를 수 있어요
  function label(c, X, f, top, fs, t) {
    var g = ready(X), p, q, w, h, s = SAY[g && g.st]; pill = null; if (!g) return; p = at(X, g.st); q = K.toView(p.x, p.y + (g.st === "soup" ? -118 : g.st === "oven" ? 150 : -40));
    c.save(); c.font = GB.font(fs, 400, true); w = c.measureText(s).width + fs * 1.6; c.restore(); h = Math.max(36, fs * 1.8);
    pill = { x: K.clamp(q.x, f.l + 8 + w / 2, f.W - f.r - 8 - w / 2), y: K.clamp(q.y, top + h / 2, f.H - f.b - 8 - h / 2), w: w, h: h };
    var k = 1 + 0.03 * Math.sin(t * 8); c.save(); c.translate(pill.x, pill.y); c.scale(k, k); U.box(c, -w / 2, -h / 2, w, h, h / 2, g.t > g.dur + g.win ? "#c8402e" : "#e07a1f", 2.5, "#fff"); K.text(c, s, 0, fs * 0.04, fs, "#fff", 1, true); c.restore();
  }
  return { press: press, tick: tick, over: over, label: label, near: near, at: at, score: score, word: word, off: off, _pill: function () { return pill; } };
})();
