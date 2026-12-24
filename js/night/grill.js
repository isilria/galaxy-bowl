/* 꼬치: 꽂기 · 뒤집으며 굽기 · 양념 — 본편 조리대처럼 위에서 내려다봐요. 왼쪽 숯불, 오른쪽 도마
   꼬치 하나 = { p: [조각 이름 셋], c: [이쪽, 저쪽 익은 정도], up: 지금 위로 보이는 쪽, sc: 조각마다 양념 정도 } */
(function () {
  var N = GB.night, S = N.steps, K = GB.cookKit, U = GB.sart, A = N.art, C2 = GB.cookArt, D = N.data, lw = K.lw, clamp = K.clamp, lerp = K.lerp, hyp = K.hyp, rnd = K.rnd, ease = K.ease, TAU = Math.PI * 2, GAP = 104;
  function sfx(n, v) { GB.sfx.play(n, v); }
  function px(n) { return n / K.k; }
  var SC = { tare: "rgba(120,48,18,.62)", honey: "rgba(170,95,225,.55)", salt: "#ffffff" };
  // 꼬치 하나. o: rot, flip 뒤집는 중 0~1, ghost 빈자리 그림, lift
  function stick(c, s, x, y, o) {
    o = o || {}; var f = o.flip || 0, q = Math.abs(Math.cos(f * Math.PI)), face = f > 0.5 ? s.up : f > 0 ? 1 - s.up : s.up, h = Math.sin(f * Math.PI) * 60 + (o.lift || 0) * 30; K.shade(c, x + 12, y + 16 + h * 0.5, 235, 40, 0.22); c.save(); c.translate(x, y - h); if (o.rot) c.rotate(o.rot); C2.put(c, "ck_skewer_stick", 0, 0, { sx: 1.06 });
    for (var i = 0; i < 3; i++) { var k = s.p[i], X0 = -96 + i * GAP; if (!k) { if (o.ghost && o.ghost[i]) piece(c, o.ghost[i], 0, X0, 0, 0.32, 1); continue; } var g = s.pop && s.pop[i] || 0; piece(c, k, s.c[face], X0 + g * 60, 0, 1, Math.max(0.25, q)); if (s.sc && s.sc[i] > 0) sauce(c, s.sk, X0, 0, D.PIECE[k].w, s.sc[i], i); }
    c.restore();
  }
  function piece(c, k, v, x, y, a, sy) { var P = D.PIECE[k]; c.save(); c.translate(x, y); if (sy != null && sy < 1) c.scale(1, sy); A.food(c, P.id, v, 0, 0, { s: P.s, a: a }); c.restore(); }
  function sauce(c, k, x, y, w, v, n) { var i; c.save(); c.globalAlpha *= Math.min(1, v); if (k === "salt") { for (i = 0; i < 9; i++) { var a = i * 2.4 + n; U.ell(c, x + Math.cos(a) * w * 0.32 * Math.sqrt(i / 9), y + Math.sin(a) * 30 * Math.sqrt(i / 9), 4, 3.4, "#fff", 1.4, "rgba(120,100,90,.7)"); } } else { U.ell(c, x, y + 2, w * 0.4, 33, SC[k]); U.ell(c, x - w * 0.12, y - 12, w * 0.17, 6, "rgba(255,240,210,.85)"); U.ell(c, x + w * 0.14, y + 8, w * 0.08, 4, "rgba(255,240,210,.6)"); } c.restore(); }
  N.stick = stick;

  // 밤 주방 바탕: 본편 조리대에 어둠과 등불
  function room(c, t, X, grillOn) {
    K.busy = true; K.floor(c, t); c.fillStyle = "rgba(38,18,66,.34)"; c.fillRect(-80, -K.top - 80, K.W + 160, 1160 + K.top * 2); U.glow(c, K.gx, 120, 520, "255,200,120", 0.35);
    var G = grillAt(); K.shade(c, G.x, G.y + 24, 300, 336, 0.3); A.put(c, "grill", G.x, G.y, { mid: true }); var h = X.heat || 0.5; U.glow(c, G.x, G.y, 330, "255,120,40", 0.26 * h + 0.05 * Math.sin(t * 5)); for (var i = 0; i < 14; i++) { var a = 0.5 + 0.5 * Math.sin(t * (2 + i % 4) + i * 2.6); U.glow(c, G.x + Math.sin(i * 5.3) * 190, G.y + Math.cos(i * 3.1) * 225, 42, "255,150,60", 0.34 * a * h); }
  }
  function grillAt() { return { x: K.S.x, y: 640 }; }
  function row(i) { return 640 + (i - 1) * 178; }

  // ═══ 1. 꽂기 — 재료를 끌어 꼬치 끝에 대고 쭉 밀어요. 톡 눌러도 꽂혀요 ═══
  S.skewer = function (m, o, X) {
    var W = X.free ? null : X.d.on, kinds = X.free ? ["meat", "leek", "mushroom", "pepper", "snail", "potato", "fruit"] : W.filter(function (k, i, a) { return a.indexOf(k) === i; }), BX = K.gx - 60, B = [], cols = kinds.length > 4 ? 4 : kinds.length, n = kinds.length; X.st = [0, 1, 2].map(function () { return { p: [], c: [0, 0], up: 0, sc: [0, 0, 0], sk: X.sauce, pop: [0, 0, 0] }; }); X.heat = 0.45;
    kinds.forEach(function (k, i) { var r = n > 4 && i >= 4 ? 1 : 0, cnt = n > 4 ? r ? n - 4 : 4 : n, j = r ? i - 4 : i, w = n > 4 ? 178 : 200; B.push({ k: k, x: BX + (j - (cnt - 1) / 2) * w, y: n > 4 ? 232 + r * 164 : 330 }); }); var SYY = [560, 700, 840], sx = BX; m.B = B; m.sy = SYY; m.sx = sx;
    function cur() { for (var i = 0; i < 3; i++) if (X.st[i].p.length < 3) return i; return -1; }
    function put(i, k) { var s = X.st[i]; if (i < 0 || s.p.length >= 3) return false; s.p.push(k); s.pop[s.p.length - 1] = 1; sfx("skewer"); K.hit(0.26, 0.02); K.word(["쏙!", "쏙쏙!", "꾹!"][s.p.length - 1], sx - 96 + (s.p.length - 1) * GAP, SYY[i] - 70, "#fff", 0.7); if (s.p.length === 3) { sfx("good"); K.ring(sx, SYY[i], 170, "#ffe9a0"); } return true; }
    function near(p) { return B.filter(function (q) { return hyp(p.x - q.x, p.y - q.y) < 92; })[0]; }
    m.press = function (p) { if (N.inPill(m.btn, p)) { sfx("tap"); end(); return; } var q = near(p); if (q) { m.g = { k: q.k, x: p.x, y: p.y, x0: p.x, y0: p.y, q: q, on: -1 }; sfx("tap"); K.buzz(8); return; } for (var i = 0; i < 3; i++) if (Math.abs(p.y - SYY[i]) < 62 && Math.abs(p.x - sx) < 220 && X.st[i].p.length) { X.st[i].p.pop(); sfx("pop"); K.word("뺐어요", p.x, p.y - 70, "#fff", 0.7); return; } };
    m.move = function (p) {
      var g = m.g; if (!g) return; var ox = g.x; g.x = p.x; g.y = p.y; var tip = sx + 240, i;
      if (g.on < 0) { for (i = 0; i < 3; i++) if (X.st[i].p.length < 3 && Math.abs(p.y - SYY[i]) < 58 && ox > tip - 30 && p.x <= tip) { g.on = i; g.stop = sx - 96 + X.st[i].p.length * GAP; sfx("skewer", 0.7); K.buzz(14); K.word("푹", tip, SYY[i] - 60, "#fff", 0.6); break; } }
      else { g.mv = (g.mv || 0) + Math.abs(p.x - ox); if (g.mv > 46) { g.mv = 0; K.buzz(5); sfx("rub", 0.7); } if (p.x <= g.stop + 6) { var k = g.k, j = g.on; m.g = null; put(j, k); } }
    };
    m.up = function () { var g = m.g; m.g = null; if (!g) return; if (g.on >= 0) { put(g.on, g.k); return; } if (hyp(g.x - g.x0, g.y - g.y0) < 24) { put(cur(), g.k); return; } for (var i = 0; i < 3; i++) if (Math.abs(g.y - SYY[i]) < 72 && Math.abs(g.x - sx) < 330 && put(i, g.k)) return; sfx("whiff", 0.4); };
    function full() { return X.st.every(function (s) { return s.p.length === 3; }); }
    function end() { if (m.done) return; var ok = 0; X.st.forEach(function (s) { s.p.forEach(function (k, i) { if (!W || W[i] === k) ok++; }); }); good(ok === 9 ? "가지런히!" : "내 맘대로!"); m.finish(clamp(ok / 9 + 0.05, 0.3, 1)); } function good(w) { N.good(sx, 400, w, true); }
    m.update = function (dt) { X.st.forEach(function (s) { for (var i = 0; i < 3; i++) s.pop[i] = Math.max(0, s.pop[i] - dt * 6); }); if (full() && W) { m.w = (m.w || 0) + dt; if (m.w > 0.7) end(); } else m.w = 0; };
    m.hint = function () { var i = cur(); if (i < 0) return "세 꼬치 다 꽂았어요!"; var k = W && W[X.st[i].p.length]; return m.g && m.g.on >= 0 ? "쭉 밀어 넣어요" : k ? GB.ui.josa(D.PIECE[k].n, "을/를") + " 꼬치 끝에 대고 쭉 밀어요 (" + X.st.reduce(function (a, s) { return a + s.p.length; }, 0) + " / 9)" : "마음에 드는 걸 꽂아요. 톡 눌러도 꽂혀요"; };
    m.draw = function (c, t) {
      room(c, t, X); K.shadow(c, sx, 700, 330, 235, 0); C2.put(c, "ck_board", sx, 700, { sx: 1.12 }); var i = cur(), need = W && i >= 0 && W[X.st[i].p.length];
      var bs = n > 4 ? 0.84 : 1; B.forEach(function (q) { K.shadow(c, q.x, q.y, 80 * bs, 80 * bs, 0); C2.put(c, "ck_side_bowl", q.x, q.y, { s: bs }); [[-24, -14], [24, -10], [2, 20]].forEach(function (z, j) { var P = D.PIECE[q.k]; A.food(c, P.id, 0, q.x + z[0], q.y + z[1], { s: P.s * 0.62 * bs, rot: (j - 1) * 0.5 }); }); K.text(c, D.PIECE[q.k].n, q.x, q.y + (n > 4 ? 82 : 100), Math.max(30, px(16)), "#fff", 1); if (need === q.k && !m.g) K.target(c, q.x, q.y, 92, t); });
      X.st.forEach(function (s, j) { stick(c, s, sx, SYY[j], { ghost: W }); }); var g = m.g; if (g) { if (g.on >= 0) { var x = clamp(g.x, g.stop, sx + 240); piece(c, g.k, 0, x, SYY[g.on], 1); C2.put(c, "ck_hand_r_grip", x + 74, SYY[g.on] + 46, { rot: -0.9 }); } else { K.shadow(c, g.x, g.y, 46, 40, 1); piece(c, g.k, 0, g.x, g.y - 26, 1); if (i >= 0) K.target(c, sx + 240, SYY[i], 46, t); } } else if (i >= 0 && need) { q = B.filter(function (z) { return z.k === need; })[0]; if (m.t > 1.2 && !X.st[0].p.length) K.guide(c, q.x, q.y, sx + 235, SYY[i], t); } var q;
      m.btn = X.free && full() ? N.pill(c, sx, 480, "숯불에 올리기", true, t) : null;
    };
  };

  // ═══ 2. 굽기 — 톡 누르면 뒤집혀요. 양쪽이 노릇하면 오른쪽 접시로 끌어요 ═══
  S.grill = function (m, o, X) {
    var ZA = 0.6, ZB = 1.02, PX = K.gx - 10, PY = 660, q0 = []; X.st.forEach(function (s, i) { s.y = row(i); s.x = K.gx - 60; s.y0 = [560, 700, 840][i]; s.in = 0; s.fl = 0; s.out = 0; s.fire = 0; s.c = [0, 0]; s.up = 0; }); m.fn = 2.4; m.done3 = 0; m.look = function () { K.look(K.W / 2, 560, 1.04); };
    function at(p) { return X.st.filter(function (s) { return !s.out && s.in >= 1 && Math.abs(p.y - s.y) < 82 && Math.abs(p.x - K.S.x) < 330; })[0]; }
    m.press = function (p) { var s = at(p); if (s) { m.g = { s: s, x: p.x, y: p.y, x0: p.x, y0: p.y }; K.buzz(6); } }; m.move = function (p) { if (m.g) { m.g.x = p.x; m.g.y = p.y; } };
    m.up = function () { var g = m.g; m.g = null; if (!g) return; var dx = g.x - g.x0, dy = g.y - g.y0, s = g.s; if (dx > 170) { take(s); return; } if (s.fl) return; flip(s); };
    function flip(s) { var d = 1 - s.up; s.fl = 0.001; s.up = d; s.n = (s.n || 0) + 1; sfx("turn"); K.hit(0.28, 0.02); var v = s.c[d]; if (s.n <= 6) K.word(v > ZB ? "앗, 탔어요" : v >= ZA ? "노릇!" : v > 0.3 ? "휙!" : "아직 하얘요", K.S.x, s.y - 66, v >= ZA && v <= ZB ? "#ffd95a" : "#fff", 0.8); if (s.fire > 0) { s.fire = 0; K.word("불 피했다!", K.S.x + 120, s.y - 66, "#ffd95a", 0.8); } }
    function take(s) { if (s.out) return; if (Math.min(s.c[0], s.c[1]) < 0.35) { K.word("아직 덜 익었어요", K.S.x, s.y - 66, "#ffd0c8", 0.75); sfx("miss"); return; } s.out = 0.001; s.slot = m.done3++; q0.push(side(s.c[0]) * 0.5 + side(s.c[1]) * 0.5); sfx("plate"); K.hit(0.3, 0.03); if (m.done3 >= 3) { X.heat = 0.5; m.endAt = m.t + 0.55; } }
    function side(v) { return v >= ZA - 0.03 && v <= ZB + 0.02 ? 1 : v < ZA ? clamp(1 - (ZA - v) * 2.4, 0.1, 1) : clamp(1 - (v - ZB) * 2.4, 0.1, 1); }
    m.update = function (dt) {
      X.heat = lerp(X.heat || 0.4, 1, ease(0.2, dt)); var on = 0; X.st.forEach(function (s, i) { if (s.in < 1) { s.in = Math.min(1, s.in + dt * 2.1); if (s.in >= 1) { sfx("sear", 0.8); K.buzz(8); } return; } if (s.out) { s.out = Math.min(1, s.out + dt * 3); return; } on++; if (s.fl) { s.fl += dt * 3.4; if (s.fl >= 1) s.fl = 0; return; } var dn = 1 - s.up, r = [0.118, 0.15, 0.108][i] * (s.fire > 0 ? 2.1 : 1) * (s.c[dn] > ZA ? 0.72 : 1); s.c[dn] += dt * r; if (s.fire > 0) s.fire -= dt; if (s.c[dn] > ZB && !s["w" + dn]) { s["w" + dn] = 1; sfx("miss"); K.word("타요!", K.S.x, s.y - 66, "#ffb09a", 0.9); } });
      GB.sfx.bed(!on ? null : "bed_grill" + (X.st.some(function (s) { return !s.out && s.in >= 1 && s.fire > 0; }) ? 2 : 1)); m.fn -= dt; if (on && m.fn <= 0) { var L = X.st.filter(function (s) { return !s.out && s.in >= 1 && !s.fl && Math.max(s.c[0], s.c[1]) > 0.3 && s.fire <= 0; }), s = L[Math.floor(Math.random() * L.length)]; if (s) { s.fire = 2.2; sfx("flare"); K.word("기름이 확!", K.S.x + rnd(-100, 100), s.y + 70, "#ffb04a", 0.8); K.burst(K.S.x, s.y, 9, ["#ffb14a", "#ffe08a"], 0.7, { up: true }); } m.fn = rnd(3, 4.6); }
      if (m.endAt && m.t > m.endAt) { var v = q0.reduce(function (a, z) { return a + z; }, 0) / 3; N.good(PX, 400, v > 0.85 ? "노릇노릇!" : "다 구웠어요", v > 0.85); m.finish(v); }
    };
    m.hint = function () { var f = X.st.filter(function (s) { return !s.out && s.fire > 0; })[0]; if (f) return "불길이 올라왔어요! 얼른 톡 뒤집어요"; if (X.st.some(function (s) { return !s.out && s.c[0] >= ZA && s.c[1] >= ZA; })) return "다 익은 꼬치는 오른쪽 접시로 휙 끌어요"; if (X.st.some(function (s) { return !s.out && s.c[1 - s.up] >= ZA; })) return "초록이 된 꼬치를 톡 눌러 뒤집어요"; return "지글지글… 동그라미가 초록이 되면 톡!"; };
    m.draw = function (c, t) {
      room(c, t, X); GB.cookLever.grill(c, X, m, t); K.shadow(c, PX, PY, 330, 185, 0); A.put(c, "longplate", PX, PY, { mid: true, s: 1.06 }); var held = m.g && m.g.x - m.g.x0 > 40 ? m.g : null;
      X.st.forEach(function (s, i) {
        if (s.out) return; if (s.in >= 1 && s.fire > 0) { for (var j = 0; j < 5; j++) C2.put(c, "ck_fire_small", K.S.x - 150 + j * 75, s.y + 6, { s: 0.9 + 0.25 * Math.sin(t * 21 + j * 2), a: Math.min(1, s.fire * 2) }); U.glow(c, K.S.x, s.y, 220, "255,150,50", 0.5); }
        var h = held && held.s === s, x = h ? K.S.x + held.x - held.x0 : lerp(s.x, K.S.x, s.in), y = h ? s.y + (held.y - held.y0) * 0.6 : lerp(s.y0, s.y, s.in); stick(c, s, x, y, { flip: s.fl, lift: h ? 1 : Math.sin(s.in * Math.PI) }); if (s.in < 1 || h) return;
        var dn = 1 - s.up, v = s.c[dn], ok = v >= ZA && v <= ZB, both = s.c[0] >= ZA && s.c[1] >= ZA, gx = K.S.x + 268, R = 40; K.round(c, gx, s.y, R + 9, "#43281a", 0); K.round(c, gx, s.y, R - 14, "#5d3a5c", 0); c.beginPath(); c.arc(gx, s.y, R - 6, 0, TAU); c.lineWidth = 15; c.strokeStyle = "rgba(255,243,220,.22)"; c.stroke(); c.beginPath(); c.arc(gx, s.y, R - 6, -Math.PI / 2 + TAU * ZA / 1.25, -Math.PI / 2 + TAU * ZB / 1.25); c.lineWidth = 8; c.strokeStyle = "#69b96c"; c.lineCap = "butt"; c.stroke(); if (v > 0.02) { c.beginPath(); c.arc(gx, s.y, R - 6, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(v / 1.25, 0, 1)); c.lineWidth = 15; c.strokeStyle = ok ? "#7fe08a" : v > ZB ? "#ff6a4a" : "#fff3dc"; c.lineCap = "round"; c.stroke(); } if (both) K.arrow(c, gx + 30, s.y, 1, 0, t); else if (ok) K.star(c, gx, s.y, 19 + 3 * Math.sin(t * 9), "#ffd95a", 2.5);
        if (Math.random() < 0.05) X.smoke.push({ x: K.S.x + rnd(-170, 170), y: s.y, t: 1, d: v > ZB });
      });
      X.st.forEach(function (s) { if (!s.out) return; var e = s.out, y1 = PY + (s.slot - 1) * 92; s.px = PX - 8; s.py = y1; stick(c, s, lerp(K.S.x + 200, s.px, e), lerp(s.y, y1, e) - Math.sin(e * Math.PI) * 60, {}); }); if (held && held.x - held.x0 > 60) K.target(c, PX, PY, 200, t);
      N.smoke(c, X);
    };
    if (!X.lit) GB.cookLever.gate(m, X, { kind: "grill", wrap: true, say: "앞쪽 레버를 눌러 석쇠에 불을 켜요" });
  };

  // ═══ 3. 양념 — 양념장은 붓으로 쓱쓱, 소금은 톡톡 ═══
  S.glaze = function (m, o, X) {
    var PX = K.gx - 10, PY = 660, k = X.sauce, salt = k === "salt", PT = { x: K.gx + 330 > K.W - 90 ? K.W - 100 : K.gx + 330, y: 455 }, L = []; if (X.free && !X.pick) m.ask = true; X.heat = 0.5; m.look = function () { K.look(K.gx - 40, 600, 1.06); }; m.f = { x: PX + 160, y: 420 }; m.dip = 1;
    function set(q) { k = X.sauce = q; salt = q === "salt"; m.ask = false; X.pick = 1; X.st.forEach(function (s) { s.sk = q; }); sfx("tap"); }
    X.st.forEach(function (s) { s.sk = k; }); m.press = function (p) { if (m.ask) { (m.opt || []).forEach(function (r) { if (N.inPill(r.r, p)) set(r.k); }); return; } m.hold = true; m.lp = p; m.f = p; rub(p, 30); }; m.up = function () { m.hold = false; };
    m.move = function (p) { if (!m.hold || m.done) return; var d = hyp(p.x - m.lp.x, p.y - m.lp.y), n = Math.max(1, Math.ceil(d / 30)), i; for (i = 1; i <= n; i++) rub({ x: lerp(m.lp.x, p.x, i / n), y: lerp(m.lp.y, p.y, i / n) }, d / n); m.lp = p; m.f = p; };
    function rub(p, d) { X.st.forEach(function (s) { for (var i = 0; i < 3; i++) { var x = s.px - 96 + i * GAP, y = s.py; if (Math.abs(p.x - x) < 62 && Math.abs(p.y - y) < 54 && s.sc[i] < 1) { var b = s.sc[i]; s.sc[i] = Math.min(1, b + d / 130); if (b < 1 && s.sc[i] >= 1) { sfx("pop", 0.6); K.buzz(8); K.burst(x, y, 3, salt ? "#fff" : k === "honey" ? "#d8a8ff" : "#ffcf8a", 0.4, { star: true, g: 0 }); } } } }); m.mv = (m.mv || 0) + d; if (m.mv > 90) { m.mv = 0; sfx(salt ? "sprinkle" : "brush"); K.buzz(4); if (salt) for (var j = 0; j < 4; j++) K.burst(p.x + rnd(-20, 20), p.y, 1, "#fff", 0.25); } }
    function pct() { var a = 0; X.st.forEach(function (s) { s.sc.forEach(function (v) { a += v; }); }); return a / 9; }
    m.update = function (dt) { var v = pct(); m.idle = m.hold ? 0 : (m.idle || 0) + dt; if (v >= 0.985 || v > 0.8 && m.idle > 1) { N.good(PX, 400, salt ? "솔솔!" : "윤기 좔좔!", true); m.finish(clamp(v + 0.05 - Math.max(0, m.t - 14) * 0.02, 0.5, 1)); } };
    m.hint = function () { return m.ask ? "양념을 골라요" : salt ? "소금을 꼬치 위에 골고루 톡톡 (" + Math.round(pct() * 100) + "%)" : GB.ui.josa(k === "honey" ? "꿀" : "양념장", "을/를") + " 붓으로 쓱쓱 발라요 (" + Math.round(pct() * 100) + "%)"; };
    m.draw = function (c, t) {
      room(c, t, X); K.shadow(c, PX, PY, 330, 185, 0); A.put(c, "longplate", PX, PY, { mid: true, s: 1.06 }); X.st.forEach(function (s) { stick(c, s, s.px, s.py, {}); }); if (!salt) { K.shadow(c, PT.x, PT.y, 100, 100, 0); A.put(c, "tarepot", PT.x, PT.y, { mid: true }); if (k === "honey") U.ell(c, PT.x, PT.y, 78, 78, "#a565e6"); }
      if (m.ask) { m.opt = [["tare", "양념장"], ["salt", "소금"], ["honey", "성운꿀"]].map(function (q, i) { return { k: q[0], r: N.pill(c, PX, 300 + i * Math.max(104, px(48)), q[1], true, 0) }; }); return; }
      if (m.done) return; var p = m.hold ? m.f : { x: PX + Math.sin(t * 2.2) * 150, y: PY - 90 + Math.cos(t * 2.2) * 30 }; if (salt) { C2.put(c, "ck_shaker", p.x + 26, p.y - 95 + (m.hold ? Math.sin(t * 30) * 10 : 0), { rot: 0.25 }); C2.put(c, "ck_hand_r_grip", p.x + 72, p.y - 140, { rot: 2.4 }); } else { C2.put(c, "ck_brush", p.x + 46, p.y + 120, { rot: -0.35 }); C2.put(c, "ck_hand_r_grip", p.x + 92, p.y + 235, { rot: -0.2 }); }
    };
  };
})();
