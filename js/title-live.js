/* 시작 화면 뒤에서 저절로 영업하는 가게 (js/scenes/title.js 가 불러요)
   - 저녁 영업 화면(js/scenes/shop.js)을 구경용으로 하나 더 만들어 그대로 돌려요. 그래서 가게·사람·반응이 바뀌면 여기도 같이 바뀌어요
   - 진짜 저장은 안 건드려요: 저장을 베낀 가짜 상태(st)를 GB.state.borrow 로 그 순간만 빌려 쓰고, 그동안은 저장·소리·알림을 막아 둬요
   - 저장이 있으면 그 사람의 가게와 직원, 없으면 언젠가 갖게 될 큰 가게. 밤 9시~새벽 5시에 열면 심야 등불을 켜요(두 번째 가게부터)
   - 첫 그림(scr_title)이 먼저 뜨고, 가게 그림은 그다음에 받아서 다 오면 스르륵 바뀌어요. 못 받거나 오류가 나면 첫 그림 그대로예요
   - 1초에 30번만 그려요 (영업 화면의 절반) */
GB.live = (function () {
  var FPS = 30, WARM = 60, FADE = 0.9;      // WARM: 처음부터 북적이게 미리 돌려 두는 게임 초
  // at: 가게 안 어느 칸을 가운데 둘까, cells: 장부 왼쪽 너비에 바닥 칸이 몇 개 들어오나 (작을수록 크게 보여요)
  var LOOK = { 1: { at: [3.6, 3.6], cells: 7.4 }, 2: { at: [4.6, 4.2], cells: 8.2 }, 3: { at: [5.6, 4.6], cells: 8.8 } };
  var sc = null, st = null, rt = null, on = false, bad = false, warm = 0, acc = 0, age = 0, wait = 0, next = 0, shown = 0, dirt = {}, box = { w: 1, h: 1, x: 0 };

  function hush(o, k, list) { if (o && o[k]) { list.push([o, k, o[k]]); o[k] = function () {}; } }
  function inside(fn) {
    var was = []; hush(GB.ui, "toast", was); hush(GB.sfx, "play", was); hush(GB.layout, "refreshHud", was);
    try { return GB.state.borrow(st, fn); } finally { was.forEach(function (q) { q[0][q[1]] = q[2]; }); }
  }
  function safe(fn) { try { return inside(fn); } catch (e) { console.warn("시작 화면 가게:", e); bad = true; on = false; return null; } }

  // 저장을 베껴서 손님 맞을 준비가 다 된 가게로. 재료는 넉넉하고 아무도 안 지쳐 있어요
  function makeState() {
    var base = GB.state.fresh(), has = GB.state.hasSave(), s = has ? Object.assign(base, JSON.parse(JSON.stringify(GB.state.get()))) : base;
    s.today = GB.state.fresh().today; s.exp = null; s.failed = false; s.rest = {}; s.cond = {}; s.prices = {}; s.priceBook = {}; s.starStock = {}; s.movedDay = 0;
    return { s: s, has: has };
  }
  function fill() {
    var s = GB.state.get(), D = GB.data; s.stock = {};
    if (!s._all) GB.state.menu().forEach(function (m) { Object.keys(D.DISH[m.dish].need).forEach(function (id) { s.stock[id] = 99; }); }); else Object.keys(D.ING).forEach(function (id) { s.stock[id] = 99; });
  }
  function prepare(has) {
    var s = GB.state.get(), D = GB.data, h = new Date().getHours(), late;
    if (!has) { s.day = 20; s.shopStage = 3; s.cold = 1; s.burners = 4; s.oven = 2; s.fancySign = true; s._all = true; ["nari", "rock", "ciel"].forEach(function (k) { GB.crew.hire(k); }); }
    if (!GB.state.hiredList().some(function (k) { return s.staff[k].role === "화구"; })) s.ownerRole = "화구";      // 불 앞에 아무도 없으면 지점장이
    D.DISHES.forEach(function (d) { s.mastery[d.id] = 9; });                 // 맡겨도 ★2 이상
    late = s.shopStage > 1 && (h >= 21 || h < 5); if (late) s.today.late = { on: true, crew: GB.state.hiredList() };
    // 저장에 있던 재료로 열린 요리는 그대로 두고, 그 요리들의 재료만 채워요
    fill(); if (!s.sign || !D.DISH[s.sign]) s.sign = "dish_float_friedrice";
    rt = sc.show.begin(late);
  }

  // ── 손님 보내기: 자리가 6~7할쯤 차 있게, 거리에는 늘 몇 사람이 지나가게
  function eats(race) { return GB.state.menu().some(function (m) { return GB.data.DISH[m.dish].taste[race] >= 1; }); }
  function visitor(any) {      // 같은 얼굴이 한 화면에 겹치지 않게, 지금 없는 사람부터
    var C = GB.data.RACES, R = Object.keys(C).filter(function (r) { return any || eats(r); }), x = Math.random(), r = x < 0.44 ? "terran" : x < 0.74 ? "krag" : "lumina", n = {}, best = null;
    rt.guests.concat(rt.walkers).forEach(function (g) { n[g.who || g.id] = (n[g.who || g.id] || 0) + 1; });
    if (R.indexOf(r) < 0) r = R[0] || "terran"; C[r].cus.forEach(function (w) { var v = (n[w] || 0) * 2 + Math.random(); if (!best || v < best.v) best = { v: v, w: w }; });
    if (best.v >= 2) R.forEach(function (q) { C[q].cus.forEach(function (w) { var v = (n[w] || 0) * 2 + Math.random(); if (v < best.v) { best = { v: v, w: w }; r = q; } }); });
    return { race: r, who: best.w };
  }
  function step(dt) {
    var s = GB.state.get(), room = sc.show.seats(), inn = Object.keys(rt.dirtySeats).length + rt.guests.filter(function (g) { return !g.seatFree; }).length + rt.walkers.filter(function (w) { return w.state === "toDoor"; }).length;
    next -= dt;
    if (next <= 0) {
      next = 1.1 + Math.random() * 1.9;
      if (inn < Math.round(room * 0.75) && Math.random() < 0.8) sc.show.spawn(true, false, visitor());
      else if (rt.walkers.length < 5) sc.show.spawn(false, true, visitor(true));
    }
    rt.t = 60; rt.combo = 0; if (s.today.reviews.length > 40) s.today.reviews.length = 0; if (Math.random() < 0.01) fill();
    rt.workers.forEach(function (w) { w.burn = null; });                      // 태우거나 연기 나는 일 없이
    rt.guests.forEach(function (g) { g.patience = g.patienceMax; if (g.state === "eating" && !g.long) { g.long = true; g.timer += 26 + Math.random() * 22; if (Math.random() < 0.45) g.yum = { k: null }; } if (g.yum && GB.yum.sour(g)) g.yum = { k: null }; });
    rt.tickets.forEach(function (t) { t.old = (t.old || 0) + dt; if (t.st === "queue" && t.old > 14) { t.st = "ready"; t.stars = 2 + (t.id % 2); t.readyBy = null; } });      // 기다리는 사람보다 먹는 사람이 많게: 밀린 주문은 금방 나온 셈 쳐요
    Object.keys(rt.dirtySeats).forEach(function (i) { var k = dirt[i] = (dirt[i] || 0) + dt; if (k > 9 && rt.dirtySeats[i] === true) delete rt.dirtySeats[i]; }); Object.keys(dirt).forEach(function (i) { if (!rt.dirtySeats[i]) delete dirt[i]; });      // 나르느라 바빠서 못 치운 그릇은 조금 있다 치워진 걸로
    sc.show.step(dt); rt.floats = [];
  }

  function start() {
    stop(); if (bad || !GB.makeShop || !GB.room.on()) return;
    try { var m = makeState(); st = m.s; sc = GB.makeShop({ frame: frame, order: function (g) { return g.ticket.old < 4.5; } }); } catch (e) { bad = true; return; }
    on = true; warm = WARM; acc = age = wait = next = shown = 0; dirt = {}; safe(function () { prepare(m.has); });
  }
  function stop() { on = false; sc = st = rt = null; shown = 0; }

  // 그림이 다 왔나. 방과 가구, 지금 화면에 있는 사람들
  function ready() {
    if (!GB.room.ready()) return false;
    var all = rt.workers.concat(rt.guests, rt.walkers), left = all.filter(function (e) { return GB.spr.waiting(e.key || e.who, "s") || e.seat && e.seat.kind === "bar" && GB.spr.waiting(e.who, "k"); }).length;
    return !left || wait > 6 && left < all.length / 2;
  }
  // 그릴 때가 됐으면 true
  function update(dt, go) {      // go: 첫 그림이 떴나. 그전에는 아무것도 안 받아요
    if (!on || !go) return false;
    if (shown <= 0) {
      wait += dt;
      return !!safe(function () {
        var t0 = performance.now(); while (warm > 0 && performance.now() - t0 < 7) { step(0.1); warm -= 0.1; }
        if (!ready() || warm > 0) return false; shown = 0.001; return true;
      });
    }
    acc += dt; if (acc < 1 / FPS - 0.004) return false;
    var d = acc; acc = 0; age += d; shown = Math.min(1, shown + d / FADE); safe(function () { step(d); }); return true;
  }
  // order: 주문한 요리 동그라미는 시킨 직후에만 잠깐 (가게가 안 가리게)
  // 장부 왼쪽의 빈 자리 가운데 (제목 아래로 조금 내려서)
  function frame(n, w, h) { var L = LOOK[n]; return { tw: Math.max(Math.min(box.w / L.cells, h * 0.136), h * 0.105), at: L.at, x: box.x + box.w / 2, y: h * (box.w / L.cells > h * 0.136 ? 0.6 : 0.56) }; }      // 옆으로 긴 화면에서는 높이에 맞춰서, 제목이 주방을 덜 가리게
  function draw(ctx, w, h, t, left, right) {
    if (!on || shown <= 0) return 0;
    box = { x: left, w: right - left, h: h };
    safe(function () { ctx.save(); var k = Math.min(w, h) * 0.035; sc.show.pan(Math.sin(age * 0.11) * k * 1.5, Math.sin(age * 0.07 + 1) * k, w, h); sc.draw(ctx, w, h, t); ctx.restore(); });
    var e = shown * shown * (3 - 2 * shown); return on ? e : 0;
  }
  return { start: start, stop: stop, update: update, draw: draw, on: function () { return on && shown > 0; }, _step: function (d) { return safe(function () { step(d); }); }, _debug: function () { return { on: on, bad: bad, shown: shown, warm: warm, wait: wait, rt: rt, st: st }; } };
})();
