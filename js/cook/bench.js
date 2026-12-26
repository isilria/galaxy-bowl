/* 조리대 위의 물건들 — 손질한 재료, 팬 속 알갱이, 접시, 오븐, 올려 둔 냄비.
   상태(b)는 숫자와 글자뿐이라 그대로 베껴 둘 수 있어요(snap). 화면을 접거나 펴면 그 동작 처음으로 돌아가요 */
GB.cookBench = (function () {
  var K = GB.cookKit, A = GB.cookArt, U = GB.sart, lw = K.lw, clamp = K.clamp, lerp = K.lerp, hyp = K.hyp, rnd = K.rnd, ease = K.ease, HA = 2.2, PR = 235;
  // 알갱이 종류: 그림, 반지름, 한 번에 넣는 개수, 팬에서 밀리는 정도
  var BIT = {
    rice: { id: "ck_bit_rice", r: 13.5, n: 40 }, egg: { id: "ck_bit_egg", r: 26, n: 11 }, leek: { id: "ck_bit_leek", r: 18, n: 15 }, meat: { id: "ck_bit_meat", r: 38, n: 6 }, rat: { id: "ck_bit_rat", r: 40, n: 3 },
    potato: { id: "ck_bit_potato", r: 34, n: 8 }, fry: { id: "ck_bit_fry", r: 34, n: 11 }, pepper: { id: "ck_bit_pepper", r: 24, n: 7 }, moss: { id: "ck_bit_moss", r: 30, n: 7 }, mushroom: { id: "ck_bit_mushroom", r: 30, n: 7 }, snail: { id: "ck_bit_snail", r: 40, n: 5 },
    noodle: { id: "ck_bit_noodle", r: 84, n: 9, soft: 0.5, big: 1 }, toast: { id: "ck_toast", r: 86, n: 2, big: 1 }, steak: { id: "ck_steak", r: 84, n: 2, big: 1 }, croquette: { id: "ck_croquette", r: 62, n: 3, big: 1 }, dumpling: { id: "ck_dumpling", r: 74, n: 3, big: 1 },
    omelet: { id: "ck_omelet_roll", r: 90, n: 1, big: 1 }, butter: { id: "ck_butter", r: 36, n: 1 }, fruit: { id: "ck_bit_fruit", r: 52, n: 4 }, mush: { id: "ck_filling", r: 60, n: 1 }, soup: { id: "", r: 40, n: 16 },
  };
  function fresh(dish) { return { dish: dish, station: "stove", vessel: null, onBoard: null, stock: [], obj: null, plate: { type: GB.cookRecipes && dish ? GB.cookRecipes.plate(dish) : "ck_plate", side: 0, got: [], sauce: [], objs: [], soup: 0, snow: 0 }, drops: [], amt: {}, bg: null, oven: 0, fill: null, pk: 0, bk: 0 }; }
  function snap(b) { return JSON.parse(JSON.stringify(b)); }
  function bit(c, q, x, y, s) { var B = BIT[q.k]; if (!B || !B.id) return; if (q.k === "rice") { for (var i = 0; i < 3; i++) { var w = (q.a || 0) + i * 2.1; A.food(c, B.id, q.c || 0, x + Math.cos(w) * 10, y + Math.sin(w) * 10, { rot: w * 1.7, s: (s || 1) * 0.82 }); } return; }      // 밥은 한 덩이에 세 톨
    A.food(c, B.id, q.c || 0, x, y, { rot: q.a || 0, s: s || 1 }); }
  function heap(c, k, n, x, y, rad, s) { var B = BIT[k]; n = Math.min(n, 26); for (var i = 0; i < n; i++) { var a = i * 2.4, d = Math.sqrt((i + 0.3) / n) * rad; bit(c, { k: k, a: i * 1.7, c: 0 }, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.9, s || Math.min(1, rad / (B.r * 1.5))); } }
  function stock(c, q, x, y, lift) {      // 작은 그릇에 담긴 재료
    K.shadow(c, x, y, 80, 80, lift); y -= lift * 28;
    if (q.k === "egg") { A.put(c, "ck_egg", x, y); return; } A.put(c, "ck_side_bowl", x, y); if (q.k === "rice") A.put(c, "ck_rice_pile", x, y); else if (q.k === "soup") K.round(c, x, y, 62, q.col || "#f6f7ff", lw(0.6)); else if (BIT[q.k].big) bit(c, q, x, y, 52 / BIT[q.k].r); else heap(c, q.k, 7, x, y, 40, Math.min(0.9, 30 / BIT[q.k].r));
  }

  // ── 팬·냄비·솥·뜰채
  function vessel(kind) { return { kind: kind, x: K.S.x, y: K.S.y, tx: K.S.x, ty: K.S.y, vx: 0, vy: 0, held: false, P: [], tilt: 0, lift: 0, heat: 0, rub: 0, on: true }; }
  function add(v, k, n, hopIn) { var B = BIT[k]; n = n || B.n; for (var i = 0; i < n; i++) { var a = i * 2.4 + v.P.length, d = Math.sqrt((i + 0.5) / n) * (B.big ? 105 : 120) * (n === 1 ? 0 : 1); v.P.push({ k: k, r: B.r, x: Math.cos(a) * d, y: Math.sin(a) * d, vx: Math.cos(a) * 130, vy: Math.sin(a) * 130, a: B.big ? rnd(-0.4, 0.4) : rnd(0, 6), c: 0, c2: 0, g: B.soft || rnd(0.7, 1), hop: 0 }); } }
  function tick(v, dt, home) {
    var ox = v.x, oy = v.y, i, j, z, a, b; if (!v.held && home) { v.tx = lerp(v.tx, K.S.x, ease(0.004, dt)); v.ty = lerp(v.ty, K.S.y, ease(0.004, dt)); }
    var k = ease(0.0000005, dt); v.x = lerp(v.x, v.tx, k); v.y = lerp(v.y, v.ty, k); var vx = (v.x - ox) / dt, vy = (v.y - oy) / dt, ax = clamp(vx - v.vx, -1600, 1600), ay = clamp(vy - v.vy, -1600, 1600); v.vx = vx; v.vy = vy;
    v.on = hyp(v.x - K.S.x, v.y - K.S.y) < PR * 0.62; var lim = v.kind === "basket" ? 164 : v.kind === "stonepot" ? 180 : 200, fr = Math.pow(v.kind === "pot" ? 0.12 : 0.03, dt / 2), P = v.P;
    P.forEach(function (q) { q.vx -= ax * (q.g || 0.85); q.vy -= ay * (q.g || 0.85); if (q.hop > 0) q.hop = Math.max(0, q.hop - dt * 2.6); });
    for (z = 0; z < 2; z++) {
      for (i = 0; i < P.length; i++) { a = P[i]; a.vx = a.vx * fr + 1900 * v.tilt * dt / 2; a.vy *= fr; a.x += a.vx * dt / 2; a.y += a.vy * dt / 2; a.a += (a.vx - a.vy) / a.r * (BIT[a.k].big ? 0.04 : 0.18) * dt / 2; var d = hyp(a.x, a.y), m = lim - a.r * (a.k === "noodle" || a.k === "omelet" ? 0.75 : 1); if (d > m) { var nx = a.x / d, ny = a.y / d, vn = a.vx * nx + a.vy * ny; a.x = nx * m; a.y = ny * m; if (vn > 0) { a.vx -= vn * 1.35 * nx; a.vy -= vn * 1.35 * ny; } } }
      for (i = 0; i < P.length; i++) for (j = i + 1; j < P.length; j++) { a = P[i]; b = P[j]; if (a.k === "soup" || b.k === "soup") continue; var ex = b.x - a.x, ey = b.y - a.y, rr = (a.r + b.r) * (a.k === "noodle" ? 0.5 : 0.92); if (ex > rr || ex < -rr || ey > rr || ey < -rr) continue; var e2 = ex * ex + ey * ey; if (e2 >= rr * rr || e2 < 1e-6) continue; var e = Math.sqrt(e2), o = (rr - e) * 0.32 / e; a.x -= ex * o; a.y -= ey * o; b.x += ex * o; b.y += ey * o; }
    }
  }
  // 그리기. liquid = 국물 색, bubble = 끓는 정도
  function drawVessel(c, v, t, o) {
    o = o || {}; var L = v.lift * 32, x = v.x, y = v.y - L, r = v.kind === "basket" ? 176 : v.kind === "stonepot" ? 220 : PR; K.shadow(c, v.x, v.y, r, r, v.lift);
    c.save(); c.translate(x, y); c.rotate(v.tilt * 0.06); c.scale((1 - 0.12 * v.tilt) * (1 + v.lift * 0.03), 1 + v.lift * 0.03);
    A.put(c, "ck_" + v.kind, 0, 0, { v: v.heat }); var inn = v.kind === "stonepot" ? 182 : 200;
    if (o.liquid) { var lr = inn * Math.sqrt(clamp(o.level == null ? 1 : o.level, 0, 1)); if (lr > 8) K.round(c, v.tilt * (inn - lr), 0, lr, o.liquid, lw(0.6)); for (var i = 0; i < 10 * (o.bubble || 0); i++) { var bk = (t * 1.3 + i * 0.37) % 1, ba = i * 2.4 + Math.floor(t * 1.3 + i * 0.37), bd = inn * 0.8 * ((i % 5 + 1) / 5); c.save(); c.globalAlpha *= 1 - bk; c.beginPath(); c.arc(Math.cos(ba) * bd, Math.sin(ba) * bd, 5 + bk * 13, 0, 7); c.lineWidth = lw(0.6); c.strokeStyle = "#fff"; c.stroke(); c.restore(); } }
    if (o.inside) o.inside(c);
    v.P.forEach(function (q) { if (q.hid) return; var h = Math.sin(clamp(q.hop || 0, 0, 1) * Math.PI); bit(c, q, q.x, q.y - h * 70, 1 + h * 0.22); });
    c.restore();
    if (v.held || v.lift > 0.1) { if (v.kind === "pan" || v.kind === "basket") A.put(c, "ck_hand_r_grip", x + Math.cos(HA) * 365, y + Math.sin(HA) * 365); else { var hw = v.kind === "stonepot" ? 245 : 262; A.put(c, "ck_hand_l_grip", x - hw, y + 36); A.put(c, "ck_hand_r_grip", x + hw, y + 36); } }
  }

  // ── 접시와 그 위
  function plateAt(b) { var s = b.plate.sv == null ? b.plate.side : b.plate.sv; return { x: lerp(K.D.x, K.D2.x, s), y: lerp(K.D.y, K.D2.y, s), z: lerp(1, K.D2.r / K.D.r, s) }; }      // side 1: 도마 옆에 작게
  function drawPlate(c, b, t, w) {
    b.drops.forEach(function (q) { bit(c, q, q.x, q.y); });
    if (b.pk < 0.01) return; var P = b.plate, p = w.plateItem || plateAt(b), z = p.z || 1, l = p.lift || 0, y = p.y - l * 30 + (1 - b.pk) * 900;
    K.shadow(c, p.x, p.y + (1 - b.pk) * 900, 225 * z, 225 * z, l); c.save(); c.translate(p.x, y); c.scale(z, z); A.put(c, P.type, 0, 0);
    if (P.soup > 0) K.round(c, 0, 0, ({ ck_soup_bowl: 158, ck_noodle_bowl: 176 }[P.type] || 150) * Math.sqrt(Math.min(1, P.soup)), P.col || "#f6f7ff", lw(0.6));
    if (P.snow > 0) A.put(c, "ck_ice_snow", 0, 0, { s: 0.25 + 0.75 * Math.sqrt(P.snow) });
    P.objs.forEach(function (o) { obj(c, o, o.x, o.y, t); });
    function got(top) { P.got.forEach(function (q) { if (!q.top !== !top) return; var k = q.h * q.h; bit(c, q, lerp(q.px, q.sx, k), lerp(q.py, q.sy, k) - Math.sin(q.h * Math.PI) * 50, 1 + 0.25 * q.h); }); }
    got(0); P.sauce.forEach(function (q) { sauce(c, q); }); got(1); c.restore();
    if (l > 0.3) { A.put(c, "ck_hand_l", p.x - 220 * z, y + 95 * z); A.put(c, "ck_hand_r", p.x + 220 * z, y + 95 * z); }
  }
  function sauce(c, q) { q.lines.forEach(function (ln) { if (q.dot) ln.forEach(function (p, i) { if (i % 2) return; K.round(c, p[0] + Math.sin(i * 7) * 9, p[1] + Math.cos(i * 5) * 9, 6.5, q.col, 1.6); }); else if (ln.length > 1) { U.line(c, ln, q.w + 9, "rgba(67,40,26,.75)"); U.line(c, ln, q.w, q.col); U.line(c, ln.map(function (p) { return [p[0] - 2, p[1] - 4]; }), q.w * 0.22, "rgba(255,255,255,.5)"); } }); }

  // ── 하나로 뭉친 물건(주먹밥, 꼬치, 빵, 게, 젤리…). o = 자료, 그리는 법은 여기
  var OBJ = {
    ball: function (c, o, t) { GB.cookBench.ball(c, o, t); },
    skewer: function (c, o) { A.put(c, "ck_skewer_stick", 0, 0); for (var i = 0; i < (o.n == null ? 3 : o.n); i++) bit(c, { k: "rat", c: o.c || 0, a: 0 }, -100 + i * 100, 0, 1); if (o.sauce) sauce(c, o.sauce); },
    bread: function (c, o) { A.food(c, "ck_bread", o.c || 0, 0, 0); }, tart: function (c, o) { A.food(c, "ck_tart", o.c || 0, 0, 0); (o.top || []).forEach(function (p) { A.put(c, "ck_bit_fruit", p[0], p[1], { rot: p[2] }); }); },
    crab: function (c, o) { A.food(c, "ck_crab", o.c || 0, 0, 0); if (o.salt) A.put(c, "ck_salt_crust", 0, 0); },
    king: function (c, o) { (o.legs || []).forEach(function (l) { A.food(c, "ck_king_leg", o.c || 0, l[0], l[1], { rot: l[2] }); }); A.food(c, "ck_king_body", o.c || 0, 0, 0); },
    jelly: function (c, o, t) { var w = Math.sin(t * 20) * (o.wob || 0) * 0.1; c.save(); c.scale(1 + w, 1 - w); A.put(c, "ck_jelly", 0, 0); c.restore(); }, mold: function (c, o) { A.put(c, "ck_mold", 0, 0); if (o.frost) A.put(c, "ck_frost", 0, 0, { s: 0.55, a: o.frost }); },
    ice: function (c, o) { A.put(c, "ck_ice_cubes", 0, 0); if (o.frost) A.put(c, "ck_frost", 0, 0, { s: 0.6, a: o.frost }); }, cloud: function (c, o) { A.put(c, "ck_stick", 0, 110); A.put(c, "ck_cloud", 0, 0, { s: o.s || 1 }); },
    split: function (c, o) { A.put(c, "ck_bread_half_l", -85 - (o.gap || 0), 0); A.put(c, "ck_bread_half_r", 85 + (o.gap || 0), 0); }, c2: function (c, o, t) { GB.cookSteps2.draw(c, o, t); }, soupsmall: function (c) { A.put(c, "ck_soup_small", 0, 0, { s: 1.35 }); }, ricesmall: function (c) { A.put(c, "ck_rice_small", 0, 0, { s: 1.2 }); },
  };
  function obj(c, o, x, y, t) { c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); if (o.z) c.scale(o.z, o.z); OBJ[o.k](c, o, t); c.restore(); }
  var OBJR = { c2: 160, ball: 130, skewer: 150, bread: 150, tart: 150, crab: 170, king: 170, jelly: 110, mold: 120, ice: 120, cloud: 140, split: 170 };
  return { BIT: BIT, PR: PR, HA: HA, fresh: fresh, snap: snap, bit: bit, heap: heap, stock: stock, vessel: vessel, add: add, tick: tick, drawVessel: drawVessel, plateAt: plateAt, drawPlate: drawPlate, sauce: sauce, obj: obj, OBJR: OBJR };
})();

/* 위에서 본 주먹밥 덩이. o = { flat: [세 면이 눌린 정도], rot, press 지금 누르는 힘, spr 출렁임, grow, plum, nori } */
GB.cookBench.ball = (function () {
  var K = GB.cookKit, A = GB.cookArt, U = GB.sart, lw = K.lw, G = [], i, R = 158; for (i = 0; i < 95; i++) G.push({ a: i * 2.39996, d: Math.sqrt((i + 0.5) / 95) * 0.93, r: i * 1.3, star: i % 7 === 3 });
  function rad(o, th) { var r = 1.02 + 0.1 * (o.flat[0] + o.flat[1] + o.flat[2]) / 3, k, c1; for (k = 0; k < 3; k++) { if (o.flat[k] <= 0) continue; c1 = Math.cos(th - k * Math.PI * 2 / 3); if (c1 > 0.05) r = Math.min(r, K.lerp(1.06, 0.64, o.flat[k]) / c1); } return Math.min(r, 1.16); }
  return function (c, o, t) {
    var p = o.press || 0, gold = p >= 0.6 && p <= 0.86, sq = K.clamp(p * 0.24 - (o.spr || 0) * 0.35, -0.12, 0.34), RR = R * (o.big ? 1.17 : 1) * (0.2 + 0.8 * (o.grow == null ? 1 : o.grow)), sh, j; if (gold) U.glow(c, 0, 0, R * 2, "255,220,110", 0.7 + 0.2 * Math.sin(t * 30));
    for (sh = 1; sh >= 0; sh--) {
      c.save(); c.translate(sh * 8 + (p > 0.86 ? Math.sin(t * 90) * 6 : 0), sh * 20); c.scale(1 - sq, 1 + sq * 0.55); c.beginPath(); for (j = 0; j <= 72; j++) { var th = j * Math.PI / 36, r = rad(o, th - o.rot) * RR * 0.95; j ? c.lineTo(Math.cos(th) * r, Math.sin(th) * r) : c.moveTo(Math.cos(th) * r, Math.sin(th) * r); } c.closePath();
      if (sh) { c.fillStyle = "rgba(60,26,10,.28)"; c.fill(); c.restore(); }
    }
    c.fillStyle = gold ? "#fff3c4" : "#fffaf0"; c.fill(); c.lineWidth = lw(1.7); c.strokeStyle = gold ? "#c77a12" : K.INK; c.lineJoin = "round"; c.stroke(); c.save(); c.clip(); c.strokeStyle = "rgba(214,170,120,.30)"; c.lineWidth = RR * 0.3; c.stroke();
    G.forEach(function (g) { var a = g.a + o.rot, q = g.d * rad(o, g.a) * RR * 0.93, x = Math.cos(a) * q, y = Math.sin(a) * q; if (g.star) K.star(c, x, y, RR * 0.075, "#ffe08a", lw(0.45)); else { c.save(); c.translate(x, y); c.rotate(g.r + o.rot); U.ell(c, 0, 0, RR * 0.062, RR * 0.036, "#ffffff", lw(0.35), "rgba(170,125,85,.75)"); c.restore(); } });
    if (o.plum >= 1 && o.plum < 2) A.put(c, "ck_plum", 0, 0, { s: 1.2 - (o.plum - 1) * 0.6, a: 1 - (o.plum - 1) }); if (o.nori) { c.save(); c.translate(0, RR * 0.52); c.scale(1.5, 1.05); A.put(c, "ck_nori", 0, 0); c.restore(); }
    c.restore(); c.restore();
  };
})();
