/* 게임 상태 — 수치는 기획서 '수치 표 (1장 빚 갚기)' 기준 */
GB.state = (function () {
  var RULES = {
    startCash: 200,
    debtTotal: 11000,
    dueDays: [7, 14, 21],      // 이날 ₵800씩, 28일에 나머지
    duePay: 800,
    lastDay: 28,
    rentWeek: 300,             // 1단계 임대료(주)
    wageCookWeek: 450,
    wageServerWeek: 320,
    fuelExpedition: 40,
    menuSlots: 4,              // 1단계 메뉴판 칸
    priceMin: 0.7, priceMax: 1.3,   // 기준가에서 위아래 30%
    tipRate: 0.2,              // 입맛이 맞을 때 팁 20%
    baseGuests: 7, guestsPerDay: 0.35, repBonusMax: 6,
    walkInRate: 0.05,          // 지나가는 사람 중 들어오는 비율
    signBonus: 0.03,           // 입간판에 적은 요리를 좋아하는 종족 +3%p
    fancySignBonus: 0.03,      // 예쁜 입간판 +3%p
    fancySignCost: 300,
    callBonus: 0.06,           // 직접 호객 +6%p
    flyerCost: 40, flyerGuests: 2,
  };

  function freshToday() {
    return { sales: 0, tips: 0, served: 0, angry: 0, missed: 0, noFood: 0, soldOut: [], ingredient: 0, fuel: 0, ads: 0,
             dayAction: null, loot: [], reviews: [], repDelta: { terran: 0, krag: 0, lumina: 0 }, byRace: { terran: 0, krag: 0, lumina: 0 },
             dishCount: {}, passers: 0, entered: 0 };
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
      menu: [
        { dish: "dish_float_friedrice", rate: 1 },
        { dish: "dish_tube_soup", rate: 1 },
        { dish: "dish_star_riceball", rate: 1 },
      ],
      staff: { nari: { hired: false, role: "서빙" }, rock: { hired: false, role: "화덕" }, ciel: { hired: false, role: "화구" } },
      rep: { terran: 50, krag: 50, lumina: 50 },   // 종족별 평판 0~100
      sign: "dish_float_friedrice",                 // 입간판에 적은 오늘의 메뉴
      fancySign: false,
      flyerFor: 0,           // 전단을 돌린 다음 날 (그날 손님 +2)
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
        if (!Array.isArray(old.menu)) {          // 0.0.1 저장: 새 메뉴판과 처음 창고를 채워 줌
          s.menu = fresh().menu;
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

  function hiredList() {
    return Object.keys(s.staff).filter(function (k) { return s.staff[k].hired; });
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
    hasCook: hasCook, hiredList: hiredList, weeklyWages: weeklyWages,
  };
})();
