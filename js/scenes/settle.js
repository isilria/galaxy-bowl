/* 하루 정산 — 영업이 끝나면 지점장이 주인(플레이어)에게 오늘을 보고해요
   매출·팁·재료비·연료비·광고비, 7일마다 임대료·급여(명세서)·빚, 연체와 급전, 종족별 평판, 손님 한 줄 리뷰
   장부는 탭 셋: 오늘 / 이번 주 / 1장 전체 */
GB.scenes.settle = (function () {
  var D = GB.data, C = GB.crew, tab = "day", gone = [];
  var sum = null, rep = null;          // 장부, 보고 대사

  function compute() {
    var s = GB.state.get(), R = GB.state.RULES, rows = [];
    var L = s.today.late, closed = GB.crew.closed() && !s.today.sales;
    if (closed) rows.push({ name: "오늘은 쉰 날", v: 0 }); else rows.push({ name: (L ? "저녁" : "오늘") + " 매출 (손님 " + (s.today.served - (L && L.served || 0)) + "명)", v: s.today.sales - (L && L.sales || 0) });
    if (L) rows.push({ name: "심야 매출 (손님 " + (L.served || 0) + "명)", v: L.sales || 0 });
    if (s.today.tips) rows.push({ name: "팁", v: s.today.tips });
    var dv = s.today.deliv || 0; if (s.today.ingredient - dv > 0) rows.push({ name: "식재료 산 돈", v: -(s.today.ingredient - dv) });
    if (dv) rows.push({ name: "배달시킨 재료", v: -dv });
    if (s.today.fuel) rows.push({ name: "원정 연료비", v: -s.today.fuel });
    if (s.today.ads) rows.push({ name: "입간판·광고", v: -s.today.ads });
    if (GB.sg && GB.sg.cost(s.today)) rows.push({ name: "SG씨 기타 연주", v: -GB.sg.cost(s.today) });
    if (s.today.facility) rows.push({ name: "시설", v: -s.today.facility });
    if (s.today.evFine) rows.push({ name: "위생 벌금", v: -s.today.evFine });
    var sold = s.today.sold || 0; if (s.today.gear + sold) rows.push({ name: "장비", v: -(s.today.gear + sold) });
    if (sold) rows.push({ name: "장비 판 돈", v: sold });
    if (s.today.items) rows.push({ name: "물약·도구", v: -s.today.items });
    if (s.today.fired) rows.push({ name: "나간 직원 급여", v: -s.today.fired });
    if (s.today.extraPay) rows.push({ name: GB.ch.w("early"), v: -s.today.extraPay });
    var last = s.day >= R.lastDay;
    if (s.settledDay === s.day && s.today.paid) return Object.assign({ rows: rows, last: last }, s.today.paid);      // 이미 정산한 날은 적어 둔 대로
    var d = C.dueOn(s.day), slips = s.day % 7 === 0 ? C.slips() : [];
    return { rows: rows, bills: C.bills(s.day), slips: slips, debt: d.debt, fee: d.fee, due: d.debt + d.fee, week: s.day % 7 === 0, last: last };
  }
  function billSum() { return sum.bills.reduce(function (a, b) { return a + b.v; }, 0); }

  // 갚는 날 돈이 모자라면 도크에게 급전을 빌릴지 먼저 물어봐요 (1장에서 한 번)
  function needAsk() { var s = GB.state.get(); return s.settledDay !== s.day && sum.due > 0 && s.cash - billSum() < sum.due && !s.loan && !sum.last && GB.ch.n() === 1; }
  function askLoan(done) {
    var s = GB.state.get(), R = GB.state.RULES, ui = GB.ui, short = sum.due - (s.cash - billSum()), can = short <= R.loanGet;
    ui.balloon({ title: "갚을 돈이 " + ui.won(short) + " 모자라요", closable: false, content: GB.spr.hasFace("dok") ? ui.el("img", { class: "dok-face", src: GB.config.assetDir + "face_dok_normal.webp", alt: "도크" }) : null,
      text: can ? "도크가 급전 " + GB.ui.josa(ui.won(R.loanGet), "을/를") + " 빌려준대요. 다음 주에 " + GB.ui.josa(ui.won(R.loanBack), "을/를") + " 갚으면 돼요. 1장에서 한 번만 빌릴 수 있어요." + " 안 빌려도 가게는 그대로예요. 도크가 장사 밑천 " + ui.won(R.lateKeep) + "만 남기고 가져가고, 못 갚은 돈에는 밤마다 " + (Math.round(R.lateRate * 1000) / 10) + "% 연체 이자가 붙어요."
        : "급전 " + GB.ui.josa(ui.won(R.loanGet), "을/를") + " 빌려도 모자라요. 가게는 그대로 열어요. 도크가 장사 밑천 " + ui.won(R.lateKeep) + "만 남기고 가져가고, 못 갚은 돈에는 밤마다 " + (Math.round(R.lateRate * 1000) / 10) + "% 연체 이자가 붙어요.",
      buttons: can ? [{ label: "안 빌리기", onClick: done }, { label: "급전 빌리기", cls: "primary", onClick: function () { s.loan = { day: s.day + 7, amt: R.loanBack }; s.today.loan = R.loanGet; GB.state.addCash(R.loanGet); GB.sfx.play("coin"); done(); } }] : [{ label: "알겠어요", cls: "primary", onClick: done }] });
  }

  function apply() {
    var s = GB.state.get(), R = GB.state.RULES;
    if (s.settledDay === s.day) { gone = s.today.gone || []; return; }   // 두 번 빼지 않게
    var share = C.night();                      // 피로·사기, 오늘 팁 나눔 몫
    s.today.shared = share;
    if (sum.week) sum.slips = C.slips(), sum.bills = C.bills(s.day);     // 오늘 팁까지 넣어서 다시
    s.cash -= billSum();
    sum.bills.forEach(function (b) { if (b.loan) s.loan.amt = 0, s.loan.day = 99; });
    sum.paidDue = 0;
    var it = C.interest(); sum.interest = it; if (it && sum.due) { sum.fee += it; sum.due += it; }      // 기한 지난 원금에 오늘 밤 연체 이자
    if (sum.due) {
      if (s.cash >= sum.due) { var p = C.payIn(sum.due); s.cash -= p.n; s.overdue = 0; sum.paidDue = p.n; }
      else {      // 0.8.53: 가게를 잃지 않아요. 장사 밑천만 남기고 낼 수 있는 만큼 내고, 못 낸 원금에는 밤마다 연체 이자 (예전: 두 번째 연체나 28일째에 모자라면 실패)
        var q = C.payIn(Math.max(0, Math.min(s.cash - R.lateKeep, sum.due))); s.cash -= q.n; sum.paidDue = q.n; sum.late = true; s.lates = (s.lates || 0) + 1; s.overdue = Math.max(0, sum.debt - q.prin);
      }
    }
    gone = [];
    if (sum.week) GB.state.hiredList().forEach(function (k) { if (C.cond(k).mor <= 0) { gone.push(D.STAFF[k].name); C.leave(k); } else C.cond(k).tips = 0; });
    s.today.gone = gone;
    s.today.paid = { bills: sum.bills, slips: sum.slips, debt: sum.debt, fee: sum.fee, due: sum.due, week: sum.week, paidDue: sum.paidDue, late: !!sum.late, interest: sum.interest || 0 };
    var T = s.today, bill = function (f) { return sum.bills.filter(f).reduce(function (a, b) { return a + b.v; }, 0); };
    s.hist = (s.hist || []).filter(function (h) { return h.d !== s.day; }).concat([{ d: s.day, inn: T.sales + T.tips, ing: T.ingredient, trip: T.fuel, etc: T.ads + T.facility + (T.evFine || 0) + (GB.sg ? GB.sg.cost(T) : 0), gear: T.gear + T.items, pay: bill(function (b) { return b.slip; }) + (T.fired || 0), rent: bill(function (b) { return !b.slip; }), debt: sum.paidDue + (T.extraPay || 0), cash: s.cash, repaid: s.repaid }]);
    s.settledDay = s.day;
    s.phase = "정산";
    GB.state.save();
    GB.layout.refreshHud();
  }
  // 가게를 잃었을 때: 이번 주 첫날이나 1일차부터 다시. 2장은 마지막 주 첫날(22일차)이나 2장 1일차부터
  function failBalloon() {
    var s = GB.state.get(), ui = GB.ui, w = GB.state.weekSnap(), R = GB.state.RULES, two = GB.ch.n() === 2;
    if (w && (w.day > s.day || w.failed || (w.ch || 1) !== GB.ch.n())) w = null;
    var sh = two ? GB.chap.short(s.rep) : [], why = two ? (s.repaid < R.debtTotal ? "28일째에 계약금 " + GB.ui.josa(ui.won(R.debtTotal - s.repaid), "을/를") + " 다 못 냈어요." : sh.map(function (r) { return D.RACES[r].name; }).join("·") + " 손님 평판이 별 " + GB.chap.GOAL2.pass + "개에 못 미쳐서 입점 심사에서 떨어졌어요.")
      : sum.last ? "28일째에 남은 빚 " + GB.ui.josa(ui.won(R.debtTotal - s.repaid), "을/를") + " 다 못 갚았어요." : "빚을 두 번 못 갚아서 도크가 가게 문을 닫았어요.";
    ui.balloon({ title: two ? "입점 심사에서 떨어졌어요" : "가게를 잃었어요", closable: false, text: why + " 지점장은 아직 포기 안 했어요. 어디서부터 다시 할까요?",
      buttons: (two ? [{ label: "2장 1일차부터", onClick: function () { GB.ch.backToChap(); GB.go("day"); } }] : [{ label: "1일차부터", onClick: function () { GB.state.reset(); GB.go("day"); } }]).concat(w ? [{ label: GB.ch.dt(w.day) + "부터", cls: "primary", onClick: function () { GB.state.backToWeek(); GB.go("day"); } }] : []) });
  }

  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  // 지점장 보고 대사 만들기
  // 지점장 보고: 오늘 성적 한 줄 + 막힌 곳 하나 + 고칠 방법 하나 (자세한 숫자는 옆 장부에)
  function report() {
    var s = GB.state.get(), R = GB.state.RULES, T = s.today, L = [];
    var earn = T.sales + T.tips, late = T.late;
    if (GB.crew.closed() && !T.sales) L.push(T.build ? "주인님, 오늘은 공사 날이라 가게 문을 닫았어요. 망치 소리를 들으며 푹 쉬었어요." : "주인님, 오늘은 가게를 쉬었어요. 푹 잤더니 몸이 한결 가벼워요. 다음부터는 이렇게 지치기 전에 쉴게요."); else L.push("주인님, " + (GB.ch.n() === 2 ? "2장 " : "") + GB.ch.dt() + " 보고드려요. 손님 " + T.served + "명이 드시고 가셨고, " + GB.ui.won(earn) + " 벌었어요." +
      (T.bestCombo >= 2 ? " 오늘 최고 연속은 " + T.bestCombo + "번이에요." : "") +
      (T.huntDishes ? " 사냥해 온 재료로 만든 요리는 " + T.huntDishes + "접시 나갔어요." : ""));
    if (late) L.push("그중 심야영업은 손님 " + (late.served || 0) + "명에 " + GB.ui.josa(GB.ui.won((late.sales || 0) + (late.tips || 0)), "이에요/예요") + ". 늦게까지 서 있었더니 피로가 안 풀렸어요. 지금 제 피로는 " + GB.ui.josa(C.cond("owner").fat, "이에요/예요") + "." + (C.cond("owner").fat >= 100 ? " …내일은 못 일어날 것 같아요." : ""));
    if (!(GB.crew.closed() && !T.sales)) { var b = bottleneck(s, T); L.push(b.problem); L.push(b.fix); }
    // 돈이 오간 큰일만 덧붙임 (빚 갚는 날·마지막 날)
    var won = GB.ui.won;
    if (sum.due && !(GB.ch.n() === 2 && !sum.late)) L.push(s.failed ? "그리고… 돈이 모자라서 빚 " + GB.ui.josa(won(sum.due), "을/를") + " 못 갚았어요. 죄송해요, 주인님." : sum.late ? "돈이 모자라서 오늘 갚을 " + won(sum.due) + " 가운데 " + won(sum.paidDue || 0) + "만 냈어요. 못 갚은 " + won(s.overdue || 0) + "에는 밤마다 " + (Math.round(R.lateRate * 1000) / 10) + "% 연체 이자가 붙어요. 가게는 그대로 열어요. 장부의 '" + GB.ch.w("early") + "'로 언제든 먼저 낼 수 있어요." : "그리고 빚 " + GB.ui.josa(won(sum.debt), "을/를") + " 갚았어요." + (sum.fee ? " 연체 이자 " + won(sum.fee) + "도 냈어요." : "") + (s.repaid >= R.debtTotal ? " 빚을 모두 갚았어요!" : " 이제 " + won(R.debtTotal - s.repaid) + " 남았어요."));
    if (GB.ch.n() === 2 && sum.due && !sum.late) L.push("계약금을 모두 냈어요!");
    if (GB.ch.n() === 2 && s.day >= R.lastDay && s.repaid >= R.debtTotal && GB.chap.short(s.rep).length) L.push(GB.chap.short(s.rep).map(function (r) { return D.RACES[r].name; }).join("·") + " 손님 평판이 별 " + GB.chap.GOAL2.pass + "개가 안 돼서 입점 심사가 보류됐어요. 별 " + GB.chap.GOAL2.pass + "개가 되는 날 다시 심사해요.");
    var ch2 = GB.ch2 && GB.ch2.report(T); if (ch2) L.push(ch2);
    if (GB.evt) GB.evt.report(T).forEach(function (x) { L.push(x); });      // 손님 사건·축제·두리·이동상인
    if (!sum.due && sum.interest) L.push("밀린 빚 " + won(s.overdue || 0) + "에 오늘 밤 연체 이자 " + GB.ui.josa(won(sum.interest), "이/가") + " 붙었어요. 지금까지 쌓인 이자는 " + GB.ui.josa(won(s.lateFee || 0), "이에요/예요") + ".");
    if (sum.week && sum.slips.length) L.push("직원 급여는 " + sum.slips.map(function (x) { return x.name + " " + won(x.sum); }).join(", ") + " 나갔어요. 명세서는 장부 '이번 주'에 있어요.");
    if (gone.length) L.push(GB.ui.josa(gone.join("·"), "이/가") + " 마음이 많이 지쳐서 가게를 떠났어요. 칭찬과 직원 식사를 챙겨 주시면 이런 일이 없을 거예요.");
    if (GB.sg && GB.sg.cost(T)) L.push("SG씨 기타 소리에 손님들 얼굴이 환했어요. 연주비로 " + won(GB.sg.cost(T)) + " 드렸어요.");
    if (T.shipLate) L.push("시키신 재료는 문을 닫고 나서 왔어요. 제가 받아서 창고에 넣어 뒀어요.");
    var rs = GB.research && GB.research.report(T); if (rs) L.push(rs);
    var ev = GB.eve && GB.eve.report(T); if (ev) L.push(ev);
    var care = GB.state.hiredList().concat(["owner"]).filter(function (k) { return C.tired(k); })[0], blue = C.blue()[0];
    if (ev && care === "owner" && (T.slips || T.burntTired)) ; else if (care && s.day % 7) L.push(care === "owner" ? "사실 저도 좀 지쳤어요. 피로가 " + GB.ui.josa(C.cond("owner").fat, "이라/라") + " 손이 굼떠요. 낮에 하루 쉬면 나아져요." : D.STAFF[care].name + " 피로가 " + GB.ui.josa(C.cond(care).fat, "이에요/예요") + ". 하루 '쉬기' 자리로 빼 주세요.");
    else if (blue) L.push(GB.ui.josa(D.STAFF[blue].name, "이/가") + " 그만둘까 고민하나 봐요. 고용 게시판의 '우리 직원'에서 칭찬해 주세요.");
    else if (GB.ch.n() === 2 && GB.ch.d() === 21 && !s.failed) L.push("일주일 뒤면 입점 심사날이에요. 계약금 " + GB.ui.josa(GB.ui.won(R.debtTotal), "을/를") + " 내고 마렌·베스파 평판이 별 3개면 통과래요. 레노 씨 리뷰도 별 하나가 걸려 있어요. 장부 '2장 전체'에 적어 뒀어요.");
    else if (GB.ch.n() === 1 && s.day === 21 && !s.failed) L.push("일주일 뒤면 1장 마지막 날이에요. 그날 도크가 장부를 넘겨 보면서 별 도장을 셋까지 찍어 준대요. 빚을 갚고도 " + GB.ui.josa(GB.ui.won(GB.chap.GOAL.cash), "이/가") + " 남으면 그중 하나래요. 나머지는 장부 '1장 전체'에 적어 뒀어요.");
    else if (GB.ch.n() === 1 && s.day === 7 && !s.failed) L.push("첫 주를 버텼어요! 내일은 소금 바다까지 갈 수 있어요." + (s.staff.rock.hired ? "" : " 바위돌도 고용 게시판에 와 있을 거예요."));
    return L;
  }

  function bottleneck(s, T) {
    var J = GB.ui.josa;
    var R = GB.state.RULES, C = [];
    var menu = GB.state.menu();
    var best = Object.keys(T.dishCount).sort(function (a, b) { return T.dishCount[b] - T.dishCount[a]; })[0];
    var unfam = menu.map(function (m) { return m.dish; }).filter(function (id) { return !D.DISH[id].kit && !GB.state.familiar(id); });
    unfam.sort(function (a, b) { return (T.dishCount[b] || 0) - (T.dishCount[a] || 0); });
    var practice = unfam[0] && D.DISH[unfam[0]];
    if (T.soldOut.length) C.push({ n: T.soldOut.length * 2 + T.noFood,
      problem: "오늘 막힌 곳은 재료예요. " + J(T.soldOut.join(", "), "이/가") + " 중간에 떨어졌어요.",
      fix: "낮에 시장에서 '지점장 말대로 사기'를 눌러 주시거나, 영업 중에 창고를 눌러 배달을 시켜 주세요. 배달비만 조금 더 내면 금방 와요." });
    if (T.angry) C.push({ n: T.angry * 1.5,
      problem: "오늘 막힌 곳은 기다림이에요. " + T.angry + "명이 음식을 기다리다 화가 나서 그냥 가셨어요.",
      fix: burnerTip(s) || "손님이 몰릴 때 주문 옆 '직접'을 눌러 같이 만들어 주시면 훨씬 빨라져요." });
    if (T.missed) C.push({ n: T.missed,
      problem: "오늘 막힌 곳은 자리예요. " + T.missed + "명이 자리가 없어서 돌아가셨어요.",
      fix: GB.shops.target() ? GB.ui.josa(GB.shops.target().name, "으로/로") + " 이사하면 자리가 " + GB.shops.seats(GB.shops.target().n) + "개예요. 이사 비용은 " + GB.ui.josa(GB.ui.won(GB.shops.target().move), "이에요/예요") + "." : "손님이 넘치니까 가격을 조금 올려도 괜찮아요. '준비 바꾸기'에서 바꿀 수 있어요." });
    if (T.noFood && !T.soldOut.length) {
      var pricey = menu.filter(function (m) { var pb = s.priceBook[m.dish]; return pb && pb.face === "no"; })[0];
      var lacking = leastHappyRace(s, T);
      C.push({ n: T.noFood,
        problem: "오늘 막힌 곳은 메뉴판이에요. " + T.noFood + "명이 메뉴판을 보고 그냥 나가셨어요.",
        fix: pricey ? J(D.DISH[pricey.dish].name, "이/가") + " 너무 비싸다는 얼굴이었어요. '준비 바꾸기'에서 가격을 조금 내려 보세요."
          : D.RACES[lacking].name + " 손님이 드실 게 없었나 봐요. " + RACE_TIP[lacking] });
    }
    if (T.lowStars >= 2 && practice) C.push({ n: T.lowStars,
      problem: "오늘 막힌 곳은 요리 솜씨예요. " + T.lowStars + "접시가 ★1로 나가서 아쉬워하셨어요.",
      fix: J(practice.name, "을/를") + " '직접'으로 ★3 " + R.familiarAt + "번 내 주시면 손에 익어서, 저한테 맡겨도 ★2 이상 나와요." });
    var bads = {};
    T.reviews.forEach(function (r) { if (!r.angry && r.taste === 0) { var k = r.race; bads[k] = bads[k] || { b: 0, g: 0, r: null }; if (r.band === "bad") { bads[k].b++; bads[k].r = r; } else if (r.band === "good") bads[k].g++; } });
    Object.keys(bads).forEach(function (k) {
      var x = bads[k];
      if (x.b > x.g) C.push({ n: x.b, problem: "오늘 막힌 곳은 " + D.RACES[k].name + " 손님 입맛이에요. \"" + x.r.text + "\" 하셨어요.", fix: RACE_TIP[k] });
    });
    var expect = GB.forecast ? GB.forecast().expect : 10;
    if (T.passers > 8 && T.entered < expect * 0.6) C.push({ n: (expect - T.entered) * 0.5,
      problem: "오늘 막힌 곳은 가게 앞이에요. " + T.passers + "명이 지나갔는데 " + T.entered + "명만 들어오셨어요.",
      fix: "입간판에 손님이 좋아하는 요리를 걸거나, 영업 중 '손 흔들기'를 눌러 주세요." });
    C.sort(function (a, b) { return b.n - a.n; });
    if (C.length) return C[0];
    return { problem: "오늘은 크게 막힌 곳이 없었어요. 잘하셨어요!",
      fix: practice ? "여유 있을 때 " + J(practice.name, "을/를") + " '직접'으로 ★3 내 보세요. " + R.familiarAt + "번이면 손에 익어서 저한테 맡겨도 맛있게 나와요."
        : "손님이 좋아하시니 가격을 조금 올려 봐도 괜찮을 것 같아요." };
  }

  // 돈이 있고 놓을 자리도 있으면, 기다림의 고칠 방법으로 더 큰 조리도구를 권해요
  function burnerTip(s) {
    var k = ["burner", "oven"].filter(function (x) { var q = GB.shops.next(x); return q && !GB.shops.why(x) && s.cash >= q.cost + 200; })[0], q = k && GB.shops.next(k);
    return q ? q.name + "(" + GB.ui.won(q.cost) + ")" + GB.ui.josa(q.name, "을/를").slice(q.name.length) + " 들이면 한 번에 " + q.n + "접시씩 만들 수 있어요. 낮에 조리도구 가게에서 살 수 있어요." : null;
  }
  var RACE_TIP = { terran: "따뜻한 국물 요리를 내면 좋아하실 거예요.", krag: "짜고 바삭한 요리가 있으면 좋아하실 거예요.", lumina: "달고 차가운 요리를 찾으세요.", maren: "날것이나 발효한 요리를 좋아하세요. 해랑 씨가 오면 회를 낼 수 있어요.", vespa: "시큼하고 톡 쏘는 맛을 찾으세요. 산성 열매 요리가 딱이에요." };
  function leastHappyRace(s, T) {
    var best = null;
    GB.ch.races().forEach(function (r) {
      var good = GB.state.menu().filter(function (m) { return D.DISH[m.dish].taste[r] === 2; }).length;
      var sc = good - (T.byRace[r] || 0) * 0.1;
      if (best === null || sc < best.sc) best = { r: r, sc: sc };
    });
    return best.r;
  }

  var view = { i: 0, shown: 0 };

  function nextLine() {
    if (view.shown < rep[view.i].length) { view.shown = rep[view.i].length; GB.voice.stop(); return; }
    if (view.i < rep.length - 1) { view.i++; view.shown = 0; GB.sfx.play("pencil", 0.6); talk(120); }
    scene.panel();
  }

  function talk(wait) { GB.voice.say("owner", rep[view.i], { cps: 38, mood: ownerMood().slice(1), wait: wait, typed: 1 }); }      // 솰랴솰랴 (js/snd/voice.js)

  // 보고할 때 지점장 표정: 번 날은 웃고, 밑진 날은 놀란 얼굴, 손님을 많이 놓친 날은 찡그린 얼굴
  function ownerMood() {
    if (!sum || !rep) return "";
    var T = GB.state.get().today, net = sum.rows.reduce(function (a, r) { return a + r.v; }, 0);
    if (view.i === 0 && rep.length > 1) return net > 0 ? "_happy" : "";
    return T.angry >= 4 ? "_angry" : net < 0 ? "_surprised" : view.i === rep.length - 1 ? "_happy" : "";
  }
  function line(k, v, cls) { return GB.ui.el("div", { class: "list-item" + (cls ? " " + cls : "") }, [GB.ui.el("span", { text: k }), GB.ui.el("span", { class: v < 0 ? "neg" : "pos", text: (v < 0 ? "−" : "+") + GB.ui.won(Math.abs(v)) })]); }
  function total(k, v) { return GB.ui.el("div", { class: "list-item total" }, [GB.ui.el("span", { text: k }), GB.ui.el("span", { text: (v < 0 ? "−" : "") + GB.ui.won(Math.abs(v)) })]); }
  function dayTab() {
    var ui = GB.ui, s = GB.state.get(), list = ui.el("div", { class: "list" });
    sum.rows.forEach(function (r) { list.appendChild(line(r.name, r.v)); });
    if (s.today.loan) list.appendChild(line("도크에게 빌린 돈", s.today.loan));
    sum.bills.forEach(function (b) { list.appendChild(line(b.name, -b.v)); });
    if (sum.due) list.appendChild(line(sum.late ? GB.ch.w("debt") + " " + GB.ch.w("pay") + " (" + (sum.paidDue ? "일부만" : "못 냄") + ")" : GB.ch.w("debt") + " " + GB.ch.w("pay") + (sum.fee ? " + 연체 이자" : ""), -(sum.paidDue || 0)));
    list.appendChild(total("남은 돈", s.cash));
    var H = s.today.hand; if (H && H.n) list.appendChild(ui.el("div", { class: "small-text", style: "font-size:16px;font-weight:700", text: "직접 만든 요리 " + H.n + "접시로 " + GB.ui.josa(ui.won(H.inn), "을/를") + " 벌었어요." + (H.tip ? " 그중 ★3 손맛 팁이 " + GB.ui.josa(ui.won(H.tip), "이에요/예요") + "." : "") }));
    if (s.today.shared) list.appendChild(ui.el("div", { class: "small-text", text: "오늘 팁 가운데 " + GB.ui.josa(ui.won(s.today.shared), "은/는") + " 직원 몫이에요. 7일째에 급여와 같이 나가요." }));
    return list;
  }
  // 이번 주: 날마다 번 돈·쓴 돈 막대, 급여 명세서, 주말에 나갈 돈
  function weekTab() {
    var ui = GB.ui, s = GB.state.get(), wk = Math.ceil(s.day / 7), h = (s.hist || []).filter(function (x) { return Math.ceil(x.d / 7) === wk; }), box = ui.el("div", { class: "list" });
    var out = function (x) { return x.ing + x.trip + x.etc + x.gear + x.pay + x.rent + x.debt; }, max = Math.max.apply(null, [100].concat(h.map(function (x) { return Math.max(x.inn, out(x)); })));
    box.appendChild(ui.el("div", { class: "wk" }, [1, 2, 3, 4, 5, 6, 7].map(function (i) {
      var d = (wk - 1) * 7 + i, x = h.filter(function (q) { return q.d === d; })[0], bar = function (v, c) { return ui.el("i", { class: c, style: "height:" + (x ? Math.max(3, v / max * 100) : 0) + "%" }); };
      return ui.el("div", { class: d === s.day ? "on" : "" }, [ui.el("div", { class: "bars" }, x ? [bar(x.inn, "in"), bar(out(x), "out")] : []), ui.el("span", { text: GB.ch.d(d) + "일" })]);
    })));
    box.appendChild(ui.el("div", { class: "wk-key" }, [ui.el("i", { class: "in" }), "들어온 돈", ui.el("i", { class: "out" }), "나간 돈"]));
    var add = function (f) { return h.reduce(function (a, x) { return a + f(x); }, 0); };
    box.appendChild(line("매출과 팁", add(function (x) { return x.inn; })));
    [["재료비·연료비", function (x) { return x.ing + x.trip; }], ["광고·시설", function (x) { return x.etc; }], ["장비·물약", function (x) { return x.gear; }], ["직원 급여", function (x) { return x.pay; }], ["임대료·급전", function (x) { return x.rent; }], [GB.ch.w("debt"), function (x) { return x.debt; }]].forEach(function (q) { var v = add(q[1]); if (v) box.appendChild(line(q[0], -v)); });
    if (sum.week) {
      if (sum.slips.length) box.appendChild(ui.el("div", { class: "sec", text: "급여 명세서" }));
      sum.slips.forEach(function (x) { box.appendChild(slip(x)); });
    } else {
      var day = wk * 7, g = GB.guide.due();
      box.appendChild(ui.el("div", { class: "sec", text: GB.ch.dt(day) + "에 나갈 돈" }));
      C.bills(day).forEach(function (b) { box.appendChild(line(b.name, -b.v)); });
      var d = C.dueOn(day); if (d.debt) box.appendChild(line(GB.ch.w("debt") + (d.fee ? " + 연체 이자" : ""), -(d.debt + d.fee)));
      box.appendChild(ui.el("div", { class: "list-item total" }, [ui.el("span", { text: g.more ? "더 모을 돈" : "준비됐어요" }), ui.el("span", { text: g.more ? ui.won(g.more) : "✓" })]));
    }
    return box;
  }
  function slip(x) {
    var ui = GB.ui;
    return ui.el("div", { class: "slip" }, [GB.bart.icon("", 40, x.k), ui.el("div", { class: "grow" }, [ui.el("b", { text: x.name }), ui.el("div", { text: "기본 주급" + (x.part ? "(일한 날만큼)" : "") + " " + ui.won(x.base) }), ui.el("div", { text: "팁 나눔 " + ui.won(x.tips) })]), ui.el("b", { class: "sum", text: ui.won(x.sum) })]);
  }
  // 1장(2장) 전체: 갚은 빚(낸 계약금)과 가진 돈 선 그래프, 미리 갚기
  function allTab() {
    var ui = GB.ui, s = GB.state.get(), RU = GB.state.RULES, off = GB.state.CH[GB.ch.n()].off, h = (s.hist || []).filter(function (x) { return x.d > off; }), box = ui.el("div", { class: "list" }), W = 300, H = 130;
    var top = Math.max(RU.debtTotal, Math.max.apply(null, [0].concat(h.map(function (x) { return x.cash; })))), X = function (d) { d -= off; return 8 + (d - 1) / Math.max(27, s.day - off - 1) * (W - 16); }, Y = function (v) { return H - 18 - Math.max(0, v) / top * (H - 30); };
    var path = function (f, c) { return '<polyline fill="none" stroke="' + c + '" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" points="' + h.map(function (x) { return X(x.d).toFixed(1) + "," + Y(f(x)).toFixed(1); }).join(" ") + '"/>' + (h.length ? '<circle r="5" fill="' + c + '" cx="' + X(h[h.length - 1].d) + '" cy="' + Y(f(h[h.length - 1])) + '"/>' : ""); };
    box.appendChild(ui.el("div", { class: "allchart", html: '<svg viewBox="0 0 ' + W + " " + H + '">' + RU.dueDays.concat([RU.lastDay]).map(function (d) { return '<line x1="' + X(d) + '" x2="' + X(d) + '" y1="8" y2="' + (H - 18) + '" stroke="#ff9aa6" stroke-dasharray="4 5" stroke-width="1.5"/><text x="' + X(d) + '" y="' + (H - 3) + '" fill="#fff" font-size="13" text-anchor="' + (d === RU.lastDay ? "end" : "middle") + '">' + GB.ch.d(d) + "일</text>"; }).join("") + path(function (x) { return x.repaid; }, "#ffc98a") + path(function (x) { return x.cash; }, "#8be8a8") + "</svg>" }));
    box.appendChild(ui.el("div", { class: "wk-key" }, [ui.el("i", { style: "background:#ffc98a" }), GB.ch.w("paid"), ui.el("i", { style: "background:#8be8a8" }), "가진 돈"]));
    box.appendChild(ui.el("div", { class: "list-item" }, [ui.el("span", { text: GB.ch.w("left") }), ui.el("b", { text: ui.won(RU.debtTotal - s.repaid) })]));
    box.appendChild(ui.el("div", { class: "list-item" }, [ui.el("span", { text: "남은 날" }), ui.el("b", { text: Math.max(0, RU.lastDay - s.day) + "일" })]));
    if (C.owed() > 0 && !s.failed && s.cash >= 100) box.appendChild(ui.button(GB.ch.w("early"), function () { GB.guide.payBox(function () { scene.panel(); }); }, "small"));
    GB.chap.box().forEach(function (n) { box.appendChild(n); });
    return box;
  }

  function stars(v) { var n = Math.round(v / 20); return "★".repeat(n) + "☆".repeat(5 - n); }

  var scene = {
    title: "", free: true,
    assetGroup: "report",
    enter: function () {
      var sv = GB.state.get(); if (GB.cargo.flush()) { sv.today.shipLate = true; GB.state.save(); }      // 문 닫고도 안 온 배달은 지점장이 받아서 창고에 넣어 둬요
      var self = this; sum = compute(); rep = null; view = { i: 0, shown: 0 }; tab = "day";
      function go() { var s0 = GB.state.get().settledDay !== GB.state.get().day; apply(); rep = report(); if (sum.week) tab = "week"; if (s0) GB.sfx.play(sum.late ? "lose" : sum.paidDue ? "stamp" : "page"); if (s0 && sum.paidDue) GB.sfx.play("coin", 0.7); talk(s0 ? sum.late || sum.paidDue ? 550 : 200 : 0); self.panel(); GB.stage.requestDraw(); }
      if (needAsk()) { GB.ui.setPanel([GB.ui.title(GB.ch.dt() + " 정산"), GB.ui.text("돈을 세는 중이에요…")]); askLoan(go); } else go();
    },
    panel: function () {
      var ui = GB.ui, s = GB.state.get(), R = GB.state.RULES;
      if (!rep) return;
      var list = tab === "day" ? dayTab() : tab === "week" ? weekTab() : allTab();
      var reps = ui.el("div", { class: "list" }, GB.ch.races().map(function (r) {
        var dlt = s.today.repDelta[r] || 0;
        return ui.el("div", { class: "list-item" }, [ui.el("span", { text: D.RACES[r].name + " 평판 " + stars(s.rep[r]) }),
          ui.el("span", { class: dlt > 0 ? "pos" : dlt < 0 ? "neg" : "", text: (dlt > 0 ? "+" : "") + Math.round(dlt * 10) / 10 })]);
      }));
      var revs = s.today.reviews.slice(-3).reverse().map(function (r) {
        return ui.el("div", { class: "list-item col" }, [ui.el("div", { class: "small-text", text: (r.who ? "단골 " + r.who : D.RACES[r.race].name + " 손님") + " · " + (r.dish || "") + (r.angry ? " · 화나서 감" : "") }), ui.el("div", { text: "\"" + r.text + "\"" })]);
      });
      if (GB.chap.late) GB.chap.late(); var done = view.i >= rep.length - 1, judged = (GB.ch.n() === 2 ? GB.chap.over() : sum.last) && !s.chap || GB.chap.lateShow && GB.chap.lateShow(), ready2 = !judged && !s.ch2told && GB.ch.canGo();      // 28일 뒤에 1장 빚을 다 갚은 날: 도크에게 가서 2장으로
      ui.setPanel([
        ui.title(GB.ch.dt() + " 장부"),
        ui.segmented([{ label: "오늘", value: "day" }, { label: "이번 주", value: "week" }, { label: GB.ch.n() + "장 전체", value: "all" }], tab, function (v) { tab = v; scene.panel(); }),
        list,
        tab === "day" ? ui.el("div", { class: "sec", text: "종족별 평판" }) : null,
        tab === "day" ? reps : null,
        tab === "day" && revs.length ? ui.el("div", { class: "sec", text: "손님 한마디" }) : null,
        tab === "day" && revs.length ? ui.el("div", { class: "list" }, revs) : null,
        ui.el("div", { class: "spacer" }),
        ui.el("div", { class: "sticky-bottom" }, [done ? ui.button(judged || ready2 ? "도크에게 보여 주기" : s.failed ? "다시 해 보기" : "다음 날로", function () {
          if (ready2) { s.ch2told = true; GB.state.save(); GB.go("chapter"); return; }
          if (judged) { GB.go("chapter"); return; }      // 1장 마지막 날: 도크가 별 도장을 찍어 줘요 (js/chapter/)
          if (s.failed) { failBalloon(); return; }
          GB.state.newDay(); GB.sfx.play("morning"); GB.go("day");
        }, "primary") : ui.button("보고 계속 듣기 (" + (view.i + 1) + "/" + rep.length + ")", nextLine, "primary"),
        done ? null : ui.button("보고 건너뛰기", function () { view.i = rep.length - 1; view.shown = 999; GB.voice.stop(); scene.panel(); }, "small")]),
      ]);
    },
    update: function (dt) {
      if (rep && view.shown < rep[view.i].length) view.shown = Math.min(rep[view.i].length, view.shown + dt * 38);
      return true;
    },
    bg: function (ctx, w, h, t) {
      var home = GB.assets.load("room_home");                  // 뒤에는 우리 가게. 말풍선과 지점장이 잘 보이게 살짝 어둡게
      if (home.ok) { GB.sart.cover(ctx, home.img, 0, 0, w, h); ctx.fillStyle = "rgba(24,16,40,.42)"; ctx.fillRect(0, 0, w, h); } else { ctx.fillStyle = "#1c1a38"; ctx.fillRect(0, 0, w, h); GB.drawStars(ctx, w, h, t, 9); }
    },
    draw: function (ctx, w, h, t) {
      var A = GB.assets, s = GB.state.get(), R = GB.state.RULES;
      var portrait = h > w * 0.9;
      // 지점장 (전신 그림 자리) — 주인에게 보고하는 장면
      var ch = Math.min(h * (portrait ? 0.46 : 0.78), w * 0.42), cw = ch * 0.55;
      var px = portrait ? w * 0.2 : w * 0.18, py = h * 0.96;
      ctx.save(); ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(px, py, cw * 0.6, cw * 0.15, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      var mood = "chr_owner_stand" + ownerMood(); if (!A.load(mood).ok) mood = "chr_owner_stand";
      if (A.load(mood).ok) { ctx.save(); ctx.translate(px, py); ctx.scale(1, 1 + 0.008 * Math.sin(t * 2.2)); A.draw(ctx, mood, 0, 0, cw * 1.35, ch, { anchor: "bottom", fit: true, showId: false }); ctx.restore(); }
      else GB.bart.unit(ctx, { id: "chr_owner_stand", key: "owner" }, px, py, Math.min(ch * 0.98, cw * 1.9), t, { vx: 0, vy: 1, bare: true });
      // 말풍선
      var bx = portrait ? w * 0.05 : w * 0.36, by = portrait ? h * 0.05 : h * 0.08;
      var bw = portrait ? w * 0.9 : w * 0.6, bh = portrait ? h * 0.36 : h * 0.5, tiny = !portrait && w < 520;
      if (tiny) { bx = w * 0.33; by = h * 0.04; bw = w * 0.64; bh = h * 0.66; }          // 좁은 화면: 말풍선을 키우고 달력 대신 한 줄로
      ctx.save();
      ctx.fillStyle = "#fffaf0"; ctx.strokeStyle = "#5b3620"; ctx.lineWidth = 3;
      A.roundRect(ctx, bx, by, bw, bh, 22); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      if (portrait) { ctx.moveTo(px - 14, by + bh - 1); ctx.lineTo(px + 14, by + bh - 1); ctx.lineTo(px, by + bh + 22); }
      else { ctx.moveTo(bx + 1, by + bh * 0.62); ctx.lineTo(bx + 1, by + bh * 0.8); ctx.lineTo(bx - 24, by + bh * 0.78); }
      ctx.closePath(); ctx.fill();
      var fs = Math.max(16, Math.min(22, bw * 0.045));
      ctx.fillStyle = "#8a4a14"; ctx.font = GB.font(Math.max(14, fs * 0.8));
      ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.fillText("지점장 보고", bx + 18, by + 14);
      var line = rep ? rep[view.i].slice(0, Math.floor(view.shown)) : "";
      ctx.fillStyle = "#2a1606"; ctx.font = GB.font(fs, 700);
      wrap(ctx, line, bx + 18, by + 18 + fs * 1.4, bw - 36, fs * 1.45);
      if (rep && view.shown >= rep[view.i].length) {
        ctx.fillStyle = "#a0521a"; ctx.font = GB.font(Math.max(14, fs * 0.78));
        ctx.textAlign = "right"; ctx.fillText(view.i < rep.length - 1 ? "눌러서 계속 ▶ " + (view.i + 1) + "/" + rep.length : "보고 끝 ✓", bx + bw - 18, by + bh - fs * 1.3 + Math.sin(t * 5) * 2);
      }
      ctx.restore();
      // 빚 막대 + 28일 달력
      var mw = w * 0.5, mx = portrait ? w * 0.44 : w * 0.42, my = portrait ? h * 0.52 : h * 0.66;
      if (portrait) { mw = w * 0.52; }
      if (tiny) { mw = w * 0.56; mx = w * 0.38; my = h * 0.82; }
      GB.sart.box(ctx, mx - 10, my - 34, mw + 20, h - my + 34, 16, "#fff8ea", 3, "#5b3620");      // 그림 위에서도 숫자가 잘 보이게
      ctx.fillStyle = "#3a2010"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = GB.font(15); ctx.fillText(GB.ch.w("paid") + " " + GB.ui.won(s.repaid) + " / " + GB.ui.won(R.debtTotal), mx + mw / 2, my - 15, mw);
      ctx.fillStyle = "#e4cfa9"; A.roundRect(ctx, mx, my, mw, 16, 8); ctx.fill();
      ctx.fillStyle = "#ee8a3c"; A.roundRect(ctx, mx, my, Math.max(16, mw * s.repaid / R.debtTotal), 16, 8); ctx.fill();
      if (tiny) { var due = R.dueDays.concat([R.lastDay]).filter(function (d) { return d >= s.day; })[0]; A.label(ctx, GB.ch.dt() + (due == null ? "" : due === s.day ? " · 오늘이 " + GB.ch.w("payDay") : " · 다음 " + GB.ch.w("payDay") + " " + GB.ch.dt(due)), mx + mw / 2, my + 34, 14); return; }
      var cell = Math.min(mw / 7.4, (h - my - 40) / 4.6), ox = mx + (mw - cell * 7.2) / 2, oy = my + 30;
      var off = GB.state.CH[GB.ch.n()].off;
      for (var d = 1 + off; d <= 28 + off; d++) {
        var c = (d - off - 1) % 7, r = Math.floor((d - off - 1) / 7), x = ox + c * cell * 1.03, y = oy + r * cell * 1.03;
        ctx.fillStyle = d < s.day ? "#bfe3b8" : d === s.day ? "#ffb55e" : "#f0dfbf";
        A.roundRect(ctx, x, y, cell, cell, 6); ctx.fill();
        if (R.dueDays.indexOf(d) >= 0 || d === R.lastDay) { ctx.strokeStyle = "#d9583f"; ctx.lineWidth = 2.5; ctx.stroke(); }
        ctx.fillStyle = "#3a2010"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.font = GB.font(Math.max(11, cell * 0.38));
        ctx.fillText(String(d - off), x + cell / 2, y + cell / 2);
      }
    },
    tap: function () { if (rep) nextLine(); },
    _lines: function () { return rep; }, fail: function () { sum = compute(); failBalloon(); },
  };

  // 줄바꿈 (띄어쓰기 우선, 긴 낱말은 글자 단위)
  function wrap(ctx, text, x, y, maxW, lh) {
    var words = text.split(" "), line = "";
    words.forEach(function (wd) {
      var test = line ? line + " " + wd : wd;
      if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, y); y += lh; line = wd; }
      else line = test;
      while (ctx.measureText(line).width > maxW) {
        var k = line.length; while (k > 1 && ctx.measureText(line.slice(0, k)).width > maxW) k--;
        ctx.fillText(line.slice(0, k), x, y); y += lh; line = line.slice(k);
      }
    });
    if (line) ctx.fillText(line, x, y);
  }
  return scene;
})();
