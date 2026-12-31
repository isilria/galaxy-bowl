/* 0.9.4 새 요리 열 가지의 손동작 (사용자 12-31 시안 "오 다 좋아"). 1장(steps.js)·2장(steps2.js) 동작과 겹치지 않게 새로 만들었어요
   1장: 문어 꿈틀 썰기+불 쇼 · 메추리알 꼬치 꿰기+빵가루 · 칼국수 밀대+고른 썰기 · 군고구마 숯불 굴리기 · 맛탕 시럽 젓기+꿀 실 뽑기 · 산양유 롤 아이스크림
   2장: 성게 가시 피해 알 꺼내기+꽃 모양 얹기 · 리조또 우유 붓고 젓기 · 꿀방울 받기+젤리 붓기 · 강정 떠오른 고기 건지기+흔들어 버무리기
   틀은 steps2.js 와 같아요: 동작 하나 = S.이름(m, o, X), 끝나면 도마에 { k: "c2", d } 완성품 → dish·serve. 완성품 그림은 GB.cookSteps2.DRAW 에 더해요
   판정 숫자(빠르기, 칸, 시간)는 모두 우리가 정한 것이라 바꿔도 돼요 */
(function () {
  var K = GB.cookKit, A = GB.cookArt, U = GB.sart, G = GB.cookGrade, T = GB.cookAmt, S = GB.cookSteps.kinds, S2 = GB.cookSteps2, DRAW = S2.DRAW, lw = K.lw, clamp = K.clamp, lerp = K.lerp, hyp = K.hyp, rnd = K.rnd, TAU = Math.PI * 2, INK = K.INK || "#43281a";
  function sfx(n, v) { GB.sfx.play(n, v); }
  function good(x, y, t, big) { K.hit(big ? 0.55 : 0.35, big ? 0.06 : 0.03); sfx(big ? "perfect" : "good"); K.word(t, x, y, "#ffd95a", big ? 1.1 : 0.9); K.burst(x, y + 40, big ? 14 : 8, ["#fff6da", "#ffe08a"], 0.8, { star: true }); }
  function meh(x, y, t) { sfx("miss"); K.word(t, x, y, "#ffd0c8", 0.75); K.buzz(16); }
  function avg(a) { return a.length ? a.reduce(function (s, v) { return s + v; }, 0) / a.length : 0.6; }
  function begin(m, X) { var b = X.b; b.onBoard = null; b.stock = []; b.obj = null; b.vessel = null; m.zone = "board"; m.qs = []; m.u = 0; }
  function end(m, X, d, why) { if (m.done) return; var q = avg(m.qs); X.b.obj = { k: "c2", d: d, z: 1 }; good(K.B.x, K.B.y - 200, q > 0.85 ? "완성!" : "됐어요!", q > 0.85); m.finish(clamp(q, 0.2, 1), q < 0.7 ? why : ""); }
  function bar(c, x, y, w, v, lo, hi, col) { U.box(c, x - w / 2, y - 16, w, 32, 14, "rgba(255,255,255,.22)", lw(0.9), INK); U.box(c, x - w / 2 + w * lo, y - 16, w * (hi - lo), 32, 10, "rgba(155,224,168,.75)"); U.box(c, x - w / 2 + w * clamp(v, 0, 1) - 6, y - 26, 12, 52, 6, col || "#ffd95a", lw(0.8), INK); }
  function tap3(c, x, y) { U.ell(c, x, y, 18, 18, "rgba(255,255,255,.5)"); }

  // ── 완성품 그림 ──
  function tent(c, x, y, r, a) { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); for (var t = 0; t <= 1.001; t += 0.1) { var q = r * (1 - t * 0.55); c.lineTo(Math.cos(t * 4.4) * q, Math.sin(t * 4.4) * q); } c.lineWidth = 26; c.lineCap = "round"; c.strokeStyle = INK; c.stroke(); c.lineWidth = 18; c.strokeStyle = "#f2876a"; c.stroke(); for (var k = 0; k < 3; k++) U.ell(c, Math.cos(k * 1.3 + 0.4) * r * 0.85, Math.sin(k * 1.3 + 0.4) * r * 0.85, 5, 5, "#ffe0cc"); c.restore(); }
  function egg(c, x, y, k) { U.ell(c, x, y, 34, 28, K.mix("#fff6e0", "#f2b84a", k), lw(1), INK); U.ell(c, x - 10, y - 8, 9, 6, "rgba(255,255,255,.6)"); }
  function potato(c, x, y, r, col) { c.save(); c.translate(x, y); c.rotate(r); U.box(c, -80, -34, 160, 68, 34, "#8a3a6e", lw(1.2), INK); U.ell(c, 0, -6, 64, 18, col || "rgba(255,190,70,.0)"); c.restore(); }
  Object.assign(DRAW, {
    octo: function (c) { U.ell(c, 0, 10, 170, 90, "rgba(217,80,42,.75)"); for (var i = 0; i < 7; i++) tent(c, -110 + (i % 4) * 70, -30 + Math.floor(i / 4) * 70, 30, i * 1.7); for (var j = 0; j < 9; j++) U.ell(c, rnd(-120, 120), rnd(-50, 60), 7, 5, "#79c653"); },
    quail: function (c) { for (var i = 0; i < 3; i++) { U.line(c, [[-170, -60 + i * 60], [170, -60 + i * 60]], lw(1.1), "#d8b87a"); for (var k = 0; k < 3; k++) egg(c, -90 + k * 90, -60 + i * 60, 0.95); } },
    noodle: function (c) { U.ell(c, 0, 0, 170, 120, "#3f5f9c", lw(1.4), INK); U.ell(c, 0, -4, 148, 100, "#f4e6c4"); for (var i = 0; i < 9; i++) U.line(c, [[-120, -60 + i * 15], [120, -56 + i * 15 + Math.sin(i) * 6]], lw(0.8), "#fff6dc"); for (var j = 0; j < 4; j++) { var a = j * 1.57 + 0.4; U.ell(c, Math.cos(a) * 80, Math.sin(a) * 55, 26, 18, "#b98a5e", lw(0.9), INK); U.ell(c, Math.cos(a) * 80, Math.sin(a) * 55 - 3, 14, 9, "#f6c4b4"); } },
    ember: function (c) { potato(c, -10, -40, 0.1); potato(c, 10, 40, -0.1, "rgba(255,190,70,.95)"); for (var i = 0; i < 6; i++) U.ell(c, -150 + i * 60, 100, 9, 6, "#ff8a2a"); },
    candy: function (c) { for (var i = 0; i < 8; i++) { c.save(); c.translate(-110 + (i % 4) * 72, -30 + Math.floor(i / 4) * 64); c.rotate(i * 0.7); U.box(c, -30, -24, 60, 48, 12, "#f0a03a", lw(1), INK); U.box(c, 18, -24, 12, 48, 5, "#8a3a6e"); c.restore(); } U.line(c, [[-100, -60], [0, -110], [100, -50]], lw(0.6), "#ffcc4a"); for (var j = 0; j < 14; j++) U.ell(c, rnd(-130, 130), rnd(-60, 70), 3, 2, "#2a2228"); },
    cream: function (c) { for (var i = 0; i < 4; i++) { var x = -105 + i * 70; U.box(c, x - 28, -60, 56, 120, 28, "#fbfaff", lw(1.1), INK); for (var k = 0; k < 4; k++) U.line(c, [[x - 20, -40 + k * 26], [x + 20, -34 + k * 26]], lw(0.5), "#d8d4ea"); } for (var j = 0; j < 4; j++) { c.save(); c.translate(-90 + j * 60, -90); c.rotate(0.3 * j); U.box(c, -8, -20, 16, 40, 4, j % 2 ? "#b8a8ff" : "#a8ecff", lw(0.6), INK); c.restore(); } },
    roebowl: function (c) { U.ell(c, 0, 0, 170, 120, "#2a3a5a", lw(1.4), INK); U.ell(c, 0, -4, 150, 102, "#fffaf0"); for (var i = 0; i < 3; i++) U.box(c, -110 + i * 80, -70, 50, 140, 20, "#2f6a5a", lw(0.8), INK); for (var j = 0; j < 7; j++) { var a = j * TAU / 7; c.save(); c.translate(Math.cos(a) * 46, Math.sin(a) * 34); c.rotate(a); U.box(c, -30, -11, 60, 22, 11, "#ff9a2a", lw(0.8), INK); c.restore(); } },
    risotto: function (c) { U.ell(c, 0, 0, 170, 110, "#fffaf0", lw(1.3), INK); U.ell(c, 0, -4, 130, 84, "#fbe8b8"); for (var i = 0; i < 30; i++) U.ell(c, rnd(-110, 110), rnd(-65, 60), 6, 4, "#fff6dc"); for (var j = 0; j < 5; j++) { var a = j * TAU / 5; c.save(); c.translate(Math.cos(a) * 26, Math.sin(a) * 20); c.rotate(a); U.box(c, -24, -9, 48, 18, 9, "#ff9a2a", lw(0.8), INK); c.restore(); } },
    jelly: function (c) { [-90, 0, 90].forEach(function (x, i) { var y = i === 1 ? 30 : -20; U.box(c, x - 46, y - 50, 92, 100, 40, "rgba(214,240,138,.92)", lw(1.2), INK); for (var k = 0; k < 4; k++) U.ell(c, x - 22 + (k % 2) * 44, y - 20 + Math.floor(k / 2) * 34, 10, 10, "#ffc23a", lw(0.6), INK); }); },
    gang: function (c) { for (var i = 0; i < 9; i++) U.ell(c, -110 + (i % 3) * 110 + rnd(-10, 10), -60 + Math.floor(i / 3) * 60, 42, 34, "#c8742a", lw(1.1), INK); c.globalAlpha = 0.6; U.ell(c, 0, 0, 160, 100, "rgba(255,200,70,.5)"); c.globalAlpha = 1; for (var j = 0; j < 10; j++) U.ell(c, rnd(-130, 130), rnd(-70, 70), 9, 9, "#ffc23a", lw(0.6), INK); },
  });

  // 1. 배관 문어 볶음: 꿈틀대는 다리가 칼 밑을 지나갈 때 톡(빨간 표시가 칼에 맞을 때) 여섯 번 → 웍 불꽃이 가장 클 때 톡 세 번 (불맛)
  S.s3_octo = function (m, o, X) {
    begin(m, X); var C = K.B, st = "cut", n = 0, ph = 0, sp = 1.6, fire = 0, fl = 0, fn = 0, cuts = [];
    m.press = function (p) {
      if (st === "cut") { var off = Math.sin(ph) * 220, d = Math.abs(off); m.qs.push(d < 30 ? 1 : d < 70 ? 0.7 : 0.4); cuts.push(off); n++; sfx("chop"); K.hit(0.25, 0.02); if (d < 30) good(C.x, C.y - 190, "싹둑!"); else meh(C.x, C.y - 190, d < 70 ? "조금 비켜요" : "꿈틀!"); sp += 0.25; if (n >= 6) { st = "fire"; sfx("whoosh"); } return true; }
      var k = fl; m.qs.push(k > 0.85 ? 1 : k > 0.6 ? 0.7 : 0.4); fn++; sfx(k > 0.6 ? "sear" : "tap"); K.burst(C.x, C.y - 60, k > 0.6 ? 18 : 6, ["#ffcf5a", "#ff7a3a"], 0.9, { up: true }); K.word(k > 0.85 ? "화르륵!" : k > 0.6 ? "불맛!" : "약해요", C.x, C.y - 220, k > 0.6 ? "#ffd95a" : "#fff", 0.85); if (fn >= 3) end(m, X, "octo", "칼질과 불맛이 아쉬워요"); return true;
    };
    m.update = function (dt) { if (st === "cut") ph += dt * sp; else { fire += dt * 3.1; fl = Math.pow((Math.sin(fire) + 1) / 2, 2); } };
    m.win = function () { m.qs = [1]; end(m, X, "octo", ""); };
    m.hint = function () { return st === "cut" ? "꿈틀대는 다리의 빨간 표시가 칼 밑에 올 때 톡 (" + n + " / 6)" : "웍 불꽃이 가장 크게 솟을 때 톡 (" + fn + " / 3)"; };
    m.under = function (c, t) {
      if (st === "cut") { var off = Math.sin(ph) * 220; c.save(); c.translate(C.x + off, C.y + 20); c.beginPath(); for (var i = 0; i <= 20; i++) { var x = -230 + i * 23; c.lineTo(x, Math.sin(i * 0.6 + t * 6) * 18); } c.lineWidth = 70; c.lineCap = "round"; c.strokeStyle = INK; c.stroke(); c.lineWidth = 58; c.strokeStyle = "#f2876a"; c.stroke(); for (var k = 0; k < 8; k++) U.ell(c, -200 + k * 55, 18 + Math.sin(k * 0.6 + t * 6) * 18, 9, 7, "#ffe0cc"); U.box(c, -6, -44, 12, 88, 6, "#ff3a3a"); c.restore(); cuts.forEach(function (q, i) { tent(c, C.x - 220 + i * 70, C.y + 160, 26, i); }); }
      else { U.ell(c, C.x, C.y + 40, 240, 150, "#3a3a44", lw(1.4), INK); U.ell(c, C.x, C.y + 30, 200, 120, "#2a2a30"); c.save(); c.translate(C.x, C.y + 20); DRAW.octo(c); c.restore(); var h = 60 + fl * 220; c.save(); c.globalAlpha = 0.8; U.ell(c, C.x, C.y - 40 - h / 2, 70 + fl * 50, h / 2, "rgba(255,140,50,.7)"); U.ell(c, C.x, C.y - 30 - h / 3, 40 + fl * 30, h / 3, "rgba(255,230,120,.8)"); c.restore(); }
    };
    m.over = function (c, t) { if (st === "cut" && !m.done) { U.box(c, C.x - 8, C.y - 210, 16, 150, 6, "#dfe8f5", lw(1), INK); U.box(c, C.x - 18, C.y - 270, 36, 70, 12, "#6a4a3a", lw(1), INK); } };
  };

  // 2. 메추리알 꼬치 튀김: 위아래로 통통 튀는 알 셋이 한 줄에 설 때 꼬치를 옆으로 쓱 → 세 꼬치. 그다음 빵가루를 지그재그로 쓱쓱 (고루 묻히기)
  S.s3_quail = function (m, o, X) {
    begin(m, X); var C = K.B, st = "skewer", sk = 0, ph = [0, 1.7, 3.1], crumbs = [0, 0, 0], lastX = null, turns = 0, dir = 0;
    m.press = function (p) { m.sw = { x: p.x, y: p.y }; lastX = p.x; return true; };
    m.move = function (p) {
      if (st === "crumb" && lastX != null) { var dx = p.x - lastX; if (Math.abs(dx) > 6) { var d = Math.sign(dx); if (d !== dir) { turns++; dir = d; } lastX = p.x; var row = clamp(Math.round((p.y - (C.y - 70)) / 70), 0, 2); crumbs[row] = Math.min(1.3, crumbs[row] + 0.035); if (Math.random() < 0.5) K.burst(p.x, p.y, 2, "#f2d08a", 0.4, { g: 0.5 }); } }
    };
    m.up = function (p) {
      var q = m.sw; m.sw = null; lastX = null; if (!q || m.done) return;
      if (st === "skewer") { if (Math.abs(p.x - q.x) < 260) return; var ys = ph.map(function (v) { return Math.sin(v) * 70; }), spread = Math.max.apply(null, ys) - Math.min.apply(null, ys), s = spread < 30 ? 1 : spread < 70 ? 0.7 : 0.4; m.qs.push(s); sk++; sfx("skewer"); K.hit(0.3, 0.03); if (s === 1) good(C.x, C.y - 200, "한 줄로 쏙!"); else meh(C.x, C.y - 200, spread < 70 ? "조금 삐뚤어요" : "알이 빠졌어요"); ph = [rnd(0, 6), rnd(0, 6), rnd(0, 6)]; if (sk >= 3) { st = "crumb"; sfx("whoosh"); } return; }
      if (crumbs.every(function (v) { return v >= 0.75; })) { var ev = 1 - (Math.max.apply(null, crumbs) - Math.min.apply(null, crumbs)); m.qs.push(clamp(ev + 0.15, 0.4, 1)); if (crumbs.some(function (v) { return v > 1.2; })) m.qs.push(0.6); end(m, X, "quail", "꼬치가 삐뚤거나 빵가루가 고르지 않아요"); }
    };
    m.update = function (dt) { if (st === "skewer") ph = ph.map(function (v, i) { return v + dt * (2.2 + i * 0.35); }); };
    m.win = function () { m.qs = [1]; end(m, X, "quail", ""); };
    m.hint = function () { return st === "skewer" ? "통통 튀는 알 셋이 한 줄에 설 때 꼬치를 옆으로 쓱 (" + sk + " / 3)" : "꼬치 위를 좌우로 쓱쓱 문질러 빵가루를 고루 묻혀요"; };
    m.under = function (c, t) {
      if (st === "skewer") { U.line(c, [[C.x - 280, C.y], [C.x + 280, C.y]], lw(0.5), "rgba(255,255,255,.35)"); ph.forEach(function (v, i) { egg(c, C.x - 130 + i * 130, C.y + Math.sin(v) * 70, 0); }); for (var i = 0; i < sk; i++) { U.line(c, [[C.x - 220, C.y + 140 + i * 40], [C.x + 220, C.y + 140 + i * 40]], lw(0.9), "#d8b87a"); for (var k = 0; k < 3; k++) egg(c, C.x - 120 + k * 120, C.y + 140 + i * 40, 0); } }
      else for (var r = 0; r < 3; r++) { var y = C.y - 70 + r * 70; U.line(c, [[C.x - 230, y], [C.x + 230, y]], lw(1.1), "#d8b87a"); for (var k = 0; k < 3; k++) { egg(c, C.x - 120 + k * 120, y, 0); c.globalAlpha = clamp(crumbs[r], 0, 1); U.ell(c, C.x - 120 + k * 120, y, 36, 30, "#e8c07a", lw(0.6), INK); c.globalAlpha = 1; } bar(c, C.x + 290, y, 70, crumbs[r] / 1.3, 0.58, 0.92); }
    };
    m.over = function (c, t) { if (st === "skewer" && !m.sw && !m.done) K.arrow(c, C.x - 120, C.y - 130, 1, 0, t); };
  };

  // 3. 소금 대합 칼국수: 밀대를 위아래로 밀어 반죽을 얇게(눈금 칸에서 멈추기) → 접은 반죽을 같은 간격으로 톡톡 썰기 여덟 번
  S.s3_noodle = function (m, o, X) {
    begin(m, X); var C = K.B, st = "roll", thin = 0, lastY = null, cuts = [], cx = C.x - 220;
    m.press = function (p) {
      if (st === "roll") { if (thin > 0.05 && Math.abs(p.x - (C.x + 260)) < 90 && Math.abs(p.y - (C.y + 230)) < 60) { var s = thin >= 0.62 && thin <= 0.85 ? 1 : thin >= 0.5 && thin <= 0.95 ? 0.7 : 0.4; m.qs.push(s); if (s === 1) good(C.x, C.y - 200, "얇고 고르게!"); else meh(C.x, C.y - 200, thin < 0.62 ? "조금 두꺼워요" : "너무 얇아 찢어져요"); st = "cut"; return true; } lastY = p.y; return true; }
      if (st === "cut") { cuts.push(p.x); sfx("chop"); K.buzz(6); if (cuts.length >= 8) { var g = []; for (var i = 1; i < cuts.length; i++) g.push(cuts[i] - cuts[i - 1]); var mu = avg(g), sd = Math.sqrt(avg(g.map(function (v) { return (v - mu) * (v - mu); }))), ok = mu > 20; m.qs.push(ok ? clamp(1 - sd / Math.max(mu, 1) * 1.2, 0.35, 1) : 0.4); end(m, X, "noodle", "면 두께가 고르지 않아요"); } return true; }
    };
    m.move = function (p) { if (st === "roll" && lastY != null) { var d = Math.abs(p.y - lastY); lastY = p.y; thin = Math.min(1.1, thin + d / 5200); if (d > 20) sfx("rub", 0.4); } };
    m.up = function () { lastY = null; };
    m.win = function () { m.qs = [1]; end(m, X, "noodle", ""); };
    m.hint = function () { return st === "roll" ? "밀대를 위아래로 밀어 눈금 초록 칸까지 얇게 펴고 [됐어요]" : "접은 반죽을 왼쪽부터 같은 간격으로 톡톡 썰어요 (" + cuts.length + " / 8)"; };
    m.under = function (c, t) {
      if (st === "roll") { var w = 260 + thin * 150, h = 170 - thin * 40; U.ell(c, C.x, C.y, w, h, K.mix("#fff6dc", "#ffe9b8", thin), lw(1.2), INK); if (thin > 0.95) for (var i = 0; i < 3; i++) U.ell(c, C.x - 120 + i * 120, C.y + Math.sin(i) * 40, 16, 8, "rgba(120,80,40,.5)"); bar(c, C.x + 270, C.y - 230, 220, thin / 1.1, 0.62 / 1.1, 0.85 / 1.1); U.box(c, C.x + 175, C.y + 190, 170, 80, 30, thin >= 0.62 && thin <= 0.85 ? "#ffd95a" : "#fff6e2", lw(1.2), INK); K.text(c, "됐어요", C.x + 260, C.y + 230, 32, "#fff"); }
      else { U.box(c, C.x - 240, C.y - 80, 480, 160, 30, "#fff6dc", lw(1.2), INK); for (var j = 0; j < 4; j++) U.line(c, [[C.x - 230, C.y - 60 + j * 40], [C.x + 230, C.y - 60 + j * 40]], lw(0.4), "rgba(200,170,120,.6)"); cuts.forEach(function (x) { U.line(c, [[x, C.y - 90], [x, C.y + 90]], lw(0.9), INK); }); }
    };
    m.over = function (c, t) { if (st === "roll" && lastY != null) U.box(c, C.x - 300, lastY - 22, 600, 44, 22, "#c98b52", lw(1.2), INK); else if (st === "roll" && !m.done) K.arrow(c, C.x - 280, C.y, 0, -1, t); };
  };

  // 4. 불씨 군고구마: 숯불 위 고구마 셋, 아래쪽이 빨갛게 달아오르면 톡 눌러 굴려요. 셋 다 고루 익으면 끝 (너무 늦으면 까맣게)
  S.s3_ember = function (m, o, X) {
    begin(m, X); var C = K.B, P = [0, 1, 2].map(function (i) { return { x: C.x - 170 + i * 170, side: [0, 0, 0, 0], cur: 0, heat: rnd(0, 0.3), burn: 0, rot: 0 }; });
    m.press = function (p) { var q = P.filter(function (z) { return Math.abs(p.x - z.x) < 85 && Math.abs(p.y - C.y) < 120; })[0]; if (!q) return true; var h = q.heat; m.qs.push(h > 0.75 && h < 1.05 ? 1 : h > 0.5 ? 0.7 : 0.45); q.side[q.cur] = Math.min(1.2, q.side[q.cur] + h * 0.55); q.cur = (q.cur + 1) % 4; q.heat = 0; q.rot += Math.PI / 2; sfx("rub"); K.burst(q.x, C.y + 60, 6, ["#ff8a2a", "#ffd06a"], 0.6, { up: true }); if (P.every(function (z) { return z.side.every(function (v) { return v >= 0.45; }); })) fin(); return true; };
    function fin() { var all = []; P.forEach(function (z) { all = all.concat(z.side); }); var sd = Math.sqrt(avg(all.map(function (v) { var mu = avg(all); return (v - mu) * (v - mu); }))); m.qs.push(clamp(1 - sd * 1.6, 0.35, 1)); P.forEach(function (z) { if (z.burn > 0) m.qs.push(0.4); }); end(m, X, "ember", "한쪽만 너무 익었어요"); }
    m.update = function (dt) { P.forEach(function (q, i) { q.heat += dt * (0.32 + i * 0.05); if (q.heat > 1.3) { q.burn++; q.heat = 0.6; q.side[q.cur] = 1.2; meh(q.x, C.y - 150, "탔어요!"); } }); };
    m.win = function () { m.qs = [1]; end(m, X, "ember", ""); };
    m.hint = function () { return "숯에 닿은 쪽이 빨갛게 달아오르면 그 고구마를 톡 눌러 굴려요. 네 면을 고루"; };
    m.under = function (c, t) { U.box(c, C.x - 280, C.y + 60, 560, 110, 30, "#3a2a2a", lw(1.2), INK); for (var i = 0; i < 14; i++) U.ell(c, C.x - 250 + i * 38, C.y + 110 + Math.sin(i * 2) * 20, 18, 12, K.mix("#5a2a1a", "#ff7a2a", 0.4 + 0.4 * Math.sin(t * 3 + i))); P.forEach(function (q) { c.save(); c.translate(q.x, C.y); c.rotate(q.rot * 0.15); U.box(c, -75, -45, 150, 90, 45, "#8a3a6e", lw(1.3), INK); U.box(c, -60, 20, 120, 22, 11, K.mix("#8a3a6e", "#ff4a2a", clamp(q.heat, 0, 1))); c.restore(); for (var k = 0; k < 4; k++) U.box(c, q.x - 44 + k * 23, C.y - 85, 18, 14, 5, q.side[k] > 1.05 ? "#3a2020" : K.mix("#8a3a6e", "#ffc23a", clamp(q.side[k] / 0.8, 0, 1)), lw(0.5), INK); }); };
  };

  // 5. 고구마 맛탕: 냄비 시럽을 동그랗게 저어 타지 않게 호박색까지 → 조각을 위로 끌어 올려 꿀 실을 길게, 끊어지기 전에 놓기 세 번
  S.s3_candy = function (m, o, X) {
    begin(m, X); var C = K.B, st = "stir", col = 0, scorch = 0, ang = null, laps = 0, lap = 0, pulls = 0, drag = null;
    m.press = function (p) { if (st === "stir") { ang = Math.atan2(p.y - C.y, p.x - C.x); return true; } drag = { y0: p.y, y: p.y }; return true; };
    m.move = function (p) { if (st === "stir" && ang != null) { var a = Math.atan2(p.y - C.y, p.x - C.x), d = a - ang; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; ang = a; lap += Math.abs(d); scorch = Math.max(0, scorch - Math.abs(d) * 0.12); if (lap > TAU) { lap -= TAU; laps++; sfx("stir", 0.5); } } if (drag) drag.y = p.y; };
    m.up = function () { ang = null; if (st === "pull" && drag) { var L = drag.y0 - drag.y; drag = null; if (L < 60) return; var s = L > 240 && L < 380 ? 1 : L > 160 ? 0.7 : 0.4; if (L >= 380) { s = 0.45; meh(C.x, C.y - 220, "툭 끊겼어요"); } else if (s === 1) good(C.x, C.y - 220, "쭈욱~"); else K.word("짧아요", C.x, C.y - 220, "#fff", 0.75); m.qs.push(s); pulls++; sfx("blup", 0.6); if (pulls >= 3) end(m, X, "candy", "시럽이 탔거나 꿀 실이 짧아요"); } };
    m.update = function (dt) { if (st !== "stir") return; col += dt * 0.11; scorch += dt * (ang == null ? 0.35 : 0.05); if (scorch > 1) { scorch = 0.4; m.qs.push(0.4); meh(C.x, C.y - 220, "눌어붙어요!"); } if (col >= 1) { m.qs.push(laps >= 5 ? 1 : 0.7); st = "pull"; sfx("whoosh"); } };
    m.win = function () { m.qs = [1]; end(m, X, "candy", ""); };
    m.hint = function () { return st === "stir" ? "냄비를 동그랗게 계속 저어 호박색이 될 때까지 (" + Math.round(col * 100) + "%)" : "고구마 조각을 위로 끌어 올려 꿀 실을 길게 뽑고, 끊어지기 전에 손을 떼요 (" + pulls + " / 3)"; };
    m.under = function (c, t) {
      if (st === "stir") { U.ell(c, C.x, C.y + 10, 230, 170, "#8a8f9c", lw(1.4), INK); U.ell(c, C.x, C.y, 200, 145, K.mix("#fff2c0", "#d88a2a", col)); if (scorch > 0.5) U.ell(c, C.x, C.y + 60, 120 * scorch, 30 * scorch, "rgba(60,30,10,.6)"); bar(c, C.x, C.y - 220, 300, scorch, 0, 0.5, "#ff7a5a"); }
      else { c.save(); c.translate(C.x, C.y + 60); DRAW.candy(c); c.restore(); if (drag) { var L = Math.max(0, drag.y0 - drag.y); U.line(c, [[C.x, C.y + 40], [C.x, C.y + 40 - L]], lw(L > 380 ? 0.2 : 0.5), "#ffcc4a"); c.save(); c.translate(C.x, C.y + 40 - L); U.box(c, -30, -24, 60, 48, 12, "#f0a03a", lw(1), INK); c.restore(); U.box(c, C.x + 200, C.y + 40 - 380, 30, 380 - 160, 10, "rgba(255,255,255,.18)", lw(0.6), INK); U.box(c, C.x + 200, C.y + 40 - 380, 30, 140, 10, "rgba(155,224,168,.6)"); } }
    };
    m.over = function (c, t) { if (st === "pull" && !drag && !m.done) K.arrow(c, C.x, C.y - 40, 0, -1, t); };
  };

  // 6. 산양유 아이스크림: 차가운 철판에 산양유를 쓱쓱 펴 바르고(빈 데 없이) → 헤라를 위로 고르게 밀어 돌돌 말기 넷 (너무 빠르면 찢어져요)
  S.s3_cream = function (m, o, X) {
    begin(m, X); var C = K.B, st = "spread", cov = {}, nC = 0, rolls = 0, push = null;
    m.press = function (p) { if (st === "roll") push = { x: p.x, y0: p.y, y: p.y, t: 0, v: [] }; return true; };
    m.move = function (p) {
      if (st === "spread") { var gx = Math.floor((p.x - (C.x - 240)) / 60), gy = Math.floor((p.y - (C.y - 160)) / 64); if (gx >= 0 && gx < 8 && gy >= 0 && gy < 5) { var k = gx + "," + gy; if (!cov[k]) { cov[k] = 1; nC++; if (Math.random() < 0.6) sfx("rub", 0.3); if (nC >= 34) { m.qs.push(nC >= 38 ? 1 : 0.8); st = "roll"; sfx("whoosh"); } } } }
      else if (push) { var dy = push.y - p.y; if (push.t > 0) push.v.push(dy / Math.max(push.t, 0.01)); push.y = p.y; push.t = 0; if (push.y0 - push.y > 280) roll(); }
    };
    function roll() { var q = push; push = null; var v = q.v.slice(1), mu = avg(v), s = mu > 2200 ? 0.45 : mu < 250 ? 0.6 : 1; m.qs.push(s); rolls++; sfx("scrape"); if (s === 1) good(C.x, C.y - 220, "돌돌!"); else meh(C.x, C.y - 220, mu > 2200 ? "찢어졌어요" : "멈칫했어요"); if (rolls >= 4) end(m, X, "cream", "빈 데가 있거나 롤이 찢어졌어요"); }
    m.up = function () { if (push && push.y0 - push.y > 60) meh(C.x, C.y - 220, "끝까지 밀어요"); push = null; };
    m.update = function (dt) { if (push) push.t += dt; };
    m.win = function () { m.qs = [1]; end(m, X, "cream", ""); };
    m.hint = function () { return st === "spread" ? "차가운 철판 위를 문질러 산양유를 빈 데 없이 펴 발라요 (" + Math.round(nC / 40 * 100) + "%)" : "헤라를 아래에서 위로 고른 빠르기로 쭉 밀어 말아요 (" + rolls + " / 4)"; };
    m.under = function (c, t) { U.box(c, C.x - 260, C.y - 180, 520, 360, 30, "#b8d4e8", lw(1.4), INK); for (var gx = 0; gx < 8; gx++) for (var gy = 0; gy < 5; gy++) if (cov[gx + "," + gy] && st === "spread") U.box(c, C.x - 240 + gx * 60, C.y - 160 + gy * 64, 60, 64, 10, "rgba(251,250,255,.95)"); if (st === "roll") { U.box(c, C.x - 240, C.y - 160, 480, 320, 20, "rgba(251,250,255,.95)"); for (var i = 0; i < rolls; i++) U.box(c, C.x - 220 + i * 60, C.y - 150, 50, 110, 25, "#fbfaff", lw(1), INK); } };
    m.over = function (c, t) { if (push) U.box(c, push.x - 120, push.y - 14, 240, 28, 10, "#dfe8f5", lw(1), INK); else if (st === "roll" && !m.done) K.arrow(c, C.x + 120, C.y + 100, 0, -1, t); };
  };

  // 7. 서리 성게알 덮밥: 빙글 도는 성게의 가시 틈이 집게 앞에 올 때 톡 → 알 여섯. 그다음 밥 위 꽃 자리(점선 원)에 하나씩 톡톡 얹기
  S.s3_roebowl = function (m, o, X) {
    begin(m, X); var C = K.B, st = "pick", rot = 0, got = 0, spots = [], placed = [];
    for (var i = 0; i < 6; i++) { var a = i * TAU / 6; spots.push({ x: C.x + Math.cos(a) * 110, y: C.y + Math.sin(a) * 80 }); }
    function gapAt() { var g = ((rot % (TAU / 5)) + TAU / 5) % (TAU / 5); return Math.abs(g - TAU / 10); }      // 0 = 틈 한가운데
    m.press = function (p) {
      if (st === "pick") { var g = gapAt(); if (g < 0.16) { got++; m.qs.push(g < 0.08 ? 1 : 0.8); sfx("pop"); K.word("쏙!", C.x, C.y - 220, "#ffd95a", 0.8); } else { m.qs.push(0.35); meh(C.x, C.y - 220, "따끔!"); } if (got >= 6) { st = "place"; sfx("whoosh"); } return true; }
      var best = null, bd = 1e9; spots.forEach(function (s, i) { if (placed[i]) return; var d = hyp(p.x - s.x, p.y - s.y); if (d < bd) { bd = d; best = i; } }); if (best == null) return true; placed[best] = { x: p.x, y: p.y }; m.qs.push(bd < 25 ? 1 : bd < 55 ? 0.75 : 0.45); sfx("put"); if (placed.filter(Boolean).length >= 6) end(m, X, "roebowl", "가시에 찔렸거나 알이 흐트러졌어요"); return true;
    };
    m.update = function (dt) { rot += dt * (1.2 + got * 0.18); };
    m.win = function () { m.qs = [1]; end(m, X, "roebowl", ""); };
    m.hint = function () { return st === "pick" ? "빙글 도는 성게의 가시 틈이 아래 집게 앞에 올 때 톡 (" + got + " / 6)" : "밥 위 점선 원에 성게알을 하나씩 톡톡 얹어요"; };
    m.under = function (c, t) {
      if (st === "pick") { U.ell(c, C.x, C.y - 20, 120, 120, "#5a4a9a", lw(1.4), INK); U.ell(c, C.x, C.y - 20, 60, 60, "#ffb04a"); for (var k = 0; k < 5; k++) { var a = rot + k * TAU / 5 + Math.PI / 2 - TAU / 10; for (var j = -1; j <= 1; j++) U.line(c, [[C.x + Math.cos(a + j * 0.15) * 110, C.y - 20 + Math.sin(a + j * 0.15) * 110], [C.x + Math.cos(a + j * 0.15) * 200, C.y - 20 + Math.sin(a + j * 0.15) * 200]], lw(1.2), "#cfe8ff"); } U.box(c, C.x - 14, C.y + 170, 28, 90, 8, "#9aa3b5", lw(1), INK); for (var n = 0; n < got; n++) U.box(c, C.x - 250 + n * 50, C.y + 200, 40, 16, 8, "#ff9a2a", lw(0.6), INK); }
      else { U.ell(c, C.x, C.y, 230, 170, "#2a3a5a", lw(1.4), INK); U.ell(c, C.x, C.y - 4, 210, 150, "#fffaf0"); spots.forEach(function (s, i) { if (!placed[i]) { c.setLineDash && c.setLineDash([8, 8]); U.ell(c, s.x, s.y, 30, 16, "rgba(0,0,0,0)", lw(0.6), "#e07a2a"); c.setLineDash && c.setLineDash([]); } }); placed.forEach(function (q) { if (q) U.box(c, q.x - 30, q.y - 11, 60, 22, 11, "#ff9a2a", lw(0.8), INK); }); }
    };
  };

  // 8. 성게알 크림 리조또: 쌀이 우유를 다 먹으면(냄비가 마르면) 우유 병을 톡, 그사이 계속 동그랗게 젓기. 8초 동안 촉촉하게
  S.s3_risotto = function (m, o, X) {
    begin(m, X); var C = K.B, wet = 0.6, all = 0, DUR = 8, inT = 0, ang = null, stir = 0, dry = 0, soup = 0;
    m.press = function (p) { if (Math.abs(p.x - (C.x + 260)) < 80 && Math.abs(p.y - (C.y - 150)) < 90) { wet = Math.min(1.3, wet + 0.32); sfx("pour", 0.6); K.burst(C.x, C.y - 40, 8, "#fffaf0", 0.5); return true; } ang = Math.atan2(p.y - C.y, p.x - C.x); return true; };
    m.move = function (p) { if (ang == null) return; var a = Math.atan2(p.y - C.y, p.x - C.x), d = a - ang; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; ang = a; stir = Math.min(1, stir + Math.abs(d) * 0.25); };
    m.up = function () { ang = null; };
    m.update = function (dt) { if (m.done) return; all += dt; wet -= dt * 0.16; stir = Math.max(0, stir - dt * 0.45); var ok = wet > 0.3 && wet < 0.9 && stir > 0.3; if (ok) inT += dt; if (wet <= 0.15) dry += dt; if (wet >= 1.05) soup += dt; if (all >= DUR) { m.qs.push(clamp(inT / DUR + 0.25, 0.3, 1)); if (dry > 1) m.qs.push(0.5); if (soup > 1) m.qs.push(0.55); end(m, X, "risotto", dry > soup ? "쌀이 눌어붙었어요" : "너무 질어요"); } };
    m.win = function () { m.qs = [1]; end(m, X, "risotto", ""); };
    m.hint = function () { return "냄비를 계속 저으며, 우유가 줄면 오른쪽 우유를 톡 (" + Math.max(0, Math.ceil(DUR - all)) + "초)"; };
    m.under = function (c, t) { U.ell(c, C.x, C.y + 10, 230, 170, "#8a8f9c", lw(1.4), INK); U.ell(c, C.x, C.y, 200, 145, K.mix("#e8d08a", "#fffaf0", clamp(wet, 0, 1))); for (var i = 0; i < 26; i++) U.ell(c, C.x + Math.cos(i * 2.4 + stir * 3) * (40 + (i % 5) * 28), C.y + Math.sin(i * 2.4 + stir * 3) * (30 + (i % 5) * 20), 7, 5, "#fff6dc"); U.box(c, C.x + 220, C.y - 230, 80, 150, 24, "#f6f7ff", lw(1.2), INK); K.text(c, "우유", C.x + 260, C.y - 155, 24, "#fff"); bar(c, C.x - 40, C.y - 230, 300, wet / 1.3, 0.3 / 1.3, 0.9 / 1.3); bar(c, C.x - 40, C.y + 220, 300, stir, 0.3, 1, "#9be0a8"); };
  };

  // 9. 꿀방울 톡톡 젤리: 위에서 떨어지는 꿀방울을 틀을 좌우로 끌어 받아요(초록 방울만, 시큼 열매는 피하기) 여섯 → 젤리 물을 눈금까지 누르고 있다 떼기
  S.s3_jelly = function (m, o, X) {
    begin(m, X); var C = K.B, st = "catch", mx = C.x, D = [], got = 0, bad = 0, clock = 0, lvl = 0, pour = 0;
    m.press = function (p) { if (st === "pour") { pour = 1; return true; } m.drag = 1; mx = clamp(p.x, C.x - 260, C.x + 260); return true; };
    m.move = function (p) { if (st === "catch" && m.drag) mx = clamp(p.x, C.x - 260, C.x + 260); };
    m.up = function () { m.drag = 0; if (st === "pour" && pour) { pour = 0; if (lvl > 0.05) { m.qs.push(lvl > 0.68 && lvl < 0.86 ? 1 : lvl > 0.55 && lvl < 0.95 ? 0.7 : 0.4); end(m, X, "jelly", "꿀방울을 놓쳤거나 젤리 물이 안 맞아요"); } } };
    m.update = function (dt) {
      if (st === "catch") { clock -= dt; if (clock <= 0) { clock = rnd(0.45, 0.8); D.push({ x: C.x + rnd(-240, 240), y: C.y - 300, sour: Math.random() < 0.25 }); }
        D.forEach(function (d) { if (d.gone) return; d.y += dt * (380 + got * 25); if (d.y > C.y + 120 && Math.abs(d.x - mx) < 90) { d.gone = 1; if (d.sour) { bad++; m.qs.push(0.45); meh(mx, C.y - 60, "시큼!"); } else { got++; m.qs.push(1); sfx("blup", 0.6); K.word("톡!", mx, C.y - 60, "#ffd95a", 0.7); } } else if (d.y > C.y + 220) d.gone = 1; });
        if (got >= 6) { st = "pour"; sfx("whoosh"); } }
      else if (pour) { lvl = Math.min(1.1, lvl + dt * 0.34); if (Math.random() < dt * 8) sfx("pour", 0.25); if (lvl >= 1.1) { pour = 0; m.qs.push(0.35); end(m, X, "jelly", "젤리 물이 넘쳤어요"); } }
    };
    m.win = function () { m.qs = [1]; end(m, X, "jelly", ""); };
    m.hint = function () { return st === "catch" ? "틀을 좌우로 끌어 금빛 꿀방울을 받아요. 초록 시큼 열매는 피하기 (" + got + " / 6)" : "누르고 있으면 젤리 물이 부어져요. 눈금 초록 칸에서 손을 떼요"; };
    m.under = function (c, t) {
      D.forEach(function (d) { if (!d.gone) U.ell(c, d.x, d.y, 18, 22, d.sour ? "#a8e05a" : "#ffc23a", lw(0.8), INK); });
      var x = st === "catch" ? mx : C.x; U.box(c, x - 100, C.y + 100, 200, 110, 30, "rgba(214,240,138,.35)", lw(1.3), INK); c.save(); c.beginPath(); c.rect(x - 98, C.y + 210 - 108 * clamp(lvl, 0, 1), 196, 108 * clamp(lvl, 0, 1)); c.clip(); U.box(c, x - 98, C.y + 102, 196, 106, 28, "rgba(214,240,138,.9)"); c.restore(); for (var i = 0; i < got; i++) U.ell(c, x - 70 + (i % 3) * 70, C.y + 160 + Math.floor(i / 3) * 30, 12, 12, "#ffc23a", lw(0.6), INK);
      if (st === "pour") { U.box(c, C.x + 150, C.y - 40, 26, 250, 12, "rgba(255,255,255,.2)", lw(0.8), INK); U.box(c, C.x + 150, C.y + 210 - 250 * (0.86 / 1.1), 26, 250 * (0.18 / 1.1), 8, "rgba(155,224,168,.7)"); U.box(c, C.x + 150, C.y + 210 - 250 * (lvl / 1.1), 26, 6, 3, "#ffd95a"); if (pour) U.line(c, [[C.x - 40, C.y - 200], [C.x, C.y + 110]], lw(2), "rgba(214,240,138,.9)"); U.box(c, C.x - 110, C.y - 270, 120, 90, 24, "#f6f7ff", lw(1.2), INK); }
    };
  };

  // 10. 꿀방울 강정: 기름 속 고기가 노릇하게 떠오르면 톡 눌러 건지기 여섯 (가라앉아 있을 땐 덜 익음) → 그릇을 좌우로 빠르게 흔들어 꿀 버무리기
  S.s3_gang = function (m, o, X) {
    begin(m, X); var C = K.B, st = "fry", P = [], got = 0, coat = 0, lastX = null, dir = 0, shake = 0;
    for (var i = 0; i < 6; i++) P.push({ x: C.x - 180 + (i % 3) * 180, y: C.y - 40 + Math.floor(i / 3) * 110, k: rnd(-0.2, 0.1), sp: rnd(0.12, 0.2), out: 0 });
    m.press = function (p) {
      if (st === "shake") { lastX = p.x; return true; }
      var q = P.filter(function (z) { return !z.out && hyp(p.x - z.x, p.y - z.y) < K.near(80); })[0]; if (!q) return true; var k = q.k; q.out = 1; got++; m.qs.push(k > 0.78 && k < 1.02 ? 1 : k > 0.6 && k < 1.12 ? 0.7 : 0.4); sfx("basket"); K.word(k > 0.78 && k < 1.02 ? "바삭!" : k < 0.6 ? "덜 익었어요" : k > 1.12 ? "탔어요" : "좋아요", q.x, q.y - 80, k > 0.78 && k < 1.02 ? "#ffd95a" : "#fff", 0.75); if (got >= 6) { st = "shake"; sfx("whoosh"); } return true;
    };
    m.move = function (p) { if (st !== "shake" || lastX == null) return; var dx = p.x - lastX; if (Math.abs(dx) > 30) { var d = Math.sign(dx); coat = Math.min(1, coat + (d !== dir ? 0.06 : 0.025)); if (d !== dir) { dir = d; sfx("rub", 0.4); K.buzz(5); } shake = 1; lastX = p.x; if (coat >= 1) { m.qs.push(1); end(m, X, "gang", "고기가 덜 익거나 탔어요"); } } };
    m.up = function () { lastX = null; };
    m.update = function (dt) { shake = Math.max(0, shake - dt * 4); if (st === "fry") P.forEach(function (q) { if (!q.out) { q.k += dt * q.sp; if (q.k > 1.3) { q.out = 1; got++; m.qs.push(0.35); meh(q.x, q.y - 80, "까맣게!"); if (got >= 6) st = "shake"; } } }); };
    m.win = function () { m.qs = [1]; end(m, X, "gang", ""); };
    m.hint = function () { return st === "fry" ? "고기가 노릇하게 떠오르면 톡 눌러 건져요 (" + got + " / 6)" : "그릇을 좌우로 빠르게 쓱쓱 흔들어 꿀방울 소스를 버무려요 (" + Math.round(coat * 100) + "%)"; };
    m.under = function (c, t) {
      if (st === "fry") { U.ell(c, C.x, C.y + 20, 300, 190, "#5a5f6e", lw(1.4), INK); U.ell(c, C.x, C.y + 10, 270, 165, "#f0b84a"); P.forEach(function (q) { if (q.out) return; var up = clamp(q.k, 0, 1), y = q.y + (1 - up) * 26; U.ell(c, q.x, y, 50, 40, K.mix("#f2c8a0", "#c8742a", clamp(q.k, 0, 1)), lw(1), INK); if (q.k > 1.05) U.ell(c, q.x, y, 50, 40, "rgba(40,20,10," + clamp((q.k - 1.05) * 2, 0, 0.7) + ")"); if (Math.random() < 0.3) K.burst(q.x + rnd(-40, 40), y - 20, 1, "#fff6c8", 0.3, { g: -0.2 }); }); }
      else { var sx = Math.sin(t * 40) * 14 * shake; c.save(); c.translate(C.x + sx, C.y + 20); U.ell(c, 0, 30, 220, 140, "#e8e2d8", lw(1.4), INK); U.ell(c, 0, 10, 190, 110, "#c8742a"); c.globalAlpha = coat; DRAW.gang(c); c.globalAlpha = 1; c.restore(); bar(c, C.x, C.y - 230, 300, coat, 0.95, 1); }
    };
    m.over = function (c, t) { if (st === "shake" && lastX == null && !m.done) { K.arrow(c, C.x - 150, C.y + 210, -1, 0, t); K.arrow(c, C.x + 150, C.y + 210, 1, 0, t); } };
  };

  // ── 조리 차례 (js/cook/recipes.js 의 2장 요리처럼: 손동작 → 접시 → 서빙) ──
  var R = GB.cookRecipes && GB.cookRecipes.dishes, SERVE = ["serve", "서빙", {}];
  function three(kind, name, say) { return [[kind, name, {}], ["dish", "접시에 담기", { say: say }], SERVE]; }
  if (R) Object.assign(R, {
    dish_octo_stirfry: three("s3_octo", "꿈틀 썰고 불맛 내기", "볶음을 접시로 옮겨요"),
    dish_quail_skewer: three("s3_quail", "알 꼬치 꿰고 빵가루", "꼬치를 접시로 옮겨요"),
    dish_clam_noodle: three("s3_noodle", "밀대로 펴고 고르게 썰기", "칼국수를 그릇으로 옮겨요"),
    dish_ember_potato: three("s3_ember", "숯불에 굴려 굽기", "군고구마를 접시로 옮겨요"),
    dish_potato_candy: three("s3_candy", "시럽 젓고 꿀 실 뽑기", "맛탕을 접시로 옮겨요"),
    dish_goat_icecream: three("s3_cream", "철판에 펴고 돌돌 말기", "아이스크림을 접시로 옮겨요"),
    dish_roe_bowl: three("s3_roebowl", "가시 피해 알 꺼내 얹기", "덮밥을 접시로 옮겨요"),
    dish_roe_risotto: three("s3_risotto", "우유 붓고 저어 익히기", "리조또를 접시로 옮겨요"),
    dish_drop_jelly: three("s3_jelly", "꿀방울 받고 젤리 물 붓기", "젤리를 접시로 옮겨요"),
    dish_drop_gangjeong: three("s3_gang", "건지고 흔들어 버무리기", "강정을 접시로 옮겨요"),
  });
})();
