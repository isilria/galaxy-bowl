/* 저녁 영업 — 단면 가게 + 정거장 거리
   - 건물 안 전체(홀·다찌·2인/4인 테이블·주방·식자재 창고·화장실)가 보이는 단면, 앞벽은 낮은 턱만
   - 바깥 정거장 거리에 지나가는 사람과 이웃 가게 외관. 지나가는 사람 일부가 들어와요(입간판·호객으로 늘림)
   - 가구는 바닥 칸 위 하나하나의 물건. 사람은 가구와 벽을 피해 걷고, 앞뒤로 겹쳐 보여요
   - 손님: 입장 → 자리 → 메뉴 보기(가격 반응) → 주문 → 기다리기(인내심) → 식사 → 계산(팁) → 한 줄 리뷰
   - 주방: 화구·화덕에 선 사람이 주문표를 집어 요리, 서빙이 날라요. 지점장 혼자면 다 해요
   그림은 모두 에셋 주문서 ID 자리 (assets/ 에 같은 이름 파일을 넣으면 바뀜) */
GB.makeShop = function (show) {      // show: 시작 화면 뒤에서 저절로 돌아가는 구경용 가게 (js/title-live.js). 진짜 영업은 맨 아래 GB.scenes.shop 하나
  var D = GB.data;
  // ── 세계 칸 ─────────────────────────────
  // 가게 셋의 크기·가구·자리·벽은 js/shops.js. 이사하면 setup()이 다시 짜요
  var Q = null, WORLD, SX, SY, SHOP, BUILDINGS, FURN, SIGN, SEATS, SPOT, LANES, WALLS, WALL_SEGS, SEATWAY;
  var FH = { furn_oven: 1.0, furn_burner: 0.9, furn_cold: 0.9, furn_prep_table: 0.8, furn_sink: 0.85, furn_dish_rack: 1.1, furn_lantern: 1.2, furn_bar_counter: 0.8, furn_pass_counter: 0.85, furn_bar_stool: 0.45,
    furn_table_round: 0.6, furn_table_long: 0.6, furn_chair: 0.5, furn_menu_board: 1.3, furn_plant: 0.9, furn_shelf: 1.5, furn_fridge: 1.6, furn_crate: 0.6, furn_toilet: 0.7, furn_washbasin: 0.9 };
  function W(x, y) { return { gx: x + SX, gy: y + SY }; }
  function setup() {
    var q = GB.shops.get(), x, y; if (Q === q) return;
    Q = q; WORLD = q.world; SX = q.sx; SY = q.sy; SHOP = { cols: q.cols, rows: q.rows }; BUILDINGS = q.buildings;
    var front = SY + q.rows; LANES = [front + 1, front + 2, front + 3];
    var F = q.furn.concat(q.bar.map(function (b) { return ["furn_bar_stool", b, q.barY]; }), q.chairs.map(function (c) { return ["furn_chair", c[0], c[1]]; }));
    FURN = F.map(function (f) { var c = W(f[1], f[2]); return { id: f[0], gx: c.gx, gy: c.gy, h: FH[f[0]] }; });
    SIGN = { gx: SX + q.sign, gy: front, h: 0.9 };       // 입간판 (거리, 문 오른쪽)
    SEATS = q.bar.map(function (b) { return { c: W(b, q.barY), kind: "bar", hall: W(b, q.barY + 1), kitchen: W(b, 1), way: "ne" }; })
      .concat(q.chairs.map(function (c) { return { c: W(c[0], c[1]), kind: "table", hall: W(c[2], c[3]), way: c[4] }; }));
    SEATWAY = {}; SEATS.forEach(function (k, i) { k.i = i; SEATWAY[i] = k.way; });      // 자리에서 보는 쪽: 다찌는 주방 쪽, 탁자 자리는 탁자 쪽
    SPOT = { doorOut: { gx: SX + q.door, gy: front }, caller: { gx: SX + q.door - 1, gy: front } };
    Object.keys(q.spot).forEach(function (k) { SPOT[k] = q.spot[k] ? W(q.spot[k][0], q.spot[k][1]) : null; });
    if (!SPOT.cold) SPOT.cold = SPOT.burner;
    SPOT.bar = SPOT.ownerIdle;      // 음료·칵테일은 손질대 앞에서
    // 벽 (칸 사이 경계). 바깥: 왼쪽·뒤는 높은 벽(따로 그림), 오른쪽은 반 높이, 앞은 낮은 턱(문 자리 비움)
    WALLS = {}; WALL_SEGS = [];
    for (y = 0; y < SHOP.rows; y++) { addWall(W(-1, y), W(0, y), 0, "outerL"); addWall(W(q.cols - 1, y), W(q.cols, y), 0.55, "side"); }
    for (x = 0; x < SHOP.cols; x++) { addWall(W(x, -1), W(x, 0), 0, "outerB"); if (x !== q.door) addWall(W(x, q.rows - 1), W(x, q.rows), 0.14, "lip"); }
    q.inner.forEach(function (w) { addWall(W(w[0], w[1]), W(w[2], w[3]), 0.6, w[4]); });
    cam.zoom = 1; cam.panX = cam.panY = 0; if (cam.w) fit(cam.w, cam.h);
  }
  function addWall(a, b, h, kind) {
    WALLS[a.gx + "," + a.gy + "|" + b.gx + "," + b.gy] = 1; WALLS[b.gx + "," + b.gy + "|" + a.gx + "," + a.gy] = 1;
    WALL_SEGS.push({ a: a, b: b, h: h, kind: kind });
  }
  function zoneAt(gx, gy) {
    var x = gx - SX, y = gy - SY;
    if (x < 0 || y < 0 || x >= SHOP.cols || y >= SHOP.rows) return null;
    return { K: "kitchen", S: "storage", W: "toilet", H: "hall" }[Q.zone[y][x]];
  }
  function inBuilding(gx, gy) {
    return BUILDINGS.some(function (b) { return gx >= b.x0 && gx < b.x1 && gy >= b.y0 && gy < b.y1; });
  }

  function furnAt(gx, gy) { for (var i = 0; i < FURN.length; i++) if (FURN[i].gx === gx && FURN[i].gy === gy) return FURN[i]; return null; }
  function walkable(gx, gy) {
    if (gx < 0 || gy < 0 || gx >= WORLD.cols || gy >= WORLD.rows) return false;
    if (gy === 0) return false;
    if (inBuilding(gx, gy)) return false;
    if (furnAt(gx, gy)) return false;
    if (gx === SIGN.gx && gy === SIGN.gy) return false;
    return true;
  }
  // 칸 길찾기 (BFS, 벽·가구 피함). 끝 칸은 가구여도 됨(의자에 앉기)
  function path(from, to) {
    var sx = Math.round(from.gx), sy = Math.round(from.gy);
    var key = function (x, y) { return x + "," + y; };
    var q = [[sx, sy]], prev = {}; prev[key(sx, sy)] = null;
    var found = sx === to.gx && sy === to.gy;
    while (q.length && !found) {
      var c = q.shift();
      var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (var i = 0; i < 4; i++) {
        var nx = c[0] + dirs[i][0], ny = c[1] + dirs[i][1], k = key(nx, ny);
        if (k in prev) continue;
        if (WALLS[c[0] + "," + c[1] + "|" + nx + "," + ny]) continue;
        var isEnd = nx === to.gx && ny === to.gy;
        if (!isEnd && !walkable(nx, ny)) continue;
        if (isEnd && (nx < 0 || ny < 0 || nx >= WORLD.cols || ny >= WORLD.rows)) continue;
        prev[k] = c; q.push([nx, ny]);
        if (isEnd) { found = true; break; }
      }
    }
    if (!found) return [];
    var out = [], cur = [to.gx, to.gy];
    while (cur) { out.unshift({ gx: cur[0], gy: cur[1] }); cur = prev[key(cur[0], cur[1])]; }
    return out.slice(1);
  }

  // ── 화면 (카메라) ─────────────────────────
  var cam = { tw: 40, ox: 0, oy: 0, zoom: 1, fitTw: 40, w: 0, h: 0, panX: 0, panY: 0 };
  function iso(gx, gy) { return { x: cam.ox + (gx - gy) * cam.tw / 2, y: cam.oy + (gx + gy) * cam.tw / 4 }; }
  function cellCenter(gx, gy) { return iso(gx + 0.5, gy + 0.5); }
  function room3() { return GB.room && GB.room.on() && GB.room.shop(Q.n); }      // 이 가게의 3D 방 그림이 있나
  function R3() { return room3() && GB.room.ready(); }
  function plateAt(i) {      // 그 자리 요리와 빈 그릇의 화면 자리. 3D 방에서는 자리 앞 상 위 (닷지는 상 한가운데라야 옆 손님 머리 위로 보여요)
    var seat = SEATS[i], c = cellCenter(seat.c.gx, seat.c.gy); if (!R3()) return { x: c.x, y: c.y - cam.tw * 0.3 };
    var v = { se: [1, 0], nw: [-1, 0], sw: [0, 1], ne: [0, -1] }[SEATWAY[i]], far = seat.kind === "bar" ? 0.95 : /^s/.test(SEATWAY[i]) ? 0.68 : 0.78, p = iso(seat.c.gx + 0.5 + v[0] * far, seat.c.gy + 0.5 + v[1] * far); p.y -= (seat.kind === "bar" ? 1.02 : 0.68) * 86.6 * K3(); return p;
  }
  function K3() { return cam.tw * 0.52 / 100; }
  function at3(x, y, z) { var p = iso(SX + x, SY + y); p.y -= (z || 0) * 86.6 * K3(); return p; }      // 가게 칸 + 높이(단위) → 화면
  function SPANX() { return (SHOP.cols + SHOP.rows) / 2 + 1.2; }      // 가게가 차지하는 너비·높이 (칸 너비 배수)
  function SPANY() { return (SHOP.cols + SHOP.rows) / 4 + 2.55; }
  function fit(w, h, moved) {      // moved: 손으로 밀거나 키운 때. 그때만 화면 끝에 걸린 자리를 새 위치로 기억해요
    cam.w = w; cam.h = h; if (!Q) { setup(); return; }
    // 그림은 화면 끝까지. 가게가 단추·주문표·옆 판에 안 가리는 자리의 가운데로 와요
    if (show && room3()) { fitShow(w, h); return; }
    var f = GB.layout.safe(), p = document.getElementById("panel"), open = !!rt && rt.phase === "open", pw = !open && p && p.childNodes.length ? p.offsetWidth + f.r : 0, rw = w - pw;
    if (room3()) {      // 3D 방: 방과 거리가 화면 끝까지 차고, 가게는 가린 두께(pad)를 뺀 자리 가운데에
      var P = GB.room.pad; P.l = f.l; P.t = f.t + 44 * f.u; P.r = open ? f.r + 58 * f.u : pw; P.b = f.b + (open ? 30 : 0) * f.u;
      var vw = Math.max(80, w - P.l - P.r), vh = Math.max(80, h - P.t - P.b), X3 = GB.room.ext(Q.n), RAIL = open ? f.t + 124 * f.u : 0, HIDE = 1.1, min = Math.max(w / (X3.l + X3.r - 0.2), h / (X3.t + X3.b - 0.1));      // 방 그림이 화면보다 작아지지 않게
      cam.fitTw = Math.max(open ? Math.min(vw / SPANX(), (h - RAIL - P.b) / (SPANY() - HIDE)) : Math.min(vw / SPANX(), vh / SPANY()), min); cam.tw = Math.max(cam.fitTw * cam.zoom, min);
      if (open) { P.t = Math.max(f.t, RAIL - HIDE * cam.fitTw); vh = Math.max(80, h - P.t - P.b); }      // 영업 중: 매달린 주문표가 뒷벽 위쪽만 가리고 주방은 안 가리게 내려요
      var o0 = iso(SX, SY).x - cam.ox, o1 = iso(SX, SY).y - cam.oy, bx = P.l + vw / 2 - ((SHOP.cols - SHOP.rows) / 4 + 0.05) * cam.tw, by = P.t + vh / 2 - ((SHOP.cols + SHOP.rows) / 8 - 0.15) * cam.tw;      // 가게 왼쪽 뒤 모서리의 자리
      var px = Math.max(w - (X3.r - 0.02) * cam.tw, Math.min((X3.l - 0.02) * cam.tw, bx + cam.panX)), py = Math.max(h - (X3.b - 0.02) * cam.tw, Math.min((X3.t - 0.01) * cam.tw, by + cam.panY));
      if (moved) { cam.panX = px - bx; cam.panY = py - by; } cam.ox = px - o0; cam.oy = py - o1; return;
    }
    var z = 7.55 / SPANY();
    cam.fitTw = (open ? Math.min(h * 0.116, w * 0.081) : Math.min(h * 0.108, rw * 0.098)) * z;
    cam.tw = cam.fitTw * cam.zoom;
    var side = Math.max(f.r, 16) + 58 * f.u, x = open ? (Math.min(f.l, 40) + w - side) / 2 + 8 : rw / 2 + 4, y = h * (open ? 0.61 : 0.58);
    var at = [11, 5.3];
    cam.ox = x - (at[0] - at[1]) * cam.tw / 2 + cam.panX;
    cam.oy = y - (at[0] + at[1]) * cam.tw / 4 + cam.panY;
  }

  // 구경용: 장부가 안 가리는 자리 가운데에 가게의 볼거리(show.at)를 크게. panX·panY로 천천히 흘러가요
  function fitShow(w, h) {
    var q = show.frame(Q.n, w, h), X3 = GB.room.ext(Q.n), min = Math.max(w / (X3.l + X3.r - 0.2), h / (X3.t + X3.b - 0.1)); cam.tw = cam.fitTw = Math.max(q.tw, min); cam.ox = cam.oy = 0;
    var a = iso(SX + q.at[0], SY + q.at[1]), o = iso(SX, SY), x = q.x - a.x + o.x + cam.panX, y = q.y - a.y + o.y + cam.panY;      // 가게 왼쪽 뒤 모서리의 자리
    cam.ox = Math.max(w - (X3.r - 0.02) * cam.tw, Math.min((X3.l - 0.02) * cam.tw, x)) - o.x; cam.oy = Math.max(h - (X3.b - 0.02) * cam.tw, Math.min((X3.t - 0.01) * cam.tw, y)) - o.y;
  }

  // ── 영업 상태 ─────────────────────────────
  var EVENING = 180;               // 저녁 영업 길이 (게임 초, 1배속 3분) = 오후 6시~10시
  var rt = null;
  function LEN() { return rt && rt.late ? GB.late.LEN : EVENING; }      // 심야는 밤 10시~새벽 2시

  function stationOf(role) { return { "화구": "burner", "화덕": "oven", "냉각대": "cold" }[role] || null; }

  function makeWorkers() {
    var s = GB.state.get(), list = [];
    var L = GB.late.on() ? s.today.late.crew : null;
    list.push(worker("owner", s.ownerRole || "화구"));
    GB.state.hiredList().forEach(function (k) { if (L && L.indexOf(k) < 0) return; if (s.staff[k].role !== "쉬기" && !GB.crew.off(k)) list.push(worker(k, s.staff[k].role)); });
    return list;
  }
  function worker(key, role) {
    var st = stationOf(role), home = st ? SPOT[st] : role === "서빙" ? (key === "owner" ? SPOT.passHall : SPOT.serverIdle) : role === "호객" ? SPOT.caller : SPOT.ownerIdle;
    return { key: key, info: D.STAFF[key], role: role, station: st, gx: home.gx, gy: home.gy, home: home, path: [], plan: [], carry: null, cooking: null, facing: 1 };
  }

  // 가게 소리. 직접 조리하는 동안에는 멀리서 들리듯 작게, 큰일(big)만. 시작 화면 뒤의 구경용 가게는 조용해요
  function snd(n, g, big) { if (show || !n) return; if (GB.current !== scene) { if (!big) return; g = (g || 1) * 0.4; } GB.sfx.play(n, g); }
  function forecast(plain) {      // plain: 이사한 날 구경 손님과 전단은 빼고
    var s = GB.state.get(), R = GB.state.RULES;
    var avg = GB.ch.races().reduce(function (a, r) { return a + (s.rep[r] || 0) * D.share(r); }, 0);
    var repBonus = Math.round(Math.max(0, Math.min(1, (avg - 50) / 40)) * R.repBonusMax);
    var grow = GB.ch.n() === 2 ? 9 + 0.2 * (GB.ch.d() - 1) : R.guestsPerDay * (s.day - 1);      // 2장은 1장 끝 무렵 손님 수에서 천천히 (우리가 정함)
    var base = R.baseGuests + GB.shops.guests() + grow + repBonus;
    var F = Math.round(base / R.walkInRate);
    var mix = raceMix();
    var rate = 0;
    Object.keys(mix).forEach(function (r) { rate += mix[r] * walkRate(r, false); });
    var flyer = (s.flyerFor === s.day ? R.flyerGuests : 0) + (GB.shops.openDay() ? R.openGuests : 0);      // 전단 + 이사한 날 구경 손님
    return { passers: F, expect: Math.round(F * rate + (plain ? 0 : flyer)), mix: mix, rate: rate, flyer: flyer, repBonus: repBonus };
  }
  function raceMix() {
    var s = GB.state.get(), m = {}, tot = 0;
    GB.ch.races().forEach(function (r) { m[r] = D.share(r) * (0.7 + 0.6 * s.rep[r] / 100) * (GB.ch2 ? GB.ch2.boost(r) : 1) * (!show && GB.evt ? GB.evt.boost(r) : 1); tot += m[r]; });      // 축제·인테리어 (js/chapter/ch2.js)
    Object.keys(m).forEach(function (r) { m[r] /= tot; });
    return m;
  }
  function walkRate(race, isCalling) {
    var s = GB.state.get(), R = GB.state.RULES, r = R.walkInRate;
    if (s.fancySign) r += R.fancySignBonus;
    var sd = s.sign && D.DISH[s.sign];
    if (sd && sd.taste[race] >= 2 && GB.state.unlocked(sd)) r += R.signBonus;
    if (isCalling) r += R.callBonus;
    GB.crew.working().forEach(function (k) { r += D.STAFF[k].lure || 0; });
    return r;
  }
  function calling() {
    if (!rt) return false;
    if (rt.callT > 0) return true;
    return rt.workers.some(function (w) { return w.role === "호객" && Math.abs(w.gx - SPOT.caller.gx) < 0.6 && Math.abs(w.gy - SPOT.caller.gy) < 0.6; });
  }

  function freshRuntime() {
    var s = GB.state.get();
    return { day: s.day, shop: s.shopStage, phase: "prep", t: 0, speed: 1, guests: [], walkers: [], tickets: [], floats: [], nextId: 1,
             workers: makeWorkers(), spawnList: [], callT: 0, callCd: 0, panelT: 0, dirty: true, ambientT: 0,
             dirtySeats: {}, left: {}, stats: null, soldOutSeen: {}, combo: 0 };
  }

  function pickRace(mix) {
    var x = Math.random(), acc = 0, ks = Object.keys(mix);
    for (var i = 0; i < ks.length; i++) { acc += mix[ks[i]]; if (x < acc) return ks[i]; }
    return ks[0];
  }
  function pickPersona(race) {
    var p = D.RACES[race].persona, x = Math.random();
    return x < p.calm ? "calm" : x < p.calm + p.hasty ? "hasty" : "rude";
  }
  function walkerId(race) {
    if (race === "krag") return "walker_miner";
    if (race === "lumina") return D.RACES.lumina.cus[Math.floor(Math.random() * 3)];
    return Math.random() < 0.5 ? "walker_tourist" : "walker_resident";
  }
  function cusId(race) { var a = D.RACES[race].cus; return a[Math.floor(Math.random() * a.length)]; }

  // 고용 전 나리가 원정을 도왔으면 돈 대신 저녁 한 그릇 (나리가 좋아할 만한, 제일 싼 요리)
  function treatNari(s) {
    if (!s.today.nariHelped || s.today.nariFed) return null;
    var d = GB.state.menu().map(function (m) { return D.DISH[m.dish]; }).filter(function (x) { return !x.kit && GB.state.servings(x) > 0; }).sort(function (a, b) { return a.cost - b.cost; })[0];
    s.today.nariFed = true;
    if (!d) return null;
    GB.state.takeFor(d);
    return d.name;
  }
  function start() { if (GB.sg) GB.sg.ask(openShop); else openShop(); }      // 가끔 SG가 찾아와 먼저 물어요 (js/sg.js)
  function openShop() {
    var s = GB.state.get(), f = forecast();
    rt.phase = "open"; rt.t = 0; cam.zoom = 1; cam.panX = cam.panY = 0;      // 준비 때 밀어 둔 자리는 잊고 가운데서 시작
    s.today.worked = GB.crew.working();
    rt.fc = f;
    var treat = treatNari(s);
    rt.hadStock = {};          // 문 열 때 재료가 있던 요리만 '중간에 품절'로 셈
    GB.state.menu().forEach(function (m) { if (GB.state.servings(D.DISH[m.dish]) > 0) rt.hadStock[m.dish] = true; });
    var V = Math.max(25, Math.min(60, Math.round(f.passers / 3.5)));
    rt.k = f.passers / V;
    rt.spawnList = [];
    for (var i = 0; i < V; i++) {
      var u = (i + Math.random()) / V;
      var tt = EVENING * 0.86 * (0.5 - Math.cos(Math.PI * u) / 2 * 0.9 + 0.05 * (u - 0.5));   // 가운데(7~8시)가 조금 붐빔
      rt.spawnList.push({ t: Math.max(1, tt), direct: false });
    }
    for (var j = 0; j < f.flyer; j++) rt.spawnList.push({ t: 10 + Math.random() * EVENING * 0.6, direct: true });
    rt.spawnList.sort(function (a, b) { return a.t - b.t; });
    if (GB.reg) GB.reg.open(rt);      // 오늘 올 단골
    if (!show && GB.evt) GB.evt.open(rt);      // 손님 사건·주말 행사 (js/event/event.js)
    rt.stats = { passers: f.passers, entered: 0 };
    s.today.passers = f.passers;
    s.phase = "저녁 영업";
    GB.layout.refreshHud();
    snd("shop_open", 1, 1); GB.ui.toast(treat ? "나리에게 " + GB.ui.josa(treat, "을/를") + " 대접하고 문을 열었어요!" : "가게 문을 열었어요! 오후 6시", treat ? 2200 : 1400);
    scene.panel();
  }

  // 심야영업: 저녁과 같은 가게에서 손님만 적게. 메뉴는 GB.state.menu()가 심야 것으로 바뀌어요
  function openLate(crew) {
    var s = GB.state.get(), f = forecast(true); s.today.late = { on: true, crew: crew, sales: 0, tips: 0, served: 0 };
    rt = freshRuntime(); rt.late = true; rt.phase = "open"; cam.zoom = 1; cam.panX = cam.panY = 0; rt.fc = f; rt.hadStock = {};
    GB.state.menu().forEach(function (m) { if (GB.state.servings(D.DISH[m.dish]) > 0) rt.hadStock[m.dish] = true; });
    var F = f.passers * GB.late.share(), V = Math.max(12, Math.min(34, Math.round(F / 3.5))), i; rt.k = F / V;
    for (i = 0; i < V; i++) rt.spawnList.push({ t: Math.max(1, GB.late.LEN * 0.84 * (i + Math.random()) / V), direct: false });
    rt.spawnList.sort(function (a, b) { return a.t - b.t; }); rt.stats = { passers: Math.round(F), entered: 0 };
    s.phase = "심야 영업"; GB.state.save(); GB.layout.refreshHud(); snd("lantern", 1, 1); GB.ui.toast("등불을 켰어요! 밤 10시, 이자카야 문을 열어요", 1800); scene.panel();
  }

  function spawnWalker(direct, closedWalker, sp) {      // sp: 정해 둔 손님 (단골 { race, who, reg, pal })
    var race = sp && sp.race || pickRace(raceMix()), who = sp && sp.who || cusId(race);        // 지나가는 사람도 손님 열 명 중 하나. 들어와도 같은 사람이에요
    var lane = LANES[Math.floor(Math.random() * LANES.length)];
    var fromLeft = Math.random() < 0.5;
    var w = { uid: rt.nextId++, race: race, persona: pickPersona(race), id: walkerId(race), who: who, gx: fromLeft ? -1 : WORLD.cols, gy: lane,
              lane: lane, dir: fromLeft ? 1 : -1, state: "pass", path: [], direct: direct, checked: !!closedWalker,
              speed: 1.2 + Math.random() * 0.5, phase: Math.random() * 6, facing: fromLeft ? 1 : -1 };
    if (sp && sp.race) { w.reg = sp.reg; w.pal = sp.pal; w.persona = "calm"; }
    if (!show && GB.evt) GB.evt.walker(w, sp);      // 방송인·점검원·단체 손님·길 잃은 아이
    if (direct) { w.state = "toDoor"; w.id = who; w.path = [{ gx: SPOT.doorOut.gx, gy: lane }].concat(path({ gx: SPOT.doorOut.gx, gy: lane }, SPOT.doorOut)); rt.stats.entered++; }
    else w.path = [{ gx: fromLeft ? WORLD.cols + 1 : -2, gy: lane }];
    rt.walkers.push(w);
    return w;
  }

  function freeSeat() {
    var taken = {};
    rt.guests.forEach(function (x) { if (x.seat && !x.seatFree) taken[x.seat.i] = true; });
    var free = SEATS.filter(function (s) { return !taken[s.i] && !rt.dirtySeats[s.i]; });
    if (!free.length) return null;
    var bar = free.filter(function (s) { return s.kind === "bar"; });
    var pool = bar.length && Math.random() < 0.7 ? bar : free;     // 혼자 온 손님은 다찌를 조금 더 좋아함
    return pool[Math.floor(Math.random() * pool.length)];
  }

  // 지나가는 사람이 문 앞을 지날 때 들어올지 정함
  function considerEnter(w) {
    w.checked = true;
    if (rt.phase !== "open" || rt.t > LEN()) return;
    var p = Math.min(0.95, walkRate(w.race, calling()) * rt.k);
    if (Math.random() >= p) return;
    rt.stats.entered++;
    w.id = w.who;                          // 들어오는 사람은 손님 그림으로 바뀜
    w.state = "toDoor";
    w.path = path({ gx: Math.round(w.gx), gy: w.lane }, SPOT.doorOut);
  }
  function arriveDoor(w) {
    var seat = freeSeat();
    var s = GB.state.get();
    if (!show && GB.evt && GB.evt.door(w, rt, seat)) return;      // 사건 손님은 문 앞에서 따로
    if (!seat && w.reg) { if (!w.bubble) w.bubble = { text: "자리 나면 앉을게요", t: 2.5 }; return; }      // 단골은 문 앞에서 기다려요
    if (!seat && GB.eve && GB.eve.hold(w, rt)) return;      // 치울 자리가 있으면 잠깐 기다려요
    if (!seat) {
      s.today.missed++;
      w.state = "pass"; w.checked = true; w.bubble = { text: "💦 자리가 없네", t: 2.2 };
      w.path = [{ gx: SPOT.doorOut.gx, gy: w.lane }, { gx: w.dir > 0 ? WORLD.cols + 1 : -2, gy: w.lane }];
      snd("sigh", 0.8); GB.ui.toast(D.RACES[w.race].name + " 손님이 자리가 없어서 돌아갔어요", 1300);
      return;
    }
    rt.walkers = rt.walkers.filter(function (x) { return x !== w; });
    var R = D.RACES[w.race], P = D.PERSONA[w.persona];
    var pat = R.patience * P.patience * (0.9 + Math.random() * 0.2);
    if (GB.crew.working().some(function (k) { return D.STAFF[k].calm === w.race; })) pat *= 1.15;       // 같은 종족 직원이 있으면 더 기다려 줘요
    var g = { uid: w.uid, race: w.race, persona: w.persona, id: w.id, gx: w.gx, gy: w.gy, seat: seat, state: "toSeat",
              path: [SPOT.doorIn].concat(path(SPOT.doorIn, seat.c)), patience: pat, patienceMax: pat, timer: 0, bubble: null, phase: w.phase, facing: 1 };
    if (GB.eve) GB.eve.sit(g, rt);      // 반짝이는 자리면 더 빨리 앉아요
    if (!show && GB.evt) GB.evt.seated(g, w);
    if (w.reg) { g.reg = w.reg; GB.reg.arrive(g); } else if (w.pal) g.bubble = { text: GB.reg.X[w.pal].pal, t: 4 };
    rt.guests.push(g); snd("door_in", 1, 1);
    rt.dirty = true;
  }

  // 메뉴 보고 고르기 (가격 반응: 싸다 / 적당하다 / 비싸지만 산다 / 안 산다)
  function faceFor(rate, taste, persona) {
    var tol = 1.05 + 0.08 * taste + (persona === "calm" ? 0.04 : persona === "hasty" ? -0.03 : 0);
    if (rate <= 0.9) return { k: "cheap", icon: "😋", text: "싸다!" };
    if (rate <= tol - 0.08) return { k: "fair", icon: "🙂", text: "적당해" };
    if (rate <= tol + 0.1) return { k: "pricey", icon: "😅", text: "비싸지만 먹자" };
    return { k: "no", icon: "😤", text: "너무 비싸" };
  }
  // want: 고를 수 있는 것만 거르는 함수. 저녁 첫 주문은 요리만 (음료는 먹고 나서 한 잔 더)
  // 0.8.49부터: 제일 높은 점수 하나만 고르지 않고, 입맛에 맞을수록 자주 뽑히는 제비뽑기예요(기본 요리 여섯은 입맛이 보통이어도 조금 더 자주: BASIC_W). 오늘 많이 나간 요리는 조금씩 덜 뽑혀서 초반 요리도 골고루 나와요
  //  입간판에 적은 메뉴는 고르기 전에 먼저 "저걸로 할까" 하고 보는 손님이 있어요(R.signOrder). 안 맞는 입맛(0)은 다른 먹을 것이 없을 때만
  var TASTE_W = [0.05, 0.16, 1], BASIC_W = 0.5, FACE_W = { cheap: 1.35, fair: 1.1, pricey: 0.7 };
  function chooseDish(g, want) {
    var s = GB.state.get(), R = GB.state.RULES, best = null, sawPrice = false, list = [], sum = 0, sold = rt.sold || {};
    want = want || function (d) { return rt.late ? d.kind !== "drink" || Math.random() < 0.35 : !d.kit; };
    GB.state.menu().forEach(function (m) {
      var d = D.DISH[m.dish];
      if (GB.state.servings(d) <= 0 || !want(d)) return;
      var taste = d.taste[g.race], face = faceFor(m.rate, taste, g.persona);
      s.priceBook[m.dish] = { rate: m.rate, face: face.k, icon: face.icon };
      if (face.k === "no") { sawPrice = true; return; }
      list.push({ m: m, d: d, taste: taste, face: face, w: (taste === 1 && d.tier === 1 ? BASIC_W : TASTE_W[taste]) * FACE_W[face.k] / (1 + 0.25 * (sold[m.dish] || 0)) * (GB.ch2 ? GB.ch2.rivalCut(m.dish) : 1) });      // 황금 포크가 반값에 파는 요리는 덜 시켜요
    });
    if (list.some(function (q) { return q.taste > 0; })) list = list.filter(function (q) { return q.taste > 0; });
    var ad = list.filter(function (q) { return q.d.id === s.sign && q.taste > 0; })[0];
    if (ad && Math.random() < R.signOrder[ad.taste]) best = ad;
    else {
      list.forEach(function (q) { sum += q.w; }); var x = Math.random() * sum;
      for (var i = 0; i < list.length && !best; i++) { x -= list[i].w; if (x < 0 || i === list.length - 1) best = list[i]; }
    }
    if (best && GB.ch2) GB.ch2.order(g, best.d);      // 축제 메뉴·레노 기록
    if (best) best.like = best.taste === 1 && list.some(function (q) { return q.taste > 1; }) ? 2 : best.taste;      // 더 맞는 요리가 있는데도 고른 보통 요리는 오늘 그게 당긴 것이라 좋아해요(만족도와 팁). 골고루 시켜도 벌이가 줄지 않게
    return { best: best, sawPrice: sawPrice };
  }

  function placeOrder(g) {
    var s = GB.state.get(), gift = g.reg && GB.reg.gift(g.reg), pick = gift || chooseDish(g);      // gift: 단골이 부탁한 특별 요리
    if (!pick.best && !pick.sawPrice && waitTruck(g)) return;
    if (!pick.best || (pick.best.taste === 0 && !g.reg && Math.random() < 0.45)) {
      var why = !pick.best && pick.sawPrice ? "😤 너무 비싸" : "😕 먹을 게 없네";
      s.today.noFood++;
      rep(g.race, -1);
      leave(g, why);
      return;
    }
    newTicket(g, pick, gift);
  }
  // 재료가 떨어졌어도 배달이 오는 중이고, 그 재료로 만들 요리가 있으면 메뉴판을 들고 조금 기다려 줘요 (기다린 만큼 인내심은 줄어요)
  function waitTruck(g) {
    if (show || !GB.cargo.busy() || g.patience < g.patienceMax * 0.4 || !GB.cargo.withComing(function () { return chooseDish(g).best; })) return false;
    if (!g.truck) { g.truck = true; g.bubble = { text: "트럭 오면 시킬게요", t: 3 }; } g.timer = 0.5; return true;
  }
  function newTicket(g, pick, gift) {
    var s = GB.state.get(), d = pick.best.d;
    var ingQ = gift ? gift.ingQ : GB.state.takeFor(d);            // 사냥 재료 ★에 따라 값이 0.8~1.3배
    if (Object.keys(d.need).some(function (id) { return D.ING[id].where; })) s.today.huntDishes = (s.today.huntDishes || 0) + 1;
    var t = { id: rt.nextId++, guest: g, dish: d, ingQ: ingQ, price: Math.round(GB.state.price(pick.best.m) * GB.state.RULES.ingPrice[ingQ]), rate: pick.best.m.rate, taste: pick.best.taste, like: pick.best.like == null ? pick.best.taste : pick.best.like,
              st: "queue", by: null, t: 0, stars: 0, claimed: null, amt: null, req: g.reg ? null : GB.cookAmt.request(d.id, g.race, s.day), gift: !!gift };
    rt.tickets.push(t); if (!gift) { rt.sold = rt.sold || {}; rt.sold[d.id] = (rt.sold[d.id] || 0) + 1; }
    g.ticket = t; g.state = "waiting"; g.bubble = d.free ? { text: "알아서 해 주세요!", t: 3 } : t.req ? { text: GB.cookAmt.say(t.req), t: 3 } : { text: pick.best.face.icon, t: 1.4 };
    if (gift) GB.reg.ordered(g);
    snd("order"); markSoldOut();
    rt.dirty = true;
  }
  function markSoldOut() {
    var s = GB.state.get();
    GB.state.menu().forEach(function (m) {
      var d = D.DISH[m.dish];
      if (rt.hadStock && rt.hadStock[m.dish] && GB.state.servings(d) <= 0 && !rt.soldOutSeen[m.dish]) {
        rt.soldOutSeen[m.dish] = true;
        if (s.today.soldOut.indexOf(d.name) < 0) s.today.soldOut.push(d.name);
        var tip = !show && !s.tips.pantry && !GB.cargo.busy(); if (tip) s.tips.pantry = true;      // 처음 한 번은 배달을 알려 줘요
        GB.ui.toast(d.name + " 품절이에요" + (tip ? ". 창고를 누르면 재료를 배달시킬 수 있어요" : ""), tip ? 3200 : 1400);
      }
    });
  }

  // 만족하고 다 먹은 손님이 가끔 하나 더: 저녁에는 음료, 심야에는 술 다음 안주(안주 다음 술)
  function oneMore(g, sat) {
    var mw = !show && GB.evt ? GB.evt.again(g) : null;      // 광부의 날: 크라그 손님은 짠 요리를 한 접시 더
    if (g.reg || g.again || g.dashed || g.state !== "eating" || sat < 0.75 || rt.phase !== "open" || rt.t > LEN() || (!mw && Math.random() >= (rt.late ? GB.late.AGAIN : 0.22))) return false;
    var had = g.ticket.dish.kind, pick = chooseDish(g, mw || function (d) { var an = GB.night.anju || function (k) { return k === "skewer"; }; return rt.late ? an(d.kind) !== an(had) : d.kind === "drink" && d.taste[g.race] > 0; });
    if (!pick.best || pick.best.taste === 0) return false;
    g.again = true; g.warned = false; g.patience = g.patienceMax; newTicket(g, pick, null);
    g.bubble = { text: (GB.night.anju ? GB.night.anju(pick.best.d.kind) : pick.best.d.kind === "skewer") ? "안주도 하나요!" : "한 잔 더요!", t: 2.6 }; return true;
  }
  function rep(race, n) { var s = GB.state.get(); if (n > 0 && GB.ch2) n *= GB.ch2.repMul(race); if (n > 0 && !show && GB.evt) n *= GB.evt.repMul(race); s.today.repDelta[race] = (s.today.repDelta[race] || 0) + n; }      // 축제 날 그 종족 평판은 두 배로 올라요

  function leave(g, bubbleText) {
    if (bubbleText) g.bubble = { text: bubbleText, t: 2.4 };
    if (g.ticket && g.ticket.st !== "served" && g.ticket.st !== "done") g.ticket.cancel = true;
    g.state = "leaving"; g.seatFree = true;
    var lane = LANES[Math.floor(Math.random() * LANES.length)], dir = Math.random() < 0.5 ? -1 : 1;
    g.path = path({ gx: Math.round(g.gx), gy: Math.round(g.gy) }, SPOT.doorIn)
      .concat([SPOT.doorOut, { gx: SPOT.doorOut.gx, gy: lane }, { gx: dir > 0 ? WORLD.cols + 1 : -2, gy: lane }]);
    rt.dirty = true;
  }

  // 만족도. 먹는 동안은 안 바뀌어서, 나온 순간의 값으로 머리 위 반응(yum.js)을 미리 정할 수 있어요
  function satOf(g, t) {
    var tasteF = [0.55, 0.85, 1.1][t.like == null ? t.taste : t.like], qualF = { 1: 0.8, 2: 1.0, 3: 1.3 }[t.stars] || 1;
    var priceF = t.rate <= 0.9 ? 1.08 : t.rate <= 1.05 ? 1.0 : t.rate <= 1.15 ? 0.92 : 0.82;
    var waitF = 1 - 0.35 * (1 - Math.max(0, g.patience) / g.patienceMax);
    var j = GB.cookAmt.judge(t.dish.id, g.race, t.req, t.amt), sat = tasteF * qualF * priceF * waitF * j.f * (GB.sg ? GB.sg.mul() : 1) * (!show && GB.evt ? GB.evt.satMul(g) : 1);      // 넣은 양과 부탁
    return { j: j, sat: sat };
  }
  function finishMeal(g) {
    if (!show && GB.evt && GB.evt.dash(g, g.ticket)) return;      // 먹튀: 문까지 달려가는 동안 톡 누르면 붙잡아요 (js/event/event.js)
    var s = GB.state.get(), R = GB.state.RULES, t = g.ticket, q = satOf(g, t), j = q.j, sat = q.sat;
    var mult = comboMult(t.combo), base = ((t.like == null ? t.taste : t.like) === 2 && sat >= 0.95 ? t.price * R.tipRate : 0) + (j.ok ? t.price * R.reqTip : 0);
    var hand = t.player && t.stars >= 3 ? Math.round(t.price * R.handTip * mult) : 0;      // 직접 ★3으로 만든 요리의 손맛 팁
    var tip = Math.round(base * mult) + hand + (GB.eve ? GB.eve.cleanTip(g, t.price, sat) : 0);      // 닦아 둔 자리면 팁을 조금 더
    if (!show && GB.evt) tip = Math.round(tip * GB.evt.tipMul());      // 정거장 점검의 날: 팁 두 배
    GB.state.addCash(t.price + tip);
    if (t.player) { var H = s.today.hand = s.today.hand || { n: 0, inn: 0, tip: 0 }; H.n++; H.inn += t.price + tip; H.tip += hand; }
    s.today.sales += t.price; s.today.tips += tip; if (!g.again) s.today.served++;
    if (rt.late) { var L = s.today.late; L.sales = (L.sales || 0) + t.price; L.tips = (L.tips || 0) + tip; if (!g.again) L.served = (L.served || 0) + 1; }
    if (g.again) s.today.again = (s.today.again || 0) + 1;
    s.today.byRace[g.race] = (s.today.byRace[g.race] || 0) + 1;
    s.today.dishCount[t.dish.id] = (s.today.dishCount[t.dish.id] || 0) + 1;
    if (t.stars <= 1) s.today.lowStars = (s.today.lowStars || 0) + 1;
    var band = sat >= 1.0 ? "good" : sat >= 0.75 ? "ok" : "bad";
    rep(g.race, band === "good" ? 2 : band === "ok" ? 0.5 : -1.5);
    var eb = !show && GB.evt ? GB.evt.ate(g, t, band) : null;      // 축제 메뉴, 방송인
    var lines = D.REVIEW[g.race][band], rv = j.ok === false || band !== "bad" ? GB.cookAmt.review(g.race, t.req, j) : null; if (t.req) s.today[j.ok ? "reqOk" : "reqNo"] = (s.today[j.ok ? "reqOk" : "reqNo"] || 0) + 1;
    s.today.reviews.push({ race: g.race, band: band, text: g.reg ? GB.reg.review(g.reg, band, t.stars) : GB.eve && t.burnt && band !== "good" && j.ok !== false ? GB.eve.review(g.race) : rv || GB.sg && GB.sg.review(band) || lines[Math.floor(Math.random() * lines.length)], who: g.reg ? GB.reg.X[g.reg].name : undefined, dish: t.dish.name, stars: t.stars, sat: sat, taste: t.taste });
    g.sat = sat; g.ate = true;
    t.st = "done";
    floatText(g, "+" + GB.ui.won(t.price) + (tip ? "  팁 +" + GB.ui.won(tip) + (hand ? " (★손맛 " + GB.ui.won(hand) + ")" : mult > 1 ? " (×" + mult.toFixed(2).replace(/0$/, "") + ")" : "") : ""), tip ? "#ffe08a" : "#c4f5d3", hand ? 2.2 : 1.6);      // 손맛 팁이 있으면 연속 배수 자리에 (배수는 왼쪽 위에 늘 보여요)
    snd("coin", 1, 1); snd(band === "good" ? "happy_" + g.race : band === "bad" ? "sigh" : "", 0.9); if (hand) snd("star3", 0.7);
    if (oneMore(g, sat)) return;
    rt.dirtySeats[g.seat.i] = true; rt.left[g.seat.i] = GB.meal.kind(t.dish.id);      // 남는 그릇: 접시, 대접, 잔
    var bub = j.ok ? "😊 부탁한 대로다!" : j.ok === false ? "😞 " + GB.cookAmt.name(t.req.k) + " 양이…" : band === "good" ? "😊 잘 먹었다" : band === "ok" ? "🙂" : "😞";
    if (g.reg) bub = GB.reg.ate(g, t, band);
    if (eb) bub = eb;
    if (SPOT.toilet && !g.reg && Math.random() < 0.15) {        // 가끔 화장실에 들렀다 가요
      g.state = "toilet"; g.seatFree = true; g.bubble = { text: bub, t: 1.6 };
      g.path = path({ gx: g.seat.c.gx, gy: g.seat.c.gy }, SPOT.toilet); g.timer = 3;
    } else leave(g, bub);
  }

  // 연속 서빙: 요리가 손님에게 나갈 때마다 1씩, 팁 배수 1 + 0.05 × 연속 (10연속에 1.5배)
  function comboMult(n) { return 1 + 0.05 * Math.min(GB.state.RULES.comboMax, n || 0); }
  function addCombo(t, g) {
    var s = GB.state.get();
    rt.combo++; t.combo = rt.combo;
    if (rt.combo > (s.today.bestCombo || 0)) s.today.bestCombo = rt.combo;
    if (rt.combo === 5 || rt.combo === 10) {
      snd(rt.combo === 10 ? "combo10" : "combo5", 1, 1);
      rt.floats.push({ gx: g.gx, gy: g.gy - 0.6, text: "연속 " + rt.combo + "!" + (rt.combo === 10 ? " 팁 1.5배" : ""), color: "#ffd36b", t: 2 });
    }
  }
  function floatText(g, text, color, t) { rt.floats.push({ gx: g.gx, gy: g.gy, text: text, color: color, t: t || 1.6 }); }

  // ── 일꾼(지점장·직원) 할 일 고르기 ─────────
  // 한 사람이 한 번에 만드는 접시 수는 조리도구가 정해요 (shops.js TOOLS). 바위돌은 화덕에 한 접시 더
  function hands(wk, st) { return GB.shops.hands(st) + (st === "oven" && (wk.info.batch || 1) > 1 ? wk.info.batch - 1 : 0) + (wk.info.dual && st !== "oven" && st !== "bar" ? 1 : 0); }      // 윙카는 화구·냉각대에서 한 접시 더
  function room(wk, st) { return hands(wk, st) - rt.tickets.filter(function (t) { return t.st === "cook" && t.dish.st === st; }).length; }      // 그 조리대에 남은 자리
  function canCook(wk, d) { return d.cook === "any" || (wk.info.race === d.cook && wk.info.role === "요리사") || !!(GB.ch2 && GB.ch2.bookOf(d) && (wk.info.role === "요리사" || wk.key === "owner")); }      // 레시피북으로 배운 요리는 누구든
  function stationFree(st, except) { return !rt.workers.some(function (w) { return w !== except && w.station === st; }); }
  function hasServer() { return rt.workers.some(function (w) { return w.role === "서빙" && w.key !== "owner"; }); }

  function chooseJob(wk) {
    if (wk.role === "호객") { if (!near(wk, SPOT.caller)) goTo(wk, SPOT.caller); return; }
    var isOwner = wk.key === "owner";
    var serves = wk.role === "서빙" || (isOwner && !hasServer());
    // 1) 다 된 요리 나르기
    if (serves) {
      var ready = rt.tickets.filter(function (t) { return t.st === "ready" && !t.claimed && !t.cancel; })[0];
      if (ready) { deliverPlan(wk, ready); return; }
    }
    // 2) 요리 (조리대에 선 사람. 지점장은 비어 있는 조리대도 씀)
    var raceCook = wk.info.role === "요리사" && wk.info.race !== "terran";      // 종족 요리는 자리와 상관없이 그 종족 요리사가 만들어요
    if (wk.station || isOwner || raceCook) {
      var mine = [], left = {};
      rt.tickets.forEach(function (t) {
        if (t.st !== "queue" || t.cancel || t.gift || wants() || !canCook(wk, t.dish)) return;
        var st = t.dish.st;
        if (left[st] == null) left[st] = room(wk, st);
        if (mine.length >= left[st]) return;
        if (mine.length && mine[0].dish.st !== st) return;
        if (st === "bar" ? !!wk.station || isOwner : t.dish.cook !== "any" ? true : wk.station ? st === wk.station : isOwner && stationFree(st, wk)) mine.push(t);
      });
      if (mine.length) { cookPlan(wk, mine); return; }
    }
    // 3) 그릇 치우기
    if (serves) {
      var seatI = Object.keys(rt.dirtySeats).filter(function (i) { return rt.dirtySeats[i] === true; })[0];
      if (seatI != null) { clearPlan(wk, SEATS[seatI]); return; }
    }
    if (!near(wk, wk.home)) goTo(wk, wk.home);     // 할 일 없으면 제자리
  }
  function near(a, b) { return Math.abs(a.gx - b.gx) < 0.05 && Math.abs(a.gy - b.gy) < 0.05; }
  function goTo(wk, cell) { wk.path = path({ gx: Math.round(wk.gx), gy: Math.round(wk.gy) }, cell); if (!wk.path.length) { wk.gx = cell.gx; wk.gy = cell.gy; } }
  function inKitchen(wk) { var z = zoneAt(Math.round(wk.gx), Math.round(wk.gy)); return z === "kitchen" || z === "storage"; }

  function cookPlan(wk, list, head) {      // head: 사장님이 하다 넘긴 만큼(0~1). 그만큼 앞에서 이어 만들어요
    var st = list[0].dish.st, spot = SPOT[st]; head = Math.max(0, Math.min(0.9, head || 0));
    list.forEach(function (t) { t.st = "cook"; t.by = wk; t.t = head; });
    var dur = Math.max.apply(null, list.map(function (t) { return t.dish.time; })) / GB.crew.speed(wk.key) * (1 + 0.12 * (list.length - 1)) * (1 - head * 0.85);
    if (GB.eve) GB.eve.cookStart(wk, list);
    wk.plan = [
      { to: spot },
      { wait: dur, onTick: function (p) { list.forEach(function (t) { t.t = head + p * (1 - head); }); if (GB.eve) GB.eve.cookTick(wk, p, dur, rt.speed); } },
      { fn: function () {
        list.forEach(function (t) {
          if (t.cancel) { GB.ui.toast("손님이 가 버려서 " + GB.ui.josa(t.dish.name, "은/는") + " 버렸어요", 1400); t.st = "done"; return; }
          t.st = "ready"; t.stars = roll(GB.crew.skill(wk.key), t.dish.id); if (t.dish.cook !== "any" && wk.info.race !== t.dish.cook) t.stars = Math.max(1, t.stars - 1);      // 책으로 배운 다른 종족 요리는 ★ 하나 낮게 t.amt = GB.cookAmt.staff(t.req, GB.crew.skill(wk.key), GB.state.familiar && GB.state.familiar(t.dish.id)); t.readyBy = wk; if (GB.eve) GB.eve.cookEnd(wk, t, rt);
        });
        snd("ready", 1, 1);
        wk.cooking = null;
        rt.dirty = true;
      } },
    ];
    wk.cooking = list;
    rt.dirty = true;
  }
  function roll(skill, dishId) {
    var x = Math.random(), p3 = 0.08 + skill * 0.35, p1 = Math.max(0.03, 0.3 - skill * 0.3);
    var r = x < p3 ? 3 : x > 1 - p1 ? 1 : 2;
    if (dishId && GB.state.familiar(dishId)) r = Math.max(2, r);   // 손에 익은 요리는 맡겨도 ★2 이상
    return r;
  }
  function deliverPlan(wk, t) {
    t.claimed = wk;
    var g = t.guest, seat = g.seat;
    var fromKitchen = inKitchen(wk);
    var pickup = fromKitchen ? (t.readyBy === wk ? null : SPOT.passKitchen) : SPOT.passHall;
    var serveAt = seat.kind === "bar" && fromKitchen ? seat.kitchen : seat.hall;    // 다찌 손님은 주방에서 카운터 너머로 바로
    wk.plan = [];
    if (pickup) wk.plan.push({ to: pickup });
    wk.plan.push({ fn: function () { wk.carry = t.dish.id; t.st = "carry"; rt.dirty = true; } });
    wk.plan.push({ to: serveAt });
    wk.plan.push({ wait: 0.4 });
    wk.plan.push({ fn: function () {
      wk.carry = null;
      if (t.cancel || g.state !== "waiting") { t.st = "done"; return; }
      t.st = "served"; g.state = "eating"; g.wow = t.stars >= 3 ? 1.2 : 0; g.timer = 6 + Math.random() * 3; g.bubble = { text: "★".repeat(t.stars), t: 1.6 }; g.bite = g.timer - 1.3; snd("serve");
      var q = satOf(g, t); g.yum = { k: GB.yum.of(q.sat, q.j.ok, t.burnt) };      // ★ 다음에 뜨는 먹는 반응
      addCombo(t, g);
      rt.dirty = true;
    } });
  }
  function clearPlan(wk, seat) {
    rt.dirtySeats[seat.i] = wk;
    var kitchenSide = seat.kind === "bar" && inKitchen(wk);
    wk.plan = [{ to: kitchenSide ? seat.kitchen : seat.hall }, { wait: 0.8 },
               { fn: function () { delete rt.dirtySeats[seat.i]; wk.carry = "dirty"; snd("dishes"); } },
               { to: inKitchen(wk) || !kitchenSide && wk.key === "owner" ? SPOT.passKitchen : SPOT.passHall }, { fn: function () { wk.carry = null; } }];
  }

  function stepMove(ent, dt, speed) {
    if (!ent.path.length) return true;
    var tgt = ent.path[0];
    var dx = tgt.gx - ent.gx, dy = tgt.gy - ent.gy, d = Math.hypot(dx, dy), v = speed * dt;
    if (Math.abs(dx - dy) > 0.01) ent.facing = dx - dy > 0 ? 1 : -1;
    if (d > 0.01) ent.way = GB.spr.dirOf(dx, dy);
    if (d <= v) { ent.gx = tgt.gx; ent.gy = tgt.gy; ent.path.shift(); return !ent.path.length; }
    ent.gx += dx / d * v; ent.gy += dy / d * v;
    return false;
  }

  function updateWorker(wk, dt) {
    if (wk.path.length) { stepMove(wk, dt, 2.2 * GB.crew.speed(wk.key)); return; }
    if (!wk.plan.length) { chooseJob(wk); return; }
    var p = wk.plan[0];
    if (p.to) { wk.plan.shift(); goTo(wk, p.to); return; }
    if (p.wait != null) {
      if (p.onTick && !show && GB.evt && GB.evt.frozen(wk)) return;      // 전력이 흔들리는 동안 화구·화덕·냉각대는 멈춰요
      p.el = (p.el || 0) + dt;
      if (p.onTick) p.onTick(Math.min(1, p.el / p.wait));
      if (p.el >= p.wait) wk.plan.shift();
      return;
    }
    if (p.fn) { wk.plan.shift(); p.fn(); }
  }

  function updateGuest(g, dt) {
    if (g.bubble) { g.bubble.t -= dt; if (g.bubble.t <= 0) g.bubble = null; }
    switch (g.state) {
      case "toSeat":
        var qk = GB.eve && GB.eve.quick(g); if (stepMove(g, dt, qk ? 1.6 * qk.walk : 1.6)) { g.state = "reading"; g.timer = qk ? qk.read : 1.6; snd("chair"); }
        break;
      case "reading":
        g.timer -= dt; if (g.truck) g.patience -= dt; if (g.timer <= 0) placeOrder(g);
        break;
      case "waiting":
        g.patience -= dt;
        if (g.patience < g.patienceMax * 0.3 && !g.warned) { g.warned = true; g.bubble = { text: "😠 아직이야?", t: 2 }; snd("hurry", 1, 1); }
        if (g.patience <= 0 && g.reg) { leave(g, GB.reg.gone(g.reg)); break; }
        if (g.patience <= 0) {
          var s = GB.state.get(); s.today.angry++; rep(g.race, -3);
          s.today.reviews.push({ race: g.race, band: "bad", angry: true, text: D.REVIEW[g.race].bad[1] || D.REVIEW[g.race].bad[0], dish: g.ticket ? g.ticket.dish.name : "" });
          leave(g, "💢 안 기다려!");
          snd("angry_" + g.race, 1, 1);
          if (rt.combo >= 2) floatText(g, "연속 " + rt.combo + " 끊김", "#ffc2ca");
          rt.combo = 0;
          GB.ui.toast(D.RACES[g.race].name + " 손님이 기다리다 화나서 나갔어요", 1500);
        }
        break;
      case "eating":
        g.timer -= dt; g.wow -= dt; if (g.bite && g.timer < g.bite) { g.bite = 0; snd(!g.ticket || g.ticket.dish.kind === "drink" || SOUP.test(g.ticket.dish.name) ? "slurp" : "eat_" + g.race); } if (g.timer <= 0) finishMeal(g);
        break;
      case "toilet":
        if (stepMove(g, dt, 1.6)) { g.timer -= dt; if (g.timer <= 0) leave(g, null); }
        break;
      case "leaving":
        if (stepMove(g, dt, 1.8)) g.gone = true; if (!g.out && Math.abs(g.gx - SPOT.doorOut.gx) < 0.6 && Math.abs(g.gy - SPOT.doorOut.gy) < 0.6) { g.out = 1; snd("door_out"); }
        break;
    }
  }

  // ── 배달 트럭 (js/cargo.js): 가게 칸, 길찾기, 걸음, 소리를 빌려줘요 ──
  var truckH = { get n() { return Q.n; }, W: W, path: path, step: stepMove, get SPOT() { return SPOT; }, get front() { return SY + SHOP.rows; },
    snd: function (k) { snd({ truck_in: "ship_land", truck_door: "crate", truck_drop: "boxes", truck_pop: "pop", truck_out: "ship_go" }[k], k === "truck_pop" ? 0.8 : 1, k === "truck_in" || k === "truck_drop"); },
    done: function (list) {
      var n = list.reduce(function (a, p) { return a + p.n; }, 0); GB.ui.toast("재료 " + n + "개가 창고에 들어왔어요!", 1800);
      GB.state.menu().forEach(function (m) { if (GB.state.servings(D.DISH[m.dish]) > 0) { delete rt.soldOutSeen[m.dish]; if (rt.hadStock) rt.hadStock[m.dish] = true; } });      // 다시 만들 수 있는 요리
      rt.dirty = true; if (rt.phase !== "open" && GB.current === scene) scene.panel();
    } };
  function lowStock() { return !GB.state.menu().some(function (m) { var d = D.DISH[m.dish]; return !d.kit && GB.state.servings(d) > 0; }) || rt.phase === "open" && Object.keys(rt.soldOutSeen).length > 1; }      // 창고 표시에 느낌표

  function updateWalker(w, dt) {
    if (w.bubble) { w.bubble.t -= dt; if (w.bubble.t <= 0) w.bubble = null; }
    if (w.state === "pass") {
      if (!w.checked && Math.abs(w.gx - SPOT.doorOut.gx) < 0.5) considerEnter(w);
      if (w.state === "pass" && stepMove(w, dt, w.speed)) w.gone = true;
    } else if (w.state === "toDoor") {
      if (stepMove(w, dt, 1.5)) arriveDoor(w);
    }
  }

  function endService() {
    var s = GB.state.get(), L = rt.late, done = s.today.repDone || {}; if (GB.reg && !L) GB.reg.closing(rt.guests);
    rt.guests.forEach(function (g) { if (g.state !== "leaving" && !g.gone) leave(g, "🚪"); });   // 남은 손님은 돈 안 내고 감
    Object.keys(s.today.repDelta).forEach(function (r) {
      s.rep[r] = Math.max(0, Math.min(100, Math.round((s.rep[r] + s.today.repDelta[r] - (done[r] || 0)) * 10) / 10));
    });
    s.today.repDone = Object.assign({}, s.today.repDelta);      // 심야까지 열어도 평판을 두 번 더하지 않게
    if (L) s.today.late.on = false; else { s.today.entered = rt.stats ? rt.stats.entered : 0; s.today.eveDone = true; }
    if (!show && GB.evt) GB.evt.end(rt);
    rt.phase = "done";
    s.phase = L ? "심야 끝" : "영업 끝"; GB.state.save();      // 여기까지 저장: 나갔다 와도 저녁을 다시 하지 않아요
    GB.layout.refreshHud(); snd("shop_close", 1, 1);
    if (GB.current === scene) scene.panel(); else rt.dirty = true;
  }

  var SOUP = /국수|라면|면$|탕|국$|찌개|수프|스튜|죽|전골/;      // 후루룩 먹는 것
  // ── 그리기 도우미 ─────────────────────────
  function poly(ctx, pts) { ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y); ctx.closePath(); }
  function up(p, h) { return { x: p.x, y: p.y - h }; }
  function tile(ctx, gx, gy, fill, stroke) {
    poly(ctx, [iso(gx, gy), iso(gx + 1, gy), iso(gx + 1, gy + 1), iso(gx, gy + 1)]);
    ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
  }
  function shade(hex, amt) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    var f = function (v) { return Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt))); };
    return "rgb(" + f(r) + "," + f(g) + "," + f(b) + ")";
  }
  function wallFace(ctx, a, b, hgt, fill, alpha) {
    var A = iso(a.gx, a.gy), B = iso(b.gx, b.gy);
    poly(ctx, [A, B, up(B, hgt), up(A, hgt)]);
    ctx.save(); if (alpha) ctx.globalAlpha = alpha;
    ctx.fillStyle = fill; ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
  }
  // 칸 사이 벽 하나를 그 경계선 위에 그림
  function edgeWall(ctx, seg) {
    var a = seg.a, b = seg.b, hgt = seg.h * cam.tw, p1, p2;
    if (R3()) { var ver = a.gx !== b.gx, q = ver ? iso(Math.max(a.gx, b.gx), a.gy + 0.5) : iso(a.gx + 0.5, Math.max(a.gy, b.gy)); GB.room.piece(ctx, "w_" + seg.kind + (ver ? "_y" : "_x"), q.x, q.y, K3()); return; }
    if (a.gx !== b.gx) { var x = Math.max(a.gx, b.gx); p1 = { gx: x, gy: a.gy }; p2 = { gx: x, gy: a.gy + 1 }; }
    else { var y = Math.max(a.gy, b.gy); p1 = { gx: a.gx, gy: y }; p2 = { gx: a.gx + 1, gy: y }; }
    var col = seg.kind === "glass" ? "#bfe6f2" : seg.kind === "lip" ? "#b38a5f" : seg.kind === "side" ? "#c8b28f" : "#d9c6a2";
    wallFace(ctx, p1, p2, hgt, col, seg.kind === "glass" ? 0.55 : 1);
    var A = up(iso(p1.gx, p1.gy), hgt), B = up(iso(p2.gx, p2.gy), hgt);
    ctx.save(); ctx.strokeStyle = shade(col, 0.4); ctx.lineWidth = Math.max(2, cam.tw * 0.05);
    ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke(); ctx.restore();
  }

  function floorColor(zone, gx, gy) {
    var odd = (gx + gy) % 2;
    if (zone === "kitchen") return odd ? "#c9cbcf" : "#d8d9dc";
    if (zone === "storage") return odd ? "#8d7a62" : "#98856c";
    if (zone === "toilet") return odd ? "#bfe0ea" : "#cde8f0";
    return odd ? "#c9915e" : "#d39d6a";
  }

  function shadow(ctx, c, k) {
    ctx.save(); ctx.fillStyle = "rgba(0,0,0,.22)";
    ctx.beginPath(); ctx.ellipse(c.x, c.y, cam.tw * 0.2 * (k || 1), cam.tw * 0.09 * (k || 1), 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }

  // 가구: 그림이 있으면 그림(맨 아래 점을 칸 앞 꼭짓점에), 없으면 칸에 맞춘 마름모 상자
  function pieceId(f) {
    var x = f.gx - SX, y = f.gy - SY, T = GB.shops.TOOLS[f.id.slice(5)];
    if (T) { var kd = f.id.slice(5), id = (GB.shops.now(kd) || GB.shops.TOOLS[kd].lv[0]).piece; return GB.room.has(id) ? id : f.id === "furn_oven" ? "furn_stove_fire" : "furn_stove_burner"; }
    if (f.id === "furn_bar_counter") return f.id + "_" + x;
    if (f.id === "furn_plant") return f.id + "_" + (x ? 1 : 0);
    if (f.id === "furn_shelf") return f.id + "_" + (x === 8 || x === 11 ? 0 : 1);
    if (f.id === "furn_crate") return f.id + "_" + (x === 8 || x === 11 ? 0 : 1);
    if ((f.id === "furn_prep_table" || f.id === "furn_fridge") && GB.room.has(f.id + "_1")) return f.id + "_" + (x === 4 || x === 14 ? 1 : 0);
    return f.id;
  }
  function piece3(ctx, id, gx, gy) { var c = cellCenter(gx, gy); GB.room.piece(ctx, id, c.x, c.y, K3()); }
  function furniture(ctx, f) {
    if (R3()) {
      piece3(ctx, pieceId(f), f.gx, f.gy);
      return;
    }
    var A = GB.assets, rec = A.load(f.id), c = cellCenter(f.gx, f.gy), front = iso(f.gx + 1, f.gy + 1);
    var hgt = cam.tw * 0.42 * f.h;
    ctx.save(); ctx.fillStyle = "rgba(0,0,0,.16)";
    poly(ctx, [iso(f.gx + 0.1, f.gy + 0.1), iso(f.gx + 0.95, f.gy + 0.1), iso(f.gx + 0.95, f.gy + 0.95), iso(f.gx + 0.1, f.gy + 0.95)]); ctx.fill(); ctx.restore();
    if (rec.ok) { A.draw(ctx, f.id, front.x, front.y, cam.tw, cam.tw * rec.img.height / rec.img.width, { anchor: "bottom" }); return; }
    var k = /stool|chair/.test(f.id) ? 0.5 : /plant/.test(f.id) ? 0.55 : 0.82;
    var hw = cam.tw / 2 * k, hh = cam.tw / 4 * k;
    var top = { x: c.x, y: c.y - hh - hgt }, R = { x: c.x + hw, y: c.y - hgt }, B = { x: c.x, y: c.y + hh - hgt }, L = { x: c.x - hw, y: c.y - hgt };
    var base = furnColor(f.id);
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 1;
    poly(ctx, [L, B, up(B, -hgt), up(L, -hgt)]); ctx.fillStyle = shade(base, -0.15); ctx.fill(); ctx.stroke();
    poly(ctx, [B, R, up(R, -hgt), up(B, -hgt)]); ctx.fillStyle = shade(base, -0.3); ctx.fill(); ctx.stroke();
    poly(ctx, [top, R, B, L]); ctx.fillStyle = shade(base, 0.15); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  function furnColor(id) {
    if (/toilet|washbasin/.test(id)) return "#eef4f7";
    if (/oven|burner|cold|sink|fridge|dish_rack/.test(id)) return "#8e99ab";
    if (/plant/.test(id)) return "#5fa36a";
    if (/menu_board|signboard/.test(id)) return "#5a4434";
    if (/lantern/.test(id)) return "#f2c86b";
    return "#a9825f";
  }

  function building(ctx, b) {
    if (R3()) {
      var o = Q.look.bld[b.id], sg = Q.look.sgn[b.id], q;
      if (o) { q = iso(SX + o[0], SY + o[1]); GB.room.piece(ctx, b.id, q.x, q.y, K3()); }
      if (sg) { q = at3(sg[0], sg[1], sg[2]); GB.room.sign(ctx, b.name, q.x, q.y, K3(), 34); }
      return;
    }
    var A = GB.assets, rec = A.load(b.id), hgt = b.h * cam.tw;
    var p00 = iso(b.x0, b.y0), p10 = iso(b.x1, b.y0), p11 = iso(b.x1, b.y1), p01 = iso(b.x0, b.y1);
    if (rec.ok) {
      var wpx = p10.x - p01.x;
      A.draw(ctx, b.id, (p01.x + p10.x) / 2, p11.y, wpx, wpx * rec.img.height / rec.img.width, { anchor: "bottom" });
      return;
    }
    ctx.save(); ctx.strokeStyle = "rgba(0,0,0,.25)"; ctx.lineWidth = 1;
    poly(ctx, [p01, p11, up(p11, hgt), up(p01, hgt)]); ctx.fillStyle = b.wall; ctx.fill(); ctx.stroke();   // 거리 쪽 앞면
    poly(ctx, [p11, p10, up(p10, hgt), up(p11, hgt)]); ctx.fillStyle = b.side; ctx.fill(); ctx.stroke();   // 옆면
    poly(ctx, [up(p00, hgt), up(p10, hgt), up(p11, hgt), up(p01, hgt)]); ctx.fillStyle = b.roof; ctx.fill(); ctx.stroke();
    var L = function (u, v) { return { x: p01.x + (p11.x - p01.x) * u, y: p01.y + (p11.y - p01.y) * u - hgt * v }; };
    poly(ctx, [L(0.12, 0.9), L(0.88, 0.9), L(0.88, 0.72), L(0.12, 0.72)]); ctx.fillStyle = "#3a2e3a"; ctx.fill();
    for (var i = 0; i < 8; i++) { poly(ctx, [L(0.1 + i * 0.1, 0.68), L(0.2 + i * 0.1, 0.68), L(0.2 + i * 0.1, 0.6), L(0.1 + i * 0.1, 0.6)]); ctx.fillStyle = i % 2 ? "#fff6e6" : b.stripe; ctx.fill(); }
    poly(ctx, [L(0.5, 0.5), L(0.85, 0.5), L(0.85, 0.12), L(0.5, 0.12)]); ctx.fillStyle = "#ffe19a"; ctx.fill();
    poly(ctx, [L(0.18, 0.5), L(0.36, 0.5), L(0.36, 0), L(0.18, 0)]); ctx.fillStyle = "#5a4636"; ctx.fill();
    ctx.restore();
    var m = L(0.5, 0.81), fs = Math.max(11, cam.tw * 0.2);       // 간판 글씨 (벽 기울기대로)
    ctx.save(); ctx.translate(m.x, m.y); ctx.transform(1, 0.5, 0, 1, 0, 0); ctx.font = GB.font(fs, 400, true); ctx.fillStyle = "#ffe9b8"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(b.name, 0, 0); ctx.restore();
  }

  function stationWall(ctx) {
    // 뒤쪽 큰 정거장 벽 (gy=0 선, gx=0 선) — 배관·창. bg_street 그림이 있으면 거리 전체를 그 그림으로
    var A = GB.assets, rec = A.load("bg_street");
    var H = cam.tw * 3.2;
    if (rec.ok) {
      var a = iso(0, WORLD.rows), b = iso(WORLD.cols, 0), top = iso(0, 0).y - H, bot = iso(WORLD.cols, WORLD.rows).y;
      ctx.drawImage(rec.img, a.x, top, b.x - a.x, bot - top);
      return true;
    }
    wallFace(ctx, { gx: 0, gy: 0 }, { gx: WORLD.cols, gy: 0 }, H, "#3d4566");
    wallFace(ctx, { gx: 0, gy: WORLD.rows }, { gx: 0, gy: 0 }, H, "#323a58");
    ctx.save();
    [0.35, 0.42].forEach(function (k, i) {
      var p = up(iso(0, 0), H * k), q = up(iso(WORLD.cols, 0), H * k);
      ctx.strokeStyle = i ? "#7d6a5a" : "#9a826a"; ctx.lineWidth = Math.max(3, cam.tw * 0.09);
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
    });
    for (var i = 2; i < WORLD.cols - 2; i += 4) {
      var c1 = up(iso(i, 0), H * 0.92), c2 = up(iso(i + 2.4, 0), H * 0.92), c3 = up(iso(i + 2.4, 0), H * 0.6), c4 = up(iso(i, 0), H * 0.6);
      poly(ctx, [c1, c2, c3, c4]); ctx.fillStyle = "#121a3e"; ctx.fill(); ctx.strokeStyle = "#8a93b8"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.8)";
      for (var k = 0; k < 4; k++) { var u = (Math.sin(i * 7 + k * 3.1) * 0.5 + 0.5), v = (Math.sin(i * 3 + k * 5.7) * 0.5 + 0.5); ctx.fillRect(c4.x + (c3.x - c4.x) * u, c1.y + (c4.y - c1.y) * v + (c2.y - c1.y) * u, 2, 2); }
    }
    ctx.restore();
    return false;
  }

  function streetFloor(ctx, gx, gy) {
    var c = (gx + gy) % 2 ? "#6b7394" : "#737b9c";
    if (gy >= 10 && gy <= 12) c = (gx + gy) % 2 ? "#7a83a6" : "#838cad";
    tile(ctx, gx, gy, c, "rgba(0,0,0,.12)");
    if (((gy === 9 || gy === 13) && gx % 3 === 0) || (gy === 11 && gx % 4 === 1)) {
      ctx.save(); ctx.fillStyle = "rgba(255,214,110,.55)";
      poly(ctx, [iso(gx + 0.3, gy + 0.3), iso(gx + 0.7, gy + 0.3), iso(gx + 0.7, gy + 0.7), iso(gx + 0.3, gy + 0.7)]); ctx.fill(); ctx.restore();
    }
  }

  /* 3D로 빚은 움직임 그림으로 그리기. 그림이 없는 사람이면 false
     보통 그림은 오른쪽 아래(se)·오른쪽 위(ne)만 있고 왼쪽은 뒤집어 써요 */
  function sprite(ctx, ent, id, opt, c, t) {
    var who = ent.key || ent.who || id, S = GB.spr, u = cam.tw * S.SCALE * (opt.small || 1), y = c.y + (R3() ? 0 : cam.tw * 0.08), seed = (ent.uid || 0) * 1.7 + (ent.key ? ent.key.length : 0);
    if (!S.has(who, "s")) return false;
    if (!S.ready(who, "s")) return S.waiting(who, "s");
    var d = S.side(ent.way || "se"), f, sy = 1, step = function (n, v) { return Math.floor(t * v + seed) % n; }, o = {};
    if (opt.seated) {
      d = S.side(SEATWAY[ent.seat.i]);
      if (ent.seat.kind === "bar" && S.ready(who, "k")) return S.draw(ctx, who, "k", GB.meal.back(ent, t, seed), c.x, y, u, { sy: 1 + (ent.state === "eating" ? 0 : 0.012 * Math.sin(t * 2.4 + seed)) });      // 닷지: 주방을 보고 앉은 뒷모습
      if (ent.state === "eating" && GB.yum.sour(ent)) { f = "s_" + d.v + "_" + (ent.bubble ? "normal" : "angry"); sy = 0.985 + 0.012 * Math.sin(t * 1.8 + seed); }      // 맛없으면 숟가락을 내려놓고 찡그려요 (먹는 그림은 모두 웃는 얼굴)
      else if (ent.state === "eating" && !(ent.wow > 0)) f = "e_" + d.v + "_" + step(6, 5);
      else { f = "s_" + d.v + "_" + (ent.state === "eating" ? "surprised" : ent.patience < ent.patienceMax * 0.3 ? "angry" : ent.bubble && /★|♪|😊/.test(ent.bubble.text) ? "happy" : "normal"); sy = 1 + 0.012 * Math.sin(t * 2.4 + seed); }
    } else if (ent.path.length) f = (opt.carry ? "c_" : "w_") + d.v + "_" + step(8, 9);
    else if (opt.carry) f = "c_" + d.v + "_0";
    else if (opt.cook) { d = S.side("ne"); f = "k_ne_" + step(8, 9); }
    else if (opt.wave) { d = S.side("se"); f = "v_se_" + step(4, 7); }
    else { d = ent.key ? S.side(ent.way === "sw" || ent.way === "nw" ? "sw" : "se") : d; f = d.v === "ne" ? "i_ne" : "i_se_" + (opt.mood || "normal"); sy = 1 + 0.012 * Math.sin(t * 2.4 + seed); }
    o.flip = d.flip; o.sy = sy;
    if (opt.carry) {
      var plate = function (g, m, k) {
        if (m.length < 9) return; var X = m[6] * k, Y = m[7] * k; g.save(); if (o.flip) { g.translate(X, 0); g.scale(-1, 1); g.translate(-X, 0); }
        if (opt.carry === "dirty") { g.fillStyle = "#f3efe6"; g.strokeStyle = "#4a3a34"; g.lineWidth = Math.max(1, u * 0.03); g.beginPath(); g.ellipse(X, Y - u * 0.06, u * 0.2, u * 0.1, 0, 0, 7); g.fill(); g.stroke(); }
        else GB.assets.draw(g, opt.carry, X, Y + u * 0.06, u * 0.56, u * 0.5, { anchor: "bottom", shape: "round", showId: false });
        g.restore();
      };
      o.back = function (g, m, k) { if (m[8]) plate(g, m, k); }; o.front = function (g, m, k) { if (!m[8]) plate(g, m, k); };
    }
    var lit = ent.key && S.aura(who, t), bk = o.back; if (lit) o.back = function (g, m, k) { lit(g, m, k); if (bk) bk(g, m, k); };
    return S.draw(ctx, who, "s", f, c.x, y, u, o);
  }
  function person(ctx, ent, id, opt) {
    opt = opt || {};
    var A = GB.assets, c = cellCenter(ent.gx, ent.gy);
    var seated = opt.seated, bob = opt.bob || 0;
    if (GB.spr.has(ent.key || ent.who || id, "s")) { shadow(ctx, c, (seated ? 0.8 : 1) * (opt.small || 1)); if (sprite(ctx, ent, id, opt, c, opt.t || 0)) return; }
    shadow(ctx, c, (seated ? 0.8 : 1) * (opt.small || 1));
    var w = cam.tw * 0.42 * (opt.small || 1), h = cam.tw * 0.82 * (opt.small || 1);
    A.draw(ctx, id, c.x, c.y + cam.tw * 0.08 - (seated ? cam.tw * 0.14 : 0) + bob, w, h,
      { anchor: "bottom", shape: "char", fill: opt.fill, labelSize: 11, flip: ent.facing < 0,
        showId: GB.layout.settings().showIds !== false && cam.tw > 30, text: opt.label || id.replace(/^(chr|cus|walker)_/, "") });
    if (ent.key && GB.xmas) GB.xmas.cap(ctx, c.x, c.y + cam.tw * 0.08 + bob - h, w);
    if (opt.carry) {
      if (opt.carry === "dirty") {
        ctx.save(); ctx.fillStyle = "#f3efe6"; ctx.strokeStyle = "#8a7d6a"; ctx.beginPath();
        ctx.ellipse(c.x + w * 0.45, c.y - h * 0.5, w * 0.25, w * 0.12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
      } else A.draw(ctx, opt.carry, c.x + w * 0.45, c.y - h * 0.55, w * 0.6, w * 0.42, { shape: "round", showId: false });
    }
  }

  function sayFont() { return Math.max(12, Math.min(16, cam.tw * 0.24)); }
  function bubble(ctx, ent, text, opt) {
    opt = opt || {};
    var c = cellCenter(ent.gx, ent.gy), y = c.y - cam.tw * (opt.seated ? 1.0 : 1.12);
    var size = sayFont();
    ctx.save();
    ctx.font = GB.font(size);
    var tw = ctx.measureText(text).width, bw = tw + 14, bh = size + 10;
    ctx.fillStyle = "#fffaf0"; ctx.strokeStyle = "rgba(60,40,20,.5)"; ctx.lineWidth = 1;
    GB.assets.roundRect(ctx, c.x - bw / 2, y - bh, bw, bh, bh / 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(c.x - 5, y - 1); ctx.lineTo(c.x + 5, y - 1); ctx.lineTo(c.x, y + 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#2a1606"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(text, c.x, y - bh / 2 + 1);
    if (opt.bar != null) {
      var bw2 = Math.max(bw, cam.tw * 0.7), bx = c.x - bw2 / 2, by = y - bh - 9;
      ctx.fillStyle = "rgba(20,20,40,.75)"; GB.assets.roundRect(ctx, bx, by, bw2, 7, 3.5); ctx.fill();
      ctx.fillStyle = opt.bar > 0.5 ? "#7fe39a" : opt.bar > 0.25 ? "#ffc56b" : "#ff7a8a";
      GB.assets.roundRect(ctx, bx, by, Math.max(5, bw2 * opt.bar), 7, 3.5); ctx.fill();
    }
    ctx.restore();
  }

  // 주문한 요리 그림 동그라미: 둘레 고리가 남은 인내심. 바 자리 손님 것은 홀 쪽 아래에 둬서 요리사 얼굴을 안 가려요
  // 돈·손맛·연속 글씨: 진한 알약 바탕에 흰 글씨. 말풍선 위에 뜨고, 주문표나 다른 글씨에 걸리면 옆으로 비켜요
  function drawFloats(ctx, w, blocks) {
    if (!rt.floats.length) return;
    var fz = Math.max(16, Math.min(20, cam.tw * 0.28)), bh = fz + 14, S = GB.layout.safe(), put = [], bars = [], n = document.querySelector("#ui .rail"), says = (blocks || []).filter(function (b) { return b.x0 != null; });
    if (n && n.offsetWidth) bars.push({ x0: n.offsetLeft - 4, x1: n.offsetLeft + n.offsetWidth + 4, y0: -99, y1: n.offsetTop + n.offsetHeight + 3 });
    ctx.save(); ctx.font = GB.font(fz); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineWidth = 2;
    rt.floats.forEach(function (f) {
      var c = cellCenter(f.gx, f.gy), hw = ctx.measureText(f.text).width / 2 + 12, y0 = c.y - cam.tw * 1.12 - sayFont() - 18 - bh / 2;
      if (f.t0 == null) f.t0 = f.t;
      var at = function (d) { var x = Math.max(S.l + hw, Math.min(w - S.r - hw, c.x + d[0])), y = y0 + d[1]; return { x: x, y: y, x0: x - hw, x1: x + hw, y0: y - bh / 2 - 7, y1: y + bh / 2 }; };      // 7: 떠오를 자리까지
      var hit = function (b, list) { return list.some(function (q) { return b.x0 < q.x1 && b.x1 > q.x0 && b.y0 < q.y1 && b.y1 > q.y0; }); };
      if (!f.at) {      // 처음 뜰 때 한 번 자리를 골라요
        var side = hw + 66, low = bh / 2 + sayFont() / 2 + 13, L = [[0, 0], [side, low], [-side, low], [side, 0], [-side, 0], [0, -bh - 3], [side, low + bh + 3], [-side, low + bh + 3]];
        f.at = L.filter(function (d) { return !hit(at(d), bars.concat(put, says)); })[0] || L.filter(function (d) { return !hit(at(d), bars.concat(put)); })[0] || L[1];
      }
      var b = at(f.at), up = Math.min(6, (f.t0 - f.t) * 14); put.push(b);
      ctx.globalAlpha = Math.min(1, f.t * 2.5); ctx.fillStyle = "rgba(43,26,46,.94)"; ctx.strokeStyle = f.color; GB.assets.roundRect(ctx, b.x0, b.y - bh / 2 - up, hw * 2, bh, bh / 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.fillText(f.text, b.x, b.y - up + 1);
    });
    ctx.restore();
  }
  function ORD_R() { return Math.max(14.5, cam.tw * 0.255); }
  function dishBubbles(ctx, list) {
    var R = ORD_R(), put = [];
    list.sort(function (a, b) { return a.bar !== b.bar ? (a.bar ? -1 : 1) : a.bar ? a.x - b.x : b.x - a.x; });
    list.forEach(function (q) {
      q.y0 = q.y; var go = true, n = 0;
      while (go && n++ < 80) { go = put.some(function (p) { return Math.hypot(p.x - q.x, p.y - q.y) < R * 2 + 3; }); if (go) q.y += q.bar ? 2 : -3; }
      put.push(q);
    });
    put.sort(function (a, b) { return a.y0 - b.y0; });
    ctx.save(); ctx.lineCap = "round";
    put.forEach(function (q) {               // 누구 것인지 알려 주는 꼬리
      var hx = q.hx - q.x, hy = q.hy - q.y, d = Math.hypot(hx, hy) || 1, e = Math.min(d, R + 9), vx = hx / d, vy = hy / d;
      if (d > R + 16) { [[7, "#5b3620"], [3, "#fff8ea"]].forEach(function (l) { ctx.lineWidth = l[0]; ctx.strokeStyle = l[1]; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.hx, q.hy); ctx.stroke(); }); }
      ctx.fillStyle = "#fff8ea"; ctx.strokeStyle = "#5b3620"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(q.x + vx * (R - 4) - vy * 7, q.y + vy * (R - 4) + vx * 7); ctx.lineTo(q.x + vx * e, q.y + vy * e); ctx.lineTo(q.x + vx * (R - 4) + vy * 7, q.y + vy * (R - 4) - vx * 7); ctx.closePath(); ctx.fill(); ctx.stroke();
    });
    put.forEach(function (q) {
      ctx.fillStyle = q.done ? "#e2f3d6" : "#fff8ea"; ctx.strokeStyle = "#5b3620"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(q.x, q.y, R, 0, 7); ctx.fill(); ctx.stroke();
      ctx.lineWidth = 4.5; ctx.strokeStyle = "#e4cfa9"; ctx.beginPath(); ctx.arc(q.x, q.y, R - 4, 0, 7); ctx.stroke();
      ctx.strokeStyle = q.r > 0.5 ? "#5fb56a" : q.r > 0.25 ? "#f0a03c" : "#e04f45"; ctx.beginPath(); ctx.arc(q.x, q.y, R - 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.03, q.r)); ctx.stroke();
      dishPic(ctx, q.dish, q.x, q.y, R * 1.24);
    });
    ctx.restore();
  }
  // 요리 그림. 아직 그림이 없는 요리는 그릇 모양
  function dishPic(ctx, id, x, y, s) {
    if (!GB.assets.load(id).bad) { GB.assets.draw(ctx, id, x, y + s * 0.46, s, s * 0.92, { anchor: "bottom", shape: "round", showId: false }); return; }
    ctx.save(); ctx.lineWidth = Math.max(1.5, s * 0.05); ctx.strokeStyle = "#5b3620";
    ctx.beginPath(); ctx.arc(x, y - s * 0.02, s * 0.24, Math.PI, 0); ctx.closePath(); ctx.fillStyle = "#e9724c"; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - s * 0.36, y); ctx.quadraticCurveTo(x - s * 0.28, y + s * 0.32, x, y + s * 0.32); ctx.quadraticCurveTo(x + s * 0.28, y + s * 0.32, x + s * 0.36, y); ctx.closePath(); ctx.fillStyle = "#fff"; ctx.fill(); ctx.stroke(); ctx.restore();
  }
  function dishImg(id) {           // 주문표·단추에 넣는 그림
    var cv = GB.ui.el("canvas", { width: 128, height: 100 }), paint = function () { var c = cv.getContext("2d"); c.clearRect(0, 0, 128, 100); dishPic(c, id, 64, 50, 104); };
    paint(); if (!GB.assets.load(id).ok) GB.assets.when(id, paint); return cv;
  }

  // ── 조작 판 ─────────────────────────────
  function stepper(slot, onChange) {
    var ui = GB.ui, R = GB.state.RULES;
    var txt = function () { return GB.ui.won(GB.state.price(slot)) + " (" + Math.round(slot.rate * 100) + "%)"; };
    var lbl = ui.el("span", { class: "step-val", text: txt() });
    var change = function (d) {
      slot.rate = Math.max(R.priceMin, Math.min(R.priceMax, Math.round((slot.rate + d) * 10) / 10));
      GB.state.setRate(slot.dish, slot.rate);
      lbl.textContent = txt();
      onChange && onChange();
    };
    return ui.el("span", { class: "stepper" }, [ui.button("−", function () { change(-0.1); }, "small"), lbl, ui.button("+", function () { change(0.1); }, "small")]);
  }
  function tasteDots(d) {
    var ui = GB.ui;
    return ui.el("span", { class: "dots" }, GB.ch.races().map(function (r) {
      var t = d.taste[r];
      return ui.el("span", { class: "dot t" + t, text: D.RACES[r].name + (t === 2 ? " ♥" : t === 1 ? " ○" : " ✕") });
    }));
  }

  // 가격 정하기: 배운 요리 전부. 한 번 정하면 계속 그 값 (매일 고르지 않음)
  function priceEditor() {
    var ui = GB.ui, s = GB.state.get();
    var wrap = ui.el("div", { class: "menu-ed" });
    GB.state.menu().forEach(function (m) {
      var d = D.DISH[m.dish], n = GB.state.servings(d), pb = s.priceBook[m.dish];
      wrap.appendChild(ui.el("div", { class: "menu-row" + (n <= 0 ? " out" : "") }, [
        ui.el("div", { class: "menu-top" }, [
          ui.el("span", { class: "grow name", text: d.name }),
          masteryTag(m.dish),
          ui.el("span", { class: "tag" + (n <= 0 ? " red" : ""), text: n > 0 ? n + "접시" : "재료 없음" }),
        ]),
        ui.el("div", { class: "menu-bot" }, [
          tasteDots(d),
          ui.el("span", { class: "grow" }),
          pb ? ui.el("span", { class: "face", title: "지난 손님 얼굴", text: pb.icon }) : null,
          stepper(m, function () { GB.stage.requestDraw(); }),
        ]),
      ]));
    });
    return wrap;
  }

  function masteryTag(id) {
    var R = GB.state.RULES, n = (GB.state.get().mastery || {})[id] || 0;
    if (GB.state.familiar(id)) return GB.ui.el("span", { class: "tag fam", text: "★ 익숙" });
    return GB.ui.el("span", { class: "tag", text: "직접 ★3 " + n + "/" + R.familiarAt });
  }

  // 오늘 낼 수 있는 요리 (보기만)
  function menuChips() {
    var ui = GB.ui;
    return ui.el("div", { class: "chips" }, GB.state.menu().map(function (m) {
      var d = D.DISH[m.dish], n = GB.state.servings(d);
      var fam = GB.state.familiar(m.dish);
      var chip = ui.el("span", { class: "chip tell" + (n <= 0 ? " out" : "") + (fam ? " fam" : ""), role: "button" }, [ui.el("span", { text: (fam ? "★ " : "") + d.name + " " }), ui.el("b", { text: n > 0 ? String(n) : "품절" })]);
      chip.addEventListener("click", function () { GB.dishTell.open(m); }); return ui.hold(chip, function () { GB.dishTell.open(m); });      // 꾹 누르면 설명창 (js/dish-tell.js). 톡 눌러도 열려요
    }));
  }

  // 준비 바꾸기 (가격 · 입간판 · 광고 · 지점장과 직원 자리) — 평소엔 접어 둠
  function setupBalloon() {
    var ui = GB.ui, s = GB.state.get(), R = GB.state.RULES, box;
    var body = ui.el("div", { class: "b-scroll" });
    function render() {
      body.innerHTML = "";
      body.appendChild(ui.el("div", { class: "sec", text: "가격 (한 번 정하면 계속 이 값)" }));
      body.appendChild(priceEditor());
      body.appendChild(ui.el("div", { class: "sec", text: "입간판 · 광고" }));
      var sd = s.sign && D.DISH[s.sign];
      body.appendChild(ui.el("div", { class: "list-item" }, [ui.el("span", { class: "grow", text: "🪧 " + (sd ? sd.name : "비어 있음") }), ui.button("바꾸기", function () { signBalloon(render); }, "small")]));
      var adRow = [];
      if (!s.fancySign) adRow.push(ui.button("예쁜 입간판 " + ui.won(R.fancySignCost), function () {
        if (s.cash < R.fancySignCost) { ui.toast("돈이 모자라요"); return; }
        GB.state.addCash(-R.fancySignCost); s.fancySign = true; s.today.ads += R.fancySignCost; ui.toast("예쁜 입간판을 세웠어요 (들어오는 비율 +3%p)"); render(); GB.stage.requestDraw();
      }, "small"));
      if (s.flyerFor !== s.day + 1) adRow.push(ui.button("전단 돌리기 " + ui.won(R.flyerCost), function () {
        if (s.cash < R.flyerCost) { ui.toast("돈이 모자라요"); return; }
        GB.state.addCash(-R.flyerCost); s.flyerFor = s.day + 1; s.today.ads += R.flyerCost; ui.toast("내일 손님이 2명 더 와요"); render();
      }, "small"));
      if (adRow.length) body.appendChild(ui.row(adRow));
      body.appendChild(ui.el("div", { class: "sec", text: "조리도구" }));
      Object.keys(GB.shops.TOOLS).forEach(function (k) { var q = GB.shops.now(k); if (q) body.appendChild(ui.el("div", { class: "list-item" }, [ui.el("span", { class: "grow", text: q.name }), ui.el("span", { class: "tag", text: "한 번에 " + q.n + "접시" })])); });
      body.appendChild(ui.text("더 큰 도구는 낮에 조리도구 가게에서 살 수 있어요."));
      body.appendChild(ui.el("div", { class: "sec", text: "지점장 · 직원 자리" }));
      staffRows().forEach(function (n) { body.appendChild(n); });
    }
    render();
    box = ui.balloon({ title: "준비 바꾸기", content: body, buttons: [{ label: "다 했어요", cls: "primary", onClick: function () { scene.panel(); GB.stage.requestDraw(); } }],
      onClose: function () { scene.panel(); } });
  }

  function signBalloon(after) {
    var ui = GB.ui, s = GB.state.get();
    var box;
    var items = GB.state.menu().map(function (m) {
      var d = D.DISH[m.dish], fans = GB.ch.races().filter(function (r) { return d.taste[r] >= 2; }).map(function (r) { return D.RACES[r].name; });
      return ui.choice("🪧", d.name, "손님들이 더 자주 시켜요" + (fans.length ? " · " + fans.join("·") + " 손님 +3%p" : ""), function () { s.sign = m.dish; box.close(); if (after) after(); else scene.panel(); GB.stage.requestDraw(); });
    });
    box = ui.balloon({ title: "입간판에 적을 오늘의 메뉴", content: ui.el("div", { class: "choices one" }, items), buttons: [] });
  }

  function staffRows() {
    var ui = GB.ui, s = GB.state.get();
    var rows = [];
    rows.push(ui.el("div", { class: "staff-row" }, [ui.el("span", { class: "name", text: "지점장" }),
      ui.segmented(["화구", "화덕", "서빙"].map(function (r) { return { label: r, value: r }; }), s.ownerRole || "화구", function (v) { setRole("owner", v); })]));
    GB.state.hiredList().forEach(function (k) {
      var opts = D.STAFF[k].role === "서빙" ? ["서빙", "호객", "화구", "쉬기"] : ["화구", "화덕"].concat(s.cold ? ["냉각대"] : [], ["서빙", "쉬기"]);
      rows.push(ui.el("div", { class: "staff-row" }, [ui.el("span", { class: "name", text: D.STAFF[k].name + (GB.crew.off(k) ? " (오늘은 쉬는 날)" : GB.crew.tired(k) ? " (많이 지침)" : "") }),
        ui.segmented(opts.map(function (r) { return { label: r, value: r }; }), s.staff[k].role, function (v) { setRole(k, v); })]));
    });
    if (!GB.state.hiredList().length) rows.push(ui.text("지금은 지점장 혼자 요리·서빙·치우기를 다 해요. " + (GB.shops.get().hire ? "낮에 고용 게시판에서 직원을 들일 수 있어요." : "다음 가게로 옮기면 직원을 구할 수 있어요.")));
    return rows;
  }
  function setRole(key, v) {
    var s = GB.state.get();
    var cur = function (k) { return k === "owner" ? (s.ownerRole || "화구") : s.staff[k].role; };
    var set = function (k, r) { if (k === "owner") s.ownerRole = r; else s.staff[k].role = r; };
    if (stationOf(v)) {       // 조리대는 한 사람만: 겹치면 원래 있던 사람이 비켜 줌
      ["owner"].concat(GB.state.hiredList()).forEach(function (k) { if (k !== key && cur(k) === v) set(k, "서빙"); });
    }
    set(key, v);
    rt.workers = makeWorkers();
    scene.panel(); GB.stage.requestDraw();
  }

  function clockText() {
    var m = Math.min(240, Math.floor(rt.t / LEN() * 240)), hh = (rt.late ? 10 : 6) + Math.floor(m / 60), mm = m % 60;
    return (!rt.late ? "오후 " : hh < 12 ? "밤 " : "새벽 ") + (hh > 12 ? hh - 12 : hh) + ":" + (mm < 10 ? "0" : "") + mm;
  }
  // 상태창에 나오는 '지금 하는 일' { 이름: 글 }
  function doings() {
    var o = {}; if (rt) rt.workers.forEach(function (wk) { o[wk.key] = rt.phase !== "open" ? "영업 준비" : wk.cooking ? wk.cooking.map(function (t) { return t.dish.name; }).join(", ") + " 만드는 중" : wk.carry ? "나르는 중" : wk.path.length ? "걸어가는 중" : "일감을 기다리는 중"; }); return o;
  }
  function statsText() {
    var s = GB.state.get();
    return "손님 " + s.today.served + "명 · 매출 " + GB.ui.won(s.today.sales) + (s.today.tips ? " · 팁 " + GB.ui.won(s.today.tips) : "") +
      (s.today.angry ? " · 화나서 감 " + s.today.angry : "") + (s.today.missed ? " · 자리 없어 감 " + s.today.missed : "");
  }

  // 누른 자리가 창고인가. 선반과 냉장고는 서 있으니, 바닥보다 조금 위를 눌러도 창고로 쳐요
  function inStorage(x, y) {
    var z = function (dy) { var a = (x - cam.ox) / (cam.tw / 2), b = (y + dy - cam.oy) / (cam.tw / 4); return zoneAt(Math.floor((a + b) / 2), Math.floor((b - a) / 2)); }, z0 = z(0);
    return z0 === "storage" || !z0 && [0.3, 0.6, 0.9].some(function (k) { return z(k * cam.tw) === "storage"; });
  }

  // 주문표 걸이 (영업 중 이것만 자주 다시 그려서 다른 버튼이 눌리는 걸 막지 않게). 급한 주문이 앞, 누르면 직접 만들어요
  // 직원이 만들기 시작한 주문은 그 주문표를 콕 집어 눌렀을 때만 넘겨받아요. 큰 단추와 "다음 주문"은 아무도 안 잡은 주문만 (사용자가 정함)
  // 첫 가게는 지점장이 혼자라 들어오는 대로 집어 가서, 기다리는 주문이 없을 때 큰 단추를 누르면 다음에 들어오는 주문을 맡아 둬요 (rt.want)
  function seize(t) {      // 직원이 만들던 것이면 자리를 비켜 받아요
    if (t.st !== "cook") return;
    var wk = t.by, list = wk && wk.cooking, i = list ? list.indexOf(t) : -1;
    if (i >= 0) list.splice(i, 1);
    if (wk && list && !list.length) { wk.plan = []; wk.path = []; wk.cooking = null; }
    GB.ui.toast((wk ? GB.ui.josa(wk.info.name, "이/가") : "직원이") + " 자리를 비켜 줬어요. 직접 만들어요!", 1300);
    t.by = null; t.t = 0;
  }
  function cook(t) {
    if (Date.now() - (rt.goT || 0) < 700) return; rt.goT = Date.now(); rt.want = false;      // 두 번 톡톡 눌러도 한 번만
    seize(t); t.st = "player"; rt.dirty = true; GB.sfx.play("tap"); GB.go(t.dish.kit === "night" ? "night" : "cook", { uid: t.id, dish: t.dish.id, name: t.dish.name });
  }
  function open4me(t) { return mineable(t) && t.st !== "cook"; }      // 아무도 안 잡은 주문(만들다 둔 내 것 포함)
  function wants() { return rt.want && GB.current === scene && !document.querySelector(".balloon"); }
  function mineable(t) { return !t.cancel && (t.st === "queue" || t.st === "player" || t.st === "cook"); }
  // 순서: 만들던 것 → 기다리는 주문(급한 순) → 직원이 만드는 중(덜 된 순) → 다 된 것
  function orderKey(t) { var r = t.guest.patience / t.guest.patienceMax; if (t.gift && t.st === "queue") return Math.min(r, 0.35); return t.st === "player" ? -1 : t.st === "queue" ? r : t.st === "cook" ? 2 + (t.t || 0) : 4 + r; }
  function liveOrders() { return rt.tickets.filter(function (t) { return t.st !== "done" && t.st !== "served" && !t.cancel; }).sort(function (a, b) { return orderKey(a) - orderKey(b); }); }
  function askNext() {      // 만들 주문이 없을 때 큰 단추: 다음 주문을 맡아 두고(한 번 더 누르면 취소) 까닭을 알려 줘요
    if (rt.t > LEN() && !rt.guests.some(function (g) { return g.state === "toSeat" || g.state === "reading"; })) rt.want = false; else rt.want = !rt.want;
    var c = liveOrders().filter(function (t) { return t.st === "cook"; })[0], ui = GB.ui;
    if (c) return (rt.want ? "다음에 들어오는 주문을 맡아 둘게요. " : "") + (c.by ? ui.josa(c.by.info.name, "이/가") + " 만드는 " : "지금 만드는 ") + ui.josa(c.dish.name, "을/를") + " 직접 하려면 위 주문표를 눌러요";
    if (rt.want) return "다음에 들어오는 주문을 맡아 둘게요. 들어오면 바로 시작해요";
    if (liveOrders().length) return "요리가 다 돼서 나르는 중이에요. 다음 주문이 오면 바로 만들 수 있어요";
    if (rt.guests.some(function (g) { return g.state === "toSeat" || g.state === "reading"; })) return "손님이 메뉴를 고르는 중이에요. 곧 주문이 들어와요";
    return rt.t > EVENING ? "오늘 주문은 다 끝났어요" : "아직 주문이 없어요. 주문이 들어오면 단추가 주황색이 돼요";
  }
  function fillOrders(rail) {
    var ui = GB.ui, f = GB.layout.safe();
    Object.keys(refs).forEach(function (k) { if (k[0] === "#") delete refs[k]; });
    var left = f.tlx + refs.plate.offsetWidth + 22, room = f.W - f.r - 58 * f.u - 20 - left, row = refs.row, tks = [];
    rail.style.left = left + "px";
    var live = liveOrders(), hot = live.filter(open4me)[0];
    if (!live.length) tks.push(ui.el("div", { class: "wait", text: rt.t > EVENING ? "남은 손님이 다 먹으면 끝나요" : "주문을 기다리는 중…" }));
    live.forEach(function (t) {
      var bar = ui.el("div", { class: "pbar-fill" }); refs["#" + t.id] = { el: bar, t: t };
      var who = t.st === "queue" ? "주문 대기" : t.st === "cook" ? (t.by ? t.by.info.name : "") + " 조리 중" : t.st === "player" ? "만들던 중" : t.burnt ? "조금 탔어요" : t.st === "ready" ? "다 됐어요" : "나르는 중";
      var b = ui.el("button", { type: "button", class: "tk " + t.st + (t === hot ? " hot" : "") + (t.gift ? " gift" : "") }, [dishImg(t.dish.id), ui.el("b", { text: t.dish.name }), t.gift && t.st !== "ready" && t.st !== "carry" ? ui.el("span", { class: "gf", text: GB.reg.X[t.guest.reg].name + "의 부탁" }) : t.req && t.st !== "ready" && t.st !== "carry" ? ui.el("span", { class: "rq", text: GB.cookAmt.label(t.req) }) : ui.el("span", { text: who }), ui.el("div", { class: "pbar" }, [bar])]);
      b.addEventListener("click", function () {
        if (!mineable(t)) { ui.toast(D.RACES[t.guest.race].name + " 손님 · " + t.dish.name + " · " + (t.cancel ? "손님이 가셨어요" : t.st === "served" || t.st === "done" ? "나갔어요" : "다 돼서 곧 나가요")); return; }
        cook(t);
      });
      tks.push(b);
    });
    row.fill(tks, room);      // 넘치면 좌우로 밀어서 봐요. 다시 채워도 보던 자리는 그대로 (js/slide.js)
    // 큰 단추: 가장 급한 주문을 바로
    refs.big.innerHTML = "";
    refs.big.appendChild(hot ? dishImg(hot.dish.id) : GB.icon("pan", 44)); refs.big.appendChild(ui.el("span", { text: hot && hot.st === "player" ? "이어서 조리" : !hot && rt.want ? "주문 기다려요" : "직접 조리" }));
    refs.big.classList.toggle("idle", !hot && !rt.want);      // 잠그지 않아요. 못 만들 때 누르면 까닭을 알려 줘요
  }
  function pantryBtn(low) { return GB.ui.button("창고 보기 · 배달 시키기", function () { GB.pantry.open(low ? "order" : "stock"); }, "small" + (low && !GB.cargo.busy() ? " primary" : "")); }
  function refreshCall() {
    if (!refs.call) return;
    var on = rt.callCd > 0;
    refs.call.className = "rb " + (on ? "" : "blue"); refs.call.querySelector("span:not(.ic)").textContent = on ? "쉬는 중" : "손 흔들기";
    if (on) refs.call.setAttribute("disabled", ""); else refs.call.removeAttribute("disabled");
  }
  function refreshSpeed() {
    if (!refs.pause) return;
    var ui = GB.ui, off = !rt.speed; refs.pause.innerHTML = ""; refs.pause.appendChild(GB.icon(off ? "play" : "pause", 28)); refs.pause.appendChild(ui.el("span", { text: off ? "계속" : "멈춤" })); refs.pause.classList.toggle("on", off);
    refs.spd.firstChild.textContent = (rt.speed || rt.lastSpeed || 1) + "배";
  }
  function refreshTop() {
    var s = GB.state.get(), m = rt.combo >= 2 ? "연속 " + rt.combo + "|팁 ×" + comboMult(rt.combo).toFixed(2).replace(/0$/, "") : "";
    if (refs.clock) { refs.clock.textContent = clockText().replace(/^\S+ /, ""); GB.dayClock.paint(refs.dial, rt.t / LEN()); }
    if (refs.cash && refs.cash.textContent !== GB.ui.won(s.cash)) refs.cash.textContent = GB.ui.won(s.cash);
    if (refs.combo && refs.combo.dataset.m !== m) { refs.combo.dataset.m = m; refs.combo.innerHTML = ""; if (m) { refs.combo.appendChild(document.createTextNode(m.split("|")[0])); refs.combo.appendChild(GB.ui.el("em", { text: m.split("|")[1] })); } }
  }
  function overlay() {
    var ui = GB.ui, s = GB.state.get();
    refs.plate = ui.el("button", { type: "button", class: "plate", onclick: function () { ui.toast(GB.dayClock.left(rt.t / LEN()) + " · " + statsText(), 3000); } }, [refs.dial = GB.dayClock.el(), ui.el("span", { text: GB.ch.dt() + (rt.late ? " 심야" : "") }), refs.clock = ui.el("span", { class: "ck", text: "6:00" }), refs.cash = ui.el("b", { text: ui.won(s.cash) })]);
    refs.combo = ui.el("div", { class: "combo" });
    refs.row = GB.slide.row(); refs.list = ui.el("div", { class: "rail" }, [refs.row.bar, refs.row.el]);
    refs.call = ui.rb("hand", "손 흔들기", function () {
      if (rt.callCd > 0) return;
      rt.callT = 15; rt.callCd = 30; snd("call"); ui.toast("지점장이 가게 앞에서 손을 흔들어요! 잠깐 동안 들어오는 사람 +6%p", 1500); refreshCall();
    }, "blue", 32);
    refs.big = ui.rb("pan", "직접 조리", function () { var t = liveOrders().filter(open4me)[0]; if (t) cook(t); else { GB.sfx.play("tap"); ui.toast(askNext(), 2600); rt.dirty = true; } }, "big or");      // 누른 순간의 주문으로
    refs.pause = ui.rb("pause", "멈춤", function () { if (rt.speed) { rt.lastSpeed = rt.speed; rt.speed = 0; } else rt.speed = rt.lastSpeed || 1; GB.sfx.play("tap"); refreshSpeed(); }, "mid");
    refs.spd = ui.el("button", { type: "button", class: "rb mid", "aria-label": "빠르기" }, [ui.el("b", { text: "1배" })]);
    refs.spd.addEventListener("click", function () { rt.speed = (rt.speed || rt.lastSpeed || 1) % 3 + 1; rt.lastSpeed = rt.speed; GB.sfx.play("tap"); refreshSpeed(); });
    ui.setOverlay([refs.plate, refs.combo, refs.list, ui.utils(true, GB.status.button(function () { return { doing: doings() }; })),
      ui.el("div", { class: "corner-l" }, [refs.call, ui.rb("tag", "가격", function () {
        ui.balloon({ title: "가격 바꾸기", content: ui.el("div", { class: "b-scroll" }, [priceEditor()]), buttons: [{ label: "다 했어요", cls: "primary" }] });
      }), ui.rb(GB.cargo.icon("box"), "창고", function () { GB.sfx.play("tap"); GB.pantry.open(); })]),
      ui.el("div", { class: "corner-r" }, [refs.pause, refs.spd, ui.rb("door", "마감", function () {
        var busy = rt.guests.filter(function (g) { return g.state !== "leaving" && !g.gone; }).length;
        ui.confirm("영업을 마칠까요?", busy ? "아직 가게에 손님이 " + busy + "명 있어요. 지금 닫으면 그 손님들은 돈을 안 내고 가요." : "지금 문을 닫고 오늘 보고를 들어요.", "닫기", endService);
      }, "mid"), refs.big])]);
    refreshTop(); refreshCall(); refreshSpeed(); fillOrders(refs.list);
  }

  // ── 가게 시간 한 걸음 (조리 화면에서도 느리게 불러요)
  function simulate(sdt) {
      if (rt.phase !== "open") {                 // 문 열기 전·후에도 거리에는 사람이 지나다님
        rt.ambientT -= sdt;
        if (rt.ambientT <= 0) { spawnWalker(false, true); rt.ambientT = 2.5 + Math.random() * 3; }
      } else if (sdt > 0) {
        rt.t += sdt;
        while (rt.spawnList.length && rt.spawnList[0].t <= rt.t) { var sp0 = rt.spawnList.shift(); spawnWalker(sp0.direct, false, sp0); }
        if (!show && GB.evt) GB.evt.tick(rt, sdt);
        if (rt.t > LEN()) {
          rt.ambientT -= sdt;
          if (rt.ambientT <= 0) { spawnWalker(false, true); rt.ambientT = 3 + Math.random() * 3; }
        }
        if (rt.callT > 0) rt.callT -= sdt;
        if (rt.callCd > 0) { rt.callCd -= sdt; if (rt.callCd <= 0) refreshCall(); }
        if (rt.t > LEN() && !rt.closingNote) { rt.closingNote = true; snd("last", 1, 1); GB.ui.toast((rt.late ? "새벽 2시" : "오후 10시") + ", 새 손님은 그만 받아요", 1500); rt.dirty = true; }
        if (rt.t > LEN() && !rt.guests.length && !rt.walkers.some(function (w) { return w.state === "toDoor"; })) endService();
      }
      if (sdt > 0) {
        if (!show) { GB.cargo.tick(sdt, truckH); rt.walkers.concat(rt.guests).forEach(function (w) { GB.cargo.dodge(w, sdt, SY + SHOP.rows); }); }
        rt.walkers.forEach(function (w) { updateWalker(w, sdt); });
        rt.walkers = rt.walkers.filter(function (w) { return !w.gone; });
        if (rt.phase !== "prep") {
          rt.guests.forEach(function (g) { updateGuest(g, sdt); });
          var before = rt.guests.length;
          rt.guests = rt.guests.filter(function (g) { return !g.gone; });
          if (before !== rt.guests.length) rt.dirty = true;
          rt.workers.forEach(function (wk) { updateWorker(wk, sdt); });
          rt.tickets = rt.tickets.filter(function (t) { return !(t.st === "done" || (t.st === "served" && t.guest.state !== "eating")); });
        }
        rt.floats.forEach(function (f) { f.t -= sdt; });
        rt.floats = rt.floats.filter(function (f) { return f.t > 0; });
      }
  }

  var refs = {};
  var scene = {
    title: "",
    assetGroup: "shop",
    enter: function (p) {
      GB.cookArt.preload();      // 조리 화면 그림을 미리
      var s = GB.state.get();
      setup();
      if (!rt || rt.day !== s.day || rt.shop !== s.shopStage) { rt = freshRuntime(); s.phase = "영업 준비"; if (s.today.eveDone || s.settledDay === s.day) { rt.phase = "done"; s.phase = "영업 끝"; } }      // 저녁을 마치고 껐다 켠 날
      var mn = GB.state.menu();
      if (mn.length && !GB.late.on() && (!s.sign || !mn.some(function (m) { return m.dish === s.sign; }))) s.sign = mn[0].dish;   // 입간판은 알아서 하나 적어 둠
      else if (rt.phase === "prep") rt.workers = makeWorkers();
      if (p && p.cancelCook) {
        var tc = rt.tickets.filter(function (x) { return x.id === p.cancelCook; })[0];
        if (tc && tc.st === "player") { tc.st = tc.cancel ? "done" : "queue"; rt.dirty = true; }
      }
      if (p && p.cooked) deliver(p.cooked.uid, p.cooked.stars);
      if (!show) GB.cargo.ready();
      GB.layout.refreshHud();
      this.panel();
    },
    panel: function () {
      var ui = GB.ui, s = GB.state.get(), R = GB.state.RULES;
      refs = {};
      if (!rt) return;
      if (!show && GB.evt && rt.phase === "done") setTimeout(function () { if (rt && rt.phase === "done") GB.evt.closed(rt); }, 500);      // 문 닫은 뒤 두리
      var nodes = [], app = document.getElementById("app"), now = rt.phase === "open";
      app.classList.toggle("shop-open", now);
      if (!now) ui.setOverlay([]);
      if (rt.phase === "prep" && GB.crew.closed()) {      // 지점장이 앓아누운 날: 가게를 못 열어요
        var bd = s.today.build && GB.ch2 && GB.ch2.INTER[s.today.build];
        nodes.push(ui.title(GB.ch.dt() + (bd ? " 공사하는 날" : " 쉬는 날")));
        nodes.push(ui.el("div", { class: "boss-note" + (bd ? "" : " warn") }, [ui.el("div", { class: "who", text: "지점장" }), ui.el("div", { text: bd ? "주인님, 오늘은 " + bd.name + " 공사 날이에요. 망치 소리가 요란하네요! 내일 새 가게로 문을 열어요." : "주인님… 몸이 안 움직여요. 오늘은 가게 문을 못 열겠어요. 푹 자고 내일 다시 열게요." })]));
        if (!bd) nodes.push(ui.text("피로가 100까지 쌓이면 다음 날 가게를 쉬어요. 쉬고 나면 피로가 많이 풀려요."));
        nodes.push(ui.el("div", { class: "spacer" }));
        nodes.push(ui.button(bd ? "공사 마치고 하루 끝내기" : "하루 푹 쉬기", function () { rt = null; GB.go("settle"); }, "primary"));
      } else if (rt.phase === "prep") {
        var f = forecast(), have = GB.state.plates(), shop = GB.state.shopping(f.expect);
        var ownerRole = s.ownerRole || "화구", staffN = GB.state.hiredList().length;
        nodes.push(ui.title(GB.ch.dt() + " 저녁 영업"));
        nodes.push(ui.el("div", { class: "boss-note" + (have < f.expect ? " warn" : "") }, [
          ui.el("div", { class: "who", text: "지점장" }),
          ui.el("div", { text: have < f.expect
            ? "주인님, 오늘 손님은 " + f.expect + "명쯤 올 것 같은데 지금 재료로는 " + have + "접시밖에 못 만들어요." + (shop.items.length ? " " + GB.ui.josa(shop.items.map(function (i) { return i.name + " " + i.n + "개"; }).join(", "), "이/가") + " 더 있으면 돼요." : "")
            : "주인님, 오늘 손님은 " + f.expect + "명쯤 올 것 같아요. 재료는 " + have + "접시 만들 만큼 있어요. 준비됐어요!" }),
          pantryBtn(have < f.expect),
        ]));
        if (GB.reg) nodes.push(GB.reg.prepNote()); if (GB.eve) nodes.push(GB.eve.prepNote()); if (GB.evt && !show) nodes.push(GB.evt.prepNote()); if (GB.sg && GB.sg.on()) nodes.push(ui.text("오늘은 SG씨가 구석에서 기타를 쳐 줘요."));
        nodes.push(ui.el("div", { class: "sec", text: "오늘 낼 수 있는 요리 (손님이 고르면 그때 만들어요)" }));
        nodes.push(ui.el("div", { class: "hold-tip" }, [GB.icon("hand", 24), ui.el("span", { text: "요리를 꾹 누르면 그림과 재료, 가격이 나와요" })]));
        nodes.push(menuChips());
        if (GB.state.menu().some(function (m) { return !GB.state.familiar(m.dish); }))
          nodes.push(ui.text("★ 붙은 요리는 손에 익어서 맡겨도 ★2 이상이에요. 영업 중 주문표를 눌러 직접 ★3을 " + R.familiarAt + "번 내면 익어요."));
        var C = GB.crew, off = C.team().filter(function (k) { return k !== "owner" && C.off(k); }), low = C.team().filter(function (k) { return C.tired(k) && off.indexOf(k) < 0; }), nm = function (a) { return a.map(function (k) { return D.STAFF[k].name; }).join("·"); };
        if (off.length || low.length) nodes.push(ui.text((off.length ? "😴 " + ui.josa(nm(off), "은/는") + " 오늘 쉬어요. " : "") + (low.length ? "😪 " + ui.josa(nm(low), "이/가") + " 많이 지쳐서 솜씨가 떨어져요." : "")));
        var sd = s.sign && D.DISH[s.sign];
        nodes.push(ui.text("🪧 입간판: " + (sd ? sd.name : "없음") + " · 지점장: " + ownerRole + (staffN ? " · 직원 " + staffN + "명" : "") + (s.fancySign ? " · 예쁜 입간판" : "")));
        nodes.push(ui.el("div", { class: "spacer" }));
        nodes.push(ui.el("div", { class: "sticky-bottom" }, [
          ui.button("영업 시작", function () {
            if (!GB.state.menu().some(function (m) { return GB.state.servings(D.DISH[m.dish]) > 0; })) {
              ui.confirm("재료가 하나도 없어요", "지점장: 지금은 만들 수 있는 요리가 없어요. 그래도 문을 열까요? 손님이 그냥 돌아가실 거예요.", "그래도 열기", start); return;
            }
            start();
          }, "primary"),
          ui.button("준비 바꾸기 (가격 · 입간판 · 자리)", setupBalloon, "small"),
        ]));
      } else if (rt.phase === "open") {
      } else {
        var L = s.today.late, paid = s.settledDay === s.day, why = paid ? null : GB.late.why(), lab = paid ? null : GB.research.why(), did = s.today.lab && s.today.lab.st === "done" ? s.today.lab : null, wait = !paid && !s.today.told && GB.reg && GB.reg.pending();      // 단골 이야기(하루에 하나)를 먼저 듣고, 그다음에 심야영업을 물어요
        nodes.push(ui.title(GB.ch.dt() + " " + (L ? "심야영업 끝" : "영업 끝")));
        nodes.push(ui.text("손님 " + s.today.served + "명 · 매출 " + ui.won(s.today.sales) + (s.today.tips ? " · 팁 " + ui.won(s.today.tips) : "")));
        if (L) nodes.push(ui.text("그중 심야: 손님 " + (L.served || 0) + "명 · 매출 " + ui.won(L.sales || 0) + (L.tips ? " · 팁 " + ui.won(L.tips) : "")));
        // 밤에 하는 일은 셋 중 하나만: 심야영업, 밤 실험(js/research/), 그냥 자기
        if (did && !wait) nodes.push(ui.el("div", { class: "boss-note" }, [ui.el("div", { class: "who", text: "밤 실험" }), ui.el("div", { text: did.ok ? ui.josa(D.DISH[did.id].name, "을/를") + " 찾았어요!" : "오늘 실험은 마쳤어요. 힌트는 실험 노트에 있어요." })]));
        else if ((why != null || lab != null) && !wait) nodes.push(ui.el("div", { class: "boss-note" }, [ui.el("div", { class: "who", text: "지점장" }),
          ui.el("div", { text: why && lab !== "" ? why : why === "" && lab === "" ? "오늘 밤은 뭘 할까요? 심야영업은 돈을 더 벌고, 밤 실험은 새 요리를 찾아요. 하나만 할 수 있고, 그냥 자면 피로가 풀려요." : lab === "" ? s.today.lab ? "하다 만 실험이 도마에 그대로 있어요." : "주방이 조용해졌네요. 남은 재료로 새 요리를 찾아볼까요? 하룻밤에 한 번만 할 수 있어요." : why === "" ? "밤손님이 기웃거려요. 오늘은 심야영업도 열어 볼까요? 돈은 더 벌지만 피로가 많이 쌓여요." : lab }),
          ui.el("div", { class: "night-pick" }, [why === "" ? ui.button("심야영업 정하기", function () { GB.late.choose(openLate); }, "small primary") : null, lab === "" ? ui.button(s.today.lab ? "실험 이어서 하기" : "밤 실험 하기", function () { GB.sfx.play("tap"); GB.go("research"); }, "small primary") : null].filter(Boolean))]));
        nodes.push(ui.text(wait ? ui.josa(GB.reg.X[wait].name, "이/가") + " 문 닫을 때 다시 들렀어요. 할 말이 있대요." : paid ? "오늘 보고는 들었어요. 장부에서 다음 날로 넘어가요." : "지점장이 오늘 보고를 준비했어요."));
        if (!wait && !paid) nodes.push(pantryBtn(GB.state.plates() < forecast().expect));
        nodes.push(ui.el("div", { class: "spacer" }));
        nodes.push(ui.button(wait ? ui.josa(GB.reg.X[wait].name, "과/와") + " 이야기하기" : paid ? "장부 다시 보기" : "지점장 보고 듣기", function () { if (wait) { s.today.told = true; if (GB.regUI.after("shop")) return; } rt = null; GB.go("settle"); }, "primary"));
      }
      ui.setPanel(nodes);
      if (now) overlay();
      GB.layout.refreshHud(); fit(cam.w, cam.h); GB.stage.requestDraw();
      rt.dirty = false;
    },
    leave: function () { document.getElementById("app").classList.remove("shop-open"); },
    resize: function (w, h) { fit(w, h); },
    zoom: function (k, x, y) {
      var z0 = cam.zoom; cam.zoom = Math.max(0.7, Math.min(2.6, cam.zoom * k));
      var r = cam.zoom / z0;
      cam.panX = (cam.panX - (x - cam.w / 2)) * r + (x - cam.w / 2);
      cam.panY = (cam.panY - (y - cam.h / 2)) * r + (y - cam.h / 2);
      fit(cam.w, cam.h, true);
    },
    // 자리 닦기: 걸레를 잡고 문지르는 동안은 화면이 안 밀려요 (stage.js)
    grab: function (x, y) { return !!(rt && GB.eve && GB.eve.grab(x, y, rt)); },
    rub: function (x, y) { if (rt) GB.eve.rub(x, y, rt); },
    drop: function (off) { if (rt) GB.eve.drop(off ? { dirtySeats: {} } : rt); },
    drag: function (dx, dy) {
      cam.panX = Math.max(-cam.w * cam.zoom, Math.min(cam.w * cam.zoom, cam.panX + dx));
      cam.panY = Math.max(-cam.h * cam.zoom, Math.min(cam.h * cam.zoom, cam.panY + dy));
      fit(cam.w, cam.h, true);
    },
    update: function (dt) {
      if (!rt) return false; if (GB.status.isOpen()) return true;      // 상태창을 보는 동안은 멈춤
      var sp = rt.phase === "open" ? rt.speed : 1, R = GB.state.RULES;
      if (GB.pantry.isOpen()) { sp *= rt.phase === "open" ? GB.state.get().relaxedCook ? R.cookFlowRelaxed : R.cookFlow : 1; GB.pantry.tick(dt); }      // 창고 창을 보는 동안은 천천히
      simulate(dt * sp);
      if (rt.phase === "open" && wants()) { var nx = liveOrders().filter(open4me)[0]; if (nx) { cook(nx); return true; } }
      if (GB.cookPark && rt.phase === "open" && sp > 0) { GB.cookPark.tick(dt); GB.nightPark.tick(); }   // 직접 만들다 둔 요리의 냄비도 계속 익어요
      // 조작 판: 바뀐 게 있으면 0.4초마다 다시. 시계·인내심 막대는 그때그때
      rt.panelT -= dt;
      if (rt.dirty && rt.panelT <= 0 && rt.phase === "open" && !GB.ui.pressing() && !(refs.row && refs.row.busy())) {      // 단추를 누르는 중에는 안 바꿔요 (폰에서 누른 단추가 사라지면 눌린 게 없던 일이 돼요)
        rt.panelT = 0.4; rt.dirty = false; if (refs.list) fillOrders(refs.list); else this.panel(); }
      if (rt.phase === "open") { refreshTop(); if (refs.row) refs.row.tick(dt); }
      Object.keys(refs).forEach(function (k) {
        if (k[0] !== "#" || !refs[k].t) return;
        var g = refs[k].t.guest, r = Math.max(0, g.patience / g.patienceMax);
        refs[k].el.style.width = Math.min(100, r * 100) + "%";
        refs[k].el.className = "pbar-fill " + (r > 0.5 ? "ok" : r > 0.25 ? "mid" : "low");
      });
      return true;
    },
    draw: function (ctx, w, h, t) {
      if (!rt) return;
      var A = GB.assets, s = GB.state.get(), gx, gy;
      ctx.fillStyle = "#2a3050"; ctx.fillRect(0, 0, w, h);
      var r3 = R3(), hasBg = r3;
      if (room3() && !r3) { GB.room.load(); return; }      // 방 그림이 오는 중: 옛 상자 그림이 번쩍이지 않게 잠깐 비워 둬요
      if (r3) GB.room.shell(ctx, iso(SX, SY), K3()); else hasBg = stationWall(ctx);
      // 1) 거리 바닥 (가게·건물 자리 빼고)
      if (!hasBg) for (gy = 1; gy < WORLD.rows; gy++) for (gx = 0; gx < WORLD.cols; gx++) {
        if (zoneAt(gx, gy) || inBuilding(gx, gy)) continue;
        streetFloor(ctx, gx, gy);
      }
      // 2) 가게 바닥 (bg_shop_room 그림이 있으면 그 그림)
      var room = A.load("bg_shop_room");
      if (r3) { /* 바닥과 뒷벽은 방 그림에 있어요 */ } else if (room.ok) {
        var ra = iso(SX, SY + SHOP.rows), rb = iso(SX + SHOP.cols, SY), rtop = iso(SX, SY).y - cam.tw * 1.7, rbot = iso(SX + SHOP.cols, SY + SHOP.rows).y;
        ctx.drawImage(room.img, ra.x, rtop, rb.x - ra.x, rbot - rtop);
      } else for (gy = SY; gy < SY + SHOP.rows; gy++) for (gx = SX; gx < SX + SHOP.cols; gx++) tile(ctx, gx, gy, floorColor(zoneAt(gx, gy), gx, gy), "rgba(0,0,0,.12)");
      // 3) 가게 뒤 이웃 건물 + 가게 바깥 높은 벽 두 면
      building(ctx, BUILDINGS[0]);
      var wallH = cam.tw * 1.7;
      if (!room.ok && !r3) {
        wallFace(ctx, { gx: SX, gy: SY + SHOP.rows }, { gx: SX, gy: SY }, wallH, "#e6d6b6");
        wallFace(ctx, { gx: SX, gy: SY }, { gx: SX + SHOP.cols, gy: SY }, wallH, "#f0e2c4");
        [SHOP.cols * 0.18, SHOP.cols * 0.77].forEach(function (x) {
          var c = up(iso(SX + x + 0.5, SY), wallH * 0.62);
          ctx.save(); ctx.fillStyle = "#16204a"; ctx.strokeStyle = "#a88b62"; ctx.lineWidth = Math.max(2, cam.tw * 0.06);
          ctx.beginPath(); ctx.ellipse(c.x, c.y, cam.tw * 0.32, cam.tw * 0.32, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#fff"; ctx.fillRect(c.x - 4, c.y - 6, 2, 2); ctx.fillRect(c.x + 6, c.y + 3, 2, 2); ctx.restore();
        });
      }
      if (r3) { var nm = at3.apply(null, Q.look.name); GB.room.sign(ctx, "은하 한 그릇", nm.x, nm.y, K3(), Q.look.nameSize || 33, 190); }
      // 4) 깊이 순서로: 가게 안(칸막이·가구·사람) → 오른쪽 이웃 → 거리(사람·입간판) → 길 건너 건물
      var inner = [], outer = [];
      var push = function (gx0, gy0, d, f) { (gy0 < SY + SHOP.rows - 0.3 && gx0 > SX - 0.6 && gx0 < SX + SHOP.cols && gy0 > SY - 0.6 ? inner : outer).push({ d: d, f: f }); };
      WALL_SEGS.forEach(function (seg) {
        if (seg.h <= 0) return;
        var d = seg.a.gx !== seg.b.gx ? Math.max(seg.a.gx, seg.b.gx) + seg.a.gy : seg.a.gx + Math.max(seg.a.gy, seg.b.gy);
        inner.push({ d: d + (r3 ? 0.01 : 0.02), f: function () { edgeWall(ctx, seg); } });
      });
      FURN.forEach(function (f) {
        if (r3 && f.id === "furn_chair") {      // 의자는 앉는 판과 등받이가 따로: 등받이가 앞쪽인 자리는 사람 다음에
          var w3 = SEATWAY[SEATS.filter(function (q) { return q.c.gx === f.gx && q.c.gy === f.gy; })[0].i], fr = w3 === "ne" || w3 === "nw";
          inner.push({ d: f.gx + f.gy + 0.5, f: function () { if (!fr) piece3(ctx, "furn_chairback_" + w3, f.gx, f.gy); piece3(ctx, "furn_chair_" + w3, f.gx, f.gy); } });
          if (fr) inner.push({ d: f.gx + f.gy + 0.7, f: function () { piece3(ctx, "furn_chairback_" + w3, f.gx, f.gy); } });
          return;
        }
        inner.push({ d: f.gx + f.gy + 0.5, f: function () { furniture(ctx, f); } });
      });
      if (r3) {
        Q.look.lamps.forEach(function (q) { outer.push({ d: SX + SY + q[0] + q[1], f: function () { var p = at3(q[0], q[1]); GB.room.piece(ctx, "prop_lamp", p.x, p.y, K3()); } }); });
        Q.look.pots.forEach(function (q) { outer.push({ d: SX + SY + q[0] + q[1], f: function () { var p = at3(q[0], q[1]); GB.room.piece(ctx, "prop_pots", p.x, p.y, K3()); } }); });
        Q.look.posts.forEach(function (q) { inner.push({ d: SX + SY + q[0] + q[1] - 0.45, f: function () { var p = at3(q[0], q[1]); GB.room.piece(ctx, q[2], p.x, p.y, K3()); } }); });
      }
      var sg = !show && rt.phase !== "prep" && GB.sg && GB.sg.on() && GB.sg.spot(Q.n);      // 기타 치는 SG (js/sg.js)
      if (sg) inner.push({ d: SX + SY + sg.x + sg.y + 0.6, f: function () { var p = at3(sg.x + 0.5, sg.y + 0.5); GB.sg.draw(ctx, p.x, p.y, cam.tw, t, sg.f); } });
      var tree = r3 && GB.xmas && GB.xmas.spot(Q.n);      // 크리스마스 트리 (js/xmas.js)
      if (tree) outer.push({ d: SX + SY + tree[0] + tree[1], f: function () { var p = at3(tree[0], tree[1]); GB.xmas.tree(ctx, p.x, p.y, K3(), t); } });
      // 상 위: 먹는 중인 요리와 손님이 먹고 간 그릇. 우리 쪽으로 앉은 자리(se, sw)는 탁자보다 앞이라 탁자 다음에
      var onTable = function (i, f) { var seat = SEATS[i]; inner.push({ d: seat.c.gx + seat.c.gy + (r3 && /^s/.test(SEATWAY[i]) ? 1.55 : 0.55), f: function () { var pl = plateAt(i); f(pl.x, pl.y); } }); };
      rt.guests.forEach(function (g) { if (g.state === "eating" && g.ticket && !g.path.length) onTable(g.seat.i, function (x, y) { GB.meal.dish(ctx, g.ticket.dish.id, x, y, cam.tw, GB.meal.part(g), t); }); });
      Object.keys(rt.dirtySeats).forEach(function (i) { onTable(i, function (x, y) { GB.meal.empty(ctx, rt.left[i] || "plate", x, y, cam.tw); }); });
      // 손님을 부르는 동안 할 일이 없으면 지점장이 가게 앞에 나가서 손을 흔들어요 (그림만. 일감이 오면 바로 주방)
      var out = rt.callT > 0 && GB.spr.ready("owner", "s") && rt.workers.filter(function (wk) { return wk.key === "owner" && !wk.path.length && !wk.cooking && !wk.carry; })[0];
      rt.workers.forEach(function (wk) {
        if (wk === out) return;
        push(wk.gx, wk.gy, wk.gx + wk.gy + 0.6, function () {
          var walking = wk.path.length > 0;
          var id = walking || wk.carry ? wk.info.walkId : wk.info.cookId;
          person(ctx, wk, id, { bob: walking ? -Math.abs(Math.sin(t * 10)) * 2 : 0, carry: wk.carry, label: wk.info.name, fill: "#e98a6a", t: t, cook: !!wk.cooking, wave: wk.role === "호객", mood: rt.combo >= 3 ? "happy" : null });
          if (wk.cooking && !walking) {
            var c = cellCenter(wk.gx, wk.gy), p = wk.cooking[0].t || 0;
            ctx.save(); ctx.globalAlpha = 0.6; ctx.fillStyle = "#fff";
            for (var i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(c.x + cam.tw * (GB.spr.ready(wk.key, "s") ? 0.42 : -0.5) + i * 6, c.y - cam.tw * 0.5 - ((t * 20 + i * 9) % 18), 3, 0, Math.PI * 2); ctx.fill(); }
            ctx.restore();
            if (show) return;      // 구경용에는 남은 시간 막대를 안 그려요
            ctx.save(); ctx.fillStyle = "rgba(20,20,40,.75)"; A.roundRect(ctx, c.x - cam.tw * 0.3, c.y - cam.tw * 1.0, cam.tw * 0.6, 7, 3.5); ctx.fill();
            ctx.fillStyle = "#ffd08a"; A.roundRect(ctx, c.x - cam.tw * 0.3, c.y - cam.tw * 1.0, Math.max(5, cam.tw * 0.6 * p), 7, 3.5); ctx.fill(); ctx.restore();
          }
          if (wk.role === "호객" && !walking && !GB.spr.ready(wk.key, "s")) {
            var cc = cellCenter(wk.gx, wk.gy);
            ctx.save(); ctx.font = GB.font(Math.max(14, cam.tw * 0.34)); ctx.textAlign = "center"; ctx.fillText(Math.sin(t * 10) > 0 ? "👋" : "🙌", cc.x + cam.tw * 0.3, cc.y - cam.tw * 0.8); ctx.restore();
          }
        });
      });
      if (rt.callT > 0) {
        var cs = SPOT.caller;
        outer.push({ d: cs.gx + cs.gy + 0.7, f: function () {
          var c = cellCenter(cs.gx, cs.gy);
          if (out) { shadow(ctx, c, 1); GB.spr.draw(ctx, "owner", "s", "v_se_" + Math.floor(t * 7) % 4, c.x, c.y + (R3() ? 0 : cam.tw * 0.08), cam.tw * GB.spr.SCALE); }
          else { ctx.save(); ctx.font = GB.font(Math.max(16, cam.tw * 0.4)); ctx.textAlign = "center"; ctx.fillText(Math.sin(t * 12) > 0 ? "👋" : "🙌", c.x, c.y - cam.tw * 0.9); ctx.restore(); }
          A.label(ctx, "어서 오세요!", c.x, c.y - cam.tw * 1.4, 12);
        } });
      }
      rt.guests.forEach(function (g) {
        var seated = (g.state === "reading" || g.state === "waiting" || g.state === "eating") && !g.path.length;
        push(g.gx, g.gy, g.gx + g.gy + 0.62, function () {
          var bob = g.path.length ? -Math.abs(Math.sin(t * 10 + g.uid)) * 3 : g.state === "eating" ? Math.sin(t * 8 + g.uid) * 1.5 : 0;
          person(ctx, g, g.id, { seated: seated, bob: bob, fill: D.RACES[g.race].color, label: D.RACES[g.race].name, t: t });
        });
      });
      rt.walkers.forEach(function (wk) {
        outer.push({ d: wk.gx + wk.gy + 0.6, f: function () {
          person(ctx, wk, wk.id, { bob: -Math.abs(Math.sin(t * 9 + wk.phase)) * 3, fill: shade(D.RACES[wk.race].color, wk.state === "toDoor" ? 0 : -0.3), label: D.RACES[wk.race].name, t: t, small: wk.small });
        } });
      });
      outer.push({ d: SIGN.gx + SIGN.gy + 0.5, f: function () {           // 입간판
        furniture(ctx, { id: s.fancySign ? "furn_signboard_fancy" : "furn_signboard", gx: SIGN.gx, gy: SIGN.gy, h: 1.1 });
        var sd = s.sign && D.DISH[s.sign], c = cellCenter(SIGN.gx, SIGN.gy);
        if (sd && r3) { var sp = at3(SIGN.gx - SX + 0.5, SIGN.gy - SY + 0.62, 0.72), wd = sd.name.split(" "), z3 = 24; wd.slice(0, 3).forEach(function (q, i) { GB.room.sign(ctx, q, sp.x, sp.y + (i - (Math.min(3, wd.length) - 1) / 2) * 25 * K3(), K3(), q.length > 4 ? 18 : z3, 74); }); }
        else if (sd) dishPic(ctx, sd.id, c.x, c.y - cam.tw * 0.62, cam.tw * 0.6);          // 오늘의 메뉴 그림
      } });
      var V3 = { K: K3(), at: cellCenter, t: t }; if (!show) GB.cargo.layers(ctx, V3).forEach(function (q) { push(q.gx, q.gy, q.d, q.f); });      // 배달 트럭, 짐 로봇, 짐 상자
      inner.sort(function (a, b) { return a.d - b.d; });
      inner.forEach(function (it) { it.f(); });
      building(ctx, BUILDINGS[1]);
      outer.sort(function (a, b) { return a.d - b.d; });
      outer.forEach(function (it) { it.f(); });
      building(ctx, BUILDINGS[2]); building(ctx, BUILDINGS[3]);
      if (R3() && Q.look.bld.prop_fountain) { var fo = Q.look.bld.prop_fountain, fq = iso(SX + fo[0], SY + fo[1]); GB.room.piece(ctx, "prop_fountain", fq.x, fq.y, K3()); }      // 광장 화분 분수
      if (!show) GB.cargo.air(ctx, V3);
      if (rt.late) {      // 심야: 거리는 어둡고 가게는 등불색
        ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = "#8c86cf"; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = "lighter";
        var mid = iso(SX + SHOP.cols / 2, SY + SHOP.rows / 2), glow = function (x, y, r, a) { var g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, "rgba(255,150,70," + a + ")"); g.addColorStop(1, "rgba(255,120,60,0)"); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
        glow(mid.x, mid.y, cam.tw * SHOP.cols * 0.62, 0.34 + 0.02 * Math.sin(t * 2.3)); if (r3) Q.look.lamps.forEach(function (q, i) { var p = at3(q[0], q[1], 1.5); glow(p.x, p.y, cam.tw * 2.1, 0.4 + 0.04 * Math.sin(t * 3 + i * 2)); }); ctx.restore();
        if (tree) { var tp = at3(tree[0], tree[1]); GB.xmas.lights(ctx, tp.x, tp.y, K3(), t, 0.6); }
      }
      // 5) 머리 위 말풍선 (맨 위)
      if (sg) { var sp3 = at3(sg.x + 0.5, sg.y + 0.5); GB.sg.notes(ctx, sp3.x, sp3.y, cam.tw, t, sg.f); }      // 가끔 떠오르는 음표. 말풍선보다 아래에
      var ords = [], says = [];
      rt.guests.forEach(function (g) {
        var seated = !g.path.length;
        if (g.bubble) says.push([g, seated]);
        if (g.state === "waiting" && g.ticket && (!show || show.order(g))) { var c = cellCenter(g.gx, g.gy); var bar = g.seat.kind === "bar"; ords.push({ bar: bar, x: c.x - (bar ? cam.tw * 0.42 : 0), y: c.y + (bar ? cam.tw * 0.2 : -cam.tw * 1.3 - 6), hx: c.x - (bar ? cam.tw * 0.08 : 0), hy: c.y - cam.tw * (bar ? 0.12 : 0.86), dish: g.ticket.dish.id, r: Math.max(0, g.patience / g.patienceMax), done: g.ticket.st === "ready" || g.ticket.st === "carry" }); }
        else if (g.state === "reading" && !g.bubble) bubble(ctx, g, "📖", { seated: true });
      });
      if (GB.reg) rt.guests.concat(rt.walkers).forEach(function (g) { if (g.reg) { var c = cellCenter(g.gx, g.gy); GB.regUI.tag(ctx, g.reg, c.x, c.y, cam.tw, g.state === "waiting" && g.seat.kind === "bar"); } });
      if (!show) GB.cargo.over(ctx, V3, truckH, lowStock());      // 창고 표시와 들어가는 재료
      dishBubbles(ctx, ords);
      var blocks = ords.map(function (q) { return { x: q.x, y: q.y, r: ORD_R() + 2 }; });      // 먹는 반응이 피할 것: 요리 동그라미, 말풍선, 물컵과 연기 느낌표
      says.concat(rt.walkers.filter(function (wk) { return wk.bubble; }).map(function (wk) { return [wk, false]; })).forEach(function (q) { var c = cellCenter(q[0].gx, q[0].gy), y = c.y - cam.tw * (q[1] ? 1.0 : 1.12), sz = sayFont(); ctx.font = GB.font(sz); var hw = ctx.measureText(q[0].bubble.text).width / 2 + 7; blocks.push({ x0: c.x - hw, x1: c.x + hw, y0: y - sz - 10, y1: y + 5 }); });
      if (GB.eve && rt.phase === "open" && !show) { blocks = blocks.concat(GB.eve._icons()); GB.eve.layRags(rt, cam.tw, plateAt, blocks); blocks = blocks.concat(GB.eve._rags()); GB.eve.drawRags(ctx, rt, cam.tw, t, plateAt); }      // 닦을 자리의 걸레
      var plates = rt.guests.filter(function (g) { return g.state === "eating" && g.ticket && !g.path.length; }).map(function (g) { var p = plateAt(g.seat.i); return { x: p.x, y: p.y - cam.tw * 0.06, r: cam.tw * 0.13 }; });      // 먹는 반응이 요리도 안 가리게
      GB.yum.draw(ctx, rt.guests, cellCenter, cam.tw, t, blocks.concat(plates), GB.eve && rt.phase === "open" ? GB.eve.under : null);
      if (GB.eve && rt.phase === "open" && !show) GB.eve.draw(ctx, rt, cellCenter, cam.tw, t, out);      // 연기와 느낌표, 물컵, 졸음
      says.forEach(function (q) { bubble(ctx, q[0], q[0].bubble.text, { seated: q[1] }); });
      rt.walkers.forEach(function (wk) { if (wk.bubble) bubble(ctx, wk, wk.bubble.text); });
      drawFloats(ctx, w, blocks);
      if (!show && GB.evt && rt.phase === "open") GB.evt.draw(ctx, w, h, t);      // 정전 어둠
    },
    tap: function (x, y) {
      if (!rt) return;
      if (!show && GB.evt && rt.phase === "open" && GB.evt.tap(x, y, rt)) return;      // 먹튀 붙잡기, 길 잃은 아이 달래기
      if (GB.eve && rt.phase === "open" && GB.eve.tap(x, y, rt)) return;      // 타기 전에 구하기, 물 채워 주기
      if (GB.cargo.hit(x, y)) { GB.sfx.play("tap"); GB.pantry.open(); return; }
      var all = rt.guests.map(function (g) { return { e: g, kind: "guest" }; })
        .concat(rt.workers.map(function (wk) { return { e: wk, kind: "worker" }; }))
        .concat(rt.walkers.map(function (wk) { return { e: wk, kind: "walker" }; }));
      var hit = null, bestD = 1e9;
      all.forEach(function (o) {
        var c = cellCenter(o.e.gx, o.e.gy);
        if (Math.abs(x - c.x) < cam.tw * 0.3 && y < c.y + cam.tw * 0.15 && y > c.y - cam.tw * 0.95) {
          var d = Math.abs(x - c.x) + Math.abs(y - (c.y - cam.tw * 0.4));
          if (d < bestD) { bestD = d; hit = o; }
        }
      });
      var ui = GB.ui;
      if (!hit) {
        var sc = cellCenter(SIGN.gx, SIGN.gy);
        if (rt.phase === "prep" && Math.abs(x - sc.x) < cam.tw * 0.4 && Math.abs(y - (sc.y - cam.tw * 0.3)) < cam.tw * 0.5) signBalloon();
        else if (inStorage(x, y)) { GB.sfx.play("tap"); GB.pantry.open(); }
        return;
      }
      if (hit.kind === "worker") {
        GB.sfx.play("tap"); GB.status.open(hit.e.key, { doing: doings() }); return;      // 사람을 누르면 상태창. 열어 보는 동안 가게는 멈춰요
      }
      if (hit.e.reg) { GB.regUI.who(hit.e); return; }
      if (hit.kind === "walker") { ui.toast("지나가는 " + D.RACES[hit.e.race].name + " · " + D.RACES[hit.e.race].likes); return; }
      var g = hit.e, R0 = D.RACES[g.race], P0 = D.PERSONA[g.persona];
      var st = { toSeat: "자리로 가는 중", reading: "메뉴 보는 중", waiting: "주문한 요리를 기다려요", eating: GB.yum.say(g), toilet: "화장실에 들렀어요", leaving: "돌아가는 중" }[g.state];
      ui.balloon({ title: R0.name + " 손님 " + P0.icon, dim: false,
        html: "<b>성격</b> " + P0.name + " · <b>입맛</b> " + R0.likes + "<br><b>지금</b> " + st +
          (g.ticket ? "<br><b>주문</b> " + g.ticket.dish.name + " " + GB.ui.won(g.ticket.price) + (g.ticket.req ? "<br><b>부탁</b> " + GB.cookAmt.label(g.ticket.req) : "") : "") +
          (g.state === "waiting" ? "<br><b>인내심</b> " + Math.round(Math.max(0, g.patience) / g.patienceMax * 100) + "%" : ""),
        buttons: [{ label: "닫기" }] });
    },
  };

  // 직접 만든 요리를 손님 앞으로
  function deliver(uid, stars, amt) {
    if (!rt) return;
    var t = rt.tickets.filter(function (x) { return x.id === uid; })[0];
    if (t) { t.st = t.cancel ? "done" : "ready"; t.stars = stars; t.amt = amt || null; t.readyBy = null; t.player = true; rt.dirty = true; }
    // 큰 조리도구면 기다리던 같은 주문까지 한 번에 나와요
    if (t) {
      var more = rt.tickets.filter(function (x) { return x !== t && x.st === "queue" && !x.cancel && x.dish === t.dish && GB.cookAmt.same(x.req, t.req); }).slice(0, Math.max(0, GB.shops.hands(t.dish.st) - 1));
      more.forEach(function (x) { x.st = "ready"; x.stars = stars; x.amt = t.amt; x.readyBy = null; x.player = true; });
      if (more.length) GB.ui.toast("기다리던 같은 주문까지 " + (more.length + 1) + "접시를 한 번에 냈어요!", 2000);
    }
    if (t && stars >= 3 && GB.state.addMastery(t.dish.id)) {
      var ss = GB.state.get(); if (!ss.today.newFamiliar) ss.today.newFamiliar = [];
      ss.today.newFamiliar.push(t.dish.name);
      GB.sfx.play("learn", 0.8); GB.ui.toast(GB.ui.josa(t.dish.name, "이/가") + " 손에 익었어요! 이제 맡겨도 ★2 이상이에요", 2600);
    }
  }
  // 조리 화면이 가게를 들여다보고 움직이는 창구
  if (!show) GB.shopApi = {
    len: LEN, seat: function (i) { return SEATS[i]; },      // 자리 닦기에서 써요
    open: function () { return !!rt && rt.phase === "open"; },
    running: function () { return !!rt && rt.phase === "open" && rt.speed > 0; },
    tick: function (sdt) { if (rt && rt.phase === "open") simulate(sdt); },
    clock: function () { return rt ? clockText() : ""; },
    progress: function () { return rt ? rt.t / LEN() : 0; },
    undecided: function () { return rt ? rt.guests.filter(function (g) { return !g.ticket && (g.state === "toSeat" || g.state === "reading"); }).length : 0; },      // 앉았는데 아직 안 시킨 손님
    doing: doings,
    refresh: function () { if (rt && GB.current === scene) { if (rt.phase === "open") rt.dirty = true; else scene.panel(); } },
    late: function () { return !!rt && !!rt.late; },      // 영업이 얼마나 지났나 0~1
    combo: function () { return rt ? rt.combo : 0; },
    ticket: function (id) { return rt ? rt.tickets.filter(function (x) { return x.id === id; })[0] || null : null; },
    tickets: function (all) {      // all: 직원이 만드는 중인 주문까지
      if (!rt) return [];
      return rt.tickets.filter(function (t) { return (t.st === "queue" || t.st === "player" || all && t.st === "cook") && !t.cancel; }).map(function (t) {
        return { id: t.id, by: t.st === "cook" && t.by ? t.by.info.name : "", dish: t.dish.id, name: t.dish.name, st: t.st, race: t.guest.race, req: t.req, gift: t.gift ? GB.reg.X[t.guest.reg].name : "", ratio: Math.max(0, t.guest.patience / t.guest.patienceMax) };
      });
    },
    take: function (id) { var t = GB.shopApi.ticket(id); if (!t || !mineable(t)) return null; seize(t); t.st = "player"; rt.dirty = true; return t; },
    giveBack: function (id) { var t = GB.shopApi.ticket(id); if (t && t.st === "player") { t.st = t.cancel ? "done" : "queue"; rt.dirty = true; } },
    drop: function (id) { var t = GB.shopApi.ticket(id); if (t && t.st === "player") { t.st = "done"; rt.dirty = true; } },
    deliver: deliver,
    // 요리 중 사건: 사장님을 부르는 사람(서빙 직원 먼저), 손이 남는 사람, 하던 요리 넘기기 (js/event/event.js, js/scenes/cook.js)
    caller: caller, freeHand: freeHand, handOff: handOff,
  };
  function idle(w) { return !w.cooking && !w.carry && !(w.plan && w.plan.some(function (p) { return !p.to; })); }
  function caller() {
    if (!rt || !rt.workers) return null; var L = rt.workers.filter(function (w) { return w.key !== "owner"; }), sv = L.filter(function (w) { return w.role === "서빙"; });
    var w = sv.filter(idle)[0] || sv[0] || L.filter(idle)[0] || L[0] || rt.workers[0]; return w ? { key: w.key, name: w.info.name } : null;
  }
  function freeHand(id) {      // 하던 주문을 이어 받을 수 있는 사람: 요리사 → 지점장 → 그 밖에 만들 수 있는 사람
    var t = GB.shopApi.ticket(id); if (!t || !rt.workers) return null;
    var L = rt.workers.filter(function (w) { return w.role !== "호객" && idle(w) && canCook(w, t.dish) && (t.dish.st !== "bar" || w.station || w.key === "owner"); });
    L.sort(function (a, b) { var k = function (w) { return w.info.role === "요리사" && w.key !== "owner" ? (w.station === t.dish.st ? 0 : 1) : w.key === "owner" ? 2 : 3; }; return k(a) - k(b); });
    return L[0] || null;
  }
  function handOff(id, head) {
    var t = GB.shopApi.ticket(id), wk = freeHand(id); if (!t || !wk || t.cancel) return null;
    wk.plan = []; wk.path = []; cookPlan(wk, [t], head); rt.dirty = true; return { key: wk.key, name: wk.info.name };
  }

  // 손님 사건(js/event/event.js)에 가게 도구를 빌려줘요
  if (!show && GB.evt) GB.evt.bind({ get rt() { return rt; }, get cam() { return cam; }, get SPOT() { return SPOT; }, get WORLD() { return WORLD; }, len: LEN, step: stepMove, path: path, leave: leave, rep: rep,
    finish: finishMeal, spawn: spawnWalker, snd: snd, cellCenter: cellCenter, raceMix: raceMix, pickRace: pickRace });
  // 자동 점검용 (화면에는 안 쓰임)
  if (!show) GB.forecast = forecast;
  scene._debug = { rt: function () { return rt; }, open: function () { openShop(); }, openLate: openLate, forecast: forecast, path: path, EVENING: EVENING, setup: setup, get SEATS() { return SEATS; }, get SPOT() { return SPOT; } };
  if (show) scene.show = {      // 문은 늘 열려 있고, 손님은 js/title-live.js 가 하나씩 보내요
    begin: function (late) { setup(); rt = freshRuntime(); rt.late = late; rt.phase = "open"; rt.hadStock = {}; rt.stats = { passers: 0, entered: 0 }; rt.k = 1; return rt; },
    step: simulate, spawn: spawnWalker, seats: function () { return SEATS.length; }, ready: function () { return R3(); },
    pan: function (x, y, w, h) { cam.panX = x; cam.panY = y; fit(w, h); },
  };
  return scene;
};
GB.scenes.shop = GB.makeShop();
