/* 가스레인지 레버 — 눌러야 불이 켜져요 (0.8.20). 틱틱틱 → 화륵
   - 큰 화구는 오른쪽 아래, 국 냄비를 올리는 작은 화구는 왼쪽 아래, 심야 석쇠는 앞쪽 가운데. 화구 단계(1~3)에 따라 모양과 색이 달라요
   - gate(m, X, o): 불이 필요한 동작 앞에 끼워요. 레버를 누르기 전에는 그 동작이 시작도 안 하고 시간도 안 흘러요 (m 의 press, update, hint, over 를 잠깐 바꿔 끼웠다가 돌려놔요)
   - arm(m, X, ...): 재료를 붓는 동작(양 조절)에서 '불 켜기' 단추 대신. 누르면 다 넣은 것으로 치고 불까지 켜요
   한 요리에서 한 번 켜면(X.lit) 다음 동작부터는 저절로 켜져 있어요 */
GB.cookLever = (function () {
  var K = GB.cookKit, U = GB.sart, lw = K.lw, clamp = K.clamp, hyp = K.hyp, SPARK = [0.07, 0.19, 0.31], IGN = 0.38, LIT = 0.55;      // 초: 틱, 틱, 틱, 화륵 소리(불은 소리 안에서 0.17초 뒤에 붙어요)
  function sfx(n, v) { GB.sfx.play(n, v); }
  var LOOK = [null,
    { rim: "#6f7d8c", plate: "#e6ebf2", body: "#d9583f", edge: "#a63a28", bar: "#fff3d6", tip: "#ffd95a" },      // 2구: 낡은 빨간 손잡이
    { rim: "#2f7f77", plate: "#f3e2b8", body: "#fff3d6", edge: "#d9b98a", bar: "#3f8f86", tip: "#e9b84e" },      // 4구: 크림색에 청록 레버
    { rim: "#c99a2e", plate: "#33384c", body: "#c8372d", edge: "#8c1f1c", bar: "#f6c950", tip: "#fff3c4" },      // 6구: 검은 판에 황동 레버
    { rim: "#8a4a30", plate: "#3a2a38", body: "#e2a13c", edge: "#a86c1e", bar: "#5b3620", tip: "#ffd95a" }];     // 심야 석쇠
  function spot(kind) { var S = K.S; return kind === "small" ? { x: S.x - 224, y: 928, r: 46 } : kind === "grill" ? { x: S.x, y: 930, r: 50 } : { x: S.x + 222, y: 922, r: 60 }; }
  function level(X) { var b = X.lv ? X.lv.burner : 2; return b >= 6 ? 3 : b >= 4 ? 2 : 1; }

  // 레버 하나. turn 0 꺼짐(위) → 1 켜짐(왼쪽), press 눌린 정도
  function knob(c, p, look, turn, press, t) {
    var L = LOOK[look], r = p.r, q = 1 - 0.07 * press, i; c.save(); c.translate(p.x, p.y);
    K.round(c, 3, 8, r, "rgba(40,18,10,.35)", 0); K.round(c, 0, 0, r, L.rim, lw(1.1)); K.round(c, 0, 0, r * 0.86, L.plate, lw(0.6));
    var dark = look > 2; U.ell(c, 0, -r * 0.93, r * 0.06, r * 0.06, "#fff");      // 위: 꺼짐 점, 왼쪽: 불꽃 표시
    c.save(); c.translate(-r * 0.92, 0); flame(c, r * 0.2, turn > 0.9 ? 1 + 0.12 * Math.sin(t * 19) : 0.9, turn > 0.9); c.restore();
    c.scale(q, q); c.rotate(-Math.PI / 2 * turn);
    K.round(c, 2, 5 * (1 - press), r * 0.66, "rgba(40,18,10,.3)", 0); K.round(c, 0, 0, r * 0.64, L.edge, lw(0.9)); K.round(c, 0, -r * 0.03, r * 0.53, L.body, 0);
    for (i = 0; i < 10; i++) { var a = i * 0.628 + 0.31; U.line(c, [[Math.cos(a) * r * 0.54, Math.sin(a) * r * 0.54], [Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62]], lw(0.5), "rgba(40,18,10,.45)"); }
    U.box(c, -r * 0.2, -r * 1.14, r * 0.4, r * 1.6, r * 0.19, L.bar, lw(1.1), K.INK); U.box(c, -r * 0.1, -r * 0.98, r * 0.1, r * 1.2, r * 0.05, "rgba(255,255,255,.38)"); K.round(c, 0, -r * 0.88, r * 0.1, L.tip, lw(0.5)); c.restore();
  }
  function flame(c, s, k, on) { c.save(); c.scale(k, k); c.beginPath(); c.moveTo(0, -s * 1.3); c.bezierCurveTo(s * 0.25, -s * 0.5, s, -s * 0.2, s * 0.8, s * 0.5); c.bezierCurveTo(s * 0.6, s * 1.2, -s * 0.6, s * 1.2, -s * 0.8, s * 0.5); c.bezierCurveTo(-s, -s * 0.1, -s * 0.2, -s * 0.4, 0, -s * 1.3); c.closePath(); c.lineWidth = lw(0.7); c.strokeStyle = K.INK; c.lineJoin = "round"; c.stroke(); c.fillStyle = on ? "#ffb03a" : "#fff"; c.fill(); c.restore(); }

  // 누른 다음의 시간표. lit() 은 불이 붙는 순간
  function run(kind, lit) {
    var g = { kind: kind, on: false, t: 0, turn: 0, nud: 0, n: 0 };
    g.hit = function (p) { var s = spot(kind); return hyp(p.x - s.x, p.y - s.y) < K.near(s.r + 26); };
    g.start = function () { if (g.on) return; g.on = true; g.t = 0; sfx("gasknob"); K.buzz(12); };
    g.tick = function (dt) {
      g.nud = Math.max(0, g.nud - dt * 3); if (!g.on || g.done) return; g.t += dt; g.turn = 1 - Math.pow(1 - clamp(g.t / 0.42, 0, 1), 2);
      while (g.n < SPARK.length && g.t >= SPARK[g.n]) { g.n++; sfx("gastick"); g.sp = 1; g.sa = 0.75 + g.n * 0.35; }
      g.sp = Math.max(0, (g.sp || 0) - dt * 9); if (!g.ig && g.t >= IGN) { g.ig = true; sfx("ignite"); } if (g.t >= LIT) { g.done = true; lit(); }
    };
    g.fx = function (c, t) {      // 틱틱 튀는 불씨
      if (!(g.sp > 0)) return; var q = center(kind), i; for (i = 0; i < 3; i++) { var a = g.sa + i * 2.1, x = q.x + Math.cos(a) * q.r, y = q.y + Math.sin(a) * q.r; c.save(); c.globalAlpha = g.sp; U.glow(c, x, y, q.r * 0.36 + 26, "170,215,255", 0.95); K.star(c, x, y, q.r * 0.07 + 12, "#ffffff"); c.restore(); }
    };
    return g;
  }
  function center(kind) { var s = K.small(K.lever.burner)[0]; return kind === "small" ? { x: s.x, y: s.y, r: 62 } : { x: K.S.x, y: kind === "grill" ? 640 : K.S.y, r: kind === "grill" ? 170 : 246 }; }
  K.lever = { burner: 2 };
  function boom(kind) { var q = center(kind); K.hit(kind === "small" ? 0.2 : 0.4, 0.03); K.ring(q.x, q.y, q.r * 1.15, "#ffd08a"); K.burst(q.x, q.y, kind === "small" ? 6 : 14, ["#ffb14a", "#ffe08a", "#8fd0ff"], kind === "small" ? 0.5 : 0.95, { up: true, g: 0.4 }); K.word("화륵!", q.x, q.y - q.r * 0.9, "#ffd95a", kind === "small" ? 0.7 : 0.9); }
  function guide(c, g, t, strong) {      // 눌러 달라는 고리와 화살표
    var s = spot(g.kind); if (g.on) return; if (strong) { K.target(c, s.x, s.y, s.r + 16, t); }
    var u = Math.max(40, 17 / (K.k * K.cam.z)), w = u * 4.4, y = s.y - s.r * 1.14 - u * 0.95 + (strong ? Math.sin(t * 7) * 5 : 0), x = Math.min(s.x, K.cx0 - w * 0.35); U.box(c, x - w / 2, y - u * 0.78, w, u * 1.56, u * 0.78, strong ? "#e8603c" : "#8a6a5a", lw(1.2), "#fff"); K.text(c, "불 켜기", x, y + 2, u, "#fff", 1, true);
  }

  // 불이 필요한 동작 앞에 끼우기. o: kind, say(안내 말), draw(기다리는 동안 더 그릴 것), then(붙은 뒤에)
  function gate(m, X, o) {
    o = o || {}; var kind = o.kind || "main", keep = {}, ks = ["press", "move", "up", "tap", "update", "hint", "over", "dial", "hot"], g; ks.forEach(function (k) { keep[k] = m[k]; m[k] = null; }); if (o.wrap) { keep.draw = m.draw; ks.push("draw"); }
    g = m.gate = run(kind, function () {
      ks.forEach(function (k) { m[k] = keep[k]; }); m.gate = null; m.t = 0; if (kind !== "small") { X.lit = 1; X.fire = Math.max(X.fire || 0, 0.4); } if (X.pos) X.pos = null; boom(kind); if (o.then) o.then();
    });
    m.press = function (p) { if (g.hit(p)) g.start(); else if (!g.on) { g.nud = 1; K.buzz(6); } return true; }; m.update = function (dt) { g.tick(dt); };
    m.hint = function () { return g.on ? "틱틱틱…" : o.say || "레버를 눌러 불을 켜요"; }; m.over = function (c, t) { if (o.draw) o.draw(c, t); g.fx(c, t); guide(c, g, t, true); };
    if (o.wrap) m.draw = function (c, t) { keep.draw(c, t); m.over(c, t); };
    return g;
  }
  // 양을 맞춰 붓는 동작의 마침 단추 자리. closer(js/cook/steps.js)와 같은 모양
  function arm(m, X, ok, any, go) {
    var g = m.lever = run("main", function () { X.lit = 1; X.fire = Math.max(X.fire || 0, 0.4); m.hot = true; boom("main"); go(); }); m.closeAt = [spot("main").x, spot("main").y];
    return { press: function (p) { if (g.on) return true; if (!any() || !g.hit(p)) return; g.start(); return true; }, tick: g.tick, draw: function (c, t) { g.fx(c, t); if (any()) guide(c, g, t, ok() && !X.held); } };
  }
  // 화구 그림 위에 레버를 그려요 (팬과 냄비 아래에 깔려요)
  function draw(c, X, m, t) {
    var lv = level(X), g = m.gate || m.lever, big = g && g.kind === "main" && !g.done ? g : null, sm = g && g.kind === "small" ? g : null; K.lever.burner = X.lv ? X.lv.burner : 2;
    function one(kind, q, on) { var p = spot(kind); if (q && q.nud > 0) p.x += Math.sin(q.nud * 26) * 7 * q.nud; knob(c, p, lv, q ? q.turn : on, q && q.on ? 1 - clamp((q.t - 0.1) / 0.4, 0, 1) : 0, t); }
    if (!K.camp) one("small", sm, X.b.bg && X.b.bg.st === "soup" ? 1 : 0); one("main", big, X.lit && X.fire > 0.05 ? clamp(X.fire * 1.6, 0, 1) : 0);
  }
  function grill(c, X, m, t) {
    var g = m.gate, p = spot("grill"), G = K.S; if (g) m.cold = 1; m.dim = X.lit ? m.cold ? Math.max(0, 1 - m.t * 2.6) : 0 : 1;      // 불을 켜기 전엔 숯이 까맣게 식어 있어요
    if (m.dim > 0) U.box(c, G.x - 222, 640 - 272, 444, 544, 14, "rgba(24,14,26," + 0.66 * m.dim + ")");
     if (g && g.nud > 0) p.x += Math.sin(g.nud * 26) * 7 * g.nud; knob(c, p, 4, g ? g.turn : X.lit ? 1 : 0, g && g.on ? 1 - clamp((g.t - 0.1) / 0.4, 0, 1) : 0, t); }
  return { gate: gate, arm: arm, draw: draw, grill: grill, spot: spot, knob: knob };
})();
