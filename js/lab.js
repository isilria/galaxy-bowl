/* 조작 시험판 2 — 주소 끝에 ?lab=1 을 붙였을 때만 불러와요. 게임 본편과 저장은 안 건드려요
   사용자(12-24 08:16)가 그린 흐름: 조리대를 위에서 내려다보며 재료 손질 → 화구로 옮겨 팬을 움직이며 굽기 → 색이 나면
   팬·냄비를 끌어 꺼내 접시 위에서 긁어 담기 → 서빙. (1판의 웍 던지기는 어려웠다고 해서 뺐고, 주먹밥 꾹 쥐기는 살렸어요)
   배치(사용자 12-24 08:19): 왼쪽이 화구(S), 오른쪽이 조리대. 조리대에는 도마(B)와 재료(SD 줄)가 있다가, 불에 올리고 나면 도마가 빠지고 접시(D)가 들어와요.
   조리대 위쪽은 배식구(PS), 화구 위쪽은 오븐 자리(그림만, 쓰임은 아직 안 정함). 좌표는 화면 px, 카메라(cam)가 조금씩 당겨 봐요.
   요리 하나 = base()에 단계(st)를 얹은 것: tap/hold/drag 로 손가락을, items 로 끌 수 있는 물건을 다뤄요 */
(function () {
  var INK = "#43281a", A = GB.assets, W = 0, H = 0, s = 1, f = null, U = GB.sart;
  var cw = 0, cx0 = 0, SD = 0, side = false, B = {}, S = {}, D = {}, PS = {}, pr = 0, cam = { x: 0, y: 0, z: 1 };
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function hyp(a, b) { return Math.sqrt(a * a + b * b); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function mix(p, q, t) { t = clamp(t, 0, 1); return "rgb(" + [0, 1, 2].map(function (i) { return Math.round(lerp(p[i], q[i], t)); }).join(",") + ")"; }
  function ease(k, dt) { return 1 - Math.pow(k, dt); }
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

  // 장갑 낀 요리사 손. (x, y) 손바닥 가운데, r 크기, rot 기울기, flip 왼손·오른손, 소매 쪽은 손목 아래
  function hand(c, x, y, r, rot, flip, grip) {
    c.save(); c.translate(x, y); c.rotate(rot || 0); c.scale(flip ? -1 : 1, 1); var L = lw(1.15);
    U.box(c, -r * 0.5, r * 0.55, r, r * 1.5, r * 0.2, "#fff6e6", L, INK); U.box(c, -r * 0.6, r * 0.5, r * 1.2, r * 0.42, r * 0.16, "#d9583f", L, INK);
    U.box(c, -r * 0.72, -r * 0.62, r * 1.44, r * 1.28, r * 0.52, "#ffd9b8", L, INK);
    c.beginPath(); c.ellipse(-r * 0.72, r * (grip ? -0.1 : 0.02), r * 0.27, r * 0.44, grip ? -0.9 : 0.5, 0, 7); c.fillStyle = "#ffd9b8"; c.fill(); c.lineWidth = L; c.strokeStyle = INK; c.stroke(); U.box(c, -r * 0.62, -r * 0.2, r * 0.4, r * 0.6, r * 0.2, "#ffd9b8");
    [-0.24, 0.1, 0.42].forEach(function (k) { U.line(c, [[r * k, -r * 0.56], [r * k, -r * (grip ? 0.05 : 0.2)]], L * 0.7, "rgba(150,80,50,.7)"); });
    c.restore();
  }

  function arrow(c, x, y, dx, dy, t) {      // 쓸어야 할 쪽으로 흐르는 화살표
    var k = (t * 1.3) % 1, L = s * 0.2, a = Math.sin(k * Math.PI); x += dx * L * k; y += dy * L * k; c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(Math.atan2(dy, dx));
    [[lw(5), INK], [lw(2.6), "#fff6d8"]].forEach(function (q) { U.line(c, [[-s * 0.07, 0], [s * 0.05, 0]], q[0], q[1]); U.line(c, [[s * 0.012, -s * 0.034], [s * 0.05, 0], [s * 0.012, s * 0.034]], q[0], q[1]); }); c.restore();
  }

  // ── 자리 잡기 ─────────────────────────────
  function size() {
    f = GB.layout.safe(); W = f.W; H = f.H; s = Math.min(H, W * 0.62); var aw = W - f.l - f.r, sw = aw * 0.4, cy = H * 0.59; cw = aw - sw; cx0 = f.l + sw;
    S = { x: f.l + sw * 0.5, y: H * 0.61, w: sw * 0.9, h: Math.min(H * 0.68, sw * 1.02) }; pr = Math.min(sw * 0.36, H * 0.25);
    B = { x: cx0 + cw * 0.37, y: cy, w: cw * 0.66, h: Math.min(H * 0.56, cw * 0.56) }; SD = cx0 + cw * 0.85; PS = { x: cx0 + cw * 0.5, y: f.t + H * 0.06, w: cw * 0.92, h: H * 0.13 };
    D = side ? { x: cx0 + cw * 0.83, y: cy, r: Math.min(cw * 0.15, H * 0.25) } : { x: cx0 + cw * 0.46, y: cy + H * 0.02, r: Math.min(cw * 0.23, H * 0.25) };
  }
  function toWorld(x, y) { return { x: (x - W / 2) / cam.z + cam.x, y: (y - H / 2) / cam.z + cam.y }; }
  function look(x, y, z) { cam.tx = x; cam.ty = y; cam.tz = z; }
  function camTick(dt) {
    var k = ease(0.03, dt); cam.z = lerp(cam.z, cam.tz, k); var hx = W / 2 / cam.z, hy = H / 2 / cam.z;
    cam.x = lerp(cam.x, clamp(cam.tx, W / 2 / cam.tz, W - W / 2 / cam.tz), k); cam.y = lerp(cam.y, clamp(cam.ty, H / 2 / cam.tz, H - H / 2 / cam.tz), k); cam.x = clamp(cam.x, hx, W - hx); cam.y = clamp(cam.y, hy, H - hy);
  }

  // ── 위에서 본 주방 ─────────────────────────
  function round(c, x, y, r, col, l) { U.ell(c, x, y, r, r, col, l == null ? lw(1.2) : l, INK); }
  function shade(c, x, y, a, b, al) { U.ell(c, x, y, a, b == null ? a : b, "rgba(60,26,10," + (al || 0.28) + ")"); }
  function counter(c, t) {
    c.fillStyle = "#d79a62"; c.fillRect(0, 0, W, H); var n = 6, h = H / n, i, k;
    for (i = 0; i < n; i++) { c.fillStyle = i % 2 ? "rgba(255,220,170,.10)" : "rgba(120,60,20,.07)"; c.fillRect(0, i * h, W, h); U.line(c, [[0, i * h], [W, i * h]], lw(0.6), "rgba(90,48,22,.4)"); for (k = 0; k < 4; k++) { var x = ((i * 0.41 + k * 0.27) % 1) * W; U.line(c, [[x, i * h], [x, (i + 1) * h]], lw(0.5), "rgba(90,48,22,.28)"); U.line(c, [[x + W * 0.04, i * h + h * 0.4], [x + W * 0.1, i * h + h * 0.44]], lw(0.4), "rgba(120,66,30,.25)"); } }
    // 배식구: 창틀과 종
    U.box(c, PS.x - PS.w / 2, -s * 0.05, PS.w, PS.y + PS.h / 2 + s * 0.05, s * 0.03, "#8a5a38", lw(1.4), INK); U.box(c, PS.x - PS.w / 2 + s * 0.025, -s * 0.05, PS.w - s * 0.05, PS.y + PS.h / 2 + s * 0.022, s * 0.02, "#ffe2a8", lw(1), INK); U.glow(c, PS.x, PS.y - s * 0.02, PS.w * 0.5, "255,240,190", 0.7);
    var bx = PS.x + PS.w * 0.43, by = PS.y + PS.h * 0.2; round(c, bx, by, s * 0.034, "#ffcf5a"); round(c, bx, by, s * 0.011, "#fff3c4", lw(0.8));
  }
  function board(c, x, y, lift) {
    shade(c, x + lift * 0.3, y + B.h * 0.06 + lift, B.w * 0.53, B.h * 0.55, 0.25); U.box(c, x - B.w / 2, y - B.h / 2, B.w, B.h, s * 0.045, "#f3d09a", lw(1.6), INK);
    for (var i = 1; i < 5; i++) U.line(c, [[x - B.w * 0.44, y - B.h / 2 + B.h * i / 5], [x + B.w * (0.2 + 0.06 * i), y - B.h / 2 + B.h * i / 5 + 3]], lw(0.5), "rgba(170,110,60,.4)");
    round(c, x + B.w * 0.43, y - B.h * 0.38, s * 0.013, "#c98a55", lw(0.9));
  }
  function stove(c, t, heat) {
    var ob = S.y - S.h / 2 - H * 0.025, ow = S.w * 0.94;      // 화구 쪽 바닥은 타일, 위쪽은 오븐 입구
    c.fillStyle = "#8d97b0"; c.fillRect(0, 0, cx0, H); for (var g = 1; g < 7; g++) U.line(c, [[0, H * g / 7], [cx0, H * g / 7]], lw(0.6), "rgba(50,40,70,.28)"); for (g = 1; g < 5; g++) U.line(c, [[cx0 * g / 5, 0], [cx0 * g / 5, H]], lw(0.6), "rgba(50,40,70,.28)"); U.line(c, [[cx0, 0], [cx0, H]], lw(2), INK);
    U.box(c, S.x - ow / 2, -s * 0.05, ow, ob + s * 0.05, s * 0.03, "#5f6983", lw(1.5), INK); U.box(c, S.x - ow * 0.38, -s * 0.05, ow * 0.76, ob * 0.62 + s * 0.05, s * 0.02, "#2f2436", lw(1.1), INK); U.box(c, S.x - ow * 0.32, ob * 0.74, ow * 0.64, ob * 0.13, s * 0.012, "#d9dfec", lw(1), INK);
    shade(c, S.x, S.y + S.h * 0.03, S.w * 0.53, S.h * 0.54, 0.3); U.box(c, S.x - S.w / 2, S.y - S.h / 2, S.w, S.h, s * 0.04, "#5f6983", lw(1.6), INK); U.box(c, S.x - S.w * 0.46, S.y - S.h * 0.47, S.w * 0.92, S.h * 0.94, s * 0.03, "#737e9b", lw(0.8), "rgba(40,30,50,.5)");
    round(c, S.x, S.y, pr * 1.02, "#434b63"); for (var i = 0; i < 14; i++) { var a = i / 14 * 6.283, r0 = pr * 0.6, r1 = pr * (0.72 + 0.22 * heat * (0.8 + 0.2 * Math.sin(t * 19 + i * 2))); if (heat > 0.05) { U.line(c, [[S.x + Math.cos(a) * r0, S.y + Math.sin(a) * r0], [S.x + Math.cos(a) * r1 * 1.18, S.y + Math.sin(a) * r1 * 1.18]], pr * 0.1, "#ff9a3a"); U.line(c, [[S.x + Math.cos(a) * r0, S.y + Math.sin(a) * r0], [S.x + Math.cos(a) * r1, S.y + Math.sin(a) * r1]], pr * 0.055, "#8fe0ff"); } }
    for (i = 0; i < 4; i++) { a = i * Math.PI / 2 + 0.78; U.line(c, [[S.x + Math.cos(a) * pr * 0.25, S.y + Math.sin(a) * pr * 0.25], [S.x + Math.cos(a) * pr * 1.02, S.y + Math.sin(a) * pr * 1.02]], lw(3), "#2c3145"); } round(c, S.x, S.y, pr * 0.24, "#2c3145", lw(1));
  }
  function dial(c, v, za, zb, ready, t) {      // 익은 정도: 화구 둘레 고리. 초록이 알맞은 색
    var r = pr * 1.2, a0 = Math.PI * 0.86, sp = Math.PI * 1.28, at = function (k) { return a0 + sp * clamp(k, 0, 1); }, arc = function (p, q, w, col) { c.beginPath(); c.arc(S.x, S.y, r, at(p), at(q)); c.lineWidth = w; c.strokeStyle = col; c.lineCap = "round"; c.stroke(); };
    arc(0, 1, s * 0.034, INK); arc(0, 1, s * 0.021, "#fff3dc"); arc(zb, 1, s * 0.021, "#c8553d"); arc(za, zb, s * 0.021, "#69b96c"); var a = at(v); round(c, S.x + Math.cos(a) * r, S.y + Math.sin(a) * r, s * (ready ? 0.027 + 0.004 * Math.sin(t * 9) : 0.023), ready ? "#ffd95a" : "#fff", lw(1.3));
  }
  function plate(c, x, y, lift, bowl) {
    var r = D.r; shade(c, x + lift * 0.3, y + r * 0.08 + lift, r * 1.04, r * 1.04, 0.28); round(c, x, y, r, "#fffaf0", lw(1.6));
    if (bowl) { round(c, x, y, r * 0.86, "#d9583f", lw(1)); round(c, x, y, r * 0.8, "#fff3e0", lw(0.8)); } else { c.beginPath(); c.arc(x, y, r * 0.88, 0, 7); c.lineWidth = lw(1.6); c.strokeStyle = "#e58a5a"; c.stroke(); c.beginPath(); c.arc(x, y, r * 0.7, 0, 7); c.lineWidth = lw(0.8); c.strokeStyle = "rgba(190,150,110,.6)"; c.stroke(); }
  }
  function smallBowl(c, x, y, r, col, lift) { shade(c, x, y + r * 0.12 + lift, r, r, 0.28); round(c, x, y, r, col); round(c, x, y, r * 0.8, "#fffaf0", lw(0.8)); }
  // 재료 한 알: rice 밥알, egg 달걀, leek 파, nd 국수 타래
  function bit(c, p, x, y, sc) {
    var r = p.r * (sc || 1), L = lw(0.45); c.save(); c.translate(x, y); c.rotate(p.a);
    if (p.k === "rice") U.ell(c, 0, 0, r * 1.25, r * 0.78, p.c < 0.75 ? mix([255, 252, 242], [243, 186, 92], p.c / 0.75) : mix([243, 186, 92], [84, 46, 26], (p.c - 0.85) / 0.55), L, "rgba(120,72,38,.95)");
    else if (p.k === "egg") { c.beginPath(); c.moveTo(-r, -r * 0.2); c.quadraticCurveTo(-r * 0.7, -r, 0, -r * 0.8); c.quadraticCurveTo(r * 1.1, -r * 0.8, r, 0); c.quadraticCurveTo(r * 0.9, r, 0, r * 0.75); c.quadraticCurveTo(-r, r * 0.9, -r, -r * 0.2); c.closePath(); c.fillStyle = p.c < 0.85 ? mix([255, 226, 96], [250, 186, 58], p.c / 0.85) : mix([250, 186, 58], [110, 62, 28], (p.c - 0.85) / 0.5); c.fill(); c.lineWidth = L * 1.2; c.strokeStyle = INK; c.stroke(); }
    else if (p.k === "leek") { var g = p.c < 0.9 ? mix([138, 208, 96], [104, 158, 62], p.c) : mix([104, 158, 62], [62, 58, 26], (p.c - 0.9) / 0.5); U.ell(c, 0, 0, r, r * 0.92, g, L * 1.3, INK); U.ell(c, 0, 0, r * 0.48, r * 0.42, "#eef7cf", L * 0.7, "rgba(70,110,40,.8)"); }
    else { var a = [], i, col = mix([255, 246, 222], [255, 222, 140], p.c); for (i = 0; i <= 26; i++) { var u = i / 26, q = r * (0.25 + 0.75 * u), th = u * 9 + p.w; a.push([Math.cos(th) * q, Math.sin(th) * q * 0.86]); } U.line(c, a, r * 0.2 + lw(0.9), INK); U.line(c, a, r * 0.2, col); }
    c.restore();
  }

  // ── 팬·냄비. 재료는 팬 기준 좌표로 미끄러지고, 팬을 흔들면 쏠려요
  function Pan(kind) { return { kind: kind, x: S.x, y: S.y, tx: S.x, ty: S.y, vx: 0, vy: 0, held: false, P: [], tilt: 0, lift: 0, heat: 0, rub: 0 }; }
  function panTick(p, dt, home) {
    var ox = p.x, oy = p.y, i, j, z, a, b; if (!p.held && home) { p.tx = lerp(p.tx, S.x, ease(0.004, dt)); p.ty = lerp(p.ty, S.y, ease(0.004, dt)); }
    var k = ease(0.0000005, dt); p.x = lerp(p.x, p.tx, k); p.y = lerp(p.y, p.ty, k); var vx = (p.x - ox) / dt, vy = (p.y - oy) / dt, ax = clamp(vx - p.vx, -s * 1.6, s * 1.6), ay = clamp(vy - p.vy, -s * 1.6, s * 1.6); p.vx = vx; p.vy = vy;
    p.on = hyp(p.x - S.x, p.y - S.y) < pr * 0.62; var lim = pr * 0.84, fr = Math.pow(p.kind === "pot" ? 0.12 : 0.03, dt / 2);
    p.P.forEach(function (q) { q.vx -= ax * (q.g || 0.85); q.vy -= ay * (q.g || 0.85); });
    for (z = 0; z < 2; z++) {
      for (i = 0; i < p.P.length; i++) { a = p.P[i]; a.vx = a.vx * fr + s * 1.9 * p.tilt * dt / 2; a.vy *= fr; a.x += a.vx * dt / 2; a.y += a.vy * dt / 2; a.a += (a.vx - a.vy) / a.r * 0.18 * dt / 2; var d = hyp(a.x, a.y), m = lim - a.r * (a.k === "nd" ? 0.75 : 1); if (d > m) { var nx = a.x / d, ny = a.y / d, vn = a.vx * nx + a.vy * ny; a.x = nx * m; a.y = ny * m; if (vn > 0) { a.vx -= vn * 1.35 * nx; a.vy -= vn * 1.35 * ny; } } }
      for (i = 0; i < p.P.length; i++) for (j = i + 1; j < p.P.length; j++) { a = p.P[i]; b = p.P[j]; var ex = b.x - a.x, ey = b.y - a.y, rr = (a.r + b.r) * (a.k === "nd" ? 0.5 : 0.92); if (ex > rr || ex < -rr || ey > rr || ey < -rr) continue; var e2 = ex * ex + ey * ey; if (e2 >= rr * rr || e2 < 1e-6) continue; var e = Math.sqrt(e2), o = (rr - e) * 0.32 / e; a.x -= ex * o; a.y -= ey * o; b.x += ex * o; b.y += ey * o; }
    }
  }
  function panDraw(c, p, t, wet) {
    var L = p.lift * s * 0.035, x = p.x, y = p.y - L, ha = 2.2, hl = pr * 1.78; shade(c, p.x + L * 0.6, p.y + pr * 0.07 + L * 1.4, pr * 1.02, pr * 1.02, 0.3);
    c.save(); c.translate(x, y); c.rotate(p.tilt * 0.06); c.scale((1 - 0.12 * p.tilt) * (1 + p.lift * 0.03), 1 + p.lift * 0.03);
    if (p.kind === "pan") { c.save(); c.rotate(ha); U.box(c, pr * 0.9, -pr * 0.1, hl - pr * 0.9, pr * 0.2, pr * 0.09, "#9a5f38", lw(1.3), INK); U.box(c, pr * 0.86, -pr * 0.13, pr * 0.22, pr * 0.26, pr * 0.05, "#6b748e", lw(1.1), INK); c.restore(); }
    else [-1, 1].forEach(function (k) { U.box(c, k * pr * 1.08 - pr * 0.13, -pr * 0.2, pr * 0.26, pr * 0.4, pr * 0.1, "#e2604a", lw(1.3), INK); });
    round(c, 0, 0, pr, p.kind === "pan" ? "#737d9a" : "#e2604a", lw(1.6)); round(c, 0, 0, pr * 0.88, p.kind === "pan" ? mix([62, 68, 92], [98, 62, 66], p.heat * 0.7) : "#c94a38", lw(0.9));
    if (wet != null) { round(c, 0, 0, pr * 0.84, mix([190, 226, 236], [255, 226, 150], wet), lw(0.6)); for (var i = 0; i < 10 * p.heat; i++) { var bk = (t * 1.3 + i * 0.37) % 1, ba = i * 2.4 + Math.floor(t * 1.3 + i * 0.37); c.save(); c.globalAlpha = 1 - bk; c.beginPath(); c.arc(Math.cos(ba) * pr * 0.7 * ((i % 5 + 1) / 5), Math.sin(ba) * pr * 0.7 * ((i % 5 + 1) / 5), pr * (0.02 + bk * 0.055), 0, 7); c.lineWidth = lw(0.6); c.strokeStyle = "#fff"; c.stroke(); c.restore(); } }
    else { c.beginPath(); c.arc(0, 0, pr * 0.8, 3.5, 4.5); c.lineWidth = lw(1.4); c.strokeStyle = "rgba(255,255,255,.28)"; c.lineCap = "round"; c.stroke(); }
    p.P.forEach(function (q) { bit(c, q, q.x, q.y - (q.hop || 0)); });
    c.restore();
    if (p.held || p.lift > 0.1) { var g = p.kind === "pan" ? { x: x + Math.cos(ha) * hl * 0.9, y: y + Math.sin(ha) * hl * 0.9, r: -0.95 } : { x: x - pr * 1.14, y: y + pr * 0.12, r: 0.5 }; if (p.kind === "pan") hand(c, g.x, g.y, pr * 0.24, 0.66, false, true); else { hand(c, x - pr * 1.12, y + pr * 0.16, pr * 0.22, 0.45, true, true); hand(c, x + pr * 1.12, y + pr * 0.16, pr * 0.22, -0.45, false, true); } }
  }

  // ── 요리 공통: 물건 끌기, 접시에 긁어 담기, 서빙
  function base() {
    var m = { items: [], got: [], drops: [], fall: 0, pos: null, held: null, plate: { x: D.x, y: D.y, lift: 0, out: 0 }, serve: false, t: 0, total: 5, over: false, end: null, bowl: false, pin: 0, pk: 0, bout: 0, bk: 0 };
    m.item = function (o) { o.hx = o.x; o.hy = o.y; o.lift = 0; o.r = o.r || s * 0.08; m.items.push(o); return o; };
    m.drop = function (o) { m.items = m.items.filter(function (q) { return q !== o; }); };
    m.ptr = function (ty, x, y) {
      var p = toWorld(x, y);
      if (ty === "down") {
        m.pos = { x: x, y: y }; if (m.press && m.press(p) === true) return;
        var best = null, bd = 1e9; m.items.forEach(function (o) { var d = o.box ? Math.max(Math.abs(p.x - o.x) - o.box[0], Math.abs(p.y - o.y) - o.box[1], 0) : hyp(p.x - o.x, p.y - o.y) - o.r; d += o.box ? s * 0.012 : 0; if (d < Math.max(s * 0.07, 26 / cam.z) && d < bd) { bd = d; best = o; } });
        if (best) { m.held = best; best.gx = best.x - p.x; best.gy = best.y - p.y; GB.sfx.play("tap"); buzz(8); return; }
        if (m.pan && m.canPan && (hyp(p.x - m.pan.x, p.y - m.pan.y) < pr * 1.25 || hyp(p.x - m.pan.x - Math.cos(2.2) * pr * 1.6, p.y - m.pan.y - Math.sin(2.2) * pr * 1.6) < pr * 0.6)) { m.pan.held = true; m.pan.gx = m.pan.x - p.x; m.pan.gy = m.pan.y - p.y; m.pan.tx = m.pan.x; m.pan.ty = m.pan.y; buzz(8); }
      } else if (ty === "move" && m.pos) { m.pos.x = x; m.pos.y = y; if (m.stroke) m.stroke(p); }
      else if (ty === "up") { var e = m.pos && toWorld(m.pos.x, m.pos.y); m.pos = null; if (m.release) m.release(); if (m.held) { var o = m.held; m.held = null; if (e) { o.x = e.x + o.gx; o.y = e.y + o.gy; }      // 휙 던지듯 놓아도 손가락 자리에 놓여요
        if (!(o.to && o.to(o))) GB.sfx.play("whiff", 0.4); } if (m.pan) m.pan.held = false; }
    };
    m.follow = function (dt) {      // 카메라가 움직여도 물건은 손가락 밑에
      var p = m.pos && toWorld(m.pos.x, m.pos.y), k = ease(1e-14, dt);
      m.items.forEach(function (o) { var h = m.held === o; if (h && p) { o.x = lerp(o.x, p.x + o.gx, k); o.y = lerp(o.y, p.y + o.gy, k); if (o.over) o.over(o); } else if (!o.stay) { o.x = lerp(o.x, o.hx, ease(0.002, dt)); o.y = lerp(o.y, o.hy, ease(0.002, dt)); } o.lift = lerp(o.lift, h ? 1 : 0, ease(0.0005, dt)); });
      if (m.pan && m.pan.held && p) { m.pan.tx = clamp(p.x + m.pan.gx, pr * 0.8, W - pr * 0.8); m.pan.ty = clamp(p.y + m.pan.gy, pr * 0.7, H - pr * 0.5); }
    };
    // 팬 오른쪽 가장자리가 접시 위에 있을 때, 문지른 만큼 재료가 떨어져요. 문지른 자리에 담겨요
    m.pour = function (dt) {
      var p = m.pan, lx = p.x + pr * 0.9, ly = p.y, near = hyp(lx - D.x, ly - D.y), ov = p.held && near < D.r * 1.35; p.tilt = lerp(p.tilt, ov ? 1 : 0, ease(0.004, dt)); p.lift = lerp(p.lift, p.on ? 0 : 1, ease(0.001, dt)); m.over_ = ov;
      if (ov && p.P.length) {
        p.rub += Math.min(hyp(p.vx, p.vy) * dt, s * 0.06); var step = s * m.rubStep;
        while (p.rub > step && p.P.length) {
          p.rub -= step; p.P.sort(function (a, b) { return b.x - a.x; }); var q = p.P.shift(), a = rnd(0, 6.3), d = rnd(0, D.r * 0.2), tx = lx + Math.cos(a) * d, ty = ly + Math.sin(a) * d, dd = hyp(tx - D.x, ty - D.y), lim = D.r * (q.k === "nd" ? 0.42 : 0.78);
          if (dd > D.r * 1.05 && q.k !== "nd") { m.fall++; m.drops.push({ q: q, x: tx, y: ty }); } else { if (dd > lim * 0.8) { var ll = lim * rnd(0.35, 0.95), aa = Math.atan2(ty - D.y, tx - D.x) + rnd(-0.7, 0.7); tx = D.x + Math.cos(aa) * ll; ty = D.y + Math.sin(aa) * ll; } q.px = tx - D.x; q.py = ty - D.y; q.h = 1; q.sx = p.x + q.x - D.x; q.sy = p.y + q.y - D.y; m.got.push(q); }
          if (m.got.length % 4 === 0) { GB.sfx.play(q.k === "nd" ? "swish" : "scrub"); buzz(5); }
        }
        if (!p.P.length) { GB.sfx.play("place"); hit(0.35, 0.04); word("소복!", D.x, D.y - D.r * 0.5, "#ffd95a", 0.9); ring(D.x, D.y, D.r, "#fff6d8"); m.plated(); }
      }
      m.got.forEach(function (q) { if (q.h > 0) q.h = Math.max(0, q.h - dt * 5); });
    };
    m.toServe = function () {
      m.serve = true; m.canPan = false; m.over_ = false; if (m.pan) m.pan.held = false; look(D.x, H * 0.4, 1.1);
      m.item({ x: D.x, y: D.y, r: D.r, isPlate: true, to: function (o) { if (o.y < PS.y + PS.h * 1.3 || o.hy - o.y > H * 0.24) { m.drop(o); m.out = { x: o.x, y: o.y, t: 0 }; GB.sfx.play("ding"); GB.sfx.play("coin"); hit(0.5, 0.05); word("나갑니다!", D.x, PS.y + PS.h * 1.5, "#ffd95a", 1); burst(D.x, PS.y + PS.h * 0.6, 18, ["#ffe08a", "#fff6da"], 0.8, { star: true }); m.end = 1; return true; } } });
    };
    m.plateAt = function () { var o = m.items.filter(function (q) { return q.isPlate; })[0]; if (m.out) { var k = Math.min(1, m.out.t * 3); return { x: lerp(m.out.x, D.x, k), y: lerp(m.out.y, PS.y, k), l: 0, z: lerp(1, 0.62, k) }; } return o ? { x: o.x, y: o.y, l: o.lift, z: 1 } : { x: D.x, y: D.y, l: 0, z: 1 }; };
    m.drawPlate = function (c, t, extra) {
      m.drops.forEach(function (q) { bit(c, q.q, q.x, q.y); }); if (m.pk < 0.01) return; var p = m.plateAt(), y = p.y - p.l * s * 0.03 + (1 - m.pk) * H * 0.9; c.save(); c.translate(p.x, y); c.scale(p.z, p.z); c.translate(-p.x, -y); plate(c, p.x, y, p.l * s * 0.05, m.bowl); if (extra) extra(p.x, y);
      m.got.forEach(function (q) { var k = q.h * q.h; bit(c, q, p.x + lerp(q.px, q.sx, k), y + lerp(q.py, q.sy, k) - Math.sin(q.h * Math.PI) * s * 0.05, 1 + 0.25 * q.h); }); c.restore();
      if (p.l > 0.3) { hand(c, p.x - D.r * 0.98, y + D.r * 0.42, D.r * 0.24, 0.6, true, true); hand(c, p.x + D.r * 0.98, y + D.r * 0.42, D.r * 0.24, -0.6, false, true); }
      if (m.serve && !m.held && !m.out) arrow(c, D.x + D.r * 1.02, D.y - D.r * 0.3, 0, -1, t);
    };
    m.tick = function (dt) { m.t += dt; m.pk = lerp(m.pk, m.pin, ease(0.003, dt)); m.bk = lerp(m.bk, m.bout, ease(0.01, dt)); m.follow(dt); if (m.out) m.out.t += dt; if (m.end != null) { m.end -= dt; if (m.end <= 0) m.over = true; } };
    m.guide = function (c, x0, y0, x1, y1, t) {      // 여기서 저기로 끌라는 점선과 손가락
      var k = (t * 0.6) % 1, e = k < 0.75 ? k / 0.75 : 1, q = e * e * (3 - 2 * e); c.save(); c.setLineDash([s * 0.018, s * 0.016]); c.lineWidth = lw(1.5); c.strokeStyle = "rgba(255,255,255,.9)"; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, Math.min(y0, y1) - s * 0.08, x1, y1); c.stroke(); c.restore();
      var u = 1 - q, gx = u * u * x0 + 2 * u * q * (x0 + x1) / 2 + q * q * x1, gy = u * u * y0 + 2 * u * q * (Math.min(y0, y1) - s * 0.08) + q * q * y1; c.save(); c.globalAlpha = k > 0.85 ? (1 - k) / 0.15 : 1; round(c, gx, gy, s * 0.026, "#fff", lw(1.2)); c.restore();
    };
    m.target = function (c, x, y, r, t) { c.save(); c.translate(x, y); c.rotate(t * 0.8); c.setLineDash([r * 0.22, r * 0.17]); c.beginPath(); c.arc(0, 0, r * (1 + 0.03 * Math.sin(t * 6)), 0, 7); c.lineWidth = lw(1.9); c.strokeStyle = "#ffe08a"; c.stroke(); c.restore(); };
    m.fit = function () {};
    return m;
  }

  // ═══ 1. 별쌀 주먹밥: 밥 덜기 → 속 넣기 → 꾹, 돌리고 × 3 → 김 → 접시 → 서빙 ═══
  function Rice() {
    var m = base(), R = Math.min(B.h * 0.36, B.w * 0.27), cx = B.x, cy = B.y + B.h * 0.02, grains = [], i, LO = 0.6, HI = 0.86;
    for (i = 0; i < 95; i++) grains.push({ a: i * 2.39996, d: Math.sqrt((i + 0.5) / 95) * 0.93, r: rnd(0, 6), star: Math.random() < 0.15 });
    m.st = "rice"; m.total = 6; m.p = 0; m.n = 0; m.hold = false; m.flat = [0, 0, 0]; m.rot = 0; m.want = 0; m.spin = 0; m.q = []; m.spr = 0; m.sv = 0; m.lost = 0; m.grow = 0; m.plum = 0; m.nori = 0; m.ball = null;
    look(B.x + cw * 0.15, B.y, 1.18);
    m.item({ id: "bowl", x: SD, y: H * 0.42, r: Math.min(s * 0.095, cw * 0.12), to: function (o) { if (hyp(o.x - cx, o.y - cy) < R * 1.4) { o.id = "empty"; o.to = null; m.st = "plum"; m.grow = 0.01; m.sv = 5; GB.sfx.play("squish"); hit(0.35, 0.03); burst(cx, cy, 10, "#fffaf0", 0.5); word("밥 한 덩이", cx, cy - R * 1.2, "#fff", 0.65); m.drop(o); return true; } } });
    m.item({ id: "plum", x: SD, y: H * 0.72, r: s * 0.06, to: function (o) { if (m.st === "plum" && hyp(o.x - cx, o.y - cy) < R * 1.2) { m.drop(o); m.plum = 1; m.st = "press"; m.sv = 4; GB.sfx.play("pop"); buzz(12); look(B.x, B.y, 1.32); return true; } } });
    function rad(th) { var r = 1.02 + 0.1 * (m.flat[0] + m.flat[1] + m.flat[2]) / 3, k, d, c1; for (k = 0; k < 3; k++) { if (m.flat[k] <= 0) continue; c1 = Math.cos(th - k * Math.PI * 2 / 3); if (c1 > 0.05) { d = lerp(1.06, 0.64, m.flat[k]) / c1; r = Math.min(r, d); } } return Math.min(r, 1.16); }
    m.press = function (p) {
      if (m.st === "press") { m.hold = true; m.p = 0; m.cue = false; GB.sfx.play("squish"); buzz(8); return true; }
      if (m.st === "turn") { m.last = { x: p.x, y: p.y, t: 0 }; return true; }
    };
    m.stroke = function (p) {      // 밥을 손끝으로 돌리기: 옆으로 쓸어도, 둥글게 돌려도 돼요
      if (m.st !== "turn" || !m.last) return; var a0 = Math.atan2(m.last.y - cy, m.last.x - cx), a1 = Math.atan2(p.y - cy, p.x - cx), da = a1 - a0; if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2; var rr = hyp(p.x - cx, p.y - cy), d = rr > R * 0.45 && Math.abs(da) * R > Math.abs(p.x - m.last.x) * 0.5 ? da * 1.25 : (p.x - m.last.x) / R; m.spin = d / Math.max(m.last.t, 0.008); m.rot += d; m.last = { x: p.x, y: p.y, t: 0 };
    };
    m.release = function () { m.last = null; if (m.st === "press" && m.hold) { m.hold = false; if (m.p < 0.2) { m.p = 0; m.sv -= 3; return; } let_(); } };
    function let_() {
      var p = m.p, c1 = (LO + HI) / 2, w = (HI - LO) / 2, q = p >= LO && p <= HI ? (Math.abs(p - c1) < w * 0.62 ? 1 : 0.8) : p > HI ? 0.35 : 0.45; GB.sfx.hum(0); m.q.push(q); var sd = (3 - (m.want % 3)) % 3; m.flat[sd] = Math.max(m.flat[sd], q >= 0.75 ? 1 : p > HI ? 1.12 : 0.62);
      m.sv = -9; m.p = 0; m.n++; ring(cx, cy, R * 1.2, q >= 0.75 ? "#ffe9a0" : "#fff");
      if (q === 1) { hit(0.6, 0.07); GB.sfx.play("perfect"); word("꾹!", cx, cy - R * 0.95, "#ffd95a", 1.25); burst(cx, cy, 16, ["#fff6da", "#ffe08a"], 0.9, { star: true }); } else if (q > 0.7) { hit(0.4, 0.04); GB.sfx.play("good"); word("좋아!", cx, cy - R * 0.95, "#c9f7d2"); burst(cx, cy, 8, "#fff6da", 0.7); } else { hit(0.25, 0); GB.sfx.play("miss"); word(p > HI ? "너무 셌어요" : "조금 약해요", cx, cy - R * 0.95, "#ffd0c8", 0.75); }
      if (m.n >= 3) { m.st = "nori"; m.up = 1; look(B.x + cw * 0.15, B.y, 1.18); m.item({ id: "nori", x: SD, y: H * 0.58, r: s * 0.07, to: function (o) { if (hyp(o.x - cx, o.y - cy) < R * 1.35) { m.drop(o); wrap(); return true; } } }); } else m.st = "turn"; m.spin = 0; m.last = null; m.from = m.rot;
    }
    function wrap() { m.nori = 1; m.q.push(1); hit(0.6, 0.06); GB.sfx.play("place"); GB.sfx.play("good"); word("착!", cx, cy - R, "#ffd95a", 1.2); burst(cx, cy + R * 0.4, 12, ["#fff6da", "#8fd0a0"], 0.8, { star: true }); m.st = "move"; m.pin = 1; look(W, H / 2, 1.12); m.ball = m.item({ id: "ball", x: cx, y: cy, r: R, to: function (o) { if (hyp(o.x - D.x, o.y - D.y) < D.r * 1.15) { m.drop(o); m.ball = null; m.on = { x: clamp(o.x - D.x, -D.r * 0.3, D.r * 0.3), y: clamp(o.y - D.y, -D.r * 0.3, D.r * 0.3) }; m.st = "serve"; GB.sfx.play("place"); hit(0.35, 0.03); ring(D.x, D.y, D.r); m.toServe(); return true; } } }); }
    m.update = function (dt) {
      m.tick(dt); if (m.last) m.last.t += dt; if (m.grow > 0) m.grow = Math.min(1, m.grow + dt * 5); if (m.plum >= 1 && m.plum < 2) m.plum = Math.min(2, m.plum + dt * 2.4);
      if (m.st === "press" && m.hold) { m.p += dt / [1.15, 0.98, 0.84][m.n]; GB.sfx.hum(150 + m.p * 330, 0.1 + m.p * 0.12); if (!m.cue && m.p >= LO) { m.cue = true; buzz(10); GB.sfx.play("click"); } if (m.p > HI && Math.random() < dt * 36) { var a = rnd(0, 6.3); fx.bits.push({ x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R, vx: Math.cos(a) * s * 0.7, vy: Math.sin(a) * s * 0.7, r: s * 0.009, c: "#fff6e2", t: 0.6, g: 0 }); m.lost++; } if (m.p >= 1.08) { m.hold = false; let_(); } }
      if (m.st === "nori" && m.up > 0) { var du = Math.min(m.up, dt * 3.2); m.up -= du; m.rot -= du * Math.PI / 6; }
      if (m.st === "turn") { if (!m.last && Math.abs(m.spin) > 0.4) { m.rot += m.spin * dt; m.spin *= Math.pow(0.12, dt); } var g = m.rot - m.from; if (Math.abs(g) > 1.3) { var dir = g > 0 ? 1 : -1; m.want += dir + 3; m.rot = m.from + dir * Math.PI * 2 / 3; m.st = "press"; m.sv = 4; GB.sfx.play("place"); buzz(14); ring(cx, cy, R, "#fff"); m.last = null; m.hold = false; m.p = 0; } }
      m.sv += (-m.spr * 260 - m.sv * 11) * dt; m.spr += m.sv * dt;
    };
    m.score = function () { return m.q.reduce(function (a, b) { return a + b; }, 0) / 4; };
    m.note = function () { return "꾹 3번 중 " + m.q.slice(0, 3).filter(function (q) { return q >= 0.75; }).length + "번 딱 맞음" + (m.lost ? " · 튀어나온 밥알 " + m.lost + "개" : ""); };
    m.step = function () { return { rice: 0, plum: 1, press: 1 + m.n, turn: 1 + m.n, nori: 4, move: 5, serve: m.out ? 6 : 5 }[m.st]; };
    m.hint = function () { return { rice: "밥을 끌어다 도마에 덜어요", plum: "매실을 밥 가운데에 쏙", press: m.hold ? (m.p > HI ? "앗, 놓아요!" : m.p >= LO ? "지금! 손을 떼요" : "꾸욱…") : "꾹 누르고 있다가, 밥이 금빛이 되면 떼요", turn: "밥을 휙 돌려요", nori: "김을 끌어다 밥에 둘러요", move: "주먹밥을 접시로 옮겨요", serve: m.out ? "완성!" : "접시를 위로 밀어 서빙해요" }[m.st]; };
    function ball(c, x, y, t, k) {      // 위에서 본 밥덩이
      var P = m.st === "press" ? m.p : 0, gold = P >= LO && P <= HI, sq = clamp(P * 0.24 - m.spr * 0.35, -0.12, 0.34), RR = R * k * (0.2 + 0.8 * m.grow); if (gold) U.glow(c, x, y, R * 2, "255,220,110", 0.7 + 0.2 * Math.sin(t * 30)); for (var sh = 1; sh >= 0; sh--) { c.save(); c.translate(x + sh * R * 0.05 + (P > HI ? Math.sin(t * 90) * s * 0.006 : 0), y + sh * R * 0.13); c.scale(1 - sq, 1 + sq * 0.55); c.beginPath(); for (var i = 0; i <= 72; i++) { var th = i * Math.PI / 36, r = rad(th - m.rot) * RR * 0.95; i ? c.lineTo(Math.cos(th) * r, Math.sin(th) * r) : c.moveTo(Math.cos(th) * r, Math.sin(th) * r); } c.closePath(); if (sh) { c.fillStyle = 'rgba(60,26,10,.3)'; c.fill(); c.restore(); } } c.fillStyle = gold ? "#fff3c4" : "#fffaf0"; c.fill(); c.lineWidth = lw(1.7); c.strokeStyle = gold ? "#c77a12" : INK; c.lineJoin = "round"; c.stroke(); c.save(); c.clip();
      c.strokeStyle = "rgba(214,170,120,.30)"; c.lineWidth = RR * 0.3; c.stroke();
      grains.forEach(function (g) { var a = g.a + m.rot, q = g.d * rad(g.a) * RR * 0.93, gx = Math.cos(a) * q, gy = Math.sin(a) * q; if (g.star) star(c, gx, gy, RR * 0.075, "#ffe08a", lw(0.45)); else { c.save(); c.translate(gx, gy); c.rotate(g.r + m.rot); U.ell(c, 0, 0, RR * 0.062, RR * 0.036, "#ffffff", lw(0.35), "rgba(170,125,85,.75)"); c.restore(); } });
      if (m.plum >= 1 && m.plum < 2) { c.globalAlpha = 1 - (m.plum - 1); round(c, 0, 0, RR * 0.2 * (1.3 - (m.plum - 1) * 0.6), "#e0506a", lw(1)); c.globalAlpha = 1; }
      if (m.nori) { U.box(c, -RR * 0.34, RR * 0.05, RR * 0.68, RR * 1.3, 2, "#24402f", lw(1.1), "#13241a"); for (i = 0; i < 4; i++) U.line(c, [[-RR * 0.24, RR * (0.16 + i * 0.13)], [RR * (0.02 + (i % 3) * 0.08), RR * (0.16 + i * 0.13)]], lw(0.4), "rgba(140,190,150,.5)"); }
      c.restore(); c.restore();
    }
    m.draw = function (c, t) {
      counter(c, t); stove(c, t, 0); board(c, B.x, B.y, 0); m.drawPlate(c, t, m.on ? function (x, y) { ball(c, x + m.on.x, y + m.on.y, t, 0.72); } : null);
      if (m.st === "rice") m.target(c, cx, cy, R, t);
      if (m.grow > 0 && !m.ball && !m.on) ball(c, cx, cy, t, 1);
      if (m.st === "press" || m.st === "turn") { var P = m.st === "press" ? m.p : 0, sq = clamp(P * 0.24, 0, 0.34); m.hx = lerp(m.hx == null ? 1.9 : m.hx, m.st === "press" ? (m.hold ? 1.27 - sq * 0.9 : 1.46 + 0.03 * Math.sin(t * 4)) : 1.75, 0.3); hand(c, cx - R * m.hx * 1.02, cy + R * 0.2, R * 0.5, 0.55, true); hand(c, cx + R * m.hx, cy + R * 0.2, R * 0.5, -0.55, false); if (m.st === "turn" && !m.last) { c.save(); c.translate(cx, cy); c.rotate(t * 2.4); [[lw(5), INK], [lw(2.6), "#fff6d8"]].forEach(function (q) { c.beginPath(); c.arc(0, 0, R * 1.22, 0, 1.5); c.lineWidth = q[0]; c.strokeStyle = q[1]; c.lineCap = "round"; c.stroke(); var ex = Math.cos(1.5) * R * 1.22, ey = Math.sin(1.5) * R * 1.22; U.line(c, [[ex + s * 0.04, ey - s * 0.02], [ex, ey], [ex + s * 0.01, ey - s * 0.045]], q[0], q[1]); }); c.restore(); } }
      if (m.st === "nori" && !m.held) m.guide(c, SD, H * 0.58, cx, cy + R * 0.3, t); if (m.st === "plum" && !m.held) m.guide(c, SD, H * 0.72, cx, cy, t); if (m.st === "rice" && !m.held) m.guide(c, SD, H * 0.42, cx, cy, t);
      m.items.forEach(function (o) { var y = o.y - o.lift * s * 0.03; if (o.id === "bowl") { smallBowl(c, o.x, y, o.r, "#6fa8c9", o.lift * s * 0.04); for (var i = 0; i < 26; i++) { var a = i * 2.4, d = Math.sqrt(i / 26) * o.r * 0.7; bit(c, { k: "rice", r: s * 0.0105, c: 0, a: i }, o.x + Math.cos(a) * d, y + Math.sin(a) * d); } } else if (o.id === "plum") { smallBowl(c, o.x, y, o.r, "#8fb56a", o.lift * s * 0.04); round(c, o.x, y, o.r * 0.5, "#e0506a", lw(1)); } else if (o.id === "nori") { shade(c, o.x, y + s * 0.01 + o.lift * s * 0.03, s * 0.06, s * 0.05, 0.25); U.box(c, o.x - s * 0.055, y - s * 0.045, s * 0.11, s * 0.09, 2, "#24402f", lw(1.1), "#13241a"); } else if (o.id === "ball") { if (!m.held) m.guide(c, cx, cy, D.x, D.y, t); if (m.held === o) m.target(c, D.x, D.y, D.r * 1.08, t); ball(c, o.x, y, t, 1); if (o.lift > 0.3) { hand(c, o.x - R * 1.02, y + R * 0.35, R * 0.36, 0.55, true); hand(c, o.x + R * 1.02, y + R * 0.35, R * 0.36, -0.55, false); } } });
    };
    return m;
  }

  // ═══ 2. 둥실 달걀 볶음밥: 파 썰기 → 재료를 팬에 → 팬 흔들며 볶기 → 접시에 긁어 담기 → 서빙 ═══
  function Fried() {
    var m = base(), CUT = 5, Lk = B.w * 0.78, lx = B.x - Lk / 2, ly = B.y, th = Math.min(B.h * 0.11, s * 0.038), ZA = 0.6, ZB = 1.0, i; m.st = "chop"; m.cuts = []; m.knife = null; m.pan = Pan("pan"); m.rubStep = 0.03; m.need = 3; m.avg = 0; m.even = 1; m.fire = 0; m.siz = 0; m.smoke = []; m.qCut = 1;
    look(B.x + cw * 0.08, B.y, 1.25);
    function add(k, n, r, ox, oy) { for (var i = 0; i < n; i++) { var a = i * 2.4, d = Math.sqrt((i + 0.5) / n) * pr * 0.5; m.pan.P.push({ k: k, r: r, x: Math.cos(a) * d + (ox || 0), y: Math.sin(a) * d + (oy || 0), vx: Math.cos(a) * s * 0.14, vy: Math.sin(a) * s * 0.14, a: rnd(0, 6), c: 0, still: 0, g: rnd(0.7, 1) }); } hit(0.3, 0.03); m.need--; if (!m.need) { m.st = "cook"; m.canPan = true; m.bout = m.pin = 1; look(S.x, S.y, 1.15); word("불을 켰어요", S.x, S.y - pr * 1.05, "#ffd95a", 0.8); GB.sfx.play("fire"); } }
    var over = function (o) { return hyp(o.x - S.x, o.y - S.y) < pr * 1.25; };
    m.press = function (p) {
      if (m.st !== "chop") return; if (p.x > lx - s * 0.04 && p.x < lx + Lk + s * 0.04 && Math.abs(p.y - ly) < B.h * 0.55) { var x = clamp(p.x, lx + Lk * 0.05, lx + Lk * 0.95); if (m.cuts.some(function (q) { return Math.abs(q - x) < Lk * 0.045; })) { var fr = []; for (i = 1; i <= CUT; i++) { var gx = lx + Lk * i / (CUT + 1); if (!m.cuts.some(function (q) { return Math.abs(q - gx) < Lk * 0.06; })) fr.push(gx); } if (!fr.length) return true; x = fr.sort(function (a, b) { return Math.abs(a - p.x) - Math.abs(b - p.x); })[0]; } /* 같은 데를 또 눌러도 옆 칸이 썰려요 */ m.cuts.push(x); m.cuts.sort(function (a, b) { return a - b; }); m.knife = { x: x, t: 1 }; GB.sfx.play("chop"); hit(0.22, 0.02); burst(x, ly, 4, ["#8ad060", "#cdeaa0"], 0.35, { g: 0 }); if (m.cuts.length >= CUT) done(); return true; }
    };
    function done() {
      var e = [lx].concat(m.cuts, [lx + Lk]), w = Lk / (CUT + 1), dv = 0; for (i = 1; i < e.length; i++) dv += Math.abs(e[i] - e[i - 1] - w); dv /= e.length - 1; m.qCut = clamp(1.15 - dv / w, 0.3, 1); word(m.qCut > 0.8 ? "고르게 송송!" : "송송!", B.x, B.y - B.h * 0.24, "#ffd95a", 0.95); GB.sfx.play(m.qCut > 0.8 ? "perfect" : "good"); m.st = "fill"; look(W / 2, H / 2, 1);
      m.item({ id: "board", x: B.x, y: B.y, r: B.h * 0.4, box: [B.w / 2, B.h / 2], to: function (o) { if (hyp(o.x - B.w * 0.3 - S.x, o.y - S.y) < pr * 1.4 || over(o)) { m.drop(o); m.back = { x: o.x, y: o.y, t: 0 }; m.leek = true; GB.sfx.play("scrub"); add("leek", 12, s * 0.017, 0, 0); word("쓱", S.x, S.y - pr * 0.9, "#c9f7d2", 0.8); return true; } } });
      m.item({ id: "rice", x: SD, y: H * 0.42, r: Math.min(s * 0.095, cw * 0.12), to: function (o) { if (over(o)) { m.drop(o); GB.sfx.play("place"); add("rice", 40, s * 0.0135); return true; } } });
      m.item({ id: "egg", x: SD, y: H * 0.72, r: s * 0.06, to: function (o) { if (over(o)) { m.drop(o); GB.sfx.play("crack"); add("egg", 9, s * 0.026, 0, 0); burst(S.x, S.y, 6, "#fff8ec", 0.5); word("톡!", S.x, S.y - pr * 0.9, "#fff", 0.8); return true; } } });
    }
    m.plated = function () { m.st = "serve"; m.toServe(); };
    m.update = function (dt) {
      m.tick(dt); if (m.knife) { m.knife.t -= dt * 5; if (m.knife.t <= -0.6) m.knife = null; } if (m.back) { m.back.t += dt * 3; if (m.back.t >= 1) m.back = null; }
      panTick(m.pan, dt, true); var P = m.pan.P, n = P.length; m.fire = lerp(m.fire, m.st === "cook" || m.st === "plate" ? (n ? 1 : 0) : 0, ease(0.05, dt)); m.pan.heat = lerp(m.pan.heat, m.pan.on ? m.fire : 0, ease(0.1, dt));
      if (m.st === "cook") {
        var sum = 0, sd = 0; P.forEach(function (q) { var mv = hyp(q.vx, q.vy) > s * 0.07; q.still = mv ? 0 : q.still + dt; if (m.pan.on) q.c += dt * 0.068 * (0.3 + 1.25 * (1 - (q.x * q.x + q.y * q.y) / (pr * pr))) * (mv ? 1.15 : 1) * (m.ready ? 0.55 : 1) * m.fire; }); var all = P.concat(m.got); all.forEach(function (q) { sum += q.c; }); m.avg = sum / Math.max(1, all.length); all.forEach(function (q) { sd += (q.c - m.avg) * (q.c - m.avg); }); m.sd = Math.sqrt(sd / Math.max(1, all.length));
        m.siz -= dt; if (m.pan.heat > 0.4 && m.siz <= 0) { GB.sfx.play("sizzle", 0.5 + 0.5 * m.pan.heat); m.siz = 0.32; }
        if (!m.ready && m.avg >= ZA) { m.ready = true; GB.sfx.play("good"); buzz(14); ring(S.x, S.y, pr * 1.2, "#ffe9a0"); word("노릇노릇!", S.x, S.y - pr * 0.8, "#ffd95a", 1); look(W / 2, H / 2, 1); }
        if (m.avg > ZB && !m.warn) { m.warn = true; GB.sfx.play("miss"); word("타요! 얼른 꺼내요", S.x, S.y - pr * 0.8, "#ffb09a", 0.85); }
        if (Math.random() < dt * (m.avg > ZB ? 12 : 4) * m.pan.heat) m.smoke.push({ x: m.pan.x + rnd(-0.5, 0.5) * pr, y: m.pan.y + rnd(-0.5, 0.5) * pr, t: 1, d: m.avg > ZB });
        if (m.avg > 0.4) m.pour(dt); else m.pan.lift = lerp(m.pan.lift, m.pan.on ? 0 : 1, 0.2);
      } else { m.pan.tilt = lerp(m.pan.tilt, 0, ease(0.004, dt)); m.pan.lift = lerp(m.pan.lift, m.pan.on ? 0 : 1, ease(0.01, dt)); m.got.forEach(function (q) { if (q.h > 0) q.h = Math.max(0, q.h - dt * 5); }); }
      m.smoke.forEach(function (q) { q.t -= dt * 0.9; }); m.smoke = m.smoke.filter(function (q) { return q.t > 0; });
    };
    m.score = function () { var a = m.avg, q = a >= ZA - 0.04 && a <= ZB + 0.04 ? 1 : a < ZA ? clamp(1 - (ZA - a) * 2, 0.2, 1) : clamp(1 - (a - ZB) * 2.2, 0.15, 1), ev = clamp(1.2 - m.sd * 3, 0.3, 1), pl = m.got.length / Math.max(1, m.got.length + m.fall); return 0.15 * m.qCut + 0.45 * q + 0.2 * ev + 0.2 * pl; };
    m.note = function () { var a = m.avg; return (a < ZA - 0.04 ? "조금 덜 볶았어요" : a > ZB + 0.04 ? "조금 탔어요" : "노릇하게 볶았어요") + (m.sd < 0.1 ? " · 색이 고르게" : " · 색이 조금 얼룩덜룩") + (m.fall ? " · 흘린 밥알 " + m.fall + "개" : ""); };
    m.step = function () { return { chop: 0, fill: 1, cook: m.ready ? 3 : 2, serve: m.out ? 5 : 4 }[m.st]; };
    m.hint = function () { return { chop: "파를 톡톡 눌러 썰어요 (" + m.cuts.length + " / " + CUT + ")", fill: "도마, 밥, 달걀을 팬으로 끌어다 넣어요", cook: m.over_ ? "접시 위에서 문질러 긁어 담아요" : m.ready ? "팬을 끌어 접시 위로 가져가요" : m.pan.held ? "좋아요, 살살 흔들어 섞어요" : "팬을 잡고 이리저리 흔들어 볶아요", serve: m.out ? "완성!" : "접시를 위로 밀어 서빙해요" }[m.st]; };
    function leek(c, x, y) {      // 파: 자른 자리마다 벌어져요
      var e = [0].concat(m.cuts.map(function (q) { return q - lx; }), [Lk]), n = e.length - 1; for (var i = 0; i < n; i++) { var off = (i - (n - 1) / 2) * s * 0.011, a = x - Lk / 2 + e[i] + off, w = e[i + 1] - e[i], k = (e[i] + w / 2) / Lk; U.box(c, a, y - th, w, th * 2, Math.min(th * 0.5, w * 0.3), k < 0.25 ? "#f4f8dc" : k < 0.5 ? "#c4e58f" : "#7cc258", lw(1.2), INK); U.line(c, [[a + w * 0.15, y - th * 0.4], [a + w * 0.85, y - th * 0.4]], lw(0.7), "rgba(255,255,255,.6)"); if (i === 0) for (var r = -2; r <= 2; r++) U.line(c, [[a, y + r * th * 0.3], [a - s * 0.03, y + r * th * 0.55]], lw(0.7), "#e8dcb0"); if (w > th) U.line(c, [[a + w * 0.1, y + th * 0.35], [a + w * 0.9, y + th * 0.35]], lw(0.5), "rgba(60,110,40,.4)"); }
    }
    m.draw = function (c, t) {
      counter(c, t); stove(c, t, m.fire); var bd = m.items.filter(function (o) { return o.id === "board"; })[0];
      if (!bd) { var bx = m.back ? lerp(m.back.x, B.x, m.back.t) : B.x, by = m.back ? lerp(m.back.y, B.y, m.back.t) : B.y; by += m.bk * H; board(c, bx, by, 0); if (m.st === "chop") { leek(c, B.x, B.y); for (var i = 1; i <= CUT; i++) { var gx = lx + Lk * i / (CUT + 1); if (!m.cuts.some(function (q) { return Math.abs(q - gx) < Lk * 0.06; })) { c.save(); c.setLineDash([s * 0.012, s * 0.01]); U.line(c, [[gx, ly - th * 2.1], [gx, ly + th * 2.1]], lw(1.2), "rgba(255,255,255,.95)"); c.restore(); } } } }
      if (m.st === "cook" && !m.over_) dial(c, m.avg / 1.3, ZA / 1.3, ZB / 1.3, m.ready, t);
      m.drawPlate(c, t); panDraw(c, m.pan, t);
      if (m.over_) { var k = Math.sin(t * 16) * pr * 0.12, sx = m.pan.x + pr * 0.25 + k, sy = m.pan.y - m.pan.lift * s * 0.035; c.save(); c.translate(sx, sy); c.rotate(-0.7); U.box(c, -pr * 0.1, -pr * 0.95, pr * 0.2, pr * 0.8, pr * 0.08, "#c98a55", lw(1.1), INK); U.box(c, -pr * 0.24, -pr * 0.22, pr * 0.48, pr * 0.42, pr * 0.08, "#e7b27a", lw(1.2), INK); c.restore(); }
      m.smoke.forEach(function (q) { c.save(); c.globalAlpha = q.t * 0.45; U.ell(c, q.x + Math.sin(q.t * 5) * 6, q.y - (1 - q.t) * s * 0.12, s * (0.05 - q.t * 0.03), s * (0.05 - q.t * 0.03), q.d ? "#5a4a4a" : "#fff"); c.restore(); });
      if (m.st === "cook" && !m.pan.held) { if (m.ready) { m.target(c, D.x, D.y, D.r * 1.08, t); m.guide(c, S.x, S.y, D.x - pr * 0.5, D.y, t); } else { arrow(c, S.x - pr * 0.6, S.y - pr * 0.1, 1, 0, t); arrow(c, S.x + pr * 0.6, S.y + pr * 0.25, -1, 0, t + 0.38); } }
      m.items.forEach(function (o) { var y = o.y - o.lift * s * 0.03; if (o.id === "board") { board(c, o.x, y, o.lift * s * 0.05); leek(c, o.x, y); } });
      m.items.forEach(function (o) { var y = o.y - o.lift * s * 0.03, i, a, d; if (o.id === "rice") { smallBowl(c, o.x, y, o.r, "#6fa8c9", o.lift * s * 0.04); for (i = 0; i < 26; i++) { a = i * 2.4; d = Math.sqrt(i / 26) * o.r * 0.7; bit(c, { k: "rice", r: s * 0.0105, c: 0, a: i }, o.x + Math.cos(a) * d, y + Math.sin(a) * d); } } else if (o.id === "egg") { shade(c, o.x, y + s * 0.012 + o.lift * s * 0.04, o.r * 0.8, o.r, 0.28); U.ell(c, o.x, y, o.r * 0.78, o.r, "#fff3dc", lw(1.3), INK); U.ell(c, o.x - o.r * 0.25, y - o.r * 0.4, o.r * 0.16, o.r * 0.24, "rgba(255,255,255,.9)"); } });
      if (m.st === "fill") { if (m.held) m.target(c, S.x, S.y, pr * 1.12, t); else { var g = m.items[0]; if (g) m.guide(c, g.x, g.y, S.x, S.y, t); } }
      if (m.knife) { var kt = m.knife.t > 0 ? 1 - m.knife.t : 1, ky = ly - B.h * 0.42 * (1 - Math.min(1, kt * 1.6)); c.save(); c.globalAlpha = m.knife.t < 0 ? 1 + m.knife.t / 0.6 : 1; c.translate(m.knife.x, ky); U.box(c, -s * 0.011, -B.h * 0.3, s * 0.022, B.h * 0.55, s * 0.008, "#eef3fa", lw(1.2), INK); U.box(c, -s * 0.018, B.h * 0.22, s * 0.036, B.h * 0.3, s * 0.014, "#8a5a38", lw(1.2), INK); hand(c, 0, B.h * 0.44, s * 0.05, 0, false, true); c.restore(); }
    };
    return m;
  }

  // ═══ 3. 무중력 국수: 늘리고 접기 → 냄비로 → 저어 삶기 → 그릇에 붓기 → 서빙 ═══
  function Noodle() {
    var m = base(), x0 = cx0 + cw * 0.12, span = cw * 0.76, y0 = B.y, ZA = 0.72, ZB = 0.92, rx = x0 + span * 0.14, ry = y0; m.st = "pull"; m.k = 0; m.e = 0.14; m.ve = 0; m.strain = 0; m.snap = 0; m.wob = 0; m.vw = 0; m.pan = Pan("pot"); m.bowl = true; m.rubStep = 0.075; m.boil = 0; m.E = 0; m.fire = 0; m.total = 8; m.bub = 0; m.wait = 0; look(W, H / 2, 1.12);
    m.press = function (p) { if (m.st === "pull") { if (hyp(p.x - rx, p.y - ry) < s * 0.2) { m.grab = { gx: rx - p.x, gy: ry - p.y }; buzz(6); GB.sfx.play("squish"); } else word("반죽 끝을 잡아요", rx, ry - s * 0.12, "#fff", 0.6); return true; } if (m.st === "boil" && !m.ready && hyp(p.x - S.x, p.y - S.y) < pr * 1.05) { m.stir = { x: p.x, y: p.y }; return true; } };
    m.stroke = function (p) { if (m.stir) { var dx = p.x - m.stir.x, dy = p.y - m.stir.y; m.E = Math.min(1, m.E + hyp(dx, dy) / s * 0.8); m.pan.P.forEach(function (q) { var d = hyp(q.x + S.x - p.x, q.y + S.y - p.y); if (d < pr * 0.7) { q.vx += dx * 9 * (1 - d / pr); q.vy += dy * 9 * (1 - d / pr); q.a += (dx - dy) / pr * 0.5; } }); m.stir = { x: p.x, y: p.y }; if (Math.random() < 0.12) GB.sfx.play("swish"); } };
    m.release = function () { m.grab = null; m.stir = null; };
    function fold() { m.k++; m.rdy = false; m.strain = 0; m.vw = 14; hit(m.bad ? 0.3 : 0.5, 0.05); GB.sfx.play("place"); GB.sfx.play(m.bad ? "good" : "perfect"); word(Math.pow(2, m.k) + "가닥!", x0 + span * 0.3, y0 - s * 0.2, m.bad ? "#c9f7d2" : "#ffd95a", 0.85 + m.k * 0.1); burst(x0 + s * 0.06, y0, 10 + m.k * 3, ["#fff6e2", "#ffffff"], 0.6, { g: 0 }); m.bad = false; if (m.k >= 4) { m.st = "carry"; m.grab = null; GB.sfx.hum(0); look(W / 2, H / 2, 1); m.item({ id: "nd", x: B.x, y: B.y, r: s * 0.13, to: function (o) { if (hyp(o.x - S.x, o.y - S.y) < pr * 1.3) { m.drop(o); for (var i = 0; i < 9; i++) { var a = i * 2.4, d = Math.sqrt(i / 9) * pr * 0.45; m.pan.P.push({ k: "nd", r: pr * 0.36, x: Math.cos(a) * d, y: Math.sin(a) * d, vx: Math.cos(a) * s * 0.4, vy: Math.sin(a) * s * 0.4, a: rnd(0, 6), w: rnd(0, 6), c: 0, g: 0.5 }); } m.st = "boil"; m.bout = m.pin = 1; GB.sfx.play("bighit", 0.4); GB.sfx.play("bubble"); hit(0.45, 0.04); word("퐁당!", S.x, S.y - pr * 0.8, "#bfeaff", 1); burst(S.x, S.y, 16, ["#d8f2fa", "#ffffff"], 0.9, { g: 0.3 }); look(S.x, S.y, 1.15); return true; } } }); } }
    m.plated = function () { m.st = "serve"; m.toServe(); };
    m.update = function (dt) {
      m.tick(dt); m.vw += (-m.wob * 300 - m.vw * 7) * dt; m.wob += m.vw * dt; m.fire = lerp(m.fire, m.st === "serve" ? 0 : 1, ease(0.1, dt)); panTick(m.pan, dt, true); m.pan.heat = lerp(m.pan.heat, m.pan.on ? m.fire : 0, ease(0.1, dt));
      if (m.st === "pull") {
        var e0 = m.e, p = m.pos && m.grab && toWorld(m.pos.x, m.pos.y); if (p) { rx = lerp(rx, p.x + m.grab.gx, ease(0.00001, dt)); ry = lerp(ry, clamp(p.y + m.grab.gy, y0 - H * 0.2, y0 + H * 0.2), ease(0.0001, dt)); } else { ry = lerp(ry, y0, 0.08); if (!m.rdy) rx = lerp(rx, x0 + span * Math.min(m.e, 0.24), 0.05); }
        rx = clamp(rx, x0 + span * 0.07, x0 + span * 1.05); m.e = (rx - x0) / span; m.ve = lerp(m.ve, (m.e - e0) / Math.max(dt, 0.004), 0.35); var ten = clamp((m.e - 0.25) / 0.6, 0, 1.2), fast = m.ve > [4.6, 4, 3.5, 3][Math.min(m.k, 3)] && m.e > 0.3;
        if (p && m.e > 0.28) GB.sfx.hum(130 + ten * 260 + m.k * 40, 0.05 + ten * 0.1); else GB.sfx.hum(0); if (fast) m.strain += dt * 6; else if (m.e > ZB) m.strain += dt * (0.7 + (m.e - ZB) * 10); else m.strain = Math.max(0, m.strain - dt * 1.4);
        if (m.strain >= 1) { m.snap++; m.bad = true; m.strain = 0; m.rdy = false; m.grab = null; m.vw = 22; hit(0.45, 0.04); GB.sfx.hum(0); GB.sfx.play("crack"); word("툭! 한 가닥 끊어졌어요", (x0 + rx) / 2, y0 - s * 0.16, "#ffd0c8", 0.65); return; }
        if (!m.rdy && m.e >= ZA && !fast) { m.rdy = true; m.vw = 9; GB.sfx.play("click"); buzz(14); ring(rx, ry, s * 0.09, "#ffe9a0"); word("쭉!", (x0 + rx) / 2, y0 - s * 0.14, "#bfeaff", 0.9); } if (m.rdy && m.e < 0.28) fold();
      } else if (m.st === "boil") {
        m.E = Math.max(0, m.E - dt * 0.5); if (!m.ready) { m.boil += dt * (0.06 + 0.17 * m.E); m.pan.P.forEach(function (q) { q.c = m.boil; q.vx += Math.cos(q.a + m.t) * s * 0.12 * dt * 6; q.vy += Math.sin(q.a + m.t) * s * 0.12 * dt * 6; }); if (m.boil >= 1) { m.ready = true; m.canPan = true; m.stir = null; GB.sfx.play("good"); buzz(14); ring(S.x, S.y, pr * 1.2, "#ffe9a0"); word("쫄깃하게 익었어요!", S.x, S.y - pr * 0.8, "#ffd95a", 0.8); look(W / 2, H / 2, 1); } } else { m.wait += dt * (m.pan.on ? 1 : 0); m.pour(dt); }
        m.bub -= dt; if (m.bub <= 0 && m.pan.on) { GB.sfx.play("bubble", 0.6); m.bub = 0.3; }
      } else { m.pan.tilt = lerp(m.pan.tilt, 0, ease(0.004, dt)); m.pan.lift = lerp(m.pan.lift, m.pan.on ? 0 : 1, ease(0.01, dt)); m.got.forEach(function (q) { if (q.h > 0) q.h = Math.max(0, q.h - dt * 5); }); }
    };
    m.score = function () { return clamp(1 - m.snap * 0.18 - (m.wait > 9 ? 0.2 : 0), 0.2, 1); };
    m.note = function () { return "16가닥" + (m.snap ? " · 끊어짐 " + m.snap + "번" : " · 한 번도 안 끊어짐") + (m.wait > 9 ? " · 조금 불었어요" : " · 쫄깃하게 삶음"); };
    m.step = function () { return { pull: m.k, carry: 4, boil: m.ready ? 6 : 5, serve: m.out ? 8 : 7 }[m.st]; };
    m.hint = function () { return { pull: m.rdy ? "이제 왼손으로 가져와 접어요" : m.grab && m.strain > 0.25 ? "살살! 끊어지겠어요" : m.k === 0 ? "반죽 끝을 잡고 오른쪽으로 쭉" : "다시 쭉 늘려요", carry: "국수를 냄비에 넣어요", boil: m.over_ ? "그릇 위에서 흔들어 부어요" : m.ready ? "냄비를 끌어 그릇 위로 가져가요" : "빙글빙글 저어 주세요", serve: m.out ? "완성!" : "그릇을 위로 밀어 서빙해요" }[m.st]; };
    function strands(c, ax, ay, bx, by, n, e, t) {
      var slack = clamp(1 - (e - 0.1) / 0.62, 0, 1), th = s * 0.075 * Math.pow(n, -0.62) * (1.25 - 0.62 * clamp(e, 0, 1)), gap = Math.min(s * 0.17, th * 1.25 * n) / Math.max(1, n - 1), red = clamp(m.strain, 0, 1), col = mix([255, 240, 200], [255, 130, 100], red), i, z, all = [];
      for (i = 0; i < n; i++) { var o = (i - (n - 1) / 2) * gap, amp = slack * s * 0.05 * (i % 2 ? 1 : -1) + m.wob * s * 0.05 * (i % 2 ? 1 : -1), a = []; for (z = 0; z <= 16; z++) { var u = z / 16, bow = Math.sin(u * Math.PI); a.push([lerp(ax, bx, u), lerp(ay, by, u) + o * (0.45 + 0.55 * bow) - amp * bow + Math.sin(t * 2.2 + i * 0.7 + u * 7) * s * 0.008 * bow * (0.3 + slack) + (red > 0.2 ? Math.sin(t * 70 + i) * s * 0.004 * bow : 0)]); } all.push(a); }
      all.forEach(function (a) { U.line(c, a.map(function (q) { return [q[0] + s * 0.006, q[1] + s * 0.02]; }), th, "rgba(60,26,10,.16)"); }); all.forEach(function (a) { U.line(c, a, th + lw(1.6), INK); U.line(c, a, th, col); if (th > s * 0.014) U.line(c, a.map(function (q) { return [q[0], q[1] - th * 0.24]; }), th * 0.2, "rgba(255,255,255,.75)"); }); return col;
    }
    m.draw = function (c, t) {
      counter(c, t); stove(c, t, m.fire); var bdy = B.y + m.bk * H; board(c, B.x, bdy, 0); for (var i = 0; i < 18; i++) U.ell(c, B.x + Math.cos(i * 2.4) * B.w * 0.4 * Math.sqrt(i / 18), bdy + Math.sin(i * 2.4) * B.h * 0.4 * Math.sqrt(i / 18), s * 0.012, s * 0.008, "rgba(255,255,255,.5)");
      if (m.st === "boil" && !m.over_) dial(c, m.boil * 0.75, 0.75, 1, m.ready, t);
      m.drawPlate(c, t, function (x, y) { if (m.got.length || m.on) round(c, x, y, D.r * 0.78, "#ffdf9a", lw(0.7)); }); panDraw(c, m.pan, t, m.st === "serve" ? null : clamp(m.boil * 0.55, 0, 0.6));
      if (m.st === "pull") {
        var zx = m.rdy ? x0 + span * 0.17 : x0 + span * (ZA + ZB) / 2; c.save(); c.setLineDash([s * 0.016, s * 0.014]); c.lineWidth = lw(1.7); c.strokeStyle = m.rdy ? "#ffd95a" : "#fff"; c.beginPath(); c.ellipse(zx, y0, span * 0.09, s * 0.1 * (1 + 0.06 * Math.sin(t * 6)), 0, 0, 7); c.stroke(); c.restore(); var col = strands(c, x0 + s * 0.03, y0, rx - s * 0.03, ry, Math.pow(2, m.k), m.e, t); if (m.rdy) U.glow(c, rx, ry, s * 0.15, "255,225,130", 0.7);
        U.ell(c, x0, y0, s * 0.045, s * 0.055, col, lw(1.3), INK); U.ell(c, rx, ry, s * 0.042, s * 0.05, col, lw(1.3), INK); hand(c, x0 - s * 0.012, y0 + s * 0.03, s * 0.062, 0.5, true, true); hand(c, rx + s * 0.012, ry + s * 0.03, s * 0.062, -0.5, false, true); if (!m.grab) arrow(c, m.rdy ? rx - s * 0.12 : rx + s * 0.13, y0 - s * 0.1, m.rdy ? -1 : 1, 0, t);
      }
      m.items.forEach(function (o) { if (o.id !== "nd") return; var y = o.y - o.lift * s * 0.03, w = s * 0.17; if (!m.held) m.guide(c, B.x, B.y, S.x, S.y, t); else m.target(c, S.x, S.y, pr * 1.12, t); strands(c, o.x - w, y, o.x + w, y, 16, 0.45, t); hand(c, o.x - w, y + s * 0.03, s * 0.062, 0.5, true, true); hand(c, o.x + w, y + s * 0.03, s * 0.062, -0.5, false, true); });
      if (m.st === "boil" && !m.ready) { var qx = m.stir ? m.stir.x : S.x + Math.cos(t * 2.4) * pr * 0.5, qy = m.stir ? m.stir.y : S.y + Math.sin(t * 2.4) * pr * 0.5; [-1, 1].forEach(function (k) { U.line(c, [[qx + k * s * 0.008, qy], [qx + pr * 0.7 + k * s * 0.02, qy + pr * 1.0]], lw(3.4), INK); U.line(c, [[qx + k * s * 0.008, qy], [qx + pr * 0.7 + k * s * 0.02, qy + pr * 1.0]], lw(1.7), "#e8a25c"); }); hand(c, qx + pr * 0.62, qy + pr * 0.88, s * 0.056, -0.5, false, true); }
      if (m.st === "boil" && m.ready && !m.pan.held) { m.target(c, D.x, D.y, D.r * 1.08, t); m.guide(c, S.x, S.y, D.x - pr * 0.5, D.y, t); }
    };
    return m;
  }

  // ── 차림표와 진행 ─────────────────────────
  var LIST = [
    { id: "dish_star_riceball", name: "별쌀 주먹밥", how: "속 넣고 꾹꾹 쥐어 세모로", lv: "쉬움", make: Rice },
    { id: "dish_float_friedrice", name: "둥실 달걀 볶음밥", how: "썰고, 볶고, 긁어 담기", lv: "쉬움", make: Fried },
    { id: "dish_gravity_noodle", name: "무중력 국수", how: "늘리고 접어 냄비에 삶기", lv: "보통", make: Noodle },
  ];
  // 21가지: [요리, 손질, 불, 담기]
  var PLAN = [
    ["첫 가게 요리"], ["별쌀 주먹밥", "속을 넣고 꾹꾹 쥐기", "", "김을 둘러 접시로", 1], ["둥실 달걀 볶음밥", "파 송송 썰기", "팬을 흔들어 볶기", "긁어서 소복하게", 1], ["튜브 우유 수프", "튜브를 돌돌 말아 짜기", "냄비를 저어 끓이기", "컵에 붓고 우유로 그림"], ["무중력 오믈렛", "뜬 달걀을 톡 깨서 풀기", "팬을 기울여 얇게 펴고 돌돌 말기", "굴려 담고 케첩"], ["성운꿀 토스트", "빵 도톰하게 썰기", "뒤집개로 눌러 굽고 뒤집기", "꿀을 실처럼 늘어뜨리기"], ["정거장 정식", "고기 썰기", "고기 팬과 국 냄비를 함께 보기", "칸마다 나눠 담기"],
    ["사냥 재료 요리"], ["무중력 국수", "늘리고 접어 16가닥", "저어서 삶기", "냄비째 부어 담기", 1], ["매운 이끼 비빔밥", "이끼와 고추 썰기", "돌솥에 눌러 누룽지", "양손 숟가락으로 비비기"], ["자갈 감자 크로켓", "으깨서 빵가루에 굴리기", "기름에서 굴리며 튀기기", "뜰채로 건져 탁탁 털기"], ["별똥별 만두", "소를 다져 별 모양으로 집기", "찜통 김 조절하기", "찜통째 끌어와 뚜껑 열기"], ["녹슨 달팽이 버터구이", "껍데기에서 살살 돌려 빼기", "팬을 기울여 버터 끼얹기", "껍데기에 도로 담기"], ["배관쥐 나선 꼬치", "고기를 썰어 꼬치에 꿰기", "석쇠에서 돌리며 양념 붓질", "가지런히 올리기"],
    ["종족 요리"], ["자갈 튀김", "감자를 길쭉하게 썰기", "두 번 튀기기", "소금을 뿌려 흔들어 담기"], ["정동석 빵", "반죽 치대기", "화덕에서 부푸는 것 보기", "망치로 쪼개 결정 보이기"], ["용암 스튜", "감자와 고기 깍둑썰기", "넘칠 때마다 뚜껑 열기", "냄비째 부어 담기"], ["운석 갑각 소금구이", "소금을 덮어 토닥이기", "화덕에 굽기", "소금 껍질 깨서 꺼내기"], ["달빛 젤리 푸딩", "꿀 젤리 섞기", "냉각대에서 흔들어 굳히기", "접시에 엎어 톡"], ["구름 솜사탕", "꿀 녹이기", "막대로 구름 감기", "설탕 비 뿌리기"], ["결정 과일 타르트", "과일을 결 따라 썰기", "타르트 굽기", "과일을 동그랗게 올리기"], ["성운꿀 결정 빙수", "얼음 얼리기", "손잡이를 돌려 갈기", "그릇을 돌려 가며 산 쌓기"],
    ["특선"], ["철갑 대왕게 통찜", "다리를 비틀어 떼기", "큰 찜통에 찌기", "뚜껑을 열고 통째로 담기"],
  ];
  var g = null, cur = null, time = 0, shown = false;
  function css() {
    var st = document.createElement("style");
    st.textContent = "#hud{display:none!important}.lab-t{left:var(--tlx);right:var(--r);top:var(--t);text-align:center;color:#fff;font-family:var(--font-title);font-size:max(24px,calc(34px*var(--u)));text-shadow:0 3px 0 #3a1d10,0 0 12px rgba(0,0,0,.6);pointer-events:none}.lab-t small{display:block;font-family:var(--font-body);font-weight:700;font-size:max(15px,calc(17px*var(--u)));margin-top:4px;text-shadow:0 1px 4px #000,0 0 3px #000}" +
      ".lab-c{left:max(var(--l),var(--tlx));right:max(var(--r),var(--brx));top:calc(var(--t) + 96px*var(--u));bottom:calc(var(--b) + 78px*var(--u));display:flex;gap:calc(16px*var(--u));justify-content:center;align-items:center}" +
      ".lab-c button{flex:1 1 0;max-width:300px;height:min(100%,340px);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(7px*var(--u));padding:10px;background:var(--cream);border:3.5px solid var(--ink);border-radius:24px;box-shadow:0 6px 0 #8a5b38,0 14px 26px rgba(10,8,30,.4);color:var(--text);transition:transform .15s var(--ease-soft)}.lab-c button:active{transform:translateY(4px)}" +
      ".lab-c img{height:46%;max-width:86%;object-fit:contain}.lab-c b{font-family:var(--font-title);font-weight:400;font-size:max(18px,calc(24px*var(--u)))}.lab-c span{font-size:max(14px,calc(16px*var(--u)));font-weight:700;line-height:1.3}.lab-c i{font-style:normal;font-weight:700;font-size:14px;background:var(--orange);border:2px solid #7a3a0e;border-radius:12px;padding:2px 11px}" +
      ".lab-b{left:0;right:0;bottom:var(--b);display:flex;justify-content:center;gap:12px;pointer-events:none}.lab-b .btn{pointer-events:auto;padding:0 22px}.lab-back{left:var(--tlx);top:var(--t)}" +
      ".lab-row{display:flex;flex-direction:column;gap:2px;padding:9px 12px;border-radius:13px;background:rgba(160,105,50,.13);font-weight:700;font-size:16px;line-height:1.35;flex:0 0 auto}.lab-row b{color:var(--rust)}.lab-row span{font-size:15px}";
    document.head.appendChild(st);
  }
  function menu() {
    g = null; cur = null; GB.sfx.hum(0); var ui = GB.ui; ui.setPanel([]);
    ui.setOverlay([
      ui.el("div", { class: "lab-t" }, ["조작 시험판", ui.el("small", { text: "조리대를 위에서 내려다보며 만들어요" })]),
      ui.el("div", { class: "lab-c" }, LIST.map(function (d) { return ui.el("button", { type: "button", onclick: function () { GB.sfx.play("tap"); start(d); } }, [ui.el("img", { src: GB.config.assetDir + d.id + ".png", alt: "" }), ui.el("b", { text: d.name }), ui.el("span", { text: d.how }), ui.el("i", { text: d.lv })]); })),
      ui.el("div", { class: "lab-b" }, [ui.button("요리 21가지 조작안 보기", plan), ui.button("내 게임으로", function () { window.location.href = window.location.pathname; })]),
    ]);
  }
  function plan() {
    var ui = GB.ui; ui.balloon({ title: "요리 21가지 조작안", content: ui.el("div", { class: "b-scroll" }, PLAN.map(function (p) { return p.length === 1 ? ui.el("div", { class: "sec", text: p[0] }) : ui.el("div", { class: "lab-row" }, [ui.el("b", { text: p[0] + (p[4] ? " (시험판)" : "") }), ui.el("span", { text: "손질: " + p[1] }), p[2] ? ui.el("span", { text: (/냉각대|솜|갈기|감기/.test(p[2]) ? "기계: " : "불: ") + p[2] }) : null, ui.el("span", { text: "담기: " + p[3] })]); })), buttons: [{ label: "닫기" }] });
  }
  function start(d) {
    cur = d; time = 0; shown = false; fx.bits = []; fx.words = []; fx.ring = []; fx.stop = fx.shake = 0; size(); cam.x = W / 2; cam.y = H / 2; cam.z = 1; look(W / 2, H / 2, 1); side = d.make === Rice; size(); g = d.make();
    GB.ui.closeAll(); var back = GB.ui.rb("exit", "", menu, "sq lab-back", 27); back.setAttribute("aria-label", "나가기"); GB.ui.setOverlay([back]);
  }
  function finish() {
    shown = true; GB.sfx.hum(0); var q = g.score(), n = q >= 0.85 ? 3 : q >= 0.55 ? 2 : 1, d = cur; GB.sfx.play("ding"); if (n === 3) GB.sfx.play("cheer");
    GB.ui.balloon({ title: d.name + " " + "★".repeat(n) + "☆".repeat(3 - n), text: g.note() + " · " + time.toFixed(1) + "초", closable: false,
      buttons: [{ label: "다른 요리", onClick: menu }, { label: "다시 하기", cls: "primary", onClick: function () { start(d); } }] });
  }
  GB.scenes.lab = {
    title: "", assetGroup: "cook",
    enter: function () { css(); this.panel(); },
    panel: function () { var w0 = W, h0 = H; size(); if (!g) menu(); else if (!shown && (Math.abs(W - w0) > 2 || Math.abs(H - h0) > 2)) start(cur); },      // 접거나 펴면 그 요리를 처음부터
    resize: function () { this.panel(); },
    pointer: function (ty, x, y) { if (g && !shown) g.ptr(ty, x, y); },
    update: function (dt) {
      if (g && !shown && dt > 0.0005) { if (fx.stop > 0) fx.stop -= dt; else { time += dt; camTick(dt); g.update(dt); if (g.over) finish(); } }
      fxTick(dt); return true;
    },
    draw: function (c, w, h, t) {
      if (!g) { size(); counter(c, t); c.fillStyle = "rgba(60,30,18,.35)"; c.fillRect(0, 0, W, H); return; }
      c.save(); if (fx.shake > 0) c.translate(Math.sin(t * 83) * fx.shake * s * 0.014, Math.cos(t * 97) * fx.shake * s * 0.014);
      c.translate(W / 2, H / 2); c.scale(cam.z, cam.z); c.translate(-cam.x, -cam.y); g.draw(c, t); fxDraw(c); c.restore();
      if (shown) return;
      // 위: 할 일 한 줄 + 단계 점
      var fsz = Math.max(17, Math.min(27, s * 0.05)), hx = W / 2 + (f.tlx > f.l ? 20 : 0), hy = f.t + fsz * 0.95; var q = g.hint(); c.save(); c.font = GB.font(fsz, 400, true); var tw = c.measureText(q).width; c.restore(); U.box(c, hx - tw / 2 - fsz * 0.8, hy - fsz * 0.85, tw + fsz * 1.6, fsz * 1.7, fsz * 0.85, "rgba(51,37,74,.92)", 2.5, "#fff"); text(c, q, hx, hy + fsz * 0.04, fsz, "#fff", 1, true);
      U.box(c, hx - (g.total * 0.025 + 0.012) * s, hy + fsz * 1.55 - s * 0.024, (g.total * 0.05 + 0.024) * s, s * 0.048, s * 0.024, "rgba(51,37,74,.8)");
      for (var i = 0; i < g.total; i++) { var on = i < g.step(), dx = hx + (i - (g.total - 1) / 2) * s * 0.05; star(c, dx, hy + fsz * 1.55, s * (on ? 0.02 : 0.016), on ? "#ffd95a" : "rgba(255,255,255,.35)", lw(0.8)); }
    },
    _g: function () { return g; }, _k: function () { return { B: B, S: S, D: D, PS: PS, pr: pr, SD: SD, s: s, cam: cam, W: W, H: H }; }, _start: function (i) { start(LIST[i]); }, _fx: fx,
  };
})();
