/* 조작 시험판 — 주소 끝에 ?lab=1 을 붙였을 때만 불러와요. 게임 본편과 저장은 안 건드려요
   대표 요리 셋을 '게이지 맞추기' 대신 재료를 직접 만지는 느낌으로 바꿔 본 것
   - 별쌀 주먹밥: 꾹 쥐고, 휙 돌리고 (모양이 눌리는 말랑한 밥)
   - 둥실 달걀 볶음밥: 웍을 잡고 위로 휙, 떨어지는 밥알을 받아 내기 (밥알 하나하나가 움직여요)
   - 무중력 국수: 반죽을 쭉 늘렸다가 접기, 1가닥 → 16가닥
   요리 하나 = { init, ptr(종류, x, y), update(dt), draw(c, t), hint(), marks() } */
(function () {
  var INK = "#43281a", A = GB.assets, W = 0, H = 0, s = 1, f = null, U = GB.sart;
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function hyp(a, b) { return Math.sqrt(a * a + b * b); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function mix(p, q, t) { t = clamp(t, 0, 1); return "rgb(" + [0, 1, 2].map(function (i) { return Math.round(lerp(p[i], q[i], t)); }).join(",") + ")"; }
  function lw(k) { return Math.max(2, s * 0.0065 * (k || 1)); }

  // ── 손맛 묶음: 잠깐 멈춤, 화면 흔들림, 튀는 조각, 튀어나오는 글자, 진동
  var fx = { stop: 0, shake: 0, bits: [], words: [], ring: [] }, sw = null;
  function buzz(ms) {      // 안드로이드는 진동, 아이폰은 스위치를 켤 때 나는 가벼운 '톡'을 빌려 써요 (안 되는 폰에서는 조용히 넘어가요)
    try { if (navigator.vibrate) { navigator.vibrate(ms || 12); return; } } catch (e) {}
    if (!sw) { sw = document.createElement("label"); sw.setAttribute("aria-hidden", "true"); sw.style.cssText = "position:fixed;left:-99px;top:0;width:1px;height:1px;opacity:0;pointer-events:none"; sw.innerHTML = '<input type="checkbox" switch tabindex="-1">'; document.body.appendChild(sw); }
    try { sw.click(); } catch (e) {}
  }
  function hit(power, ms) { fx.shake = Math.max(fx.shake, power); fx.stop = Math.max(fx.stop, ms || 0); buzz(power > 0.5 ? 26 : 12); }
  function burst(x, y, n, col, v, o) { o = o || {}; for (var i = 0; i < n; i++) { var a = o.up ? rnd(-2.6, -0.5) : rnd(0, 6.3), k = rnd(0.35, 1) * (v || 1) * s * 0.7; fx.bits.push({ x: x, y: y, vx: Math.cos(a) * k, vy: Math.sin(a) * k, r: rnd(0.005, 0.011) * s * (o.size || 1), c: Array.isArray(col) ? col[i % col.length] : col, t: rnd(0.45, 0.9), g: o.g == null ? 1 : o.g, star: o.star }); } }
  function word(txt, x, y, col, size) { fx.words.push({ s: txt, x: x, y: y, c: col || "#ffe08a", z: size || 1, t: 0 }); }
  function ring(x, y, r, col) { fx.ring.push({ x: x, y: y, r: r, c: col || "#fff6d8", t: 0 }); }
  function star(c, x, y, r, col, ink) { c.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.48 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fillStyle = col; c.fill(); if (ink) { c.strokeStyle = INK; c.lineWidth = ink; c.lineJoin = "round"; c.stroke(); } }
  function fxTick(dt) {
    fx.shake = Math.max(0, fx.shake - dt * 3.2);
    fx.bits.forEach(function (b) { b.t -= dt; b.vy += s * 1.5 * b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; }); fx.bits = fx.bits.filter(function (b) { return b.t > 0; });
    fx.words.forEach(function (w) { w.t += dt; }); fx.words = fx.words.filter(function (w) { return w.t < 0.95; });
    fx.ring.forEach(function (r) { r.t += dt * 3; }); fx.ring = fx.ring.filter(function (r) { return r.t < 1; });
  }
  function fxDraw(c) {
    fx.ring.forEach(function (r) { c.save(); c.globalAlpha = 1 - r.t; c.strokeStyle = r.c; c.lineWidth = s * 0.02 * (1 - r.t) + 1; c.beginPath(); c.arc(r.x, r.y, r.r * (0.6 + r.t * 0.8), 0, 7); c.stroke(); c.restore(); });
    fx.bits.forEach(function (b) { c.save(); c.globalAlpha = Math.min(1, b.t * 3); if (b.star) star(c, b.x, b.y, b.r * 2, b.c, 1.5); else U.ell(c, b.x, b.y, b.r, b.r, b.c, 1.4, INK); c.restore(); });
    fx.words.forEach(function (w) { var k = w.t < 0.12 ? 0.5 + w.t / 0.12 * 0.75 : 1.25 - Math.min(0.25, (w.t - 0.12) * 2); text(c, w.s, w.x, w.y - w.t * s * 0.08, s * 0.085 * w.z * k, w.c, Math.min(1, (0.95 - w.t) * 4), true); });
  }
  function text(c, q, x, y, size, col, al, title) { c.save(); c.globalAlpha = al == null ? 1 : al; c.font = GB.font(size, title ? 400 : 700, title); c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = Math.max(4, size * 0.24); c.strokeStyle = "#3a1d10"; c.strokeText(q, x, y); c.fillStyle = col || "#fff"; c.fillText(q, x, y); c.restore(); }

  // ── 무대: 가게 안 + 두꺼운 나무 조리대
  function stageBg(c, top) {
    c.fillStyle = "#3b2a33"; c.fillRect(0, 0, W, H);
    var im = A.load("room_home"); if (im.ok) { U.cover(c, im.img, 0, -H * 0.16, W, H * 1.1); c.fillStyle = "rgba(48,28,34,.38)"; c.fillRect(0, 0, W, H); }
    c.fillStyle = "#c98a55"; c.fillRect(0, top, W, H - top); c.fillStyle = "#dfa468"; c.fillRect(0, top, W, s * 0.05);
    U.line(c, [[0, top], [W, top]], lw(1.4), INK); U.line(c, [[0, top + s * 0.05], [W, top + s * 0.05]], lw(0.6), "rgba(67,40,26,.55)");
    for (var i = 1; i < 6; i++) { var y = top + s * 0.05 + (H - top) * i / 5; U.line(c, [[0, y], [W, y]], lw(0.5), "rgba(90,50,25,.35)"); for (var k = 0; k < 5; k++) { var x = ((i * 0.37 + k * 0.23) % 1) * W; U.line(c, [[x, y - (H - top) / 5], [x, y]], lw(0.5), "rgba(90,50,25,.25)"); } }
  }
  function shadow(c, x, y, a, al) { U.ell(c, x, y, a, a * 0.2, "rgba(50,22,8," + (al || 0.35) + ")"); }
  // 장갑 낀 요리사 손. (x, y) 손바닥 가운데, r 크기, rot 기울기, flip 왼손·오른손, 소매 쪽은 손목 아래
  function hand(c, x, y, r, rot, flip, grip) {
    c.save(); c.translate(x, y); c.rotate(rot || 0); c.scale(flip ? -1 : 1, 1); var L = lw(1.15);
    U.box(c, -r * 0.5, r * 0.55, r, r * 1.5, r * 0.2, "#fff6e6", L, INK); U.box(c, -r * 0.6, r * 0.5, r * 1.2, r * 0.42, r * 0.16, "#d9583f", L, INK);
    U.box(c, -r * 0.72, -r * 0.62, r * 1.44, r * 1.28, r * 0.52, "#ffd9b8", L, INK);
    c.beginPath(); c.ellipse(-r * 0.72, r * (grip ? -0.1 : 0.02), r * 0.27, r * 0.44, grip ? -0.9 : 0.5, 0, 7); c.fillStyle = "#ffd9b8"; c.fill(); c.lineWidth = L; c.strokeStyle = INK; c.stroke(); U.box(c, -r * 0.62, -r * 0.2, r * 0.4, r * 0.6, r * 0.2, "#ffd9b8");
    [-0.24, 0.1, 0.42].forEach(function (k) { U.line(c, [[r * k, -r * 0.56], [r * k, -r * (grip ? 0.05 : 0.2)]], L * 0.7, "rgba(150,80,50,.7)"); });
    c.restore();
  }

  // ═══ 1. 별쌀 주먹밥: 꾹 → 휙 → 꾹 → 휙 → 꾹 → 김 두르기 ═══
  function Rice() {
    var m = { n: 0, st: "press", p: 0, hold: false, flat: [0, 0, 0], rot: 0, want: 0, spin: 0, q: [], spr: 0, sv: 0, nori: 0, lost: 0, last: null, cue: false, drop: 0 }, grains = [], i;
    for (i = 0; i < 95; i++) grains.push({ a: i * 2.39996, d: Math.sqrt((i + 0.5) / 95) * 0.93, r: rnd(0, 6), star: Math.random() < 0.15 });
    var R, cx, cy, top, LO = 0.6, HI = 0.86;
    m.total = 4;
    m.fit = function () { top = H * 0.7; R = s * 0.215; cx = W / 2; cy = top - R * 0.72; };
    // 밥덩이 둘레: 눌린 쪽이 평평해지고 옆이 불룩해져요
    function rad(th) {      // th: 밥 기준 각도
      var r = 1.02 + 0.1 * (m.flat[0] + m.flat[1] + m.flat[2]) / 3, k, d, c1, soft = 0;
      for (k = 0; k < 3; k++) { if (m.flat[k] <= 0) continue; c1 = Math.cos(th - (-Math.PI / 2 + k * Math.PI * 2 / 3)); if (c1 > 0.05) { d = lerp(1.06, 0.64, m.flat[k]) / c1; if (d < r + 0.12) soft = Math.max(soft, r + 0.02 - d); r = Math.min(r, d); } }
      return Math.min(r, 1.16);
    }
    function live() { return m.st === "press" ? m.p : 0; }
    m.ptr = function (ty, x, y) {
      if (m.st === "press") {
        if (ty === "down" && !m.hold) { m.hold = true; m.p = 0; m.cue = false; GB.sfx.play("squish"); buzz(8); }
        else if (ty === "up" && m.hold) { m.hold = false; if (m.p < 0.2) { m.p = 0; m.sv -= 3; return; } release(); }
      } else if (m.st === "turn") {
        if (ty === "down") m.last = { x: x, t: 0 };
        else if (ty === "move" && m.last) { var d = (x - m.last.x) / R; m.spin = d / Math.max(m.last.t, 0.008); m.turn += Math.abs(d); m.rot += d * m.dir0(d); m.last = { x: x, t: 0 }; }
        else if (ty === "up") m.last = null;
      } else if (m.st === "nori") {
        if (ty === "down") m.last = { y: y };
        else if (ty === "move" && m.last) { var k = clamp((y - m.last.y) / (R * 1.7), 0, 0.2); if (k > 0) { var was = m.nori; m.nori = Math.min(1, m.nori + k); if (Math.floor(was * 8) !== Math.floor(m.nori * 8)) { GB.sfx.play("scrub"); buzz(6); } } m.last.y = y; if (m.nori >= 1) wrap(); }
        else if (ty === "up") m.last = null;
      }
    };
    m.dir0 = function () { return 1; };
    function release() {
      var p = m.p, c1 = (LO + HI) / 2, w = (HI - LO) / 2, q = p >= LO && p <= HI ? (Math.abs(p - c1) < w * 0.62 ? 1 : 0.75) : p > HI ? 0.35 : 0.45;
      GB.sfx.hum(0); m.q.push(q); m.keep = clamp(p, 0.35, 0.95); m.flat[m.side()] = Math.max(m.flat[m.side()], q >= 0.75 ? 1 : p > HI ? 1.12 : 0.62);
      m.sv = -9; m.p = 0; m.n++; ring(cx, cy, R * 1.2, q >= 0.75 ? "#ffe9a0" : "#fff");
      if (q === 1) { hit(0.6, 0.07); GB.sfx.play("perfect"); word("꾹!", cx, cy - R * 1.12, "#ffd95a", 1.25); burst(cx, cy, 16, ["#fff6da", "#ffe08a"], 0.9, { star: true }); }
      else if (q > 0.7) { hit(0.4, 0.04); GB.sfx.play("good"); word("좋아!", cx, cy - R * 1.12, "#c9f7d2"); burst(cx, cy, 8, "#fff6da", 0.7); }
      else { hit(0.25, 0); GB.sfx.play("miss"); word(p > HI ? "너무 셌어요" : "조금 약해요", cx, cy - R * 1.12, "#ffd0c8", 0.75); }
      m.st = m.n >= 3 ? "nori" : "turn"; m.up = 1; m.turn = 0; m.spin = 0; m.last = null; m.from = m.rot; m.w8 = 0.12;
    }
    m.side = function () { return (3 - (Math.round(m.want) % 3)) % 3; };      // 지금 위를 보는 면
    function wrap() { m.st = "done"; m.q.push(1); hit(0.7, 0.08); GB.sfx.play("place"); GB.sfx.play("ding"); word("착!", cx, cy - R * 1.12, "#ffd95a", 1.3); burst(cx, cy, 20, ["#fff6da", "#ffe08a", "#8fd0a0"], 1, { star: true }); m.end = 0.9; }
    m.update = function (dt) {
      if (m.last && m.last.t != null) m.last.t += dt;
      if (m.st === "press" && m.hold) {
        m.p += dt / [1.15, 0.95, 0.78][m.n]; GB.sfx.hum(150 + m.p * 330, 0.1 + m.p * 0.12);
        if (!m.cue && m.p >= LO) { m.cue = true; buzz(10); GB.sfx.play("click"); }
        if (m.p > HI && Math.random() < dt * 40) { var a = rnd(-2.9, -0.2); fx.bits.push({ x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R * 0.6, vx: Math.cos(a) * s * 0.6, vy: -s * rnd(0.2, 0.6), r: s * 0.009, c: "#fff6e2", t: 0.9, g: 1 }); m.lost++; }
        if (m.p >= 1.06) { m.hold = false; release(); }
      }
      if (m.st === "nori" && m.up > 0) { var du = Math.min(m.up, dt * 3.2); m.up -= du; m.rot += du * Math.PI / 3; }      // 뾰족한 쪽이 위로 오게
      if (m.st === "turn") {
        if (m.w8 > 0) m.w8 -= dt;
        if (!m.last && Math.abs(m.spin) > 0.4) { m.rot += m.spin * dt; m.turn += Math.abs(m.spin) * dt; m.spin *= Math.pow(0.12, dt); }
        var g = m.rot - m.from;
        if (Math.abs(g) > 1.45) { var dir = g > 0 ? 1 : -1; m.want += dir + 3; m.rot = m.from + dir * Math.PI * 2 / 3; m.st = "press"; m.sv = 4; GB.sfx.play("place"); buzz(14); ring(cx, cy, R, "#fff"); burst(cx, cy + R * 0.6, 5, "#fff6e2", 0.4); m.last = null; m.hold = false; m.p = 0; }
      }
      m.sv += (-m.spr * 260 - m.sv * 11) * dt; m.spr += m.sv * dt;      // 놓은 뒤 말랑말랑
      if (m.st === "done") { m.end -= dt; if (m.end <= 0) m.over = true; }
    };
    m.score = function () { return m.q.reduce(function (a, b) { return a + b; }, 0) / 4; };
    m.note = function () { return "꾹 3번 중 " + m.q.slice(0, 3).filter(function (q) { return q >= 0.75; }).length + "번 딱 맞음" + (m.lost ? " · 튀어나온 밥알 " + m.lost + "개" : ""); };
    m.step = function () { return m.st === "nori" ? 3 : m.st === "done" ? 4 : m.n; };
    m.hint = function () { return m.st === "press" ? (m.hold ? (m.p > HI ? "앗, 놓아요!" : m.p >= LO ? "지금! 손을 떼요" : "꾸욱…") : "꾹 누르고 있다가, 밥이 금빛이 되면 떼요") : m.st === "turn" ? "옆으로 휙 쓸어 돌려요" : m.st === "nori" ? "위에서 아래로 쓸어 김을 둘러요" : "완성!"; };
    m.draw = function (c, t) {
      stageBg(c, top); var P = live(), gold = P >= LO && P <= HI, sq = clamp(P * 0.24 - m.spr * 0.35, -0.12, 0.34), sx = 1 + sq * 0.55, sy = 1 - sq, by = top + s * 0.035, py = by - R * 0.86 * sy;
      // 도마
      shadow(c, cx, top + s * 0.1, s * 0.46, 0.3); U.box(c, cx - s * 0.42, top + s * 0.02, s * 0.84, s * 0.075, s * 0.022, "#f0cb92", lw(1.2), INK); U.line(c, [[cx - s * 0.36, top + s * 0.055], [cx + s * 0.2, top + s * 0.055]], lw(0.6), "rgba(150,95,50,.5)");
      // 뒤쪽 받치는 손
      hand(c, cx - R * 1.18 * sx, by - R * 0.42, R * 0.52, 0.5, true); hand(c, cx + R * 1.18 * sx, by - R * 0.42, R * 0.52, -0.5, false);
      if (gold) U.glow(c, cx, py, R * 2.1, "255,220,110", 0.65 + 0.2 * Math.sin(t * 30));
      c.save(); c.translate(cx + (P > HI ? Math.sin(t * 90) * s * 0.006 : 0), py); c.scale(sx, sy);
      var TW = Math.PI * 2 / 72, i, th; c.beginPath(); for (i = 0; i <= 72; i++) { th = i * TW; var r = rad(th - m.rot) * R * 0.92; i ? c.lineTo(Math.cos(th) * r, Math.sin(th) * r) : c.moveTo(Math.cos(th) * r, Math.sin(th) * r); } c.closePath();
      c.fillStyle = gold ? "#fff3c4" : "#fffaf0"; c.fill(); c.lineWidth = lw(1.7); c.strokeStyle = gold ? "#c77a12" : INK; c.lineJoin = "round"; c.stroke(); c.save(); c.clip();
      c.fillStyle = "rgba(214,170,120,.28)"; c.beginPath(); c.ellipse(R * 0.18, R * 0.62, R * 1.1, R * 0.62, 0, 0, 7); c.fill();
      grains.forEach(function (g) { var a = g.a + m.rot, q = g.d * rad(g.a) * R * 0.9, x = Math.cos(a) * q, y = Math.sin(a) * q; if (g.star) star(c, x, y, R * 0.075, "#ffe08a", lw(0.45)); else { c.save(); c.translate(x, y); c.rotate(g.r + m.rot); U.ell(c, 0, 0, R * 0.062, R * 0.036, "#ffffff", lw(0.35), "rgba(170,125,85,.75)"); c.restore(); } });
      if (m.nori > 0) { var nw = R * 0.62, y0 = -R * 0.22, y1 = lerp(-R * 0.1, R * 1.2, m.nori); c.fillStyle = "#24402f"; c.fillRect(-nw / 2, y0, nw, y1 - y0); c.lineWidth = lw(1); c.strokeStyle = "#13241a"; c.strokeRect(-nw / 2, y0, nw, y1 - y0); for (i = 0; i < 5; i++) if (y0 + (i + 0.5) * R * 0.27 < y1) U.line(c, [[-nw * 0.36, y0 + (i + 0.5) * R * 0.27], [nw * (0.1 + (i % 3) * 0.1), y0 + (i + 0.5) * R * 0.27]], lw(0.4), "rgba(140,190,150,.45)"); }
      c.restore(); c.restore();
      if (m.st === "nori" && m.nori < 0.05) { var ny = py - R * 1.25 + Math.sin(t * 5) * s * 0.01; U.box(c, cx - R * 0.31, ny - R * 0.36, R * 0.62, R * 0.36, 3, "#24402f", lw(1), "#13241a"); arrow(c, cx + R * 1.35, py - R * 0.7, 0, 1, t); }
      // 위에서 누르는 손
      var hy = py - R * (m.st === "press" ? (m.hold ? rad(-Math.PI / 2 - m.rot) * 0.92 * sy + 0.34 : 1.5 + 0.05 * Math.sin(t * 4)) : 2.6); m.hy = m.hy == null ? hy : lerp(m.hy, hy, 0.35);
      c.save(); c.translate(cx, m.hy); c.rotate(Math.PI); hand(c, 0, 0, R * 0.56, 0, false); c.restore();
      if (m.st === "turn") { arrow(c, cx - R * 1.9, py - R * 0.95, 1, 0, t); }
    };
    m.fit(); return m;
  }
  function arrow(c, x, y, dx, dy, t) {      // 쓸어야 할 쪽으로 흐르는 화살표
    var k = (t * 1.3) % 1, L = s * 0.2, a = Math.sin(k * Math.PI); x += dx * L * k; y += dy * L * k; c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(Math.atan2(dy, dx));
    [[lw(5), INK], [lw(2.6), "#fff6d8"]].forEach(function (q) { U.line(c, [[-s * 0.07, 0], [s * 0.05, 0]], q[0], q[1]); U.line(c, [[s * 0.012, -s * 0.034], [s * 0.05, 0], [s * 0.012, s * 0.034]], q[0], q[1]); }); c.restore();
  }

  // ═══ 2. 둥실 달걀 볶음밥: 웍을 잡고 위로 휙, 떨어지는 밥을 받기 × 3 ═══
  function Wok() {
    var m = { n: 0, x: 0, y: 0, vx: 0, vy: 0, held: false, tx: 0, ty: 0, heat: 1, air: false, peak: 0, lost: 0, q: [], siz: 0, total: 3, t: 0, ang: 0 }, P = [], R, top, rest, Rw, MAX = 64;
    var HI = [0.14, 0.19, 0.24], WIND = [0.1, 0.2, 0.27];      // 던질 때마다 더 높이, 밥은 옆으로 더 흘러가요
    function rimY() { return m.y - Rw * 0.52; }
    m.fit = function () { top = H * 0.78; s = Math.min(H, W * 0.72); Rw = s * 0.27; R = s * 0.0125; rest = top - s * 0.055; if (!P.length) { m.x = m.tx = W / 2; m.y = m.ty = rest; for (var i = 0; i < MAX; i++) { var k = i < 44 ? 0 : i < 56 ? 1 : 2; P.push({ k: k, x: W / 2 + rnd(-0.6, 0.6) * Rw, y: m.y - Rw * 0.25 - rnd(0, 0.35) * Rw, vx: 0, vy: 0, in: true, c: 0, r: R * (k === 1 ? 1.7 : k === 2 ? 0.95 : 1), a: rnd(0, 6), va: 0 }); } } };
    m.ptr = function (ty, x, y) {
      if (ty === "down") { m.held = true; m.gx = m.x - x; m.gy = m.y - y; m.tx = m.x; m.ty = m.y; if (hyp(x - m.x, y - m.y) > Rw * 2.2) { m.gx *= 0.5; } buzz(6); }
      else if (ty === "move" && m.held) { m.tx = clamp(x + m.gx, Rw * 0.9 + f.l, W - Rw * 0.9 - f.r); m.ty = clamp(y + m.gy, H * 0.36, rest); }
      else if (ty === "up") m.held = false;
    };
    function sub(dt) {
      var g = s * 1.12, ox = m.x, oy = m.y, i, j, p, q;
      if (!m.held) { m.ty = lerp(m.ty, rest, 1 - Math.pow(0.02, dt)); }
      var k = 1 - Math.pow(0.0000001, dt); m.x = lerp(m.x, m.tx, k); m.y = lerp(m.y, m.ty, k); m.vx = (m.x - ox) / dt; m.vy = (m.y - oy) / dt;
      var Cx = m.x, Cy = m.y - Rw, ry = rimY(), hw = Rw * 0.86;
      for (i = 0; i < P.length; i++) {
        p = P[i]; if (p.gone) continue;
        var gg = p.k === 1 ? g * 0.72 : g; p.vy += gg * dt; p.vx *= Math.pow(0.75, dt); p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; p.touch = false;
        var dx = p.x - Cx, dy = p.y - Cy, d = hyp(dx, dy) || 1, lim = Rw - p.r;
        if (p.in) {
          if (p.y < ry - p.r * 1.5) p.in = false;
          else if (d > lim && p.y > ry - p.r * 2) { var nx = dx / d, ny = dy / d; p.x = Cx + nx * lim; p.y = Cy + ny * lim; var rx = p.vx - m.vx, rv = p.vy - m.vy, vn = rx * nx + rv * ny; if (vn > 0) { rx -= vn * 1.12 * nx; rv -= vn * 1.12 * ny; } var fr = Math.pow(0.12, dt); rx *= fr; rv *= fr; p.vx = m.vx + rx; p.vy = Math.max(m.vy + rv, -s * 1.12); p.touch = true; p.va = rx / p.r * 0.4; }
        } else if (p.y > ry - p.r && Math.abs(dx) < hw && p.vy > m.vy - s * 0.1 && p.y < ry + Rw * 0.3) { p.in = true; m.got = (m.got || 0) + 1; }
        else if (p.y > top + s * 0.03 + (i % 7) * s * 0.012) { p.gone = true; p.y = top + s * 0.03 + (i % 7) * s * 0.012; m.lost++; GB.sfx.play("tap"); burst(p.x, p.y, 2, "#fff6e2", 0.25, { up: true }); }
        if (p.x < p.r || p.x > W - p.r) { p.vx *= -0.4; p.x = clamp(p.x, p.r, W - p.r); }
      }
      for (i = 0; i < P.length; i++) { p = P[i]; if (p.gone) continue; for (j = i + 1; j < P.length; j++) { q = P[j]; if (q.gone || p.in !== q.in) continue; var ex = q.x - p.x, ey = q.y - p.y, rr = p.r + q.r; if (ex > rr || ex < -rr || ey > rr || ey < -rr) continue; var e2 = ex * ex + ey * ey; if (e2 >= rr * rr || e2 < 1e-6) continue; var e = Math.sqrt(e2), o = (rr - e) * 0.45 / e; ex *= o; ey *= o; p.x -= ex; p.y -= ey; q.x += ex; q.y += ey; if (p.in) { var mvx = (p.vx + q.vx) / 2, mvy = (p.vy + q.vy) / 2; p.vx = lerp(p.vx, mvx, 0.12); q.vx = lerp(q.vx, mvx, 0.12); p.vy = lerp(p.vy, mvy, 0.12); q.vy = lerp(q.vy, mvy, 0.12); } } }
    }
    m.update = function (dt) {
      m.t += dt; for (var z = 0; z < 4; z++) sub(dt / 4);
      m.heat = lerp(m.heat, clamp(1 - (rest - m.y) / (s * 0.16), 0, 1), 1 - Math.pow(0.01, dt)); m.siz -= dt;
      m.ang = lerp(m.ang, clamp((m.tx - m.x) / s * 1.2, -0.25, 0.25), 0.2);
      if (m.heat > 0.4 && m.siz <= 0) { GB.sfx.play("sizzle", 0.6 + m.heat * 0.4); m.siz = 0.34; }
      var ry = rimY(), al = 0, up = 0, sum = 0, mx = 0;
      P.forEach(function (p) { if (p.gone) return; al++; if (p.touch) p.c += dt * m.heat * (p.k === 1 ? 0.07 : 0.095); else if (p.in) p.c += dt * m.heat * 0.022; if (!p.in) { up++; } sum += p.y; mx = Math.max(mx, rest - Rw * 0.52 - p.y); });
      m.alive = al; var avgH = rest - Rw * 0.52 - sum / Math.max(1, al), line = s * HI[Math.min(m.n, 2)]; m.line = line; m.avgH = avgH;
      if (!m.air && up > al * 0.55 && m.vy < s * 0.2) { m.air = true; m.over1 = false; m.lost0 = m.lost; m.got = 0; m.dir = m.dir ? -m.dir : Math.random() < 0.5 ? 1 : -1; if (m.x > W * 0.62) m.dir = -1; if (m.x < W * 0.38) m.dir = 1; m.blow = 0.3; GB.sfx.play("flip"); buzz(14); }
      if (m.blow > 0) { m.blow -= dt; var wd = m.dir * s * WIND[Math.min(m.n, 2)] * dt / 0.3; P.forEach(function (p, i) { if (!p.in && !p.gone) p.vx += wd * (0.75 + (i % 6) * 0.1); }); }      // 환풍구 바람
      if (m.air) {
        if (!m.over1 && avgH > line * 0.8) { m.over1 = true; GB.sfx.play("whiff"); word("휙!", m.x, ry - s * 0.3, "#bfeaff", 1); }
        if (up < al * 0.12) {
          m.air = false; var fell = m.lost - m.lost0;
          if (m.over1) { var q = fell === 0 ? 1 : fell <= 4 ? 0.8 : fell <= 12 ? 0.5 : 0.2; m.q.push(q); m.n++; hit(q > 0.7 ? 0.6 : 0.3, q > 0.7 ? 0.05 : 0); GB.sfx.play("place"); GB.sfx.play(q === 1 ? "perfect" : q > 0.7 ? "good" : "miss"); word(q === 1 ? "착! 다 받았다" : fell + "알 흘렸어요", m.x, ry - s * 0.17, q === 1 ? "#ffd95a" : q > 0.7 ? "#c9f7d2" : "#ffd0c8", q === 1 ? 1.05 : 0.8); if (q === 1) burst(m.x, ry, 14, ["#ffe08a", "#fff6da"], 0.8, { star: true, up: true }); if (m.n >= 3) m.end = 1.1; }
          else { word("더 높이!", m.x, ry - s * 0.15, "#fff", 0.8); }
        }
      }
      if (m.end != null) { m.end -= dt; if (m.end <= 0) m.over = true; }
      if (al < MAX * 0.25 && m.end == null) m.end = 0.8;
      if (m.t > 45) m.over = true;
      m.brown = P.reduce(function (a, p) { return a + (p.gone ? 0 : p.c); }, 0) / Math.max(1, al); m.burnt = P.filter(function (p) { return !p.gone && p.c > 1.15; }).length;
      if (m.burnt > 6 && !m.warn) { m.warn = 1; word("눌어붙어요! 던져요", m.x, ry - s * 0.12, "#ffb09a", 0.75); GB.sfx.play("miss"); }
    };
    m.score = function () { var k = (MAX - m.lost) / MAX, b = 1 - m.burnt / MAX * 2; return clamp((m.n / 3) * (0.55 * k * k + 0.3 * (m.q.reduce(function (a, q) { return a + q; }, 0) / 3) + 0.15 * b) , 0, 1); };
    m.note = function () { return "받아 낸 밥 " + Math.round((MAX - m.lost) / MAX * 100) + "%" + (m.burnt ? " · 탄 밥알 " + m.burnt + "개" : m.lost < 5 ? " · 고슬고슬하게 볶음" : " · 바닥에 " + m.lost + "알"); };
    m.step = function () { return m.n; };
    m.hint = function () { return m.end != null ? "완성!" : m.air ? (m.dir > 0 ? "오른쪽으로 흘러가요! 밑에서 받아요" : "왼쪽으로 흘러가요! 밑에서 받아요") : m.n === 0 && m.t < 6 ? "웍을 잡고 위로 휙! 밥이 점선을 넘게" : "한 번 더 휙! 이번엔 더 높이"; };
    function flame(c, x, y, h, t, i) { [["#ff8a3a", 1], ["#ffd45a", 0.6], ["#8fd8ff", 0.28]].forEach(function (q) { var k = h * q[1] * (0.85 + 0.2 * Math.sin(t * 17 + i * 2.1)), w = s * 0.022 * (0.6 + q[1] * 0.5); c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x - w * 1.1, y - k * 0.5, x + Math.sin(t * 13 + i) * w * 0.6, y - k); c.quadraticCurveTo(x + w * 1.1, y - k * 0.5, x + w, y); c.closePath(); c.fillStyle = q[0]; c.fill(); if (q[1] === 1) { c.lineWidth = lw(0.7); c.strokeStyle = INK; c.stroke(); } }); }
    m.draw = function (c, t) {
      stageBg(c, top); var x = m.x, y = m.y, a0 = Math.PI * 0.5 - 1.03, a1 = Math.PI * 0.5 + 1.03, i;
      // 높이 점선
      if (m.end == null) { var ly = rest - Rw * 0.52 - m.line, ok = m.air && m.over1; c.save(); c.setLineDash([s * 0.02, s * 0.018]); c.lineWidth = lw(1.3); c.strokeStyle = ok ? "#ffd95a" : "rgba(255,255,255,.85)"; c.beginPath(); c.moveTo(W * 0.22, ly); c.lineTo(W * 0.78, ly); c.stroke(); c.restore(); }
      // 화구와 불
      shadow(c, W / 2, top + s * 0.09, s * 0.34, 0.3); U.box(c, W / 2 - s * 0.25, top + s * 0.035, s * 0.5, s * 0.06, s * 0.02, "#59627a", lw(1.2), INK); U.box(c, W / 2 - s * 0.17, top + s * 0.012, s * 0.34, s * 0.03, s * 0.012, "#30364a", lw(1), INK);
      for (i = 0; i < 7; i++) flame(c, W / 2 + (i - 3) * s * 0.042, top + s * 0.014, s * (0.03 + 0.05 * (0.35 + 0.65 * (1 - m.heat)) * (1 - Math.abs(i - 3) * 0.12)), t, i);
      // 웍: 안쪽 → 재료 → 몸통
      c.save(); c.translate(x, y); c.rotate(m.ang); c.translate(-x, -y);
      var hx = x + Rw * 0.86, hy = rimY() + s * 0.006; c.save(); c.translate(hx, hy); c.rotate(-0.22); U.box(c, -s * 0.01, -s * 0.018, s * 0.2, s * 0.036, s * 0.016, "#9a5f38", lw(1.2), INK); hand(c, s * 0.17, -s * 0.004, s * 0.058, -1.3, false, true); c.restore();
      c.beginPath(); c.ellipse(x, rimY(), Rw * 0.86, Rw * 0.15, 0, 0, 7); c.fillStyle = "#3a4056"; c.fill(); c.lineWidth = lw(1.2); c.strokeStyle = INK; c.stroke();
      c.beginPath(); c.arc(x, y - Rw, Rw, a0, a1); c.closePath(); c.fillStyle = mix([58, 64, 86], [110, 62, 50], m.heat * 0.6); c.fill(); c.restore();
      var rc = function (p) { return p.c < 0.75 ? mix([255, 250, 238], [240, 190, 105], p.c / 0.75) : mix([240, 190, 105], [92, 52, 30], (p.c - 0.75) / 0.6); };
      P.forEach(function (p) { c.save(); c.translate(p.x, p.y); c.rotate(p.a); var L = lw(0.42); if (p.k === 1) { c.beginPath(); c.moveTo(-p.r, -p.r * 0.3); c.quadraticCurveTo(-p.r * 0.2, -p.r * 1.1, p.r, -p.r * 0.35); c.quadraticCurveTo(p.r * 0.9, p.r * 0.9, -p.r * 0.2, p.r * 0.75); c.closePath(); c.fillStyle = mix([255, 222, 92], [170, 100, 40], (p.c - 0.6) / 0.8); c.fill(); c.lineWidth = L; c.strokeStyle = INK; c.stroke(); } else if (p.k === 2) U.ell(c, 0, 0, p.r, p.r, mix([125, 200, 92], [80, 90, 40], (p.c - 0.6) / 0.8), L, INK); else U.ell(c, 0, 0, p.r * 1.22, p.r * 0.72, rc(p), L, "rgba(110,65,35,.95)"); c.restore(); });
      c.save(); c.translate(x, y); c.rotate(m.ang); c.translate(-x, -y); c.beginPath(); c.arc(x, y - Rw, Rw * 1.0, a0, a1); c.arc(x, y - Rw, Rw * 1.09, a1, a0, true); c.closePath(); c.fillStyle = mix([72, 80, 106], [214, 96, 52], m.heat * 0.45); c.fill(); c.lineWidth = lw(1.5); c.strokeStyle = INK; c.lineJoin = "round"; c.stroke();
      c.beginPath(); c.arc(x, y - Rw, Rw * 1.045, Math.PI * 0.58, Math.PI * 0.74); c.lineWidth = lw(1.3); c.strokeStyle = "rgba(255,255,255,.4)"; c.lineCap = "round"; c.stroke(); c.restore();
      if (m.heat > 0.5 && !m.air) for (i = 0; i < 3; i++) { var k = (t * 0.7 + i / 3) % 1; c.save(); c.globalAlpha = (1 - k) * 0.4; U.ell(c, x + (i - 1) * Rw * 0.4 + Math.sin(t * 2 + i) * 6, rimY() - s * (0.05 + k * 0.16), s * (0.015 + k * 0.025), s * (0.015 + k * 0.025), "#fff"); c.restore(); }
      if (!m.held && !m.air && m.end == null && m.n === 0) arrow(c, x - Rw * 1.35, y - s * 0.02, 0, -1, t);
    };
    m._P = P; m.fit(); return m;
  }

  // ═══ 3. 무중력 국수: 쭉 늘렸다가 접기 1 → 2 → 4 → 8 → 16, 마지막에 탕! ═══
  function Noodle() {
    var m = { k: 0, e: 0.12, held: false, ready: false, strain: 0, snap: 0, st: "pull", fold: 0, ve: 0, lift: 0, total: 5, t: 0, wob: 0, vw: 0, flour: [], q: [], bad: false }, lx, y0, span, rx, ry, top, ZA = 0.72, ZB = 0.9;
    m.fit = function () { top = H * 0.78; lx = W * 0.2; y0 = H * 0.5; span = W * 0.62; rx = lx + span * m.e; ry = y0; if (!m.flour.length) for (var i = 0; i < 26; i++) m.flour.push({ x: rnd(0, 1), y: rnd(0.15, 0.8), r: rnd(0.003, 0.008), p: rnd(0, 6) }); };
    function vmax() { return [3.4, 2.9, 2.4, 2.0][Math.min(m.k, 3)]; }
    m.ptr = function (ty, x, y) {
      if (m.st === "pull") {
        if (ty === "down") { if (hyp(x - rx, y - ry) < s * 0.24) { m.held = true; m.gx = rx - x; m.gy = ry - y; buzz(6); GB.sfx.play("squish"); } else word("반죽 끝을 잡아요", rx, ry - s * 0.14, "#fff", 0.6); m.tx = rx; m.tyy = ry; }
        else if (ty === "move" && m.held) { m.tx = x + m.gx; m.tyy = clamp(y + m.gy, H * 0.3, H * 0.68); }
        else if (ty === "up") m.held = false;
      } else if (m.st === "slam") {
        if (ty === "down") m.sy = y; else if (ty === "move" && m.sy != null) { m.lift = clamp((m.sy - y) / s, -0.2, 0.28); if (y - m.sy > s * 0.1) slam(); else if (m.lift > 0.02) m.sy = Math.max(m.sy, y); }
        else if (ty === "up") m.sy = null;
      }
    };
    function fold() {
      m.k++; m.ready = false; m.strain = 0; m.fold = 1; m.vw = 14; m.q.push(m.bad ? 0.55 : 1); hit(m.bad ? 0.3 : 0.55, 0.05); GB.sfx.play("place"); GB.sfx.play(m.bad ? "good" : "perfect"); word(Math.pow(2, m.k) + "가닥!", lx + span * 0.28, y0 - s * 0.24, m.bad ? "#c9f7d2" : "#ffd95a", 0.9 + m.k * 0.1); burst(lx + s * 0.06, y0, 10 + m.k * 3, ["#fff6e2", "#ffffff"], 0.6, { g: 0.15 }); m.bad = false;
      if (m.k >= 4) { m.st = "slam"; m.held = false; GB.sfx.hum(0); }
    }
    function snap() { m.snap++; m.bad = true; m.strain = 0; m.ready = false; m.held = false; m.vw = 22; hit(0.45, 0.04); GB.sfx.hum(0); GB.sfx.play("crack"); word("툭! 한 가닥 끊어졌어요", (lx + rx) / 2, y0 - s * 0.2, "#ffd0c8", 0.7); burst((lx + rx) / 2, y0, 10, "#ffeec6", 0.7, { g: 0.2 }); }
    function slam() { m.st = "done"; m.lift = 0; hit(1, 0.1); GB.sfx.play("bighit"); GB.sfx.play("perfect"); buzz(30); word("탕!", W / 2, y0 - s * 0.1, "#ffd95a", 1.7); burst(W / 2, top, 44, ["#ffffff", "#fff3dc"], 1.5, { up: true, g: 0.5, size: 1.4 }); m.q.push(1); m.end = 1.1; m.sl = 0; }
    m.update = function (dt) {
      m.t += dt; m.fold = Math.max(0, m.fold - dt * 4); m.vw += (-m.wob * 300 - m.vw * 7) * dt; m.wob += m.vw * dt;
      var e0 = m.e;
      if (m.st === "pull") {
        if (m.held) { rx += (m.tx - rx) * (1 - Math.pow(0.00001, dt)); ry += (m.tyy - ry) * (1 - Math.pow(0.0001, dt)); } else { ry = lerp(ry, y0 + Math.sin(m.t * 1.6) * s * 0.012, 0.08); if (!m.ready) rx = lerp(rx, lx + span * Math.min(m.e, 0.24), 0.05); }
        rx = clamp(rx, lx + span * 0.06, lx + span * 1.04); m.e = (rx - lx) / span; m.ve = lerp(m.ve, (m.e - e0) / Math.max(dt, 0.004), 0.35);
        var ten = clamp((m.e - 0.25) / 0.6, 0, 1.2), fast = m.ve > vmax() && m.e > 0.3;
        if (m.held && m.e > 0.28) GB.sfx.hum(130 + ten * 260 + m.k * 40, 0.05 + ten * 0.1); else GB.sfx.hum(0);
        if (fast) { m.strain += dt * 7; m.hot = 1; } else if (m.e > ZB) { m.strain += dt * (0.9 + (m.e - ZB) * 14); m.hot = 1; } else m.strain = Math.max(0, m.strain - dt * 1.2);
        if (m.strain >= 1) { snap(); return; }
        if (!m.ready && m.e >= ZA && !fast) { m.ready = true; m.vw = 9; GB.sfx.play("click"); buzz(14); ring(rx, ry, s * 0.09, "#ffe9a0"); word("쭉!", (lx + rx) / 2, y0 - s * 0.17, "#bfeaff", 0.9); }
        if (m.ready && m.e < 0.26) fold();
      } else if (m.st === "slam") { rx = lerp(rx, lx + span * 0.8, 0.12); ry = lerp(ry, y0, 0.1); m.e = (rx - lx) / span; }
      else { m.sl = Math.min(1, (m.sl || 0) + dt * 9); m.end -= dt; if (m.end <= 0) m.over = true; }
      m.hot = Math.max(0, (m.hot || 0) - dt * 3); if (m.t > 60) m.over = true;
    };
    m.score = function () { return m.k >= 4 ? clamp(1 - m.snap * 0.2, 0.2, 1) : 0.3; };
    m.note = function () { return Math.pow(2, m.k) + "가닥" + (m.snap ? " · 끊어짐 " + m.snap + "번" : " · 한 번도 안 끊어짐"); };
    m.step = function () { return m.st === "done" ? 5 : m.k; };
    m.hint = function () { return m.st === "slam" ? "아래로 휙! 조리대에 내리쳐요" : m.st === "done" ? "완성!" : m.ready ? "이제 왼손으로 가져와 접어요" : m.held && m.strain > 0.25 ? "살살! 끊어지겠어요" : m.k === 0 ? "반죽 끝을 잡고 오른쪽으로 쭉" : "다시 쭉, 이번엔 더 살살"; };
    m.draw = function (c, t) {
      stageBg(c, top); var n = Math.pow(2, m.k), i, dy = m.st === "done" ? lerp(0, top - y0 + s * 0.04, m.sl) : -m.lift * s;
      m.flour.forEach(function (q) { c.save(); c.globalAlpha = 0.55; U.ell(c, (q.x * W + t * 9 * (1 + q.r * 90)) % W, q.y * H + Math.sin(t + q.p) * 9, q.r * s, q.r * s, "#fff8ea"); c.restore(); });
      shadow(c, W / 2, top + s * 0.075, span * 0.55, 0.2 + 0.15 * (m.sl || 0)); U.box(c, W / 2 - span * 0.6, top + s * 0.03, span * 1.2, s * 0.05, s * 0.015, "#f0cb92", lw(1.2), INK);
      // 늘릴 자리 표시: 둥근 과녁
      if (m.st === "pull") { var zx = m.ready ? lx + span * 0.16 : lx + span * (ZA + ZB) / 2, pu = 1 + 0.08 * Math.sin(t * 6); c.save(); c.setLineDash([s * 0.016, s * 0.014]); c.lineWidth = lw(1.4); c.strokeStyle = m.ready ? "#ffd95a" : "#fff"; c.beginPath(); c.ellipse(zx, y0, span * (ZB - ZA) / 2 * pu, s * 0.13 * pu, 0, 0, 7); c.stroke(); c.restore(); if (!m.held) arrow(c, m.ready ? rx - s * 0.16 : rx + s * 0.13, y0 + s * 0.17, m.ready ? -1 : 1, 0, t); }
      // 가닥: 굵은 반죽 → 가는 국수. 무중력이라 느슨하면 위로 둥실
      var Lx = lx + s * 0.03, Rx = rx - s * 0.03, slack = clamp(1 - (m.e - 0.1) / 0.62, 0, 1), th = s * 0.085 * Math.pow(n, -0.62) * (1.25 - 0.62 * clamp(m.e, 0, 1)), gap = Math.min(s * 0.2, th * 1.25 * n) / Math.max(1, n - 1 || 1);
      var red = clamp(m.strain, 0, 1), col = mix([255, 240, 200], [255, 130, 100], red), pts = [];
      for (i = 0; i < n; i++) { var o = (i - (n - 1) / 2) * gap, amp = slack * s * (0.09 + 0.012 * (i % 5)) + m.wob * s * 0.05 * (i % 2 ? 1 : -1), a = [], z; for (z = 0; z <= 16; z++) { var u = z / 16, bow = Math.sin(u * Math.PI); a.push([lerp(Lx, Rx, u), lerp(y0, ry, u) + dy + o * (0.45 + 0.55 * bow) - amp * bow + Math.sin(t * 2.2 + i * 0.7 + u * 7) * s * 0.012 * bow * (0.3 + slack) + (red > 0.2 ? Math.sin(t * 70 + i) * s * 0.004 * bow : 0)]); } pts.push(a); }
      pts.forEach(function (a) { U.line(c, a, th + lw(1.6), INK); U.line(c, a, th, col); if (th > s * 0.014) U.line(c, a.map(function (q) { return [q[0], q[1] - th * 0.24]; }), th * 0.2, "rgba(255,255,255,.75)"); });
      if (m.ready && m.st === "pull") U.glow(c, rx, ry, s * 0.16, "255,225,130", 0.6);
      if (m.k > 0 && m.st === "pull") { }
      // 두 손과 뭉친 끝
      U.ell(c, lx, y0 + dy, s * 0.055, s * 0.065, col, lw(1.3), INK); U.ell(c, rx, ry + dy, s * 0.05, s * 0.06, col, lw(1.3), INK);
      hand(c, lx - s * 0.035, y0 + dy, s * 0.075, 1.35, true, true); hand(c, rx + s * 0.035, ry + dy, s * 0.075, -1.35, false, true);
      if (m.st === "slam") arrow(c, W / 2, y0 + s * 0.1, 0, 1, t);
    };
    m.fit(); return m;
  }

  // ── 차림표와 진행 ─────────────────────────
  var LIST = [
    { id: "dish_star_riceball", name: "별쌀 주먹밥", how: "꾹 쥐고, 휙 돌리기", lv: "쉬움", make: Rice },
    { id: "dish_float_friedrice", name: "둥실 달걀 볶음밥", how: "웍을 휙 던져 밥 받아 내기", lv: "보통", make: Wok },
    { id: "dish_gravity_noodle", name: "무중력 국수", how: "쭉 늘리고 접기, 16가닥까지", lv: "어려움", make: Noodle },
  ];
  // 21가지 조작안: [요리, 손동작, 실수하면]
  var PLAN = [
    ["첫 가게 요리"], ["별쌀 주먹밥", "꾹 쥐고 휙 돌리기 (시험판)", "너무 세면 밥알이 튀어요"], ["둥실 달걀 볶음밥", "웍을 던져 밥 받아 내기 (시험판)", "못 받은 밥알은 바닥으로"], ["튜브 우유 수프", "튜브를 돌돌 말아 짜고, 젓가락 끝으로 우유 그림", "확 짜면 넘쳐요"], ["무중력 오믈렛", "두둥실 뜨는 달걀물을 저어 모으고, 팬을 톡톡 쳐서 말기", "늦으면 찢어져요"], ["성운꿀 토스트", "손을 높이 들수록 가늘어지는 꿀 줄기로 칸 채우기", "낮으면 뭉쳐요"], ["정거장 정식", "박자에 맞춰 세 칸에 번갈아 담기", "박자를 놓치면 국이 넘쳐요"],
    ["사냥 재료 요리"], ["무중력 국수", "늘리고 접기 (시험판)", "급하면 끊어져요"], ["매운 이끼 비빔밥", "두 손가락으로 숟가락 둘을 벌렸다 모아 비비기", "한쪽만 비비면 맨밥이 남아요"], ["자갈 감자 크로켓", "빵가루 언덕에서 눈덩이처럼 굴려 키우기", "세게 굴리면 데굴데굴 떨어져요"], ["별똥별 만두", "귀퉁이를 끌어 가운데로 모아 주름 잡기", "속을 많이 넣으면 터져요"], ["녹슨 달팽이 버터구이", "팬을 기울여 고인 버터를 떠서 끼얹기", "늦으면 버터가 타요"], ["배관쥐 나선 꼬치", "왼손으로 꼬치를 돌리고 오른손으로 양념 붓 대기", "멈추면 양념이 한쪽만"],
    ["종족 요리"], ["자갈 튀김", "뜰채로 건져 탁탁 털고 다시 넣기", "안 털면 눅눅해요"], ["정동석 빵", "망치로 금을 이어 두드려 쩍 가르기", "엉뚱한 데를 치면 결정이 깨져요"], ["용암 스튜", "부풀 때 뚜껑을 열고 가라앉으면 덮기", "참으면 뚜껑이 날아가요"], ["운석 갑각 소금구이", "소금을 손바닥으로 토닥여 산처럼 쌓고, 구운 뒤 깨기", "얇은 데로 김이 새요"], ["달빛 젤리 푸딩", "찰랑임이 멎는 순간 접시째 뒤집기", "출렁일 때 뒤집으면 무너져요"], ["구름 솜사탕", "날아다니는 설탕 실을 막대로 휘감아 잡기", "느리면 굳어 떨어져요"], ["결정 과일 타르트", "반짝이는 결을 따라 한 번에 휙 베기", "결을 벗어나면 금이 가요"], ["성운꿀 결정 빙수", "얼음을 갈면서 그릇을 움직여 산 쌓기", "한쪽에 쌓이면 무너져요"],
    ["특선"], ["철갑 대왕게 통찜", "다리를 잡고 비틀어 뽑기, 마지막은 큰 뚜껑 들어 올리기", "서두르면 집게에 물려요"],
  ];
  var g = null, cur = null, time = 0, shown = false;
  function css() {
    var st = document.createElement("style");
    st.textContent = "#hud{display:none!important}.lab-t{left:var(--tlx);right:var(--r);top:var(--t);text-align:center;color:#fff;font-family:var(--font-title);font-size:max(24px,calc(34px*var(--u)));text-shadow:0 3px 0 #3a1d10,0 0 12px rgba(0,0,0,.6);pointer-events:none}.lab-t small{display:block;font-family:var(--font-body);font-weight:700;font-size:max(15px,calc(17px*var(--u)));margin-top:4px;text-shadow:0 1px 4px #000,0 0 3px #000}" +
      ".lab-c{left:max(var(--l),var(--tlx));right:max(var(--r),var(--brx));top:calc(var(--t) + 96px*var(--u));bottom:calc(var(--b) + 78px*var(--u));display:flex;gap:calc(16px*var(--u));justify-content:center;align-items:center}" +
      ".lab-c button{flex:1 1 0;max-width:300px;height:min(100%,340px);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(7px*var(--u));padding:10px;background:var(--cream);border:3.5px solid var(--ink);border-radius:24px;box-shadow:0 6px 0 #8a5b38,0 14px 26px rgba(10,8,30,.4);color:var(--text);transition:transform .15s var(--ease-soft)}.lab-c button:active{transform:translateY(4px)}" +
      ".lab-c img{height:46%;max-width:86%;object-fit:contain}.lab-c b{font-family:var(--font-title);font-weight:400;font-size:max(18px,calc(24px*var(--u)))}.lab-c span{font-size:max(14px,calc(16px*var(--u)));font-weight:700;line-height:1.3}.lab-c i{font-style:normal;font-weight:700;font-size:14px;background:var(--orange);border:2px solid #7a3a0e;border-radius:12px;padding:2px 11px}" +
      ".lab-b{left:0;right:0;bottom:var(--b);display:flex;justify-content:center;gap:12px;pointer-events:none}.lab-b .btn{pointer-events:auto;padding:0 22px}.lab-back{left:var(--tlx);top:var(--t)}" +
      ".lab-row{display:flex;flex-direction:column;gap:2px;padding:9px 12px;border-radius:13px;background:rgba(160,105,50,.13);font-weight:700;font-size:16px;line-height:1.35;flex:0 0 auto}.lab-row b{color:var(--rust)}.lab-row span:last-child{font-size:15px}";
    document.head.appendChild(st);
  }
  function menu() {
    g = null; cur = null; GB.sfx.hum(0); var ui = GB.ui; ui.setPanel([]);
    ui.setOverlay([
      ui.el("div", { class: "lab-t" }, ["조작 시험판", ui.el("small", { text: "요리를 하나 골라 직접 만들어 보세요" })]),
      ui.el("div", { class: "lab-c" }, LIST.map(function (d) { return ui.el("button", { type: "button", onclick: function () { GB.sfx.play("tap"); start(d); } }, [ui.el("img", { src: GB.config.assetDir + d.id + ".png", alt: "" }), ui.el("b", { text: d.name }), ui.el("span", { text: d.how }), ui.el("i", { text: d.lv })]); })),
      ui.el("div", { class: "lab-b" }, [ui.button("요리 21가지 조작안 보기", plan), ui.button("내 게임으로", function () { window.location.href = window.location.pathname; })]),
    ]);
  }
  function plan() {
    var ui = GB.ui; ui.balloon({ title: "요리 21가지 조작안", content: ui.el("div", { class: "b-scroll" }, PLAN.map(function (p) { return p.length === 1 ? ui.el("div", { class: "sec", text: p[0] }) : ui.el("div", { class: "lab-row" }, [ui.el("b", { text: p[0] }), ui.el("span", { text: p[1] }), ui.el("span", { text: "실수하면: " + p[2] })]); })), buttons: [{ label: "닫기" }] });
  }
  function start(d) {
    cur = d; time = 0; shown = false; fx.bits = []; fx.words = []; fx.ring = []; fx.stop = fx.shake = 0; size(); g = d.make();
    GB.ui.closeAll(); var back = GB.ui.rb("exit", "", menu, "sq lab-back", 27); back.setAttribute("aria-label", "나가기"); GB.ui.setOverlay([back]);
  }
  function finish() {
    shown = true; GB.sfx.hum(0); var q = g.score(), n = q >= 0.85 ? 3 : q >= 0.55 ? 2 : 1, d = cur; GB.sfx.play("ding"); if (n === 3) GB.sfx.play("cheer");
    GB.ui.balloon({ title: d.name + " " + "★".repeat(n) + "☆".repeat(3 - n), text: g.note() + " · " + time.toFixed(1) + "초", closable: false,
      buttons: [{ label: "다른 요리", onClick: menu }, { label: "다시 하기", cls: "primary", onClick: function () { start(d); } }] });
  }
  function size() { f = GB.layout.safe(); W = f.W; H = f.H; s = Math.min(H, W * 0.72); }
  GB.scenes.lab = {
    title: "", assetGroup: "cook",
    enter: function () { css(); this.panel(); },
    panel: function () { size(); if (!g) menu(); else if (g.fit) g.fit(); },
    resize: function () { size(); if (g && g.fit) g.fit(); },
    pointer: function (ty, x, y) { if (g && !shown) g.ptr(ty, x, y); },
    update: function (dt) {
      if (g && !shown && dt > 0.0005) { if (fx.stop > 0) fx.stop -= dt; else { time += dt; g.update(dt); if (g.over) finish(); } }
      fxTick(dt); return true;
    },
    draw: function (c, w, h, t) {
      if (!g) { stageBg(c, H * 0.72); return; }
      c.save(); if (fx.shake > 0) c.translate(Math.sin(t * 83) * fx.shake * s * 0.014, Math.cos(t * 97) * fx.shake * s * 0.014);
      g.draw(c, t); fxDraw(c); c.restore();
      if (shown) return;
      // 위: 할 일 한 줄 + 단계 점
      var fsz = Math.max(17, Math.min(27, s * 0.05)), hx = W / 2 + (f.tlx > f.l ? 20 : 0), hy = f.t + fsz * 0.95; var q = g.hint(); c.save(); c.font = GB.font(fsz, 400, true); var tw = c.measureText(q).width; c.restore(); U.box(c, hx - tw / 2 - fsz * 0.8, hy - fsz * 0.85, tw + fsz * 1.6, fsz * 1.7, fsz * 0.85, "rgba(51,37,74,.92)", 2.5, "#fff"); text(c, q, hx, hy + fsz * 0.04, fsz, "#fff", 1, true);
      U.box(c, hx - (g.total * 0.025 + 0.012) * s, hy + fsz * 1.55 - s * 0.024, (g.total * 0.05 + 0.024) * s, s * 0.048, s * 0.024, "rgba(51,37,74,.8)");
      for (var i = 0; i < g.total; i++) { var on = i < g.step(), dx = hx + (i - (g.total - 1) / 2) * s * 0.05; star(c, dx, hy + fsz * 1.55, s * (on ? 0.02 : 0.016), on ? "#ffd95a" : "rgba(255,255,255,.35)", lw(0.8)); }
    },
    _g: function () { return g; }, _start: function (i) { start(LIST[i]); }, _fx: fx,
  };
})();
