/* 2장 시스템 — 레시피북, 인테리어 공사, 경쟁 체인 황금 포크, 종족 축제, 아침 소식과 보고 한 줄, 레노의 리뷰 (기획서 '2장: 광장 입점 심사')
   사용자가 정한 것: 2장 기획 "좋아, 그대로"(12-26). 아래 이름·값·날짜·배율은 모두 우리가 정한 것이라 시험해 보고 바꿔도 돼요
   - 레시피북 둘: 1주부터 '얼음 바다 가정식', 3주부터 '벌집 간식' (각 ₵350, 요리 둘). 책으로 배운 요리는 그 종족 요리사가 없어도 다른 요리사가 ★ 하나 낮게
   - 인테리어 넷: 공사한 날 저녁은 쉬고, 다음 날부터 그 테마를 좋아하는 종족 손님이 20% 더 와요. 한 번에 하나 (바꾸면 앞의 것은 없어져요)
   - 황금 포크: 2장 8일차에 광장 건너편에 문을 열고, 8·15·22일차 아침마다 지난주 우리 가게에서 제일 많이 팔린 요리를 반값에 팔아요. 그 요리는 주문이 30% 줄어요
   - 축제: 12일차 바다 등불 축제(마렌), 19일차 꿀비 축제(베스파). 그 종족 손님 두 배, 평판도 두 배로. 사흘 전부터 아침 소식에 예고
   - 저장: s.ch2 = { fixDay, lend, books: { sea: 날 }, inter: { k, day }, rival: { dish, day }, sold: { 요리: 접시 }, leno: [별, …], seenFest } */
GB.ch2 = (function () {
  var D = GB.data;
  function S() { return GB.state.get(); }
  function on() { return GB.state.chN() === 2; }
  function q() { var s = S(); return s.ch2 || (s.ch2 = { books: {}, inter: null, rival: null, sold: {} }); }
  function cd(day) { return GB.ch.d(day); }

  // ── 다른 데서 더한 요리(심야 칵테일, 숨은 요리)에도 마렌·베스파 입맛 칸을 채워 둬요 ──
  function fill() { D.DISHES.forEach(function (d) { if (d.taste && d.taste.maren == null) D.taste2(d); }); }
  fill();

  // ── 레시피북 ──
  var BOOKS = {
    sea:  { name: "얼음 바다 가정식", price: 350, from: 1, dishes: ["dish_kelp_roll", "dish_shrimp_tempura"], text: "마렌 집에서 해 먹는 해초 말이와 새우 튀김. 해랑 씨가 없어도 ★ 하나 낮게 만들 수 있어요." },
    hive: { name: "벌집 간식", price: 350, from: 15, dishes: ["dish_acid_sweet_meat", "dish_pollen_dumpling"], text: "베스파 아이들이 좋아하는 탕수 고기와 꽃가루 경단. 윙카 씨가 없어도 ★ 하나 낮게 만들 수 있어요." },
  };
  function bookOf(d) { if (!on() || !d || !d.unlock || !d.unlock.book) return null; return q().books[d.unlock.book] ? d.unlock.book : null; }
  function shelf() { return on() ? Object.keys(BOOKS).filter(function (k) { return cd() >= BOOKS[k].from; }) : []; }
  function buyBook(k) {
    var s = S(), b = BOOKS[k]; if (!b || q().books[k]) return false; if (s.cash < b.price) { GB.ui.toast("돈이 모자라요"); return false; }
    GB.state.addCash(-b.price); s.today.facility = (s.today.facility || 0) + b.price; q().books[k] = s.day; GB.sfx.play("learn", 0.8); GB.state.save(); return true;
  }
  // 장보기 화면 위쪽 줄 (js/scenes/market.js)
  function bookRows(redraw) {
    var ui = GB.ui, L = shelf(); if (!L.length) return null;
    return ui.el("div", { class: "list book-shelf" }, [ui.el("div", { class: "sec", text: "시장 진열대 · 레시피북" })].concat(L.map(function (k) {
      var b = BOOKS[k], have = !!q().books[k], names = b.dishes.map(function (id) { return D.DISH[id].name; }).join(", ");
      return ui.el("div", { class: "list-item" + (have ? "" : " hl") }, [ui.el("span", { class: "grow" }, [ui.el("b", { text: "📖 " + b.name }), ui.el("div", { text: have ? "배웠어요: " + names : names + " · " + b.text })]),
        have ? null : ui.button(ui.won(b.price), function () { ui.confirm(b.name + " " + ui.won(b.price), b.text, "사기", function () { if (buyBook(k)) { ui.toast(ui.josa(names, "을/를") + " 배웠어요!", 2400); redraw(); } }, "안 사기"); }, "small primary")]);
    })));
  }

  // ── 인테리어 공사 ──
  var INTER = {
    aqua: { name: "얼음 수족관", cost: 1200, races: ["maren"], col: "#5fc3d0", col2: "#2f7f9a", text: "푸른 물빛 벽과 해초 조명. 마렌 손님이 20% 더 와요." },
    hive: { name: "꽃 벌집", cost: 1200, races: ["vespa"], col: "#f0b83c", col2: "#b0702a", text: "육각 무늬 벽과 꿀빛 등. 베스파 손님이 20% 더 와요." },
    mine: { name: "광산 선술집", cost: 1000, races: ["krag"], col: "#b08560", col2: "#6a4a32", text: "돌벽과 광산 등불. 크라그 손님이 20% 더 와요." },
    star: { name: "별빛 찻집", cost: 1000, races: ["lumina", "terran"], col: "#9a8fe0", col2: "#4f4790", text: "별자리 천장과 작은 등. 루미나와 테란 손님이 20% 더 와요." },
  };
  function interior() { var i = on() && q().inter; return i && S().day > i.day ? Object.assign({ k: i.k }, INTER[i.k]) : null; }      // 공사 다음 날부터
  function building() { var i = on() && q().inter; return !!(i && i.day === S().day); }
  function canBuild() { var s = S(); return on() && !s.today.eveDone && s.settledDay !== s.day && !s.exp && !(s.today.dayAction && s.today.dayAction !== "build"); }
  function build(k) {
    var s = S(), I = INTER[k]; if (!I || !canBuild()) return false; if (s.cash < I.cost) { GB.ui.toast("돈이 모자라요"); return false; }
    GB.state.addCash(-I.cost); s.today.facility = (s.today.facility || 0) + I.cost; q().inter = { k: k, day: s.day }; s.today.build = k; s.today.dayAction = "build"; GB.sfx.play("install"); GB.state.save(); return true;
  }
  // 조리도구 가게 아래쪽 (js/scenes/tools.js)
  function interRows(redraw) {
    var ui = GB.ui; if (!on()) return null; var now = q().inter, cur = interior(), wait = building();
    function sw(I) { var cv = ui.el("canvas", { width: 96, height: 96, class: "gi" }), c = cv.getContext("2d"); cv.style.width = cv.style.height = "48px"; cv.style.flex = "0 0 auto";
      c.fillStyle = I.col2; GB.assets.roundRect(c, 4, 4, 88, 88, 16); c.fill(); c.fillStyle = I.col; GB.assets.roundRect(c, 10, 10, 76, 56, 12); c.fill();
      c.fillStyle = "rgba(255,255,255,.75)"; for (var i = 0; i < 5; i++) { c.beginPath(); c.arc(20 + i * 14, 24 + (i % 2) * 10, 3.5, 0, 7); c.fill(); } return cv; }
    return ui.el("div", { class: "list inter-list" }, [ui.el("div", { class: "sec", text: "인테리어 공사" + (wait ? " · 오늘 공사 중" : cur ? " · 지금 " + cur.name : "") })].concat(Object.keys(INTER).map(function (k) {
      var I = INTER[k], mine = now && now.k === k;
      return ui.el("div", { class: "list-item" + (mine ? " hl" : "") }, [sw(I), ui.el("span", { class: "grow" }, [ui.el("b", { text: I.name }), ui.el("div", { text: I.text })]),
        mine ? ui.el("b", { text: wait ? "공사 중" : "우리 가게" }) : ui.button(ui.won(I.cost), function () {
          if (!canBuild()) { ui.toast("공사는 원정이나 영업을 하지 않은 낮에만 할 수 있어요"); return; }
          ui.confirm(I.name + " 공사 " + ui.won(I.cost), I.text + " 공사하는 오늘 저녁은 가게를 쉬어요." + (now ? " 지금 꾸민 " + GB.ui.josa(INTER[now.k].name, "은/는") + " 없어져요." : ""), "공사하기", function () { if (build(k)) { ui.toast("공사를 시작했어요. 내일부터 " + GB.ui.josa(I.name, "이에요/예요") + "!", 2600); redraw(); } }, "안 하기");
        }, "small")]);
    })));
  }

  // ── 축제 ──
  var FEST = [{ cd: 12, race: "maren", name: "바다 등불 축제" }, { cd: 19, race: "vespa", name: "꿀비 축제" }];
  function fest(day) { if (!on()) return null; var c = cd(day); return FEST.filter(function (f) { return f.cd === c; })[0] || null; }
  function boost(r) { if (!on()) return 1; var f = fest(), I = interior(); return (f && f.race === r ? 2 : 1) * (I && I.races.indexOf(r) >= 0 ? 1.2 : 1); }
  // 새 종족은 처음 보는 가게라 별 3(평판 50)이 될 때까지 좋은 평이 1.5배로 쌓여요 (호기심, 우리가 정한 것)
  function repMul(r) { var f = fest(), s = S(), k = (r === "maren" || r === "vespa") && (s.rep[r] || 0) < 50 ? 1.5 : 1; return (f && f.race === r ? 2 : 1) * k; }

  // ── 황금 포크 ──
  var RIVAL_FROM = 8, CUT = 0.7;
  function pickRival() {
    var s = S(), c = cd(); if (!on() || c < RIVAL_FROM || (c - 1) % 7 !== 0) return;
    var Q = q(); if (Q.rival && Q.rival.day === s.day) return;
    var menu = GB.state.menu().map(function (m) { return m.dish; }).filter(function (id) { return !D.DISH[id].kit && !D.DISH[id].late; }), sold = Q.sold || {};
    menu.sort(function (a, b) { return (sold[b] || 0) - (sold[a] || 0) || D.DISH[b].price - D.DISH[a].price; });
    if (menu.length) Q.rival = { dish: menu[0], day: s.day }; Q.sold = {};
  }
  function rival() { return on() && q().rival && cd() >= RIVAL_FROM ? q().rival : null; }
  function rivalCut(id) { var r = rival(); return r && r.dish === id ? CUT : 1; }
  function order(g, d) { if (!on() || !d) return; var o = q().sold = q().sold || {}; o[d.id] = (o[d.id] || 0) + 1; }

  // ── 아침마다 ──
  function morning() { if (!on()) return; pickRival(); }
  // 아침 소식 (js/scenes/day.js)
  function news(s, L) {
    if (!on()) return; var c = cd(), J = GB.ui.josa;
    if (c === 1) L.push("2장이 시작됐어요! 얼음 위성 노선이 열려서 광장에 마렌과 베스파 손님이 와요. 도크가 정식 입점 계약금 " + GB.ui.josa(GB.ui.won(GB.state.RULES.debtTotal), "을/를") + " 28일째까지 내라고 했어요." + (s.ch2 && s.ch2.lend ? " 확장 공사비 가운데 " + GB.ui.josa(GB.ui.won(s.ch2.lend), "은/는") + " 도크가 빌려줬어요. 14일째에 20%를 붙여 갚아요." : ""));
    if (c === 2) L.push("고용 게시판에 마렌 요리사 해랑 씨가 왔대요. 수조석을 보고 찾아왔대요.");
    var r = rival(); if (r && r.day === s.day) L.push((c === RIVAL_FROM ? "광장 건너편에 경쟁 체인 '황금 포크'가 문을 열었어요. " : "") + "황금 포크가 이번 주에 " + J(D.DISH[r.dish].name, "을/를") + " 반값에 판대요. 그 요리는 주문이 좀 줄 거예요.");
    FEST.forEach(function (f) { var left = f.cd - c; if (left > 0 && left <= 3) L.push("게시판: " + left + "일 뒤 " + f.name + "! 그날은 " + D.RACES[f.race].name + " 손님이 두 배로 와요. " + D.RACES[f.race].name + " 입맛 요리와 재료를 미리 챙겨 두세요."); else if (!left) L.push("오늘은 " + f.name + "! " + D.RACES[f.race].name + " 손님이 두 배로 오고, 평판도 두 배로 올라요."); });
    shelf().forEach(function (k) { if (BOOKS[k].from === c && !q().books[k]) L.push("시장 진열대에 레시피북 '" + BOOKS[k].name + "'이 들어왔어요."); });
    if (c === 21) L.push("일주일 뒤가 입점 심사날이에요. 계약금과 마렌·베스파 평판을 챙겨요.");
  }
  // 정산 보고 한 줄 (js/scenes/settle.js)
  function report(T) {
    if (!on()) return null; var f = fest();
    if (T.build) return "오늘은 " + INTER[T.build].name + " 공사로 가게를 쉬었어요. 내일부터 " + INTER[T.build].races.map(function (r) { return D.RACES[r].name; }).join("·") + " 손님이 더 올 거예요.";
    if (f) return "오늘 " + f.name + " 덕분에 " + D.RACES[f.race].name + " 손님이 " + (T.byRace[f.race] || 0) + "명이나 왔어요!";
    var r = rival(); if (r && r.day === S().day) return "황금 포크가 " + GB.ui.josa(D.DISH[r.dish].name, "을/를") + " 반값에 팔아서 그 요리 주문이 줄었어요. 다른 요리를 입간판에 적어 보면 어떨까요?";
    return null;
  }
  return { BOOKS: BOOKS, INTER: INTER, FEST: FEST, on: on, bookOf: bookOf, shelf: shelf, buyBook: buyBook, hasBook: function (k) { return on() && !!q().books[k]; }, bookRows: bookRows, interior: interior, building: building, build: build, interRows: interRows,
    fest: fest, boost: boost, repMul: repMul, rival: rival, rivalCut: rivalCut, order: order, morning: morning, news: news, report: report, fill: fill };
})();

/* 레노의 리뷰 — 2장 단골 레노(베스파, 동그란 안경, 구석 자리, 국물 먼저)는 사실 평론가. 그가 먹은 요리의 별로 28일째 리뷰 별(1~5)을 매겨요
   별 = 먹은 요리 별 평균 (★1 → 1, ★3 → 4) + 특별 요리를 배웠으면 1 (우리가 정함). 한 번도 못 먹었으면 0 */
GB.leno = (function () {
  function S() { return GB.state.get(); }
  function list() { var s = S(); return s.ch2 && s.ch2.leno || []; }
  function ate(k, t) { if (k !== "leno" || !t) return; var s = S(); s.ch2 = s.ch2 || {}; (s.ch2.leno = s.ch2.leno || []).push(t.stars || 1); }
  function review() {
    var L = list(), n = L.length; if (!n) return { stars: 0, n: 0, lines: ["한 번도 이 집 국물을 못 맛봤다."] };
    var avg = L.reduce(function (a, b) { return a + b; }, 0) / n, r = S().reg && S().reg.leno, sp = !!(r && r.st >= 5), st = Math.max(1, Math.min(5, Math.round(1 + (avg - 1) * 1.5) + (sp ? 1 : 0)));
    var lines = st >= 4 ? ["광장 한가운데, 국물부터 다른 집.", "시큼한 절임 한 접시에 날개가 떨렸다.", "다섯 종족이 한 식탁에 앉는 곳."] : st >= 3 ? ["국물은 정직하고 손은 빠르다.", "아직 서툰 접시도 있지만 정이 있다.", "다시 올 이유가 있는 집."] : ["바쁜 저녁, 접시가 서둘렀다.", "가능성은 보인다.", "다음 계절에 다시 와 보겠다."];
    if (!sp) lines = lines.slice(0, 2).concat(["단 하나, 베스파의 맛이 아쉽다."]);
    return { stars: st, n: n, avg: avg, lines: lines };
  }
  return { ate: ate, review: review, list: list };
})();
