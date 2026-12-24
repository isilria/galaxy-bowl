/* 전투 시험판 보기: 칸 좌표 ↔ 화면 좌표, 카메라, 땅과 지형·채집물 그림 (모두 코드로 그린 임시 그림)
   보는 각도 둘: iso 마름모(가게와 같은 각도) · tilt 네모 칸 기울이기
   - 땅은 칸마다 한 번씩만 큰 종이(atlas)에 그려 두고 뒤에서 앞으로 붙여요. 그래서 언덕 뒤에 선 사람은 언덕에 가려져요 */
GB.b2view = (function () {
  var R = GB.rules2, M = GB.b2data, INK = "#231a33";
  var MODE = { iso: { cw: 1, ch: 0.5, s: 0.76, up: 0.27 }, tilt: { cw: 1, ch: 0.74, s: 0.98, up: 0.30 } };
  var g = { mode: "iso", w: 80, s: 60, W: 12, H: 9, cx: 0, cy: 0, vw: 100, vh: 100, pad: { l: 0, r: 0, t: 0, b: 0 }, min: 30, max: 140, S: null };
  var atlas = null;

  // ── 좌표 (1 = 칸 너비) ──
  function flat(x, y) { return g.mode === "iso" ? { x: (x + y) * 0.5, y: (y - x) * 0.25 } : { x: x, y: y * 0.74 }; }
  function hAt(x, y) {                       // 칸 사이를 걸을 때는 두 칸 높이 사이
    var S = g.S, x0 = Math.floor(x + 1e-6), y0 = Math.floor(y + 1e-6), fx = Math.max(0, x - x0), fy = Math.max(0, y - y0), a = S.h[x0 + "," + y0] || 0;
    if (fx < 1e-4 && fy < 1e-4) return a;
    var b = S.h[(x0 + (fx > 1e-4 ? 1 : 0)) + "," + (y0 + (fy > 1e-4 ? 1 : 0))] || 0; return a + (b - a) * Math.max(fx, fy);
  }
  function mid() { return { x: g.pad.l + (g.vw - g.pad.l - g.pad.r) / 2, y: g.pad.t + (g.vh - g.pad.t - g.pad.b) / 2 }; }
  function xy(x, y, h) { var f = flat(x, y), c = mid(); return { x: c.x + (f.x - g.cx) * g.w, y: c.y + (f.y - (h == null ? hAt(x, y) : h) * MODE[g.mode].up - g.cy) * g.w }; }
  function depth(x, y) { return g.mode === "iso" ? y - x : y; }
  function path(ctx, x, y, inset, h) {       // 칸 윗면 모양
    var c = xy(x, y, h), w = g.w, m = MODE[g.mode], i = inset || 0; ctx.beginPath();
    if (g.mode === "iso") { var a = w / 2 - i * 1.6, b = w / 4 - i * 0.8; ctx.moveTo(c.x - a, c.y); ctx.lineTo(c.x, c.y - b); ctx.lineTo(c.x + a, c.y); ctx.lineTo(c.x, c.y + b); ctx.closePath(); }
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
    var f0 = g.vw > 100 ? g.w : 0; g.vw = w; g.vh = h; g.pad = pad; var fit = fitW(), base = Math.max(comfy(), Math.min(fit, comfy() * 1.7));
    g.fit = fit; g.base = base; g.min = Math.min(fit, base); g.max = Math.max(base * 1.8, 120); setW(keep && f0 ? Math.max(base * 0.8, Math.min(base * 1.3, f0)) : base);
  }
  function look(x, y) { var f = flat(x, y); g.cx = f.x; g.cy = f.y - hAt(Math.round(x), Math.round(y)) * MODE[g.mode].up; clampCam(); }
  function target(x, y) { var k = { x: g.cx, y: g.cy }; look(x, y); var t = { x: g.cx, y: g.cy }; g.cx = k.x; g.cy = k.y; return t; }
  function drag(dx, dy) { g.cx -= dx / g.w; g.cy -= dy / g.w; clampCam(); }
  function zoom(f, px, py) { var c = mid(), ax = g.cx + (px - c.x) / g.w, ay = g.cy + (py - c.y) / g.w; setW(g.w * f); g.cx = ax - (px - c.x) / g.w; g.cy = ay - (py - c.y) / g.w; clampCam(); }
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
  function bake(dpr) {                       // 칸마다 한 장씩 종이에
    var S = g.S, w = Math.round(g.w), m = MODE[g.mode], q = Math.min(2, dpr || 1), tw = Math.ceil(w * 1.04 + 4), th = Math.ceil(w * (m.ch + m.up * 2 + 0.26) + 6), cv = atlas && atlas.cv || document.createElement("canvas");
    cv.width = Math.ceil(tw * S.W * q); cv.height = Math.ceil(th * S.H * q);
    var c = cv.getContext("2d"), TH = M.THEME[S.theme], ay = m.ch / 2 * w + m.up * 2 * w + 3; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
    for (var x = 0; x < S.W; x++) for (var y = 0; y < S.H; y++) { c.setTransform(q, 0, 0, q, (x * tw + tw / 2) * q, (y * th + ay) * q); block(c, S, TH, x, y, w); }
    atlas = { cv: cv, w: w, tw: tw, th: th, ay: ay, q: q, mode: g.mode, map: S.map };
  }
  function ground(ctx, x, y) {
    var a = atlas, k = g.w / a.w, p = xy(x, y, 0);
    ctx.drawImage(a.cv, x * a.tw * a.q, y * a.th * a.q, a.tw * a.q, a.th * a.q, p.x - a.tw / 2 * k, p.y - a.ay * k, a.tw * k, a.th * k);
  }
  function stale() { return !atlas || atlas.mode !== g.mode || Math.abs(atlas.w - g.w) > 1; }
  function sky(ctx, w, h, t) {
    var TH = M.THEME[g.S.theme], gr = ctx.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, TH.sky[0]); gr.addColorStop(1, TH.sky[1]); ctx.fillStyle = gr; ctx.fillRect(-20, -20, w + 40, h + 40); GB.drawStars(ctx, w, h * 0.7, t, 4);
  }

  // ── 지형 위에 움직이는 것 (물결, 풀, 구멍) ──
  function terrain(ctx, x, y, t, hot) {
    var k = x + "," + y, T = g.S.ter[k]; if (!T) return; var c = xy(x, y), w = g.w, i;
    if (T === "water" || T === "deep") {
      ctx.save(); path(ctx, x, y, 0); ctx.clip(); ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.lineWidth = w * 0.022; ctx.lineCap = "round";
      for (i = 0; i < 2; i++) { var q = Math.sin(t * 1.3 + x * 1.7 + y + i * 2) * w * 0.06, yy = c.y + w * (i ? 0.1 : -0.02); ctx.beginPath(); ctx.moveTo(c.x - w * 0.18 + q, yy); ctx.quadraticCurveTo(c.x - w * 0.09 + q, yy - w * 0.035, c.x + q, yy); ctx.quadraticCurveTo(c.x + w * 0.09 + q, yy + w * 0.035, c.x + w * 0.17 + q, yy); ctx.stroke(); } ctx.restore();
    } else if (T === "fire" || T === "steam") {
      var f = T === "fire", p = 0.5 + 0.5 * Math.sin(t * 6); ctx.beginPath(); ctx.ellipse(c.x, c.y, w * 0.24, w * 0.115, 0, 0, 7); ctx.fillStyle = f ? "#5a2418" : "#2b2647"; ctx.fill(); ctx.lineWidth = w * 0.04; ctx.strokeStyle = f ? "#8f4b33" : "#a9a3c9"; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(c.x, c.y + w * 0.01, w * 0.17, w * 0.07, 0, 0, 7); ctx.fillStyle = f ? (hot ? "rgba(255," + Math.round(120 + 90 * p) + ",60,1)" : "#c8472a") : hot ? "rgba(235,245,255," + (0.5 + 0.4 * p).toFixed(2) + ")" : "#4c4672"; ctx.fill();
      for (i = 0; i < (hot ? 4 : 2); i++) { var u = (t * (hot ? 1.1 : 0.5) + i * 0.27) % 1; ctx.globalAlpha = (1 - u) * 0.6; ctx.beginPath(); ctx.arc(c.x + Math.sin(i * 2.4 + t) * w * 0.08, c.y - u * w * 0.4, w * (0.03 + u * 0.05), 0, 7); ctx.fillStyle = f ? "#ffb35a" : "#fff"; ctx.fill(); } ctx.globalAlpha = 1;
    }
  }
  function grass(ctx, x, y, t, front) {      // 풀은 뒤 두 포기, 앞 세 포기로 나눠서 선 사람의 다리가 가려져요
    var c = xy(x, y), w = g.w, L = front ? [[-0.2, 0.08], [0.02, 0.14], [0.22, 0.07]] : [[-0.1, -0.1], [0.14, -0.08]];
    L.forEach(function (q, i) { var bx = c.x + q[0] * w, by = c.y + q[1] * w, sw = Math.sin(t * 1.8 + x + y * 0.7 + i) * w * 0.02; for (var j = -2; j <= 2; j++) { ctx.beginPath(); ctx.moveTo(bx + j * w * 0.028 - w * 0.022, by); ctx.quadraticCurveTo(bx + j * w * 0.04, by - w * 0.14, bx + j * w * 0.062 + sw, by - w * (0.3 - Math.abs(j) * 0.04)); ctx.quadraticCurveTo(bx + j * w * 0.05 + w * 0.02, by - w * 0.12, bx + j * w * 0.028 + w * 0.022, by); ctx.closePath(); ctx.fillStyle = j % 2 ? "#4f8a3f" : "#6bab4f"; ctx.fill(); ctx.lineWidth = Math.max(0.8, w * 0.009); ctx.strokeStyle = "#2f5a2c"; ctx.stroke(); } });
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
  function gas(c, x, y, s, t) {
    var lw = Math.max(1.6, s * 0.035); c.save(); ell(c, x, y + s * 0.02, s * 0.27, s * 0.1, "rgba(0,0,0,.28)"); GB.assets.roundRect(c, x - s * 0.21, y - s * 0.6, s * 0.42, s * 0.62, s * 0.1); c.fillStyle = "#e0563f"; c.fill(); c.lineWidth = lw; c.strokeStyle = INK; c.stroke();
    c.fillStyle = "rgba(255,255,255,.35)"; GB.assets.roundRect(c, x - s * 0.15, y - s * 0.54, s * 0.08, s * 0.48, s * 0.04); c.fill(); ell(c, x, y - s * 0.6, s * 0.2, s * 0.07, "#f28b70", lw); GB.assets.roundRect(c, x - s * 0.05, y - s * 0.75, s * 0.1, s * 0.13, s * 0.03); c.fillStyle = "#d9dbe8"; c.fill(); c.lineWidth = lw * 0.8; c.stroke();
    c.save(); c.translate(x + s * 0.03, y - s * 0.28); c.beginPath(); c.moveTo(0, -s * 0.14); c.lineTo(s * 0.13, s * 0.09); c.lineTo(-s * 0.13, s * 0.09); c.closePath(); c.fillStyle = "#ffd35a"; c.fill(); c.lineWidth = lw * 0.7; c.stroke(); c.fillStyle = INK; c.fillRect(-s * 0.014, -s * 0.06, s * 0.028, s * 0.08); c.fillRect(-s * 0.014, s * 0.035, s * 0.028, s * 0.025); c.restore(); c.restore();
  }
  function use(S) { g.S = S; g.W = S.W; g.H = S.H; atlas = atlas && { cv: atlas.cv }; }
  return { g: g, MODE: MODE, xy: xy, flat: flat, depth: depth, path: path, hit: hit, look: look, target: target, drag: drag, zoom: zoom, resize: resize, setW: setW, clampCam: clampCam, visible: visible, bake: bake, stale: stale, ground: ground, sky: sky, terrain: terrain, grass: grass, gath: gath, gas: gas, use: use, hAt: hAt };
})();
