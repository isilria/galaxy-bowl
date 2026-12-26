/* 1장 별 평가 — 기준과 기록 (화면은 js/chapter/scene.js)
   28일째 정산이 끝나면 도크가 장부를 보고 별 도장을 셋까지 찍어 줘요. 기준: 빚 다 갚기 / 빚을 갚고 남은 돈 ₵15,000 이상 (0.8.11부터. 그 전에는 ₵1,000) / 세 종족 평판 모두 4 이상
   평판 4 = 장부에 보이는 별 네 개 (0~100 가운데 70부터). 화면에 별 넷으로 보이면 되는 거예요
   s.chap = { day, stars: [1, 0, 1], repaid, cash, rep, lates, inn, top: {d, v}, goal, seen } — 28일째에 한 번 매기고 그 뒤로 안 바뀌어요
   goal = 그때의 '남은 돈' 기준. 없으면 ₵1,000이던 때 받은 평가라, 그때 기준과 별을 그대로 보여 줘요
   s.best = { n: 별 개수, stars } — 제일 잘한 기록. 1일차나 이번 주부터 다시 해도 남아요 */
GB.chap = (function () {
  var D = GB.data, GOAL = { cash: 15000, rep: 4 };
  function cash(c) { return c ? c.goal || 1000 : GOAL.cash; }      // 이미 매긴 평가는 그때 기준으로
  function names(c) { return ["빚 모두 갚기", GB.ui.won(cash(c)) + " 이상 남기기", "세 종족 평판 별 4개"]; }
  function S() { return GB.state.get(); }
  function R() { return GB.state.RULES; }
  function repStar(v) { return Math.round(v / 20); }
  function races() { return Object.keys(D.RACES); }
  function low(rep) { return races().filter(function (r) { return repStar(rep[r]) < GOAL.rep; }); }
  function stars(n) { return "★".repeat(n) + "☆".repeat(3 - n); }
  function count(c) { return c.stars.reduce(function (a, b) { return a + b; }, 0); }

  // 1장이 끝난 저장인가: 28일째(또는 그 뒤) 정산까지 마쳤어요
  function over() { var s = S(); return s.settledDay === s.day && s.day >= R().lastDay; }
  function measure() {
    var s = S(), h = s.hist || [], top = h.reduce(function (a, x) { return !a || x.inn > a.v ? { d: x.d, v: x.inn } : a; }, null);
    return { day: s.day, fail: !!s.failed, repaid: s.repaid, cash: s.cash, rep: Object.assign({}, s.rep), lates: s.lates || 0, inn: h.reduce(function (a, x) { return a + x.inn; }, 0), top: top, goal: GOAL.cash,
             stars: [s.repaid >= R().debtTotal, s.repaid >= R().debtTotal && s.cash >= GOAL.cash, !low(s.rep).length].map(Number) };      // 0.8.53: 빚이 남아도 가게는 계속 (fail 은 예전에 가게를 잃은 저장만)
  }
  // 별 매기기. 예전 규칙으로 가게를 잃은 저장(s.failed)만 적어 두지 않아요. 0.8.53부터는 빚이 남아도 빚 별만 비고 이어서 영업해요
  function judge() {
    var s = S(); if (s.chap) return s.chap; var c = measure(); if (c.fail) { c.stars = [0, 0, 0]; return c; }
    s.chap = c; if (!s.best || count(c) > s.best.n) s.best = { n: count(c), stars: c.stars.slice() }; GB.state.save(); return c;
  }
  function seen() { var s = S(); if (s.chap && !s.chap.seen) { s.chap.seen = true; GB.state.save(); } }

  // 장부 '1장 전체'에 지금 어디까지 왔는지
  function goals() {
    var s = S(), left = R().debtTotal - s.repaid, L = low(s.rep), N = names();
    return [{ name: N[0], ok: left <= 0, text: left > 0 ? GB.ui.won(left) + " 남음" : "다 갚았어요" },
      { name: N[1], ok: left <= 0 && s.cash >= GOAL.cash, text: left > 0 ? "빚을 갚고 나서" : "지금 " + GB.ui.won(s.cash) },
      { name: N[2], ok: !L.length, text: L.length ? L.map(function (r) { return D.RACES[r].name + " " + repStar(s.rep[r]); }).join(", ") : "모두 4개 이상" }];
  }
  function box() {
    var ui = GB.ui, s = S(), c = s.chap;
    return [ui.el("div", { class: "sec", text: c ? "도크가 찍어 준 별 " + stars(count(c)) : "28일째에 도크가 찍어 줄 별" })].concat((c ? names(c).map(function (n, i) { return { name: n, ok: c.stars[i], text: c.stars[i] ? "받았어요" : "못 받았어요" }; }) : goals()).map(function (g) {
      return ui.el("div", { class: "list-item chap-goal" + (g.ok ? " ok" : "") }, [ui.el("i", { text: g.ok ? "★" : "☆" }), ui.el("span", { class: "grow", text: g.name }), ui.el("b", { text: g.text })]);
    }));
  }
  return { GOAL: GOAL, cash: cash, names: names, judge: judge, seen: seen, over: over, count: count, stars: stars, repStar: repStar, low: low, goals: goals, box: box };
})();
