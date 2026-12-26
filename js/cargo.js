/* 재료 배달 (0.8.30) — 주문, 배달 트럭이 와서 짐 로봇이 식자재 창고에 넣기. 창고 창은 js/pantry.js, 가게에 붙이는 곳은 js/scenes/shop.js
   - 값은 시장 값 + 배달비. 시장에서 파는 재료만 팔아요 (원정 재료는 원정에서만)
   - 주문하면 state.ship = { it: {재료: 개수}, left: 트럭이 올 때까지 남은 가게 초 }. 트럭이 내리기 전이면 같은 트럭에 더 실을 수 있어요
   - 가게 시간으로 흘러요: 멈춤이면 멈추고, 직접 조리나 창고 창을 볼 때는 천천히
   - 못 받고 보고를 듣거나, 나갔다 오면 flush()가 창고에 바로 넣어요. 산 재료가 사라지는 일은 없어요
   그림은 assets/spr/cargo.webp (조각표 js/cargo-art.js). 값은 모두 우리가 정한 것: RULE 한 곳 */
GB.cargo = (function () {
  var RULE = { fee: 0.12, wait: 12, fly: 1.9, open: 0.45, bot: 3.6, box: 14, pop: 0.22 };      // 배달비 12% · 트럭이 보일 때까지 · 내려앉기 · 문 열기 · 로봇 걸음 · 상자 하나에 몇 개 · 재료 하나 넣는 데
  // 가게마다 트럭이 내리는 자리(가게 안 칸), 로봇이 짐을 내려놓을 때 서는 칸, 상자를 놓는 칸, 창고 표시가 뜨는 자리(칸, 높이)
  var AT = { 1: { dock: [9.5, 8.6], stand: [5, 1], drop: [6, 1], tag: [7.1, 0.9, 2.0] }, 2: { dock: [12.3, 10.6], stand: [8, 1], drop: [9, 1], tag: [10, 0.9, 1.9] }, 3: { dock: [12.3, 11.4], stand: [11, 1], drop: [12, 1], tag: [13, 1, 1.9] } };
  var A = null, im = null;      // A: 지금 움직이는 것 { st: in 내려앉기 · open 문 열기 · walk 나르기 · store 넣기 · back 돌아가기 · out 떠나기 }

  function S() { return GB.state.get(); }
  function goods() { return GB.scenes.market.goods(); }
  function price(cart) {
    var n = 0, base = 0; Object.keys(cart).forEach(function (id) { n += cart[id]; base += cart[id] * GB.data.ING[id].price; });
    var fee = base && !(GB.evt && GB.evt.errand()) ? Math.max(1, Math.round(base * RULE.fee)) : 0; return { n: n, base: base, fee: fee, total: base + fee };      // 2장: 두리가 심부름하면 배달비 없음 (js/event/event.js)
  }
  function coming(id) { var q = S().ship; return q ? q.it[id] || 0 : 0; }
  function busy() { return !!S().ship; }
  function closed() { return S().settledDay === S().day; }      // 오늘 장부를 다 적은 뒤
  function canOrder() { return !closed() && (!S().ship || !A || A.st === "in"); }      // 트럭이 내린 뒤에는 짐을 다 넣고 나서
  function order(cart) {
    var s = S(), p = price(cart); if (!p.n || s.cash < p.total || !canOrder()) return null;
    GB.state.addCash(-p.total); s.today.ingredient += p.total; s.today.deliv = (s.today.deliv || 0) + p.total;
    if (!s.ship) s.ship = { it: {}, left: RULE.wait };
    Object.keys(cart).forEach(function (id) { if (cart[id] > 0) s.ship.it[id] = (s.ship.it[id] || 0) + cart[id]; });
    keep(); return p;
  }
  // 영업 중에는 저장하지 않아요 (영업 중 껐다 켜면 그날 저녁을 처음부터 해요. 돈과 재료, 주문이 같이 돌아가야 해서)
  function keep() { if (!GB.shopApi.open()) GB.state.save(); }
  function put(s) { Object.keys(s.ship.it).forEach(function (id) { GB.state.addStock(id, s.ship.it[id] * GB.state.packOf(id)); }); s.ship = null; }      // 원두는 한 봉지에 12잔
  // 남은 주문을 창고에 바로 넣기. 넣은 것이 있으면 true
  function flush() { var s = S(), had = !!s.ship; if (had) put(s); A = null; return had; }
  // 재고에 오는 중인 재료까지 더해서 셈하기
  function withComing(fn) { var s = S(), old = s.stock; if (!s.ship) return fn(); s.stock = Object.assign({}, old); Object.keys(s.ship.it).forEach(function (id) { s.stock[id] = (s.stock[id] || 0) + s.ship.it[id]; }); try { return fn(); } finally { s.stock = old; } }
  function left() { var q = S().ship; if (!q) return 0; return A ? A.st === "in" ? Math.max(0, RULE.fly - A.t) : 0 : q.left + RULE.fly; }      // 내려앉을 때까지 남은 가게 초
  function say() { var q = S().ship; if (!q) return ""; if (A && A.st !== "in") return "짐을 창고로 나르고 있어요"; var m = Math.max(1, Math.ceil(left() * 240 / GB.shopApi.len() / 5) * 5); return "배달 트럭이 오고 있어요. 가게 시계로 " + m + "분쯤 남았어요"; }

  // ── 가게 시간 한 걸음. H: 가게가 빌려주는 도구 { n, W(x, y), path, step, SPOT, front, snd, done } ──
  function tick(dt, H) {
    var s = S(), q = s.ship; if (dt <= 0) return;
    if (!A) { if (!q) return; q.left -= dt; if (q.left > 0) return; q.left = 0; A = { st: "in", t: 0, n: H.n, dk: H.W.apply(null, AT[H.n].dock) }; H.snd("truck_in"); return; }
    A.t += dt; var b = A.bot, at = AT[H.n];
    if (A.st === "in" && A.t >= RULE.fly) { next("open"); A.dust = 0.7; H.snd("truck_door"); }
    else if (A.st === "open" && A.t >= RULE.open) {
      var cnt = q ? Object.keys(q.it).reduce(function (a, id) { return a + q.it[id]; }, 0) : 0; if (!cnt) { next("out"); return; }
      var x = A.dk.gx, y = A.dk.gy, st = H.W.apply(null, at.stand); A.load = Math.max(1, Math.min(3, Math.ceil(cnt / RULE.box)));
      A.way = [{ gx: x - 2.35, gy: y + 1.15 }, { gx: x - 2.6, gy: H.front + 1 }, H.SPOT.doorOut];      // 옆문에서 나와 트럭 뒤로 돌아 문으로
      A.bot = { gx: x + 0.1, gy: y + 1.15, load: A.load, way: "se", path: A.way.concat([H.SPOT.doorIn], H.path(H.SPOT.doorIn, st)) }; next("walk");
    }
    else if (A.st === "walk" && H.step(b, dt, RULE.bot)) {
      b.load = 0; b.way = "ne"; A.box = A.load; A.pops = Object.keys(q ? q.it : {}).map(function (id) { return { id: id, n: q.it[id] }; }); A.boxAt = H.W.apply(null, at.drop); A.popN = A.pops.length;
      if (q) { put(s); keep(); H.done(A.pops); } next("store"); H.snd("truck_drop");
    }
    else if (A.st === "store") {
      A.pops.forEach(function (p, i) { if (!p.on && A.t > 0.25 + i * RULE.pop) { p.on = true; p.t = 0; H.snd("truck_pop"); } if (p.on) p.t += dt; });
      A.box = Math.ceil(A.load * Math.max(0, 1 - Math.max(0, A.t - 0.25) / (A.popN * RULE.pop + 0.35)));
      if (A.t > 0.9 && !A.sent) { A.sent = true; b.path = H.path({ gx: Math.round(b.gx), gy: Math.round(b.gy) }, H.SPOT.doorIn).concat([H.SPOT.doorOut], A.way.slice(0, 2).reverse(), [{ gx: A.dk.gx + 0.1, gy: A.dk.gy + 1.15 }]); }
      if (A.sent) H.step(b, dt, RULE.bot * 1.25);
      if (A.t > 1 + A.popN * RULE.pop + 0.9) { A.pops = null; A.box = 0; next("back"); }
    }
    else if (A.st === "back" && H.step(b, dt, RULE.bot * 1.25)) { A.bot = null; next("out"); H.snd("truck_out"); }
    else if (A.st === "out" && A.t >= RULE.fly) A = null;
    if (A && A.dust > 0) A.dust -= dt;
  }
  function next(st) { A.st = st; A.t = 0; }
  // 트럭이 서 있는 동안 지나가는 사람은 가게 쪽 줄로 비켜 걸어요
  function dodge(w, dt, front) {
    if (!A || A.st === "out" || w.gy < front + 0.6 || Math.abs(w.gx - A.dk.gx) > 3.4) return;
    var to = front + 0.95; if (w.gy > to) w.gy = Math.max(to, w.gy - dt * 2.2);
  }

  // ── 그리기. V: { K 3D 크기, at(gx, gy) 화면 자리, t } ──
  function ready() { if (!im) { im = new Image(); im.onload = function () { im.ok = true; GB.stage.requestDraw(); }; im.src = GB.config.assetDir + "spr/cargo.webp?v=1"; } return !!im.ok; }
  function piece(c, id, x, y, k, flip) { var m = GB.cargoArt[id]; if (!ready() || !m) return; c.imageSmoothingQuality = "high"; if (flip) { c.save(); c.translate(x, 0); c.scale(-1, 1); c.translate(-x, 0); } c.drawImage(im, m[0], m[1], m[2], m[3], x + m[4] * k, y + m[5] * k, m[2] * k, m[3] * k); if (flip) c.restore(); }
  function pose() {      // 트럭 자리와 높이
    if (A.st === "in") { var k = Math.min(1, A.t / RULE.fly), e = 1 - Math.pow(1 - k, 2.4), z = 1 - Math.min(1, k * 1.02); return { gx: A.dk.gx - 13 * (1 - e), h: 4.2 * z * z + 0.55 * Math.max(0, 1 - Math.pow(k, 6)) }; }
    if (A.st === "out") { var j = Math.min(1, A.t / RULE.fly), f = Math.pow(j, 2.4); return { gx: A.dk.gx + 15 * f, h: 0.7 * Math.min(1, j * 3) + 4 * f }; }
    return { gx: A.dk.gx, h: 0 };
  }
  function oval(c, x, y, rx, ry, fill) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); }
  function truck(c, V) {
    var p = pose(), q = V.at(p.gx, A.dk.gy), U = 100 * V.K, up = p.h * 86.6 * V.K, air = p.h > 0.02, g = Math.max(0, 1 - p.h / 5);
    c.save(); c.translate(q.x, q.y); c.rotate(0.4636); oval(c, 0, 0, U * 2.75, U * 0.92, "rgba(20,12,30," + (0.30 * g + 0.04).toFixed(3) + ")"); c.restore();
    if (A.dust > 0) { var f = 1 - A.dust / 0.7; c.save(); for (var i = 0; i < 14; i++) { var a = i / 14 * 6.283, r = U * (2 + f * 1.3), z = U * (0.16 + 0.05 * (i % 3)) * (1 + f); c.globalAlpha = 0.75 * (1 - f); oval(c, q.x + Math.cos(a) * r, q.y + Math.sin(a) * r * 0.46, z, z * 0.8, i % 2 ? "#e6e8f2" : "#cfd3e4"); } c.restore(); }
    if (air) [[-1.18, -1.02], [1.52, -1.02], [-1.18, 1.02], [1.52, 1.02]].forEach(function (w, i) {      // 뜨는 발에서 나오는 빛
      var x = q.x + (-w[0] + w[1]) * 0.7071 * U, y, L = U * (0.5 + 0.12 * Math.sin(V.t * 30 + i * 2)); y = q.y - (w[0] + w[1]) * 0.3536 * U - up;
      var gr = c.createLinearGradient(0, y, 0, y + L); gr.addColorStop(0, "rgba(150,245,255,.85)"); gr.addColorStop(1, "rgba(120,220,255,0)"); c.fillStyle = gr; c.beginPath(); c.moveTo(x - U * 0.26, y - U * 0.12); c.lineTo(x + U * 0.26, y - U * 0.12); c.lineTo(x + U * 0.12, y + L); c.lineTo(x - U * 0.12, y + L); c.closePath(); c.fill();
    });
    piece(c, air ? "tk_fly" : A.st === "open" && A.t < RULE.open * 0.6 ? "tk_shut" : "tk_open", q.x, q.y - up + (air ? Math.sin(V.t * 22) * U * 0.012 : 0), V.K);
  }
  function robot(c, V) {
    var b = A.bot, q = V.at(b.gx, b.gy), mv = b.path && b.path.length, w = b.way || "se", ne = w === "ne" || w === "nw", y = q.y - (4 + 3 * Math.sin(V.t * (mv ? 13 : 5))) * V.K * 1.4;
    oval(c, q.x, q.y, 36 * V.K, 17 * V.K, "rgba(20,12,30,.28)"); oval(c, q.x, q.y - 3 * V.K, 22 * V.K, 9 * V.K, "rgba(140,240,255,.45)");
    piece(c, "bot" + b.load + "_" + (ne ? "ne" : "se"), q.x, y, V.K, w === "sw" || w === "nw");
  }
  // 앞뒤 차례에 끼울 것들: [{ gx, gy, d, f }]
  function layers(c, V) {
    var L = []; if (!A) return L; var p = pose();
    if (p.h <= 0.6) L.push({ gx: p.gx, gy: A.dk.gy, d: p.gx + A.dk.gy + 0.4, f: function () { truck(c, V); } });
    if (A.bot) L.push({ gx: A.bot.gx, gy: A.bot.gy, d: A.bot.gx + A.bot.gy + (Math.abs(A.bot.gx - A.dk.gx) < 2.4 && A.bot.gy > A.dk.gy ? 2.5 : 0.61), f: function () { robot(c, V); } });
    if (A.box > 0 && A.boxAt) L.push({ gx: A.boxAt.gx, gy: A.boxAt.gy, d: A.boxAt.gx + A.boxAt.gy + 0.55, f: function () { var q = V.at(A.boxAt.gx, A.boxAt.gy); oval(c, q.x, q.y, 50 * V.K, 25 * V.K, "rgba(20,12,30,.28)"); piece(c, "box" + A.box, q.x, q.y, V.K); } });
    return L;
  }
  function air(c, V) { if (A && pose().h > 0.6) truck(c, V); }      // 높이 떠 있을 때는 건물보다 앞에
  // 맨 위: 창고로 들어가는 재료와 창고 표시(누르면 창고 창)
  function over(c, V, H, low) {
    var at = AT[H.n], g = H.W(at.tag[0], at.tag[1]), q = V.at(g.gx, g.gy), R = Math.max(15, Math.min(24, 52 * V.K)), x = q.x, y = q.y - at.tag[2] * 86.6 * V.K; tag.x = x; tag.y = y; tag.r = R; tag.on = true;
    c.save(); c.beginPath(); c.moveTo(x - 7, y + R - 4); c.lineTo(x, y + R + 8); c.lineTo(x + 7, y + R - 4); c.closePath(); c.fillStyle = "#fff8ea"; c.strokeStyle = "#5b3620"; c.lineWidth = 2.5; c.stroke(); c.fill();
    c.beginPath(); c.arc(x, y, R, 0, 7); c.fill(); c.stroke();
    var ship = S().ship; if (ship && (!A || A.st === "in")) { var r = 1 - left() / (RULE.wait + RULE.fly); c.lineWidth = 4; c.strokeStyle = "#e4cfa9"; c.beginPath(); c.arc(x, y, R - 3.5, 0, 7); c.stroke(); c.strokeStyle = "#45a69c"; c.lineCap = "round"; c.beginPath(); c.arc(x, y, R - 3.5, -Math.PI / 2, -Math.PI / 2 + 6.283 * Math.max(0.04, r)); c.stroke(); }
    glyph(c, ship ? "truck" : "box", x, y, R * 1.12);
    if (low && !ship) { oval(c, x + R * 0.78, y - R * 0.72, R * 0.46, R * 0.46, "#d9583f"); c.strokeStyle = "#fff"; c.lineWidth = 2; c.stroke(); c.font = GB.font(Math.max(13, R * 0.72)); c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#fff"; c.fillText("!", x + R * 0.78, y - R * 0.70); }
    c.restore();
    if (A && A.pops && A.boxAt) {
      var o = V.at(A.boxAt.gx, A.boxAt.gy), sz = Math.max(24, 62 * V.K);
      A.pops.forEach(function (p) { if (!p.on || p.t > 1) return; var k = p.t, e = 1 - Math.pow(1 - k, 2), px = o.x + (x - o.x) * e, py = o.y - 50 * V.K + (y - o.y + 50 * V.K) * e - Math.sin(k * Math.PI) * 60 * V.K; c.save(); c.globalAlpha = k > 0.85 ? (1 - k) / 0.15 : 1; pic(c, p.id, px, py, sz); c.font = GB.font(Math.max(14, 30 * V.K)); c.textAlign = "left"; c.textBaseline = "middle"; c.lineWidth = 4; c.strokeStyle = "#33254a"; c.lineJoin = "round"; c.strokeText("+" + p.n, px + sz * 0.42, py); c.fillStyle = "#fff"; c.fillText("+" + p.n, px + sz * 0.42, py); c.restore(); });
    }
  }
  var tag = { on: false };
  function glyph(c, k, x, y, s) {      // 창고 표시 안의 작은 그림: 상자 / 트럭
    var m = GB.cargoArt[k === "box" ? "box1" : "tk_shut"]; if (!ready()) return; var z = s * (k === "box" ? 1.12 : 1.5) / Math.max(m[2], m[3]); c.imageSmoothingQuality = "high"; c.drawImage(im, m[0], m[1], m[2], m[3], x - m[2] * z / 2, y - m[3] * z / 2, m[2] * z, m[3] * z);
  }
  // 재고 목록에 쓰는 재료 그림: 조리대와 심야 바에서 쓰는 3D 그림을 그대로 (없는 것은 시장의 그림)
  var PIC = { ing_star_bean: "ing_star_bean", ing_star_rice: "cook/ck_rice_small", ing_meat: "cook/ck_whole_meat", ing_oil: "spr/pan_oil", ing_ice_crystal: "cook/ck_ice_cubes", ing_nebula_honey: "night/b_honey", ing_crystal_fruit: "cook/ck_whole_fruit", ing_float_egg: "cook/ck_egg", ing_tube_milk: "night/b_milk", ing_pipe_moss: "cook/ck_whole_moss", ing_spore_mushroom: "cook/ck_bit_mushroom_raw",
    ing_rust_snail: "cook/ck_snail_shell_clean", ing_pipe_rat_meat: "cook/ck_whole_rat", ing_gravel_potato: "cook/ck_whole_potato", ing_mineral_salt: "cook/ck_salt_crust", ing_lava_pepper: "cook/ck_whole_pepper", ing_meteor_crab: "cook/ck_crab_raw", ing_king_crab: "cook/ck_king_leg_raw" }, pics = {};
  function shot(id, fn) { var p = PIC[id], q = pics[id]; if (!p) return null; if (!q) { q = pics[id] = { el: new Image(), on: [] }; q.el.onload = function () { q.ok = true; q.on.forEach(function (f) { f(); }); q.on = []; }; q.el.src = GB.config.assetDir + p + ".webp?v=1"; } if (!q.ok && fn) q.on.push(fn); return q; }
  function pic(c, id, x, y, s) { var q = shot(id); if (!q || !q.ok) { GB.bart.ing(c, id, x, y, s); return; } var w = q.el.width, h = q.el.height, z = s / Math.max(w, h); c.imageSmoothingQuality = "high"; c.drawImage(q.el, x - w * z / 2, y - h * z / 2, w * z, h * z); }
  function picEl(id) { var cv = GB.ui.el("canvas", { width: 112, height: 112, class: "pan-pic" }), go = function () { var c = cv.getContext("2d"); c.clearRect(0, 0, 112, 112); pic(c, id, 56, 56, 106); }; shot(id, go); go(); return cv; }
  function hit(x, y) { return tag.on && Math.hypot(x - tag.x, y - tag.y) < tag.r + 9; }
  function icon(k, w, h) { var cv = GB.ui.el("canvas", { width: 96, height: 80, class: "cargo-ic" }), go = function () { if (!ready()) { setTimeout(go, 200); return; } glyph(cv.getContext("2d"), k, 48, 40, k === "box" ? 74 : 62); }; go(); return cv; }

  return { RULE: RULE, goods: goods, price: price, coming: coming, busy: busy, canOrder: canOrder, closed: closed, order: order, flush: flush, withComing: withComing, left: left, say: say, tick: tick, dodge: dodge, ready: ready, layers: layers, air: air, over: over, hit: hit, icon: icon, picEl: picEl,
    _st: function () { return A; }, _tag: function () { return tag; } };
})();
