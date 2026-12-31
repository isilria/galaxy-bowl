/* 게임 상태 — 수치는 기획서 '수치 표 (1장 빚 갚기)' 기준 */
GB.state = (function () {
  var RULES = {
    startCash: 200,
    familiarAt: 3,             // 직접 ★3으로 이만큼 만들면 '익숙한 요리' (맡겨도 ★2 이상)
    // debtTotal(빚·계약금), dueDays, duePay, lastDay, maxLv 는 장마다 달라요 (아래 CH, getter)
    openGuests: 3,             // 이사한 날 저녁에 구경 오는 손님 (임대료·이사 비용은 shops.js)
    wageCookWeek: 450,
    wageServerWeek: 320,
    fuelExpedition: 40,        // 소행성대부터 (배관구역은 걸어가니 공짜)
    bagSize: 12,               // 원정 가방 칸
    ingPrice: { 1: 0.8, 2: 1, 3: 1.3 },   // 사냥 재료 품질 배율 (기획서 수치 표): 요리 값에 곱해요
    roomHeal: 0.3, roomHealLumina: 0.5,   // 방이 끝날 때 잃은 체력 회복
    priceMin: 0.7, priceMax: 1.3,   // 기준가에서 위아래 30%
    tipRate: 0.2,              // 입맛이 맞을 때 팁 20%
    reqTip: 0.12,              // 부탁한 양을 맞추면 붙는 팁
    handTip: 0.15,             // 직접 ★3으로 만든 요리에 붙는 손맛 팁 (연속 배수도 같이)
    comboMax: 10,              // 연속 서빙: 연속마다 팁 +5%, 10연속에 1.5배까지
    cookFlow: 0.3,             // 직접 조리 중 가게 시간 (느긋하게면 cookFlowRelaxed)
    cookFlowRelaxed: 0.2,
    baseGuests: 7, guestsPerDay: 0.35, repBonusMax: 6,
    walkInRate: 0.05,          // 지나가는 사람 중 들어오는 비율
    signBonus: 0.03,           // 입간판에 적은 요리를 좋아하는 종족 +3%p
    signOrder: [0, 0.18, 0.25],   // 입간판에 적은 요리를 먼저 보고 시키는 손님 (입맛 0 · 1 · 2)
    fancySignBonus: 0.03,      // 예쁜 입간판 +3%p
    fancySignCost: 300,
    callBonus: 0.06,           // 직접 호객 +6%p
    flyerCost: 40, flyerGuests: 2,
    // ── 4단계: 한 주 돌리기 ──
    lateFee: 200,              // (0.8.52까지) 연체: 한 번은 봐주고 다음 갚는 날에 ₵200. 그때 붙은 저장의 연체료는 그대로 받아요
    lateRate: 0.025, lateKeep: 300,   // 0.8.53 연체 이자 (사용자 12-26 "영업은 계속 하되 연체로 돈을 더 내는거지"): 못 갚은 원금에 밤마다 2.5%(12-26 사용자 "이율을 조금만 올려줘"로 2%에서 올림, 1장·2장 같음). 모자란 날에는 도크가 장사 밑천 ₵300만 남기고 가져가요. 숫자는 우리가 정함
    loanGet: 1000, loanBack: 1200,          // 도크의 급전 (1장에서 한 번)
    gearSell: 0.65,            // 장비를 되팔 때 받는 돈 (산 값의 65%, 12-25 사용자)
    bagPlus: 2, bagMax: 24, bagCosts: [80, 100, 130, 160, 200, 250],   // 가방 넓히기: 2칸씩 24칸까지 (사용자 12-26). 값은 14·16·18·20·22·24칸이 될 때, 우리가 정함. 0.8.52까지는 한 번에 12 → 16칸(₵150)
    fat: { evening: 10, trip: 15, night: -15, rest: -40, off: -10, fell: 20, tired: 70, late: 20 },   // 피로 (late: 심야에 선 사람. 그날 밤 회복도 없어요)
    mor: { start: 60, work: -1, tips: { 0: -2, 0.1: 1, 0.2: 3 }, praise: 5, meal: [1, 4, 8], tired: -5, low: 30, high: 80 },   // 사기
  };

  /* 장마다 다른 규칙. 날짜는 1장부터 이어서 세요 (2장 = 29~56일). off = 그 장 첫날 앞까지의 날 수
     2장: 28일째(=56일) 정산 때 정식 입점 계약금 ₵15,000. 중간에 내는 날은 없어요. 첫날 확장 공사 ₵6,000 (사용자 12-26 "좋아, 그대로")
     2장 숫자 가운데 계약금 말고는 우리가 정한 것 (기획서 '2장: 광장 입점 심사') */
  var CH = {
    1: { debtTotal: 11000, dueDays: [7, 14, 21], duePay: { 7: 400, 14: 800, 21: 800 }, lastDay: 28, maxLv: 10, off: 0 },      // 1장: 첫 주는 작은 가게라 반만
    2: { debtTotal: 15000, dueDays: [], duePay: {}, lastDay: 56, maxLv: 20, off: 28, fix: 6000, newRep: 30 },
  };
  function chN() { return s && s.ch === 2 ? 2 : 1; }
  ["debtTotal", "dueDays", "duePay", "lastDay", "maxLv"].forEach(function (k) { Object.defineProperty(RULES, k, { enumerable: true, get: function () { return CH[chN()][k]; } }); });
  function races(n) { return (n || chN()) >= 2 ? ["terran", "krag", "lumina", "maren", "vespa"] : ["terran", "krag", "lumina"]; }
  function zeroes() { var o = {}; races(2).forEach(function (r) { o[r] = 0; }); return o; }

  function freshToday() {
    return { gear: 0, items: 0, sales: 0, tips: 0, served: 0, angry: 0, missed: 0, noFood: 0, soldOut: [], ingredient: 0, fuel: 0, ads: 0, facility: 0,
             dayAction: null, loot: [], reviews: [], repDelta: zeroes(), byRace: zeroes(),
             dishCount: {}, huntDishes: 0, passers: 0, entered: 0, lowStars: 0, newFamiliar: [], bestCombo: 0 };
  }

  function freshStaff() {
    var o = {}; Object.keys(GB.data.STAFF).forEach(function (k) { if (k !== "owner") o[k] = { hired: false, role: k === "rock" ? "화덕" : GB.data.STAFF[k].role === "서빙" ? "서빙" : "화구" }; }); return o;
  }
  var PARTY = ["owner", "nari", "rock", "ciel", "haerang", "wingka"];      // 0.9.4 해랑·윙카도 원정에 (2장 직원)
  function freshParty() {
    var p = {}; PARTY.forEach(function (k) { p[k] = { lv: 1, xp: 0, traits: {} }; }); return p;
  }
  function fresh() {
    return {
      day: 1,
      phase: "낮",           // 낮 | 저녁 | 정산
      cash: RULES.startCash,
      repaid: 0,
      // 처음 창고: 기본 요리 몇 접시 나올 만큼
      stock: { ing_star_rice: 8, ing_float_egg: 4, ing_tube_milk: 4, ing_oil: 3 },
      seen: {},              // 한 번이라도 얻은 재료 (사냥 재료 요리 열림)
      prices: {},            // 요리별 가격 배율 (처음 한 번 정하면 계속 유지, 없으면 기준가 1.0)
      known: [],             // 지점장이 "오늘부터 낼 수 있어요" 하고 알려 준 요리
      staff: freshStaff(),   // hiredDay = 고용한 날 (첫 주 주급은 일한 날만큼)
      cond: {},              // 피로·사기 { 이름: { fat, mor, tips } } (처음 볼 때 만들어요)
      tipShare: 0.1,         // 직원과 나눌 팁 (0 / 0.1 / 0.2)
      lates: 0, lateFee: 0, overdue: 0,  // 연체한 횟수, 쌓인 연체 이자(예전 연체료 포함), 기한이 지난 원금
      loan: null,            // 급전 { day: 갚을 날, amt }
      hist: [],              // 날마다 장부 한 줄
      gear: [],              // 가진 장비 [{ u: 번호, id, lv, on: 입은 사람 }]
      items: {},             // 물약·도구 { id: {1:n, 2:n, 3:n} }
      bag: 0,                // 가방 넓히기 (더해진 칸)
      ship: null,            // 오는 중인 재료 배달 { it: {재료: 개수}, left: 남은 가게 초 } (js/cargo.js)
      cocktails: {},         // 내 맘대로 섞다가 찾은 칵테일 { id: 1 }
      did: {},               // 해 본 것 (지점장 안내가 새 기능을 한 번씩 알려 줘요)
      rep: { terran: 50, krag: 50, lumina: 50, maren: 30, vespa: 30 },   // 종족별 평판 0~100 (마렌·베스파는 2장에 처음 만나요)
      ch: 1,                 // 몇 장인지. 2장으로 넘어가면 1장 기록은 ch1 에 (js/chapter/ch.js)
      ch1: null,
      sign: "dish_float_friedrice",                 // 입간판에 적은 오늘의 메뉴
      fancySign: false,
      flyerFor: 0,           // 전단을 돌린 다음 날 (그날 손님 +2)
      burners: 2,            // 화구 수 (2 → 4 → 6)
      oven: 1, cold: 0,      // 화덕·냉각대: 한 번에 만드는 접시 수 (조리도구 가게, shops.js TOOLS)
      relaxedCook: false,    // 느긋한 조리 (동작 시간 1.5배)
      mastery: {},           // 요리별 직접 ★3 횟수 { dish: n }
      priceBook: {},         // 요리별 마지막 가격 반응 { dish: { rate, face } }
      party: freshParty(),   // 원정 파티 레벨·경험치·특기
      starStock: {},         // 창고 재료 중 ★1·★3 개수 { 재료: {1:n, 3:n} } (나머지는 ★2)
      exp: null,             // 진행 중인 원정 (방마다 저장)
      roomStars: {},         // 방 종류별 최고 별 (3개면 자동 전투 가능)
      rest: {},              // 쓰러진 동료가 쉬는 날 { 이름: 날짜 }
      tips: {},              // 한 번만 보여 주는 안내
      chap: null,            // 1장 별 평가. 28일째에 한 번 (js/chapter/judge.js)
      best: null,            // 제일 잘한 별 기록 { n, stars }. 처음부터 다시 해도 남아요
      reg: {},               // 단골 { dok: { st, n, last, held, tries, free }, opal: {…} } (js/regular/regular.js)
      lab: null,             // 밤 실험: 찾은 요리, 해 본 것, 힌트 (js/research/rules.js)
      today: freshToday(),
      shopStage: 1,          // 1 첫 가게 / 2 두 번째 가게 / 3 큰 가게 (shops.js)
      shopV: 1,              // 0.5.0부터. 이 값이 없는 저장은 예전 가게(지금의 두 번째 가게)에서 이어져요
    };
  }

  var s = fresh();

  // 시작 화면의 구경용 가게가 잠깐 빌려 쓰는 가짜 상태. fn이 도는 동안만 바뀌고, 그동안은 아무것도 저장하지 않아요
  var lent = false;
  function borrow(fake, fn) { var keep = s, was = lent; s = fake; lent = true; try { return fn(); } finally { s = keep; lent = was; } }

  function save() { if (lent) return; try { localStorage.setItem(GB.config.saveKey, JSON.stringify(s)); } catch (e) {} }
  function load() {
    try {
      var raw = localStorage.getItem(GB.config.saveKey);
      if (raw) {
        var old = JSON.parse(raw), base = fresh();
        s = Object.assign(base, old);
        s.today = Object.assign(freshToday(), old.today || {});
        s.staff = freshStaff(); Object.keys(old.staff || {}).forEach(function (k) { if (s.staff[k]) Object.assign(s.staff[k], old.staff[k]); });
        s.rep = Object.assign({ terran: 50, krag: 50, lumina: 50, maren: 30, vespa: 30 }, old.rep || {});
        s.seen = old.seen || {};
        s.party = Object.assign(freshParty(), old.party || {});
        ["starStock", "roomStars", "rest", "tips", "cond", "items", "did"].forEach(function (k) { s[k] = old[k] || {}; });
        s.prices = old.prices || {};
        if (Array.isArray(old.menu)) old.menu.forEach(function (m) { if (m.rate && m.rate !== 1) s.prices[m.dish] = m.rate; });   // 0.1.0 메뉴판 가격 이어받기
        delete s.menu;
        if (s.ship && GB.cargo) GB.cargo.flush();           // 배달을 시켜 놓고 나갔다 오면 창고에 와 있어요
        if (s.today.late && s.today.late.on) delete s.today.late;      // 심야 중에 껐다 켜면 불 켜기 전으로 (그동안 번 돈과 쓴 재료도 저장 전이라 같이 돌아가요)
        if (!old.shopV) s.shopStage = (old.day || 1) > 1 || (old.today && old.today.served) || Object.keys(s.staff).some(function (k) { return s.staff[k].hired; }) ? 2 : 1;   // 0.4.1까지의 가게는 두 번째 가게와 같은 크기예요
        if (!old.prices && !Array.isArray(old.menu)) {          // 0.0.1 저장: 처음 창고를 채워 줌
          var st0 = fresh().stock;
          Object.keys(st0).forEach(function (id) { s.stock[id] = Math.max(s.stock[id] || 0, st0[id]); });
          if (old.stock) Object.keys(old.stock).forEach(function (id) { if (old.stock[id] > 0) s.seen[id] = true; });
        }
        if (!old.reg && GB.reg) GB.reg.fromOld();           // 0.7.x 저장: 이미 팔던 특별 요리는 그대로 두고 단골 이야기만 처음부터
        if (!old.hist && !weekSnap()) snapWeek();           // 0.3.2 저장: 지금부터 '이번 주 다시' 자리를 만들어 둠
        if (GB.evt) GB.evt.prices();
        return true;
      }
    } catch (e) {}
    return false;
  }
  // 맛보기 판: 나리·바위돌이 있고 장비와 물약을 조금 가진 채로 그날 아침부터
  function trySetup(d) {
    s.day = d; s.shopStage = 2; s.cash = 1500; s.repaid = 800 * Math.min(3, Math.floor((d - 1) / 7)); s.party.owner.lv = s.party.nari.lv = 3;
    ["nari", "rock"].forEach(function (k) { GB.crew.hire(k); s.staff[k].hiredDay = 1; });
    GB.crew.wear(GB.crew.buyGear("gear_laser_sword"), "owner"); GB.crew.wear(GB.crew.buyGear("gear_vest"), "nari");
    [["item_honey_potion", 2], ["item_lava_potion", 1], ["item_cover_kit", 1]].forEach(function (q) { addItem(q[0], 2, q[1]); });
    [["ing_star_rice", 14], ["ing_float_egg", 10], ["ing_oil", 10], ["ing_tube_milk", 8], ["ing_meat", 6], ["ing_pipe_moss", 5]].forEach(function (q) { addStock(q[0], q[1]); });
    s.cash = 1500; s.today.gear = 0; s.did.hire = s.did.gear = s.did.potion = true; snapWeek();
  }
  function reset() { var b = s.ch1 && s.ch1.best || (s.ch === 2 ? null : s.best); s = fresh(); if (b) s.best = b; if (GB.config.tryDay) { trySetup(GB.config.tryDay); save(); return; } try { localStorage.removeItem(WEEK_KEY); } catch (e) {} save(); }
  // 한 주의 첫 아침을 따로 저장해 두고, 가게를 잃으면 거기서 다시 해요
  var WEEK_KEY = GB.config.weekKey;
  function snapWeek() { if (lent) return; try { localStorage.setItem(WEEK_KEY, JSON.stringify(s)); } catch (e) {} }
  function weekSnap() { try { var r = localStorage.getItem(WEEK_KEY); return r ? JSON.parse(r) : null; } catch (e) { return null; } }
  function backToWeek() { var r = weekSnap(); if (!r) return false; if (s.best) r.best = s.best; try { localStorage.setItem(GB.config.saveKey, JSON.stringify(r)); } catch (e) {} return load(); }
  function hasSave() { try { return !!localStorage.getItem(GB.config.saveKey); } catch (e) { return false; } }

  function addCash(n) { s.cash += n; GB.layout && GB.layout.refreshHud(); }
  function newDay() {
    if (GB.cargo) GB.cargo.flush();      // 못 받은 배달은 밤사이 창고로
    s.day += 1; s.phase = "낮"; s.exp = null;
    s.today = freshToday();
    if (GB.crew) GB.crew.morning();
    if (GB.ch2) GB.ch2.morning();      // 2장: 황금 포크가 이번 주 반값 요리를 골라요
    if (GB.evt) GB.evt.prices();       // 축제 날 시장 값 (js/event/event.js)
    save();
    if (s.day % 7 === 1 && s.day <= RULES.lastDay) snapWeek();      // 장이 끝난 뒤에는 마지막 주 첫날을 그대로 둬요 (별을 보고 다시 할 때)
  }

  // 한 번 사면 몇 개가 들어오나 (원두: 한 봉지에 12잔), 창고에서 세는 말
  function packOf(id) { var g = GB.data.ING[id]; return g && g.pack || 1; }
  function unitOf(id) { var g = GB.data.ING[id]; return g && g.unit || "개"; }
  // 재료 넣기 (시장·원정). 처음 얻은 재료는 기록해 두면 그 재료 요리가 열려요
  function addStock(id, n, star) {
    s.stock[id] = (s.stock[id] || 0) + n;
    if (n > 0) s.seen[id] = true;
    if (star && star !== 2) { var q = s.starStock[id] = s.starStock[id] || {}; q[star] = (q[star] || 0) + n; }
  }
  // 재료 쓰기: 좋은 재료부터. 사냥 재료의 평균 ★을 돌려줘요 (사냥 재료가 없으면 2)
  function takeFor(d) {
    var ING = GB.data.ING, sum = 0, cnt = 0;
    Object.keys(d.need).forEach(function (id) {
      for (var i = 0; i < d.need[id]; i++) {
        var q = s.starStock[id] || {}, mid = (s.stock[id] || 0) - (q[1] || 0) - (q[3] || 0), star = q[3] > 0 ? 3 : mid > 0 ? 2 : q[1] > 0 ? 1 : 2;
        s.stock[id] -= 1; if (star !== 2) q[star] -= 1;
        if (ING[id].where) { sum += star; cnt++; }
      }
    });
    return cnt ? Math.round(sum / cnt) : 2;
  }
  function starsOf(id) { var q = s.starStock[id] || {}; return { 1: q[1] || 0, 3: q[3] || 0, 2: Math.max(0, (s.stock[id] || 0) - (q[1] || 0) - (q[3] || 0)) }; }

  // ── 원정 파티 성장 (다음 레벨까지 100, 150, 200 … b2next.need, 1장은 레벨 10, 2장은 20까지) ──
  var TRAIT_LV = [3, 6, 10, 15, 20];      // 15·20은 2장 (레벨 20까지)
  function week() { return Math.max(1, Math.min(4, Math.ceil((s.day - CH[chN()].off) / 7))); }      // 그 장의 몇 주차
  function gainXp(k, n) {
    var p = s.party[k] || (s.party[k] = { lv: 1, xp: 0, traits: {} }), up = 0, MAXLV = RULES.maxLv;
    p.xp += n;
    while (p.lv < MAXLV && p.xp >= GB.b2next.need(p.lv)) { p.xp -= GB.b2next.need(p.lv); p.lv++; up++; }
    if (p.lv >= MAXLV) p.xp = 0;
    return up;
  }
  function pendingTraits() {          // 아직 안 고른 특기
    var out = [];
    Object.keys(s.party).forEach(function (k) { TRAIT_LV.forEach(function (l) { if (s.party[k].lv >= l && !s.party[k].traits[l]) out.push({ k: k, lv: l }); }); });
    return out;
  }
  function shopTrait(k) {             // 요리 쪽 특기 하나마다 가게 손놀림 15% 빨라짐
    var p = s.party[k]; if (!p) return 1;
    return 1 + 0.15 * TRAIT_LV.filter(function (l) { return p.traits[l] === "shop"; }).length;
  }

  function hasCook(race) {
    var D = GB.data.STAFF;
    return Object.keys(s.staff).some(function (k) { return s.staff[k].hired && D[k].race === race && D[k].role === "요리사"; });
  }

  function unlocked(d) {
    var u = d.unlock;
    if (u.lab && !(s.lab && s.lab.found && s.lab.found[d.id])) return false;      // 숨은 요리는 밤 실험으로 찾아야 (js/research/)
    if (GB.reg && GB.reg.locks(d.id)) return false;      // 특별 요리는 단골 부탁으로 (js/regular/)
    if (u.day && s.day < u.day) return false;
    if (u.shop && s.shopStage < u.shop) return false;
    if (u.ing && !s.seen[u.ing] && !(s.stock[u.ing] > 0)) return false;
    if (u.cook && !hasCook(u.cook) && !(GB.ch2 && GB.ch2.bookOf(d))) return false;
    if (u.cold && !s.cold) return false;
    return true;
  }
  function lockReason(d) {
    var u = d.unlock, ING = GB.data.ING;
    if (u.lab && !(s.lab && s.lab.found && s.lab.found[d.id])) return "밤 실험으로 찾으면";
    if (GB.reg && GB.reg.locks(d.id)) return GB.reg.lockText(d.id);
    if (u.day && s.day < u.day) return GB.ch.d(u.day) + "일째부터";
    if (u.shop && s.shopStage < u.shop) return GB.shops.LIST[u.shop].name + "부터 (심야영업)";
    if (u.ing && !s.seen[u.ing] && !(s.stock[u.ing] > 0)) return ING[u.ing].name + " 처음 얻으면";
    if (u.cook && !hasCook(u.cook) && !(GB.ch2 && GB.ch2.bookOf(d))) return GB.data.RACES[u.cook].name + " 요리사가 오면" + (u.book ? " (레시피북으로도)" : "");
    if (u.cold && !s.cold) return "큰 가게(냉각대)부터";
    return "";
  }

  // 지금 창고로 몇 접시 만들 수 있나
  function servings(d, stock) {
    stock = stock || s.stock;
    var n = 999;
    Object.keys(d.need).forEach(function (id) { n = Math.min(n, Math.floor((stock[id] || 0) / d.need[id])); });
    return n === 999 ? 0 : n;
  }

  function price(slot) { var d = GB.data.DISH[slot.dish]; return Math.round(d.price * (slot.rate || 1) * (GB.shops.get().pay || 1)); }      // 큰 가게는 번듯해서 같은 요리도 25% 더 받아요

  // 오늘 메뉴 = 배운 요리 전부 (매일 고르지 않음). 그 종족 요리사가 쉬는 날에는 그 종족 요리가 빠져요. 재료가 없으면 품절로만 표시
  // 심야영업 중에는 칵테일·꼬치·음료, 저녁에는 요리와 음료
  function lateOn() { return !!(s.today.late && s.today.late.on); }
  function menu() {
    var late = lateOn();
    return GB.data.DISHES.filter(function (d) { return (late ? d.kit === "night" : !d.late) && unlocked(d) && (GB.crew.cookHere(d.cook) || !!(GB.ch2 && GB.ch2.bookOf(d))); }).map(function (d) { return { dish: d.id, rate: s.prices[d.id] || 1 }; });
  }
  function setRate(dishId, rate) { if (Math.abs(rate - 1) < 0.001) delete s.prices[dishId]; else s.prices[dishId] = rate; }

  // 지금 창고로 실제 몇 접시 나오나 (재료를 나눠 쓰니까 한 접시씩 돌아가며 빼 봄)
  function plates(stock, kind) {      // kind: 심야에 술만 셀 때
    var late = lateOn(), st = Object.assign({}, stock || s.stock), list = menu().map(function (m) { return GB.data.DISH[m.dish]; }).filter(function (d) { return late ? d.late && (!kind || d.kind === kind) : !d.kit; }), n = 0, made = true;
    while (made && n < 999) {
      made = false;
      list.forEach(function (d) {
        if (servings(d, st) > 0) { Object.keys(d.need).forEach(function (id) { st[id] -= d.need[id]; }); n++; made = true; }
      });
    }
    return n;
  }
  // 지점장 장보기 추천: 손님 수만큼 나오게 시장 재료를 얼마나 더 사야 하나
  function shopping(expect) {
    var ING = GB.data.ING, late = lateOn(), all = menu().map(function (m) { return GB.data.DISH[m.dish]; }), list = all.filter(function (d) { return late ? d.late : !d.kit; });      // 음료는 곁들이라 접시 수에 안 넣어요
    // 시장 재료만으로 만들 수 있는 요리 + 사냥 재료가 이미 있는 요리
    var usable = list.filter(function (d) { return Object.keys(d.need).every(function (id) { return ING[id].market || (s.stock[id] || 0) >= d.need[id]; }); });
    var buy = {}, cost = 0;
    if (!usable.length) return { buy: buy, cost: 0, items: [] };
    var have = plates();
    if (have >= expect) {      // 심야에는 안주만 많고 술이 없으면 술 재료도 챙겨요
      var half = Math.ceil(expect / 2); if (!late || plates(null, "cocktail") >= half) return { buy: buy, cost: 0, items: [], have: have };
      usable = usable.filter(function (d) { return d.kind === "cocktail"; }); expect = half; if (!usable.length) return { buy: buy, cost: 0, items: [], have: have };
    }
    var st = Object.assign({}, s.stock), made = 0, guard = 0;
    // 모자란 만큼 요리를 돌아가며 한 접시씩 더 만든다고 치고, 없는 시장 재료를 삼
    while (made < expect && guard++ < 500) {
      usable.forEach(function (d) {
        if (made >= expect) return;
        Object.keys(d.need).forEach(function (id) {
          var lack = d.need[id] - (st[id] || 0);
          if (lack > 0 && ING[id].market) { buy[id] = (buy[id] || 0) + lack; st[id] = (st[id] || 0) + lack; }
        });
        if (servings(d, st) > 0) { Object.keys(d.need).forEach(function (id) { st[id] -= d.need[id]; }); made++; }
      });
    }
    // 곁들일 음료 몇 잔 (저녁 손님 여섯에 하나쯤)
    var dr = late ? [] : all.filter(function (d) { return d.kit && Object.keys(d.need).every(function (id) { return ING[id].market; }); });
    for (var k = 0; dr.length && k < Math.round(expect / 6); k++) { var q = dr[k % dr.length]; Object.keys(q.need).forEach(function (id) { var lack = q.need[id] - (st[id] || 0); if (lack > 0) { buy[id] = (buy[id] || 0) + lack; st[id] = (st[id] || 0) + lack; } st[id] -= q.need[id]; }); }
    var items = Object.keys(buy).map(function (id) { cost += buy[id] * ING[id].price; return { id: id, name: ING[id].name, n: buy[id] }; });
    return { buy: buy, cost: cost, items: items, have: have };
  }
  // 새로 배운 요리 (지점장이 아침에 알려 줌)
  function newlyKnown() {
    var fresh = menu().map(function (m) { return m.dish; }).filter(function (id) { return s.known.indexOf(id) < 0; });
    fresh.forEach(function (id) { s.known.push(id); });
    return fresh;
  }

  function hiredList() {
    return Object.keys(s.staff).filter(function (k) { return s.staff[k].hired; });
  }

  // 익숙한 요리: 직접 ★3으로 RULES.familiarAt 번 만들면 맡겨도 ★2 이상
  function familiar(id) { return (s.mastery[id] || 0) >= RULES.familiarAt; }
  function addMastery(id) {
    if (!s.mastery) s.mastery = {};
    var was = familiar(id);
    s.mastery[id] = (s.mastery[id] || 0) + 1;
    return !was && familiar(id);   // 방금 익숙해졌으면 true
  }

  // 이번 주에 나갈 주급 (첫 주는 일한 날만큼)
  function wageOf(k) {
    var w = GB.data.STAFF[k].wage, h = s.staff[k].hiredDay, end = Math.ceil(s.day / 7) * 7;
    return h && h > end - 6 ? Math.round(w * (end - h + 1) / 7) : w;
  }
  function weeklyWages() { return hiredList().reduce(function (a, k) { return a + wageOf(k); }, 0); }

  // ── 물약·도구 ──
  function itemCount(id) { var q = s.items[id] || {}; return (q[1] || 0) + (q[2] || 0) + (q[3] || 0); }
  function addItem(id, star, n) { var q = s.items[id] = s.items[id] || {}; q[star || 2] = (q[star || 2] || 0) + (n || 1); }
  function takeItem(id) { var q = s.items[id] || {}, st = q[3] > 0 ? 3 : q[2] > 0 ? 2 : q[1] > 0 ? 1 : 0; if (st) q[st]--; return st; }      // 좋은 것부터
  function bagSize() { return Math.min(RULES.bagMax, RULES.bagSize + (s.bag || 0)); }
  function bagCost() { var n = Math.floor((s.bag || 0) / RULES.bagPlus); return bagSize() >= RULES.bagMax ? 0 : RULES.bagCosts[Math.min(n, RULES.bagCosts.length - 1)]; }      // 다음 2칸 값 (0이면 다 넓힘). 예전에 16칸 산 저장(s.bag 4)은 18칸부터

  return {
    RULES: RULES, CH: CH, chN: chN, races: races, PARTY: PARTY,
    get: function () { return s; }, fresh: fresh, borrow: borrow,
    startAt: function (d) { s = fresh(); if (d > 1) trySetup(d); else snapWeek(); save(); },      // 새 원정 해 보기에서 고른 날부터
    save: save, load: load, reset: reset, hasSave: hasSave, addCash: addCash, newDay: newDay,
    addStock: addStock, takeFor: takeFor, starsOf: starsOf, week: week, gainXp: gainXp, pendingTraits: pendingTraits, shopTrait: shopTrait, unlocked: unlocked, lockReason: lockReason, servings: servings, price: price,
    menu: menu, lateOn: lateOn, setRate: setRate, plates: plates, shopping: shopping, newlyKnown: newlyKnown,
    hasCook: hasCook, hiredList: hiredList, weeklyWages: weeklyWages, wageOf: wageOf, itemCount: itemCount, addItem: addItem, takeItem: takeItem, bagSize: bagSize, bagCost: bagCost, packOf: packOf, unitOf: unitOf,
    snapWeek: snapWeek, weekSnap: weekSnap, backToWeek: backToWeek, familiar: familiar, addMastery: addMastery,
  };
})();
