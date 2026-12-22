/* 게임 상태 — 수치는 기획서 '수치 표 (1장 빚 갚기)' 기준 */
GB.state = (function () {
  var RULES = {
    startCash: 200,
    familiarAt: 3,
    // 화구 레인지: 처음 2구, 사서 늘림 (기획서 '살 수 있는 시설' 값에 맞춘 임시 값)
    burnerShop: [{ n: 4, cost: 350, name: "4구 화구 레인지" }, { n: 6, cost: 900, name: "6구 화구 레인지" }],             // 직접 ★3으로 이만큼 만들면 '익숙한 요리' (맡겨도 ★2 이상)
    debtTotal: 11000,
    dueDays: [7, 14, 21],      // 이날 ₵800씩, 28일에 나머지
    duePay: 800,
    lastDay: 28,
    rentWeek: 300,             // 1단계 임대료(주)
    wageCookWeek: 450,
    wageServerWeek: 320,
    fuelExpedition: 40,
    priceMin: 0.7, priceMax: 1.3,   // 기준가에서 위아래 30%
    tipRate: 0.2,              // 입맛이 맞을 때 팁 20%
    comboMax: 10,              // 연속 서빙: 연속마다 팁 +5%, 10연속에 1.5배까지
    cookFlow: 0.3,             // 직접 조리 중 가게 시간 (느긋하게면 cookFlowRelaxed)
    cookFlowRelaxed: 0.2,
    baseGuests: 7, guestsPerDay: 0.35, repBonusMax: 6,
    walkInRate: 0.05,          // 지나가는 사람 중 들어오는 비율
    signBonus: 0.03,           // 입간판에 적은 요리를 좋아하는 종족 +3%p
    fancySignBonus: 0.03,      // 예쁜 입간판 +3%p
    fancySignCost: 300,
    callBonus: 0.06,           // 직접 호객 +6%p
    flyerCost: 40, flyerGuests: 2,
  };

  function freshToday() {
    return { sales: 0, tips: 0, served: 0, angry: 0, missed: 0, noFood: 0, soldOut: [], ingredient: 0, fuel: 0, ads: 0, facility: 0,
             dayAction: null, loot: [], reviews: [], repDelta: { terran: 0, krag: 0, lumina: 0 }, byRace: { terran: 0, krag: 0, lumina: 0 },
             dishCount: {}, passers: 0, entered: 0, lowStars: 0, newFamiliar: [], bestCombo: 0 };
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
      staff: { nari: { hired: false, role: "서빙" }, rock: { hired: false, role: "화덕" }, ciel: { hired: false, role: "화구" } },
      rep: { terran: 50, krag: 50, lumina: 50 },   // 종족별 평판 0~100
      sign: "dish_float_friedrice",                 // 입간판에 적은 오늘의 메뉴
      fancySign: false,
      flyerFor: 0,           // 전단을 돌린 다음 날 (그날 손님 +2)
      burners: 2,            // 화구 수 (2 → 4 → 6)
      relaxedCook: false,    // 느긋한 조리 (동작 시간 1.5배)
      mastery: {},           // 요리별 직접 ★3 횟수 { dish: n }
      priceBook: {},         // 요리별 마지막 가격 반응 { dish: { rate, face } }
      today: freshToday(),
      shopStage: 1,
    };
  }

  var s = fresh();

  function save() { try { localStorage.setItem(GB.config.saveKey, JSON.stringify(s)); } catch (e) {} }
  function load() {
    try {
      var raw = localStorage.getItem(GB.config.saveKey);
      if (raw) {
        var old = JSON.parse(raw), base = fresh();
        s = Object.assign(base, old);
        s.today = Object.assign(freshToday(), old.today || {});
        s.staff = Object.assign(fresh().staff, old.staff || {});
        s.rep = Object.assign({ terran: 50, krag: 50, lumina: 50 }, old.rep || {});
        s.seen = old.seen || {};
        s.prices = old.prices || {};
        if (Array.isArray(old.menu)) old.menu.forEach(function (m) { if (m.rate && m.rate !== 1) s.prices[m.dish] = m.rate; });   // 0.1.0 메뉴판 가격 이어받기
        delete s.menu;
        if (!old.prices && !Array.isArray(old.menu)) {          // 0.0.1 저장: 처음 창고를 채워 줌
          var st0 = fresh().stock;
          Object.keys(st0).forEach(function (id) { s.stock[id] = Math.max(s.stock[id] || 0, st0[id]); });
          if (old.stock) Object.keys(old.stock).forEach(function (id) { if (old.stock[id] > 0) s.seen[id] = true; });
        }
        return true;
      }
    } catch (e) {}
    return false;
  }
  function reset() { s = fresh(); save(); }
  function hasSave() { try { return !!localStorage.getItem(GB.config.saveKey); } catch (e) { return false; } }

  function addCash(n) { s.cash += n; GB.layout && GB.layout.refreshHud(); }
  function newDay() {
    s.day += 1; s.phase = "낮";
    s.today = freshToday();
    save();
  }

  // 재료 넣기 (시장·원정). 처음 얻은 재료는 기록해 두면 그 재료 요리가 열려요
  function addStock(id, n) {
    s.stock[id] = (s.stock[id] || 0) + n;
    if (n > 0) s.seen[id] = true;
  }

  function hasCook(race) {
    var D = GB.data.STAFF;
    return Object.keys(s.staff).some(function (k) { return s.staff[k].hired && D[k].race === race && D[k].role === "요리사"; });
  }

  function unlocked(d) {
    var u = d.unlock;
    if (u.day && s.day < u.day) return false;
    if (u.ing && !s.seen[u.ing] && !(s.stock[u.ing] > 0)) return false;
    if (u.cook && !hasCook(u.cook)) return false;
    if (u.stage2 && s.shopStage < 2) return false;
    return true;
  }
  function lockReason(d) {
    var u = d.unlock, ING = GB.data.ING;
    if (u.day && s.day < u.day) return u.day + "일째부터";
    if (u.ing && !s.seen[u.ing] && !(s.stock[u.ing] > 0)) return ING[u.ing].name + " 처음 얻으면";
    if (u.cook && !hasCook(u.cook)) return GB.data.RACES[u.cook].name + " 요리사가 오면";
    if (u.stage2 && s.shopStage < 2) return "가게 2단계(냉각대)부터";
    return "";
  }

  // 지금 창고로 몇 접시 만들 수 있나
  function servings(d, stock) {
    stock = stock || s.stock;
    var n = 999;
    Object.keys(d.need).forEach(function (id) { n = Math.min(n, Math.floor((stock[id] || 0) / d.need[id])); });
    return n === 999 ? 0 : n;
  }

  function price(slot) { var d = GB.data.DISH[slot.dish]; return Math.round(d.price * (slot.rate || 1)); }

  // 오늘 메뉴 = 배운 요리 전부 (매일 고르지 않음). 재료가 없으면 품절로만 표시
  function menu() {
    return GB.data.DISHES.filter(unlocked).map(function (d) { return { dish: d.id, rate: s.prices[d.id] || 1 }; });
  }
  function setRate(dishId, rate) { if (Math.abs(rate - 1) < 0.001) delete s.prices[dishId]; else s.prices[dishId] = rate; }

  // 지금 창고로 실제 몇 접시 나오나 (재료를 나눠 쓰니까 한 접시씩 돌아가며 빼 봄)
  function plates(stock) {
    var st = Object.assign({}, stock || s.stock), list = menu().map(function (m) { return GB.data.DISH[m.dish]; }), n = 0, made = true;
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
    var ING = GB.data.ING, list = menu().map(function (m) { return GB.data.DISH[m.dish]; });
    // 시장 재료만으로 만들 수 있는 요리 + 사냥 재료가 이미 있는 요리
    var usable = list.filter(function (d) { return Object.keys(d.need).every(function (id) { return ING[id].market || (s.stock[id] || 0) >= d.need[id]; }); });
    var buy = {}, cost = 0;
    if (!usable.length) return { buy: buy, cost: 0, items: [] };
    var have = plates();
    if (have >= expect) return { buy: buy, cost: 0, items: [] };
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

  function weeklyWages() {
    var D = GB.data.STAFF;
    return hiredList().reduce(function (a, k) { return a + D[k].wage; }, 0);
  }

  return {
    RULES: RULES,
    get: function () { return s; },
    save: save, load: load, reset: reset, hasSave: hasSave, addCash: addCash, newDay: newDay,
    addStock: addStock, unlocked: unlocked, lockReason: lockReason, servings: servings, price: price,
    menu: menu, setRate: setRate, plates: plates, shopping: shopping, newlyKnown: newlyKnown,
    hasCook: hasCook, hiredList: hiredList, weeklyWages: weeklyWages, familiar: familiar, addMastery: addMastery,
  };
})();
