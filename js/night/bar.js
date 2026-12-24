/* 바에서 하는 동작: 믹서에 넣기 · 갈기 · 잔에 따르기 · 술 섞기 · 쉐킷쉐킷 · 마무리
   동작 하나 = steps.이름(m, o, X). m 에 press·move·up·update·draw·hint 를 달고, 끝나면 m.finish(점수 0~1)
   X = { d 메뉴, race 손님, mix 칸 수, order 부은 차례, ice, bits, col 다 섞인 색, g 고명, soda, fill 잔에 찬 정도 } */
(function () {
  var N = GB.night, S = N.steps, K = GB.cookKit, U = GB.sart, A = N.art, D = N.data, lw = K.lw, clamp = K.clamp, lerp = K.lerp, hyp = K.hyp, rnd = K.rnd, ease = K.ease, TAU = Math.PI * 2;
  function sfx(n, v) { GB.sfx.play(n, v); }
  function px(n) { return n / K.k; }
  var good = N.good = function (x, y, txt, big) { K.hit(big ? 0.55 : 0.35, big ? 0.06 : 0.03); sfx(big ? "perfect" : "good"); K.word(txt, x, y, "#ffd95a", big ? 1.1 : 0.9); K.burst(x, y + 40, big ? 14 : 8, ["#fff6da", "#ffe08a"], 0.8, { star: true }); };
  N.pill = function (c, x, y, txt, on, t) { var s = Math.max(42, px(20)), w = Math.max(300, s * (txt.length * 0.92 + 2)), h = s * 1.9; c.save(); if (on) c.translate(0, Math.sin(t * 7) * 4); U.box(c, x - w / 2, y - h / 2, w, h, h / 2, on ? "#e8603c" : "#8a6a5a", lw(1.6), "#fff"); K.text(c, txt, x, y + 2, s, "#fff", 1, true); c.restore(); return [x, y, w, h]; };
  N.inPill = function (r, p) { return r && Math.abs(p.x - r[0]) < r[2] / 2 + 14 && Math.abs(p.y - r[1]) < r[3] / 2 + 16; };
  function name(c, txt, x, y, sub, col) { var s = Math.max(30, px(15)); K.text(c, txt, x, y, s, "#fff", 1); if (sub) K.text(c, sub, x, y + s * 1.2, s * 1.05, col || "#ffe08a", 1); }
  function slot(i, n) { var w = Math.min(182, (K.W - 90) / n); return K.W / 2 + (i - (n - 1) / 2) * w; }
  // 눈금 막대 (세로): 초록이 알맞은 때
  function vbar(c, x, y, h, v, a, b, ok, t) { U.box(c, x - 23, y - h - 8, 46, h + 16, 23, K.INK); U.box(c, x - 14, y - h, 28, h, 14, "#fff3dc"); if (b < 1) U.box(c, x - 14, y - h, 28, h * (1 - b), 12, "#c8553d"); U.box(c, x - 14, y - h * b, 28, h * (b - a), 6, "#69b96c"); K.round(c, x, y - h * clamp(v, 0, 1), ok ? 25 + 3 * Math.sin(t * 9) : 22, ok ? "#ffd95a" : "#fff", lw(1.2)); }
  function ices(X, n, r0) { return function (c, yt, yb, R) { for (var i = 0; i < n; i++) A.put(c, "ice", Math.sin(i * 2.6 + 0.6) * (R - 40), Math.min(yb - 34, yt + 20 + (i % 2) * 52 + (i > 3 ? 60 : 0)), { s: r0 || 0.72, rot: i * 0.9 + (X.slosh || 0) * 0.2, mid: true, a: 0.92 }); }; }

  // ── 완성된 잔 그리기 (마무리, 손님 앞, 메뉴 그림에서 같이 써요)
  var HANG = { glass_tall: [50, 208], glass_coupe: [78, 206], glass_mug: [-46, 178], glass_rock: [58, 138] };
  N.cup = function (c, X, x, y, t, s) {
    var g = D.GLASS[X.glass], f = X.fill || 0, lay = [{ col: X.col || "#fff", f: f }], q = HANG[g]; s = s || 1; if (X.top) lay.push({ col: K.mix(X.col, "#e8f8ff", 0.45), f: X.top }); c.save(); c.translate(x, y); c.scale(s, s);
    if (f + (X.top || 0) > 0.01) A.liquid(c, g, 0, 0, lay, { slosh: X.slosh, fizz: (X.top || 0) > 0.03, t: t, foam: X.foam, inside: (X.glass === "tall" || X.glass === "rock") && X.kind !== "drink" ? ices(X, X.glass === "tall" ? 3 : 2) : null });
    var gs = X.g || []; gs.forEach(function (k, i) { if (k !== "fruit" && k !== "pepper") A.put(c, "gr_" + k, (i - (gs.length - 1) / 2) * 50 + (k === "leaf" ? 18 : 0), A.surf(g, 0, f + (X.top || 0)) + (k === "leaf" ? 26 : 22), { s: 0.82, rot: k === "leaf" ? 0.25 : -0.12 }); }); A.put(c, g, 0, 0); gs.forEach(function (k, i) { if (k === "fruit" || k === "pepper") A.put(c, "gr_" + k, q[0] * (i % 2 ? -1 : 1), -q[1] + 34, { s: 0.92, rot: (k === "pepper" ? 0.2 : 0.25) * (i % 2 ? -1 : 1) }); });
    c.restore();
  };

  // ═══ 음료 1: 재료 넣기 ═══
  S.load = function (m, o, X) {
    var ks = Object.keys(X.d.need), BX = K.W / 2, BY = 905, JY = BY - 118, side = ks.map(function (k, i) { var n = ks.length, l = Math.ceil(n / 2), left = i < l, j = left ? l - 1 - i : i - l; return { k: k, x: BX + (left ? -1 : 1) * (300 + j * 215), y: 925, u: 0 }; }); X.bits = []; X.units = {}; m.fly = []; m.pour = null;
    function n() { return side.reduce(function (a, q) { return a + q.u; }, 0); }
    function add(q, x, y) { if (n() + m.fly.length > 7) { K.word("가득 찼어요", BX, 380, "#ffd0c8", 0.8); return; } var I = D.ING[q.k]; if (I.pour) { if (m.pour) return; m.pour = { q: q, t: 0 }; q.u++; return; } q.u++; m.fly.push({ k: q.k, x: x, y: y, t: 0, r: rnd(-3, 3) }); sfx("pop"); K.buzz(8); }
    m.hit = function (p) { return side.filter(function (q) { return Math.abs(p.x - q.x) < 110 && p.y > q.y - 260 && p.y < q.y + 60; })[0]; };
    m.press = function (p) { if (N.inPill(m.btn, p)) { sfx("tap"); go(); return; } var q = m.hit(p); if (q) { m.drag = { q: q, x: p.x, y: p.y, x0: p.x, y0: p.y }; } };
    m.move = function (p) { if (m.drag) { m.drag.x = p.x; m.drag.y = p.y; } };
    m.up = function (p) { var g = m.drag; m.drag = null; if (!g) return; var tap = hyp(g.x - g.x0, g.y - g.y0) < 26, over = Math.abs(g.x - BX) < 190; if (tap || over) add(g.q, tap ? g.q.x : g.x, tap ? g.q.y - 90 : g.y); else sfx("whiff", 0.4); };
    function done() { return side.every(function (q) { return q.u > 0; }); }
    function go() { if (m.done || !done()) return; var bad = 0; side.forEach(function (q) { bad += Math.abs(q.u - X.d.need[q.k]); X.units[q.k] = q.u; }); var c = {}, tot = 0, cc = [0, 0, 0]; side.forEach(function (q) { var v = parseInt(D.ING[q.k].col.slice(1), 16), w = q.u * (q.k === "ice" ? 0.35 : q.k === "honey" ? 1.6 : 1); cc[0] += (v >> 16) * w; cc[1] += (v >> 8 & 255) * w; cc[2] += (v & 255) * w; tot += w; }); X.col = "#" + cc.map(function (v) { return ("0" + Math.round(v / tot).toString(16)).slice(-2); }).join(""); X.rich = bad ? side.filter(function (q) { return q.u > X.d.need[q.k]; }).map(function (q) { return q.k; })[0] || "less" : ""; good(BX, 360, bad ? "이대로 갈아요" : "딱 좋아요!"); m.finish(bad === 0 ? 1 : bad === 1 ? 0.7 : 0.4); }
    m.update = function (dt) {
      m.fly.forEach(function (f) { f.t += dt * 2.6; if (f.t >= 1) { X.bits.push({ k: f.k, x: rnd(-34, 34), r: f.r }); sfx(f.k === "ice" ? "ice" : "place", 0.8); K.hit(0.18, 0.01); K.burst(BX, 560, 4, D.ING[f.k].col, 0.4, { up: true }); } }); m.fly = m.fly.filter(function (f) { return f.t < 1; });
      if (m.pour) { m.pour.t += dt; if (m.pour.t > 0.25 && m.pour.t < 0.8) { X.liq = (X.liq || 0) + dt * 0.24; if (Math.random() < 0.3) sfx("pour"); } if (m.pour.t > 1.05) m.pour = null; }
    };
    m.hint = function () { var q = side.filter(function (z) { return z.u < X.d.need[z.k]; })[0]; return q ? GB.ui.josa(D.ING[q.k].n, "을/를") + " 믹서에 넣어요 (" + q.u + " / " + X.d.need[q.k] + ")" : done() ? "더 넣으면 진해져요. 다 넣었으면 뚜껑을 덮어요" : "재료를 톡 누르거나 끌어다 넣어요"; };
    m.draw = function (c, t) {
      blender(c, X, BX, BY, t, {}); side.forEach(function (q) { var I = D.ING[q.k], use = m.pour && m.pour.q === q; A.shadow(c, q.x, q.y, I.pour ? 70 : 100); if (!use) A.put(c, I.pic, q.x, q.y, { s: I.pour ? 1 : 1.08 }); name(c, I.n, q.x, q.y + 34, null); pips(c, q.x, q.y + 34 + Math.max(36, px(18)), q.u, X.d.need[q.k]); if (q.u < X.d.need[q.k] && !m.drag && !m.fly.length && !m.pour && q === side.filter(function (z) { return z.u < X.d.need[z.k]; })[0]) K.target(c, q.x, q.y - 80, 105, t); });
      if (m.drag && !D.ING[m.drag.q.k].pour) A.put(c, D.ING[m.drag.q.k].bit, m.drag.x, m.drag.y + 40, { s: 1.15 }); m.fly.forEach(function (f) { var e = f.t, x = lerp(f.x, BX, e), y = lerp(f.y, 600, e * e) - Math.sin(e * Math.PI) * 190; A.put(c, D.ING[f.k].bit, x, y, { rot: f.r * e, mid: true }); });
      if (m.pour) { var q = m.pour.q, k = Math.sin(clamp(m.pour.t / 0.25, 0, 1) * 1.57) * (m.pour.t > 0.8 ? 1 - (m.pour.t - 0.8) / 0.25 : 1), I2 = D.ING[q.k]; if (k > 0.95) A.stream(c, BX + 12, 380 + tilt(q.k, 0, 120, 1).my, BX, JY - 60 - 200 * (X.liq || 0), I2.col, t, q.k === "honey" ? 20 : 16); A.put(c, I2.pic, lerp(q.x, tilt(q.k, BX + 14, 120, 1).x, k), lerp(q.y, 500, k), { rot: -1.95 * k, py: 120 * k }); }
      m.btn = done() ? N.pill(c, BX, 330, "뚜껑 덮기", side.every(function (q) { return q.u >= X.d.need[q.k]; }), t) : null;
    };
  };
  function pips(c, x, y, u, need) { var n = Math.max(u, need), r = Math.max(12, px(6)), i; for (i = 0; i < n; i++) K.round(c, x + (i - (n - 1) / 2) * r * 2.7, y, r, i < u ? i < need ? "#8be8a0" : "#ffb04a" : "rgba(255,255,255,.38)", 3.2); }
  // 믹서: o = { p 갈린 정도, lid, on 도는 세기, rot, up 병만 들기 }
  function blender(c, X, x, y, t, o) {
    var on = o.on || 0, jx = x + Math.sin(t * 71) * on * 5, jy = y - 118 + Math.cos(t * 83) * on * 3, p = o.p || 0, tot = X.bits.length * 0.105 + (X.liq || 0), f = clamp(tot * (0.75 + 0.25 * p) + on * 0.05, 0, 0.92); if (!o.noBase) { A.shadow(c, x, y, 130); A.put(c, "bl_base", x, y); if (on > 0.05) { U.glow(c, x, y - 60, 90, "255,220,120", 0.5 * on); } }
    if (o.jar === false) return; var lay = p > 0 ? [{ col: K.mix("#f4eefc", X.col, 0.4 + 0.6 * p), f: f }] : X.liq > 0.01 ? [{ col: "#fbfaff", f: X.liq }] : [];
    A.liquid(c, "bl_jar", jx, jy, lay, { slosh: on * Math.sin(t * 30) * 2, foam: p > 0.3, inside: function (c, yt, yb, R) {
      var i, n = X.bits.length; if (on > 0.05 || p > 0.02) for (i = 0; i < 5; i++) { var a = t * (9 + i) + i * 1.3, yy = lerp(yb - 20, yt + 14, i / 4); c.beginPath(); c.ellipse(0, yy, R * (0.45 + 0.1 * i) * (0.6 + 0.4 * on), 12, 0, a, a + 2.2); c.lineWidth = 9; c.lineCap = "round"; c.strokeStyle = "rgba(255,255,255," + (0.18 + 0.3 * on) + ")"; c.stroke(); }
      if (p < 0.97) for (i = 0; i < n; i++) { var q = X.bits[i], h = yb - 42 - i * 24 * (1 - on * 0.3), x2 = q.x + (i % 2 ? 24 : -24), s = 0.92 - p * 0.75; if (on > 0.05) { x2 = Math.cos(t * 17 + i * 2.1) * R * 0.6; h = lerp(yb - 30, yt, (i + 0.5) / n) + Math.sin(t * 23 + i) * 12; } A.put(c, D.ING[q.k].bit, x2, h, { mid: true, s: s, rot: q.r + t * on * 12, a: 1 - Math.max(0, p - 0.7) * 3 }); } } }); A.put(c, "bl_jar", jx, jy); if (o.lid != null) A.put(c, "bl_lid", jx, jy - 288 - (1 - o.lid) * 160 + Math.abs(Math.sin(t * 60)) * -4 * on, { a: clamp(o.lid * 3, 0, 1) });
  }
  // ═══ 음료 2: 갈기 — 꾹 누르는 동안 위잉 ═══
  S.blend = function (m, o, X) {
    var x = K.W / 2, y = 905, ZA = 0.7, ZB = 0.95; m.p = 0; m.on = 0; m.lid = 0; m.press = function () { if (m.done) return; m.hold = true; sfx("click"); K.buzz(12); }; m.up = function () { if (!m.hold) return; m.hold = false; GB.sfx.hum(0); if (m.p >= ZA) end(); };
    function end() { if (m.done) return; var ok = m.p <= ZB; good(x, 370, ok ? "스르륵 곱게!" : "거품이 많아졌어요", ok); X.foam = true; m.finish(ok ? 1 : 0.65); }
    m.update = function (dt) { m.lid = Math.min(1, m.lid + dt * 4); if (m.lid >= 1 && !m.cl) { m.cl = 1; sfx("place"); K.hit(0.25, 0.02); } m.on = lerp(m.on, m.hold ? 1 : 0, ease(0.0005, dt)); if (m.hold) { m.p += dt * 0.27 * (m.p > ZA ? 0.7 : 1); GB.sfx.hum(120 + m.on * 70 + m.p * 90 + Math.sin(m.t * 40) * 8, 0.12); K.fx.shake = Math.max(K.fx.shake, 0.12); if (Math.random() < dt * 14 && m.p < 0.6) { sfx("crack", 0.25); K.buzz(6); } if (m.p >= ZA && !m.cue) { m.cue = 1; sfx("ding"); K.buzz(14); } if (m.p > 1.15) { m.hold = false; GB.sfx.hum(0); end(); } } };
    m.after = function (dt) { m.on = lerp(m.on, 0, ease(0.001, dt)); }; m.hint = function () { return m.hold ? m.p > ZB ? "앗, 너무 갈았어요" : m.p >= ZA ? "지금! 손을 떼요" : "위이잉… 덩어리가 사라질 때까지" : "믹서를 꾹 누르고 있으면 갈려요"; };
    m.draw = function (c, t) { blender(c, X, x, y, t, { p: clamp(m.p / 0.8, 0, 1), on: m.on, lid: m.lid }); vbar(c, x + 235, y, 330, m.p / 1.15, ZA / 1.15, ZB / 1.15, m.p >= ZA && m.p <= ZB, t); if (!m.hold && !m.done) { K.target(c, x, y - 60, 120, t); } if (m.hold) A.put(c, "gr_star", 0, 0, { a: 0 }); };
  };
  // ═══ 따르기 — 꾹 누르는 동안 졸졸. 믹서 병이나 셰이커에서 ═══
  S.pour = function (m, o, X) {
    var x = K.W / 2 + 40, y = 915, big = !!X.d.soda, ZA = big ? 0.46 : 0.74, ZB = big ? 0.66 : 0.92, g = D.GLASS[X.glass]; X.fill = 0; m.v = 0; m.tl = 0; m.sp = 0; m.rel = 0;
    m.press = function () { if (!m.done) { m.hold = true; m.rel = 0; } }; m.up = function () { m.hold = false; };
    m.update = function (dt) { m.tl = lerp(m.tl, m.hold && !m.done ? 1 : 0, ease(m.hold ? 0.004 : 0.00002, dt)); var fl = m.tl > 0.72; m.fl = fl; X.slosh = lerp(X.slosh || 0, fl ? Math.sin(m.t * 13) * 2 : 0, 0.2); if (fl) { X.fill += dt * 0.26; if (Math.random() < 0.4) sfx("pour"); if (X.fill >= ZA && !m.cue) { m.cue = 1; sfx("click"); K.buzz(12); } if (X.fill > 1) { X.fill = 1; m.sp += dt; if (Math.random() < 0.3) K.burst(x + rnd(-60, 60), A.surf(g, y, 1), 2, X.col, 0.4, { up: true }); if (m.sp > 0.5) end(); } } else if (!m.hold && X.fill >= ZA) { m.rel += dt; if (m.rel > 0.45) end(); } };
    function end() { if (m.done) return; m.hold = false; var ok = X.fill <= ZB; good(x, 420, ok ? "딱 좋게!" : m.sp ? "앗, 넘쳤어요" : "찰랑찰랑", ok); m.finish(m.sp > 0.2 ? 0.35 : ok ? 1 : 0.7); }
    m.after = function (dt) { m.tl = lerp(m.tl, 0, ease(0.0005, dt)); X.slosh = lerp(X.slosh || 0, 0, 0.1); }; m.hint = function () { return X.fill >= ZA && X.fill <= ZB ? "지금! 손을 떼요" : X.fill > ZB ? "넘쳐요!" : m.hold ? "졸졸졸… 초록 칸까지" : big ? "꾹 눌러 반쯤 따라요. 톡톡수 자리를 남겨요" : "꾹 누르고 있으면 잔에 따라져요"; };
    m.draw = function (c, t) {
      A.shadow(c, x, y + 4, 110); A.put(c, "coaster", x, y + 22); var sy = A.surf(g, y, X.fill), rot = -0.35 - 1.25 * m.tl, X0 = x + 170 - 20 * m.tl, Y0 = 560;
      if (X.kind === "drink") { if (m.fl) A.stream(c, x + 24, Y0 - 130, x, sy, X.col, t, 20); var lv = clamp(0.62 * (1 - X.fill), 0.03, 1); A.liquid(c, "bl_jar", X0 + 30, Y0 + 10, [{ col: X.col, f: lv }], { rot: rot, py: 160, s: 0.9 }); A.put(c, "bl_jar", X0 + 30, Y0 + 10, { rot: rot, py: 160, s: 0.9 }); }
      else { if (m.fl) A.stream(c, x + 16, Y0 - 125, x, sy, X.col, t, 17); A.liquid(c, "mixglass", X0 + 20, Y0, [{ col: X.col, f: clamp(0.8 * (1 - X.fill), 0.03, 1) }], { rot: rot, py: 130 }); A.put(c, "mixglass", X0 + 20, Y0, { rot: rot, py: 130 }); }
      N.cup(c, X, x, y, t); if (m.fl) A.splash(c, x, sy, 60, t, X.col); GB.cookArt.put(c, "ck_hand_r_grip", X0 + 120, Y0 - 90 + m.tl * 20, { rot: -1.2 }); vbar(c, x - 215, y, 330, X.fill, ZA, ZB, X.fill >= ZA && X.fill <= ZB, t); if (!m.hold && !m.done && X.fill < ZA) K.target(c, X0 + 20, Y0 - 120, 150, t);
    };
  };

  // 병 입 높이(u). 기울였을 때 입이 잔 위로 오게
  var MOUTH = { rice: 318, moss: 268, lava: 243, juice: 205, milk: 226, honey: 152, chili: 200 };
  function tilt(k, x, py, s) { var d = (MOUTH[k] - py) * s; return { x: x + 0.929 * d, my: 0.37 * d }; }
  // ═══ 칵테일 1: 술 고르고 칸 맞춰 따르기 + 얼음 ═══
  var ROW = ["rice", "moss", "lava", "", "", "ice", "juice", "milk", "honey", "chili"];
  S.mix = function (m, o, X) {
    var P = ROW.map(function (k, i) { return k ? { k: k, x: slot(i, 10), y: 885 } : null; }).filter(function (q) { return q; }), GX = slot(3.55, 10), GY = 915, want = X.free ? null : X.d.mix; X.mix = {}; X.order = []; X.ice = 0; m.hd = null; m.fly = []; m.lift = {};
    function tot() { return X.order.reduce(function (a, q) { return a + q.u; }, 0); } function has(k) { return X.mix[k] || 0; }
    function hit(p) { return P.filter(function (q) { return Math.abs(p.x - q.x) < Math.min(74, (K.W - 90) / 20) && p.y > 520 && p.y < 985; })[0]; }
    m.press = function (p) { if (N.inPill(m.btn, p)) { sfx("tap"); go(); return; } var q = hit(p); if (!q) return; if (q.k === "ice") { if (X.ice + m.fly.length < 4) { m.fly.push({ t: 0, x: q.x, r: rnd(-3, 3) }); sfx("pop"); K.buzz(8); } return; } if (tot() >= 4.2) { K.word("가득 찼어요", GX, 560, "#ffd0c8", 0.8); return; } m.hd = { q: q, t: 0, u0: has(q.k) }; sfx("tap"); K.buzz(8); };
    m.up = function () { var h = m.hd; m.hd = null; if (!h) return; var q = h.q, u = has(q.k), r = Math.round(u); if (u - h.u0 < 0.05) { if (h.t < 0.35) K.word("꾹 누르고 있어요", q.x, 560, "#fff", 0.6); return; } if (r > 0 && Math.abs(u - r) < 0.2) { set(q.k, r); good(GX, 560, r + "칸 딱!"); } else sfx("place", 0.5); };
    function set(k, u) { X.mix[k] = u; var l = X.order.filter(function (z) { return z.k === k; }), s = l.reduce(function (a, z) { return a + z.u; }, 0); l[l.length - 1].u += u - s; }
    function ready() { return tot() >= 1.4 && X.ice > 0; } function fit() { return X.free ? tot() >= 1.8 && X.ice > 0 : X.ice > 0 && Object.keys(want).every(function (k) { return Math.abs(has(k) - want[k]) < 0.3; }) && Object.keys(X.mix).every(function (k) { return want[k] || X.mix[k] < 0.15; }); }
    function go() { if (m.done || !ready()) return; Object.keys(X.mix).forEach(function (k) { if (X.mix[k] < 0.08) delete X.mix[k]; }); var kn = want ? X.d : D.match(X.mix, 0) || D.match(X.mix, 1); X.col = kn ? kn.col : D.color(X.mix); var s = 1; if (want) { var bad = 0; Object.keys(want).concat(Object.keys(X.mix)).filter(function (k, i, a) { return a.indexOf(k) === i; }).forEach(function (k) { bad += Math.max(0, Math.abs((X.mix[k] || 0) - (want[k] || 0)) - 0.12); }); s = clamp(1.05 - bad * 0.5, 0.15, 1); } sfx("place"); m.finish(s); }
    m.update = function (dt) {
      P.forEach(function (q) { var on = m.hd && m.hd.q === q ? 1 : 0; m.lift[q.k] = lerp(m.lift[q.k] || 0, on, ease(on ? 0.0002 : 0.0008, dt)); }); m.fly.forEach(function (f) { f.t += dt * 2.6; if (f.t >= 1) { X.ice++; sfx("ice"); K.hit(0.2, 0.01); K.burst(GX, 650, 5, "#dff4ff", 0.5, { up: true }); } }); m.fly = m.fly.filter(function (f) { return f.t < 1; });
      var h = m.hd; m.fl = false; if (h) { h.t += dt; if (m.lift[h.q.k] > 0.93) { if (tot() >= 4.25) { K.word("가득 찼어요", GX, 560, "#ffd0c8", 0.8); sfx("miss"); m.up(); return; } var k = h.q.k, l = X.order[X.order.length - 1]; if (!l || l.k !== k) { l = { k: k, u: 0 }; X.order.push(l); } var d = dt * 0.95, b = Math.floor(has(k) + 0.001); l.u += d; X.mix[k] = has(k) + d; m.fl = true; if (Math.random() < 0.4) sfx("pour"); if (Math.floor(X.mix[k] + 0.001) > b) { sfx("click"); K.buzz(12); K.ring(GX, 760, 110, "#fff"); } } }
    };
    m.hint = function () { if (m.hd) { var k = m.hd.q.k; return D.BOT[k].n + " " + has(k).toFixed(1) + "칸" + (want && want[k] ? " (알맞은 양 " + want[k] + "칸)" : ""); } if (X.free) return tot() < 1.8 ? "마음에 드는 병을 꾹 눌러 따라요. 두세 가지 섞으면 좋아요" : !X.ice ? "얼음도 톡톡 넣어요" : "더 섞어도 되고, 이대로 흔들어도 돼요"; var w = Object.keys(want).filter(function (q) { return has(q) < want[q] - 0.3; })[0]; return w ? GB.ui.josa(D.BOT[w].n, "을/를") + " 꾹 눌러 " + want[w] + "칸" : !X.ice ? "얼음을 톡톡 넣어요" : fit() ? "좋아요! 쇠컵을 덮고 흔들어요" : "양이 조금 달라요. 이대로 흔들어도 돼요"; };
    m.draw = function (c, t) {
      var lay = X.order.map(function (q) { return { col: D.BOT[q.k].col, f: q.u * 0.2 }; }), T = Math.min(1, tot() * 0.2), next = want && (Object.keys(want).filter(function (q) { return has(q) < want[q] - 0.3; })[0] || (!X.ice ? "ice" : ""));
      A.shadow(c, GX, GY, 90); A.liquid(c, "mixglass", GX, GY, lay, { slosh: m.fl ? Math.sin(t * 14) * 2 : 0, inside: X.ice ? ices(X, X.ice, 0.8) : null }); A.put(c, "mixglass", GX, GY); if (want && m.hd && want[m.hd.q.k]) { var k0 = m.hd.q.k, base = tot() - has(k0), ty = A.surf("mixglass", GY, (base + want[k0]) * 0.2); c.save(); c.setLineDash([13, 9]); U.line(c, [[GX - 92, ty], [GX + 92, ty]], 9, K.INK); U.line(c, [[GX - 92, ty], [GX + 92, ty]], 5, "#ffe08a"); c.restore(); }
      P.forEach(function (q) {
        var l = m.lift[q.k] || 0, ice = q.k === "ice"; if (l < 0.5) A.shadow(c, q.x, q.y, ice ? 96 : 60); if (ice) A.put(c, "in_ice", q.x, q.y + 6, { s: 0.62 }); else if (l < 0.02) A.put(c, "b_" + q.k, q.x, q.y, { s: 0.92 });
        var u = has(q.k), w = want && want[q.k]; name(c, ice ? "얼음" : D.BOT[q.k].s || D.BOT[q.k].n, q.x, q.y + 36, null); if (ice) pips(c, q.x, q.y + 36 + Math.max(36, px(18)), X.ice, X.free ? 0 : 1); else if (w || u > 0.05) pips(c, q.x, q.y + 36 + Math.max(36, px(18)), Math.round(u), w || 0); if (next === q.k && !m.hd && !m.fly.length) K.target(c, q.x, q.y - 110, 82, t);
      });
      P.forEach(function (q) { var l = m.lift[q.k] || 0; if (l < 0.02 || q.k === "ice") return; var sy = A.surf("mixglass", GY, T); if (m.fl && m.hd && m.hd.q === q) { A.stream(c, GX + 10, 620 - 130 * 0.92 + tilt(q.k, 0, 130, 0.92).my, GX, sy, D.BOT[q.k].col, t, q.k === "honey" || q.k === "chili" ? 18 : 14); A.splash(c, GX, sy, 50, t, D.BOT[q.k].col); } A.put(c, "b_" + q.k, lerp(q.x, tilt(q.k, GX + 12, 130, 0.92).x, l), lerp(q.y, 620, l), { rot: -1.95 * l * l, py: 130 * l, s: 0.92 }); });
      m.fly.forEach(function (f) { A.put(c, "ice", lerp(f.x, GX, f.t), lerp(760, 700, f.t) - Math.sin(f.t * Math.PI) * 210, { rot: f.r * f.t, mid: true, s: 0.8 }); }); m.btn = ready() ? N.pill(c, GX, 400, "쇠컵 덮기", fit(), t) : null;
    };
  };

  // ═══ 칵테일 2: 쉐킷쉐킷 — 위아래로 흔들고, 하얗게 얼면 손 떼기 ═══
  S.shake = function (m, o, X) {
    var CX = K.W / 2, CY = 560, ZA = 0.72, ZB = 0.96; m.E = 0; m.x = CX; m.y = CY; m.vy = 0; m.r = -0.42; m.cap = 0; m.n = 0; m.dir = 0; m.idle = 0; m.ly = CY; m.sw = 0;
    m.press = function (p) { if (m.done) return; m.g = { x: m.x - p.x, y: m.y - p.y }; m.p = p; m.ty = p.y; K.buzz(8); }; m.move = function (p) { if (m.g) m.p = p; }; m.up = function () { m.g = null; if (m.E >= ZA) end(); };
    function end() { if (m.done) return; var ok = m.E <= ZB; good(CX, 300, ok ? "꽁꽁 시원하게!" : "얼음이 녹아 싱거워졌어요", ok); X.cold = 1; m.finish(ok ? 1 : 0.6); }
    m.update = function (dt) {
      m.cap = Math.min(1, m.cap + dt * 3.5); if (m.cap >= 1 && !m.cl) { m.cl = 1; sfx("crack"); K.hit(0.4, 0.04); K.word("철컥!", CX, 330, "#fff", 0.9); }
      var ox = m.x, oy = m.y, tx = CX, ty = CY; if (m.g) { tx = clamp(m.p.x + m.g.x, CX - 260, CX + 260); ty = clamp(m.p.y + m.g.y, CY - 210, CY + 210); } m.x = lerp(m.x, tx, ease(m.g ? 1e-13 : 0.002, dt)); m.y = lerp(m.y, ty, ease(m.g ? 1e-13 : 0.002, dt)); var d = hyp(m.x - ox, m.y - oy), vy = (m.y - oy) / Math.max(dt, 0.004), vx = (m.x - ox) / Math.max(dt, 0.004); m.r = lerp(m.r, -0.42 + clamp((vy + vx) / 9000, -0.5, 0.5), 0.35); X.slosh = clamp(vy / 700, -3, 3);
      if (m.g) { var v = Math.abs(vy) > Math.abs(vx) ? vy : vx, s = v > 260 ? 1 : v < -260 ? -1 : 0; if (s && s !== m.dir) { m.dir = s; if (m.trip > 55) { m.n++; m.sw = 1; m.E += 0.052; sfx("shake"); sfx("ice", 0.35); K.buzz(10); K.fx.shake = Math.max(K.fx.shake, 0.16); if (m.n % 4 === 0) K.word(["쉐킷!", "쉐킷쉐킷!", "차르르!"][m.n / 4 % 3], m.x + rnd(-140, 140), 300, "#fff", 0.85); } m.trip = 0; } m.trip = (m.trip || 0) + d; if (m.E >= ZA && !m.cue) { m.cue = 1; sfx("ding"); K.buzz(16); } if (m.E > 1.12) { m.g = null; end(); } }
      m.sw = Math.max(0, m.sw - dt * 4); if (m.E > 0.3 && Math.random() < dt * 5 * m.E) K.burst(m.x + rnd(-90, 90), m.y + rnd(-160, 120), 1, ["#fff", "#cdeaf9"], 0.25, { star: true, g: 0.2 });
    };
    m.hint = function () { return m.E > ZB ? "앗, 얼음이 다 녹아요" : m.E >= ZA ? "쇠컵이 하얘졌어요. 손을 떼요!" : m.g ? "쉐킷쉐킷! 위아래로 빠르게" : "셰이커를 잡고 위아래로 흔들어요"; };
    m.draw = function (c, t) {
      A.shadow(c, m.x, 930, 120); var q = clamp(m.E / 0.7, 0, 1), y1 = m.y + 190, drop = (1 - m.cap) * -190, H = 0; c.save(); c.translate(m.x, m.y); c.rotate(m.r); c.scale(1.12, 1.12); c.translate(0, 175); var last = X.order[X.order.length - 1]; A.liquid(c, "mixglass", 0, 0, [{ col: K.mix(last ? D.BOT[last.k].col : X.col, X.col, q), f: 0.8 }], { slosh: X.slosh, inside: ices(X, X.ice, 0.8) });
      if (q < 1) { c.save(); c.globalAlpha = 1 - q; for (var i = 0; i < X.order.length - 1; i++) { c.beginPath(); c.ellipse(Math.sin(t * 9 + i * 2) * 22, -60 - i * 48, 46, 15, Math.sin(t * 7 + i) * 0.6, 0, 7); c.fillStyle = D.BOT[X.order[i].k].col; c.fill(); } c.restore(); } A.put(c, "mixglass", 0, 0); A.put(c, "tin", 0, -190 + drop);
      if (m.E > 0.2 && m.cap >= 1) { var fa = clamp((m.E - 0.2) / 0.55, 0, 1); for (i = 0; i < 26; i++) { var a = i * 2.4, rr = Math.sqrt((i + 0.5) / 26); K.star(c, Math.cos(a) * rr * 62, -300 + Math.sin(a) * rr * 92, (6 + i % 3 * 4) * fa, "rgba(255,255,255," + 0.85 * fa + ")"); } c.save(); c.globalAlpha = 0.42 * fa; U.box(c, -66, -392, 132, 176, 26, "#f2fbff"); c.restore(); } c.restore();
      var cs = Math.cos(m.r), sn = Math.sin(m.r); GB.cookArt.put(c, "ck_hand_l_grip", m.x - 10 * cs - 175 * sn * 0.9 - 70, m.y + 150, { rot: 0.9 + m.r, s: 1.25 }); GB.cookArt.put(c, "ck_hand_r_grip", m.x + 100 * cs + 150 * sn * -0.6, m.y - 130 + 40 * sn, { rot: -1.0 + m.r, s: 1.25 });
      vbar(c, CX + 330, 900, 380, m.E / 1.12, ZA / 1.12, ZB / 1.12, m.E >= ZA && m.E <= ZB, t); if (!m.g && !m.done && m.cap >= 1) { K.arrow(c, CX - 260, CY + 60, 0, -1, t); K.arrow(c, CX - 330, CY - 60, 0, 1, t + 0.38); }
    };
  };

  // ═══ 마무리: 고명 얹기, 톡톡수 ═══
  S.top = function (m, o, X) {
    var GX = K.W / 2, GY = 905, L = ["leaf", "star", "soda", "fruit", "pepper"], P = L.map(function (k, i) { return { k: k, x: GX + (i < 3 ? -1 : 1) * (i < 3 ? 570 - i * 172 : 255 + (i - 3) * 190) * Math.min(1.18, K.W / 1440), y: 905 }; }), W = X.free ? null : X.d; if (X.kind === "drink") P = P.filter(function (q) { return q.k !== "soda"; }); X.g = []; X.top = 0; m.fly = []; m.lift = 0;
    function hit(p) { return P.filter(function (q) { return hyp(p.x - q.x, (p.y - q.y + 70) * 0.7) < 92; })[0]; }
    m.press = function (p) { if (N.inPill(m.btn, p)) { sfx("tap"); go(); return; } var q = hit(p); if (!q) return; if (q.k === "soda") { m.soda = true; return; } m.drag = { k: q.k, x: p.x, y: p.y, x0: q.x, y0: p.y, q: q }; sfx("tap"); }; m.move = function (p) { if (m.drag) { m.drag.x = p.x; m.drag.y = p.y; } };
    m.up = function () { m.soda = false; var g = m.drag; m.drag = null; if (!g) return; var tap = hyp(g.x - g.x0, g.y - g.y0) < 70, on = Math.abs(g.x - GX) < 150; if (!tap && !on) { sfx("whiff", 0.4); return; } if (X.g.length >= 2) { K.word("두 개까지예요", GX, 420, "#fff", 0.7); return; } m.fly.push({ k: g.k, x: tap ? g.q.x : g.x, y: tap ? g.q.y - 60 : g.y, t: 0 }); };
    function ok() { return W ? X.g.indexOf(W.g) >= 0 && (!W.soda || X.top > 0.18) : X.g.length > 0; }
    function go() { if (m.done) return; var s = 1; if (W) { if (X.g.indexOf(W.g) < 0) s -= 0.4; s -= 0.2 * X.g.filter(function (k) { return k !== W.g; }).length; if (W.soda ? X.top < 0.12 : X.top > 0.05) s -= 0.4; } X.soda = X.top > 0.05 ? 1 : 0; good(GX, 380, "완성!", true); m.finish(clamp(s, 0.2, 1)); }
    m.update = function (dt) { m.fly.forEach(function (f) { f.t += dt * 3; if (f.t >= 1) { X.g.push(f.k); sfx("place"); K.buzz(12); K.burst(GX, 640, 7, ["#fff6da", "#ffe08a"], 0.6, { star: true }); if (W && ok() && !m.auto) m.auto = 0.01; } }); m.fly = m.fly.filter(function (f) { return f.t < 1; }); m.lift = lerp(m.lift, m.soda ? 1 : 0, ease(0.0006, dt)); m.fl = m.soda && m.lift > 0.9; X.slosh = m.fl ? Math.sin(m.t * 15) * 2 : (X.slosh || 0) * 0.9; if (m.fl && (X.fill || 0) + X.top < 0.95) { X.top += dt * 0.28; if (Math.random() < 0.35) sfx("bubble", 0.7); if (W && W.soda && X.top > 0.24 && !m.cue) { m.cue = 1; sfx("click"); K.buzz(12); } } if (W && ok() && !m.soda && !m.drag) { m.auto = (m.auto || 0) + dt; if (m.auto > 0.9) go(); } };
    m.hint = function () { if (m.soda) return "치이익… 톡톡수를 채워요"; if (W && W.soda && X.top < 0.18) return "톡톡수를 꾹 눌러 잔을 채워요"; return W ? ok() ? "완성이에요!" : GB.ui.josa(D.GAR[W.g], "을/를") + " 잔에 얹어요" : "고명을 얹거나 톡톡수를 채워요. 두 개까지 돼요"; };
    m.draw = function (c, t) {
      A.shadow(c, GX, GY + 4, 110); A.put(c, "coaster", GX, GY + 22); P.forEach(function (q) { if (q.k === "soda") { if (m.lift < 0.03) { A.shadow(c, q.x, q.y, 60); A.put(c, "b_soda", q.x, q.y, { s: 0.92 }); } name(c, D.BOT.soda.n, q.x, q.y + 38); } else { K.shadow(c, q.x, q.y - 50, 76, 76, 0); GB.cookArt.put(c, "ck_side_bowl", q.x, q.y - 50, { s: 1, sy: 0.62 }); [[-24, -6], [24, -8], [0, 8]].forEach(function (z, i) { A.put(c, "gr_" + q.k, q.x + z[0], q.y - 56 + z[1], { mid: true, s: 0.7, rot: (i - 1) * 0.35 }); }); name(c, D.GAR[q.k], q.x, q.y + 38); } var need = W && (W.soda && X.top < 0.18 ? q.k === "soda" : q.k === W.g && X.g.indexOf(q.k) < 0); if (need && !m.drag && !m.soda && !m.fly.length) K.target(c, q.x, q.y - (q.k === "soda" ? 110 : 60), 88, t); });
      var sy = A.surf(D.GLASS[X.glass], GY, Math.min(1, X.fill + X.top)); if (m.fl) A.stream(c, GX - 14, 480, GX, sy, "#dff4ff", t, 15); N.cup(c, X, GX, GY, t); if (m.lift >= 0.03) A.put(c, "b_soda", lerp(P[2].x, GX - 30 + 100, m.lift), lerp(GY, 620, m.lift), { s: 0.92, rot: -0.35 * m.lift }); m.fly.forEach(function (f) { A.put(c, "gr_" + f.k, lerp(f.x, GX, f.t), lerp(f.y, 660, f.t) - Math.sin(f.t * Math.PI) * 130, { mid: true, rot: (1 - f.t) * 3 }); }); if (m.drag) A.put(c, "gr_" + m.drag.k, m.drag.x, m.drag.y - 20, { mid: true, s: 1.15 });
      m.btn = X.free ? N.pill(c, GX, 330, "이대로 내기", ok(), t) : null;
    };
  };
})();
