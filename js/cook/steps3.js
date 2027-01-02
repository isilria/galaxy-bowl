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

  /* 0.9.7 (사용자 01-02 "새로 들어온 요리들 … 조리법이 좀 넘 간단한 게 많은 거 같아 뮤지나랑 같이 이야기해서 좀 더 조작 재밌고 색다르게 해줘")
     에이전트 허브 TASK-0005 뮤지나 안 + 클로드 안을 합친 것 (사용자 01-02 "이대로 만들어"). 요리마다 세 단계, 한 손가락만.
     판정 숫자는 모두 우리가 정한 것 (인계서 0-78). 주소에 ?jump=1 / 2 를 붙이면 둘째·셋째 단계부터 해 볼 수 있어요 (연습판 ?lab=1 과 같이) */
  var JUMP = GB.config && GB.config.cookJump || 0;
  function hex(c, x, y, r, fill, w, ink) { c.beginPath(); for (var i = 0; i < 6; i++) { var a = i * TAU / 6 + Math.PI / 6; c[i ? "lineTo" : "moveTo"](x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (w) { c.lineWidth = w; c.strokeStyle = ink || INK; c.stroke(); } }
  function inPoly(x, y, P) { var inside = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++) { var a = P[i], b = P[j]; if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) inside = !inside; } return inside; }
  function clock(m) { m.clk = (m.clk || 0); return m; }
  function speed(m, p) { var L = m._lp, v = 0; if (L) v = hyp(p.x - L.x, p.y - L.y) / Math.max(m.clk - L.t, 1 / 60); m._lp = { x: p.x, y: p.y, t: m.clk }; return v; }
  function gauge(c, x, y, h, v, lo, hi, col) { U.box(c, x - 14, y - h, 28, h, 12, "rgba(255,255,255,.22)", lw(0.8), INK); U.box(c, x - 14, y - h * hi, 28, h * (hi - lo), 8, "rgba(155,224,168,.75)"); U.box(c, x - 20, y - h * clamp(v, 0, 1) - 4, 40, 8, 4, col || "#ffd95a", lw(0.6), INK); }
  function pick(v, a, b, c2) { return v >= a && v <= b ? 1 : v >= c2[0] && v <= c2[1] ? 0.7 : 0.4; }

  // 1. 배관 문어 볶음: ① 다리를 끓는 물에 끝부터 천천히 끌어 내리기(빠르면 곧게 굳어요) 셋 → ② 꿈틀대는 다리 썰기 다섯 → ③ 웍을 위로 쓱 튕겨 재료가 떠 있는 동안 양념 병 톡, 세 번
  S.s3_octo = function (m, o, X) {
    begin(m, X); clock(m); var C = K.B, ST = ["dip", "cut", "fire"], st = ST[JUMP] || "dip", legs = 0, L = null, curl = [], n = 0, ph = 0, sp = 1.6, cuts = [], air = 0, airT = 0, tos = 0, sauced = false, fl = 0;
    var W = { y: C.y + 30 }, BOT = C.y + 200, BTL = { x: C.x + 270, y: C.y - 150 };
    m.press = function (p) {
      if (st === "dip") { if (Math.abs(p.x - C.x) < 120 && p.y < W.y + 40) { L = { y: Math.max(C.y - 220, p.y), v: [], wet: false }; m._lp = null; } return true; }
      if (st === "cut") { var off = Math.sin(ph) * 220, d = Math.abs(off); m.qs.push(d < 30 ? 1 : d < 70 ? 0.7 : 0.4); cuts.push(off); n++; sfx("chop"); K.hit(0.25, 0.02); if (d < 30) good(C.x, C.y - 190, "싹둑!"); else meh(C.x, C.y - 190, d < 70 ? "조금 비켜요" : "꿈틀!"); sp += 0.3; if (n >= 5) { st = "fire"; sfx("whoosh"); } return true; }
      if (hyp(p.x - BTL.x, p.y - BTL.y) < K.near(90)) { if (sauced) return true; var s = air > 0 ? (Math.abs(airT - 0.45) < 0.2 ? 1 : 0.75) : 0.4; sauced = true; m.qs.push(s); sfx("pour", 0.7); if (s === 1) good(C.x, C.y - 230, "촤악!"); else if (s > 0.5) K.word("양념!", C.x, C.y - 230, "#fff", 0.8); else meh(C.x, C.y - 230, "팬에 눌었어요"); if (air <= 0) next(); return true; }
      m.sw = { x: p.x, y: p.y }; return true;
    };
    function next() { tos++; sauced = false; if (tos >= 3) end(m, X, "octo", "다리가 곧게 굳었거나 양념이 늦었어요"); }
    m.move = function (p) {
      if (st === "dip" && L) { var v = speed(m, p), y = clamp(p.y, C.y - 220, BOT); if (y > L.y) { if (y > W.y) { L.wet = true; if (v > 0) L.v.push(v); if (Math.random() < 0.3) K.burst(C.x + rnd(-40, 40), W.y, 2, "#e8f6ff", 0.4, { up: true }); } L.y = y; } if (L.y >= BOT - 4) drop(); }
    };
    function drop() { var v = avg(L.v), s = L.v.length < 4 ? 0.4 : v < 260 ? 1 : v < 520 ? 0.7 : 0.4; curl.push(s); m.qs.push(s); legs++; sfx("blup", 0.7); if (s === 1) good(C.x, C.y - 230, "돌돌 말렸어요!"); else meh(C.x, C.y - 230, s > 0.5 ? "조금 빨라요" : "곧게 굳었어요"); L = null; if (legs >= 3) { st = "cut"; sfx("whoosh"); } }
    m.up = function (p) {
      if (st === "dip") { if (L && L.wet) meh(C.x, C.y - 230, "끝까지 넣어요"); L = null; return; }
      if (st === "fire" && m.sw) { var dy = m.sw.y - p.y; m.sw = null; if (dy > 120 && air <= 0) { air = 0.9; airT = 0; fl = 1; sfx("whoosh"); sfx("sear"); K.burst(C.x, C.y - 40, 16, ["#ffcf5a", "#ff7a3a"], 1, { up: true }); } }
    };
    m.update = function (dt) { m.clk += dt; if (st === "cut") ph += dt * sp; fl = Math.max(0, fl - dt * 1.2); if (air > 0) { airT += dt; air -= dt; if (air <= 0) { sfx("sear", 0.5); if (!sauced) { m.qs.push(0.4); meh(C.x, C.y - 230, "양념을 못 넣었어요"); } next(); } } };
    m.win = function () { m.qs = [1]; end(m, X, "octo", ""); };
    m.peek = function () { return { st: st, air: air, airT: airT, sauced: sauced, ph: ph, L: L }; };      // 시험용(tests/v097/hands.js)
    m.hint = function () { return st === "dip" ? "다리를 잡고 끓는 물 바닥까지 천천히 끌어 내려요 (" + legs + " / 3)" : st === "cut" ? "꿈틀대는 다리의 빨간 표시가 칼 밑에 오면 톡 (" + n + " / 5)" : air > 0 ? "떠 있을 때 오른쪽 양념 병을 톡!" : "웍을 위로 쓱 튕겨 올려요 (" + tos + " / 3)"; };
    m.under = function (c, t) {
      if (st === "dip") { U.ell(c, C.x, C.y + 130, 230, 120, "#8a8f9c", lw(1.4), INK); U.box(c, C.x - 220, W.y, 440, BOT - W.y + 40, 30, "rgba(160,210,240,.75)", lw(1.2), INK); for (var i = 0; i < 6; i++) U.ell(c, C.x - 170 + i * 68, W.y + 8 + Math.sin(t * 7 + i) * 6, 16, 8, "rgba(255,255,255,.7)");
        var y = L ? L.y : C.y - 220, k = L ? clamp((y - W.y) / (BOT - W.y), 0, 1) : 0, cl = L && L.v.length > 2 ? clamp(1 - avg(L.v) / 520, 0, 1) : 0.6; c.save(); c.translate(C.x, y); c.beginPath(); for (var j = 0; j <= 16; j++) { var q = j / 16, yy = -260 + q * 260, cx = Math.sin(q * 3 + t * 5) * 14 + (q > 1 - k ? Math.sin((q - 1 + k) * 14) * 50 * cl * (q - 1 + k) / Math.max(k, 0.01) : 0); c.lineTo(cx, yy); } c.lineWidth = 46; c.lineCap = "round"; c.strokeStyle = INK; c.stroke(); c.lineWidth = 36; c.strokeStyle = "#f2876a"; c.stroke(); c.restore();
        curl.forEach(function (s, i) { tent(c, C.x - 250 + i * 70, C.y - 190, 24, i); }); gauge(c, C.x + 290, C.y + 180, 300, L && L.v.length ? clamp(avg(L.v) / 700, 0, 1) : 0, 0, 0.37); K.text(c, "빠르기", C.x + 290, C.y + 210, 20, "#fff"); }
      else if (st === "cut") { var off = Math.sin(ph) * 220; c.save(); c.translate(C.x + off, C.y + 20); c.beginPath(); for (var i2 = 0; i2 <= 20; i2++) { var x = -230 + i2 * 23; c.lineTo(x, Math.sin(i2 * 0.6 + t * 6) * 18); } c.lineWidth = 70; c.lineCap = "round"; c.strokeStyle = INK; c.stroke(); c.lineWidth = 58; c.strokeStyle = "#f2876a"; c.stroke(); for (var k2 = 0; k2 < 8; k2++) U.ell(c, -200 + k2 * 55, 18 + Math.sin(k2 * 0.6 + t * 6) * 18, 9, 7, "#ffe0cc"); U.box(c, -6, -44, 12, 88, 6, "#ff3a3a"); c.restore(); cuts.forEach(function (q, i) { tent(c, C.x - 220 + i * 70, C.y + 160, 26, i); }); }
      else { U.ell(c, C.x, C.y + 60, 240, 150, "#3a3a44", lw(1.4), INK); U.ell(c, C.x, C.y + 50, 200, 120, "#2a2a30"); var up = air > 0 ? Math.sin(clamp(airT / 0.9, 0, 1) * Math.PI) * 230 : 0; c.save(); c.translate(C.x, C.y + 40 - up); c.scale(0.8, 0.8); DRAW.octo(c); c.restore();
        if (fl > 0) { c.save(); c.globalAlpha = fl; U.ell(c, C.x, C.y - 40, 120, 160 * fl, "rgba(255,140,50,.7)"); U.ell(c, C.x, C.y - 20, 60, 100 * fl, "rgba(255,230,120,.8)"); c.restore(); }
        U.box(c, BTL.x - 34, BTL.y - 70, 68, 130, 22, sauced ? "#9a4a2a" : "#c8502a", lw(1.2), INK); U.box(c, BTL.x - 14, BTL.y - 100, 28, 34, 8, "#f4e6c4", lw(0.9), INK); if (air > 0 && !sauced) tap3(c, BTL.x, BTL.y); }
    };
    m.over = function (c, t) { if (st === "cut" && !m.done) { U.box(c, C.x - 8, C.y - 210, 16, 150, 6, "#dfe8f5", lw(1), INK); U.box(c, C.x - 18, C.y - 270, 36, 70, 12, "#6a4a3a", lw(1), INK); } else if (st === "fire" && air <= 0 && !m.done) K.arrow(c, C.x - 150, C.y + 60, 0, -1, t); else if (st === "dip" && !L && !m.done) K.arrow(c, C.x + 130, C.y - 150, 0, 1, t); };
  };

  // 2. 메추리알 꼬치 튀김: ① 알을 빙글 굴려 둘레에 고루 금 → 위에서 아래로 길게 끌어 껍질 벗기기, 알 둘 → ② 튀는 알 셋이 한 줄일 때 꼬치 쓱, 셋 → ③ 기름 속 꼬치를 좌우로 끌어 돌리며 네 면을 고루 금빛으로
  S.s3_quail = function (m, o, X) {
    begin(m, X); clock(m); var C = K.B, ST = ["peel", "skewer", "fry"], st = ST[JUMP] || "peel", egg0 = 0, sec = [], laps = 0, ang = null, acc = 0, phase = "crack", peel = 0, strokes = 0, pd = null, broke = 0;
    var sk = 0, ph = [0, 1.7, 3.1], face = [0, 0, 0, 0], rot = 0, lastX = null, burnt = 0;
    function resetEgg() { sec = [0, 0, 0, 0, 0, 0, 0, 0]; laps = 0; acc = 0; phase = "crack"; peel = 0; strokes = 0; broke = 0; }
    resetEgg();
    m.press = function (p) {
      if (st === "peel") { if (phase === "crack") ang = Math.atan2(p.y - C.y, p.x - C.x); else if (Math.abs(p.x - C.x) < 110) { pd = { x0: p.x, y: p.y, len: 0 }; strokes++; } return true; }
      m.sw = { x: p.x, y: p.y }; lastX = p.x; return true;
    };
    m.move = function (p) {
      if (st === "peel") {
        if (phase === "crack" && ang != null) { var d0 = hyp(p.x - C.x, p.y - C.y), a = Math.atan2(p.y - C.y, p.x - C.x), d = a - ang; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; ang = a; if (d0 > 70 && d0 < 240) { acc += Math.abs(d); var k = Math.floor(((a + TAU) % TAU) / (TAU / 8)); if (!sec[k]) { sec[k] = 1; sfx("tap", 0.4); K.burst(C.x + Math.cos(a) * 80, C.y + Math.sin(a) * 60, 3, "#fff6e0", 0.4); } if (sec.every(Boolean)) { laps = acc / TAU; m.qs.push(laps < 1.6 ? 1 : laps < 3 ? 0.75 : 0.5); if (laps < 1.6) good(C.x, C.y - 220, "자글자글 금!"); else K.word("금이 갔어요", C.x, C.y - 220, "#fff", 0.8); phase = "peel"; ang = null; } } }
        else if (phase === "peel" && pd) { if (Math.abs(p.x - pd.x0) > 60) { broke++; pd = null; meh(C.x, C.y - 220, "툭 끊겼어요"); return; } if (p.y > pd.y) { peel = Math.min(1, peel + (p.y - pd.y) / 330); pd.len += p.y - pd.y; if (Math.random() < 0.4) sfx("rub", 0.3); } pd.y = p.y; if (peel >= 1) { m.qs.push(strokes <= 1 && !broke ? 1 : strokes <= 2 ? 0.75 : 0.5); if (strokes <= 1 && !broke) good(C.x, C.y - 220, "한 번에 쏙!"); else K.word("벗겼어요", C.x, C.y - 220, "#fff", 0.8); pd = null; egg0++; if (egg0 >= 2) { st = "skewer"; sfx("whoosh"); } else resetEgg(); } }
        return;
      }
      if (st === "fry" && lastX != null) { var dx = p.x - lastX; lastX = p.x; rot = (rot + dx / 160 + 400) % 4; if (Math.abs(dx) > 8 && Math.random() < 0.3) sfx("rub", 0.3); }
    };
    m.up = function (p) {
      if (st === "peel") { ang = null; if (pd && peel < 1 && pd.len > 40) K.word("마저 벗겨요", C.x, C.y - 220, "#fff", 0.7); pd = null; return; }
      var q = m.sw; m.sw = null; lastX = null; if (!q || m.done || st !== "skewer") return;
      if (Math.abs(p.x - q.x) < 260) return; var ys = ph.map(function (v) { return Math.sin(v) * 70; }), spread = Math.max.apply(null, ys) - Math.min.apply(null, ys), s = spread < 30 ? 1 : spread < 70 ? 0.7 : 0.4; m.qs.push(s); sk++; sfx("skewer"); K.hit(0.3, 0.03); if (s === 1) good(C.x, C.y - 200, "한 줄로 쏙!"); else meh(C.x, C.y - 200, spread < 70 ? "조금 삐뚤어요" : "알이 빠졌어요"); ph = [rnd(0, 6), rnd(0, 6), rnd(0, 6)]; if (sk >= 3) { st = "fry"; sfx("whoosh"); }
    };
    m.update = function (dt) {
      m.clk += dt; if (st === "skewer") ph = ph.map(function (v, i) { return v + dt * (2.2 + i * 0.35); });
      if (st === "fry") { var b = Math.round(rot) % 4; face[b] += dt * 0.34; if (face[b] > 1.3) { face[b] = 1.0; burnt++; meh(C.x, C.y - 220, "한쪽이 탔어요!"); }
        if (face.every(function (v) { return v >= 0.8; })) { var sd = Math.max.apply(null, face) - Math.min.apply(null, face); m.qs.push(clamp(1.1 - sd, 0.4, 1)); for (var i = 0; i < burnt; i++) m.qs.push(0.45); end(m, X, "quail", "껍질이 찢어졌거나 한쪽만 튀겨졌어요"); } }
    };
    m.win = function () { m.qs = [1]; end(m, X, "quail", ""); };
    m.peek = function () { return { st: st, phase: phase, ph: ph, face: face, rot: rot }; };      // 시험용(tests/v097/hands.js)
    m.hint = function () { return st === "peel" ? (phase === "crack" ? "알 둘레를 빙글 문질러 껍질에 고루 금을 내요 (" + sec.filter(Boolean).length + " / 8)" : "껍질을 위에서 아래로 한 번에 길게 끌어 벗겨요 (" + Math.round(peel * 100) + "%)") + " · 알 " + (egg0 + 1) + " / 2" : st === "skewer" ? "통통 튀는 알 셋이 한 줄에 설 때 꼬치를 옆으로 쓱 (" + sk + " / 3)" : "좌우로 끌어 꼬치를 돌려요. 네 면을 고루 금빛으로"; };
    m.under = function (c, t) {
      if (st === "peel") { U.ell(c, C.x, C.y + 20, 150, 180, K.mix("#f6ecd8", "#fff8ea", peel), lw(1.4), INK); if (phase === "peel") { c.save(); c.beginPath(); c.rect(C.x - 160, C.y - 160 + 360 * peel, 320, 400); c.clip(); U.ell(c, C.x, C.y + 20, 150, 180, "#c9b48a", lw(1.4), INK); for (var s2 = 0; s2 < 14; s2++) U.ell(c, C.x + rnd(-100, 100), C.y + rnd(-130, 160), 9, 6, "#8a6a4a"); c.restore(); } else { U.ell(c, C.x, C.y + 20, 150, 180, "#c9b48a", lw(1.4), INK); for (var s3 = 0; s3 < 14; s3++) U.ell(c, C.x - 100 + (s3 * 53) % 200, C.y - 120 + (s3 * 37) % 270, 9, 6, "#8a6a4a"); for (var k = 0; k < 8; k++) if (sec[k]) { var a = (k + 0.5) * TAU / 8; U.line(c, [[C.x + Math.cos(a) * 60, C.y + 20 + Math.sin(a) * 70], [C.x + Math.cos(a + 0.2) * 130, C.y + 20 + Math.sin(a + 0.2) * 150], [C.x + Math.cos(a - 0.1) * 145, C.y + 20 + Math.sin(a - 0.1) * 170]], lw(0.6), INK); } }
        for (var e = 0; e < egg0; e++) egg(c, C.x - 260 + e * 80, C.y - 210, 0); }
      else if (st === "skewer") { U.line(c, [[C.x - 280, C.y], [C.x + 280, C.y]], lw(0.5), "rgba(255,255,255,.35)"); ph.forEach(function (v, i) { egg(c, C.x - 130 + i * 130, C.y + Math.sin(v) * 70, 0); }); for (var i = 0; i < sk; i++) { U.line(c, [[C.x - 220, C.y + 140 + i * 40], [C.x + 220, C.y + 140 + i * 40]], lw(0.9), "#d8b87a"); for (var k2 = 0; k2 < 3; k2++) egg(c, C.x - 120 + k2 * 120, C.y + 140 + i * 40, 0); } }
      else { U.ell(c, C.x, C.y + 20, 290, 170, "#5a5f6e", lw(1.4), INK); U.ell(c, C.x, C.y + 10, 260, 145, "#f0b84a"); var b = Math.round(rot) % 4; U.line(c, [[C.x - 250, C.y], [C.x + 250, C.y]], lw(1.1), "#d8b87a"); for (var k3 = 0; k3 < 3; k3++) { var x = C.x - 120 + k3 * 120; U.ell(c, x, C.y, 40, 34 - Math.abs(Math.sin(rot * Math.PI / 2)) * 6, K.mix("#fff6e0", "#c8742a", clamp(face[(b + 2) % 4] / 1.1, 0, 1)), lw(1), INK); if (Math.random() < 0.3) K.burst(x + rnd(-30, 30), C.y + 30, 1, "#fff6c8", 0.3, { g: -0.2 }); }
        for (var f = 0; f < 4; f++) U.box(c, C.x - 110 + f * 58, C.y - 200, 48, 30, 8, face[f] > 1.15 ? "#5a2a1a" : K.mix("#fff6e0", "#e0902a", clamp(face[f] / 0.9, 0, 1)), lw(f === b ? 1.4 : 0.6), f === b ? "#ff5a3a" : INK); K.text(c, "아래 면", C.x - 110 + b * 58 + 24, C.y - 228, 18, "#fff"); }
    };
    m.over = function (c, t) { if (st === "skewer" && !m.sw && !m.done) K.arrow(c, C.x - 120, C.y - 130, 1, 0, t); else if (st === "peel" && phase === "peel" && !pd && !m.done) K.arrow(c, C.x + 170, C.y - 100, 0, 1, t); else if (st === "fry" && lastX == null && !m.done) { K.arrow(c, C.x - 160, C.y + 200, -1, 0, t); K.arrow(c, C.x + 160, C.y + 200, 1, 0, t); } };
  };

  // 3. 소금 대합 칼국수: ① 입 벌린 대합이 모래를 뿜는 동안 그릇을 살살 좌우로 흔들기(세게 흔들면 입을 닫아요) → ② 밀대로 얇게 → ③ 같은 간격으로 썰기 여덟
  S.s3_noodle = function (m, o, X) {
    begin(m, X); clock(m); var C = K.B, ST = ["clean", "roll", "cut"], st = ST[JUMP] || "clean", sand = 0, shut = 0, snaps = 0, sway = 0, lastX = null, thin = 0, lastY = null, cuts = [];
    m.press = function (p) {
      if (st === "clean") { lastX = p.x; m._lp = null; return true; }
      if (st === "roll") { if (thin > 0.05 && Math.abs(p.x - (C.x + 260)) < 90 && Math.abs(p.y - (C.y + 230)) < 60) { var s = thin >= 0.62 && thin <= 0.85 ? 1 : thin >= 0.5 && thin <= 0.95 ? 0.7 : 0.4; m.qs.push(s); if (s === 1) good(C.x, C.y - 200, "얇고 고르게!"); else meh(C.x, C.y - 200, thin < 0.62 ? "조금 두꺼워요" : "너무 얇아 찢어져요"); st = "cut"; return true; } lastY = p.y; return true; }
      cuts.push(p.x); sfx("chop"); K.buzz(6); if (cuts.length >= 8) { var g = []; for (var i = 1; i < cuts.length; i++) g.push(cuts[i] - cuts[i - 1]); var mu = avg(g), sd = Math.sqrt(avg(g.map(function (v) { return (v - mu) * (v - mu); }))), ok = mu > 20; m.qs.push(ok ? clamp(1 - sd / Math.max(mu, 1) * 1.2, 0.35, 1) : 0.4); end(m, X, "noodle", "해감이 덜 됐거나 면 두께가 고르지 않아요"); } return true;
    };
    m.move = function (p) {
      if (st === "clean" && lastX != null) { var v = speed(m, p); sway += (p.x - lastX) * 0.01; lastX = p.x; if (shut > 0) return; if (v > 1100) { shut = 1.1; snaps++; meh(C.x, C.y - 220, "탁! 입을 닫았어요"); K.buzz(14); } else if (v > 120) { sand = Math.min(1, sand + v * 0.000016); if (Math.random() < 0.3) sfx("rub", 0.25); if (sand >= 1) { m.qs.push(clamp(1 - snaps * 0.18, 0.4, 1)); if (!snaps) good(C.x, C.y - 220, "모래가 쏙 빠졌어요!"); else K.word("해감 끝!", C.x, C.y - 220, "#fff", 0.8); st = "roll"; sfx("whoosh"); } } }
      if (st === "roll" && lastY != null) { var d = Math.abs(p.y - lastY); lastY = p.y; thin = Math.min(1.1, thin + d / 5200); if (d > 20) sfx("rub", 0.4); }
    };
    m.up = function () { lastX = null; lastY = null; };
    m.update = function (dt) { m.clk += dt; shut = Math.max(0, shut - dt); sway *= Math.pow(0.02, dt); };
    m.win = function () { m.qs = [1]; end(m, X, "noodle", ""); };
    m.peek = function () { return { st: st, shut: shut, thin: thin, sand: sand }; };      // 시험용(tests/v097/hands.js)
    m.hint = function () { return st === "clean" ? (shut > 0 ? "대합이 놀랐어요. 잠깐 쉬었다가 살살" : "그릇을 좌우로 살살 흔들어 모래를 빼요 (" + Math.round(sand * 100) + "%)") : st === "roll" ? "밀대를 위아래로 밀어 눈금 초록 칸까지 얇게 펴고 [됐어요]" : "접은 반죽을 왼쪽부터 같은 간격으로 톡톡 썰어요 (" + cuts.length + " / 8)"; };
    m.under = function (c, t) {
      if (st === "clean") { var sx = clamp(sway, -1, 1) * 30; U.ell(c, C.x + sx, C.y + 30, 260, 170, "#e8e2d8", lw(1.4), INK); U.ell(c, C.x + sx, C.y + 20, 230, 145, "rgba(150,200,230,.8)"); for (var i = 0; i < 4; i++) { var x = C.x + sx - 150 + i * 100, y = C.y + 20 + (i % 2) * 40, open = shut > 0 ? 0 : 0.5 + 0.5 * Math.sin(t * 3 + i * 1.7); U.ell(c, x, y + 8, 44, 24, "#b98a5e", lw(0.9), INK); U.ell(c, x, y - 8 - open * 14, 44, 24, "#d6ab7e", lw(0.9), INK); if (open > 0.6 && sand < 1) for (var k = 0; k < 2; k++) U.ell(c, x + rnd(-10, 10), y - 30 - rnd(0, 40), 4, 4, "#8a6a3a"); }
        for (var g = 0; g < 10; g++) U.ell(c, C.x - 180 + g * 40, C.y + 140, 10, 5, K.mix("#e2d2a8", "#8a6a3a", sand)); bar(c, C.x, C.y - 230, 300, sand, 0.98, 1); }
      else if (st === "roll") { var w = 260 + thin * 150, h = 170 - thin * 40; U.ell(c, C.x, C.y, w, h, K.mix("#fff6dc", "#ffe9b8", thin), lw(1.2), INK); if (thin > 0.95) for (var i2 = 0; i2 < 3; i2++) U.ell(c, C.x - 120 + i2 * 120, C.y + Math.sin(i2) * 40, 16, 8, "rgba(120,80,40,.5)"); bar(c, C.x + 270, C.y - 230, 220, thin / 1.1, 0.62 / 1.1, 0.85 / 1.1); U.box(c, C.x + 175, C.y + 190, 170, 80, 30, thin >= 0.62 && thin <= 0.85 ? "#ffd95a" : "#fff6e2", lw(1.2), INK); K.text(c, "됐어요", C.x + 260, C.y + 230, 32, "#fff"); }
      else { U.box(c, C.x - 240, C.y - 80, 480, 160, 30, "#fff6dc", lw(1.2), INK); for (var j = 0; j < 4; j++) U.line(c, [[C.x - 230, C.y - 60 + j * 40], [C.x + 230, C.y - 60 + j * 40]], lw(0.4), "rgba(200,170,120,.6)"); cuts.forEach(function (x) { U.line(c, [[x, C.y - 90], [x, C.y + 90]], lw(0.9), INK); }); }
    };
    m.over = function (c, t) { if (st === "roll" && lastY != null) U.box(c, C.x - 300, lastY - 22, 600, 44, 22, "#c98b52", lw(1.2), INK); else if (st === "roll" && !m.done) K.arrow(c, C.x - 280, C.y, 0, -1, t); else if (st === "clean" && lastX == null && !m.done) { K.arrow(c, C.x - 190, C.y + 220, -1, 0, t); K.arrow(c, C.x + 190, C.y + 220, 1, 0, t); } };
  };

  // 4. 불씨 군고구마: ① 젖은 종이 위 고구마를 오른쪽으로 곧게 끌어 굴려 감싸기 세 겹 → ② 숯불 위: 불길이 솟는 자리를 피해 고구마를 끌어 옮기고, 톡 눌러 뒤집기. 세 개 두 면 고루 → ③ 꼬챙이를 꾹 눌러 초록 깊이에서 떼기, 셋
  S.s3_ember = function (m, o, X) {
    begin(m, X); clock(m); var C = K.B, ST = ["wrap", "roast", "poke"], st = ST[JUMP] || "wrap", lay = 0, dr = null, px = C.x - 200;
    var P = [0, 1, 2].map(function (i) { return { x: C.x - 180 + i * 180, side: [0, 0], up: 0, hot: 0 }; }), flare = { x: C.x, t: 0, warn: 0.9, at: C.x + 200 }, grab = null, burns = 0, pk = 0, probe = null;
    m.press = function (p) {
      if (st === "wrap") { if (hyp(p.x - px, p.y - C.y) < 140) dr = { x: p.x, y0: p.y, dev: 0, go: 0 }; return true; }
      if (st === "roast") { var q = P.filter(function (z) { return Math.abs(p.x - z.x) < 85 && Math.abs(p.y - C.y) < 100; })[0]; if (q) grab = { q: q, x0: p.x, moved: false }; return true; }
      var z = P[pk]; if (z && Math.abs(p.x - z.x) < 110) probe = { d: 0, q: z }; return true;
    };
    m.move = function (p) {
      if (st === "wrap" && dr) { dr.dev = Math.max(dr.dev, Math.abs(p.y - dr.y0)); if (dr.dev > 60) { m.qs.push(0.4); meh(px, C.y - 200, "찢어졌어요!"); K.buzz(14); dr = null; px = C.x - 200; return; } var dx = p.x - dr.x; dr.x = p.x; if (dx > 0) { dr.go += dx; px += dx; if (Math.random() < 0.3) sfx("rub", 0.3); } if (dr.go > 300) { var s = dr.dev < 22 ? 1 : 0.75; m.qs.push(s); lay++; if (s === 1) good(C.x, C.y - 200, "한 겹 착!"); else K.word("조금 삐뚤어요", C.x, C.y - 200, "#fff", 0.75); dr = null; px = C.x - 200; if (lay >= 3) { st = "roast"; sfx("whoosh"); } } return; }
      if (st === "roast" && grab) { if (Math.abs(p.x - grab.x0) > 14) grab.moved = true; if (grab.moved) grab.q.x = clamp(p.x, C.x - 260, C.x + 260); }
    };
    m.up = function () {
      if (st === "wrap") { dr = null; return; }
      if (st === "roast" && grab) { if (!grab.moved) { grab.q.up = 1 - grab.q.up; sfx("rub"); K.burst(grab.q.x, C.y + 60, 5, ["#ff8a2a", "#ffd06a"], 0.5, { up: true }); } else sfx("put", 0.5); grab = null; return; }
      if (st === "poke" && probe) { var d = probe.d, s = d >= 0.6 && d <= 0.85 ? 1 : d >= 0.45 && d < 1 ? 0.7 : 0.4; if (d < 0.08) { probe = null; return; } m.qs.push(s); if (s === 1) good(probe.q.x, C.y - 200, "말랑 쑥!"); else if (d >= 1) meh(probe.q.x, C.y - 200, "푹 터졌어요"); else meh(probe.q.x, C.y - 200, d < 0.6 ? "덜 찔렀어요" : "너무 깊어요"); probe = null; pk++; if (pk >= 3) fin(); }
    };
    function fin() { end(m, X, "ember", "종이가 찢어졌거나 한쪽만 익었어요"); }
    m.update = function (dt) {
      m.clk += dt;
      if (st === "roast") {
        flare.t += dt; if (flare.t > 2.6) { flare.t = 0; flare.x = flare.at; flare.at = C.x + [-220, -110, 0, 110, 220][Math.floor(Math.random() * 5)]; }
        var burning = flare.t > flare.warn && flare.t < 2.2;
        P.forEach(function (q) { if (grab && grab.q === q && grab.moved) return; var hot = burning && Math.abs(q.x - flare.x) < 90; var b = q.up ? 1 : 0; q.side[b] += dt * (hot ? 0.42 : 0.15); q.hot = hot ? q.hot + dt : 0; if (q.side[b] > 1.35) { q.side[b] = 1.05; burns++; meh(q.x, C.y - 160, "까맣게!"); } });
        if (P.every(function (q) { return q.side[0] >= 0.8 && q.side[1] >= 0.8; })) { var all = []; P.forEach(function (q) { all = all.concat(q.side); }); var sd = Math.max.apply(null, all) - Math.min.apply(null, all); m.qs.push(clamp(1.15 - sd, 0.4, 1)); for (var i = 0; i < burns; i++) m.qs.push(0.45); good(C.x, C.y - 220, "노릇노릇!"); st = "poke"; sfx("whoosh"); P.forEach(function (q, i2) { q.x = C.x - 180 + i2 * 180; }); }
      }
      if (st === "poke" && probe) { probe.d += dt * (0.45 + (pk % 2) * 0.15); if (probe.d > 1.15) { m.qs.push(0.4); meh(probe.q.x, C.y - 200, "푹 터졌어요"); probe = null; pk++; if (pk >= 3) fin(); } }
    };
    m.win = function () { m.qs = [1]; end(m, X, "ember", ""); };
    m.peek = function () { return { st: st, P: P, flare: flare, pk: pk, probe: probe }; };      // 시험용(tests/v097/hands.js)
    m.hint = function () { return st === "wrap" ? "고구마를 오른쪽으로 곧게 끌어 종이로 감싸요 (" + lay + " / 3)" : st === "roast" ? "주황 불길이 솟는 자리는 피해서 끌어 옮기고, 톡 눌러 뒤집어요" : "꼬챙이로 꾹 눌렀다가 초록 깊이에서 떼요 (" + pk + " / 3)"; };
    m.under = function (c, t) {
      if (st === "wrap") { U.box(c, C.x - 280, C.y - 90, 560, 180, 16, "rgba(240,236,226,.95)", lw(1.2), INK); U.box(c, C.x - 280, C.y - 90, 560, 180, 16, "rgba(140,190,220,.18)"); U.line(c, [[C.x - 260, C.y - 60], [C.x + 260, C.y - 60]], lw(0.4), "rgba(80,120,160,.5)"); U.line(c, [[C.x - 260, C.y + 60], [C.x + 260, C.y + 60]], lw(0.4), "rgba(80,120,160,.5)"); c.save(); c.translate(px, C.y); c.rotate((px - C.x) / 70); U.box(c, -75, -42, 150, 84, 42, "#8a3a6e", lw(1.3), INK); for (var i = 0; i < lay; i++) U.box(c, -78 + i * 2, -45 + i * 2, 156 - i * 4, 90 - i * 4, 45, "rgba(236,232,222,.55)", lw(0.5), INK); c.restore(); for (var k = 0; k < lay; k++) potato(c, C.x - 230 + k * 60, C.y - 190, 0.2); }
      else { U.box(c, C.x - 290, C.y + 60, 580, 110, 30, "#3a2a2a", lw(1.2), INK); for (var j = 0; j < 14; j++) U.ell(c, C.x - 260 + j * 40, C.y + 110 + Math.sin(j * 2) * 20, 18, 12, K.mix("#5a2a1a", "#ff7a2a", 0.4 + 0.4 * Math.sin(t * 3 + j)));
        if (st === "roast") { var burning = flare.t > flare.warn && flare.t < 2.2, warn = flare.t > 2.0 || flare.t < flare.warn; if (burning) { U.ell(c, flare.x, C.y - 40, 90, 170, "rgba(255,120,40,.55)"); U.ell(c, flare.x, C.y - 10, 50, 110, "rgba(255,220,110,.7)"); } var wx = flare.t > 2.0 ? flare.at : flare.x; if (warn) { var fa = 0.55 + 0.3 * Math.sin(t * 14); U.ell(c, wx, C.y + 110, 95, 34, "rgba(255,200,60," + fa + ")", lw(0.8), "#ff5a2a"); for (var fw = -1; fw <= 1; fw++) U.ell(c, wx + fw * 34, C.y + 70 - Math.abs(Math.sin(t * 9 + fw)) * 16, 10, 20, "rgba(255,120,40," + fa + ")"); } }
        P.forEach(function (q, i2) { var b = q.up ? 1 : 0, top = q.side[1 - b]; c.save(); c.translate(q.x, C.y - (grab && grab.q === q && grab.moved ? 30 : 0)); U.box(c, -75, -45, 150, 90, 45, "#bcbcc6", lw(1.3), INK); U.box(c, -60, -30, 120, 40, 20, K.mix("#d8d8e0", "#8a5a3a", clamp(top / 1.1, 0, 1))); c.restore(); if (st === "roast") for (var s = 0; s < 2; s++) U.box(c, q.x - 36 + s * 40, C.y - 90, 32, 16, 6, q.side[s] > 1.15 ? "#3a2020" : K.mix("#8a3a6e", "#ffc23a", clamp(q.side[s] / 0.8, 0, 1)), lw(s === b ? 1.2 : 0.5), s === b ? "#ff5a3a" : INK);
          if (st === "poke" && i2 === pk) { var d = probe && probe.q === q ? probe.d : 0; gauge(c, q.x + 110, C.y + 50, 200, d, 0.6, 0.85); U.box(c, q.x - 5, C.y - 240 + d * 160, 10, 200, 5, "#dfe8f5", lw(0.9), INK); U.ell(c, q.x, C.y - 250 + d * 160, 14, 14, "#8a5b38", lw(0.8), INK); } }); }
    };
    m.over = function (c, t) { if (st === "wrap" && !dr && !m.done) K.arrow(c, C.x, C.y + 150, 1, 0, t); };
  };

  // 5. 고구마 맛탕 (0.9.8, 사용자 01-02 "맛탕은 좋아보이고"): ① 시럽은 젓지 말고 냄비 가장자리만 빙글 돌려 흔들기(가운데를 건드리면 설탕이 굳어요), 호박색이면 불 끄기
  //    → ② 꿀 실 뽑기 셋, 조각마다 목표 길이가 달라요 → ③ 찬물에 퐁당, 반짝 굳는 순간 톡 셋. 숫자는 우리가 정함 (인계서 0-79)
  S.s3_candy = function (m, o, X) {
    begin(m, X); clock(m); var C = K.B, ST = ["syrup", "pull", "dip"], st = ST[JUMP] || "syrup", col = 0, ang = null, rim = 0, crys = 0, cr = 0, pulls = 0, drag = null, dips = 0, dip = null, wait = 0, TG = [rnd(190, 230), rnd(300, 340), rnd(240, 280)];
    var KN = { x: C.x + 270, y: C.y + 190 };
    function newDip() { dip = { t: 0, at: rnd(1.1, 2.0), y: -200 }; sfx("blup", 0.7); }
    if (st === "dip") newDip();
    function toPull(s) { m.qs.push(s); st = "pull"; sfx("whoosh"); }
    m.press = function (p) {
      if (st === "syrup") { if (hyp(p.x - KN.x, p.y - KN.y) < K.near(80)) { if (col < 0.3) return true; var s = col >= 0.85 && col <= 1.0 ? 1 : col >= 0.7 && col <= 1.08 ? 0.7 : 0.4; m.qs.push(clamp(1 - crys * 0.2, 0.4, 1)); if (s === 1) good(C.x, C.y - 220, "반짝 호박색!"); else meh(C.x, C.y - 220, col < 0.85 ? "아직 연해요" : "조금 탔어요"); sfx("tap"); toPull(s); return true; } ang = Math.atan2(p.y - C.y, p.x - C.x); return true; }
      if (st === "pull") { drag = { y0: p.y, y: p.y }; return true; }
      if (dip && dip.t > 0.35) { var e = dip.t - dip.at, s2 = Math.abs(e) < 0.22 ? 1 : e > -0.5 && e < 0.6 ? 0.7 : 0.4; m.qs.push(s2); sfx(s2 === 1 ? "pop" : "put"); if (s2 === 1) good(C.x, C.y - 220, "바삭!"); else meh(C.x, C.y - 220, e < 0 ? "아직 끈적해요" : "시럽이 녹았어요"); dips++; dip = null; if (dips >= 3) end(m, X, "candy", "시럽을 저어 굳었거나 꿀 실이 안 맞거나 찬물에서 늦게 건졌어요"); else wait = 0.35; }
      return true;
    };
    m.move = function (p) {
      if (st === "syrup" && ang != null) { var r = hyp(p.x - C.x, (p.y - C.y) * 1.2); if (r < 150) { if (cr <= 0) { crys++; cr = 0.8; meh(C.x, C.y - 220, "저으면 설탕이 굳어요!"); K.buzz(12); } ang = Math.atan2(p.y - C.y, p.x - C.x); return; } var a = Math.atan2(p.y - C.y, p.x - C.x), d = a - ang; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; ang = a; if (r > 170) rim = Math.min(1, rim + Math.abs(d) * 0.35); }
      if (drag) drag.y = p.y;
    };
    m.up = function () { ang = null; if (st === "pull" && drag) { var L = drag.y0 - drag.y; drag = null; if (L < 60) return; var tg = TG[pulls], s = Math.abs(L - tg) < 40 ? 1 : Math.abs(L - tg) < 90 ? 0.7 : 0.4; if (L >= 420) { s = 0.45; meh(C.x, C.y - 220, "툭 끊겼어요"); } else if (s === 1) good(C.x, C.y - 220, "쭈욱~ 딱!"); else K.word(L < tg ? "짧아요" : "길어요", C.x, C.y - 220, "#fff", 0.75); m.qs.push(s); pulls++; sfx("blup", 0.6); if (pulls >= 3) { st = "dip"; sfx("whoosh"); newDip(); } } };
    m.update = function (dt) {
      m.clk += dt; cr -= dt;
      if (st === "syrup") { rim = Math.max(0, rim - dt * 0.5); col += dt * (rim > 0.3 ? 0.13 : 0.05); if (col > 1.15) { m.qs.push(0.4); meh(C.x, C.y - 220, "시럽이 탔어요"); toPull(0.4); } }
      if (st === "dip" && dip) { dip.t += dt; dip.y = Math.min(40, dip.y + dt * 900); if (Math.abs(dip.t - dip.at) < dt) { sfx("pop", 0.5); K.burst(C.x, C.y + 20, 10, ["#fff6da", "#ffe08a"], 0.6, { star: true }); } if (dip.t > dip.at + 0.9) { m.qs.push(0.4); meh(C.x, C.y - 220, "시럽이 녹았어요"); dips++; dip = null; if (dips >= 3) end(m, X, "candy", "시럽을 저어 굳었거나 꿀 실이 안 맞거나 찬물에서 늦게 건졌어요"); else wait = 0.35; } }
      if (st === "dip" && !dip && wait > 0) { wait -= dt; if (wait <= 0 && !m.done) newDip(); }
    };
    m.win = function () { m.qs = [1]; end(m, X, "candy", ""); };
    m.peek = function () { return { st: st, col: col, dip: dip, TG: TG, pulls: pulls, rim: rim, KN: KN }; };      // 시험용(tests/v097/hands.js)
    m.hint = function () { return st === "syrup" ? (col >= 0.85 ? "호박색이에요! 오른쪽 아래 불을 톡 꺼요" : "가운데는 건드리지 말고 냄비 가장자리만 빙글 돌려 흔들어요 (" + Math.round(col * 100) + "%)") : st === "pull" ? "고구마를 끌어 꿀 실을 초록 길이만큼 뽑고 손을 떼요 (" + pulls + " / 3)" : "찬물 속 고구마가 반짝 굳는 순간 톡 건져요 (" + dips + " / 3)"; };
    m.under = function (c, t) {
      if (st === "syrup") { U.ell(c, C.x, C.y + 10, 250, 190, "#8a8f9c", lw(1.4), INK); U.ell(c, C.x, C.y, 215, 160, K.mix("#fff2c0", "#d88a2a", clamp(col, 0, 1))); if (col > 1) U.ell(c, C.x, C.y, 215, 160, "rgba(60,30,10," + clamp((col - 1) * 3, 0, 0.5) + ")"); c.setLineDash && c.setLineDash([10, 10]); U.ell(c, C.x, C.y, 150, 125, "rgba(0,0,0,0)", lw(0.6), "#ff7a5a"); c.setLineDash && c.setLineDash([]);
        for (var i = 0; i < crys * 6; i++) U.box(c, C.x + Math.cos(i * 2.3) * (i * 17 % 110) - 5, C.y + Math.sin(i * 2.3) * (i * 11 % 80) - 5, 10, 10, 2, "rgba(255,255,255,.85)");
        var sw = Math.sin(t * 8) * 10 * rim; U.ell(c, C.x + sw, C.y + 30, 120, 30, "rgba(255,255,255,.25)"); bar(c, C.x, C.y - 230, 300, clamp(col / 1.15, 0, 1), 0.85 / 1.15, 1 / 1.15);
        U.ell(c, KN.x, KN.y, 44, 44, col >= 0.85 ? "#ffd95a" : "#e0562a", lw(1.2), INK); U.box(c, KN.x - 6, KN.y - 32, 12, 30, 6, "#fff", lw(0.6), INK); }
      else if (st === "pull") { c.save(); c.translate(C.x, C.y + 60); DRAW.candy(c); c.restore(); var tg = TG[Math.min(pulls, 2)]; U.box(c, C.x + 200, C.y + 40 - 420, 30, 420, 10, "rgba(255,255,255,.18)", lw(0.6), INK); U.box(c, C.x + 200, C.y + 40 - tg - 40, 30, 80, 10, "rgba(155,224,168,.75)");
        if (drag) { var L = Math.max(0, drag.y0 - drag.y); U.line(c, [[C.x, C.y + 40], [C.x, C.y + 40 - L]], lw(L > 420 ? 0.2 : 0.5), "#ffcc4a"); c.save(); c.translate(C.x, C.y + 40 - L); U.box(c, -30, -24, 60, 48, 12, "#f0a03a", lw(1), INK); c.restore(); U.box(c, C.x + 194, C.y + 40 - L - 4, 42, 8, 4, "#ffd95a", lw(0.6), INK); } }
      else { U.ell(c, C.x, C.y + 40, 240, 160, "#e8e2d8", lw(1.4), INK); U.ell(c, C.x, C.y + 30, 210, 135, "rgba(170,215,240,.85)"); for (var i2 = 0; i2 < 5; i2++) U.ell(c, C.x - 150 + i2 * 75, C.y + 60 + Math.sin(i2 * 2) * 30, 26, 18, "rgba(235,250,255,.7)", lw(0.5), INK);
        if (dip) { var k = clamp(dip.t / dip.at, 0, 1.3), sh = dip.t > dip.at ? clamp(1 - (dip.t - dip.at) / 0.9, 0, 1) : k; c.save(); c.translate(C.x, C.y + dip.y); U.box(c, -50, -38, 100, 76, 16, "#f0a03a", lw(1.1), INK); U.box(c, 30, -38, 20, 76, 8, "#8a3a6e"); c.globalAlpha = sh; U.box(c, -44, -32, 50, 20, 8, "rgba(255,255,255,.75)"); c.restore(); }
        for (var j = 0; j < dips; j++) { c.save(); c.translate(C.x - 250 + j * 70, C.y - 200); U.box(c, -26, -20, 52, 40, 10, "#f0a03a", lw(0.9), INK); c.restore(); } }
    };
    m.over = function (c, t) { if (st === "pull" && !drag && !m.done) K.arrow(c, C.x, C.y - 40, 0, -1, t); else if (st === "syrup" && ang == null && !m.done && col < 0.85) K.arrow(c, C.x + 200, C.y - 60, 0, 1, t); };
  };

  // 6. 산양유 롤 아이스크림: ① 차가운 철판에 펴 바르기 → ② 결정 과일을 헤라로 탁탁 다지기, 조각이 점선 밖으로 튀지 않게 가운데를 노려 여덟 번 → ③ 헤라로 밀어 돌돌 말기 넷
  S.s3_cream = function (m, o, X) {
    begin(m, X); clock(m); var C = K.B, ST = ["spread", "chop", "roll"], st = ST[JUMP] || "spread", cov = {}, nC = 0, rolls = 0, push = null, F = [], chops = 0, lost = 0;
    function fruit() { F = []; for (var i = 0; i < 5; i++) F.push({ x: C.x + rnd(-80, 80), y: C.y + rnd(-60, 60), r: 34, out: false }); }
    if (st === "chop") fruit();
    m.press = function (p) {
      if (st === "roll") { push = { x: p.x, y0: p.y, y: p.y, t: 0, v: [] }; return true; }
      if (st === "chop") { var q = F.filter(function (f) { return !f.out && hyp(p.x - f.x, p.y - f.y) < Math.max(f.r + 20, K.near(50)); })[0]; sfx("chop"); K.hit(0.2, 0.02); if (!q) { meh(p.x, p.y - 60, "헛손질"); return true; } var off = hyp(p.x - q.x, p.y - q.y) / (q.r + 20); q.r = Math.max(12, q.r * 0.7); var kick = 30 + off * 90; F.push({ x: q.x + rnd(-10, 10), y: q.y + rnd(-10, 10), r: q.r, out: false }); [q, F[F.length - 1]].forEach(function (f, i) { var a = Math.atan2(f.y - p.y, f.x - p.x) + (i ? 0.6 : -0.6); f.x += Math.cos(a) * kick; f.y += Math.sin(a) * kick * 0.8; if (hyp(f.x - C.x, (f.y - C.y) * 1.2) > 190) { f.out = true; lost++; } }); chops++; K.word(off < 0.5 ? "탁!" : "툭", q.x, q.y - 60, off < 0.5 ? "#ffd95a" : "#fff", 0.7); if (chops >= 8) { var inside = F.filter(function (f) { return !f.out; }).length; m.qs.push(clamp(inside / F.length + 0.1, 0.4, 1)); if (!lost) good(C.x, C.y - 220, "하나도 안 튀었어요!"); st = "roll"; sfx("whoosh"); } return true; }
      return true;
    };
    m.move = function (p) {
      if (st === "spread") { var gx = Math.floor((p.x - (C.x - 240)) / 60), gy = Math.floor((p.y - (C.y - 160)) / 64); if (gx >= 0 && gx < 8 && gy >= 0 && gy < 5) { var k = gx + "," + gy; if (!cov[k]) { cov[k] = 1; nC++; if (Math.random() < 0.6) sfx("rub", 0.3); if (nC >= 34) { m.qs.push(nC >= 38 ? 1 : 0.8); st = "chop"; fruit(); sfx("whoosh"); } } } }
      else if (st === "roll" && push) { var dy = push.y - p.y; if (push.t > 0) push.v.push(dy / Math.max(push.t, 0.01)); push.y = p.y; push.t = 0; if (push.y0 - push.y > 280) roll(); }
    };
    function roll() { var q = push; push = null; var v = q.v.slice(1), mu = avg(v), s = mu > 2200 ? 0.45 : mu < 250 ? 0.6 : 1; m.qs.push(s); rolls++; sfx("scrape"); if (s === 1) good(C.x, C.y - 220, "돌돌!"); else meh(C.x, C.y - 220, mu > 2200 ? "찢어졌어요" : "멈칫했어요"); if (rolls >= 4) end(m, X, "cream", "빈 데가 있거나 과일이 튀었거나 롤이 찢어졌어요"); }
    m.up = function () { if (push && push.y0 - push.y > 60) meh(C.x, C.y - 220, "끝까지 밀어요"); push = null; };
    m.update = function (dt) { m.clk += dt; if (push) push.t += dt; };
    m.win = function () { m.qs = [1]; end(m, X, "cream", ""); };
    m.peek = function () { return { st: st, F: F }; };      // 시험용(tests/v097/hands.js)
    m.hint = function () { return st === "spread" ? "차가운 철판 위를 문질러 산양유를 빈 데 없이 펴 발라요 (" + Math.round(nC / 40 * 100) + "%)" : st === "chop" ? "과일 한가운데를 톡톡 다져요. 조각이 점선 밖으로 튀지 않게 (" + chops + " / 8)" : "헤라를 아래에서 위로 고른 빠르기로 쭉 밀어 말아요 (" + rolls + " / 4)"; };
    m.under = function (c, t) {
      U.box(c, C.x - 260, C.y - 180, 520, 360, 30, "#b8d4e8", lw(1.4), INK);
      if (st === "spread") { for (var gx = 0; gx < 8; gx++) for (var gy = 0; gy < 5; gy++) if (cov[gx + "," + gy]) U.box(c, C.x - 240 + gx * 60, C.y - 160 + gy * 64, 60, 64, 10, "rgba(251,250,255,.95)"); }
      else { U.box(c, C.x - 240, C.y - 160, 480, 320, 20, "rgba(251,250,255,.95)"); if (st === "chop") { c.setLineDash && c.setLineDash([12, 10]); U.ell(c, C.x, C.y, 190, 158, "rgba(0,0,0,0)", lw(0.8), "#7a9ac0"); c.setLineDash && c.setLineDash([]); F.forEach(function (f) { c.save(); c.globalAlpha = f.out ? 0.35 : 1; hex(c, f.x, f.y, f.r, "#8fe8d2", lw(0.8), INK); U.ell(c, f.x - f.r * 0.3, f.y - f.r * 0.3, f.r * 0.25, f.r * 0.18, "rgba(255,255,255,.7)"); c.restore(); }); }
        else { for (var j = 0; j < 14; j++) hex(c, C.x - 200 + (j * 61) % 400, C.y - 120 + (j * 37) % 240, 8, "#8fe8d2"); for (var i = 0; i < rolls; i++) U.box(c, C.x - 220 + i * 60, C.y - 150, 50, 110, 25, "#fbfaff", lw(1), INK); } }
    };
    m.over = function (c, t) { if (push) U.box(c, push.x - 120, push.y - 14, 240, 28, 10, "#dfe8f5", lw(1), INK); else if (st === "roll" && !m.done) K.arrow(c, C.x + 120, C.y + 100, 0, -1, t); };
  };

  // 7. 서리 성게알 덮밥: ① 찬물 속 성게 둘레를 천천히 빙글 돌려 가시를 눕히기(빠르면 가시가 서서 따끔) → ② 알을 잡아 접시로 천천히 끌기(빠르기 바 초록), 다섯 → ③ 밥 위 꽃 자리에 톡톡 얹고, 서리 가루 톡톡 넷
  S.s3_roebowl = function (m, o, X) {
    begin(m, X); clock(m); var C = K.B, ST = ["calm", "scoop", "place"], st = ST[JUMP] || "calm", calm = 0, spike = 0, stings = 0, ang = null, av = 0, lob = [], got = 0, dr = null, spots = [], placed = [], dust = [];
    for (var i = 0; i < 5; i++) { var a = i * TAU / 5 - Math.PI / 2; lob.push({ x: C.x - 120 + Math.cos(a) * 60, y: C.y + Math.sin(a) * 50, got: false }); spots.push({ x: C.x + Math.cos(a) * 100, y: C.y + Math.sin(a) * 74 }); }
    var DSH = { x: C.x + 200, y: C.y + 20 };
    m.press = function (p) {
      if (st === "calm") { ang = Math.atan2(p.y - C.y, p.x - C.x); m._lp = null; return true; }
      if (st === "scoop") { var q = lob.filter(function (z) { return !z.got && hyp(p.x - z.x, p.y - z.y) < K.near(55); })[0]; if (q) { dr = { q: q, x: p.x, y: p.y, v: [] }; m._lp = { x: p.x, y: p.y, t: m.clk }; } return true; }
      if (placed.filter(Boolean).length < 5) { var best = null, bd = 1e9; spots.forEach(function (s, i) { if (placed[i]) return; var d = hyp(p.x - s.x, p.y - s.y); if (d < bd) { bd = d; best = i; } }); if (best == null) return true; placed[best] = { x: p.x, y: p.y }; m.qs.push(bd < 25 ? 1 : bd < 55 ? 0.75 : 0.45); sfx("put"); return true; }
      if (hyp(p.x - C.x, (p.y - C.y) * 1.3) < 230) { dust.push({ x: p.x, y: p.y }); sfx("tap", 0.5); K.burst(p.x, p.y, 8, ["#eaf6ff", "#ffffff"], 0.4, { g: 0.3 }); if (dust.length >= 4) { var q4 = [0, 0, 0, 0]; dust.forEach(function (d) { q4[(d.x > C.x ? 1 : 0) + (d.y > C.y ? 2 : 0)] = 1; }); var n = q4.filter(Boolean).length; m.qs.push(n >= 4 ? 1 : n === 3 ? 0.8 : 0.55); end(m, X, "roebowl", "가시에 찔렸거나 알이 뭉개졌어요"); } }
      return true;
    };
    m.move = function (p) {
      if (st === "calm" && ang != null) { var a = Math.atan2(p.y - C.y, p.x - C.x), d = a - ang; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; ang = a; var w = Math.abs(d) / Math.max(m.clk - (m._ct || m.clk - 1 / 60), 1 / 60); m._ct = m.clk; av = av * 0.8 + w * 0.2; if (av > 7) { spike = Math.min(1, spike + Math.abs(d) * 0.5); } else if (av > 1.2) { calm = Math.min(1, calm + Math.abs(d) * 0.045); spike = Math.max(0, spike - Math.abs(d) * 0.3); } if (spike >= 1) { spike = 0.3; stings++; meh(C.x, C.y - 230, "따끔!"); K.buzz(18); } if (calm >= 1) { m.qs.push(clamp(1 - stings * 0.18, 0.4, 1)); if (!stings) good(C.x, C.y - 230, "가시가 스르르 누웠어요!"); st = "scoop"; ang = null; sfx("whoosh"); } }
      if (st === "scoop" && dr) { var v = speed(m, p); if (v > 0) dr.v.push(v); dr.x = p.x; dr.y = p.y; if (hyp(p.x - DSH.x, p.y - DSH.y) < 80) { var mu = avg(dr.v), s = mu > 90 && mu < 520 ? 1 : mu <= 90 ? 0.7 : 0.4; m.qs.push(s); dr.q.got = true; got++; sfx(s > 0.5 ? "pop" : "miss"); if (s === 1) good(DSH.x, C.y - 200, "사뿐!"); else meh(DSH.x, C.y - 200, s > 0.5 ? "흘렀어요" : "뭉개졌어요"); dr = null; if (got >= 5) { st = "place"; sfx("whoosh"); } } }
    };
    m.up = function () { ang = null; dr = null; };
    m.update = function (dt) { m.clk += dt; av *= Math.pow(0.2, dt); };
    m.win = function () { m.qs = [1]; end(m, X, "roebowl", ""); };
    m.peek = function () { return { st: st, lob: lob, spots: spots, placed: placed, DSH: DSH }; };      // 시험용(tests/v097/hands.js)
    m.hint = function () { return st === "calm" ? "성게 둘레를 천천히 빙글 돌려 가시를 눕혀요. 빠르면 따끔 (" + Math.round(calm * 100) + "%)" : st === "scoop" ? "알을 잡아 오른쪽 접시로 천천히 끌어요. 빠르기 바를 초록에 (" + got + " / 5)" : placed.filter(Boolean).length < 5 ? "밥 위 점선 원에 성게알을 하나씩 톡톡 얹어요" : "덮밥 위를 고루 톡톡 눌러 서리 가루를 뿌려요 (" + dust.length + " / 4)"; };
    m.under = function (c, t) {
      if (st === "calm") { U.ell(c, C.x, C.y + 20, 270, 190, "#e8e2d8", lw(1.4), INK); U.ell(c, C.x, C.y + 10, 240, 165, "rgba(150,200,240,.85)"); U.ell(c, C.x, C.y, 100, 100, "#5a4a9a", lw(1.4), INK); var up = clamp(0.35 + spike * 0.65 - calm * 0.3, 0.05, 1); for (var k = 0; k < 20; k++) { var a = k * TAU / 20 + t * 0.2, L = 40 + 70 * up; U.line(c, [[C.x + Math.cos(a) * 96, C.y + Math.sin(a) * 96], [C.x + Math.cos(a + (1 - up) * 0.6) * (96 + L), C.y + Math.sin(a + (1 - up) * 0.6) * (96 + L)]], lw(1.1), "#cfe8ff"); } bar(c, C.x, C.y - 240, 300, clamp(av / 9, 0, 1), 0.13, 0.78); }
      else if (st === "scoop") { U.ell(c, C.x - 120, C.y, 150, 130, "#5a4a9a", lw(1.4), INK); U.ell(c, C.x - 120, C.y, 110, 95, "#3a2a6a"); lob.forEach(function (z) { if (!z.got && (!dr || dr.q !== z)) U.box(c, z.x - 28, z.y - 11, 56, 22, 11, "#ff9a2a", lw(0.8), INK); }); U.ell(c, DSH.x, DSH.y, 100, 70, "#f6f7ff", lw(1.2), INK); for (var g = 0; g < got; g++) U.box(c, DSH.x - 50 + (g % 3) * 34, DSH.y - 20 + Math.floor(g / 3) * 26, 30, 14, 7, "#ff9a2a", lw(0.6), INK);
        if (dr) { U.box(c, dr.x - 28, dr.y - 11, 56, 22, 11, "#ff9a2a", lw(0.8), INK); U.ell(c, dr.x + 10, dr.y + 6, 44, 24, "rgba(220,228,240,.6)", lw(0.8), INK); } bar(c, C.x, C.y - 240, 300, dr && dr.v.length ? clamp(avg(dr.v) / 700, 0, 1) : 0, 0.13, 0.74); }
      else { U.ell(c, C.x, C.y, 230, 170, "#2a3a5a", lw(1.4), INK); U.ell(c, C.x, C.y - 4, 210, 150, "#fffaf0"); spots.forEach(function (s, i) { if (!placed[i]) { c.setLineDash && c.setLineDash([8, 8]); U.ell(c, s.x, s.y, 30, 16, "rgba(0,0,0,0)", lw(0.6), "#e07a2a"); c.setLineDash && c.setLineDash([]); } }); placed.forEach(function (q) { if (q) U.box(c, q.x - 30, q.y - 11, 60, 22, 11, "#ff9a2a", lw(0.8), INK); }); dust.forEach(function (d) { for (var k2 = 0; k2 < 6; k2++) U.ell(c, d.x + Math.cos(k2) * 22, d.y + Math.sin(k2 * 1.7) * 16, 3, 3, "#eaf6ff"); }); }
    };
    m.over = function (c, t) { if (st === "scoop" && !dr && !m.done) K.arrow(c, C.x + 40, C.y - 120, 1, 0, t); };
  };

  // 8. 성게알 크림 리조또: ① 버터 팬에 쌀을 저어 볶다가 쌀 가장자리가 투명해지는 순간 우유 국자 톡 → ② 계속 저으며 우유가 줄면 톡 (6초) → ③ 불 끄고 냄비를 위아래로 툭툭, 물결이 가장자리에 닿을 때 반대로 여섯 번
  S.s3_risotto = function (m, o, X) {
    begin(m, X); clock(m); var C = K.B, ST = ["toast", "milk", "wave"], st = ST[JUMP] || "toast", tr = 0, burn = 0, wet = 0.6, all = 0, DUR = 6, inT = 0, ang = null, stir = 0, dry = 0, soup = 0, wp = 0, wv = 0, beats = 0, lastDir = 0, dr = null;
    var LD = { x: C.x + 260, y: C.y - 150 };
    m.press = function (p) {
      if (st === "toast") { if (hyp(p.x - LD.x, p.y - LD.y) < K.near(90)) { var s = tr >= 0.78 && tr <= 0.95 ? 1 : tr >= 0.6 && tr <= 1.05 ? 0.7 : 0.4; m.qs.push(s); if (s === 1) good(C.x, C.y - 220, "반짝 투명!"); else meh(C.x, C.y - 220, tr < 0.78 ? "아직 하얘요" : "조금 탔어요"); sfx("pour", 0.6); st = "milk"; return true; } ang = Math.atan2(p.y - C.y, p.x - C.x); return true; }
      if (st === "milk") { if (hyp(p.x - LD.x, p.y - LD.y) < K.near(90)) { wet = Math.min(1.3, wet + 0.32); sfx("pour", 0.6); K.burst(C.x, C.y - 40, 8, "#fffaf0", 0.5); return true; } ang = Math.atan2(p.y - C.y, p.x - C.x); return true; }
      dr = { y0: p.y }; return true;
    };
    m.move = function (p) { if (ang == null) return; var a = Math.atan2(p.y - C.y, p.x - C.x), d = a - ang; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; ang = a; stir = Math.min(1, stir + Math.abs(d) * 0.25); };
    m.up = function (p) {
      ang = null; if (st !== "wave" || !dr) return; var dy = p.y - dr.y0; dr = null; if (Math.abs(dy) < 50) return; var dir = dy > 0 ? 1 : -1, at = Math.sin(wp);
      var hit = dir === -1 ? at < -0.7 : at > 0.7, s = hit && dir !== lastDir ? 1 : hit ? 0.75 : 0.4; lastDir = dir; m.qs.push(s); beats++; sfx(s > 0.5 ? "blup" : "miss", 0.7); if (s === 1) good(C.x, C.y - 230, "출렁!"); else meh(C.x, C.y - 230, hit ? "같은 쪽이에요" : "박자가 어긋나요"); wv = Math.min(1, wv + 0.4); if (beats >= 6) end(m, X, "risotto", "쌀이 탔거나 질거나 물결 박자가 어긋났어요");
    };
    m.update = function (dt) {
      if (m.done) return; m.clk += dt; stir = Math.max(0, stir - dt * 0.45);
      if (st === "toast") { tr += dt * (stir > 0.25 ? 0.12 : 0.05); burn += dt * (stir > 0.25 ? 0 : 0.2); if (burn > 1) { burn = 0.3; m.qs.push(0.45); meh(C.x, C.y - 220, "눌어붙어요!"); } if (tr > 1.15) { m.qs.push(0.4); meh(C.x, C.y - 220, "너무 볶았어요"); st = "milk"; } }
      else if (st === "milk") { all += dt; wet -= dt * 0.16; var ok = wet > 0.3 && wet < 0.9 && stir > 0.3; if (ok) inT += dt; if (wet <= 0.15) dry += dt; if (wet >= 1.05) soup += dt; if (all >= DUR) { m.qs.push(clamp(inT / DUR + 0.25, 0.3, 1)); if (dry > 1) m.qs.push(0.5); if (soup > 1) m.qs.push(0.55); st = "wave"; sfx("whoosh"); } }
      else { wp += dt * 2.6; wv = Math.max(0.35, wv - dt * 0.2); }
    };
    m.win = function () { m.qs = [1]; end(m, X, "risotto", ""); };
    m.peek = function () { return { st: st, tr: tr, wet: wet, wp: wp, lastDir: lastDir }; };      // 시험용(tests/v097/hands.js)
    m.hint = function () { return st === "toast" ? "쌀을 저어 볶다가 가장자리가 투명해지면 오른쪽 우유 국자를 톡" : st === "milk" ? "냄비를 계속 저으며, 우유가 줄면 오른쪽 우유를 톡 (" + Math.max(0, Math.ceil(DUR - all)) + "초)" : "물결이 위 끝에 닿으면 위로, 아래 끝에 닿으면 아래로 툭 (" + beats + " / 6)"; };
    m.under = function (c, t) {
      U.ell(c, C.x, C.y + 20, 240, 170, "#8a8f9c", lw(1.4), INK);
      if (st === "toast") { U.ell(c, C.x, C.y + 10, 210, 145, "#f2d88a"); for (var i = 0; i < 40; i++) { var x = C.x + Math.cos(i * 2.4) * (i * 4.5 % 180), y = C.y + 10 + Math.sin(i * 2.4) * (i * 3.3 % 120); U.ell(c, x, y, 9, 5, K.mix("#fffdf6", "rgba(255,250,235,.45)", clamp(tr, 0, 1)), lw(0.3), K.mix("#d8d0c0", "#ffffff", clamp(tr, 0, 1))); if (tr > 0.78) U.ell(c, x, y, 5, 2, "rgba(255,255,255,.9)"); } if (tr > 1) U.ell(c, C.x, C.y + 70, 90, 20, "rgba(120,70,20,.5)"); bar(c, C.x, C.y - 230, 300, clamp(tr / 1.15, 0, 1), 0.78 / 1.15, 0.95 / 1.15); }
      else if (st === "milk") { U.ell(c, C.x, C.y + 10, 210, 145, K.mix("#fbe8b8", "#fffaf0", clamp(wet, 0, 1))); for (var j = 0; j < 30; j++) U.ell(c, C.x + Math.cos(j * 2.1) * (j * 6 % 170), C.y + 10 + Math.sin(j * 2.1) * (j * 4 % 110), 6, 4, "#fff6dc"); bar(c, C.x, C.y - 230, 300, clamp(wet / 1.3, 0, 1), 0.3 / 1.3, 0.9 / 1.3); }
      else { U.ell(c, C.x, C.y + 10, 210, 145, "#fbe8b8"); var off = Math.sin(wp) * 110 * wv; for (var k = 0; k < 3; k++) { var yy = C.y + 10 + off * (1 - k * 0.25); U.line(c, [[C.x - 170 + k * 30, yy], [C.x, yy - 12], [C.x + 170 - k * 30, yy]], lw(0.8), "rgba(255,250,235,.95)"); } c.save(); c.translate(C.x, C.y + 10); c.scale(0.55, 0.55); for (var r = 0; r < 5; r++) { var a = r * TAU / 5; U.box(c, Math.cos(a) * 46 - 24, Math.sin(a) * 36 - 9, 48, 18, 9, "#ff9a2a", lw(0.8), INK); } c.restore(); U.line(c, [[C.x - 240, C.y - 100], [C.x - 200, C.y - 100]], lw(1.2), "#ffd95a"); U.line(c, [[C.x - 240, C.y + 120], [C.x - 200, C.y + 120]], lw(1.2), "#ffd95a"); }
      if (st !== "wave") { U.box(c, LD.x - 40, LD.y - 60, 80, 110, 22, "#f6f7ff", lw(1.2), INK); U.box(c, LD.x - 6, LD.y - 110, 12, 60, 6, "#9aa3b5", lw(0.8), INK); }
    };
    m.over = function (c, t) { if (st === "wave" && !m.done) { var at = Math.sin(wp); if (Math.abs(at) > 0.7) K.arrow(c, C.x + 230, C.y + 10, 0, at > 0 ? 1 : -1, t); } };
  };

  // 9. 꿀방울 톡톡 젤리: ① 베스파 날갯짓처럼 좌우로 살살 부채질해 꿀방울을 육각 칸에 하나씩 밀어 넣기(세게 하면 튕겨요) → ② 꿀 층 붓고, 흔들림이 거의 멎을 때 산성 열매 층 붓기 → ③ 젤리 위 꿀방울을 짧게 톡 터뜨리기 여섯(오래 누르면 번져요)
  S.s3_jelly = function (m, o, X) {
    begin(m, X); clock(m); var C = K.B, ST = ["fan", "layer", "pop"], st = ST[JUMP] || "fan", cells = [], D = [], seated = 0, bounce = 0, bT = 0, wind = 0, lay = 0, lvl = 0, pour = false, wob = 0, pT = 0, pops = [], hold = null;
    for (var i = 0; i < 6; i++) { var a = i * TAU / 6; cells.push({ x: C.x + Math.cos(a) * 130, y: C.y + 30 + Math.sin(a) * 110, in: null }); }
    for (var j = 0; j < 6; j++) D.push({ x: C.x + rnd(-230, 230), y: C.y - 150 + rnd(-40, 40), vx: 0, vy: 0, c: null });
    var PT = cells.map(function (q) { return { x: q.x, y: q.y, done: 0 }; });
    m.press = function (p) { if (st === "fan") { m._lp = { x: p.x, y: p.y, t: m.clk }; return true; } if (st === "layer") { pour = true; if (lay === 1 && !m._l2) { m._l2 = 1; var s = wob > 0.5 ? 0.4 : wob > 0.12 ? 1 : 0.6; m.qs.push(s); if (s === 1) good(C.x, C.y - 230, "층이 딱!"); else meh(C.x, C.y - 230, wob > 0.5 ? "섞여 버렸어요" : "층이 떨어져요"); } return true; }
      var q = PT.filter(function (z) { return !z.done && hyp(p.x - z.x, p.y - z.y) < K.near(60); })[0]; if (q) hold = { q: q, t: 0 }; return true; };
    m.move = function (p) {
      if (st !== "fan" || !m._lp) return; var dx = p.x - m._lp.x, v = speed(m, p); wind = clamp(v / 2000, 0, 1);
      D.forEach(function (d) { if (d.c) return; var r = hyp(d.x - p.x, d.y - p.y); if (r > 190) return;
        if (v > 1700) { if (bT <= 0) { bounce++; bT = 0.5; meh(p.x, p.y - 80, "튕겼어요!"); K.buzz(10); } d.vx += Math.sign(d.x - p.x || 1) * 420; d.vy -= 260; return; }
        if (v < 150) return; var free = cells.filter(function (q) { return !q.in; }), best = null, bd = 1e9; free.forEach(function (q) { var dd = hyp(q.x - d.x, q.y - d.y); if (dd < bd) { bd = dd; best = q; } }); if (!best) return; var step = Math.min(bd, 2 + v * 0.006); d.x += (best.x - d.x) / bd * step; d.y += (best.y - d.y) / bd * step; if (bd < 24) { d.c = best; best.in = d; d.x = best.x; d.y = best.y; seated++; sfx("pop", 0.6); K.word("쏙!", d.x, d.y - 50, "#ffd95a", 0.7); m.qs.push(1); if (seated >= 6) { for (var b = 0; b < bounce; b++) m.qs.push(0.6); st = "layer"; sfx("whoosh"); } } });
    };
    m.up = function () {
      m._lp = null; wind = 0;
      if (st === "layer" && pour) { pour = false; if (lvl < 0.05) return; if (lay === 0) { var s = pick(lvl, 0.38, 0.52, [0.3, 0.6]); m.qs.push(s); if (s === 1) good(C.x, C.y - 230, "꿀 층 딱!"); else meh(C.x, C.y - 230, lvl < 0.38 ? "조금 적어요" : "많아요"); lay = 1; wob = 1; } else { var s2 = pick(lvl, 0.84, 0.96, [0.76, 1.02]); m.qs.push(s2); if (s2 === 1) good(C.x, C.y - 230, "두 층 완성!"); else meh(C.x, C.y - 230, lvl < 0.84 ? "조금 적어요" : "넘칠 뻔!"); lay = 2; st = "pop"; sfx("whoosh"); } }
      if (st === "pop" && hold) { var h = hold.t, q = hold.q; hold = null; q.done = h < 0.25 ? 1 : h < 0.5 ? 0.7 : 0.4; pops.push(q.done); m.qs.push(q.done); sfx(q.done > 0.5 ? "pop" : "blup"); if (q.done === 1) K.word("톡!", q.x, q.y - 50, "#ffd95a", 0.8); else meh(q.x, q.y - 50, "번졌어요"); K.burst(q.x, q.y, q.done === 1 ? 6 : 14, "#ffc23a", q.done === 1 ? 0.4 : 0.9); if (pops.length >= 6) end(m, X, "jelly", "꿀방울이 튕겼거나 층이 섞였거나 무늬가 번졌어요"); }
    };
    m.update = function (dt) {
      m.clk += dt; bT -= dt; wind = Math.max(0, wind - dt * 2);
      D.forEach(function (d) { if (d.c) return; d.x += d.vx * dt; d.y += d.vy * dt; d.vx *= Math.pow(0.05, dt); d.vy = d.vy * Math.pow(0.05, dt) + 30 * dt; d.x = clamp(d.x, C.x - 260, C.x + 260); d.y = clamp(d.y, C.y - 220, C.y + 190); });
      if (st === "layer") { if (pour) { lvl = Math.min(1.1, lvl + dt * 0.3); if (Math.random() < dt * 8) sfx("pour", 0.25); if (lvl >= 1.08) { pour = false; m.qs.push(0.35); meh(C.x, C.y - 230, "넘쳤어요"); lay = 2; st = "pop"; } } wob = Math.max(0, wob - dt * 0.32); }
      if (st === "pop" && hold) hold.t += dt;
    };
    m.win = function () { m.qs = [1]; end(m, X, "jelly", ""); };
    m.peek = function () { return { st: st, D: D, cells: cells, lay: lay, lvl: lvl, wob: wob, PT: PT }; };      // 시험용(tests/v097/hands.js)
    m.hint = function () { return st === "fan" ? "꿀방울 옆을 좌우로 살살 부채질해 육각 칸에 넣어요. 세게 하면 튕겨요 (" + seated + " / 6)" : st === "layer" ? (lay === 0 ? "누르고 있으면 꿀 층이 부어져요. 아래 초록 칸에서 떼요" : "흔들림이 거의 멎으면 다시 꾹! 위 초록 칸에서 떼요") : "꿀방울을 짧게 톡 눌러 터뜨려요. 오래 누르면 번져요 (" + pops.length + " / 6)"; };
    m.under = function (c, t) {
      if (st === "fan") { hex(c, C.x, C.y + 30, 205, "rgba(214,240,138,.25)", lw(1.3), INK); cells.forEach(function (q) { hex(c, q.x, q.y, 46, q.in ? "rgba(255,194,58,.35)" : "rgba(255,255,255,.18)", lw(0.8), INK); }); hex(c, C.x, C.y + 30, 46, "rgba(255,255,255,.12)", lw(0.8), INK); D.forEach(function (d) { U.ell(c, d.x, d.y, 20, 22, "#ffc23a", lw(0.8), INK); U.ell(c, d.x - 6, d.y - 7, 6, 5, "rgba(255,255,255,.8)"); }); if (wind > 0.05) for (var w = 0; w < 4; w++) U.line(c, [[C.x - 240, C.y - 240 + w * 20], [C.x - 240 + 480 * wind, C.y - 236 + w * 20]], lw(0.4), "rgba(255,255,255,.5)"); }
      else if (st === "layer") { var sx = Math.sin(t * 18) * 8 * wob; U.box(c, C.x - 150 + sx, C.y - 60, 300, 250, 40, "rgba(214,240,138,.25)", lw(1.3), INK); var h1 = 250 * Math.min(lvl, lay === 0 ? 1.1 : 0.52), h2 = lay >= 1 ? 250 * Math.max(0, lvl - 0.52) : 0; c.save(); c.beginPath(); c.rect(C.x - 148 + sx, C.y + 190 - h1, 296, h1); c.clip(); U.box(c, C.x - 148 + sx, C.y - 58, 296, 246, 38, "rgba(255,194,58,.9)"); c.restore(); if (h2) { c.save(); c.beginPath(); c.rect(C.x - 148 + sx, C.y + 190 - 250 * 0.52 - h2, 296, h2); c.clip(); U.box(c, C.x - 148 + sx, C.y - 58, 296, 246, 38, "rgba(168,224,90,.85)"); c.restore(); }
        for (var k = 0; k < 6; k++) U.ell(c, C.x - 100 + (k % 3) * 100 + sx, C.y + 150 - Math.floor(k / 3) * 40, 12, 12, "#ffc23a", lw(0.6), INK); gauge(c, C.x + 230, C.y + 190, 250, lvl / 1.1, lay === 0 ? 0.38 / 1.1 : 0.84 / 1.1, lay === 0 ? 0.52 / 1.1 : 0.96 / 1.1); if (lay === 1) bar(c, C.x, C.y - 230, 260, wob, 0.0, 0.5, "#ff9a5a"); if (pour) U.line(c, [[C.x - 30, C.y - 220], [C.x, C.y + 100]], lw(2), lay === 0 ? "rgba(255,194,58,.9)" : "rgba(168,224,90,.9)"); }
      else { hex(c, C.x, C.y + 30, 220, "rgba(214,240,138,.92)", lw(1.3), INK); hex(c, C.x, C.y + 30, 200, "rgba(255,194,58,.35)"); PT.forEach(function (q) { if (!q.done) { var r = hold && hold.q === q ? 22 + hold.t * 20 : 20; U.ell(c, q.x, q.y, r, r, "#ffc23a", lw(0.8), INK); U.ell(c, q.x - 6, q.y - 7, 6, 5, "rgba(255,255,255,.8)"); } else if (q.done === 1) { for (var s = 0; s < 6; s++) U.ell(c, q.x + Math.cos(s * 1.05) * 16, q.y + Math.sin(s * 1.05) * 16, 5, 5, "#ffc23a"); } else U.ell(c, q.x, q.y, 44, 30, "rgba(255,194,58,.7)"); }); }
    };
    m.over = function (c, t) { if (st === "fan" && !m._lp && !m.done) { K.arrow(c, C.x - 150, C.y - 210, -1, 0, t); K.arrow(c, C.x + 150, C.y - 210, 1, 0, t); } };
  };

  // 10. 꿀방울 강정: ① 고기를 반죽에서 들어 올려, 반죽 실이 끊어지면 오른쪽 기름으로 넣기 넷 → ② 노릇한 고기만 손가락으로 빙 둘러 올가미 건지기 → ③ 꿀 소스 거품이 잘아지면 톡, 고기 넣고 위아래로 짧게 툭툭 여덟 번 (길게 끌면 실이 끊겨요)
  S.s3_gang = function (m, o, X) {
    begin(m, X); clock(m); var C = K.B, ST = ["batter", "lasso", "glaze"], st = ST[JUMP] || "batter", BW = { x: C.x - 170, y: C.y + 40 }, OIL = { x: C.x + 180, y: C.y + 30 }, held = null, put = 0, P = [], path = null, outN = 0, sauce = 0, added = false, flick = null, strokes = 0, breaks = 0, coat = 0;
    if (st !== "batter") for (var i = 0; i < 4; i++) P.push({ x: C.x - 150 + i * 100, y: C.y + rnd(-50, 50), k: rnd(0.25, 0.5), sp: rnd(0.07, 0.12), out: 0 });
    m.press = function (p) {
      if (st === "batter") { if (hyp(p.x - BW.x, p.y - BW.y) < 130) held = { x: p.x, y: p.y, th: 1, snap: -1, lift: false }; return true; }
      if (st === "lasso") { path = [{ x: p.x, y: p.y }]; return true; }
      if (!added) { var s = sauce >= 0.62 && sauce <= 0.86 ? 1 : sauce >= 0.45 && sauce < 0.98 ? 0.7 : 0.4; m.qs.push(s); added = true; sfx("sear"); if (s === 1) good(C.x, C.y - 230, "지금이에요!"); else meh(C.x, C.y - 230, sauce < 0.62 ? "거품이 아직 커요" : "소스가 졸았어요"); return true; }
      flick = { y0: p.y, y: p.y }; return true;
    };
    m.move = function (p) {
      if (st === "batter" && held) { held.x = p.x; held.y = p.y; if (p.y < BW.y - 90) held.lift = true; return; }
      if (st === "lasso" && path) { var L = path[path.length - 1]; if (hyp(p.x - L.x, p.y - L.y) > 12) path.push({ x: p.x, y: p.y }); return; }
      if (flick) flick.y = p.y;
    };
    m.up = function (p) {
      if (st === "batter" && held) { var h = held; held = null; if (hyp(p.x - OIL.x, p.y - OIL.y) > 150 || !h.lift) return; var s = h.snap < 0 ? (h.th > 0.35 ? 0.45 : 0.7) : h.snap < 1.0 ? 1 : 0.7; m.qs.push(s); sfx("sear"); K.burst(OIL.x, OIL.y, 10, "#fff6c8", 0.6, { up: true }); if (s === 1) good(OIL.x, C.y - 220, "치익!"); else meh(OIL.x, C.y - 220, h.snap < 0 ? "옷이 뭉쳤어요" : "옷이 얇아요"); P.push({ x: C.x - 150 + put * 100, y: C.y + rnd(-50, 50), k: rnd(0.25, 0.5), sp: rnd(0.07, 0.12), out: 0 }); put++; if (put >= 4) { st = "lasso"; sfx("whoosh"); } return; }
      if (st === "lasso" && path) { var Q = path; path = null; if (Q.length < 8) return; var inside = P.filter(function (z) { return !z.out && inPoly(z.x, z.y, Q); }); if (!inside.length) { meh(p.x, p.y - 60, "빈 건지개"); return; } sfx("basket"); inside.forEach(function (z) { var k = z.k, s = k > 0.78 && k < 1.02 ? 1 : k > 0.6 && k < 1.12 ? 0.7 : 0.4; z.out = 1; outN++; m.qs.push(s); K.word(s === 1 ? "바삭!" : k < 0.78 ? "덜 익었어요" : "탔어요", z.x, z.y - 70, s === 1 ? "#ffd95a" : "#fff", 0.7); }); if (outN >= 4) { st = "glaze"; sfx("whoosh"); } return; }
      if (flick) { var L = Math.abs(flick.y - flick.y0); flick = null; if (L < 30) return; strokes++; if (L > 200) { breaks++; meh(C.x, C.y - 230, "실이 끊겼어요"); } else { coat = Math.min(1, coat + 0.13); sfx("rub", 0.5); K.buzz(5); } if (strokes >= 8) { m.qs.push(clamp(coat + 0.05 - breaks * 0.08, 0.4, 1)); end(m, X, "gang", "옷이 뭉쳤거나 덜 익었거나 소스 실이 끊겼어요"); } }
    };
    m.update = function (dt) {
      m.clk += dt;
      if (st === "batter" && held && held.lift) { held.th = Math.max(0, held.th - dt * 0.75); if (held.th <= 0.12 && held.snap < 0) { held.snap = 0; sfx("tap", 0.5); K.word("톡 끊겼어요", held.x, held.y - 70, "#fff", 0.6); } else if (held.snap >= 0) held.snap += dt; }
      if (st === "lasso") P.forEach(function (z) { if (z.out) return; z.k += dt * z.sp; if (z.k > 1.3) { z.out = 1; outN++; m.qs.push(0.35); meh(z.x, z.y - 70, "까맣게!"); if (outN >= 4) st = "glaze"; } });
      if (st === "glaze" && !added) { sauce += dt * 0.16; if (sauce > 1.15) { m.qs.push(0.4); added = true; meh(C.x, C.y - 230, "소스가 졸았어요"); } }
    };
    m.win = function () { m.qs = [1]; end(m, X, "gang", ""); };
    m.peek = function () { return { st: st, held: held, P: P, sauce: sauce, added: added, BW: BW, OIL: OIL }; };      // 시험용(tests/v097/hands.js)
    m.hint = function () { return st === "batter" ? (held && held.lift ? (held.snap >= 0 ? "끊겼어요! 오른쪽 기름에 넣어요" : "반죽 실이 가늘어져 끊어질 때까지 기다려요") : "고기를 잡아 반죽 그릇에서 위로 들어 올려요") + " (" + put + " / 4)" : st === "lasso" ? "노릇한 고기만 손가락으로 빙 둘러 건져요 (" + outN + " / 4)" : !added ? "꿀 소스 거품이 잘아지고 촘촘해지면 톡!" : "위아래로 짧게 툭툭 끌어 소스 실을 감아요 (" + strokes + " / 8)"; };
    m.under = function (c, t) {
      if (st === "batter") { U.ell(c, BW.x, BW.y, 130, 90, "#e8e2d8", lw(1.3), INK); U.ell(c, BW.x, BW.y - 6, 110, 70, "#fff1c8"); for (var j = 0; j < 3 - put + 1 && j < 3; j++) U.ell(c, BW.x - 40 + j * 40, BW.y, 30, 24, "#f2c8a0", lw(0.8), INK); U.ell(c, OIL.x, OIL.y, 140, 100, "#5a5f6e", lw(1.3), INK); U.ell(c, OIL.x, OIL.y - 6, 120, 82, "#f0b84a"); for (var f = 0; f < put; f++) U.ell(c, OIL.x - 60 + f * 40, OIL.y, 26, 22, "#e8b070", lw(0.8), INK);
        if (held) { if (held.lift && held.snap < 0) U.line(c, [[held.x, held.y + 20], [BW.x, BW.y - 20]], lw(0.3 + held.th * 1.6), "#fff1c8"); U.ell(c, held.x, held.y, 34, 28, "#f2c8a0", lw(0.9), INK); U.ell(c, held.x, held.y + 4, 30, 24, "rgba(255,241,200,.9)"); if (held.snap >= 0 && Math.random() < 0.2) K.burst(held.x, held.y + 30, 1, "#fff1c8", 0.2, { g: 1 }); } }
      else if (st === "lasso") { U.ell(c, C.x, C.y + 20, 300, 190, "#5a5f6e", lw(1.4), INK); U.ell(c, C.x, C.y + 10, 270, 165, "#f0b84a"); P.forEach(function (z) { if (z.out) return; var up = clamp(z.k, 0, 1), y = z.y + (1 - up) * 26; U.ell(c, z.x, y, 44, 36, K.mix("#f2c8a0", "#c8742a", clamp(z.k, 0, 1)), lw(1), INK); if (z.k > 1.05) U.ell(c, z.x, y, 44, 36, "rgba(40,20,10," + clamp((z.k - 1.05) * 2, 0, 0.7) + ")"); if (Math.random() < 0.3) K.burst(z.x + rnd(-30, 30), y - 20, 1, "#fff6c8", 0.3, { g: -0.2 }); }); if (path && path.length > 1) U.line(c, path.map(function (q) { return [q.x, q.y]; }), lw(0.8), "rgba(255,255,255,.85)"); }
      else { U.ell(c, C.x, C.y + 20, 250, 160, "#3a3a44", lw(1.4), INK); U.ell(c, C.x, C.y + 10, 215, 132, K.mix("#ffd06a", "#c8742a", clamp(sauce, 0, 1))); var big = clamp(1 - sauce, 0.15, 1); for (var b = 0; b < (added ? 6 : 10 + sauce * 20); b++) { var bx = C.x + Math.cos(b * 2.4 + t) * (b * 9 % 180), by = C.y + 10 + Math.sin(b * 2.4 + t) * (b * 6 % 110); U.ell(c, bx, by, 6 + 22 * big * (0.6 + 0.4 * Math.sin(t * 5 + b)), 5 + 18 * big * (0.6 + 0.4 * Math.sin(t * 5 + b)), "rgba(255,240,180,.55)", lw(0.4), INK); }
        if (added) { c.save(); c.translate(C.x, C.y + 10); c.scale(0.8, 0.8); c.globalAlpha = 0.6 + coat * 0.4; DRAW.gang(c); c.restore(); bar(c, C.x, C.y - 230, 300, coat, 0.9, 1); } }
    };
    m.over = function (c, t) { if (st === "glaze" && added && !flick && !m.done) { K.arrow(c, C.x + 260, C.y - 20, 0, -1, t); K.arrow(c, C.x + 260, C.y + 60, 0, 1, t); } else if (st === "batter" && !held && !m.done) K.arrow(c, BW.x, BW.y - 130, 0, -1, t); };
  };

  // ── 조리 차례 (js/cook/recipes.js 의 2장 요리처럼: 손동작 → 접시 → 서빙) ──
  var R = GB.cookRecipes && GB.cookRecipes.dishes, SERVE = ["serve", "서빙", {}];
  function three(kind, name, say) { return [[kind, name, {}], ["dish", "접시에 담기", { say: say }], SERVE]; }
  if (R) Object.assign(R, {
    dish_octo_stirfry: three("s3_octo", "데치고 썰고 불쇼", "볶음을 접시로 옮겨요"),
    dish_quail_skewer: three("s3_quail", "알 까서 꿰고 돌려 튀기기", "꼬치를 접시로 옮겨요"),
    dish_clam_noodle: three("s3_noodle", "해감하고 밀어 썰기", "칼국수를 그릇으로 옮겨요"),
    dish_ember_potato: three("s3_ember", "싸고 굽고 찔러 보기", "군고구마를 접시로 옮겨요"),
    dish_potato_candy: three("s3_candy", "냄비 돌려 시럽·꿀 실·찬물 바삭", "맛탕을 접시로 옮겨요"),
    dish_goat_icecream: three("s3_cream", "펴고 과일 다져 돌돌 말기", "아이스크림을 접시로 옮겨요"),
    dish_roe_bowl: three("s3_roebowl", "가시 눕혀 알 떠서 얹기", "덮밥을 접시로 옮겨요"),
    dish_roe_risotto: three("s3_risotto", "볶고 붓고 출렁 흔들기", "리조또를 접시로 옮겨요"),
    dish_drop_jelly: three("s3_jelly", "부채질·두 층·톡 터뜨리기", "젤리를 접시로 옮겨요"),
    dish_drop_gangjeong: three("s3_gang", "반죽 실·올가미·소스 실", "강정을 접시로 옮겨요"),
  });
})();
