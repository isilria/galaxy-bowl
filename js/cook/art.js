/* 조리 화면 그림 — 이름으로 불러요. put(c, "ck_pan", x, y, {rot, s, a, flip}) / food(c, "ck_bit_rice", 익음, x, y, o)
   assets/cook에 그림이 있으면(js/cook/art-list.js) 그 그림을, 없으면 아래 F의 코드 그림을 그려요. 크기는 js/cook/names.js, 단위는 u, 기준점은 한가운데 */
GB.cookArt = (function () {
  var K = GB.cookKit, U = GB.sart, INK = K.INK, lw = K.lw, mix = K.mix, round = K.round, N = GB.cookNames.size, have = GB.cookArtHave || {}, img = {}, F = {};
  function image(id) {
    if (!have[id]) return null; var q = img[id];
    if (!q) { q = img[id] = { im: new Image(), ok: false }; q.im.onload = function () { q.ok = true; GB.stage.requestDraw(); }; q.im.onerror = function () { q.bad = true; }; q.im.src = GB.config.assetDir + "cook/" + id + ".webp?v=" + GB.config.version; }
    return q.ok ? q.im : null;
  }
  function has(id) { return !!image(id); }
  function base(id) { return id.replace(/_(raw|done|burnt)$/, ""); }
  // 원정 캠핑 스탭밀(js/camp/): 같은 동작을 캠핑 장비 그림으로. 그림이 없으면 원래 그림
  var CAMP = { ck_stove_1: "ck_camp_stove", ck_stove_2: "ck_camp_stove", ck_stove_3: "ck_camp_stove", ck_pot: "ck_camp_pot", ck_pan: "ck_camp_skillet", ck_plate: "ck_enamel_plate", ck_pass: "ck_camp_mat" };
  function put(c, id, x, y, o) {
    if (K.camp && CAMP[id] && have[CAMP[id]]) id = CAMP[id];
    o = o || {}; var im = image(id), n = N[id] || N[base(id)] || { w: 100, h: 100 }; if (im && !n.w) n = { w: im.width / 2, h: im.height / 2 }; c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); var k = o.s || 1; if (k !== 1 || o.flip || o.sx) c.scale((o.flip ? -k : k) * (o.sx || 1), k * (o.sy || 1)); if (o.a != null) c.globalAlpha *= Math.max(0, o.a);
    if (im) c.drawImage(im, -n.w / 2, -n.h / 2, n.w, n.h); else if (F[id]) F[id](c, o.v); else if (F[base(id)]) F[base(id)](c, o.v || 0); else U.box(c, -n.w / 2, -n.h / 2, n.w, n.h, 20, "#c9b08a", lw(1), INK);
    c.restore();
  }
  // 익는 재료: v 0 날것 → 0.8 노릇 → 1.35 탐
  function food(c, id, v, x, y, o) {
    o = o || {}; if (!image(id + "_raw") || !image(id + "_done")) { o.v = v; put(c, id, x, y, o); return; }
    var a = o.a == null ? 1 : o.a, d = K.clamp(v / 0.8, 0, 1), b = K.clamp((v - 0.98) / 0.37, 0, 1), q = {}; for (var k in o) q[k] = o[k];
    if (d < 1) put(c, id + "_raw", x, y, o); if (d > 0) { q.a = a * d; put(c, id + "_done", x, y, q); } if (b > 0 && have[id + "_burnt"]) { q.a = a * b; put(c, id + "_burnt", x, y, q); }
  }
  function preload() {      // 지금 가게와 도구 단계에서 볼 그림만 미리 불러와요
    var s = GB.state.get(), shop = s.shopStage || 1, bn = s.burners || 2, lv = { stove: bn >= 6 ? 3 : bn >= 4 ? 2 : 1, oven: s.oven || 1, cold: s.cold || 1 };
    Object.keys(have).forEach(function (id) { var m = id.match(/^ck_(counter|floor|edge|pass|back)(?:_(\d))?$/), q = id.match(/^ck_(stove|oven|cold)_(\d)/); if (m && +(m[2] || 1) !== shop || q && +q[2] !== lv[q[1]]) return; image(id); });
  }
  function cook(raw, done, burnt, v) { return v < 0.8 ? mix(raw, done, v / 0.8) : mix(done, burnt, (v - 0.98) / 0.37); }
  function curve(c, pts, fill, l, ink) { c.beginPath(); var n = pts.length, i; for (i = 0; i < n; i++) { var p = pts[i], q = pts[(i + 1) % n], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; if (!i) { var z = pts[n - 1]; c.moveTo((z[0] + p[0]) / 2, (z[1] + p[1]) / 2); } c.quadraticCurveTo(p[0], p[1], mx, my); } c.closePath(); c.fillStyle = fill; c.fill(); if (l) { c.lineWidth = l; c.strokeStyle = ink || INK; c.stroke(); } }
  function lump(c, a, b, fill, l, seed) { var p = [], i; for (i = 0; i < 9; i++) { var th = i / 9 * 6.283, k = 1 + 0.13 * Math.sin(i * 2.7 + (seed || 0)); p.push([Math.cos(th) * a * k, Math.sin(th) * b * k]); } curve(c, p, fill, l == null ? lw(1.2) : l); }
  function shine(c, x, y, a, b) { U.ell(c, x, y, a, b, "rgba(255,255,255,.45)"); }
  function dots(c, n, a, b, r, col) { for (var i = 0; i < n; i++) { var th = i * 2.4, d = Math.sqrt((i + 0.5) / n); U.ell(c, Math.cos(th) * a * d, Math.sin(th) * b * d, r, r, col); } }
  function spiral(c, r, n, w, col) { var a = [], i; for (i = 0; i <= 44; i++) { var u = i / 44; a.push([Math.cos(u * n * 6.283) * r * u, Math.sin(u * n * 6.283) * r * u]); } U.line(c, a, w, col); }
  function vessel(c, r, ri, col, inn) { round(c, 0, 0, r, col, lw(1.6)); round(c, 0, 0, ri, inn, lw(0.9)); c.beginPath(); c.arc(0, 0, ri * 0.9, 3.5, 4.5); c.lineWidth = lw(1.4); c.strokeStyle = "rgba(255,255,255,.28)"; c.lineCap = "round"; c.stroke(); }

  // ── 배식구, 화구, 오븐, 냉각대
  F.ck_pass = function (c) { U.box(c, -400, -100, 800, 165, 28, "#8a5a38", lw(1.4), INK); U.box(c, -375, -100, 750, 138, 18, "#ffe2a8", lw(1), INK); };
  F.ck_desk_bell = function (c) { U.ell(c, 0, 50, 88, 42, "#7a4d30"); round(c, 0, 5, 68, "#ffcf5a"); round(c, 0, -66, 20, "#dd5542", lw(0.9)); };
  F.ck_desk_bell_down = F.ck_desk_bell;
  F.ck_bell = function (c) { round(c, 0, 0, 36, "#ffcf5a"); round(c, 0, 0, 11, "#fff3c4", lw(0.8)); };
  function stove(n, col, inn) { return function (c) {
    U.box(c, -280, -320, 560, 640, 40, col, lw(1.6), INK); U.box(c, -262, -302, 524, 604, 30, inn, lw(0.8), "rgba(40,30,50,.5)"); if (n > 4) U.box(c, -262, -302, 524, 14, 6, "#e2b34a", lw(0.6), INK);
    grate(c, 0, 65, 215); K.small(n).forEach(function (q) { grate(c, q.x - K.S.x, -240, n > 4 ? 46 : 52); });
  }; }
  function grate(c, x, y, r) { round(c, x, y, r, "#434b63"); for (var i = 0; i < 4; i++) { var a = i * Math.PI / 2 + 0.78; U.line(c, [[x + Math.cos(a) * r * 0.25, y + Math.sin(a) * r * 0.25], [x + Math.cos(a) * r, y + Math.sin(a) * r]], r > 100 ? lw(3) : lw(1.4), "#2c3145"); } round(c, x, y, r * 0.24, "#2c3145", lw(1)); }
  F.ck_stove_1 = stove(2, "#7d6a62", "#92807a"); F.ck_stove_2 = stove(4, "#5f6983", "#737e9b"); F.ck_stove_3 = stove(6, "#8d95a8", "#b4bccb");
  function fire(r) { return function (c) { for (var i = 0; i < 14; i++) { var a = i / 14 * 6.283, q = r * (0.9 + 0.12 * (i % 3)); U.line(c, [[Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6], [Math.cos(a) * q * 1.12, Math.sin(a) * q * 1.12]], r * 0.1, "#ff9a3a"); U.line(c, [[Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6], [Math.cos(a) * q * 0.94, Math.sin(a) * q * 0.94]], r * 0.055, "#8fe0ff"); } }; }
  F.ck_fire = fire(215); F.ck_fire_small = fire(50);
  function oven(n, open) { return function (c) {
    if (n === 1) { U.box(c, -280, -140, 560, 260, 34, "#c97a55", lw(1.6), INK); for (var i = 0; i < 4; i++) for (var j = 0; j < 7; j++) if (i > 2 || j < 1 || j > 5 || i < 1) U.box(c, -262 + j * 76 + (i % 2 ? -20 : 0), -126 + i * 62, 68, 52, 8, (i + j) % 3 ? "#d88b63" : "#b96a48"); }
    else { U.box(c, -280, -140, 560, 260, 30, n === 2 ? "#66718c" : "#aeb6c6", lw(1.6), INK); if (n === 3) U.box(c, -262, -128, 524, 12, 6, "#e2b34a", lw(0.6), INK); }
    for (var d = 1; d < n; d++) U.box(c, -200, -58 - (d - 1) * 34 - 38, 400, 26, 10, "#3a2c3f", lw(0.9), INK);
    U.box(c, -220, n > 1 ? -46 : -50, 440, n > 1 ? 146 : 150, n === 1 ? 60 : 18, "#2f2130", lw(1.4), INK);
    if (open) { var g = c.createRadialGradient(0, 10, 10, 0, 10, 210); g.addColorStop(0, "rgba(255,140,50,.95)"); g.addColorStop(1, "rgba(120,30,20,.2)"); c.save(); U.box(c, -212, n > 1 ? -40 : -44, 424, n > 1 ? 134 : 138, n === 1 ? 54 : 14, null); c.clip(); c.fillStyle = g; c.fillRect(-220, -60, 440, 170); c.restore(); }
    else { U.box(c, -196, -28, 392, 92, 16, "#4a2a30", lw(1), INK); U.box(c, -170, 74, 340, 22, 11, n === 1 ? "#5b3a28" : "#e6ebf5", lw(1), INK); }
  }; }
  [1, 2, 3].forEach(function (n) { F["ck_oven_" + n] = oven(n, false); F["ck_oven_" + n + "_open"] = oven(n, true); });
  F.ck_oven_glow = function (c) { U.glow(c, 0, 0, 210, "255,170,70", 0.75); };
  F.ck_oven_tray = function (c) { U.box(c, -200, -130, 400, 260, 26, "#8b93a8", lw(1.5), INK); U.box(c, -178, -108, 356, 216, 18, "#6b738a", lw(0.8), "rgba(40,30,50,.6)"); };
  function cold(two) { return function (c) { U.box(c, -280, -320, 560, 640, 40, "#8fb9d6", lw(1.6), INK); U.box(c, -262, -302, 524, 604, 30, "#b9dcef", lw(0.8), "rgba(40,70,110,.5)"); [[0, 65, 215]].concat(two ? [[0, -240, 75]] : []).forEach(function (q) { round(c, q[0], q[1], q[2], "#e6f6ff"); round(c, q[0], q[1], q[2] * 0.86, "#cdeaf9", lw(0.7)); for (var i = 0; i < 6; i++) { var a = i * 1.047; U.line(c, [[q[0], q[1]], [q[0] + Math.cos(a) * q[2] * 0.6, q[1] + Math.sin(a) * q[2] * 0.6]], lw(0.8), "rgba(255,255,255,.9)"); } }); }; }
  F.ck_cold_1 = cold(false); F.ck_cold_2 = cold(true);
  F.ck_frost = function (c) { for (var i = 0; i < 26; i++) { var a = i * 2.4, d = 90 + 125 * Math.sqrt(i / 26); K.star(c, Math.cos(a) * d, Math.sin(a) * d, 13 + i % 3 * 5, "rgba(255,255,255,.9)"); } };

  // ── 불 위 그릇
  F.ck_pan = function (c, v) { var ha = 2.2; c.save(); c.rotate(ha); U.box(c, 212, -24, 210, 48, 22, "#9a5f38", lw(1.3), INK); U.box(c, 200, -31, 54, 62, 12, "#6b748e", lw(1.1), INK); c.restore(); vessel(c, 235, 206, "#737d9a", mix("#3e445c", "#623e42", (v || 0) * 0.7)); };
  F.ck_pot = function (c) { [-1, 1].forEach(function (k) { U.box(c, k * 254 - 30, -47, 60, 94, 24, "#e2604a", lw(1.3), INK); }); vessel(c, 235, 206, "#e2604a", "#c94a38"); };
  F.ck_stonepot = function (c) { [-1, 1].forEach(function (k) { U.box(c, k * 232 - 26, -44, 52, 88, 20, "#4b4a55", lw(1.3), INK); }); vessel(c, 220, 186, "#5c5b68", "#34333d"); };
  F.ck_fryer = function (c) { [-1, 1].forEach(function (k) { U.box(c, k * 258 - 30, -47, 60, 94, 24, "#8b93a8", lw(1.3), INK); }); vessel(c, 240, 208, "#a4acc0", "#eeb544"); };
  F.ck_basket = function (c) { c.save(); c.rotate(2.2); U.box(c, 160, -16, 220, 32, 16, "#8a5a38", lw(1.2), INK); c.restore(); round(c, 0, 0, 176, "rgba(200,208,224,.55)", lw(1.6)); c.save(); c.beginPath(); c.arc(0, 0, 166, 0, 7); c.clip(); for (var i = -5; i <= 5; i++) { U.line(c, [[i * 32, -170], [i * 32, 170]], 4, "rgba(90,96,120,.75)"); U.line(c, [[-170, i * 32], [170, i * 32]], 4, "rgba(90,96,120,.75)"); } c.restore(); };
  F.ck_steamer = function (c) { round(c, 0, 0, 230, "#d9a866", lw(1.6)); round(c, 0, 0, 198, "#f3dcae", lw(1)); for (var i = -5; i <= 5; i++) { var h = Math.sqrt(Math.max(0, 190 * 190 - i * i * 34 * 34)); U.line(c, [[i * 34, -h], [i * 34, h]], 5, "rgba(170,120,60,.45)"); } };
  F.ck_steamer_lid = function (c) { round(c, 0, 0, 234, "#d9a866", lw(1.6)); round(c, 0, 0, 205, "#e9c184", lw(0.8)); for (var i = 0; i < 12; i++) { var a = i * 0.5236; U.line(c, [[Math.cos(a) * 50, Math.sin(a) * 50], [Math.cos(a) * 195, Math.sin(a) * 195]], 6, "rgba(150,100,50,.45)"); } U.box(c, -60, -20, 120, 40, 18, "#a9713c", lw(1.2), INK); };
  function soupPot(hot) { return function (c) { [-1, 1].forEach(function (k) { U.box(c, k * 72 - 11, -14, 22, 28, 9, "#e2604a", lw(0.9), INK); }); round(c, 0, 0, 66, "#e2604a", lw(1.1)); round(c, hot ? 5 : 0, hot ? -5 : 0, 54, "#f08a6a", lw(0.9)); round(c, hot ? 5 : 0, hot ? -5 : 0, 13, "#43281a", 0); if (hot) for (var i = 0; i < 6; i++) round(c, Math.cos(i * 1.05) * 62, Math.sin(i * 1.05) * 62, 12, "#fff8ec", lw(0.6)); }; }
  F.ck_soup_pot = soupPot(false); F.ck_soup_pot_hot = soupPot(true);

  // ── 조리대 그릇
  F.ck_board = function (c) { U.box(c, -300, -220, 600, 440, 45, "#f3d09a", lw(1.6), INK); for (var i = 1; i < 5; i++) U.line(c, [[-264, -220 + 88 * i], [110 + 36 * i, -217 + 88 * i]], lw(0.5), "rgba(170,110,60,.4)"); round(c, 258, -178, 13, "#c98a55", lw(0.9)); };
  F.ck_plate = function (c) { round(c, 0, 0, 225, "#fffaf0", lw(1.6)); c.beginPath(); c.arc(0, 0, 198, 0, 7); c.lineWidth = lw(1.6); c.strokeStyle = "#e58a5a"; c.stroke(); c.beginPath(); c.arc(0, 0, 158, 0, 7); c.lineWidth = lw(0.8); c.strokeStyle = "rgba(190,150,110,.6)"; c.stroke(); };
  F.ck_plate_set = function (c) { U.box(c, -260, -200, 520, 400, 44, "#fffaf0", lw(1.6), INK); [[-240, -180, 230, 170], [-240, 10, 230, 170], [14, -180, 226, 360]].forEach(function (q) { U.box(c, q[0], q[1], q[2], q[3], 30, "#f3e2c4", lw(0.9), "#e58a5a"); }); };
  F.ck_noodle_bowl = function (c) { round(c, 0, 0, 225, "#fffaf0", lw(1.6)); round(c, 0, 0, 196, "#d9583f", lw(1)); round(c, 0, 0, 183, "#fff3e0", lw(0.8)); };
  F.ck_soup_bowl = function (c) { round(c, 0, 0, 205, "#8fb8d8", lw(1.6)); round(c, 0, 0, 165, "#e9f3fa", lw(0.9)); };
  F.ck_ice_bowl = function (c) { round(c, 0, 0, 196, "#d3edf8", lw(1.6)); round(c, 0, 0, 155, "#eefaff", lw(0.9)); for (var i = 0; i < 12; i++) U.line(c, [[Math.cos(i * 0.5236) * 162, Math.sin(i * 0.5236) * 162], [Math.cos(i * 0.5236) * 188, Math.sin(i * 0.5236) * 188]], 6, "#fff"); };
  F.ck_mix_bowl = function (c) { round(c, 0, 0, 215, "#c6cedd", lw(1.6)); round(c, 0, 0, 182, "#e6ebf5", lw(0.9)); };
  F.ck_side_bowl = function (c) { round(c, 0, 0, 82, "#6fa8c9"); round(c, 0, 0, 65, "#fffaf0", lw(0.8)); };
  F.ck_crumb_tray = function (c) { U.box(c, -280, -190, 560, 380, 34, "#8b93a8", lw(1.6), INK); U.box(c, -254, -164, 508, 328, 22, "#efc988", lw(0.9), INK); for (var i = 0; i < 90; i++) U.ell(c, -240 + (i * 97 % 480), -150 + (i * 61 % 300), 6, 4, i % 2 ? "#d8a55e" : "#fbe2b2"); };
  F.ck_mold = function (c) { round(c, 0, 0, 125, "#b9c4d8", lw(1.5)); round(c, 0, 0, 96, "#d8e0ee", lw(0.9)); for (var i = 0; i < 8; i++) U.ell(c, Math.cos(i * 0.785) * 108, Math.sin(i * 0.785) * 108, 14, 14, "#d8e0ee", lw(0.6), INK); };
  F.ck_cloud_machine = function (c) { round(c, 0, 0, 215, "#f2a6b8", lw(1.6)); round(c, 0, 0, 185, "#fbe3ea", lw(0.9)); round(c, 0, 0, 44, "#c3c9d8", lw(1)); round(c, 0, 0, 15, "#5a5f74", 0); };
  F.ck_ice_machine = function (c) { U.box(c, -190, -190, 380, 380, 90, "#6fb7d6", lw(1.6), INK); round(c, 0, 0, 120, "#a6daee", lw(1)); round(c, 0, 0, 34, "#e9f3fa", lw(1)); };
  F.ck_ice_handle = function (c) { U.box(c, -200, -14, 370, 28, 14, "#e6ebf5", lw(1.1), INK); round(c, -186, 0, 24, "#c6cedd", lw(1)); round(c, 168, 0, 40, "#e2604a", lw(1.3)); };

  // ── 손과 도구
  function hand(flip, grip) { return function (c) {
    var r = grip ? 56 : 60, L = lw(1.15); c.scale(flip ? -1 : 1, 1); c.rotate(-0.5); c.translate(0, -10);
    U.box(c, -r * 0.5, r * 0.55, r, r * 1.5, r * 0.2, "#fff6e6", L, INK); U.box(c, -r * 0.6, r * 0.5, r * 1.2, r * 0.42, r * 0.16, "#d9583f", L, INK); U.box(c, -r * 0.72, -r * 0.62, r * 1.44, r * 1.28, r * 0.52, "#ffd9b8", L, INK);
    c.beginPath(); c.ellipse(-r * 0.72, r * (grip ? -0.1 : 0.02), r * 0.27, r * 0.44, grip ? -0.9 : 0.5, 0, 7); c.fillStyle = "#ffd9b8"; c.fill(); c.lineWidth = L; c.strokeStyle = INK; c.stroke(); U.box(c, -r * 0.62, -r * 0.2, r * 0.4, r * 0.6, r * 0.2, "#ffd9b8");
    [-0.24, 0.1, 0.42].forEach(function (k) { U.line(c, [[r * k, -r * 0.56], [r * k, -r * (grip ? 0.05 : 0.2)]], L * 0.7, "rgba(150,80,50,.7)"); });
  }; }
  F.ck_hand_r = hand(false, false); F.ck_hand_l = hand(true, false); F.ck_hand_r_grip = hand(false, true); F.ck_hand_l_grip = hand(true, true);
  function stick(c, y0, y1, w, col) { U.box(c, -w / 2, y0, w, y1 - y0, w / 2, col, lw(1.1), INK); }
  F.ck_knife = function (c) { c.beginPath(); c.moveTo(-14, -205); c.quadraticCurveTo(34, -150, 30, 70); c.lineTo(-14, 70); c.closePath(); c.fillStyle = "#eef3fa"; c.fill(); c.lineWidth = lw(1.2); c.strokeStyle = INK; c.lineJoin = "round"; c.stroke(); U.box(c, -20, 62, 44, 140, 16, "#8a5a38", lw(1.2), INK); };
  F.ck_spatula = function (c) { stick(c, -205, 90, 40, "#c98a55"); U.box(c, -56, 60, 112, 145, 20, "#e7b27a", lw(1.3), INK); };
  F.ck_chopsticks = function (c) { [-1, 1].forEach(function (k) { U.line(c, [[k * 8, -225], [k * 26, 220]], 24, INK); U.line(c, [[k * 8, -225], [k * 26, 220]], 12, "#e8a25c"); }); };
  F.ck_ladle = function (c) { stick(c, -110, 205, 24, "#b9c4d8"); round(c, 0, -145, 56, "#c6cedd", lw(1.2)); round(c, 0, -145, 40, "#9aa6bd", lw(0.7)); };
  F.ck_whisk = function (c) { stick(c, 10, 195, 32, "#8a5a38"); [16, 34, 50].forEach(function (a) { U.ell(c, 0, -90, a, 105, null, lw(0.8), "#8b93a8"); }); };
  F.ck_spoon = function (c) { stick(c, -70, 175, 24, "#e6ebf5"); U.ell(c, 0, -115, 44, 62, "#eef3fa", lw(1.2), INK); U.ell(c, 0, -112, 30, 46, "#c6cedd"); };
  F.ck_brush = function (c) { stick(c, -40, 155, 28, "#c98a55"); U.box(c, -28, -80, 56, 46, 8, "#b9c4d8", lw(1), INK); U.box(c, -24, -155, 48, 80, 18, "#f6e2b8", lw(1.1), INK); };
  F.ck_stick = function (c) { stick(c, -205, 205, 20, "#f3e2c4"); };
  function bottle(col, cap) { return function (c) { U.box(c, -48, -125, 96, 170, 30, col, lw(1.3), INK); c.beginPath(); c.moveTo(-34, 44); c.lineTo(34, 44); c.lineTo(10, 122); c.lineTo(-10, 122); c.closePath(); c.fillStyle = cap; c.fill(); c.lineWidth = lw(1.2); c.strokeStyle = INK; c.lineJoin = "round"; c.stroke(); shine(c, -20, -60, 9, 40); }; }
  F.ck_bottle_ketchup = bottle("#e8443a", "#ffd9c8"); F.ck_bottle_cream = bottle("#fff8ec", "#d8c8e8"); F.ck_bottle_honey = bottle("#b06ee8", "#ffd36b");
  F.ck_shaker = function (c) { U.box(c, -46, -95, 92, 130, 20, "#e6ebf5", lw(1.3), INK); U.box(c, -50, 30, 100, 62, 20, "#c6cedd", lw(1.2), INK); [-24, 0, 24].forEach(function (x) { round(c, x, 66, 6, INK, 0); }); };

  // ── 재료 조각
  F.ck_bit_rice = function (c, v) { U.ell(c, 0, 0, 17, 10.5, cook("#fffcf2", "#f3ba5c", "#542e1a", v), lw(0.45), "rgba(120,72,38,.95)"); };
  F.ck_bit_egg = function (c, v) { lump(c, 27, 23, cook("#ffe260", "#faba3a", "#6e3e1c", v), lw(0.6), 2); };
  F.ck_bit_leek = function (c, v) { U.ell(c, 0, 0, 19, 18, cook("#8ad060", "#689e3e", "#3e3a1a", v), lw(0.6), INK); U.ell(c, 0, 0, 9, 8, "#eef7cf", lw(0.3), "rgba(70,110,40,.8)"); };
  F.ck_bit_meat = function (c, v) { lump(c, 48, 34, cook("#e58a7e", "#a9623c", "#3d2016", v), lw(0.9), 1); U.line(c, [[-24, -6], [22, 6]], 7, v < 0.5 ? "rgba(255,230,220,.8)" : "rgba(80,36,16,.55)"); };
  F.ck_bit_rat = function (c, v) { U.box(c, -44, -38, 88, 76, 22, cook("#d9857a", "#a95f3a", "#3d2016", v), lw(0.9), INK); U.line(c, [[-22, 0], [22, 0]], 7, "rgba(255,230,220,.5)"); };
  F.ck_bit_potato = function (c, v) { U.box(c, -36, -32, 72, 64, 16, cook("#f0dca0", "#e0a648", "#5a3418", v), lw(0.8), INK); shine(c, -12, -12, 12, 7); };
  F.ck_bit_fry = function (c, v) { U.box(c, -70, -16, 140, 32, 10, cook("#f3e2ac", "#f0b13c", "#6a3e18", v), lw(0.8), INK); U.line(c, [[-52, -5], [48, -5]], 5, "rgba(255,255,255,.4)"); };
  F.ck_bit_pepper = function (c, v) { U.ell(c, 0, 0, 27, 24, cook("#ff5a3a", "#d8401e", "#4a1a10", v), lw(0.7), INK); U.ell(c, 0, 0, 13, 11, "#ffd98a", lw(0.4), "rgba(140,40,20,.8)"); };
  F.ck_bit_mushroom = function (c, v) { lump(c, 40, 34, cook("#c9b2e6", "#9a7ab8", "#3a2c40", v), lw(0.7), 5); round(c, -10, -6, 7, "rgba(255,255,255,.7)", 0.1); round(c, 12, 4, 5, "rgba(255,255,255,.7)", 0.1); };
  F.ck_bit_moss = function (c, v) { lump(c, 34, 28, cook("#74c069", "#4f8a3e", "#2c3318", v), lw(0.7), 4); U.line(c, [[-16, 4], [0, -10], [16, 6]], 5, "rgba(210,245,180,.7)"); };
  F.ck_bit_snail = function (c, v) { lump(c, 44, 34, cook("#d9a27a", "#b8702e", "#3f2212", v), lw(0.9), 6); U.line(c, [[-20, 0], [4, -12], [22, 4]], 6, "rgba(90,45,20,.5)"); };
  F.ck_bit_noodle = function (c, v) { var a = [], i, col = mix("#fff6de", "#ffde8c", v); for (i = 0; i <= 26; i++) { var u = i / 26, q = 82 * (0.25 + 0.75 * u); a.push([Math.cos(u * 9) * q, Math.sin(u * 9) * q * 0.86]); } U.line(c, a, 22, INK); U.line(c, a, 16, col); };
  F.ck_bit_fruit = function (c) { c.beginPath(); c.moveTo(-54, 12); c.lineTo(-18, -38); c.lineTo(46, -24); c.lineTo(54, 14); c.lineTo(4, 40); c.closePath(); c.fillStyle = "#8fe8d2"; c.fill(); c.lineWidth = lw(0.9); c.strokeStyle = INK; c.lineJoin = "round"; c.stroke(); U.line(c, [[-18, -34], [4, 36]], 4, "rgba(255,255,255,.8)"); };

  // ── 통째 재료
  F.ck_whole_leek = function (c) { U.box(c, -235, -36, 470, 72, 30, U.grad(c, -235, 0, 235, 0, [[0, "#fbfbe8"], [0.3, "#dcefb0"], [0.6, "#8fce66"], [1, "#6cb54e"]]), lw(1.2), INK); U.line(c, [[-200, -12], [200, -12]], lw(0.7), "rgba(255,255,255,.6)"); U.line(c, [[-190, 12], [205, 12]], lw(0.5), "rgba(60,110,40,.4)"); };
  F.ck_whole_meat = function (c) { lump(c, 185, 95, "#e58a7e", lw(1.4), 1); U.line(c, [[-120, -20], [-20, 10], [110, -14]], 16, "rgba(255,235,225,.85)"); U.line(c, [[-90, 40], [60, 46]], 10, "rgba(255,235,225,.7)"); };
  F.ck_whole_rat = function (c) { U.box(c, -190, -88, 380, 176, 60, "#d9857a", lw(1.4), INK); U.line(c, [[-120, -24], [120, -10]], 12, "rgba(255,235,225,.6)"); U.line(c, [[-100, 34], [90, 40]], 9, "rgba(150,70,60,.5)"); };
  F.ck_whole_bread = function (c) { U.box(c, -215, -108, 430, 216, 80, "#dc9c54", lw(1.5), INK); U.box(c, -185, -84, 370, 168, 60, "#f0c182"); [-100, 0, 100].forEach(function (x) { K.star(c, x, -20, 22, "#ffe9b0"); }); };
  F.ck_whole_potato = function (c) { lump(c, 138, 104, "#d8bd84", lw(1.4), 3); dots(c, 14, 105, 76, 7, "rgba(140,105,60,.6)"); shine(c, -50, -44, 34, 18); };
  F.ck_whole_pepper = function (c) { c.beginPath(); c.moveTo(-170, -34); c.quadraticCurveTo(40, -66, 185, 26); c.quadraticCurveTo(20, 62, -165, 36); c.closePath(); c.fillStyle = U.grad(c, -170, 0, 185, 0, [[0, "#ff7a3a"], [1, "#d8301e"]]); c.fill(); c.lineWidth = lw(1.3); c.strokeStyle = INK; c.lineJoin = "round"; c.stroke(); U.box(c, -196, -16, 40, 30, 10, "#6cab4c", lw(1), INK); U.line(c, [[-120, -14], [60, -16]], 9, "rgba(255,240,180,.8)"); };
  F.ck_whole_fruit = function (c) { c.beginPath(); [[-160, 10], [-90, -110], [60, -120], [160, -20], [100, 110], [-70, 118]].forEach(function (p, i) { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fillStyle = "#7fe0c9"; c.fill(); c.lineWidth = lw(1.4); c.strokeStyle = INK; c.lineJoin = "round"; c.stroke(); U.line(c, [[-90, -106], [-20, 10], [-66, 112]], 7, "rgba(255,255,255,.75)"); U.line(c, [[-20, 10], [156, -20]], 7, "rgba(255,255,255,.75)"); };
  F.ck_whole_moss = function (c) { lump(c, 150, 105, "#6fb55e", lw(1.4), 5); for (var i = 0; i < 12; i++) { var a = i * 2.4, d = Math.sqrt(i / 12); U.line(c, [[Math.cos(a) * d * 110 - 18, Math.sin(a) * d * 74 + 8], [Math.cos(a) * d * 110, Math.sin(a) * d * 74 - 12], [Math.cos(a) * d * 110 + 18, Math.sin(a) * d * 74 + 6]], 8, i % 2 ? "#a5dc8c" : "#4c8c40"); } };
  F.ck_dirt = function (c) { lump(c, 36, 28, "rgba(92,68,44,.9)", 0, 2); dots(c, 5, 26, 20, 5, "rgba(50,34,20,.8)"); };

  F.ck_rice_pile = function (c) { for (var i = 0; i < 26; i++) { var a = i * 2.4, d = Math.sqrt(i / 26) * 56; c.save(); c.translate(Math.cos(a) * d, Math.sin(a) * d); c.rotate(i); U.ell(c, 0, 0, 13, 8, "#fffcf2", lw(0.4), "rgba(120,72,38,.95)"); c.restore(); } };
  F.ck_plum = function (c) { round(c, 0, 0, 34, "#e0506a", lw(1)); shine(c, -10, -12, 9, 6); };
  F.ck_nori = function (c) { U.box(c, -62, -76, 124, 152, 4, "#24402f", lw(1.1), "#13241a"); for (var i = 0; i < 6; i++) U.line(c, [[-44, -56 + i * 22], [4 + (i % 3) * 16, -56 + i * 22]], lw(0.4), "rgba(140,190,150,.5)"); };
  F.ck_dough_ball = function (c) { lump(c, 66, 62, "#fff0cf", lw(1.3), 1); shine(c, -20, -24, 18, 10); };

  F.ck_egg = function (c) { U.ell(c, 0, 0, 42, 55, "#fff3dc", lw(1.3), INK); shine(c, -13, -20, 9, 13); };
  F.ck_egg_yolk = function (c) { lump(c, 46, 42, "#fff9ea", lw(0.8), 3); round(c, 4, 2, 21, "#ffc43a", lw(0.7)); shine(c, -3, -5, 6, 4); };
  F.ck_omelet_flat = function (c, v) { lump(c, 188, 184, cook("#ffe98a", "#fbc84a", "#7a4a20", v), lw(1), 2); dots(c, 14, 150, 145, 9, cook("#fff3b8", "#eaa934", "#5a3014", v)); };
  F.ck_omelet_roll = function (c) { U.box(c, -165, -68, 330, 136, 66, "#fbc84a", lw(1.4), INK); U.line(c, [[-120, -26], [115, -30]], 12, "rgba(255,248,210,.75)"); U.line(c, [[-130, 26], [130, 22]], lw(0.8), "rgba(170,100,20,.6)"); };
  F.ck_toast = function (c, v) { U.box(c, -98, -90, 196, 180, 44, "#c98444", lw(1.3), INK); U.box(c, -82, -74, 164, 148, 32, cook("#fff4da", "#eab364", "#4c2a18", v)); K.star(c, 0, 0, 24, cook("#fffdf2", "#f8d79a", "#6a4020", v)); };
  F.ck_steak = function (c, v) { lump(c, 104, 76, cook("#e58a7e", "#a55c36", "#3a1f16", v), lw(1.3), 1); [-44, 0, 44].forEach(function (x) { U.line(c, [[x - 22, 30], [x + 22, -30]], 9, v < 0.4 ? "rgba(255,230,220,.6)" : "rgba(70,30,14,.7)"); }); };
  F.ck_soup_small = function (c) { round(c, 0, 0, 62, "#c94a38", lw(1.1)); round(c, 0, 0, 50, "#f6d79a", lw(0.7)); [[-16, -8], [14, 6], [-4, 20]].forEach(function (p) { round(c, p[0], p[1], 8, "#7cc258", lw(0.4)); }); };
  F.ck_rice_small = function (c) { round(c, 0, 0, 62, "#6fa8c9", lw(1.1)); round(c, 0, 0, 50, "#fffcf2", lw(0.7)); dots(c, 14, 38, 38, 5, "#eadfc6"); };

  F.ck_croquette = function (c, v) { U.ell(c, 0, 0, 76, 56, cook("#f3dcaa", "#e5a03c", "#5c3418", v), lw(1.2), INK); dots(c, 22, 62, 44, 6, cook("#d9b06a", "#b8741e", "#38200e", v)); };
  F.ck_filling = function (c) { lump(c, 88, 74, "#d98f72", lw(1.2), 4); dots(c, 16, 70, 56, 9, "#b9a2d6"); dots(c, 9, 60, 48, 7, "#8fce66"); };
  F.ck_dumpling_skin = function (c) { round(c, 0, 0, 158, "#fdf5e2", lw(1.3)); round(c, 0, 0, 140, "#fffaf0", 0); };
  F.ck_dumpling = function (c, v) { K.star(c, 0, 4, 80, mix("#fdf5e2", "#ffeec6", v), lw(1.3)); round(c, 0, 4, 20, mix("#f3e2c4", "#f6cf96", v), lw(0.7)); };
  function shell(a, b) { return function (c) { round(c, 0, 0, 122, a, lw(1.5)); spiral(c, 104, 2.6, 15, b); shine(c, -46, -56, 26, 14); }; }
  F.ck_snail_shell = shell("#a3623a", "#6e3d1e"); F.ck_snail_shell_clean = shell("#e09a54", "#a9602a");
  F.ck_butter = function (c) { U.box(c, -40, -30, 80, 60, 12, "#ffe27a", lw(1), INK); shine(c, -12, -12, 14, 6); };
  F.ck_skewer_stick = function (c) { U.box(c, -228, -7, 456, 14, 7, "#e7c490", lw(0.9), INK); };

  F.ck_bread = function (c, v) { lump(c, 160, 122, cook("#f6e2bc", "#cf8a45", "#4a2a18", v), lw(1.5), 2); [-60, 0, 60].forEach(function (x) { U.line(c, [[x - 24, 44], [x + 24, -44]], 12, cook("#fff4da", "#f0c182", "#6a4020", v)); }); };
  function half(k) { return function (c) { c.scale(k, 1); c.beginPath(); c.moveTo(86, -118); c.quadraticCurveTo(-88, -120, -88, 0); c.quadraticCurveTo(-88, 122, 86, 118); c.closePath(); c.fillStyle = "#cf8a45"; c.fill(); c.lineWidth = lw(1.4); c.strokeStyle = INK; c.lineJoin = "round"; c.stroke(); U.box(c, 40, -106, 48, 212, 14, "#f7e6c4", lw(0.8), INK); for (var i = 0; i < 6; i++) { var y = -84 + i * 34; c.beginPath(); c.moveTo(62, y - 20); c.lineTo(86, y); c.lineTo(62, y + 20); c.lineTo(44, y); c.closePath(); c.fillStyle = i % 2 ? "#c39bff" : "#9a68f0"; c.fill(); } }; }
  F.ck_bread_half_l = half(1); F.ck_bread_half_r = half(-1);
  F.ck_tart = function (c, v) { round(c, 0, 0, 155, cook("#f3dcae", "#dc9a4c", "#4a2a18", v), lw(1.5)); for (var i = 0; i < 18; i++) U.line(c, [[Math.cos(i * 0.349) * 128, Math.sin(i * 0.349) * 128], [Math.cos(i * 0.349) * 150, Math.sin(i * 0.349) * 150]], 7, "rgba(120,66,30,.45)"); round(c, 0, 0, 122, cook("#fbeecb", "#fbe0a2", "#6a4020", v), lw(0.9)); };
  function claws(c, col) { [-1, 1].forEach(function (k) { [-40, 10, 60].forEach(function (y, i) { U.line(c, [[k * 120, y], [k * 180, y - 20 + i * 18], [k * 200, y + 10 + i * 18]], 26, INK); U.line(c, [[k * 120, y], [k * 180, y - 20 + i * 18], [k * 200, y + 10 + i * 18]], 15, col); }); c.save(); c.translate(k * 138, -104); c.rotate(k * 0.5); U.ell(c, 0, 0, 46, 34, col, lw(1.2), INK); U.line(c, [[k * 4, -30], [k * 10, 0]], 8, INK); c.restore(); }); }
  F.ck_crab = function (c, v) { var col = cook("#c98a78", "#f0693e", "#47201a", v); claws(c, col); U.ell(c, 0, 10, 140, 104, col, lw(1.5), INK); dots(c, 9, 96, 66, 12, "rgba(255,235,220,.4)"); [-36, 36].forEach(function (x) { round(c, x, -74, 12, "#2b1a14", 0); }); };
  F.ck_salt_crust = function (c) { lump(c, 200, 134, "#f8f4ff", lw(1.4), 3); dots(c, 26, 170, 104, 8, "#dcd2ee"); shine(c, -70, -60, 46, 20); };
  F.ck_king_body = function (c, v) { var col = mix("#7a4a52", "#f05a34", v); U.ell(c, 0, 0, 158, 126, col, lw(1.6), INK); [[-60, -40], [0, -64], [60, -40], [-80, 26], [80, 26], [0, 6]].forEach(function (p) { c.beginPath(); c.moveTo(p[0] - 20, p[1] + 16); c.lineTo(p[0], p[1] - 20); c.lineTo(p[0] + 20, p[1] + 16); c.closePath(); c.fillStyle = mix("#a8a3b4", "#ffd0a8", v); c.fill(); c.lineWidth = lw(0.7); c.strokeStyle = INK; c.stroke(); }); };
  F.ck_king_leg = function (c, v) { var col = mix("#8a5a62", "#f56a3e", v); U.box(c, -112, -22, 120, 44, 20, col, lw(1.2), INK); c.beginPath(); c.moveTo(0, -20); c.lineTo(110, 14); c.lineTo(4, 24); c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = lw(1.2); c.strokeStyle = INK; c.lineJoin = "round"; c.stroke(); round(c, 2, 0, 18, mix("#a8a3b4", "#ffb48a", v), lw(0.8)); };
  F.ck_jelly = function (c) { round(c, 0, 0, 114, "rgba(190,120,240,.9)", lw(1.3)); round(c, 0, 0, 76, "rgba(222,170,255,.9)", lw(0.7)); shine(c, -34, -40, 24, 13); for (var i = 0; i < 8; i++) U.line(c, [[Math.cos(i * 0.785) * 80, Math.sin(i * 0.785) * 80], [Math.cos(i * 0.785) * 108, Math.sin(i * 0.785) * 108]], 6, "rgba(255,255,255,.4)"); };
  F.ck_cloud = function (c) { var p = [], i; for (i = 0; i < 9; i++) { var a = i * 0.698; round(c, Math.cos(a) * 82, Math.sin(a) * 82, 58, "#e6d0fa", lw(1.2)); } round(c, 0, 0, 108, "#efdefd", 0); for (i = 0; i < 7; i++) { a = i * 0.9; U.ell(c, Math.cos(a) * 62, Math.sin(a) * 62, 34, 26, i % 2 ? "#fff" : "#dcc0f6"); } };
  F.ck_ice_cubes = function (c) { [[-60, -40], [40, -56], [-20, 30], [70, 34], [-84, 48]].forEach(function (p, i) { c.save(); c.translate(p[0], p[1]); c.rotate(i * 0.7); U.box(c, -42, -42, 84, 84, 16, i % 2 ? "#d6f2ff" : "#bfe9ff", lw(1), INK); shine(c, -14, -16, 14, 8); c.restore(); }); };
  F.ck_ice_snow = function (c) { lump(c, 140, 136, "#f6fcff", lw(1), 2); dots(c, 30, 118, 112, 9, "#d3edf8"); lump(c, 74, 70, "#ffffff", 0, 1); };
  return { put: put, food: food, image: image, has: has, preload: preload, lump: lump, F: F };
})();
