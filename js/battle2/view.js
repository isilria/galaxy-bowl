/* 전투 시험판 보기: 칸 좌표 ↔ 화면 좌표, 카메라, 땅과 지형·채집물 그림 (모두 코드로 그린 임시 그림)
   보는 각도 둘: iso 마름모(가게와 같은 각도) · tilt 네모 칸 기울이기
   - 땅은 칸마다 한 번씩만 큰 종이(atlas)에 그려 두고 뒤에서 앞으로 붙여요. 그래서 언덕 뒤에 선 사람은 언덕에 가려져요 */
GB.b2view = (function () {
  var R = GB.rules2, M = GB.b2data, INK = "#231a33";
  var MODE = { iso: { cw: 1, ch: 0.5, s: 0.76, up: 0.27 }, tilt: { cw: 1, ch: 0.74, s: 0.98, up: 0.30 } };
  var g = { mode: "iso", w: 80, s: 60, W: 12, H: 9, cx: 0, cy: 0, vw: 100, vh: 100, pad: { l: 0, r: 0, t: 0, b: 0 }, min: 30, max: 140, S: null, rot: 0, phi: 0 };      // rot 90도씩 돌린 횟수(0~3), phi 손가락으로 돌리는 중인 나머지 각도(-45도~45도)

  // ── 좌표 (1 = 칸 너비) ──
  // 맵 돌리기: 칸 좌표를 맵 한가운데를 두고 돌린 다음 마름모로 눕혀요. 규칙과 저장은 늘 안 돌린 좌표 그대로예요
  var CO = [1, 0, -1, 0], SI = [0, 1, 0, -1];
  function spin(x, y) { var c = CO[g.rot], s = SI[g.rot], u = c * x - s * y, v = s * x + c * y; if (!g.phi) return [u, v]; c = Math.cos(g.phi); s = Math.sin(g.phi); return [c * u - s * v, s * u + c * v]; }
  function unspin(u, v) { var c, s, x = u, y = v; if (g.phi) { c = Math.cos(g.phi); s = Math.sin(g.phi); x = c * u + s * v; y = c * v - s * u; } c = CO[g.rot]; s = SI[g.rot]; return [c * x + s * y, c * y - s * x]; }
  function face(vx, vy) { var c = CO[g.rot], s = SI[g.rot]; return [c * vx - s * vy + 0, s * vx + c * vy + 0]; }          // 판의 방향 → 그림의 방향 (넷 가운데 하나)
  function side(u, v) { var c = CO[g.rot], s = SI[g.rot]; return [c * u + s * v + 0, c * v - s * u + 0]; }               // 화면에서 (오른쪽 위, 오른쪽 아래)로 한 칸이 판에서는 어디인지
  function dir(dx, dy) { var q = spin(dx, dy); return { x: (q[0] + q[1]) * 0.5, y: (q[1] - q[0]) * 0.25 }; }                // 방향만 (자리가 아니라)
  function flat(x, y) { if (g.mode !== "iso") return { x: x, y: y * 0.74 }; if (!g.rot && !g.phi) return { x: (x + y) * 0.5, y: (y - x) * 0.25 }; var mx = (g.W - 1) / 2, my = (g.H - 1) / 2, d = dir(x - mx, y - my); return { x: (mx + my) * 0.5 + d.x, y: (my - mx) * 0.25 + d.y }; }
  function unflat(fx, fy) { var mx = (g.W - 1) / 2, my = (g.H - 1) / 2, X = fx - (mx + my) * 0.5, Y = (fy - (my - mx) * 0.25) * 2, q = unspin(X - Y, X + Y); return { x: mx + q[0], y: my + q[1] }; }
  function hAt(x, y) {                       // 칸 사이를 걸을 때는 두 칸 높이 사이
    var S = g.S, x0 = Math.floor(x + 1e-6), y0 = Math.floor(y + 1e-6), fx = Math.max(0, x - x0), fy = Math.max(0, y - y0), a = S.h[x0 + "," + y0] || 0;
    if (fx < 1e-4 && fy < 1e-4) return a;
    var b = S.h[(x0 + (fx > 1e-4 ? 1 : 0)) + "," + (y0 + (fy > 1e-4 ? 1 : 0))] || 0; return a + (b - a) * Math.max(fx, fy);
  }
  function mid() { return { x: g.pad.l + (g.vw - g.pad.l - g.pad.r) / 2, y: g.pad.t + (g.vh - g.pad.t - g.pad.b) / 2 }; }
  function xy(x, y, h) { var f = flat(x, y), c = mid(); return { x: c.x + (f.x - g.cx) * g.w, y: c.y + (f.y - (h == null ? hAt(x, y) : h) * MODE[g.mode].up - g.cy) * g.w }; }
  function depth(x, y) { if (g.mode !== "iso") return y; var c = CO[g.rot], s = SI[g.rot]; return (s + c) * y + (s - c) * x; }
  function path(ctx, x, y, inset, h) {       // 칸 윗면 모양
    var c = xy(x, y, h), w = g.w, m = MODE[g.mode], i = inset || 0; ctx.beginPath();
    if (g.phi) { var k = 1 - i * 3.2 / w; [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].forEach(function (q, j) { var z = dir(q[0] * k, q[1] * k); if (j) ctx.lineTo(c.x + z.x * w, c.y + z.y * w); else ctx.moveTo(c.x + z.x * w, c.y + z.y * w); }); ctx.closePath(); }
    else if (g.mode === "iso") { var a = w / 2 - i * 1.6, b = w / 4 - i * 0.8; ctx.moveTo(c.x - a, c.y); ctx.lineTo(c.x, c.y - b); ctx.lineTo(c.x + a, c.y); ctx.lineTo(c.x, c.y + b); ctx.closePath(); }
    else GB.assets.roundRect(ctx, c.x - w / 2 + i, c.y - w * m.ch / 2 + i, w - i * 2, w * m.ch - i * 2, w * 0.1);
  }
  function hit(px, py, like) {               // 누른 자리의 칸. 겹치면 갈 수 있는 칸(like)을 먼저, 그다음 앞의 것
    var best = null, S = g.S, w = g.w, m = MODE[g.mode];
    for (var x = 0; x < S.W; x++) for (var y = 0; y < S.H; y++) {
      var c = xy(x, y), dx = Math.abs(px - c.x), dy = Math.abs(py - c.y);
      if (g.mode === "iso" ? dx / (w / 2) + dy / (w / 4) <= 1 : dx <= w / 2 && dy <= w * m.ch / 2) { var d = depth(x, y) + (like && like(x, y) ? 100 : 0); if (!best || d > best.d) best = { x: x, y: y, d: d }; }
    }
    return best;
  }
  // ── 카메라 ──
  function bounds() {                        // 맵이 차지하는 자리 (칸 단위)
    var a = [flat(0, 0), flat(g.W - 1, 0), flat(0, g.H - 1), flat(g.W - 1, g.H - 1)], xs = a.map(function (p) { return p.x; }), ys = a.map(function (p) { return p.y; }), m = MODE[g.mode];
    return { x0: Math.min.apply(null, xs) - 0.5, x1: Math.max.apply(null, xs) + 0.5, y0: Math.min.apply(null, ys) - m.ch / 2 - m.up * 2 - 0.5, y1: Math.max.apply(null, ys) + m.ch / 2 + 0.25 };
  }
  function fitW() { var b = bounds(), iw = g.vw - g.pad.l - g.pad.r, ih = g.vh - g.pad.t - g.pad.b; return Math.min(iw / (b.x1 - b.x0), ih / (b.y1 - b.y0)); }
  function clampCam() {
    var b = bounds(), hw = (g.vw - g.pad.l - g.pad.r) / 2 / g.w, hh = (g.vh - g.pad.t - g.pad.b) / 2 / g.w;
    function c(v, lo, hi, half) { return hi - lo <= half * 2 ? (lo + hi) / 2 : Math.max(lo + half, Math.min(hi - half, v)); }
    g.cx = c(g.cx, b.x0, b.x1, hw); g.cy = c(g.cy, b.y0, b.y1, hh);
  }
  function setW(w) { g.w = Math.max(g.min, Math.min(g.max, w)); g.s = g.w * MODE[g.mode].s; clampCam(); }
  function comfy() { return g.mode === "iso" ? 84 : 60; }                  // 접은 화면에서 손가락으로 누르기 좋은 칸 너비
  function resize(w, h, pad, keep) {
    var f0 = g.vw > 100 ? g.w : 0; g.vw = w; g.vh = h; g.pad = pad; var fit = fitW(), base = Math.max(comfy(), Math.min(116, h / 6.4));
    g.fit = fit; g.base = base; g.min = Math.min(fit, base); g.max = Math.max(base * 1.8, 120); setW(keep && f0 ? Math.max(base * 0.8, Math.min(base * 1.3, f0)) : base);
  }
  function look(x, y) { var f = flat(x, y); g.cx = f.x; g.cy = f.y - hAt(Math.round(x), Math.round(y)) * MODE[g.mode].up; clampCam(); }
  function target(x, y) { var k = { x: g.cx, y: g.cy }; look(x, y); var t = { x: g.cx, y: g.cy }; g.cx = k.x; g.cy = k.y; return t; }
  function drag(dx, dy) { g.cx -= dx / g.w; g.cy -= dy / g.w; clampCam(); }
  function zoom(f, px, py) { var c = mid(), ax = g.cx + (px - c.x) / g.w, ay = g.cy + (py - c.y) / g.w; setW(g.w * f); g.cx = ax - (px - c.x) / g.w; g.cy = ay - (py - c.y) / g.w; clampCam(); }
  function turn(a, px, py) {                 // a 만큼 더 돌리기 (라디안, + = 시계 방향). 누른 자리(px, py)의 땅은 그대로 있어요. 45도를 넘으면 다음 쪽 그림으로
    var c = mid(), q = unflat(g.cx + (px - c.x) / g.w, g.cy + (py - c.y) / g.w), p = g.phi + a, H = Math.PI / 2; while (p > H / 2) { p -= H; g.rot = (g.rot + 1) % 4; } while (p < -H / 2) { p += H; g.rot = (g.rot + 3) % 4; } g.phi = Math.abs(p) < 1e-4 ? 0 : p;
    var f = flat(q.x, q.y); g.cx = f.x - (px - c.x) / g.w; g.cy = f.y - (py - c.y) / g.w; clampCam();
  }
  function warm() {                          // 처음 돌릴 때 옆모습 그림을 불러요 (그 전에는 안 받아요)
    if (g.warm === g.S.map) return; g.warm = g.S.map; var S = g.S, n = { sh_land: 1 }; Object.keys(S.cover).forEach(function (k) { var q = k.split(","), cv = S.cover[k]; if (!cv.g) n[cv.lm ? cv.id : coverArt(cv, S.theme, +q[0], +q[1])] = 1; }); Object.keys(n).forEach(function (k) { for (var i = 1; i < 4; i++) art(k + "_t" + i); });
  }
  function visible(p, m) { m = m || 0; return p.x > g.pad.l + m && p.x < g.vw - g.pad.r - m && p.y > g.pad.t + m && p.y < g.vh - g.pad.b - m; }

  // ── 땅 그리기 ──
  function rnd(x, y, i) { var v = Math.sin(x * 127.1 + y * 311.7 + i * 74.7) * 43758.5453; return v - Math.floor(v); }
  function mix(a, b, t) { function p(s) { return [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)]; } a = p(a); b = p(b); return "rgb(" + a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }).join(",") + ")"; }
  function block(c, S, TH, x, y, w) {        // (0,0) = 높이 0일 때 윗면 가운데
    var m = MODE[g.mode], h = S.h[x + "," + y] || 0, t = S.ter[x + "," + y], up = m.up * w, top = -h * up, iso = g.mode === "iso", hw = w / 2 + 0.6, hh = w * m.ch / 2 + 0.6, wet = t === "water" || t === "deep", sink = wet ? w * 0.07 : 0, base = w * 0.24;
    var lit = Math.min(1, h * 0.17), col = mix((x + y) % 2 ? TH.top[0] : TH.top[1], "#ffffff", lit);
    function topPath(dy) { c.beginPath(); if (iso) { c.moveTo(-hw, dy); c.lineTo(0, dy - hh); c.lineTo(hw, dy); c.lineTo(0, dy + hh); } else c.rect(-hw, dy - hh, hw * 2, hh * 2); c.closePath(); }
    function face(pts, fill) { c.beginPath(); pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.fillStyle = fill; c.fill(); }
    // 옆면
    if (iso) { face([[-hw, top], [0, top + hh], [0, hh + base], [-hw, base]], TH.side[0]); face([[hw, top], [0, top + hh], [0, hh + base], [hw, base]], TH.side[1]); }
    else face([[-hw, top + hh], [hw, top + hh], [hw, hh + base], [-hw, hh + base]], TH.side[0]);
    c.save(); c.strokeStyle = "rgba(0,0,0,.16)"; c.lineWidth = Math.max(1, w * 0.018);        // 지층 줄
    for (var i = 1; i <= h * 2; i++) { var yy = top + i * up / 2; c.beginPath(); if (iso) { c.moveTo(-hw, yy); c.lineTo(0, yy + hh); c.lineTo(hw, yy); } else { c.moveTo(-hw, yy + hh); c.lineTo(hw, yy + hh); } c.stroke(); } c.restore();
    // 윗면
    topPath(top); c.fillStyle = col; c.fill();
    c.save(); topPath(top); c.clip(); c.translate(0, top); if (!iso) c.scale(1, 1.25); deco(c, TH.deco, x, y, w); c.restore();
    if (wet) { c.save(); topPath(top); c.clip(); topPath(top); c.fillStyle = TH.side[0]; c.fill(); topPath(top + sink); c.fillStyle = t === "deep" ? "#2f6f9c" : S.theme === "pipes" ? "#6fb7b0" : "#7fd0d2"; c.fill(); if (t === "deep") { c.beginPath(); c.ellipse(0, top + sink, w * 0.3, w * 0.13, 0, 0, 7); c.fillStyle = "rgba(20,50,100,.35)"; c.fill(); } c.restore(); }
    topPath(top); c.strokeStyle = TH.line; c.lineWidth = Math.max(1, w * 0.02); c.stroke();
    if (h) { c.beginPath(); if (iso) { c.moveTo(-hw, top); c.lineTo(0, top + hh); c.lineTo(hw, top); } else { c.moveTo(-hw, top + hh); c.lineTo(hw, top + hh); } c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = Math.max(1.5, w * 0.03); c.stroke(); }     // 언덕 앞턱을 밝게
  }
  function deco(c, kind, x, y, w) {
    var n = rnd(x, y, 1), i;
    function dot(a, b, r, r2, col) { c.beginPath(); c.ellipse(a * w, b * w, r * w, r2 * w, 0, 0, 7); c.fillStyle = col; c.fill(); }
    if (kind === "plate") { c.strokeStyle = "rgba(20,14,50,.28)"; c.lineWidth = w * 0.016; if (n < 0.3) { for (i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(-0.16 * w + i * 0.05 * w, -0.03 * w + i * 0.025 * w); c.lineTo(0.02 * w + i * 0.05 * w, -0.12 * w + i * 0.025 * w); c.stroke(); } } else if (n > 0.75) { dot(0.1, 0.03, 0.12, 0.045, "rgba(255,170,110,.18)"); } dot(-0.3, 0, 0.014, 0.01, "rgba(255,255,255,.4)"); dot(0.3, 0, 0.014, 0.01, "rgba(255,255,255,.4)"); }
    else if (kind === "pebble") { for (i = 0; i < 3; i++) dot((rnd(x, y, i + 2) - 0.5) * 0.6, (rnd(x, y, i + 9) - 0.5) * 0.24, 0.035, 0.022, i % 2 ? "rgba(255,255,240,.4)" : "rgba(70,90,40,.28)"); }
    else if (kind === "sand") { c.strokeStyle = "rgba(160,110,50,.25)"; c.lineWidth = w * 0.014; if (n < 0.6) { c.beginPath(); c.moveTo(-0.2 * w, 0.02 * w); c.quadraticCurveTo(-0.08 * w, -0.03 * w, 0.02 * w, 0.01 * w); c.quadraticCurveTo(0.12 * w, 0.05 * w, 0.22 * w, 0); c.stroke(); } if (n > 0.8) dot(0.1, 0.04, 0.03, 0.02, "#fff6e0"); }
    else if (kind === "dune") { c.strokeStyle = "rgba(120,50,20,.22)"; c.lineWidth = w * 0.016; for (i = 0; i < 2; i++) { c.beginPath(); c.moveTo(-0.25 * w, (i * 0.08 - 0.03) * w); c.quadraticCurveTo(0, (i * 0.08 - 0.08 + n * 0.04) * w, 0.25 * w, (i * 0.08 - 0.02) * w); c.stroke(); } if (n > 0.7) dot(-0.08, 0.06, 0.03, 0.018, "rgba(90,40,30,.4)"); }
    else { if (n < 0.55) dot((n - 0.3) * 0.5, 0.02, 0.18, 0.055, "rgba(255,255,255,.42)"); if (n > 0.75) { c.save(); c.translate(0.1 * w, 0); c.rotate(0.4); c.fillStyle = "rgba(150,220,255,.8)"; c.fillRect(-w * 0.02, -w * 0.05, w * 0.035, w * 0.07); c.restore(); } }
  }
  // ── 3D로 빚은 그림 (assets/battle, 표는 art-list.js). 아직 없는 그림은 위의 코드 그림으로 ──
  var LIST = GB.b2art || {}, imgs = {}, cache = { w: 0, q: 1, map: "", t: {} };
  function art(n) {
    if (!LIST[n] || g.plain) return null; var r = imgs[n]; if (!r) { r = imgs[n] = { ok: false, img: new Image() }; r.img.onload = function () { r.ok = true; if (GB.stage) GB.stage.requestDraw(); }; r.img.src = GB.config.assetDir + "battle/" + n + ".webp?v=" + GB.config.version; } return r.ok ? r : null;
  }
  function ready(th) { return !!LIST["gr_" + th + "_h0_1"] && ["gr_" + th + "_h0_1", "gr_" + th + "_h0_2", "gr_" + th + "_h0_3", "gr_" + th + "_h1_1", "gr_" + th + "_h1_2", "gr_" + th + "_h2_1", "gr_" + th + "_h2_2", "gr_" + th + "_rim_sw", "gr_" + th + "_rim_se", "gr_" + th + "_bank_nw", "gr_" + th + "_bank_ne", "gr_foot_nw", "gr_foot_ne", "tr_water_1", "tr_water_2", "tr_water_3", "tr_water_4", "tr_deep_1", "tr_deep_2", "tr_deep_3", "tr_deep_4"].map(art).every(Boolean); }
  function bake(dpr) { cache = { w: g.w, q: Math.min(2, dpr || 1), map: g.S.map, t: {} }; }           // 칸 너비가 바뀌면 줄여 둔 그림을 새로
  function stale() { return Math.abs(cache.w - g.w) > 1 || cache.map !== g.S.map; }
  function sheet(key, W, H, ox, oy, f) {      // 줄여 둔 그림 한 장 (너비는 칸 너비의 배수)
    var r = cache.t[key]; if (r) return r; var w = cache.w, q = cache.q, cv = document.createElement("canvas"); cv.width = Math.max(1, Math.ceil(W * w * q)); cv.height = Math.max(1, Math.ceil(H * w * q)); var c = cv.getContext("2d"); c.imageSmoothingQuality = "high"; c.setTransform(q, 0, 0, q, ox * w * q, oy * w * q); f(c, w); return cache.t[key] = { cv: cv, W: cv.width / q / w, H: cv.height / q / w, ox: ox, oy: oy };
  }
  function stamp(ctx, r, x, y) { var w = g.w; ctx.drawImage(r.cv, x - r.ox * w, y - r.oy * w, r.W * w, r.H * w); }
  function raw(c, n, w) { var r = art(n), a = LIST[n], k = w / 200; if (r) c.drawImage(r.img, -a[2] * k, -a[3] * k, a[0] * k, a[1] * k); }
  function put(ctx, n, x, y) {               // 그림 한 장. 없거나 아직 안 왔으면 false. 맵을 돌렸으면 그쪽에서 본 그림(_t1~3)이 있을 때 그것으로
    if (g.rot && art(n + "_t" + g.rot)) n += "_t" + g.rot;
    if (!art(n)) return false; var a = LIST[n]; stamp(ctx, sheet(n, a[0] / 200, a[1] / 200, a[2] / 200, a[3] / 200, function (c, w) { raw(c, n, w); }), x, y); return true;
  }
  var SOOT = { burn: "rgba(30,18,18,.76)", ice: "rgba(112,204,255,.62)" };
  function putScar(ctx, n, x, y, how) {      // 타거나 언 열매나무: 그림에 색을 덮어서
    if (!art(n)) return false; var a = LIST[n]; stamp(ctx, sheet(n + "|" + how, a[0] / 200, a[1] / 200, a[2] / 200, a[3] / 200, function (c, w) { raw(c, n, w); c.globalCompositeOperation = "source-atop"; c.fillStyle = SOOT[how]; c.fillRect(-w * 2, -w * 3, w * 4, w * 5); }), x, y); return true;
  }
  function ground(ctx, x, y, t) {
    var S = g.S, k = x + "," + y, h = S.h[k] || 0, T = S.ter[k], th = S.theme, p = xy(x, y), key, r = g.art; if (T !== "water" && T !== "deep") T = "";
    var ne = side(1, 0), nw = side(0, -1);
    function H(a, b) { return a < 0 || b < 0 || a >= S.W || b >= S.H ? -1 : S.h[a + "," + b] || 0; }
    function wet(a, b) { var q = S.ter[a + "," + b]; return a < 0 || b < 0 || a >= S.W || b >= S.H || q === "water" || q === "deep"; }
    if (r) {
      var v = rnd(x, y, 3), n = h ? (v < 0.5 ? 1 : v < 0.78 || !LIST["gr_" + th + "_h1_3"] ? 2 : 3) : v < 0.5 ? 1 : v < 0.72 ? 2 : v < 0.84 ? 3 : v < 0.93 ? 4 : 5, e = [T && !wet(x + nw[0], y + nw[1]), T && !wet(x + ne[0], y + ne[1]), H(x + nw[0], y + nw[1]) > h, H(x + ne[0], y + ne[1]) > h, h && H(x - ne[0], y - ne[1]) < h, h && H(x - nw[0], y - nw[1]) < h].map(function (q) { return q ? 1 : 0; }).join(""), fr = T ? 1 + Math.floor((t || 0) * 2.5) % 4 : 0; if (T || !art("gr_" + th + "_h" + h + "_" + n)) n = 1; var dc = n === 1 && !S.ter[k] && !S.cover[k] && !S.gath[k] && S.pads.indexOf(k) < 0 && rnd(x, y, 9) < 0.16 ? 1 + Math.floor(rnd(x, y, 11) * 4) : 0; if (dc && !art("dc_" + th + "_" + dc)) dc = 0;       // 밟는 칸 장식
      key = "a" + h + n + T + e + fr + dc;
      var tw = g.phi, pic = sheet(key, 1.03, 1.34, 0.515, 0.27, tile); if (!tw) { stamp(ctx, pic, p.x, p.y); return; } twist(ctx, x, y, h, p, sheet(key + "|top", 1.03, 0.54, 0.515, 0.27, function (c, w) { c.beginPath(); c.moveTo(-w * 0.515, 0); c.lineTo(0, -w * 0.258); c.lineTo(w * 0.515, 0); c.lineTo(0, w * 0.258); c.closePath(); c.clip(); tile(c, w); }));
      function tile(c, w) {
        raw(c, "gr_" + th + "_h" + h + "_" + n, w); if (T) raw(c, (T === "deep" ? "tr_deep_" : "tr_water_") + fr, w);
        ["gr_" + th + "_bank_nw", "gr_" + th + "_bank_ne", "gr_foot_nw", "gr_foot_ne", "gr_" + th + "_rim_sw", "gr_" + th + "_rim_se"].forEach(function (q, i) { if (e[i] === "1") raw(c, q, w); });
        c.beginPath(); c.moveTo(-w / 2, 0); c.lineTo(0, -w / 4); c.lineTo(w / 2, 0); c.lineTo(0, w / 4); c.closePath(); c.strokeStyle = "rgba(255,255,255,.16)"; c.lineWidth = 1; if (!T) c.stroke(); if (dc) raw(c, "dc_" + th + "_" + dc, w);
      }
    } else { key = "c" + (x + y) % 2 + Math.floor(rnd(x, y, 1) * 8) + h + T; stamp(ctx, sheet(key, 1.03, 1.1 + 0.27 * 2, 0.515, 0.27, function (c, w) { c.translate(0, h * MODE.iso.up * w); block(c, S, M.THEME[th], x, y, w); }), p.x, p.y); }
  }
  function twist(ctx, x, y, h, p, top) {     // 돌아가는 동안의 칸: 옆면은 네모로, 윗면은 그림을 눕힌 채로 돌려서
    var w = g.w, S = g.S, TH = M.THEME[S.theme], edge = x === 0 || y === 0 || x === S.W - 1 || y === S.H - 1;
    if (h || edge) {
      var dn = (h * MODE.iso.up + 0.24) * w, z = [[-0.51, -0.51], [0.51, -0.51], [0.51, 0.51], [-0.51, 0.51]].map(function (q) { var d = dir(q[0], q[1]); return { x: p.x + d.x * w, y: p.y + d.y * w }; });
      z.forEach(function (a, i) { var b = z[(i + 1) % 4], m = (a.y + b.y) / 2; if (m <= p.y) return; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(b.x, b.y + dn); ctx.lineTo(a.x, a.y + dn); ctx.closePath(); ctx.fillStyle = TH.side[(a.x + b.x) / 2 < p.x ? 0 : 1]; ctx.fill(); });
    }
    var c = Math.cos(g.phi), s = Math.sin(g.phi); ctx.save(); ctx.transform(c, s / 2, -2 * s, c, p.x, p.y); ctx.drawImage(top.cv, -top.ox * w, -top.oy * w, top.W * w, top.H * w); ctx.restore();
  }
  function coverArt(cv, th, x, y) {          // 엄폐물 → 그림 이름 (둘째 모양 _2 를 섞어서)
    if (cv.gas) return "br_" + cv.gas; var n = { cover_pipe_big: "cv_pipe_big", cover_crate: "cv_crate", cover_rock_big: "cv_rock_big_" + th, cover_rock_small: "cv_rock_small_" + th, cover_crystal: "cv_crystal", item_cover_kit: "cv_cover_kit", cover_wall: "cv_wall" }[cv.id]; return cv.kind === "half" && cv.hp < 30 && LIST[n + "_crack"] ? n + "_crack" : LIST[n + "_2"] && rnd(x, y, 5) < 0.42 ? n + "_2" : n;
  }
  function gathArt(G) { return "ga_" + G.id.slice(2) + "_" + G.n; }
  // 작은 지도: 높이와 물, 채집물, 사람
  function mini(cv, S, V2, wave, t) {
    var c = cv.getContext("2d"), W = cv.width, H = cv.height, k = Math.min(W / ((S.W + S.H) * 0.5), H / ((S.W + S.H) * 0.25 + 0.5)), ox = W / 2 - (S.W + S.H - 2) * 0.25 * k, oy = H / 2 - (S.H - S.W) * 0.125 * k, TH = M.THEME[S.theme];
    function at(x, y) { var f = flat(x, y); return { x: ox + f.x * k, y: oy + f.y * k }; }
    c.clearRect(0, 0, W, H);
    for (var x = 0; x < S.W; x++) for (var y = 0; y < S.H; y++) { var q = x + "," + y, p = at(x, y), T = S.ter[q], h = S.h[q] || 0, a = k * 0.56; c.beginPath(); c.moveTo(p.x - a, p.y); c.lineTo(p.x, p.y - a / 2); c.lineTo(p.x + a, p.y); c.lineTo(p.x, p.y + a / 2); c.closePath(); c.fillStyle = S.ice[q] ? "#e8fbff" : T === "deep" ? "#2f6f9c" : T === "water" ? "#7fd0d2" : S.cover[q] && !S.cover[q].g ? TH.side[1] : S.pads.indexOf(q) >= 0 ? "#6fd8ff" : mix(TH.top[1], "#ffffff", h * 0.22); c.fill(); }
    function dot(p, r, f) { c.beginPath(); c.arc(p.x, p.y, r, 0, 7); c.fillStyle = f; c.fill(); c.lineWidth = 1.5; c.strokeStyle = INK; c.stroke(); }
    Object.keys(S.gath).forEach(function (q) { if (S.gath[q].n > 0) { var a = q.split(","); dot(at(+a[0], +a[1]), k * 0.42, "#4fc46a"); } });
    if (wave) wave.cells.forEach(function (q) { dot(at(q.x, q.y), k * (0.7 + 0.2 * Math.sin(t * 6)), "#ff4a66"); });
    S.units.forEach(function (u) { var v = V2[u.uid]; if (u.hp <= 0 || !v) return; dot(at(v.x, v.y), k * (u.side ? 0.62 : 0.72), u.side ? (v.awake ? "#ff4a66" : "#b9b3cf") : "#ffd95a"); });
    var m = mid(), cx = ox + g.cx * k, cy = oy + g.cy * k, hw = (g.vw - g.pad.l - g.pad.r) / 2 / g.w * k, hh = (g.vh - g.pad.t - g.pad.b) / 2 / g.w * k; c.strokeStyle = "#fff"; c.lineWidth = 2; c.strokeRect(cx - hw, cy - hh, hw * 2, hh * 2);
  }
  function sky(ctx, w, h, t) {
    var TH = M.THEME[g.S.theme], gr = ctx.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, TH.sky[0]); gr.addColorStop(1, TH.sky[1]); ctx.fillStyle = gr; ctx.fillRect(-20, -20, w + 40, h + 40); GB.drawStars(ctx, w, h * 0.7, t, 4);
  }

  // ── 지형 위에 움직이는 것 (물결, 풀, 구멍) ──
  function terrain(ctx, x, y, t, hot) {
    var k = x + "," + y, T = (g.T || g.S.ter)[k]; if (!T) return; if (g.art && (T === "water" || T === "deep")) return; var c = xy(x, y), w = g.w, i, an = { fire: hot ? "tr_fire_hot_" + (1 + Math.floor(t * 5) % 2) : "tr_fire_idle", steam: hot ? "tr_vent_hot_" + (1 + Math.floor(t * 5) % 2) : "tr_vent_idle", ice: "tr_ice", ash: "tr_ash" }[T]; if (an && put(ctx, an, c.x, c.y)) return;
    if (T === "water" || T === "deep") {
      ctx.save(); path(ctx, x, y, 0); ctx.clip(); ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.lineWidth = w * 0.022; ctx.lineCap = "round";
      for (i = 0; i < 2; i++) { var q = Math.sin(t * 1.3 + x * 1.7 + y + i * 2) * w * 0.06, yy = c.y + w * (i ? 0.1 : -0.02); ctx.beginPath(); ctx.moveTo(c.x - w * 0.18 + q, yy); ctx.quadraticCurveTo(c.x - w * 0.09 + q, yy - w * 0.035, c.x + q, yy); ctx.quadraticCurveTo(c.x + w * 0.09 + q, yy + w * 0.035, c.x + w * 0.17 + q, yy); ctx.stroke(); } ctx.restore();
    } else if (T === "ice") {
      path(ctx, x, y, w * 0.01); var ig = ctx.createLinearGradient(c.x, c.y - w * 0.2, c.x, c.y + w * 0.25); ig.addColorStop(0, "#f4fdff"); ig.addColorStop(1, "#a9e0f7"); ctx.fillStyle = ig; ctx.fill(); ctx.lineWidth = Math.max(1.5, w * 0.025); ctx.strokeStyle = "#ffffff"; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(c.x - w * 0.2, c.y - w * 0.02); ctx.lineTo(c.x - w * 0.05, c.y + w * 0.03); ctx.lineTo(c.x + w * 0.04, c.y - w * 0.05); ctx.lineTo(c.x + w * 0.2, c.y + w * 0.02); ctx.moveTo(c.x - w * 0.05, c.y + w * 0.03); ctx.lineTo(c.x - w * 0.02, c.y + w * 0.12); ctx.strokeStyle = "rgba(90,160,200,.7)"; ctx.lineWidth = Math.max(1, w * 0.016); ctx.stroke();
    } else if (T === "ash") {
      ctx.beginPath(); ctx.ellipse(c.x, c.y, w * 0.27, w * 0.12, 0, 0, 7); ctx.fillStyle = "rgba(40,32,40,.5)"; ctx.fill(); for (i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(c.x + (rnd(x, y, i) - 0.5) * w * 0.4, c.y + (rnd(x, y, i + 5) - 0.5) * w * 0.16, w * 0.018, 0, 7); ctx.fillStyle = "#1f1922"; ctx.fill(); }
    } else if (T === "fire" || T === "steam") {
      var f = T === "fire", p = 0.5 + 0.5 * Math.sin(t * 6); ctx.beginPath(); ctx.ellipse(c.x, c.y, w * 0.24, w * 0.115, 0, 0, 7); ctx.fillStyle = f ? "#5a2418" : "#2b2647"; ctx.fill(); ctx.lineWidth = w * 0.04; ctx.strokeStyle = f ? "#8f4b33" : "#a9a3c9"; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(c.x, c.y + w * 0.01, w * 0.17, w * 0.07, 0, 0, 7); ctx.fillStyle = f ? (hot ? "rgba(255," + Math.round(120 + 90 * p) + ",60,1)" : "#c8472a") : hot ? "rgba(235,245,255," + (0.5 + 0.4 * p).toFixed(2) + ")" : "#4c4672"; ctx.fill();
      for (i = 0; i < (hot ? 4 : 2); i++) { var u = (t * (hot ? 1.1 : 0.5) + i * 0.27) % 1; ctx.globalAlpha = (1 - u) * 0.6; ctx.beginPath(); ctx.arc(c.x + Math.sin(i * 2.4 + t) * w * 0.08, c.y - u * w * 0.4, w * (0.03 + u * 0.05), 0, 7); ctx.fillStyle = f ? "#ffb35a" : "#fff"; ctx.fill(); } ctx.globalAlpha = 1;
    }
  }
  function grass(ctx, x, y, t, front) {      // 풀은 뒤 두 포기, 앞 세 포기로 나눠서 선 사람의 다리가 가려져요
    var c = xy(x, y); if (put(ctx, front ? "tr_grass_front" : "tr_grass_back", c.x, c.y)) return; var fr = Math.floor((t * 1.8 + x + y * 0.7) / 6.283 * 8) % 8;              // 흔들리는 여덟 장을 미리 그려 두고 써요
    stamp(ctx, sheet("grass" + (front ? "f" : "b") + fr, 0.9, 0.62, 0.45, 0.44, function (q, w) { tuft(q, w, fr / 8 * 6.283, front); }), c.x, c.y);
  }
  function tuft(ctx, w, ph, front) {
    var L = front ? [[-0.2, 0.08], [0.02, 0.14], [0.22, 0.07]] : [[-0.1, -0.1], [0.14, -0.08]];
    L.forEach(function (q, i) { var bx = q[0] * w, by = q[1] * w, sw = Math.sin(ph + i) * w * 0.02; for (var j = -2; j <= 2; j++) { ctx.beginPath(); ctx.moveTo(bx + j * w * 0.028 - w * 0.022, by); ctx.quadraticCurveTo(bx + j * w * 0.04, by - w * 0.14, bx + j * w * 0.062 + sw, by - w * (0.3 - Math.abs(j) * 0.04)); ctx.quadraticCurveTo(bx + j * w * 0.05 + w * 0.02, by - w * 0.12, bx + j * w * 0.028 + w * 0.022, by); ctx.closePath(); ctx.fillStyle = j % 2 ? "#4f8a3f" : "#6bab4f"; ctx.fill(); ctx.lineWidth = Math.max(0.8, w * 0.009); ctx.strokeStyle = "#2f5a2c"; ctx.stroke(); } });
  }

  // ── 채집물·가스통 ──
  function ell(c, x, y, a, b, f, lw) { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fillStyle = f; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); } }
  function fruit(c, G, spots, x, y, s) { for (var i = 0; i < G.n && i < spots.length; i++) GB.bart.ing(c, G.ing, x + spots[i][0] * s, y + spots[i][1] * s, s * (spots[i][2] || 0.34)); }
  function gath(c, G, x, y, s, t, shake) {   // x, y 발밑 가운데, s 사람 크기
    var A = M.GATH[G.id], lw = Math.max(1.6, s * 0.035), k = A.art, sw = Math.sin(t * 1.6 + x) * s * 0.012 + (shake ? Math.sin(t * 50) * s * 0.05 * shake : 0), e = !G.n; c.save(); c.lineJoin = "round";
    if (k !== "drop" && k !== "potato" && k !== "moss") ell(c, x, y + s * 0.02, s * 0.36, s * 0.12, "rgba(0,0,0,.26)");
    if (k === "tree") {
      c.beginPath(); c.moveTo(x - s * 0.1, y + s * 0.02); c.quadraticCurveTo(x - s * 0.05, y - s * 0.3, x - s * 0.07 + sw, y - s * 0.55); c.lineTo(x + s * 0.07 + sw, y - s * 0.55); c.quadraticCurveTo(x + s * 0.05, y - s * 0.3, x + s * 0.11, y + s * 0.02); c.closePath(); c.fillStyle = A.trunk || "#a9764a"; c.fill(); c.lineWidth = lw; c.strokeStyle = INK; c.stroke();
      [[-0.24, -0.68, 0.24], [0.24, -0.68, 0.24], [0, -0.92, 0.29]].forEach(function (q) { ell(c, x + q[0] * s + sw, y + q[1] * s, q[2] * s, q[2] * s * 0.9, A.leaf, lw); }); ell(c, x + sw, y - s * 0.72, s * 0.28, s * 0.22, A.leaf); ell(c, x - s * 0.08 + sw, y - s * 1.0, s * 0.13, s * 0.09, A.leaf2);
      fruit(c, G, [[-0.24, -0.62], [0.22, -0.64], [0, -0.86]], x + sw, y, s);
    } else if (k === "cactus") {
      [[-0.27, -0.42, 0.09, 0.2], [0.27, -0.5, 0.09, 0.22]].forEach(function (q) { c.beginPath(); c.moveTo(x, y - s * 0.3); c.quadraticCurveTo(x + q[0] * s, y - s * 0.24, x + q[0] * s, y + q[1] * s); c.lineWidth = s * 0.17 + lw * 2; c.lineCap = "round"; c.strokeStyle = INK; c.stroke(); c.lineWidth = s * 0.17; c.strokeStyle = "#6aa86a"; c.stroke(); });
      GB.assets.roundRect(c, x - s * 0.15, y - s * 0.98, s * 0.3, s, s * 0.15); c.fillStyle = "#7cbc78"; c.fill(); c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); c.strokeStyle = "rgba(40,90,50,.5)"; c.lineWidth = s * 0.02; [-0.05, 0.05].forEach(function (d) { c.beginPath(); c.moveTo(x + d * s, y - s * 0.88); c.lineTo(x + d * s, y - s * 0.08); c.stroke(); });
      fruit(c, G, [[-0.27, -0.6], [0.28, -0.7], [0, -1.0]], x, y, s);
    } else if (k === "stump") {
      GB.assets.roundRect(c, x - s * 0.24, y - s * 0.62, s * 0.48, s * 0.64, s * 0.08); c.fillStyle = "#8f6a52"; c.fill(); c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); ell(c, x, y - s * 0.62, s * 0.24, s * 0.09, "#d9b48a", lw); ell(c, x, y - s * 0.62, s * 0.12, s * 0.045, "#b98f68"); fruit(c, G, [[-0.26, -0.3, 0.4], [0.24, -0.42, 0.4], [0.02, -0.82, 0.44]], x, y, s);
    } else if (k === "bush") {
      [[-0.2, -0.17, 0.2], [0.2, -0.17, 0.2], [0, -0.32, 0.25]].forEach(function (q) { ell(c, x + q[0] * s + sw, y + q[1] * s, q[2] * s, q[2] * s * 0.85, A.leaf, lw); }); ell(c, x + sw, y - s * 0.2, s * 0.24, s * 0.14, A.leaf); fruit(c, G, [[-0.17, -0.22, 0.36], [0.17, -0.3, 0.36]], x + sw, y, s);
    } else if (k === "mush") { ell(c, x, y - s * 0.02, s * 0.32, s * 0.1, "#5f5488", lw); fruit(c, G, [[-0.15, -0.24, 0.5], [0.17, -0.2, 0.42]], x, y, s); }
    else if (k === "salt" || k === "ice") {
      var a = k === "salt" ? ["#fff", "#e4def0", "#f6f2ff"] : ["#d8f3ff", "#9fd8f5", "#c2ebff"];
      [[-0.18, 0.34, -0.2], [0.18, 0.4, 0.22], [0, 0.56, 0]].slice(e ? 1 : 0, e ? 2 : 3).forEach(function (q, i) { c.save(); c.translate(x + q[0] * s, y); c.rotate(q[2]); c.beginPath(); c.moveTo(-s * 0.13, 0); c.lineTo(-s * 0.14, -q[1] * s * 0.72); c.lineTo(0, -q[1] * s); c.lineTo(s * 0.14, -q[1] * s * 0.72); c.lineTo(s * 0.13, 0); c.closePath(); c.fillStyle = a[i]; c.fill(); c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); c.restore(); }); fruit(c, G, [[-0.2, -0.1, 0.32], [0.2, -0.12, 0.32]], x, y, s);
    } else if (k === "potato") { [-0.16, 0, 0.16].forEach(function (d) { ell(c, x, y + d * s * 0.6, s * 0.32, s * 0.055, "#7a5a3c"); }); fruit(c, G, [[-0.14, -0.1, 0.36], [0.15, -0.02, 0.36]], x, y, s); }
    else if (k === "moss") { ell(c, x, y, s * 0.3, s * 0.12, e ? "rgba(90,110,90,.5)" : "#5da26a"); ell(c, x - s * 0.1, y - s * 0.03, s * 0.14, s * 0.07, e ? "rgba(110,130,110,.4)" : "#86cf8b"); fruit(c, G, [[-0.13, -0.08, 0.34], [0.14, -0.04, 0.34]], x, y, s); }
    else fruit(c, G, [[0, -0.08, 0.46]], x, y, s);
    c.restore();
  }
  function flame(c, x, y, s, t, i) {           // 불꽃 하나
    var h = s * (0.42 + 0.08 * Math.sin(t * 9 + i * 2)), sw = Math.sin(t * 7 + i) * s * 0.04; [["#e8482c", 1], ["#ff9a3c", 0.7], ["#ffe28a", 0.4]].forEach(function (q) { var k = q[1]; c.beginPath(); c.moveTo(x - s * 0.13 * k, y); c.quadraticCurveTo(x - s * 0.17 * k, y - h * 0.5 * k, x + sw, y - h * k); c.quadraticCurveTo(x + s * 0.17 * k, y - h * 0.45 * k, x + s * 0.13 * k, y); c.closePath(); c.fillStyle = q[0]; c.fill(); });
  }
  function burning(ctx, x, y, t, front) { var c = xy(x, y), w = g.w; if (!front && put(ctx, "tr_grass_back", c.x, c.y) || front && put(ctx, "tr_burn_" + (1 + Math.floor(t * 8 + x + y) % 4), c.x, c.y)) return; (front ? [[-0.2, 0.09], [0.03, 0.15], [0.23, 0.07]] : [[-0.1, -0.09], [0.14, -0.07]]).forEach(function (q, i) { flame(ctx, c.x + q[0] * w, c.y + q[1] * w, w * 0.62, t, i + x + y); }); }
  function pad(ctx, x, y, t, on) {             // 우주선 타는 칸
    var c = xy(x, y), w = g.w, p = 0.5 + 0.5 * Math.sin(t * 3 + y); path(ctx, x, y, w * 0.07); ctx.lineWidth = Math.max(2, w * 0.03); ctx.strokeStyle = "rgba(120,220,255," + (on ? 0.65 + 0.35 * p : 0.6).toFixed(2) + ")"; ctx.stroke(); path(ctx, x, y, w * 0.13); ctx.fillStyle = "rgba(90,200,255," + (on ? 0.2 + 0.18 * p : 0.13).toFixed(2) + ")"; ctx.fill(); put(ctx, "tr_pad", c.x, c.y);
  }
  var TANK = { gas: ["#e0563f", "#f28b70"], frost: ["#4fa3dc", "#9fd8f5"], volt: ["#e9b52c", "#ffe08a"] };
  function gas(c, x, y, s, t, kind) {
    var tk = TANK[kind] || TANK.gas, lw = Math.max(1.6, s * 0.035); c.save(); ell(c, x, y + s * 0.02, s * 0.27, s * 0.1, "rgba(0,0,0,.28)"); GB.assets.roundRect(c, x - s * 0.21, y - s * 0.6, s * 0.42, s * 0.62, s * 0.1); c.fillStyle = tk[0]; c.fill(); c.lineWidth = lw; c.strokeStyle = INK; c.stroke();
    c.fillStyle = "rgba(255,255,255,.35)"; GB.assets.roundRect(c, x - s * 0.15, y - s * 0.54, s * 0.08, s * 0.48, s * 0.04); c.fill(); ell(c, x, y - s * 0.6, s * 0.2, s * 0.07, tk[1], lw); GB.assets.roundRect(c, x - s * 0.05, y - s * 0.75, s * 0.1, s * 0.13, s * 0.03); c.fillStyle = "#d9dbe8"; c.fill(); c.lineWidth = lw * 0.8; c.stroke();
    c.save(); c.translate(x + s * 0.02, y - s * 0.27); ell(c, 0, 0, s * 0.145, s * 0.145, "#fff8e6", lw * 0.7);
    if (kind === "frost") { c.strokeStyle = "#2f86c4"; c.lineWidth = s * 0.032; for (var i = 0; i < 3; i++) { var a = i * Math.PI / 3 + Math.PI / 6; c.beginPath(); c.moveTo(Math.cos(a) * s * 0.105, Math.sin(a) * s * 0.105); c.lineTo(-Math.cos(a) * s * 0.105, -Math.sin(a) * s * 0.105); c.stroke(); } }
    else if (kind === "volt") { c.beginPath(); c.moveTo(s * 0.03, -s * 0.12); c.lineTo(-s * 0.07, s * 0.02); c.lineTo(-s * 0.005, s * 0.02); c.lineTo(-s * 0.03, s * 0.12); c.lineTo(s * 0.07, -s * 0.03); c.lineTo(s * 0.005, -s * 0.03); c.closePath(); c.fillStyle = "#c98a00"; c.fill(); }
    else flame(c, 0, s * 0.1, s * 0.46, 0, 0);
    c.restore(); c.restore();
  }
  function use(S, plain) { g.S = S; g.plain = !!plain; g.T = null; g.rot = 0; g.phi = 0; g.warm = ""; g.W = S.W; g.H = S.H; cache.map = ""; g.art = !plain && ready(S.theme); }          // plain = 고르는 화면의 작은 그림 (3D 그림은 고른 곳 것만 불러와요)
  function artCheck() { if (!g.art && ready(g.S.theme)) { g.art = true; cache.map = ""; } }      // 그림이 다 오면 갈아 끼우기
  return { dir: dir, face: face, side: side, turn: turn, warm: warm, putScar: putScar, LIST: LIST, put: put, coverArt: coverArt, gathArt: gathArt, mini: mini, artCheck: artCheck, art: art, g: g, MODE: MODE, xy: xy, flat: flat, depth: depth, path: path, hit: hit, look: look, target: target, drag: drag, zoom: zoom, resize: resize, setW: setW, clampCam: clampCam, visible: visible, bake: bake, stale: stale, ground: ground, sky: sky, terrain: terrain, grass: grass, burning: burning, pad: pad, gath: gath, gas: gas, use: use, hAt: hAt };
})();
