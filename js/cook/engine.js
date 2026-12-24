/* 조리 동작의 뼈대 — 물건 끌기, 팬 잡기, 접시에 긁어 담기, 서빙. 동작(js/cook/steps.js)은 여기 얹혀요
   X = { b 조리대 상태, items 끌 수 있는 물건, m 지금 동작, t } · 동작 m = { zone, hint(), press(p) 가로채면 true, move(p), up(p), tap(p), update(dt), under(c,t), over(c,t), finish(점수 0~1 또는 null) } */
GB.cookEngine = (function () {
  var K = GB.cookKit, B = GB.cookBench, A = GB.cookArt, clamp = K.clamp, lerp = K.lerp, hyp = K.hyp, rnd = K.rnd, ease = K.ease, sfx = function (n, v) { GB.sfx.play(n, v); };
  function make(b, lv) { return { b: b, items: [], held: null, pos: null, canPan: false, m: null, t: 0, fire: 0, over: false, hideV: false, lv: lv || { burner: 2, oven: 1, cold: 1 }, smoke: [] }; }
  function item(X, o) { o.hx = o.x; o.hy = o.y; o.lift = 0; o.r = o.r || 80; o.pop = 0; X.items.push(o); return o; }
  function drop(X, o) { X.items = X.items.filter(function (q) { return q !== o; }); if (X.held === o) X.held = null; }
  function start(X, step) { X.items = []; X.held = null; X.canPan = false; X.over = false; X.pos = X.pos ? { x: -1, y: -1, dead: true } : null; X.fire = X.fire || 0; if (X.b.vessel) X.b.vessel.held = false; X.m = GB.cookSteps.make(step, X); return X.m; }
  function onPan(v, p) { var k = v.kind === "pan" || v.kind === "basket"; return hyp(p.x - v.x, p.y - v.y) < 270 || k && hyp(p.x - v.x - Math.cos(B.HA) * 330, p.y - v.y - Math.sin(B.HA) * 330) < 130; }
  function ptr(X, ty, x, y) {
    var m = X.m, p, v = X.b.vessel; if (!m || m.done && ty === "down") return;
    if (ty === "down") {
      p = K.toWorld(x, y); X.pos = { x: x, y: y, x0: x, y0: y, t: X.t }; if (m.press && m.press(p) === true) { X.pos.own = true; return; }
      var best = null, bd = 1e9; X.items.forEach(function (o) { if (o.fix) return; var d = o.box ? Math.max(Math.abs(p.x - o.x) - o.box[0], Math.abs(p.y - o.y) - o.box[1], 0) : hyp(p.x - o.x, p.y - o.y) - o.r; if (o.box) d += 12; if (d < K.near(o.pad || 55) && d < bd) { bd = d; best = o; } });
      if (best) { X.held = best; best.gx = best.x - p.x; best.gy = best.y - p.y; best.at = null; sfx("tap"); K.buzz(8); return; }
      if (v && X.canPan && onPan(v, p)) { v.held = true; v.gx = v.x - p.x; v.gy = v.y - p.y; v.tx = v.x; v.ty = v.y; K.buzz(8); }
    } else if (ty === "move" && X.pos && !X.pos.dead) { X.pos.x = x; X.pos.y = y; if (m.move) m.move(K.toWorld(x, y)); }
    else if (ty === "up" && X.pos) {
      var q = X.pos, e = q.dead ? null : K.toWorld(q.x, q.y); X.pos = null; var hd = X.held; if (hd && hd.onTap && e && hyp(q.x - q.x0, q.y - q.y0) < 14 && X.t - q.t < 0.35) { X.held = null; hd.onTap(hd); if (v) v.held = false; if (m.up) m.up(e); return; } if (e && hyp(q.x - q.x0, q.y - q.y0) < 14 && X.t - q.t < 0.35 && m.tap) m.tap(e); if (m.up) m.up(e);
      if (X.held) { var o = X.held; X.held = null; if (e) { o.x = e.x + o.gx; o.y = e.y + o.gy; } if (!(e && o.to && o.to(o))) sfx("whiff", 0.4); }      // 휙 던지듯 놓아도 손가락 자리에 놓여요
      if (v) v.held = false;
    }
  }
  function tick(X, dt) {
    var b = X.b, m = X.m, v = b.vessel, p = X.pos && !X.pos.dead && K.toWorld(X.pos.x, X.pos.y); X.t += dt; m.t += dt;
    var z = m.zone, wantP = m.plate != null ? m.plate : z === "plate" || b.plate.got.length || b.plate.objs.length || b.plate.soup > 0 ? 1 : 0, wantB = m.board != null ? m.board : z === "board" ? 1 : 0;
    b.pk = lerp(b.pk, wantP ? 1 : 0, ease(0.003, dt)); b.bk = lerp(b.bk, wantB ? 1 : 0, ease(0.004, dt)); b.plate.sv = lerp(b.plate.sv == null ? b.plate.side : b.plate.sv, b.plate.side, ease(0.004, dt));
    X.items.forEach(function (o) { o.pop = Math.min(1, o.pop + dt * 5); var h = X.held === o; if (h && p) { o.x = lerp(o.x, p.x + o.gx, ease(1e-14, dt)); o.y = lerp(o.y, p.y + o.gy, ease(1e-14, dt)); if (o.over) o.over(o); } else { o.x = lerp(o.x, o.hx, ease(0.002, dt)); o.y = lerp(o.y, o.hy, ease(0.002, dt)); } o.lift = lerp(o.lift, h ? 1 : 0, ease(0.0005, dt)); });
    if (v) { if (v.held && p) { v.tx = clamp(p.x + v.gx, 200, K.W - 200); v.ty = clamp(p.y + v.gy, 220, 880); } B.tick(v, dt, !m.keep); var hot = m.hot && v.on ? 1 : 0; X.fire = lerp(X.fire, m.hot || b.bg && b.bg.st === "steam" ? 1 : 0, ease(0.05, dt)); v.heat = lerp(v.heat, hot, ease(0.1, dt)); if (!m.pouring) { v.tilt = lerp(v.tilt, 0, ease(0.004, dt)); v.lift = lerp(v.lift, m.liftV ? 1 : v.on ? 0 : 1, ease(0.001, dt)); } } else X.fire = lerp(X.fire, 0, ease(0.05, dt));
    b.plate.got.forEach(function (q) { if (q.h > 0) q.h = Math.max(0, q.h - dt * 5); }); if (b.plate.mv) { var e = Math.min(b.plate.mv, dt * 2.5); b.plate.mv -= e; b.plate.got.forEach(function (q) { q.px += (q.mx || 0) * e; q.py += (q.my || 0) * e; }); } X.smoke.forEach(function (q) { q.t -= dt * 0.9; }); X.smoke = X.smoke.filter(function (q) { return q.t > 0; });
    if (m.update && !m.done) m.update(dt, p); if (m.done && m.after) m.after(dt);
  }
  // 접시 위에서 문지른 만큼 떨어져요. 큰 덩이는 정해 둔 자리에 가지런히
  function spots(n, k) { return n === 1 ? [[0, 0]] : n === 2 ? [[-82, 6], [82, -6]] : n === 3 ? [[-86, -44], [86, -44], [0, 88]] : [[-80, -70], [80, -70], [-80, 74], [80, 74], [0, 0]]; }
  function pour(X, dt, o) {
    o = o || {}; var b = X.b, v = b.vessel, D = B.plateAt(b), m = X.m, lx = v.x + 212, ly = v.y, R = K.D.r, ov = v.held && hyp(lx - D.x, ly - D.y) < R * 1.35 || v.held && hyp(v.x - D.x, v.y - D.y) < R * 0.9; m.pouring = true; v.tilt = lerp(v.tilt, ov ? 1 : 0, ease(0.004, dt)); v.lift = lerp(v.lift, m.liftV ? 1 : v.on ? 0 : 1, ease(0.001, dt)); X.over = ov; if (!ov || !v.P.length) return false;
    v.rub += Math.min(hyp(v.vx, v.vy) * dt, 60); var big = B.BIT[v.P[0].k].big, stepU = o.step || (big ? 95 : 30); if (v.P[0].k === "soup") stepU = 42;
    while (v.rub > stepU && v.P.length) {
      v.rub -= stepU; v.P.sort(function (p, q) { return q.x - p.x; }); var q = v.P.shift(), P = b.plate, a = rnd(0, 6.3), d = rnd(0, 45), tx = lx + Math.cos(a) * d, ty = ly + Math.sin(a) * d, dd = hyp(tx - D.x, ty - D.y), lim = R * (q.k === "noodle" ? 0.4 : 0.72);
      if (q.k === "soup") { P.soup = Math.min(1, P.soup + 1 / (o.n || 16)); if (o.col) P.col = o.col; } else if (big && q.k !== "noodle") { var sp = spots(o.n || 1)[P.got.length % 5] || [0, 0]; tx = D.x + sp[0]; ty = D.y + sp[1]; q.a = rnd(-0.15, 0.15); land(); }
      else if (dd > R * 1.32 && q.k !== "noodle") { X.fall = (X.fall || 0) + 1; b.drops.push({ k: q.k, c: q.c, a: q.a, x: tx, y: ty }); } else { if (dd > lim * 0.8) { var ll = lim * rnd(0.2, 0.95), aa = Math.atan2(ty - D.y, tx - D.x) + rnd(-0.8, 0.8); tx = D.x + Math.cos(aa) * ll; ty = D.y + Math.sin(aa) * ll; } land(); }
      if (big || (P.got.length + v.P.length) % 4 === 0) { sfx(v.kind === "pot" ? "pour" : v.kind === "basket" ? "basket" : "scrape"); K.buzz(5); }
    }
    function land() { q.px = tx - D.x; q.py = ty - D.y; q.h = 1; q.sx = v.x + q.x - D.x; q.sy = v.y + q.y - D.y; b.plate.got.push(q); }
    if (o.broth) { b.plate.col = o.broth; b.plate.soup = clamp(1 - v.P.length / (o.n || 1), 0.04, 1); }
    if (!v.P.length) { gather(b.plate); sfx("plate"); K.hit(0.35, 0.04); K.word(o.word || "소복!", D.x, D.y - R * 0.5, "#ffd95a", 0.9); K.ring(D.x, D.y, R); X.over = false; v.held = false; X.canPan = false; return true; }
    return false;
  }
  // 한쪽에 몰려 담겨도 접시 가운데로 스르륵 모여요
  function gather(P) { var n = P.got.length, x = 0, y = 0; if (!n || B.BIT[P.got[0].k].big && P.got[0].k !== "noodle") return; P.got.forEach(function (q) { x += q.px / n; y += q.py / n; }); var wide = B.BIT[P.got[0].k].r >= 30 && P.got[0].k !== "noodle" && P.got[0].k !== "fry"; P.got.forEach(function (q, i) { var a = i * 2.4 + 0.6, d = Math.sqrt((i + 0.4) / n) * 118; q.mx = wide ? Math.cos(a) * d - q.px : -x * 0.85; q.my = wide ? Math.sin(a) * d - q.py : -y * 0.85; }); P.mv = 1; }
  function smoke(X, x, y, bad) { X.smoke.push({ x: x, y: y, t: 1, d: bad }); }
  return { make: make, item: item, drop: drop, start: start, ptr: ptr, tick: tick, pour: pour, spots: spots, smoke: smoke };
})();
