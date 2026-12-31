/* 1장 별 평가 — 기준과 기록 (화면은 js/chapter/scene.js)
   28일째 정산이 끝나면 도크가 장부를 보고 별 도장을 셋까지 찍어 줘요. 기준: 빚 다 갚기 / 빚을 갚고 남은 돈 ₵15,000 이상 (0.8.11부터. 그 전에는 ₵1,000) / 세 종족 평판 모두 4 이상
   평판 4 = 장부에 보이는 별 네 개 (0~100 가운데 70부터). 화면에 별 넷으로 보이면 되는 거예요
   s.chap = { day, stars: [1, 0, 1], repaid, cash, rep, lates, inn, top: {d, v}, goal, seen } — 28일째에 한 번 매기고 그 뒤로 안 바뀌어요
   goal = 그때의 '남은 돈' 기준. 없으면 ₵1,000이던 때 받은 평가라, 그때 기준과 별을 그대로 보여 줘요
   s.best = { n: 별 개수, stars } — 제일 잘한 기록. 1일차나 이번 주부터 다시 해도 남아요 */
/* 2장 (s.ch = 2): 56일(2장 28일째) 정산 뒤 도크가 정거장 관리공단 심사 결과를 전해요. 통과: 계약금 ₵15,000을 다 내고 마렌·베스파 평판 별 3 이상
   별: 계약금 내기 / 다섯 종족 평판 모두 별 4 / 레노 리뷰 별 3 (js/chapter/leno.js). 별 3과 통과 기준은 우리가 정함 */
GB.chap = (function () {
  var D = GB.data, GOAL = { cash: 15000, rep: 4 }, GOAL2 = { pass: 3, leno: 3 };
  function two(c) { return c ? c.ch === 2 : GB.state.chN() === 2; }
  function cash(c) { return c ? c.goal || 1000 : GOAL.cash; }      // 이미 매긴 평가는 그때 기준으로
  function names(c) { return two(c) ? ["계약금 모두 내기", "다섯 종족 평판 별 4개", "레노 리뷰 별 " + GOAL2.leno + "개"] : ["빚 모두 갚기", GB.ui.won(cash(c)) + " 이상 남기기", "세 종족 평판 별 4개"]; }
  function S() { return GB.state.get(); }
  function R() { return GB.state.RULES; }
  function repStar(v) { return Math.round(v / 20); }
  function races() { return GB.state.races(); }
  function short(rep) { return ["maren", "vespa"].filter(function (r) { return repStar(rep[r] || 0) < GOAL2.pass; }); }      // 2장 통과에 모자란 종족
  function low(rep) { return races().filter(function (r) { return repStar(rep[r]) < GOAL.rep; }); }
  function stars(n) { return "★".repeat(n) + "☆".repeat(3 - n); }
  function count(c) { return c.stars.reduce(function (a, b) { return a + b; }, 0); }

  // 1장이 끝난 저장인가: 28일째(또는 그 뒤) 정산까지 마쳤어요
  // 2장은 기한(28일째)에 못 끝내도 영업이 이어져요 (사용자 12-26 "전주로 가는 게 아니라 연체 이자를 붙이자"). 계약금을 다 내고 마렌·베스파 별 3이 되는 날 심사가 끝나요
  function over() { var s = S(); return s.settledDay === s.day && s.day >= R().lastDay && (!two() || s.repaid >= R().debtTotal && !short(s.rep).length); }
  function measure() {
    var s = S(), off = GB.state.CH[GB.state.chN()].off, h = (s.hist || []).filter(function (x) { return x.d > off; }), top = h.reduce(function (a, x) { return !a || x.inn > a.v ? { d: x.d, v: x.inn } : a; }, null);
    return { day: s.day, fail: !!s.failed, repaid: s.repaid, cash: s.cash, rep: Object.assign({}, s.rep), lates: s.lates || 0, inn: h.reduce(function (a, x) { return a + x.inn; }, 0), top: top, goal: GOAL.cash,
             stars: [s.repaid >= R().debtTotal, s.repaid >= R().debtTotal && s.cash >= GOAL.cash, !low(s.rep).length].map(Number) };      // 0.8.53: 빚이 남아도 가게는 계속 (fail 은 예전에 가게를 잃은 저장만)
  }
  function measure2() {      // 2장: 실패가 없어요. 늦으면 밤마다 연체 이자, 평판이 모자라면 심사 보류
    var c = measure(), s = S(), L = GB.leno ? GB.leno.review() : { stars: 0 }; c.ch = 2; c.leno = L; c.short = short(s.rep); c.fail = false;
    c.stars = [s.repaid >= R().debtTotal, !low(s.rep).length, L.stars >= GOAL2.leno].map(Number); return c;
  }
  // 별 매기기. 예전 규칙으로 가게를 잃은 저장(s.failed)만 적어 두지 않아요. 0.8.53부터는 빚이 남아도 빚 별만 비고 이어서 영업해요
  function judge() {
    var s = S(); if (s.chap) return s.chap; var c = two() ? measure2() : measure(); if (c.fail) { c.stars = [0, 0, 0]; return c; }
    s.chap = c; if (!s.best || count(c) > s.best.n) s.best = { n: count(c), stars: c.stars.slice() }; GB.state.save(); return c;
  }
  // 0.9.4 늦은 도장 (사용자 12-26 "계속 영업하다 별 셋 조건을 채우면 도크가 찾아와 빈칸에 도장"): 1장 28일 뒤 정산마다 빈칸을 다시 봐요
  // 새로 채운 칸이 있으면 s.chap.stars 를 채우고 c.late = { day, idx } 를 적고 seen 을 꺼요. 정산 화면 버튼이 "도크에게 보여 주기"로 바뀌어요
  function late() {
    var s = S(), c = s.chap; if (!c || c.fail || c.ch === 2 || two() || s.settledDay !== s.day || s.day <= c.day) return null;
    var m = measure(); m.stars[1] = Number(s.repaid >= R().debtTotal && s.cash >= cash(c));      // 예전 평가는 그때 기준(₵1,000)으로
    var idx = [0, 1, 2].filter(function (i) { return m.stars[i] && !c.stars[i]; }); if (!idx.length) return null;
    var had = c.stars.slice(); idx.forEach(function (i) { c.stars[i] = 1; }); c.late = { day: s.day, idx: idx, had: had }; c.repaid = m.repaid; c.cash = m.cash; c.rep = m.rep; c.seen = false;
    if (!s.best || count(c) > s.best.n) s.best = { n: count(c), stars: c.stars.slice() }; GB.state.save(); return c.late;
  }
  function lateShow() { var s = S(), c = s.chap; return !!(c && c.late && !c.seen && !two()); }
  function seen() { var s = S(); if (s.chap && !s.chap.seen) { s.chap.seen = true; GB.state.save(); } }

  // 장부 '1장 전체'에 지금 어디까지 왔는지
  function goals() {
    var s = S(), left = R().debtTotal - s.repaid, L = low(s.rep), N = names();
    if (two()) {
      var sh = short(s.rep), lv = GB.leno ? GB.leno.review() : { stars: 0, n: 0 };
      return [{ name: N[0], ok: left <= 0, text: left > 0 ? GB.ui.won(left) + " 남음" : "다 냈어요" },
        { name: N[1], ok: !L.length, text: L.length ? L.map(function (r) { return D.RACES[r].name + " " + repStar(s.rep[r]); }).join(", ") : "모두 4개 이상" },
        { name: N[2], ok: lv.stars >= GOAL2.leno, text: lv.n ? "지금쯤 별 " + lv.stars + "개" : "아직 맛을 못 봤어요" },
        { name: "통과: 마렌·베스파 별 3", ok: !sh.length, text: sh.length ? sh.map(function (r) { return D.RACES[r].name + " " + repStar(s.rep[r]); }).join(", ") : "됐어요" }];
    }
    return [{ name: N[0], ok: left <= 0, text: left > 0 ? GB.ui.won(left) + " 남음" : "다 갚았어요" },
      { name: N[1], ok: left <= 0 && s.cash >= GOAL.cash, text: left > 0 ? "빚을 갚고 나서" : "지금 " + GB.ui.won(s.cash) },
      { name: N[2], ok: !L.length, text: L.length ? L.map(function (r) { return D.RACES[r].name + " " + repStar(s.rep[r]); }).join(", ") : "모두 4개 이상" }];
  }
  function box() {
    var ui = GB.ui, s = S(), c = s.chap;
    return [ui.el("div", { class: "sec", text: c ? "도크가 찍어 준 별 " + stars(count(c)) : two() ? "28일째 입점 심사에서 받을 별" : "28일째에 도크가 찍어 줄 별" })].concat((c ? names(c).map(function (n, i) { return { name: n, ok: c.stars[i], text: c.stars[i] ? "받았어요" : "못 받았어요" }; }) : goals()).map(function (g) {
      return ui.el("div", { class: "list-item chap-goal" + (g.ok ? " ok" : "") }, [ui.el("i", { text: g.ok ? "★" : "☆" }), ui.el("span", { class: "grow", text: g.name }), ui.el("b", { text: g.text })]);
    }));
  }
  return { late: late, lateShow: lateShow, GOAL: GOAL, GOAL2: GOAL2, two: two, short: short, cash: cash, names: names, judge: judge, seen: seen, over: over, count: count, stars: stars, repStar: repStar, low: low, goals: goals, box: box };
})();
