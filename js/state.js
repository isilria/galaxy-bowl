/* 게임 상태 (0단계: 하루 흐름과 돈만) — 수치는 기획서 '수치 표 (1장 빚 갚기)' 기준 */
GB.state = (function () {
  var RULES = {
    startCash: 200,
    debtTotal: 11000,
    dueDays: [7, 14, 21],      // 이날 ₵800씩, 28일에 나머지
    duePay: 800,
    lastDay: 28,
    rentWeek: 300,             // 1단계 월세(주)
    wageCookWeek: 450,
    wageServerWeek: 320,
    fuelExpedition: 40,
  };

  function fresh() {
    return {
      day: 1,
      phase: "낮",           // 낮 | 저녁 | 정산
      cash: RULES.startCash,
      repaid: 0,
      stock: { ing_star_rice: 4, ing_meat: 3, ing_spore_mushroom: 2 },
      today: { sales: 0, served: 0, ingredient: 0, fuel: 0, dayAction: null, loot: [] },
      shopStage: 1,
    };
  }

  var s = fresh();

  function save() { try { localStorage.setItem(GB.config.saveKey, JSON.stringify(s)); } catch (e) {} }
  function load() {
    try { var raw = localStorage.getItem(GB.config.saveKey); if (raw) { s = Object.assign(fresh(), JSON.parse(raw)); return true; } } catch (e) {}
    return false;
  }
  function reset() { s = fresh(); save(); }
  function hasSave() { try { return !!localStorage.getItem(GB.config.saveKey); } catch (e) { return false; } }

  function addCash(n) { s.cash += n; GB.layout && GB.layout.refreshHud(); }
  function newDay() {
    s.day += 1; s.phase = "낮";
    s.today = { sales: 0, served: 0, ingredient: 0, fuel: 0, dayAction: null, loot: [] };
    save();
  }

  return {
    RULES: RULES,
    get: function () { return s; },
    save: save, load: load, reset: reset, hasSave: hasSave, addCash: addCash, newDay: newDay,
  };
})();
