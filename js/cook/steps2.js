/* 2장 요리 열 가지의 손동작 (12-26 사용자 "2장 요리 손동작도 독창적이고 재밌게"). 1장 동작(js/cook/steps.js)과 겹치지 않게 새로 만들었어요.
   마렌(바다·발효): 얼음 물고기 포 뜨기, 해초 말이 발 말기, 새우 젓가락 튀김, 숙성고 온도 맞추기
   베스파(꿀·벌집·새콤): 포자 버섯 퐁퐁, 고기 양손 망치, 경단 통통 튕기기, 벌집 칸 밀랍 덮기
   4단계: 고래 칼집 내고 육즙 끼얹기, 벌집 케이크 층 쌓고 꿀 왕관
   동작 하나 = S.이름 = function (m, o, X). 끝나면 도마에 완성품 { k: "c2", d: 요리 } 을 두고 dish·serve 로 접시에. 완성품 그림은 DRAW (js/cook/bench.js OBJ.c2) */
GB.cookSteps2 = (function () {
  var K = GB.cookKit, A = GB.cookArt, U = GB.sart, G = GB.cookGrade, T = GB.cookAmt, S = GB.cookSteps.kinds, lw = K.lw, clamp = K.clamp, lerp = K.lerp, hyp = K.hyp, rnd = K.rnd, TAU = Math.PI * 2, INK = K.INK || "#43281a";
  function sfx(n, v) { GB.sfx.play(n, v); }
  function good(x, y, t, big) { K.hit(big ? 0.55 : 0.35, big ? 0.06 : 0.03); sfx(big ? "perfect" : "good"); K.word(t, x, y, "#ffd95a", big ? 1.1 : 0.9); K.burst(x, y + 40, big ? 14 : 8, ["#fff6da", "#ffe08a"], 0.8, { star: true }); }
  function meh(x, y, t) { sfx("miss"); K.word(t, x, y, "#ffd0c8", 0.75); K.buzz(16); }
  function want(X, k) { return X.req && X.req.k === k ? X.req.lv : 2; }
  function avg(a) { return a.length ? a.reduce(function (s, v) { return s + v; }, 0) / a.length : 0.6; }
  function begin(m, X) { var b = X.b; b.onBoard = null; b.stock = []; b.obj = null; b.vessel = null; m.zone = "board"; m.qs = []; m.u = 0; }
  // 끝: 손맛 점수와 (있으면) 넣은 양을 함께 매기고 도마에 완성품
  function end(m, X, d, why, k) {
    if (m.done) return; var q = avg(m.qs), w = why;
    if (k && X.amtOn) { X.b.amt[k] = T.level(k, m.u); var g = G.amounts([{ k: k, u: m.u, lv: want(X, k), nm: T.name(k) }]); if (g.q < q) { q = g.q; w = g.why; } }
    X.b.obj = { k: "c2", d: d, z: 1 }; good(K.B.x, K.B.y - 200, q > 0.85 ? "완성!" : "됐어요!", q > 0.85); m.finish(clamp(q, 0.2, 1), w);
  }
  // 넣은 양 고르기: 누를 때마다 하나, [됐어요] 단추로 끝
  var BTN = function () { return { x: K.B.x + 250, y: K.B.y + 250 }; };
  function onBtn(p) { var b = BTN(); return Math.abs(p.x - b.x) < K.near(120) && Math.abs(p.y - b.y) < K.near(52); }
  function drawAmt(c, m, X, k, on) {
    var b = BTN(), lv = T.level(k, m.u), w = want(X, k), nm = T.name(k);
    U.box(c, b.x - 115, b.y - 44, 230, 88, 32, on ? "#ffd95a" : "#fff6e2", lw(1.2), INK); K.text(c, "됐어요", b.x, b.y, 36, "#fff");
    for (var i = 0; i < 3; i++) U.box(c, K.B.x - 300 + i * 74, K.B.y + 228, 62, 40, 12, lv > i ? ["#9be0a8", "#ffd95a", "#ff9a6a"][i] : "rgba(255,255,255,.35)", lw(0.8), INK);
    K.text(c, nm + " " + T.LV[lv], K.B.x - 190, K.B.y + 290, 28, "#fff");
    if (X.req && X.req.k === k) K.text(c, "부탁: " + T.LV[w], K.B.x - 190, K.B.y + 190, 26, "#ffe08a");
  }
  function amtHint(X, k, act) { var w = want(X, k), nm = T.name(k), J = GB.ui.josa; return (w === 3 ? J(nm, "을/를") + " 많이 달래요. " : w === 1 ? J(nm, "은/는") + " 조금만 달래요. " : w === 0 ? J(nm, "은/는") + " 빼 달래요. " : "") + act + ", 다 되면 [됐어요]"; }
  function hand(c, x, y, o) { A.put(c, "ck_hand_r", x, y, o); }

  // ── 완성품 그림 (도마와 접시에서 같이 써요) ──
  function fishSlice(c, x, y, r, a) { c.save(); c.translate(x, y); c.rotate(r); U.ell(c, 0, 0, 62, 24, "rgba(220,244,255," + (a || 0.92) + ")", lw(1), INK); U.line(c, [[-40, -4], [38, -10]], lw(0.6), "rgba(255,150,170,.7)"); U.line(c, [[-36, 8], [34, 2]], lw(0.6), "rgba(255,150,170,.5)"); c.restore(); }
  function kelp(c, x, y, w, h, r) { c.save(); c.translate(x, y); c.rotate(r || 0); U.box(c, -w / 2, -h / 2, w, h, h / 2, "#2f7a5c", lw(1), INK); U.line(c, [[-w / 2 + 14, 0], [w / 2 - 14, 0]], lw(0.5), "rgba(160,230,190,.6)"); c.restore(); }
  function shrimp(c, x, y, k, r, s) { c.save(); c.translate(x, y); c.rotate(r || 0); c.scale(s || 1, s || 1); var col = k < 0.6 ? K.mix("#ffd6c8", "#ffe4a0", k / 0.6) : k < 1.05 ? K.mix("#ffe4a0", "#e8a040", (k - 0.6) / 0.45) : K.mix("#e8a040", "#6a3a1a", clamp((k - 1.05) / 0.3, 0, 1)); U.box(c, -58, -20, 104, 40, 20, col, lw(1.1), INK); for (var i = 0; i < 3; i++) U.line(c, [[-30 + i * 22, -18], [-34 + i * 22, 18]], lw(0.5), "rgba(67,40,26,.35)"); U.ell(c, 58, 0, 18, 14, "#ff8f7a", lw(0.9), INK); if (k < 0.3) { c.globalAlpha = 0.5; U.ell(c, -10, 0, 60, 26, "#9ff7ff"); } c.restore(); }
  function mushroom(c, x, y, p, sp) { var r = 34 + p * 18; U.box(c, x - 12, y - 4, 24, 40, 8, "#f3ead8", lw(0.9), INK); U.ell(c, x, y - 8, r, r * 0.7, sp ? "#c9a7e8" : "#b38ad8", lw(1), INK); U.ell(c, x - r * 0.35, y - 16, 8, 6, "#fff"); U.ell(c, x + r * 0.3, y - 4, 6, 5, "#fff"); }
  function bar(c, x, y, w, v, lo, hi, col) { U.box(c, x - w / 2, y - 16, w, 32, 14, "rgba(255,255,255,.22)", lw(0.9), INK); U.box(c, x - w / 2 + w * lo, y - 16, w * (hi - lo), 32, 10, "rgba(155,224,168,.75)"); U.box(c, x - w / 2 + w * clamp(v, 0, 1) - 6, y - 26, 12, 52, 6, col || "#ffd95a", lw(0.8), INK); }
  function gauge(c, x, y, h, v, lo, hi, col) { U.box(c, x - 14, y - h, 28, h, 12, "rgba(255,255,255,.22)", lw(0.8), INK); U.box(c, x - 14, y - h * hi, 28, h * (hi - lo), 8, "rgba(155,224,168,.75)"); U.box(c, x - 20, y - h * clamp(v, 0, 1) - 4, 40, 8, 4, col || "#ffd95a", lw(0.6), INK); }
  function hex(c, x, y, r, fill, l) { c.beginPath(); for (var i = 0; i < 6; i++) { var a = i * TAU / 6 + Math.PI / 6; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); c.fillStyle = fill; c.fill(); if (l !== 0) { c.lineWidth = l || lw(1); c.strokeStyle = INK; c.stroke(); } }
  var DRAW = {
    icefish: function (c, o) { for (var i = 0; i < 5; i++) fishSlice(c, -90 + i * 45, 10 - Math.abs(i - 2) * 10, -0.5 + i * 0.25); kelp(c, 0, 60, 200, 26, 0); },
    kelproll: function (c) { [-110, 0, 110].forEach(function (x) { U.ell(c, x, 0, 50, 50, "#2a5e48", lw(1.2), INK); U.ell(c, x, 0, 40, 40, "#fffaf0"); c.beginPath(); for (var a = 0; a < 12; a += 0.3) c.lineTo(x + Math.cos(a) * a * 2.8, Math.sin(a) * a * 2.8); c.lineWidth = lw(0.8); c.strokeStyle = "#3d8a66"; c.stroke(); U.ell(c, x, 0, 8, 8, "#ff9a7a"); }); },
    tempura: function (c) { [-0.4, 0, 0.4].forEach(function (r, i) { shrimp(c, -50 + i * 50, -30 + i * 30, 0.9, r - 0.6); }); for (var i = 0; i < 9; i++) U.ell(c, rnd(-90, 90), rnd(-60, 60), 4, 4, "#ffffff"); },
    whaleaged: function (c) { for (var i = 0; i < 6; i++) { var a = -2.4 + i * 0.5; c.save(); c.translate(Math.cos(a) * 60, Math.sin(a) * 60 + 50); c.rotate(a + Math.PI / 2); U.box(c, -30, -50, 60, 100, 18, "#f0a6b4", lw(1), INK); U.line(c, [[-18, -30], [18, 30]], lw(0.6), "rgba(255,255,255,.8)"); c.restore(); } U.ell(c, 0, 50, 26, 22, "#bfefff", lw(0.9), INK); },
    sporesour: function (c) { for (var i = 0; i < 5; i++) mushroom(c, -100 + i * 50, (i % 2) * 30, 0.2, 1); for (var j = 0; j < 7; j++) U.ell(c, rnd(-110, 110), rnd(-40, 50), 9, 7, "rgba(190,240,90,.85)", lw(0.5), INK); },
    sweetmeat: function (c) { for (var i = 0; i < 6; i++) U.box(c, -110 + (i % 3) * 75, -50 + Math.floor(i / 3) * 70, 66, 52, 18, "#d68a4a", lw(1), INK); c.globalAlpha = 0.8; U.ell(c, 0, -5, 140, 70, "rgba(255,150,60,.55)"); c.globalAlpha = 1; for (var j = 0; j < 5; j++) U.ell(c, -80 + j * 40, -20 + (j % 2) * 30, 10, 8, "#ffe14a", lw(0.6), INK); },
    dumpling: function (c, o) { [-80, 0, 80].forEach(function (x, i) { U.ell(c, x, (i % 2) * -20, 48, 46, "#ffe58a", lw(1.2), INK); U.ell(c, x - 14, (i % 2) * -20 - 16, 12, 9, "rgba(255,255,255,.7)"); for (var k = 0; k < 6; k++) U.ell(c, x + Math.cos(k) * 26, (i % 2) * -20 + Math.sin(k * 2) * 24, 4, 4, "#e2a02a"); }); U.line(c, [[-120, 40], [-40, 60], [40, 40], [120, 60]], lw(2.2), "rgba(230,160,40,.8)"); },
    pickle: function (c) { U.box(c, -80, -90, 160, 190, 40, "rgba(255,210,110,.85)", lw(1.3), INK); U.box(c, -90, -110, 180, 36, 14, "#c98a3a", lw(1.1), INK); for (var i = 0; i < 5; i++) { U.ell(c, -40 + (i % 3) * 40, -20 + Math.floor(i / 3) * 60, 22, 22, "#a8e05a", lw(0.8), INK); U.ell(c, -40 + (i % 3) * 40, -20 + Math.floor(i / 3) * 60, 10, 10, "#e8ffb0"); } hex(c, 0, 50, 18, "#ffcc4a"); },
    whaleroast: function (c) { U.box(c, -150, -80, 300, 160, 60, "#b8653a", lw(1.4), INK); c.save(); c.beginPath(); c.rect(-140, -72, 280, 144); c.clip(); for (var i = -4; i <= 4; i++) { U.line(c, [[i * 50 - 80, -90], [i * 50 + 80, 90]], lw(0.8), "rgba(67,40,26,.6)"); U.line(c, [[i * 50 + 80, -90], [i * 50 - 80, 90]], lw(0.8), "rgba(67,40,26,.6)"); } c.restore(); U.ell(c, -60, -30, 40, 14, "rgba(255,230,180,.5)"); for (var j = 0; j < 8; j++) U.ell(c, rnd(-120, 120), rnd(-50, 50), 5, 5, "#ffffff"); },
    cake: function (c, o) { var L = (o && o.L) || [1, 1, 1, 1]; for (var i = 0; i < 4; i++) { var w = 230 * L[i]; U.box(c, -w / 2 + ((o && o.X) ? o.X[i] : 0), 60 - i * 44, w, 46, 14, i % 2 ? "#ffe08a" : "#f6c45a", lw(1.1), INK); for (var h = 0; h < 4; h++) hex(c, -w / 2 + 30 + h * (w - 60) / 3 + ((o && o.X) ? o.X[i] : 0), 83 - i * 44, 9, "rgba(255,255,255,.35)", 0); } var n = (o && o.crown) || 5; for (var k = 0; k < n; k++) { var x = -90 + k * (180 / Math.max(1, n - 1)); U.ell(c, x, -110, 16, 22, "#ffb52e", lw(0.9), INK); } },
  };
  function drawDone(c, o, t) { (DRAW[o.d] || DRAW.icefish)(c, o, t); }

  // 1. 얼음 물고기 발효회: 칼을 왼쪽 끝에서 오른쪽 끝까지 한 번에 고르게 쓱 → 얇은 포 네 장, 다시마 덮기(양)
  S.s2_shave = function (m, o, X) {
    begin(m, X); var C = K.B, x0 = C.x - 230, x1 = C.x + 210, y = C.y - 40, n = 4, sl = [], st = "cut"; m.st = function () { return st; };
    m.press = function (p) { if (st === "kelp") { if (onBtn(p)) { end(m, X, "icefish", "", "kelp"); return true; } if (p.x > C.x + 100 && p.y < C.y + 160) { m.u++; sfx("put"); K.buzz(8); K.word("착", p.x, p.y - 60, "#c9f7d2", 0.7); if (m.u >= 5) end(m, X, "icefish", "", "kelp"); } return true; } if (Math.abs(p.y - y) < 130 && p.x < x0 + 120) m.cut = { x: p.x, t: 0, dy: 0, v: [] }; return true; };
    m.move = function (p) { var q = m.cut; if (!q) return; var dx = p.x - q.x; if (q.t > 0) q.v.push(dx / Math.max(q.t, 0.01)); q.dy = Math.max(q.dy, Math.abs(p.y - y)); q.x = p.x; q.t = 0; if (dx > 0 && Math.random() < 0.4) K.burst(p.x, y + 10, 1, "#e6faff", 0.5, { g: 0 }); if (p.x > x1) slice(); };
    m.up = function () { if (m.cut && m.cut.x < x1) { meh(C.x, C.y - 170, "끝까지 쭉!"); } m.cut = null; };
    m.update = function (dt) { if (m.cut) m.cut.t += dt; };
    function slice() { var q = m.cut; m.cut = null; var v = q.v.slice(2), mu = avg(v), sd = Math.sqrt(avg(v.map(function (z) { return (z - mu) * (z - mu); }))), even = clamp(1 - sd / Math.max(mu, 1) * 0.8, 0, 1), sp = mu > 2600 ? 0.5 : mu < 350 ? 0.6 : 1, s = clamp(0.35 + 0.45 * even * sp + (q.dy < 70 ? 0.2 : 0), 0.3, 1); m.qs.push(s); sl.push(rnd(-0.3, 0.3)); sfx("shave"); K.hit(0.3, 0.03); if (s > 0.8) good(C.x, C.y - 170, "얇게!"); else K.word(mu > 2600 ? "너무 빨라요" : mu < 350 ? "끊겼어요" : "울퉁불퉁", C.x, C.y - 170, "#fff", 0.75); if (sl.length >= n) { st = "kelp"; sfx("whoosh"); } }
    m.win = function () { m.qs = [1, 1, 1, 1]; m.u = 3; end(m, X, "icefish", "", "kelp"); };
    m.hint = function () { return st === "cut" ? "칼을 왼쪽 끝에서 오른쪽 끝까지 고르게 쓱 (" + sl.length + " / " + n + ")" : amtHint(X, "kelp", "다시마를 톡톡 눌러 포 위에 덮고"); };
    m.under = function (c, t) {
      if (st === "cut") { K.shadow(c, C.x, y + 10, 250, 70, 0); U.ell(c, C.x - 10, y, 240 - sl.length * 30, 62, "#bfe6f6", lw(1.4), INK); U.ell(c, C.x - 10, y + 14, 200 - sl.length * 26, 20, "rgba(255,255,255,.5)"); c.beginPath(); c.moveTo(C.x + 220 - sl.length * 30, y); c.lineTo(C.x + 290 - sl.length * 30, y - 50); c.lineTo(C.x + 290 - sl.length * 30, y + 50); c.closePath(); c.fillStyle = "#9fd3ea"; c.fill(); c.lineWidth = lw(1.2); c.strokeStyle = INK; c.stroke(); U.ell(c, C.x - 190 + sl.length * 30, y - 14, 9, 9, "#2a2a3a"); c.save(); c.setLineDash([18, 14]); U.line(c, [[x0, y], [x1, y]], lw(0.8), "rgba(255,255,255,.8)"); c.restore(); }
      sl.forEach(function (r, i) { fishSlice(c, C.x - 160 + i * 75, C.y + 120, r); });
      if (st === "kelp") { for (var i = 0; i < Math.min(m.u, 8); i++) kelp(c, C.x - 130 + (i % 4) * 75, C.y + 115 + Math.floor(i / 4) * 16, 80, 22, rnd(-0.05, 0.05)); for (var j = 0; j < 3; j++) kelp(c, C.x + 220, C.y - 90 + j * 30, 150, 30, 0.1 * j); drawAmt(c, m, X, "kelp", T.fit && T.fit("kelp", m.u, want(X, "kelp")) === 1); }
    };
    m.over = function (c, t) { if (st !== "cut" || m.done) return; var x = m.cut ? m.cut.x : x0 + ((t * 0.6) % 1) * (x1 - x0); U.box(c, x - 6, y - 150, 12, 120, 6, "#dfe8f5", lw(1), INK); U.box(c, x - 14, y - 200, 28, 60, 10, "#6a4a3a", lw(1), INK); if (!m.cut) K.arrow(c, x0 + 40, y - 90, 1, 0, t); };
  };

  // 2. 심해 해초 말이: 밥을 톡톡 얹고(양) → 발을 위로 쓱쓱 밀어 말기. 쉬면 풀려요(단단함)
  S.s2_maki = function (m, o, X) {
    begin(m, X); var C = K.B, st = "rice", roll = 0, idle = 0, loose = 0, sw = 0;
    m.press = function (p) { if (st === "rice") { if (onBtn(p) && m.u > 0) { st = "roll"; sfx("put"); return true; } if (Math.abs(p.x - C.x) < 230 && Math.abs(p.y - C.y) < 170) { m.u++; sfx("squish"); K.buzz(6); K.burst(p.x, p.y, 5, "#fffaf0", 0.5); if (m.u >= 8) st = "roll"; } return true; } m.lp = p; m.acc = 0; return true; };
    m.move = function (p) { if (st !== "roll" || !m.lp) return; var d = m.lp.y - p.y; m.lp = p; if (d > 0) { m.acc += d; idle = 0; roll = Math.min(1, roll + d / 900); if (m.acc > 120) { m.acc = 0; sw++; sfx("rub"); K.buzz(5); } if (roll >= 1 && !m.done) { m.qs = [clamp(1 - loose * 0.18, 0.35, 1)]; end(m, X, "kelproll", "중간에 쉬어서 헐거워요", "rice"); } } };
    m.up = function () { m.lp = null; };
    m.update = function (dt) { if (st !== "roll" || roll <= 0 || m.done) return; idle += dt; if (idle > 0.9) { idle = 0.4; roll = Math.max(0, roll - 0.08); loose++; meh(C.x, C.y - 190, "스르르 풀려요!"); } };
    m.win = function () { m.qs = [1]; m.u = 4; end(m, X, "kelproll", "", "rice"); };
    m.hint = function () { return st === "rice" ? amtHint(X, "rice", "김 위에 밥을 톡톡 얹고") : "발을 아래에서 위로 쉬지 말고 쓱쓱 밀어 말아요 (" + Math.round(roll * 100) + "%)"; };
    m.under = function (c, t) {
      var top = C.y + 170 - roll * 300; for (var i = 0; i < 12; i++) U.box(c, C.x - 250, C.y - 170 + i * 30, 500, 26, 6, "#d9c27a", lw(0.6), INK);
      if (top > C.y - 160) { U.box(c, C.x - 220, C.y - 150, 440, top - C.y + 150, 10, "#1f4f3c", lw(1.2), INK); for (var j = 0; j < Math.min(m.u, 8); j++) U.ell(c, C.x - 160 + (j % 4) * 105, C.y - 100 + Math.floor(j / 4) * 70, 50, 26, "#fffaf0", lw(0.6), INK); }
      if (roll > 0) { var r = 40 + roll * 40; U.box(c, C.x - 230, top - r, 460, r * 2, r, "#2a5e48", lw(1.4), INK); U.line(c, [[C.x - 200, top - r * 0.4], [C.x + 200, top - r * 0.4]], lw(0.6), "rgba(160,230,190,.6)"); }
      if (st === "rice") drawAmt(c, m, X, "rice", T.fit("rice", m.u, want(X, "rice")) === 1);
    };
    m.over = function (c, t) { if (st === "roll" && !m.lp && !m.done) K.arrow(c, C.x + 280, C.y + 60, 0, -1, t); if (st === "roll" && m.lp) { hand(c, C.x - 120, C.y + 170 - roll * 300 + 70); A.put(c, "ck_hand_l", C.x + 120, C.y + 170 - roll * 300 + 70); } };
  };

  // 3. 발광 새우 튀김: 젓가락으로 새우를 하나씩 기름에 담갔다가 금빛일 때 건져 망에. 셋이 따로 익어요 → 소금 톡톡(양)
  S.s2_dip = function (m, o, X) {
    begin(m, X); var C = K.B, P = { x: C.x + 120, y: C.y - 20 }, R = { x: C.x - 190, y: C.y + 120 }, st = "fry", sh = [], i;
    for (i = 0; i < 3; i++) sh.push({ x: C.x - 230 + i * 90, y: C.y - 150, k: 0, at: "tray", hx: C.x - 230 + i * 90, hy: C.y - 150 });
    m.press = function (p) { if (st === "salt") { if (onBtn(p)) { end(m, X, "tempura", "", "tsalt"); return true; } if (hyp(p.x - R.x, p.y - R.y) < 200) { m.u++; sfx("sprinkle"); K.burst(p.x, p.y, 6, "#fff", 0.5, { g: 0 }); if (m.u >= 5) end(m, X, "tempura", "", "tsalt"); } return true; }
      m.h = sh.filter(function (q) { return q.at !== "rack" && hyp(q.x - p.x, q.y - p.y) < K.near(80); })[0]; if (m.h) { m.h.held = 1; K.buzz(8); } return true; };
    m.move = function (p) { if (m.h) { m.h.x = p.x; m.h.y = p.y; } };
    m.up = function () { var q = m.h; m.h = null; if (!q) return; q.held = 0; if (hyp(q.x - P.x, q.y - P.y) < 170) { if (q.at !== "oil") { q.at = "oil"; sfx("sear"); K.burst(P.x, P.y, 10, "#fff6c8", 0.6); } q.x = P.x + rnd(-60, 60); q.y = P.y + rnd(-50, 50); } else if (q.at === "oil" && hyp(q.x - R.x, q.y - R.y) < 200) { q.at = "rack"; var k = q.k, s = k >= 0.75 && k <= 1.02 ? 1 : k >= 0.6 && k <= 1.15 ? 0.7 : 0.35; m.qs.push(s); q.x = R.x - 90 + m.qs.length * 50; q.y = R.y; if (s === 1) good(R.x, R.y - 120, "바삭!"); else K.word(k < 0.75 ? "덜 익었어요" : "탔어요", R.x, R.y - 120, "#ffd0c8", 0.75); if (m.qs.length >= 3) st = "salt"; } else if (q.at === "oil") { q.x = P.x; q.y = P.y; } else { q.x = q.hx; q.y = q.hy; } };
    m.update = function (dt) { sh.forEach(function (q) { if (q.at === "oil") { q.k += dt * 0.16 * (q.held ? 0.3 : 1); if (Math.random() < dt * 6) K.burst(q.x + rnd(-40, 40), q.y, 1, "#fff6c8", 0.4, { g: -0.2 }); } }); };
    m.win = function () { m.qs = [1, 1, 1]; m.u = 3; end(m, X, "tempura", "", "tsalt"); };
    m.hint = function () { return st === "fry" ? "새우를 기름에 넣었다가 금빛이 되면 왼쪽 망으로 건져요 (" + m.qs.length + " / 3)" : amtHint(X, "tsalt", "망 위를 톡톡 눌러 소금을 치고"); };
    m.under = function (c, t) { U.ell(c, P.x, P.y + 12, 190, 160, "#5a5f6e", lw(1.4), INK); U.ell(c, P.x, P.y, 170, 140, "#f0b84a"); U.ell(c, P.x - 50, P.y - 40, 60, 24, "rgba(255,255,255,.35)"); for (var j = 0; j < 7; j++) c.strokeRect && U.line(c, [[R.x - 150 + j * 50, R.y - 60], [R.x - 150 + j * 50, R.y + 60]], lw(0.6), "#8a8f9c"); U.box(c, R.x - 160, R.y - 64, 320, 128, 16, "rgba(255,255,255,.08)", lw(1), INK); sh.forEach(function (q) { shrimp(c, q.x, q.y, q.k, 0, q.at === "oil" ? 1.05 : 1); }); if (st === "salt") drawAmt(c, m, X, "tsalt", T.fit("tsalt", m.u, want(X, "tsalt")) === 1); };
    m.over = function (c, t) { if (m.h) { U.line(c, [[m.h.x + 30, m.h.y - 10], [m.h.x + 170, m.h.y - 160]], lw(1.6), "#a8743a"); U.line(c, [[m.h.x + 40, m.h.y + 4], [m.h.x + 180, m.h.y - 140]], lw(1.6), "#a8743a"); } else if (st === "fry" && !m.done) { var q = sh.filter(function (z) { return z.at === "oil" && z.k >= 0.75; })[0] || sh.filter(function (z) { return z.at === "tray"; })[0]; if (q) K.guide(c, q.x, q.y, q.at === "oil" ? R.x : P.x, q.at === "oil" ? R.y : P.y, t); } };
  };

  // 4. 서리 고래 숙성회: 숙성고 바늘이 자꾸 따뜻해져요. 누르고 있으면 찬 바람, 바늘을 파란 칸에 붙잡아 두기
  S.s2_chill = function (m, o, X) {
    begin(m, X); var C = K.B, v = 0.5, vel = 0, hold = 0, inT = 0, all = 0, DUR = 7, frost = 0; m.v = function () { return v; };
    m.press = function () { hold = 1; sfx("whoosh", 0.5); return true; }; m.up = function () { hold = 0; };
    m.update = function (dt) { if (m.done) return; all += dt; vel += ((hold ? -0.85 : 0.6) + Math.sin(all * 2.3) * 0.35) * dt; vel *= Math.pow(0.2, dt); v = clamp(v + vel * dt, 0, 1); if (v <= 0 || v >= 1) vel = 0; var ok = v > 0.3 && v < 0.63; if (ok) inT += dt; frost = lerp(frost, 1 - v, dt * 2); if (hold && Math.random() < dt * 12) K.burst(C.x + rnd(-150, 150), C.y - 120, 1, "#e6faff", 0.5, { g: 0.2 }); if (all >= DUR) { m.qs = [clamp(inT / DUR / 0.8, 0.3, 1)]; end(m, X, "whaleaged", v < 0.3 ? "너무 차가워서 얼었어요" : "숙성고가 따뜻했어요"); } };
    m.win = function () { m.qs = [1]; end(m, X, "whaleaged", ""); };
    m.hint = function () { return "누르고 있으면 찬 바람. 바늘을 파란 칸에 붙잡아 숙성시켜요 (" + Math.max(0, Math.ceil(DUR - all)) + "초)"; };
    m.under = function (c, t) { U.box(c, C.x - 240, C.y - 190, 300, 380, 30, "#d8e6f0", lw(1.4), INK); U.box(c, C.x - 215, C.y - 165, 250, 330, 20, "#9cc7dc", lw(1), INK); U.box(c, C.x - 180, C.y - 30, 180, 110, 30, "#f0a6b4", lw(1.2), INK); U.line(c, [[C.x - 150, C.y], [C.x - 40, C.y + 50]], lw(0.6), "rgba(255,255,255,.8)"); c.save(); c.globalAlpha = frost * 0.6; U.box(c, C.x - 215, C.y - 165, 250, 330, 20, "#ffffff"); c.restore();
      var gx = C.x + 160, gy = C.y + 60, R = 130; c.beginPath(); c.arc(gx, gy, R, Math.PI, TAU); c.lineWidth = 40; c.strokeStyle = "#ff8a6a"; c.stroke(); c.beginPath(); c.arc(gx, gy, R, Math.PI + 0.3 * Math.PI, Math.PI + 0.63 * Math.PI); c.strokeStyle = "#6ac8ff"; c.stroke(); c.beginPath(); c.arc(gx, gy, R, Math.PI, Math.PI + 0.3 * Math.PI); c.strokeStyle = "#e6faff"; c.stroke(); var a = Math.PI + v * Math.PI; U.line(c, [[gx, gy], [gx + Math.cos(a) * (R + 10), gy + Math.sin(a) * (R + 10)]], lw(2), INK); U.ell(c, gx, gy, 16, 16, "#43281a"); U.box(c, gx - 150, gy + 40, 300 * clamp(inT / DUR / 0.8, 0, 1), 20, 10, "#6ac8ff"); U.box(c, gx - 150, gy + 40, 300, 20, 10, "rgba(0,0,0,0)", lw(0.8), INK); };
  };

  // 5. 포자버섯 새콤 볶음: 버섯 갓이 부풀었을 때 톡 → 포자가 퐁. 다 터뜨리면 위에서 흔들리는 산성 열매를 눌러 똑똑(양, 버섯에 맞히기)
  S.s2_puff = function (m, o, X) {
    begin(m, X); var C = K.B, M = [], i, st = "puff", fx = 0, drops = [], hit = 0; for (i = 0; i < 5; i++) M.push({ x: C.x - 220 + i * 110, y: C.y + 40 + (i % 2) * 70, ph: rnd(0, TAU), sp: rnd(1.6, 2.6), done: 0 });
    m.press = function (p) { if (st === "sour") { if (onBtn(p) && m.u > 0) { finishS(); return true; } drops.push({ x: fx, y: C.y - 170, vy: 0 }); m.u++; sfx("blup", 0.7); if (m.u >= 5) setTimeout0(); return true; }
      var q = M.filter(function (z) { return !z.done && hyp(z.x - p.x, z.y - 20 - p.y) < K.near(80); })[0]; if (!q) return true; var pf = (Math.sin(q.ph) + 1) / 2; if (pf > 0.72) { q.done = 1; m.qs.push(pf > 0.88 ? 1 : 0.8); sfx("pop"); K.burst(q.x, q.y - 40, 14, ["#e0ff8a", "#c9a7e8"], 0.9); K.word("퐁!", q.x, q.y - 110, "#e0ff8a", 0.9); } else { m.qs.push(0.4); meh(q.x, q.y - 110, "아직 작아요"); } if (M.every(function (z) { return z.done; })) st = "sour"; return true; };
    function setTimeout0() { m.wait = 1.2; }
    function finishS() { if (m.done) return; m.qs.push(m.u ? clamp(hit / m.u + 0.2, 0.3, 1) : 0.5); end(m, X, "sporesour", "열매 즙이 버섯을 빗나갔어요", "acid"); }
    m.update = function (dt) { M.forEach(function (q) { if (!q.done) q.ph += dt * q.sp; }); fx = C.x + Math.sin(m.t * 1.7) * 230; drops.forEach(function (d) { if (d.end) return; d.vy += 1800 * dt; d.y += d.vy * dt; if (d.y > C.y + 30) { d.end = 1; var on = M.some(function (q) { return Math.abs(q.x - d.x) < 55; }); if (on) { hit++; sfx("sear", 0.5); K.burst(d.x, C.y + 30, 6, "#e0ff8a", 0.6); } else K.burst(d.x, C.y + 60, 3, "#fff", 0.3); } }); if (m.wait) { m.wait -= dt; if (m.wait <= 0) finishS(); } };
    m.win = function () { m.qs = [1, 1]; m.u = 3; hit = 3; end(m, X, "sporesour", "", "acid"); };
    m.hint = function () { return st === "puff" ? "갓이 크게 부풀었을 때 톡 눌러 포자를 터뜨려요 (" + M.filter(function (q) { return q.done; }).length + " / 5)" : amtHint(X, "acid", "열매가 버섯 위에 올 때 눌러 즙을 떨어뜨리고"); };
    m.under = function (c, t) { U.box(c, C.x - 280, C.y - 20, 560, 200, 40, "#5d5450", lw(1.4), INK); M.forEach(function (q) { mushroom(c, q.x, q.y, q.done ? 0.1 : (Math.sin(q.ph) + 1) / 2, q.done); }); if (st === "sour") { U.ell(c, fx, C.y - 190, 46, 40, "#b8e04a", lw(1.2), INK); U.ell(c, fx, C.y - 182, 30, 24, "#efffb0"); drops.forEach(function (d) { if (!d.end) U.ell(c, d.x, d.y, 9, 13, "#d8ff6a", lw(0.6), INK); }); drawAmt(c, m, X, "acid", T.fit("acid", m.u, want(X, "acid")) === 1); } };
  };

  // 6. 산성 열매 탕수 고기: 빛나는 쪽을 번갈아 망치로 쾅(왼·오), 그다음 소스 냄비를 누르고 있어 기울여 붓기(눈금 = 양)
  S.s2_pound = function (m, o, X) {
    begin(m, X); var C = K.B, st = "pound", side = 0, n = 0, N = 10, flat = 0, last = 0, lvl = 0, tilt = 0, pouring = 0;
    m.press = function (p) { if (st === "pour") { pouring = 1; return true; } var s = p.x < C.x ? 0 : 1, gap = m.t - last; last = m.t; if (s === side) { n++; flat = n / N; side = 1 - side; m.qs.push(gap > 0.18 && gap < 0.9 ? 1 : 0.7); sfx("press"); K.hit(0.4, 0.03); K.burst(p.x, p.y, 6, "#ffe0d0", 0.6); K.word(s ? "쾅!" : "쿵!", p.x, p.y - 90, "#ffd95a", 0.8); if (n >= N) { st = "pour"; sfx("whoosh"); } } else { m.qs.push(0.35); meh(p.x, p.y - 90, "반대쪽!"); } return true; };
    m.up = function () { if (st === "pour" && pouring) { pouring = 0; if (lvl > 0.05) { m.u = Math.max(1, Math.round(lvl * 5)); end(m, X, "sweetmeat", "고기를 번갈아 두드리지 못했어요", "acid"); } } };
    m.update = function (dt) { if (st !== "pour" || m.done) return; tilt = lerp(tilt, pouring ? 1 : 0, dt * 6); if (pouring && tilt > 0.5) { lvl = Math.min(1, lvl + dt * 0.32); if (Math.random() < dt * 10) sfx("pour", 0.3); if (lvl >= 1) { pouring = 0; m.u = 5; end(m, X, "sweetmeat", "", "acid"); } } };
    m.win = function () { m.qs = [1]; m.u = 3; end(m, X, "sweetmeat", "", "acid"); };
    m.hint = function () { return st === "pound" ? "빛나는 쪽을 망치로 번갈아 쾅! (" + n + " / " + N + ")" : amtHint(X, "acid", "냄비를 누르고 있으면 소스가 부어져요. 눈금을 보고 손을 떼요").replace(", 다 되면 [됐어요]", ""); };
    m.under = function (c, t) { var w = 220 + flat * 120, h = 150 - flat * 50; U.box(c, C.x - w, C.y - h + 30, w * 2, h * 2, 50, "#d68a6a", lw(1.4), INK); for (var i = 0; i < 6; i++) U.ell(c, C.x - w + 60 + i * (w * 2 - 120) / 5, C.y + 30 + Math.sin(i * 2) * h * 0.4, 18, 12, "rgba(255,240,230,.7)"); if (st === "pound") { c.save(); c.globalAlpha = 0.25 + 0.15 * Math.sin(t * 8); U.box(c, side ? C.x : C.x - w, C.y - h + 30, w, h * 2, 40, "#fff6a0"); c.restore(); }
      if (st === "pour" || lvl > 0) { var px = C.x + 140, py = C.y - 200; c.save(); c.translate(px, py); c.rotate(-tilt * 0.9); U.box(c, -70, -50, 140, 100, 24, "#8a8f9c", lw(1.2), INK); U.ell(c, -70, -30, 18, 14, "#ff9a3a"); c.restore(); if (pouring && tilt > 0.5) U.line(c, [[px - 80, py - 20], [px - 120, py + 60], [C.x, C.y]], lw(3), "rgba(255,150,60,.85)"); c.save(); c.globalAlpha = 0.7; U.ell(c, C.x, C.y + 30, w * 0.8 * Math.sqrt(lvl + 0.01), h * 0.8 * Math.sqrt(lvl + 0.01), "#ff9a3a"); c.restore();
        var bx = C.x + 300, by = C.y + 170; U.box(c, bx - 22, by - 300, 44, 300, 18, "rgba(255,255,255,.2)", lw(1), INK); var z = T.zone("acid", want(X, "acid")); U.box(c, bx - 22, by - 300 * (z[1] / 5) , 44, 300 * (z[1] - z[0] + 1) / 5 * 0.9, 10, "rgba(155,224,168,.6)"); U.box(c, bx - 22, by - 300 * lvl, 44, 300 * lvl, 18, "#ff9a3a"); } };
    m.over = function (c, t) { if (st !== "pound" || m.done) return; var x = side ? C.x + 170 : C.x - 170; U.box(c, x - 16, C.y - 260, 32, 150, 10, "#a8743a", lw(1), INK); U.box(c, x - 60, C.y - 300, 120, 60, 18, "#9aa3b5", lw(1.2), INK); };
  };

  // 7. 꽃가루 경단: 떨어지는 반죽을 도마에 닿기 전에 톡 쳐서 통통 튕기면 점점 동그래져요 → 꽃가루 그릇 톡톡(양)
  S.s2_bounce = function (m, o, X) {
    begin(m, X); var C = K.B, b = { x: C.x, y: C.y - 300, vy: 0, sq: 0 }, n = 0, N = 5, st = "bounce", floorY = C.y + 150, round = 0;
    m.press = function (p) { if (st === "pollen") { if (onBtn(p)) { end(m, X, "dumpling", "", "pollen"); return true; } if (hyp(p.x - (C.x + 230), p.y - (C.y - 60)) < 140) { m.u++; sfx("sprinkle"); K.burst(C.x, C.y + 40, 10, "#ffe14a", 0.6, { g: 0.3 }); if (m.u >= 5) end(m, X, "dumpling", "", "pollen"); } return true; }
      if (hyp(p.x - b.x, p.y - b.y) < K.near(110) && b.vy > 0) { var low = clamp((b.y - (C.y - 120)) / (floorY - C.y + 120), 0, 1); b.vy = -1250; b.sq = 0.35; n++; round = n / N; m.qs.push(low > 0.55 ? 1 : 0.7); sfx("blup"); K.buzz(10); K.word(low > 0.55 ? "통!" : "톡", b.x, b.y - 100, low > 0.55 ? "#ffd95a" : "#fff", 0.8); b.x = clamp(b.x + rnd(-120, 120), C.x - 220, C.x + 160); if (n >= N) { st = "pollen"; b.y = C.y + 40; b.vy = 0; } } return true; };
    m.update = function (dt) { b.sq = Math.max(0, b.sq - dt * 2); if (st !== "bounce") return; b.vy += 1500 * dt; b.y += b.vy * dt; if (b.y > floorY) { b.y = floorY; b.vy = -700; m.qs.push(0.3); round = Math.max(0, round - 0.2); meh(b.x, b.y - 120, "철퍼덕!"); sfx("squish"); } };
    m.win = function () { m.qs = [1]; m.u = 3; end(m, X, "dumpling", "", "pollen"); };
    m.hint = function () { return st === "bounce" ? "떨어지는 반죽을 도마에 닿기 전에 톡 쳐 올려요 (" + n + " / " + N + ")" : amtHint(X, "pollen", "꽃가루 그릇을 톡톡 눌러 묻히고"); };
    m.under = function (c, t) { K.shade(c, b.x, floorY + 30, 70, 20, 0.25); var sx = 1 + b.sq - (1 - round) * 0.25, sy = 1 - b.sq + (1 - round) * 0.1; U.ell(c, b.x, b.y, 62 * sx, 54 * sy, "#fff0c0", lw(1.2), INK); for (var i = 0; i < Math.min(m.u, 10) * 3; i++) U.ell(c, b.x + Math.cos(i * 2.3) * 40, b.y + Math.sin(i * 1.7) * 34, 4, 4, "#f0b02a"); if (st === "pollen") { U.ell(c, C.x + 230, C.y - 60, 110, 70, "#c98a3a", lw(1.2), INK); U.ell(c, C.x + 230, C.y - 70, 90, 50, "#ffe14a"); drawAmt(c, m, X, "pollen", T.fit("pollen", m.u, want(X, "pollen")) === 1); } };
  };

  // 8. 여왕벌 꿀 산미 절임 (0.9.8, 사용자 01-02 "꿀 절임은 좀 더 특색 있게" → 안 셋 중 "1번"): ① 꽃 쪽으로 곧은 구간을 맞춰 8자 춤 세 번(벌들이 산미 꽃꿀을 가져와요)
  //    → ② 벌들이 나른 산성 열매의 별 자리를 포크로 콕콕(열매가 빙글 돌아요), 열매 수 = 양, [됐어요] → ③ 뚜껑 닫고 압력 바가 초록일 때 톡 열어 가스 빼기 넷. 숫자는 우리가 정함 (인계서 0-79)
  S.s2_cap = function (m, o, X) {
    begin(m, X); var C = K.B, J = GB.config && GB.config.cookJump || 0, st = ["dance", "prick", "gas"][J] || "dance", HV = { x: C.x - 60, y: C.y }, path = null, dances = 0, flower = 0, bees = [], nectar = 0;
    var fr = null, spin = 0, marks = 0, fq = [], gasN = 0, pr = 0, prSp = 0.3, clk = 0;
    function newFlower() { flower = rnd(0, Math.PI); }
    function newFruit() { fr = { a: 0, star: [0, 1, 2].map(function (i) { return { a: i * TAU / 3 + rnd(-0.3, 0.3), hit: false }; }), q: [] }; spin = 0.9 + m.u * 0.25; }
    newFlower(); if (st === "prick") newFruit(); if (st === "gas") prSp = rnd(0.22, 0.34);
    function next() { if (st === "dance") { st = "prick"; newFruit(); sfx("whoosh"); } else if (st === "prick") { st = "gas"; fr = null; prSp = rnd(0.22, 0.34); sfx("whoosh"); } }
    m.press = function (p) {
      if (st === "dance") { path = [{ x: p.x, y: p.y }]; return true; }
      if (st === "prick") {
        if (onBtn(p)) { next(); return true; }
        if (!fr) return true; var R = 110, best = null, bd = 1e9; fr.star.forEach(function (s) { if (s.hit) return; var x = C.x - 60 + Math.cos(fr.a + s.a) * R * 0.6, y = C.y + Math.sin(fr.a + s.a) * R * 0.6, d = hyp(p.x - x, p.y - y); if (d < bd) { bd = d; best = s; } });
        if (!best || hyp(p.x - (C.x - 60), p.y - C.y) > 140) return true; sfx("tap"); K.hit(0.2, 0.02);
        if (bd < K.near(26)) { best.hit = true; fr.q.push(bd < 14 ? 1 : 0.8); K.word("콕!", p.x, p.y - 50, "#ffd95a", 0.7); } else { fr.q.push(0.4); meh(p.x, p.y - 50, "열매가 터졌어요"); best.hit = true; }
        if (fr.star.every(function (s) { return s.hit; })) { m.qs.push(avg(fr.q)); m.u++; sfx("pop"); K.burst(C.x - 60, C.y + 120, 8, "#b8e04a", 0.6); if (m.u >= 6) next(); else newFruit(); }
        return true;
      }
      if (hyp(p.x - (C.x - 60), p.y - (C.y - 110)) < K.near(120)) { var s = pr >= 0.7 && pr <= 0.9 ? 1 : pr >= 0.5 ? 0.6 : 0.4; m.qs.push(s); sfx(s === 1 ? "pop" : "put"); if (s === 1) good(C.x - 60, C.y - 230, "푸슉~"); else meh(C.x - 60, C.y - 230, pr < 0.5 ? "아직 가스가 적어요" : "향이 조금 날아갔어요"); pr = 0; gasN++; prSp = rnd(0.22, 0.36); if (gasN >= 4) end(m, X, "pickle", "8자 춤이 비뚤었거나 열매가 터졌거나 가스를 못 뺐어요", "acid"); }
      return true;
    };
    m.move = function (p) { if (st === "dance" && path) { var L = path[path.length - 1]; if (hyp(p.x - L.x, p.y - L.y) > 10) path.push({ x: p.x, y: p.y }); } };
    m.up = function () {
      if (st !== "dance" || !path) return; var P = path; path = null; if (P.length < 14) return;
      var mx = avg(P.map(function (q) { return q.x; })), my = avg(P.map(function (q) { return q.y; })), sxx = 0, syy = 0, sxy = 0, turn = 0, net = 0, len = 0;
      P.forEach(function (q) { var dx = q.x - mx, dy = q.y - my; sxx += dx * dx; syy += dy * dy; sxy += dx * dy; });
      for (var i = 2; i < P.length; i++) { var a1 = Math.atan2(P[i - 1].y - P[i - 2].y, P[i - 1].x - P[i - 2].x), a2 = Math.atan2(P[i].y - P[i - 1].y, P[i].x - P[i - 1].x), d = a2 - a1; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; turn += Math.abs(d); net += d; len += hyp(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y); }
      var ax = 0.5 * Math.atan2(2 * sxy, sxx - syy), l1 = (sxx + syy) / 2 + Math.sqrt(Math.pow((sxx - syy) / 2, 2) + sxy * sxy), l2 = (sxx + syy) / 2 - Math.sqrt(Math.pow((sxx - syy) / 2, 2) + sxy * sxy), ratio = Math.sqrt(l1 / Math.max(l2, 1));
      if (len < 450 || turn < TAU * 1.3 || Math.abs(net) > Math.PI * 1.2 || ratio < 1.4) { meh(C.x, C.y - 230, Math.abs(net) > Math.PI * 1.2 ? "빙글 원이에요. 8자로!" : "8자를 크게 그려요"); return; }
      var diff = Math.abs(((ax - flower) % Math.PI + Math.PI * 1.5) % Math.PI - Math.PI / 2), s = diff < 0.21 ? 1 : diff < 0.44 ? 0.75 : 0.45;
      m.qs.push(s); dances++; sfx(s === 1 ? "good" : "put"); if (s === 1) good(C.x, C.y - 230, "붕붕! 다 알아들었어요"); else meh(C.x, C.y - 230, s > 0.5 ? "방향이 조금 달라요" : "엉뚱한 쪽이에요");
      for (var k = 0; k < Math.round(3 + s * 5); k++) bees.push({ t: -k * 0.12, a: flower + rnd(-0.25, 0.25) + (s < 1 ? (Math.random() < 0.5 ? 1 : -1) * diff : 0), go: 1 });
      nectar = Math.min(1, nectar + s / 3); newFlower();
    };
    m.update = function (dt) {
      clk += dt; bees.forEach(function (b) { b.t += dt; }); bees = bees.filter(function (b) { return b.t < 2.2; });
      if (st === "dance" && dances >= 3 && !bees.length) next();
      if (st === "prick" && fr) fr.a += dt * spin;
      if (st === "gas") { pr += dt * prSp; if (pr >= 1) { m.qs.push(0.35); meh(C.x - 60, C.y - 230, "펑! 뚜껑이 튀었어요"); K.burst(C.x - 60, C.y - 110, 14, ["#ffd26a", "#b8e04a"], 0.9, { up: true }); K.buzz(20); pr = 0; gasN++; if (gasN >= 4) end(m, X, "pickle", "8자 춤이 비뚤었거나 열매가 터졌거나 가스를 못 뺐어요", "acid"); } }
    };
    m.win = function () { m.qs = [1]; m.u = 3; end(m, X, "pickle", "", "acid"); };
    m.peek = function () { return { st: st, flower: flower, fr: fr, pr: pr, bees: bees.length, dances: dances, HV: HV }; };      // 시험용(tests/v098/pickle.js)
    m.hint = function () { return st === "dance" ? "손가락으로 8자 춤! 가운데 곧은 길을 꽃 쪽으로 맞춰요 (" + dances + " / 3)" : st === "prick" ? amtHint(X, "acid", "빙글 도는 열매의 별 자리를 포크로 콕콕 찌르고") + " (열매 " + m.u + ")" : "압력 바가 초록일 때 뚜껑을 톡 눌러 가스를 빼요 (" + gasN + " / 4)"; };
    m.under = function (c, t) {
      if (st === "dance") {
        var fx = HV.x + Math.cos(flower) * 230, fy = HV.y + Math.sin(flower) * 190, fx2 = HV.x - Math.cos(flower) * 230, fy2 = HV.y - Math.sin(flower) * 190;
        [[fx, fy], [fx2, fy2]].forEach(function (q, i) { if (i) { c.save(); c.globalAlpha = 0.35; } for (var k = 0; k < 6; k++) U.ell(c, q[0] + Math.cos(k * 1.05) * 24, q[1] + Math.sin(k * 1.05) * 24, 16, 16, "#f6a8d8", lw(0.6), INK); U.ell(c, q[0], q[1], 14, 14, "#ffcc4a", lw(0.6), INK); if (i) c.restore(); });
        c.setLineDash && c.setLineDash([14, 12]); U.line(c, [[fx2, fy2], [fx, fy]], lw(0.6), "rgba(255,255,255,.45)"); c.setLineDash && c.setLineDash([]);
        hex(c, HV.x, HV.y, 70, "#f6d27a", lw(1.2)); for (var h = 0; h < 6; h++) { var ha = h * TAU / 6; hex(c, HV.x + Math.cos(ha) * 60, HV.y + Math.sin(ha) * 60, 30, "#ffd26a", lw(0.6)); }
        bees.forEach(function (b) { if (b.t < 0) return; var k = b.t < 1.1 ? b.t / 1.1 : 2 - b.t / 1.1, x = HV.x + Math.cos(b.a) * 230 * k, y = HV.y + Math.sin(b.a) * 190 * k + Math.sin(b.t * 20) * 6; U.ell(c, x, y, 12, 9, "#ffcc2a", lw(0.6), INK); U.ell(c, x - 3, y - 8, 8, 5, "rgba(255,255,255,.8)"); });
        bar(c, C.x, C.y - 250, 260, nectar, 0.9, 1);
      } else if (st === "prick") {
        c.save(); c.translate(C.x + 200, C.y + 40); c.scale(0.7, 0.7); DRAW.pickle(c); c.restore(); for (var i = 0; i < Math.min(m.u, 8); i++) U.ell(c, C.x + 170 + (i % 3) * 28, C.y + 70 - Math.floor(i / 3) * 24, 13, 13, "#a8e05a", lw(0.5), INK);
        if (fr) { U.ell(c, C.x - 60, C.y, 110, 110, "#a8e05a", lw(1.4), INK); U.ell(c, C.x - 90, C.y - 35, 30, 20, "#e8ffb0"); fr.star.forEach(function (s) { var x = C.x - 60 + Math.cos(fr.a + s.a) * 66, y = C.y + Math.sin(fr.a + s.a) * 66; if (s.hit) U.ell(c, x, y, 8, 8, "#5a8a2a"); else { c.save(); c.translate(x, y); c.rotate(fr.a); c.beginPath(); for (var k2 = 0; k2 < 10; k2++) { var r2 = k2 % 2 ? 7 : 17, a2 = k2 * Math.PI / 5; c.lineTo(Math.cos(a2) * r2, Math.sin(a2) * r2); } c.closePath(); c.fillStyle = "#fff6b0"; c.fill(); c.lineWidth = lw(0.6); c.strokeStyle = INK; c.stroke(); c.restore(); } }); }
        drawAmt(c, m, X, "acid", T.fit("acid", m.u, want(X, "acid")) === 1);
      } else {
        c.save(); c.translate(C.x - 60, C.y + 40); c.scale(1.2, 1.2); DRAW.pickle(c); c.restore(); var lift = pr > 0.75 ? Math.sin(t * 40) * 6 * (pr - 0.75) * 4 : 0; U.box(c, C.x - 170, C.y - 130 - lift, 220, 44, 16, "#c98a3a", lw(1.2), INK);
        for (var b2 = 0; b2 < 3 + Math.floor(pr * 8); b2++) U.ell(c, C.x - 110 + (b2 * 37) % 100, C.y + 100 - ((t * 60 + b2 * 40) % 160), 6, 6, "rgba(255,255,255,.6)", lw(0.3), INK);
        gauge(c, C.x + 170, C.y + 160, 300, pr, 0.7, 0.9);
      }
    };
    m.over = function (c, t) { if (st === "dance" && path && path.length > 1) U.line(c, path.map(function (q) { return [q.x, q.y]; }), lw(0.9), "rgba(255,230,120,.9)"); };
  };

  // 9. 서리 고래 통구이: 칼집을 한쪽으로 셋, 반대쪽으로 셋 쭉 → 화덕에서 마르면(갈라짐) 국자로 육즙을 끼얹고, 금빛일 때 [꺼내기]
  S.s2_roast = function (m, o, X) {
    begin(m, X); var C = K.B, st = "score", cuts = [], brown = 0, dry = 0, burns = 0, pool = { x: C.x + 230, y: C.y + 170 };
    m.press = function (p) { if (st === "roast") { if (onBtn(p)) { m.qs.push(brown >= 0.78 && brown <= 1.02 ? 1 : brown >= 0.62 && brown <= 1.15 ? 0.65 : 0.35); m.qs.push(clamp(1 - burns * 0.2, 0.3, 1)); end(m, X, "whaleroast", brown < 0.78 ? "덜 구워졌어요" : "너무 오래 구웠어요"); return true; } if (hyp(p.x - pool.x, p.y - pool.y) < K.near(110)) m.ladle = { x: p.x, y: p.y }; return true; } m.cut = { a: [p.x, p.y], b: [p.x, p.y] }; return true; };
    m.move = function (p) { if (m.cut) m.cut.b = [p.x, p.y]; if (m.ladle) { m.ladle.x = p.x; m.ladle.y = p.y; } };
    m.up = function () { var q = m.cut; m.cut = null; if (q) { var dx = q.b[0] - q.a[0], dy = q.b[1] - q.a[1], L = hyp(dx, dy); if (L > 180) { var d = dx * dy > 0 ? 1 : 0, sk = cuts.filter(function (z) { return z.d === d; }).length; if (sk < 3) { var s = Math.abs(Math.abs(Math.atan2(dy, dx)) - (d ? 0.78 : 2.36)) < 0.45 ? 1 : 0.6; cuts.push({ a: q.a, b: q.b, d: d }); m.qs.push(s); sfx("scrape"); K.buzz(8); } else meh(C.x, C.y - 200, "반대 방향으로!"); if (cuts.length >= 6) { st = "roast"; sfx("sear"); } } }
      var l = m.ladle; m.ladle = null; if (l && Math.abs(l.x - C.x) < 220 && Math.abs(l.y - C.y) < 130) { dry = 0; sfx("pour"); K.burst(l.x, l.y, 10, "#ffcf8a", 0.6); K.word("촤르르", l.x, l.y - 80, "#ffd95a", 0.7); } };
    m.update = function (dt) { if (st !== "roast" || m.done) return; brown += dt * 0.085; dry += dt * 0.28; if (dry > 1) { dry = 0.5; burns++; meh(C.x, C.y - 200, "말라서 탔어요!"); } if (brown > 1.35) { m.qs.push(0.3); end(m, X, "whaleroast", "너무 오래 구웠어요"); } };
    m.win = function () { m.qs = [1]; end(m, X, "whaleroast", ""); };
    m.hint = function () { return st === "score" ? "고기에 칼집을 비스듬히 쭉쭉, 한쪽으로 셋 반대쪽으로 셋 (" + cuts.length + " / 6)" : dry > 0.6 ? "갈라져요! 오른쪽 아래 육즙을 국자로 떠서 고기에 끼얹어요" : "금빛이 되면 [됐어요]를 눌러 꺼내요"; };
    m.under = function (c, t) { var col = K.mix("#f2b8b0", "#b8653a", clamp(brown / 0.9, 0, 1)); if (brown > 1.02) col = K.mix("#b8653a", "#4a2a1a", clamp((brown - 1.02) / 0.33, 0, 1)); if (st === "roast") { U.box(c, C.x - 280, C.y - 200, 560, 400, 40, "#3a2a2a", lw(1.4), INK); c.save(); c.globalAlpha = 0.5 + 0.2 * Math.sin(t * 9); U.box(c, C.x - 250, C.y + 120, 500, 40, 20, "#ff7a2a"); c.restore(); }
      U.box(c, C.x - 200, C.y - 110, 400, 220, 80, col, lw(1.4), INK); c.save(); c.beginPath(); c.rect(C.x - 190, C.y - 100, 380, 200); c.clip(); cuts.forEach(function (z) { U.line(c, [z.a, z.b], lw(0.9), "rgba(67,40,26,.7)"); }); if (dry > 0.6) for (var i = 0; i < 5; i++) U.line(c, [[C.x - 150 + i * 70, C.y - 60], [C.x - 130 + i * 70, C.y - 20], [C.x - 150 + i * 70, C.y + 10]], lw(0.7), "rgba(255,255,255," + (dry - 0.6) * 2 + ")"); c.restore(); if (m.cut) U.line(c, [m.cut.a, m.cut.b], lw(1), "#fff");
      if (st === "roast") { U.ell(c, pool.x, pool.y, 90, 46, "#c8742a", lw(1.2), INK); U.ell(c, pool.x, pool.y - 6, 70, 30, "#ffcf8a"); var b = BTN(); U.box(c, b.x - 115, b.y - 44, 230, 88, 32, brown >= 0.78 && brown <= 1.02 ? "#ffd95a" : "#fff6e2", lw(1.2), INK); K.text(c, "꺼내기", b.x, b.y, 36, "#fff"); U.box(c, C.x - 200, C.y - 160, 400 * clamp(brown / 1.2, 0, 1), 20, 10, col); U.box(c, C.x - 200 + 400 * 0.78 / 1.2, C.y - 166, 400 * 0.24 / 1.2, 32, 8, "rgba(0,0,0,0)", lw(0.9), "#ffd95a"); } };
    m.over = function (c, t) { if (m.ladle) { U.ell(c, m.ladle.x, m.ladle.y, 40, 26, "#ffcf8a", lw(1), INK); U.line(c, [[m.ladle.x + 30, m.ladle.y - 10], [m.ladle.x + 150, m.ladle.y - 120]], lw(1.4), "#9aa3b5"); } };
  };

  // 10. 여왕벌 꿀 벌집 케이크: 좌우로 오가는 층을 딱 맞게 톡 떨어뜨려 넷 쌓기 → 꿀 주머니를 누르고 있다 떼면 왕관 방울(방울 수 = 양)
  S.s2_stack = function (m, o, X) {
    begin(m, X); var C = K.B, L = [1], XS = [0], st = "stack", cur = { x: -200, dir: 1, w: 1 }, drip = 0, drips = [];
    m.press = function (p) { if (st === "crown") { if (onBtn(p) && m.u > 0) { fin(); return true; } m.hold = 1; drip = 0; return true; } var top = XS[XS.length - 1], w0 = L[L.length - 1], ov = Math.max(0, Math.min(top + w0 * 115, cur.x + cur.w * 115) - Math.max(top - w0 * 115, cur.x - cur.w * 115)) / 230, nx = (Math.max(top - w0 * 115, cur.x - cur.w * 115) + Math.min(top + w0 * 115, cur.x + cur.w * 115)) / 2;
      if (ov <= 0.05) { m.qs.push(0.3); meh(C.x, C.y - 200, "툭 떨어졌어요"); ov = 0.3; nx = top; } else { var s = ov / w0; m.qs.push(s > 0.92 ? 1 : s > 0.7 ? 0.75 : 0.45); if (s > 0.92) good(C.x, C.y - 200, "딱!"); else sfx("put"); } L.push(ov); XS.push(nx); cur = { x: -200, dir: 1, w: ov }; if (L.length >= 4) st = "crown"; return true; };
    m.up = function () { if (st === "crown" && m.hold) { m.hold = 0; var s = drip >= 0.4 && drip <= 0.8 ? 1 : drip > 0.15 ? 0.65 : 0; if (s) { m.u++; drips.push(drip); m.qs.push(s); sfx("blup", 0.7); K.word(s === 1 ? "똑!" : drip > 0.8 ? "줄줄" : "쪼끔", C.x, C.y - 240, s === 1 ? "#ffd95a" : "#fff", 0.75); if (m.u >= 5) fin(); } } };
    m.update = function (dt) { if (st === "stack") { cur.x += cur.dir * dt * (260 + L.length * 60); if (Math.abs(cur.x) > 200) { cur.dir *= -1; cur.x = clamp(cur.x, -200, 200); } } if (m.hold) drip = Math.min(1.2, drip + dt); };
    m.win = function () { m.qs = [1]; m.u = 3; L = [1, 1, 1, 1]; XS = [0, 0, 0, 0]; fin(); };
    function fin(why) { end(m, X, "cake", why || "", "qhoney"); if (X.b.obj && X.b.obj.d === "cake") { X.b.obj.L = L.slice(0, 4); X.b.obj.X = XS.slice(0, 4); X.b.obj.crown = Math.max(1, drips.length || 3); } }
    m.hint = function () { return st === "stack" ? "오가는 케이크 층이 아래층 위에 올 때 톡 (" + L.length + " / 4)" : amtHint(X, "qhoney", "누르고 있다가 꿀 방울이 알맞을 때 떼어 왕관을 달고"); };
    m.under = function (c, t) { c.save(); c.translate(C.x, C.y + 20); DRAW.cake(c, { L: L.concat([0, 0, 0]).slice(0, 4).map(function (v, i) { return i < L.length ? v : 0.001; }), X: XS.concat([0, 0, 0]), crown: drips.length ? drips.length : 0 }); if (st === "stack") U.box(c, cur.x - cur.w * 115, 60 - L.length * 44, cur.w * 230, 46, 14, L.length % 2 ? "#ffe08a" : "#f6c45a", lw(1.1), INK); c.restore();
      if (st === "crown") { var px = C.x, py = C.y - 260; U.box(c, px - 40, py - 80, 80, 90, 24, "#fff2c8", lw(1.2), INK); if (m.hold) U.ell(c, px, py + 30 + drip * 20, 10 + drip * 14, 12 + drip * 18, "#ffb52e", lw(0.8), INK); drawAmt(c, m, X, "qhoney", T.fit("qhoney", m.u, want(X, "qhoney")) === 1); } };
  };
  return { DRAW: DRAW, draw: drawDone };
})();
