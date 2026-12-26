/* 손님 사건 — 날마다 사건, 1장 주말 행사, 종족 축제, 배고픈 아이 두리, 이동상인 팝업스토어
   기획서 '손님 이벤트' 절. 사용자(12-26 06:13): "2번 하면서 이동상인을 넣자"
   "가끔 이벤트로 이동상인이 와서 원정에서만 얻을 수 있는 재료들을 파는 것도 좋을 것 같아. 가끔 팝업스토어 형식으로 열어서 말이야. 가격은 살짝 나가는거지"

   하루에 정해지는 것 (s.today.ev, 하루 한 번만 정해요. 다시 열어도 안 바뀌어요)
   - am 아침 사건 (아침 소식에 떠요): tv 작은 방송인 · parcel 고향 소포 · insp 내일 위생 점검 예고
   - pm 영업 중 사건: group 단체 손님 · power 전력 흔들림 · kid 길 잃은 아이 · dash 먹튀 손님
   - pop 이동상인 팝업스토어: 정거장 복도(시장 옆)에 가판대. 원정에서만 나는 재료 ★3을 비교 값의 1.5배에, 저녁 영업 전까지
   - duri 배고픈 아이 두리 (1장, 한 주에 한 번): 문 닫은 뒤 한 그릇 대접할지
   이미 게임에 있어서 따로 안 만든 것: 까다로운 주문 = 재료 양 부탁(js/cook/amount.js), 재료 바닥남 = 품절과 배달 트럭(js/cargo.js), 2장 축제 둘의 손님·평판 두 배(js/chapter/ch2.js)
   주말 행사(1장 7·14·21·28일째): 광부의 날, 빛의 밤, 정거장 점검의 날, 빚 갚는 날
   종족 축제: 1장 소행성 소금 축제(크라그, 11일째). 기획서는 14일째인데 그날이 2주 주말 '빛의 밤'과 겹쳐서 11일째로 옮겼어요(우리가 정함)
     축제 날에는 그 종족이 좋아하는 시장 재료가 50% 비싸고, 그 종족 입맛에 딱 맞는 요리(축제 메뉴)를 팔면 평판이 한 번 더 올라요. 2장 바다 등불·꿀비 축제에도 똑같이
   저장: s.ev = { popLast, duri: { days, fed, met, pic }, tv: 마지막 날, plus: { 날: 더 올 손님 }, insp: 점검 날, kidN, dashN }
   값은 거의 모두 우리가 정한 것(사용자가 고른 것 아님): RULE 한 곳. 기획서에 있던 것: 아침 40%·영업 중 50%, 단체 6명, 전력 30초, 방송 3일 +3명, 위생 벌금 ₵50, 두리 1장 네 번 */
GB.evt = (function () {
  var RULE = {
    am: 0.4, pm: 0.5, from: 3, calm: 0.3,      // calm: 사건이 하나도 없는 평온한 날 (사용자 12-26 "이벤트 없이 평온한 날도 좀 넣어줘", 30%는 우리가 정함)
    pop: { from: 5, chance: 0.2, gap: 7, mul: 1.5, kinds: 3, n: [3, 5], rare: 0.25, rareN: [1, 2] },
    group: { n: 6, race: "krag", ask: 25, wait: 50, pat: 1.3, at: [0.2, 0.5] },
    power: { len: 30, rep: 2, at: [0.3, 0.65] },
    kid: { wait: 45, rep: 3, at: [0.2, 0.6], small: 0.68 },
    dash: { chance: 0.07, max: 1, run: 3.2 },
    tv: { plus: 3, days: 3, at: [0.25, 0.55] },
    insp: { ok: 1, rep: 3, fine: 50, at: [0.35, 0.65] },
    parcel: { n: 3, mor: 10 },
    duri: { n: 4, rep: 2, plus: 2, cash: 8, sat: 1.03 },
    fest: { price: 1.5, dish: 1, pre: 3 },
    week: { lumina: 1.8, fewer: 0.8, tips: 2, party: 4 },
  };
  // 축제: 1장 하나(우리가 정함), 2장 둘은 js/chapter/ch2.js 의 것. 시장에서 값이 오르는 재료(우리가 정함)
  var FEST1 = [{ cd: 11, race: "krag", name: "소행성 소금 축제" }];
  var FAV = { krag: ["ing_meat", "ing_oil"], lumina: ["ing_nebula_honey", "ing_ice_crystal"], maren: ["ing_star_rice", "ing_ice_crystal"], vespa: ["ing_nebula_honey", "ing_crystal_fruit"], terran: ["ing_star_rice"] };
  // 1장 주말 행사 (기획서 표)
  var WEEK = { 7: { k: "miner", name: "광부의 날", text: "크라그 손님이 짠 요리를 두 접시씩 시켜요" }, 14: { k: "light", name: "빛의 밤", text: "루미나 손님이 몰려와요" },
    21: { k: "check", name: "정거장 점검의 날", text: "손님은 적지만 정거장 관리 직원들이 팁을 두 배로 줘요" }, 28: { k: "party", name: "빚 갚는 날", text: "도크와 마지막 정산을 하고, 단골과 이웃이 축하하러 와요" } };
  var AM = ["tv", "parcel", "insp"], PM = ["group", "power", "kid", "dash"];
  var DESSERT = ["dish_moon_jelly", "dish_cloud_candy", "dish_crystal_tart", "dish_nebula_ice", "dish_nebula_toast", "dish_pollen_dumpling", "dish_salt_sherbet"];
  var TV = ["별빛 먹방의 코코", "우주 미식 탐방의 루루", "한 그릇 기행의 무무"];
  var H = null;      // 가게가 빌려주는 도구 (js/scenes/shop.js 가 bind)
  var D = GB.data;

  function S() { return GB.state.get(); }
  function E() { var s = S(); return s.ev = s.ev || { popLast: 0, duri: { days: [], fed: 0, met: 0 }, plus: {} }; }
  function cd(day) { return GB.ch.d(day); }
  function chN() { return GB.state.chN(); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(L) { return L[Math.floor(Math.random() * L.length)]; }
  function ui() { return GB.ui; }
  function J(a, b) { return GB.ui.josa(a, b); }
  function rname(r) { return D.RACES[r].name; }

  // ── 축제 ──
  function fest(day) {
    if (chN() === 2) return GB.ch2 ? GB.ch2.fest(day) : null;
    var c = cd(day); return FEST1.filter(function (f) { return f.cd === c; })[0] || null;
  }
  function soonFest() { var c = cd(), L = chN() === 2 && GB.ch2 ? GB.ch2.FEST : FEST1; return L.filter(function (f) { return f.cd - c > 0 && f.cd - c <= RULE.fest.pre; })[0] || null; }
  function week(day) { if (chN() !== 1) return null; var c = cd(day); return WEEK[c] || null; }
  // 축제 날 시장 값: 좋아하는 재료만 50% 올려요. 하루가 바뀌거나 불러올 때 다시 맞춰요
  function prices() {
    var f = fest(), up = f ? FAV[f.race] || [] : [];
    Object.keys(D.ING).forEach(function (id) { var g = D.ING[id]; if (!g.market) return; if (g.base0 == null) g.base0 = g.price; g.price = up.indexOf(id) >= 0 ? Math.ceil(g.base0 * RULE.fest.price) : g.base0; });
  }
  function base(id) { var g = D.ING[id]; return g.base0 != null ? g.base0 : g.price; }
  function favText(r) { return (FAV[r] || []).map(function (id) { return D.ING[id].name; }).join("·"); }

  // ── 하루에 한 번 정하기 ──
  function FORCE() { var L = (window.location && window.location.search) || "", e = /[?&]ev=([a-z]+)/.exec(L), p = /[?&]pop=1/.test(L); return { ev: e && e[1], pop: p, any: !!(e || p) }; }
  function today() {
    var s = S(), T = s.today; if (T.ev) return T.ev;
    var ev = { am: null, pm: null, pop: null, duri: false }, c = cd(), q = E(), f = fest(), wk = week();
    if (q.insp === s.day) ev.insp = true;
    if (chN() === 1) {      // 두리 (1장): 주마다 하루 (그 주 3~6일째 가운데)
      if (!q.duri.days || !q.duri.days.length) q.duri.days = [0, 1, 2, 3].map(function (w) { return w * 7 + 3 + Math.floor(Math.random() * 4); });
      ev.duri = q.duri.days.indexOf(c) >= 0 && !GB.crew.closed();
    }
    // 평온한 날: 아침 사건·영업 중 사건·이동상인 모두 없음 (점검 날, 두리 오는 날, 주말 행사·축제 날은 빼고)
    var force = FORCE();
    ev.calm = c >= RULE.from && !f && !wk && !ev.insp && !ev.duri && !GB.crew.closed() && !force.any && Math.random() < RULE.calm;
    if (c >= RULE.from && !f && !wk && !GB.crew.closed() && !ev.calm) {
      if (Math.random() < RULE.am) {
        var am = AM.filter(function (k) { return k !== "parcel" || GB.state.hiredList().length; }).filter(function (k) { return k !== "insp" || (!ev.insp && !week(s.day + 1) && !fest(s.day + 1) && cd(s.day + 1) <= 28); });
        ev.am = am.length ? pick(am) : null;
      }
      if (!ev.insp && Math.random() < RULE.pm) ev.pm = pick(PM);
    }
    // 이동상인: 정해진 날부터, 한동안 안 왔으면 꼭 (평온한 날이면 다음 날로)
    if (!ev.calm && c >= RULE.pop.from && !GB.crew.closed() && (s.day - (q.popLast || 0) >= RULE.pop.gap || Math.random() < RULE.pop.chance)) { ev.pop = stock(); q.popLast = s.day; }
    // 시험용 주소: ?pop=1 이동상인, ?ev=tv·parcel·insp(오늘 점검)·group·power·kid·dash
    if (force.pop && !GB.crew.closed()) { ev.pop = stock(); q.popLast = s.day; }
    if (force.ev) { if (AM.indexOf(force.ev) >= 0 && force.ev !== "insp") ev.am = force.ev; else if (force.ev === "insp") ev.insp = true; else if (PM.indexOf(force.ev) >= 0) ev.pm = force.ev; }
    if (ev.am === "insp") q.insp = s.day + 1;
    if (ev.am === "parcel") ev.parcel = parcel();
    if (ev.am === "tv") ev.tv = pick(TV);
    T.ev = ev; GB.state.save(); return ev;
  }

  // ── 이동상인 물건: 원정에서만 나는 재료 셋 (가끔 우두머리 재료 하나 더) ──
  function stock() {
    var s = S(), n = chN(), L = Object.keys(D.ING).filter(function (id) { var g = D.ING[id]; return g.where && !g.gearOnly && !/우두머리|보스/.test(g.where) && (g.ch || 1) <= n; });
    var R = Object.keys(D.ING).filter(function (id) { var g = D.ING[id]; return g.where && /우두머리|보스/.test(g.where) && (g.ch || 1) <= n && (n === 1 || g.ch === 2); });
    var out = [], w = L.map(function (id) { return { id: id, w: (s.seen[id] ? 1 : 2.2) * (D.ING[id].ch === n ? 1.4 : 1) }; });      // 아직 못 본 재료와 이번 장 재료를 조금 더 자주
    while (out.length < RULE.pop.kinds && w.length) { var sum = w.reduce(function (a, q) { return a + q.w; }, 0), x = Math.random() * sum, i = 0; for (; i < w.length - 1; i++) { x -= w[i].w; if (x < 0) break; } out.push(w.splice(i, 1)[0].id); }
    var items = out.map(function (id) { return { id: id, n: RULE.pop.n[0] + Math.floor(Math.random() * (RULE.pop.n[1] - RULE.pop.n[0] + 1)) }; });
    if (R.length && Math.random() < RULE.pop.rare) items.push({ id: pick(R), n: RULE.pop.rareN[0] + Math.floor(Math.random() * (RULE.pop.rareN[1] - RULE.pop.rareN[0] + 1)), rare: true });
    items.forEach(function (it) { it.price = Math.ceil(D.ING[it.id].price * RULE.pop.mul); it.left = it.n; });
    return { items: items, bought: 0 };
  }
  function pop() { var s = S(), ev = s.today && (s.today.ev || (s.phase === "낮" && !s.today.eveDone ? today() : null)); return ev && ev.pop && !s.today.eveDone && s.settledDay !== s.day ? ev.pop : null; }
  function popBuy(it, k) {
    var s = S(), cost = it.price * k; if (k <= 0 || k > it.left) return false; if (s.cash < cost) { ui().toast("돈이 모자라요"); return false; }
    GB.state.addCash(-cost); GB.state.addStock(it.id, k, 3); it.left -= k; s.today.ingredient += cost; s.today.ev.pop.bought += cost; s.today.popGot = (s.today.popGot || 0) + k;
    GB.sfx.play("coin"); GB.state.save(); return true;
  }

  // ── 고향 소포: 직원 하나의 고향 재료 (시장 재료 셋) + 사기 ──
  function parcel() {
    var s = S(), L = GB.state.hiredList(), k = pick(L), r = D.STAFF[k].race, fav = FAV[r] || FAV.terran, id = pick(fav);
    GB.state.addStock(id, RULE.parcel.n); var c = GB.crew.cond(k); c.mor = Math.min(100, c.mor + RULE.parcel.mor);
    return { k: k, id: id, n: RULE.parcel.n };
  }

  // ── 아침 소식 (js/scenes/day.js) ──
  function news(s, L) {
    var ev = today(), q = E(), c = cd(), f = fest(), sf = soonFest(), wk = week(), u = ui();
    if (chN() === 1 && sf) L.push("게시판: " + (sf.cd - c) + "일 뒤 " + sf.name + "! 그날은 " + rname(sf.race) + " 손님이 두 배로 와요. " + J(rname(sf.race), "이/가") + " 좋아하는 재료를 미리 사냥해 두세요.");
    if (f) L.push((chN() === 1 ? "오늘은 " + f.name + "! " + rname(f.race) + " 손님이 두 배로 오고 평판도 두 배로 올라요. " : "") + "축제라서 시장에서 " + favText(f.race) + " 값이 50% 올랐어요. " + rname(f.race) + " 입맛에 딱 맞는 요리를 팔면 평판이 한 번 더 올라요.");
    if (wk) L.push("오늘 저녁은 주말 행사 '" + wk.name + "'! " + wk.text + ".");
    if (ev.insp) L.push("오늘 저녁 위생 점검이 나와요. 점검원이 왔을 때 치우지 않은 자리가 " + (RULE.insp.ok ? RULE.insp.ok + "개 넘게" : "하나라도") + " 있으면 벌금 " + GB.ui.josa(u.won(RULE.insp.fine), "이에요/예요") + ". 걸레로 자리를 닦아 두세요.");
    if (ev.am === "insp") L.push("게시판: 내일 저녁 정거장 위생 점검이 나온대요. 통과하면 모든 종족 평판이 조금 오르고, 떨어지면 벌금 " + GB.ui.josa(u.won(RULE.insp.fine), "이에요/예요") + ".");
    if (ev.am === "tv" && ev.tv) L.push("음식 방송인 '" + ev.tv + "'이 오늘 저녁 우리 가게에 들른대요. 만족하고 가면 사흘 동안 손님이 하루 " + RULE.tv.plus + "명씩 더 와요.");
    if (ev.am === "parcel" && ev.parcel) { var p = ev.parcel; L.push(J(D.STAFF[p.k].name, "에게") + " 고향에서 소포가 왔어요! " + J(D.ING[p.id].name + " " + p.n + "개", "을/를") + " 가게에 나눠 줬고, " + J(D.STAFF[p.k].name, "은/는") + " 기분이 좋아 보여요."); }
    if (ev.pop) L.push("복도 시장 옆에 이동상인 팝업스토어가 열렸어요! 원정에서만 나는 재료를 ★3으로 팔아요. 값은 조금 비싸고, 저녁 영업 전까지만 있어요.");
    var plus = (q.plus && q.plus[s.day]) || 0, tvOn = q.tv && s.day <= q.tv;
    if (tvOn) L.push("방송을 보고 온 손님이 오늘도 " + RULE.tv.plus + "명쯤 더 올 거예요." + (q.tv > s.day ? " (" + (q.tv - s.day) + "일 더)" : " (오늘까지)"));
    if (plus) L.push("어제 두리 이야기를 들은 이웃이 오늘 " + plus + "명쯤 더 온대요.");
    if (chN() === 1 && c === 28 && q.duri.fed >= RULE.duri.n && !q.duri.pic) { q.duri.pic = s.day; L.push("두리가 하층 보호소 선생님과 함께 감사 인사를 왔어요. 보호소 아이들이 그린 우리 가게 그림을 벽에 걸었어요. 테란 손님이 조금 더 좋아해요."); }
    if (chN() === 2 && c === 1 && q.duri.fed >= RULE.duri.n) L.push("두리가 심부름 도우미로 왔어요! 이번 장에는 재료 배달비를 안 받아요.");
    if (ev.calm && !L.length) L.push(pick(["오늘은 게시판도 조용하고 별다른 소식이 없어요. 평온한 하루가 될 것 같아요.", "오늘은 정거장이 한산해요. 별일 없는 느긋한 하루예요.", "특별한 소식은 없어요. 오늘은 평소처럼 차분히 장사하면 돼요."]));
  }

  // ── 가게 문을 열 때 (js/scenes/shop.js openShop) ──
  function open(rt) {
    var s = S(), ev = today(), q = E(), LEN = H.len(), wk = week(), add = function (o) { rt.spawnList.push(o); };
    rt.ev = { log: [], dashLeft: ev.pm === "dash" ? RULE.dash.max : 0 };
    var extra = ((q.plus && q.plus[s.day]) || 0) + (q.tv && s.day <= q.tv ? RULE.tv.plus : 0) + (wk && wk.k === "party" ? RULE.week.party : 0), i;
    for (i = 0; i < extra; i++) add({ t: 8 + Math.random() * LEN * 0.65, direct: true });
    if (wk && wk.k === "check") rt.spawnList = rt.spawnList.filter(function (sp) { return sp.direct || Math.random() < RULE.week.fewer; });
    if (ev.am === "tv") add({ t: LEN * rnd(RULE.tv.at[0], RULE.tv.at[1]), direct: true, evt: "tv", race: H.pickRace(H.raceMix()) });
    if (ev.insp) add({ t: LEN * rnd(RULE.insp.at[0], RULE.insp.at[1]), direct: true, evt: "insp", race: "terran", who: "cus_terran_03" });
    if (ev.pm === "group") rt.ev.group = { t: LEN * rnd(RULE.group.at[0], RULE.group.at[1]), st: "wait" };
    if (ev.pm === "power") rt.ev.power = { t: LEN * rnd(RULE.power.at[0], RULE.power.at[1]), st: "wait", left: 0 };
    if (ev.pm === "kid") { var r = H.pickRace(H.raceMix()); add({ t: LEN * rnd(RULE.kid.at[0], RULE.kid.at[1]), direct: true, evt: "kid", race: r }); }
    rt.spawnList.sort(function (a, b) { return a.t - b.t; });
    if (ev.insp) once("오늘은 위생 점검 날이에요! 먹고 간 자리를 걸레로 닦아 두세요", 2600);
    else if (ev.am === "tv") once("오늘 저녁 음식 방송인이 와요. 맛있게 대접해 보세요", 2400);
    else if (wk) once("주말 행사 '" + wk.name + "'! " + wk.text, 2600);
  }
  function once(t, ms) { setTimeout(function () { ui().toast(t, ms); }, 1700); }
  function prepNote() {
    var ev = S().today.ev, wk = week(), f = fest(); if (!ev) return null; var L = [];
    if (ev.insp) L.push("오늘 저녁 위생 점검이 나와요. 먹고 간 자리를 닦아 두세요.");
    if (ev.am === "tv") L.push("오늘 음식 방송인이 와요. 맛있는 요리로 대접하면 사흘 동안 손님이 늘어요.");
    if (wk) L.push("주말 행사 '" + wk.name + "': " + wk.text + ".");
    if (f) L.push(f.name + " 날이에요. " + rname(f.race) + " 입맛 요리를 넉넉히 챙겨요.");
    return L.length ? ui().text(L.join(" ")) : null;
  }

  // ── 지나가는 사람에게 사건 표시 (shop.js spawnWalker 가 불러요) ──
  function walker(w, sp) {
    if (!sp || !sp.evt) return; w.evt = sp.evt; w.persona = "calm";
    if (sp.evt === "kid") { w.small = RULE.kid.small; w.kidT = 0; }
    if (sp.evt === "grp") w.grp = true;
    if (sp.evt === "lead") { w.grp = true; w.lead = true; }
  }
  // 손님이 되어 자리에 앉을 때 (arriveDoor 뒤)
  function seated(g, w) {
    if (w.grp) { g.grp = true; g.patience *= RULE.group.pat; g.patienceMax = g.patience; }
    if (w.evt === "tv") { g.evt = "tv"; g.bubble = { text: "📹 촬영해도 되죠?", t: 3 }; if (cooking()) GB.cookCall.say("사장님! 음식 방송인이 자리에 앉았어요. 맛있게 부탁드려요"); }
  }

  // ── 문 앞 (shop.js arriveDoor 맨 앞). 사건 손님이면 여기서 다루고 true ──
  function door(w, rt, seat) {
    var s = S(), u = ui();
    if (w.evt === "insp") {
      if (w.done) return true; w.done = true; if (cooking()) GB.cookCall.say("사장님! 위생 점검원이 오셨어요");
      var dirty = Object.keys(rt.dirtySeats).length, ok = dirty <= RULE.insp.ok;
      if (ok) { GB.ch.races().forEach(function (r) { H.rep(r, RULE.insp.rep); }); w.bubble = { text: "✔ 깨끗하네요! 통과", t: 3 }; H.snd("happy_terran", 0.9, 1); }
      else { GB.state.addCash(-RULE.insp.fine); s.today.evFine = (s.today.evFine || 0) + RULE.insp.fine; w.bubble = { text: "✘ 치울 자리가 " + dirty + "곳… 벌금이에요", t: 3.2 }; H.snd("sigh", 1, 1); }
      rt.ev.insp = ok ? "ok" : "fail"; u.toast(ok ? "위생 점검 통과! 모든 종족 평판이 조금 올랐어요" : "위생 점검에서 떨어졌어요. 벌금 " + GB.ui.josa(u.won(RULE.insp.fine), "을/를") + " 냈어요", 2200);
      out(w); return true;
    }
    if (w.evt === "kid") return true;      // 문 앞에서 울어요 (tick 이 다뤄요)
    if (w.lead && !w.ok) {
      if (!w.asked) { w.asked = true; w.askT = 0; w.bubble = { text: "광부 " + RULE.group.n + "명인데 자리 있어요?", t: RULE.group.ask }; rt.ev.group.st = "ask"; rt.ev.group.w = w; }
      return true;
    }
    if (w.grp && !seat) { if (!w.bubble) w.bubble = { text: "같이 앉게 기다릴게요", t: 2.5 }; return true; }      // 기다린 시간은 tick 이 재요
    return false;
  }
  function out(w) { w.state = "pass"; w.checked = true; w.path = [{ gx: H.SPOT.doorOut.gx, gy: w.lane }, { gx: w.dir > 0 ? H.WORLD.cols + 1 : -2, gy: w.lane }]; }

  // 단체 손님 받기 / 돌려보내기
  function groupAnswer(yes) {
    var rt = H.rt, G = rt && rt.ev && rt.ev.group; if (!G || G.st !== "ask") return; G.st = yes ? "in" : "no"; var w = G.w;
    if (G.box) { var b = G.box; G.box = null; b.close(); }
    if (!yes) { w.bubble = { text: "다음에 올게요!", t: 2 }; out(w); rt.ev.log.push("group-no"); return; }
    w.ok = true; w.bubble = { text: "와, 고마워요!", t: 2 }; rt.ev.log.push("group-yes");
    for (var i = 1; i < RULE.group.n; i++) rt.spawnList.push({ t: rt.t + 0.7 * i, direct: true, evt: "grp", race: RULE.group.race });
    rt.spawnList.sort(function (a, b) { return a.t - b.t; });
  }
  function groupAsk(rt) {
    var G = rt.ev.group, u = ui(); if (G.box || GB.currentName !== "shop" || document.querySelector(".balloon")) return;
    G.box = u.balloon({ title: "단체 손님이 왔어요", dim: false, closable: false, cls: "ev-ask",
      content: u.el("div", { class: "b-col" }, [u.el("div", { class: "place-text", text: "크라그 광부 " + RULE.group.n + "명이 한꺼번에 왔어요. 받으면 매출이 크게 늘지만, 자리를 오래 차지해서 다른 손님이 기다려요." })]),
      buttons: [{ label: "다음에 와 달라기", onClick: function () { G.box = null; groupAnswer(false); } }, { label: RULE.group.n + "명 받기", cls: "primary", onClick: function () { G.box = null; groupAnswer(true); } }] });
  }

  // ── 영업 중 한 걸음 (shop.js simulate) ──
  function tick(rt, dt) {
    if (!rt.ev) return; var s = S(), u = ui(), G = rt.ev.group, P = rt.ev.power;
    if (G && G.st === "wait" && rt.t >= G.t && rt.t < H.len() * 0.85) { G.st = "come"; H.spawn(true, false, { evt: "lead", race: RULE.group.race }); }
    if (G && G.st === "ask" && !G.called) { G.called = true; call("group"); }
    if (G && G.st === "ask") { G.w.askT += dt; groupAsk(rt); if (G.w.askT > RULE.group.ask) { if (G.box) { G.box.close(); G.box = null; } G.st = "ask"; groupAnswer(false); G.w.bubble = { text: "자리가 없나 보네…", t: 2 }; } }
    // 같이 온 광부가 너무 오래 기다리면 돌아가요
    rt.walkers.forEach(function (w) { if (w.grp && w.state === "toDoor" && !w.path.length && (!w.lead || w.ok) && (w.waitT = (w.waitT || 0) + dt) > RULE.group.wait) { w.grp = false; s.today.missed++; w.bubble = { text: "💦 너무 오래 걸리네", t: 2 }; out(w); } });
    if (P) {
      if (P.st === "wait" && rt.t >= P.t && rt.t < H.len()) { P.st = "on"; P.left = RULE.power.len; P.angry = s.today.angry; H.snd("sigh", 0.6, 1); if (cooking()) call("power"); else u.toast("⚡ 전력이 흔들려요! " + RULE.power.len + "초 동안 화구·화덕·냉각대가 멈춰요. 음료와 다 된 요리로 버텨요", 2800); rt.dirty = true; }
      else if (P.st === "on") {
        P.left -= dt;
        if (P.left <= 0) {
          P.st = "done"; var ok = s.today.angry === P.angry, races = {};
          if (ok) { rt.guests.forEach(function (g) { if (g.state !== "leaving" && !g.path.length) { g.bubble = { text: "👏 잘 버텼다!", t: 2.4 }; races[g.race] = 1; } }); Object.keys(races).forEach(function (r) { H.rep(r, RULE.power.rep); }); H.snd("happy_terran", 0.9, 1); }
          rt.ev.log.push(ok ? "power-ok" : "power-no"); u.toast(ok ? "불이 돌아왔어요! 잘 버텨서 손님들이 박수를 쳐 줘요" : "불이 돌아왔어요. 그새 화나서 나간 손님이 있었어요", 2200); rt.dirty = true;
        }
      }
    }
    // 길 잃은 아이: 문 앞에서 기다리다 보호자가 데려가요
    rt.walkers.forEach(function (w) {
      if (w.evt !== "kid") return;
      if (w.state === "toDoor" && !w.path.length) {
        if (!w.called) { w.called = true; call("kid", w); }
        w.kidT += dt; if (!w.bubble && !w.found) w.bubble = { text: pick(["😢 엄마…?", "😢 아빠 어디 있어요…", "😢 길을 잃었어요"]), t: 2.6 };
        if (w.found && w.kidT > w.found) { w.evt = "kidDone"; out(w); }
        else if (!w.found && w.kidT > RULE.kid.wait) { w.found = w.kidT + 1.5; w.bubble = { text: "엄마다!", t: 2 }; rt.ev.log.push("kid-self"); }
      }
    });
    // 먹튀: 문까지 달려가요
    rt.guests.forEach(function (g) {
      if (g.state !== "dash") return; g.dashT -= dt; g.bubble = g.bubble && g.bubble.t > 0 ? g.bubble : { text: "👣💨", t: 0.6 };
      if (H.step(g, dt, 2.7) || g.dashT <= 0) {
        g.state = "eating"; g.ran = true; rt.ev.log.push("dash-lost"); s.today.dashLost = (s.today.dashLost || 0) + g.ticket.price;
        g.ticket.st = "done";
        H.leave(g, null); H.snd("sigh", 0.9, 1); u.toast("앗, " + rname(g.race) + " 손님이 돈을 안 내고 가 버렸어요 (" + u.won(g.ticket.price) + ")", 1900);
      }
    });
  }

  // ── 누르기 (shop.js tap 맨 앞): 먹튀 붙잡기, 길 잃은 아이 달래기 ──
  function tap(x, y, rt) {
    if (!rt.ev) return false; var cam = H.cam, best = null, bd = 1e9, list = rt.guests.filter(function (g) { return g.state === "dash"; }).concat(rt.walkers.filter(function (w) { return w.evt === "kid" && w.state === "toDoor" && !w.found; }));
    list.forEach(function (e) { var c = H.cellCenter(e.gx, e.gy), k = e.small || 1; if (Math.abs(x - c.x) < cam.tw * 0.42 && y < c.y + cam.tw * 0.25 && y > c.y - cam.tw * (1.1 * k + 0.2)) { var d = Math.abs(x - c.x) + Math.abs(y - c.y); if (d < bd) { bd = d; best = e; } } });
    if (!best) return false;
    if (best.state === "dash") catchDash(best, rt); else kidHelp(best, rt); return true;
  }
  function catchDash(best, rt) {
    var u = ui(); if (best.state !== "dash") return false;
    best.dashed = "caught"; best.state = "eating"; best.path = []; rt.ev.log.push("dash-caught"); H.snd("tap", 1, 1); GB.cookKit && GB.cookKit.buzz && GB.cookKit.buzz(16);
    H.finish(best); best.bubble = { text: "😳 깜빡했어요, 죄송해요!", t: 2.4 }; u.toast("붙잡았어요! 접시 값을 받았어요", 1500); return true;
  }
  // 아이: 디저트 한 접시 (없으면 사탕)
  function kidHelp(best, rt) {
    var u = ui(); if (best.evt !== "kid" || best.found) return false;
    var d = DESSERT.map(function (id) { return D.DISH[id]; }).filter(function (x) { return x && GB.state.unlocked(x) && GB.state.servings(x) > 0; }).sort(function (a, b) { return a.cost - b.cost; })[0];
    if (d) GB.state.takeFor(d);
    best.found = best.kidT + 2.6; best.bubble = { text: d ? "🍮 " + d.name + "! 고맙습니다" : "🍬 고맙습니다!", t: 2.4 };
    H.rep(best.race, RULE.kid.rep); rt.ev.log.push("kid-ok"); rt.ev.kidDish = d ? d.name : null; H.snd("happy_" + best.race, 0.9, 1);
    u.toast((d ? J(d.name, "을/를") + " 내주고 " : "사탕을 주고 ") + "서빙이 보호자를 찾아 줬어요. " + rname(best.race) + " 평판이 올랐어요", 2200); return true;
  }

  // ── 요리 중 사건 (0.9.3): 직접 조리하는 동안 사건이 생기면 직원이 "사장님! 사장님!" 하고 불러요. 대답은 js/scenes/cook.js 의 풍선창 ──
  function cooking() { return GB.currentName === "cook" && GB.cookCall && GB.cookCall.on(); }
  function call(kind, who) { if (cooking()) GB.cookCall(kind, who); }
  // 부르는 말 (조리 화면에서 씀): who = 그 사건의 손님. 사장님 대답에 따라 do(true/false)
  function callInfo(kind, who) {
    var rt = H.rt; if (!rt || !rt.ev) return null; var G = rt.ev.group, P = rt.ev.power;
    if (kind === "group") return G && G.st === "ask" ? { line: "크라그 광부 " + RULE.group.n + "명이 한꺼번에 왔어요! 받을까요? 받으면 매출이 크게 늘지만 자리를 오래 차지해요.", yes: RULE.group.n + "명 받고 마저 조리", no: "돌려보내고 마저 조리", act: function (y) { groupAnswer(y); } } : null;
    if (kind === "power") return P && P.st === "on" ? { line: "전력이 흔들려요! " + Math.ceil(P.left) + "초 동안 화구·화덕·냉각대가 멈춰요. 음료랑 다 된 요리로 버텨 볼게요.", yes: "알겠어요, 마저 조리", act: function () {} } : null;
    if (kind === "kid") return who && who.evt === "kid" && !who.found ? { line: "문 앞에서 " + rname(who.race) + " 아이가 울고 있어요. 길을 잃었나 봐요. 디저트 하나 주고 보호자를 찾아 줄까요?", yes: "달래 주고 마저 조리", act: function () { kidHelp(who, rt); } } : null;
    if (kind === "dash") return who && who.state === "dash" ? { line: rname(who.race) + " 손님이 돈을 안 내고 문으로 가요! 붙잡을까요?", yes: "붙잡고 마저 조리", no: "그냥 두고 마저 조리", act: function (y) { if (y) catchDash(who, rt); } } : null;
    return null;
  }

  // ── 다 먹었을 때 (shop.js finishMeal 맨 앞): 먹튀면 true (돈은 아직) ──
  function dash(g, t) {
    var rt = H.rt; if (!rt.ev || !rt.ev.dashLeft || g.reg || g.evt || g.grp || g.again || g.dashed || rt.late) return false;
    if (Math.random() >= RULE.dash.chance) return false;
    rt.ev.dashLeft--; g.dashed = true; g.state = "dash"; g.dashT = RULE.dash.run; g.seatFree = true; g.bubble = { text: "👣 (슬금슬금…)", t: 1.2 };
    rt.dirtySeats[g.seat.i] = true; rt.left[g.seat.i] = GB.meal.kind(t.dish.id);      // 일어난 자리에는 빈 그릇이 남아요
    g.path = H.path({ gx: Math.round(g.gx), gy: Math.round(g.gy) }, H.SPOT.doorIn).concat([H.SPOT.doorOut]);
    H.snd("hurry", 1, 1); if (cooking()) { call("dash", g); return true; } if (!S().tips.dash) { S().tips.dash = true; ui().toast("발자국이 보이는 손님을 톡 누르면 붙잡을 수 있어요!", 2600); }
    return true;
  }
  // 만족도를 정한 뒤 (finishMeal): 축제 메뉴, 방송인
  function ate(g, t, band) {
    var rt = H.rt, s = S(), f = fest(), u = ui();
    if (f && f.race === g.race && t.taste === 2) { H.rep(g.race, RULE.fest.dish); s.today.festDish = (s.today.festDish || 0) + 1; }
    if (g.evt === "tv" && rt.ev) {
      var ok = band === "good", q = E(); rt.ev.tv = ok ? "ok" : "meh"; g.evt = "tvDone";
      if (ok) { q.tv = s.day + RULE.tv.days; H.snd("star3", 0.8, 1); u.toast("방송인이 아주 만족했어요! 내일부터 사흘 동안 손님이 늘어요", 2400); }
      return ok ? "📹 최고예요! 꼭 소개할게요" : "📹 음… 무난하네요";
    }
    return null;
  }
  function tipMul() { var wk = week(); return wk && wk.k === "check" && !(H.rt && H.rt.late) ? RULE.week.tips : 1; }
  function satMul(g) { var q = S().ev; return q && q.duri && q.duri.pic && g.race === "terran" ? RULE.duri.sat : 1; }
  function boost(r) { var wk = week(), f = chN() === 1 ? fest() : null; return (wk && wk.k === "light" && r === "lumina" ? RULE.week.lumina : 1) * (f && f.race === r ? 2 : 1); }
  function repMul(r) { var f = chN() === 1 ? fest() : null; return f && f.race === r ? 2 : 1; }
  // 광부의 날: 크라그 손님은 짠 요리를 한 접시 더
  function again(g) { var wk = week(), rt = H.rt; if (!wk || wk.k !== "miner" || g.race !== "krag" || rt.late || g.again) return null; return function (d) { return d.kind !== "drink" && !d.kit && d.taste.krag >= 2; }; }
  // 전력이 흔들리는 동안 화구·화덕·냉각대에 선 사람은 손을 멈춰요
  function frozen(wk) { var P = H.rt && H.rt.ev && H.rt.ev.power; return !!(P && P.st === "on" && wk.cooking && wk.cooking.length && wk.cooking[0].dish.st !== "bar"); }
  function dark() { var P = H.rt && H.rt.ev && H.rt.ev.power; return P && P.st === "on" ? P.left : 0; }
  function errand() { var q = S().ev; return chN() === 2 && q && q.duri && q.duri.fed >= RULE.duri.n; }

  // ── 문 닫은 뒤: 두리 (shop.js panel, 영업 끝) ──
  function closed(rt) {
    var s = S(), ev = s.today.ev; if (!ev || !ev.duri || s.today.duriAsked || rt.late || GB.currentName !== "shop" || document.querySelector(".balloon")) return;
    s.today.duriAsked = true; var q = E(), u = ui(), first = !q.duri.met; q.duri.met++;
    var d = GB.state.menu().map(function (m) { return D.DISH[m.dish]; }).filter(function (x) { return !x.kit && GB.state.servings(x) > 0; }).sort(function (a, b) { return a.cost - b.cost; })[0];
    var cost = d ? d.cost : RULE.duri.cash;
    u.balloon({ title: first ? "배고픈 아이가 왔어요" : "두리가 또 왔어요", closable: false, cls: "ev-ask",
      content: u.el("div", { class: "b-col" }, [u.el("div", { class: "place-text", text: first ? "문을 닫으려는데 하층에 산다는 테란 아이 두리가 쭈뼛쭈뼛 들어와요. 돈은 없는데 한 그릇만 먹어도 되냐고 물어요." : "두리가 문 앞에서 꾸벅 인사해요. 오늘도 한 그릇 먹어도 되냐고 조그맣게 물어요." }),
        u.el("div", { class: "facts" }, [u.el("span", {}, ["대접하면 ", u.el("b", { text: d ? d.name + " (재료 " + u.won(cost) + "어치)" : "주먹밥 값 " + u.won(cost) })])])]),
      buttons: [{ label: "오늘은 미안해", onClick: function () { s.today.duri = "no"; GB.state.save(); u.toast("두리가 고개를 꾸벅하고 돌아갔어요", 1600); } },
        { label: "한 그릇 대접하기", cls: "primary", onClick: function () {
          if (d) GB.state.takeFor(d); else { GB.state.addCash(-cost); s.today.ingredient += cost; }
          q.duri.fed++; s.today.duri = "yes"; s.rep.terran = Math.min(100, (s.rep.terran || 0) + RULE.duri.rep); q.plus[s.day + 1] = (q.plus[s.day + 1] || 0) + RULE.duri.plus;
          GB.sfx.play("happy_terran"); GB.state.save(); u.toast("두리가 싹싹 비우고 고맙다고 했어요", 1800);
        } }] });
  }

  // ── 지점장 보고 (js/scenes/settle.js) ──
  function report(T) {
    var L = [], ev = T.ev, u = ui(), q = E(), f = fest(), wk = week(); if (!ev) return L;
    if (T.festDish && f) L.push(f.name + " 메뉴가 " + T.festDish + "접시 나갔어요. " + rname(f.race) + " 손님들 평판이 쑥 올랐어요.");
    if (wk && wk.k === "check") L.push("정거장 관리 직원들이 팁을 두둑이 줬어요.");
    if (wk && wk.k === "miner" && (T.byRace.krag || 0)) L.push("광부의 날이라 크라그 손님들이 두 접시씩 먹고 갔어요.");
    if (ev.am === "tv") L.push(q.tv > T.evDay ? "방송인이 아주 만족했어요. 사흘 동안 손님이 하루 " + RULE.tv.plus + "명씩 더 올 거예요." : T.tvRes === "meh" ? "방송인은 무난하다고 하고 갔어요. 다음엔 입맛에 딱 맞는 요리로 대접해 봐요." : "방송인이 기다리다 그냥 갔나 봐요.");
    if (T.evIns === "ok") L.push("위생 점검을 통과했어요!"); else if (T.evIns === "fail") L.push("위생 점검에서 떨어져 벌금 " + GB.ui.josa(u.won(RULE.insp.fine), "을/를") + " 냈어요. 다음엔 먹고 간 자리를 바로 닦아요.");
    var lg = T.evLog || [];
    if (lg.indexOf("group-yes") >= 0) L.push("광부 " + RULE.group.n + "명 단체 손님을 받았어요. 왁자지껄했지만 매출이 쏠쏠했어요.");
    if (lg.indexOf("power-ok") >= 0) L.push("전기가 나갔을 때 잘 버텨서 손님들이 박수를 쳐 줬어요.");
    if (lg.indexOf("power-no") >= 0) L.push("전기가 나간 사이 기다리다 나간 손님이 있었어요. 그럴 땐 음료와 다 된 요리를 먼저 내요.");
    if (lg.indexOf("kid-ok") >= 0) L.push("길 잃은 아이를 달래서 보호자를 찾아 줬어요. 그 종족 손님들이 고마워해요.");
    if (lg.indexOf("dash-lost") >= 0) L.push("돈을 안 내고 간 손님이 있었어요 (" + u.won(T.dashLost || 0) + "). 발자국이 보이면 톡 눌러 붙잡아요.");
    else if (lg.indexOf("dash-caught") >= 0) L.push("몰래 나가려던 손님을 붙잡아서 접시 값을 받았어요.");
    if (T.duri === "yes") L.push("두리에게 한 그릇 대접했어요. 내일은 소문을 들은 이웃이 조금 더 올 거예요.");
    if (T.popGot) L.push("이동상인에게 ★3 재료 " + T.popGot + "개를 샀어요.");
    return L;
  }
  // 영업이 끝날 때 오늘 기록을 today 로 옮겨요 (보고에 써요)
  function end(rt) {
    var s = S(), T = s.today; if (!rt.ev || rt.late) return; T.evDay = s.day; T.evLog = rt.ev.log.slice(); if (rt.ev.insp) T.evIns = rt.ev.insp; if (rt.ev.tv) T.tvRes = rt.ev.tv;
    if (rt.ev.group && rt.ev.group.box) { rt.ev.group.box.close(); rt.ev.group.box = null; }
  }

  // ── 가게 화면 위 그림: 전력 흔들림 어둠 ──
  function draw(ctx, w, h, t) {
    var L = dark(); if (!L) return; var fl = Math.sin(t * 23) > 0.85 || (L > RULE.power.len - 1.2 && Math.sin(t * 40) > 0) ? 0.18 : 0.34;
    ctx.save(); ctx.fillStyle = "rgba(10,12,40," + fl + ")"; ctx.fillRect(0, 0, w, h);
    var tx = "⚡ 정전 " + Math.ceil(L) + "초", f = Math.max(18, Math.min(26, w * 0.03)); ctx.font = GB.font(f, 700); var tw = ctx.measureText(tx).width + 30, S0 = GB.layout.safe(), x = w / 2 - tw / 2, y = Math.max(S0.t, 8) + 56;
    ctx.fillStyle = "rgba(43,26,46,.9)"; GB.assets.roundRect(ctx, x, y, tw, f + 16, (f + 16) / 2); ctx.fill(); ctx.strokeStyle = "#ffd36b"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(tx, w / 2, y + (f + 16) / 2 + 1); ctx.restore();
  }

  // ── 이동상인 팝업스토어: 낮 배치도의 가판대(시장 옆 세로 복도)와 풍선창 가게 (js/scenes/day.js) ──
  var STALL = { k: "popup", x: 786, y: 88, w: 50, h: 128 };
  function stall() { return STALL; }
  function drawStall(c, t) {
    var P = pop(); if (!P) return; var r = STALL, x = r.x, y = r.y, w = r.w, h = r.h, S2 = GB.sart, cx = x + w / 2, bob = Math.sin(t * 2.2) * 1.2, i;
    c.save();
    c.fillStyle = "rgba(255,210,120,.28)"; c.beginPath(); c.ellipse(cx, y + h * 0.55, w * 0.95, h * 0.62, 0, 0, 7); c.fill();      // 은은한 불빛
    S2.box(c, x + 3, y + 34, w - 6, h - 40, 6, "#7d5236", 2.4);      // 수레 몸통
    S2.box(c, x + 6, y + 40, w - 12, h - 56, 4, "#f3dcb2", 1.6);
    P.items.slice(0, 4).forEach(function (it, k) { var iy = y + 54 + k * ((h - 72) / 3.2); S2.box(c, x + 9, iy - 11, w - 18, 22, 4, k % 2 ? "#cf9c62" : "#b98a5a", 1.4); if (GB.bart && GB.bart.ing) GB.bart.ing(c, it.id, cx, iy, 20); });
    [0, 1].forEach(function (k) { S2.line(c, [[x + 4 + k * (w - 8), y + 30], [x + 4 + k * (w - 8), y + 8]], 2.4, "#5b3a26"); });      // 기둥
    var n = 5, aw = w + 10, ax = x - 5;      // 줄무늬 차양
    for (i = 0; i < n; i++) { c.beginPath(); c.moveTo(ax + aw * i / n, y + 4); c.lineTo(ax + aw * (i + 1) / n, y + 4); c.lineTo(ax + aw * (i + 1) / n, y + 20); c.quadraticCurveTo(ax + aw * (i + 0.5) / n, y + 27, ax + aw * i / n, y + 20); c.closePath(); c.fillStyle = i % 2 ? "#fff1d8" : "#e0703f"; c.fill(); c.lineWidth = 1.6; c.strokeStyle = "#5b3a26"; c.stroke(); }
    c.translate(cx, y - 8 + bob); S2.box(c, -26, -11, 52, 22, 8, "#ffcf5a", 2.2, "#7a3a0e");      // 팝업 간판
    c.font = GB.font(13, 700); c.fillStyle = "#3a2010"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("팝업", 0, 1);
    var tw = (t * 1.3) % 1; c.globalAlpha = 1 - tw; c.fillStyle = "#fff"; c.beginPath(); c.arc(22, -12 - tw * 10, 2.2, 0, 7); c.fill();
    c.restore();
  }
  function popOpen(spot, onClose) {
    var P = pop(), u = ui(); if (!P) return null;
    var s = S(), want = {}, list = u.el("div", { class: "pop-list" }), foot = u.el("div", { class: "pop-foot" });
    function pic(id) { var cv = u.el("canvas", { width: 84, height: 84, class: "mk-pic" }), c = cv.getContext("2d"), go = function () { c.clearRect(0, 0, 84, 84); if (GB.bart && GB.bart.ing) GB.bart.ing(c, id, 42, 42, 76); }; go(); setTimeout(go, 350); setTimeout(go, 1200); return cv; }
    function where(id) { return D.ING[id].where.replace(/ (우두머리|보스)$/, ""); }
    function total() { return P.items.reduce(function (a, it) { return a + (want[it.id] || 0) * it.price; }, 0); }
    function paint() {
      while (list.firstChild) list.removeChild(list.firstChild); while (foot.firstChild) foot.removeChild(foot.firstChild);
      P.items.forEach(function (it) {
        var n = want[it.id] || 0, g = D.ING[it.id], have = s.stock[it.id] || 0;
        var minus = u.button("−", function () { if (n > 0) { want[it.id] = n - 1; GB.sfx.play("tap"); paint(); } }, "small step"), plus = u.button("+", function () { if (n < it.left) { want[it.id] = n + 1; GB.sfx.play("tap"); paint(); } else u.toast("남은 게 그것뿐이래요"); }, "small step");
        list.appendChild(u.el("div", { class: "pop-row" + (it.rare ? " rare" : "") + (it.left ? "" : " gone") }, [pic(it.id),
          u.el("div", { class: "grow" }, [u.el("b", { text: g.name + " ★3" + (it.rare ? " · 귀한 것" : "") }), u.el("span", { class: "pop-sub", text: where(it.id) + "에서 나요 · 하나 " + u.won(it.price) + " · 남은 " + it.left + "개 · 창고 " + have + "개" })]),
          it.left ? u.el("div", { class: "pop-step" }, [minus, u.el("b", { class: "pop-n", text: String(n) }), plus]) : u.el("b", { class: "pop-out", text: "다 팔림" })]));
      });
      var sum = total();
      foot.appendChild(u.el("span", { class: "grow", text: "가진 돈 " + u.won(s.cash) }));
      foot.appendChild(u.button(sum ? u.won(sum) + "에 사기" : "고르면 살 수 있어요", function () {
        if (!sum) return; if (s.cash < sum) { u.toast("돈이 모자라요"); return; }
        var got = []; P.items.forEach(function (it) { var k = want[it.id] || 0; if (k && popBuy(it, k)) got.push(D.ING[it.id].name + " " + k + "개"); });
        want = {}; if (got.length) u.toast(J(got.join(", "), "을/를") + " 샀어요! ★3 재료라 요리 값을 더 받아요", 2400);
        paint(); GB.layout.refreshHud();
      }, sum ? "primary" : ""));
    }
    paint();
    return u.balloon({ cls: "cream pop-shop", title: "이동상인 팝업스토어", spot: spot, noBar: true, buttons: [], onClose: onClose,
      content: u.el("div", { class: "b-col" }, [u.el("div", { class: "place-text", text: "망토를 두른 상인이 수레를 펼쳐 놨어요. “먼 원정지에서 갓 잡아 온 거예요. 오늘 저녁 전까지만 있어요!”" }), list, foot]) });
  }

  return { RULE: RULE, stall: stall, drawStall: drawStall, popOpen: popOpen, FEST1: FEST1, WEEK: WEEK, bind: function (h) { H = h; }, today: today, prices: prices, base: base, fest: fest, week: week, news: news, open: open, prepNote: prepNote, walker: walker, seated: seated,
    door: door, tick: tick, tap: tap, dash: dash, ate: ate, tipMul: tipMul, satMul: satMul, boost: boost, repMul: repMul, again: again, frozen: frozen, dark: dark, errand: errand, closed: closed, report: report, end: end, draw: draw,
    pop: pop, popBuy: popBuy, groupAnswer: groupAnswer, callInfo: callInfo, kidHelp: kidHelp, catchDash: catchDash, _stock: stock, _H: function () { return H; } };
})();
