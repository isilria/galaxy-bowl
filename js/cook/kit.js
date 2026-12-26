/* 직접 조리 도구 모음 — 위에서 내려다보는 조리대의 자리, 카메라, 손맛 효과, 바닥 그리기
   좌표는 모두 화면 높이를 1000으로 본 단위(u)예요. 화면 px는 여기서만 다뤄요(toWorld, begin).
   왼쪽 600u가 화구 쪽(S 큰 화구 · 뒷줄 작은 화구 · OV 오븐), 오른쪽이 조리대(B 도마 · D 접시 · side 재료 그릇 · PS 배식구) */
GB.cookKit = (function () {
  var INK = "#43281a", U = GB.sart, s = 1000, K = { INK: INK, s: s, H: 1000, W: 1440 }, cam = K.cam = { x: 720, y: 500, z: 1, tx: 720, ty: 500, tz: 1 }, V = { k: 1, x: 0, y: 0, w: 1, h: 1 };
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function hyp(a, b) { return Math.sqrt(a * a + b * b); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function hex(c) { return typeof c !== "string" ? c : c.charAt(0) !== "#" ? c.match(/\d+/g).slice(0, 3).map(Number) : [1, 3, 5].map(function (i) { return parseInt(c.substr(i, 2), 16); }); }
  function mix(p, q, t) { p = hex(p); q = hex(q); t = clamp(t, 0, 1); return "rgb(" + [0, 1, 2].map(function (i) { return Math.round(lerp(p[i], q[i], t)); }).join(",") + ")"; }
  function ease(k, dt) { return 1 - Math.pow(k, dt); }
  function lw(k) { return 6.5 * (k || 1); }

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
    fx.words.forEach(function (w) { var k = w.t < 0.12 ? 0.5 + w.t / 0.12 * 0.75 : 1.25 - Math.min(0.25, (w.t - 0.12) * 2); text(c, w.s, w.x, w.y - w.t * s * 0.08, s * 0.085 * w.z * k * Math.min(1, 7 / Math.max(1, String(w.s).length)), w.c, Math.min(1, (0.95 - w.t) * 4), true); });
  }
  function text(c, q, x, y, size, col, al, title) { c.save(); c.globalAlpha = al == null ? 1 : al; c.font = GB.font(size, title ? 400 : 700, title); c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = Math.max(4, size * 0.24); c.strokeStyle = "#3a1d10"; c.strokeText(q, x, y); c.fillStyle = col || "#fff"; c.fillText(q, x, y); c.restore(); }

  function arrow(c, x, y, dx, dy, t) {      // 쓸어야 할 쪽으로 흐르는 화살표
    var k = (t * 1.3) % 1, L = s * 0.2, a = Math.sin(k * Math.PI); x += dx * L * k; y += dy * L * k; c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(Math.atan2(dy, dx));
    [[lw(5), INK], [lw(2.6), "#fff6d8"]].forEach(function (q) { U.line(c, [[-s * 0.07, 0], [s * 0.05, 0]], q[0], q[1]); U.line(c, [[s * 0.012, -s * 0.034], [s * 0.05, 0], [s * 0.012, s * 0.034]], q[0], q[1]); }); c.restore();
  }

  // ── 자리 ─────────────────────────────
  // (vx, vy, vw, vh) 무대에서 쓸 수 있는 px 자리. 높이 1000u가 다 보이고, 너비는 1440u보다 좁아지지 않아요
  K.size = function (vx, vy, vw, vh) {
    V.k = Math.min(vh / 1000, vw / 1440); V.w = vw; V.h = vh; K.W = vw / V.k; K.top = (vh / V.k - 1000) / 2; V.x = vx; V.y = vy + K.top * V.k; K.k = V.k;
    var free = K.W - 1440, left = K.cx0 = 600 + free * 0.3, sx = left / 2, cw = K.W - left, gx = left + cw / 2; K.gx = gx; K.cw = cw;
    K.S = { x: sx, y: 735, r: 215 }; K.SP = { x: sx, y: 670 }; K.OV = { x: sx, y: 220, mx: sx, my: 245, w: 440, h: 150 };
    K.B = { x: gx - 95, y: 655, w: 600, h: 440 }; K.D = { x: gx - 10, y: 655, r: 225 }; K.D2 = { x: gx + 255, y: 655, r: 160 }; K.PS = { x: gx, y: 65 };
    K.side = [{ x: gx + 315, y: 530 }, { x: gx + 315, y: 760 }, { x: gx + 315, y: 330 }];
  };
  K.small = function (n) { return (n <= 2 ? [0] : n <= 4 ? [-170, 0, 170] : [-208, -104, 0, 104, 208]).map(function (d) { return { x: K.S.x + d, y: 430 }; }); };
  K.toWorld = function (x, y) { return { x: ((x - V.x) / V.k - K.W / 2) / cam.z + cam.x, y: ((y - V.y) / V.k - 500) / cam.z + cam.y }; };
  K.toView = function (x, y) { return { x: ((x - cam.x) * cam.z + K.W / 2) * V.k + V.x, y: ((y - cam.y) * cam.z + 500) * V.k + V.y }; };
  K.near = function (u) { return Math.max(u, 26 / V.k / cam.z); };      // 손가락 끝만큼은 언제나 눌리게 (26px)
  K.look = function (x, y, z, now) { cam.tx = x; cam.ty = y; cam.tz = z; if (now) { cam.z = z; cam.x = clamp(x, K.W / 2 / z, K.W - K.W / 2 / z); cam.y = clamp(y, 500 / z, 1000 - 500 / z); } };
  K.lookAll = function () { K.look(K.W / 2, 500, 1); };
  K.lookBoard = function () { K.look(K.gx, 640, 1.12); };
  K.lookStove = function () { K.look(K.S.x, 680, 1.1); };
  K.camTick = function (dt) {
    var k = ease(0.03, dt); cam.z = lerp(cam.z, cam.tz, k); var hx = K.W / 2 / cam.z, hy = 500 / cam.z;
    cam.x = clamp(lerp(cam.x, clamp(cam.tx, K.W / 2 / cam.tz, K.W - K.W / 2 / cam.tz), k), hx, K.W - hx); cam.y = clamp(lerp(cam.y, clamp(cam.ty, 500 / cam.tz, 1000 - 500 / cam.tz), k), hy, 1000 - hy);
  };
  K.begin = function (c, t) {      // 여기부터는 u 단위로 그려요
    c.save(); c.translate(V.x, V.y); c.scale(V.k, V.k); if (fx.shake > 0) c.translate(Math.sin(t * 83) * fx.shake * 14, Math.cos(t * 97) * fx.shake * 14);
    c.translate(K.W / 2, 500); c.scale(cam.z, cam.z); c.translate(-cam.x, -cam.y);
  };
  K.end = function (c) { c.restore(); };

  function round(c, x, y, r, col, l) { U.ell(c, x, y, r, r, col, l == null ? lw(1.2) : l, INK); }
  function shade(c, x, y, a, b, al) { U.ell(c, x, y, a, b == null ? a : b, "rgba(60,26,10," + (al || 0.26) + ")"); }
  // 두 번째·세 번째 가게는 바탕이 달라요 (그림이 있을 때만)
  function vn(id) { var q = id + "_" + K.shop; return K.shop > 1 && GB.cookArt.has(q) ? q : id; }
  var PROPS = [["ck_prop_jars", 790, 222, 1], ["ck_prop_bottles", 1040, 216, 1], ["ck_prop_herb", 700, 344, 0.72], ["ck_prop_crock", 1300, 262, 0.72], ["ck_prop_towel", 1290, 945, 1]];
  function tiled(c, id, x, y, w, h) { var im = GB.cookArt.image(id); if (!im) return false; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); for (var i = x; i < x + w; i += 1000) for (var j = -1000; j < y + h; j += 1000) c.drawImage(im, i, j, 1001, 1001); c.restore(); return true; }
  // 바닥: 왼쪽 화구 쪽, 오른쪽 조리대, 배식구
  // 캠핑: 원정지 땅 + 롤 테이블 + 아이스박스·랜턴 + 돗자리 (K.camp = { area, n })
  var GROUND = { pipes: "ck_ground_pipes", field: "ck_ground_field", sea: "ck_ground_sea", desert: "ck_ground_sand", peak: "ck_ground_peak" };
  function campFloor(c, t) {
    var y0 = -K.top - 60, h = 1000 + K.top * 2 + 120, A = GB.cookArt, g = GROUND[K.camp.area] || GROUND.pipes;
    if (!tiled(c, g, -60, y0, K.W + 120, h)) { c.fillStyle = "#c99a6a"; c.fillRect(-60, y0, K.W + 120, h); }
    U.glow(c, 120, 60, 620, "255,214,150", 0.35);
    var tw = Math.min(K.cw - 10, 900); K.shade(c, K.gx + 18, 620, tw * 0.5, 380, 0.22); A.put(c, "ck_camp_table", K.gx, 600, { sx: tw / 840, sy: 1 });
    var P = K.PS; A.put(c, "ck_camp_mat", P.x, P.y + 4);
    K.shade(c, K.OV.x + 12, K.OV.y + 16, 200, 150, 0.2); A.put(c, "ck_cooler", K.OV.x, K.OV.y + 10);
    A.put(c, "ck_lantern", 70, 64, { s: 0.62 }); U.glow(c, 70, 64, 150, "255,230,150", 0.35 + 0.05 * Math.sin(t * 3));
    if (!K.busy) { A.put(c, "ck_enamel_mug", K.W - 90, 880, { s: 0.6, rot: 0.5 }); }
  }
  K.floor = function (c, t) {
    if (K.camp) { campFloor(c, t); return; }
    var x0 = K.cx0, W = K.W + 60, y0 = -K.top - 60, h = 1000 + K.top * 2 + 120, i, k;
    if (!tiled(c, vn("ck_counter"), x0, y0, W - x0, h)) {
      c.fillStyle = "#d79a62"; c.fillRect(x0, y0, W - x0, h);
      for (i = -2; i < 8; i++) { c.fillStyle = i % 2 ? "rgba(255,220,170,.10)" : "rgba(120,60,20,.07)"; c.fillRect(x0, i * 166, W - x0, 166); U.line(c, [[x0, i * 166], [W, i * 166]], lw(0.6), "rgba(90,48,22,.4)"); for (k = 0; k < 3; k++) { var x = x0 + (((i + 3) * 0.41 + k * 0.33) % 1) * (W - x0); U.line(c, [[x, i * 166], [x, i * 166 + 166]], lw(0.5), "rgba(90,48,22,.28)"); U.line(c, [[x + 60, i * 166 + 66], [x + 150, i * 166 + 73]], lw(0.4), "rgba(120,66,30,.25)"); } }
    }
    if (!tiled(c, vn("ck_floor"), -60, y0, x0 + 60, h)) { c.fillStyle = "#8d97b0"; c.fillRect(-60, y0, x0 + 60, h); for (i = -2; i < 9; i++) U.line(c, [[-60, i * 143], [x0, i * 143]], lw(0.6), "rgba(50,40,70,.28)"); for (i = 1; i < 5; i++) U.line(c, [[x0 * i / 5, y0], [x0 * i / 5, y0 + h]], lw(0.6), "rgba(50,40,70,.28)"); }
    if (GB.cookArt.has("ck_edge")) [-500, 500, 1500].forEach(function (y) { GB.cookArt.put(c, vn("ck_edge"), x0, y); }); else U.line(c, [[x0, y0], [x0, y0 + h]], lw(2), INK);
    var P = K.PS; U.glow(c, P.x, P.y + 20, 430, "255,240,190", 0.5); GB.cookArt.put(c, vn("ck_pass"), P.x, P.y); if (GB.cookArt.has("ck_back_" + (K.shop || 1))) GB.cookArt.put(c, "ck_back_" + (K.shop || 1), 300, 55);
    PROPS.forEach(function (p) { if (K.busy && /herb|towel/.test(p[0])) return; if (GB.cookArt.has(p[0])) GB.cookArt.put(c, p[0], p[1] > 1200 ? K.W - 1440 + p[1] : p[1], p[2], { s: p[3] }); }); GB.cookArt.put(c, "ck_bell", P.x + 340, P.y + 22);
  };
  // 살짝 떠 있는 물건의 그림자
  K.shadow = function (c, x, y, a, b, lift) { lift = lift || 0; shade(c, x + lift * 14, y + b * 0.07 + 6 + lift * 34, a * (1 + lift * 0.03), b * (1 + lift * 0.03)); };
  K.guide = function (c, x0, y0, x1, y1, t) {      // 여기서 저기로 끌라는 점선과 손가락
    var k = (t * 0.6) % 1, e = k < 0.75 ? k / 0.75 : 1, q = e * e * (3 - 2 * e), mx = (x0 + x1) / 2, my = Math.min(y0, y1) - 80; c.save(); c.setLineDash([18, 16]); c.lineWidth = lw(1.5); c.strokeStyle = "rgba(255,255,255,.92)"; c.lineCap = "round"; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x1, y1); c.stroke(); c.restore();
    var u = 1 - q; c.save(); c.globalAlpha = k > 0.85 ? (1 - k) / 0.15 : 1; round(c, u * u * x0 + 2 * u * q * mx + q * q * x1, u * u * y0 + 2 * u * q * my + q * q * y1, 26, "#fff", lw(1.2)); c.restore();
  };
  K.target = function (c, x, y, r, t) { c.save(); c.translate(x, y); c.rotate(t * 0.8); c.setLineDash([r * 0.22, r * 0.17]); c.beginPath(); c.arc(0, 0, r * (1 + 0.03 * Math.sin(t * 6)), 0, 7); c.lineWidth = lw(1.9); c.strokeStyle = "#ffe08a"; c.stroke(); c.restore(); };
  K.spin = function (c, x, y, r, t, dir) {      // 빙글 돌리라는 화살표
    dir = dir || 1; c.save(); c.translate(x, y); c.scale(dir, 1); c.rotate(t * 2.4); [[lw(5), INK], [lw(2.6), "#fff6d8"]].forEach(function (q) { c.beginPath(); c.arc(0, 0, r, 0, 1.5); c.lineWidth = q[0]; c.strokeStyle = q[1]; c.lineCap = "round"; c.stroke(); var ex = Math.cos(1.5) * r, ey = Math.sin(1.5) * r; U.line(c, [[ex + 40, ey - 20], [ex, ey], [ex + 10, ey - 45]], q[0], q[1]); }); c.restore();
  };
  // 둥근 눈금: 초록(za~zb)이 알맞은 때. 화구 둘레에 그려요
  K.dial = function (c, x, y, r, v, za, zb, ready, t) {
    var a0 = Math.PI * 0.86, sp = Math.PI * 1.28, at = function (k) { return a0 + sp * clamp(k, 0, 1); }, arc = function (p, q, w, col) { if (q <= p) return; c.beginPath(); c.arc(x, y, r, at(p), at(q)); c.lineWidth = w; c.strokeStyle = col; c.lineCap = "round"; c.stroke(); };
    arc(0, 1, 34, INK); arc(0, 1, 21, "#fff3dc"); if (zb < 1) arc(zb, 1, 21, "#c8553d"); arc(za, Math.min(1, zb), 21, "#69b96c"); var a = at(v); round(c, x + Math.cos(a) * r, y + Math.sin(a) * r, ready ? 27 + 4 * Math.sin(t * 9) : 23, ready ? "#ffd95a" : "#fff", lw(1.3));
  };
  K.bar = function (c, x, y, w, v, za, zb) {      // 가로 눈금
    U.box(c, x - w / 2 - 7, y - 20, w + 14, 40, 20, INK); U.box(c, x - w / 2, y - 13, w, 26, 13, "#fff3dc"); if (zb > za) U.box(c, x - w / 2 + w * za, y - 13, w * (Math.min(1, zb) - za), 26, 8, "#69b96c"); round(c, x - w / 2 + w * clamp(v, 0, 1), y, 21, v >= za && v <= zb ? "#ffd95a" : "#fff", lw(1.2));
  };
  K.reset = function () { fx.bits = []; fx.words = []; fx.ring = []; fx.stop = fx.shake = 0; };
  K.clamp = clamp; K.lerp = lerp; K.hyp = hyp; K.rnd = rnd; K.mix = mix; K.ease = ease; K.lw = lw; K.fx = fx; K.buzz = buzz; K.hit = hit; K.burst = burst; K.word = word; K.ring = ring; K.star = star; K.fxTick = fxTick; K.fxDraw = fxDraw; K.text = text; K.arrow = arrow; K.round = round; K.shade = shade;
  K.size(0, 0, 951, 669); return K;
})();
