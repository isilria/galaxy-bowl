/* 지점장 안내 — 오늘 할 일 셋 + 빚(갚는 날)과 가게 넓히기까지 남은 돈
   낮 화면에서는 아래 판에 늘 보이고, 다른 화면에서는 위쪽 지점장 얼굴을 누르면 풍선창으로 나와요.
   할 일은 그날 처음 볼 때 정해서 state.today.guide 에 저장해요 (하루 동안 안 바뀜) */
GB.guide = (function () {
  var EXPAND = 2000;            // 가게 넓히기(2단계) 값 — 기획서. 넓히기는 개발 5단계에서 열려요
  function S() { return GB.state.get(); }
  function net() { var T = S().today; return T.sales + T.tips - T.ingredient - T.fuel - T.ads - T.facility; }   // 오늘 남긴 돈

  // 다음 갚는 날과 그날 필요한 돈 (빚 + 임대료 + 주급)
  function due() {
    var s = S(), R = GB.state.RULES, d = R.dueDays.filter(function (x) { return x >= s.day; })[0];
    var day = d || Math.max(R.lastDay, s.day), debt = d ? R.duePay : R.debtTotal - s.repaid;
    var rent = s.shopStage >= 2 ? 600 : R.rentWeek, need = debt + rent + GB.state.weeklyWages();
    if (s.settledDay === s.day && day === s.day) return { day: day, need: 0, more: 0, left: 0, debt: debt, rent: rent };
    return { day: day, left: day - s.day, need: need, more: Math.max(0, need - s.cash), debt: debt, rent: rent };
  }
  function when(n) { return n === 0 ? "오늘" : n === 1 ? "내일" : n + "일 뒤"; }

  function make() {
    var s = S(), D = GB.data, expect = GB.forecast ? GB.forecast().expect : 8, d = due();
    var menu = GB.state.menu().map(function (m) { return m.dish; });
    var fresh = menu.filter(function (id) { var u = D.DISH[id].unlock; return u.day === s.day && s.day > 1; })[0];
    var learn = menu.filter(function (id) { return !GB.state.familiar(id) && GB.state.servings(D.DISH[id]) > 0; }).sort(function (a, b) { return (s.mastery[b] || 0) - (s.mastery[a] || 0); })[0];
    var second = fresh ? { k: "sell", id: fresh } : s.day % 2 === 0 && learn ? { k: "star", id: learn, from: s.mastery[learn] || 0 } : { k: "serve", n: Math.max(3, Math.round(expect * 0.7)) };
    // 갚는 날까지 하루에 얼마씩 남기면 되는지. 이미 넉넉하면 가게 넓히기 쪽으로
    var goal = d.more > 0 ? d.more / (d.left + 1) : Math.max(0, EXPAND + d.need - s.cash) / 10;
    var earn = Math.max(50, Math.min(600, Math.ceil(goal / 5) * 5));
    return { day: s.day, ing: expect, second: second, earn: earn, done: {} };
  }
  function plan() {
    var T = S().today;
    if (!T.guide || T.guide.day !== S().day) T.guide = make();
    return T.guide;
  }
  // 할 일 셋: { text, done }
  function todos() {
    var s = S(), T = s.today, g = plan(), D = GB.data, have = GB.state.plates(), q = g.second, josa = GB.ui.josa;
    if (have >= g.ing || T.served >= g.ing) g.done.ing = true;
    if (q.k === "sell" ? T.dishCount[q.id] > 0 : q.k === "star" ? (s.mastery[q.id] || 0) > q.from : T.served >= q.n) g.done.second = true;
    if (net() >= g.earn) g.done.earn = true; else if (T.served) g.done.earn = false;
    return [
      { text: g.done.ing ? "재료 넉넉히 챙기기" : "재료 " + (g.ing - have) + "접시 더 구하기", done: !!g.done.ing },
      { text: q.k === "sell" ? "새 요리 " + D.DISH[q.id].name + " 팔기" : q.k === "star" ? D.DISH[q.id].name + " 직접 ★3 만들기" : "손님 " + q.n + "명 대접하기", done: !!g.done.second },
      { text: "오늘 " + GB.ui.won(g.earn) + " 남기기", done: !!g.done.earn },
    ];
  }
  function goals() {
    var s = S(), d = due(), more = Math.max(0, EXPAND - s.cash);
    return [
      { name: "빚·임대료", text: d.more > 0 ? when(d.left) + " " + GB.ui.won(d.more) + " 더" : when(d.left) + " · 다 모았어요", rate: d.need ? Math.min(1, s.cash / d.need) : 1 },
      { name: "가게 넓히기", text: s.shopStage >= 2 ? "넓혔어요" : more > 0 ? GB.ui.won(more) + " 더" : "다 모았어요", rate: s.shopStage >= 2 ? 1 : Math.min(1, s.cash / EXPAND) },
    ];
  }

  function face(size) {          // 지점장 얼굴 (그림이 오면 face_owner_normal)
    var cv = GB.ui.el("canvas", { width: 128, height: 128, class: "guide-face" });
    if (size) cv.style.width = cv.style.height = size + "px";
    drawFace(cv); return cv;
  }
  function drawFace(cv) {
    var c = cv.getContext("2d"), n = cv.width, im = GB.assets.load("face_owner_normal");
    c.clearRect(0, 0, n, n); c.save(); c.beginPath(); c.arc(n / 2, n / 2, n / 2 - 3, 0, 7); c.fillStyle = "#ffe0b0"; c.fill(); c.clip();
    if (im.ok) GB.sart.cover(c, im.img, 0, 0, n, n); else GB.bart.unit(c, { id: "chr_owner_stand", key: "owner" }, n / 2, n * 1.5, n * 1.48, 1, { vx: 0, vy: 1 });
    c.restore(); c.beginPath(); c.arc(n / 2, n / 2, n / 2 - 3, 0, 7); c.lineWidth = 6; c.strokeStyle = "#7a4a2a"; c.stroke();
  }
  function todoList() {
    return GB.ui.el("div", { class: "todo" }, todos().map(function (q) { return GB.ui.el("div", { class: q.done ? "on" : "" }, [GB.ui.el("i"), GB.ui.el("span", { text: q.text })]); }));
  }
  function goalList() {
    return GB.ui.el("div", { class: "goals" }, goals().map(function (g) {
      return GB.ui.el("div", {}, [GB.ui.el("div", { class: "g-top" }, [GB.ui.el("b", { text: g.name }), GB.ui.el("span", { text: g.text })]), GB.ui.el("div", { class: "g-bar" }, [GB.ui.el("i", { style: "width:" + Math.round(g.rate * 100) + "%" })])]);
    }));
  }
  function open() {
    var d = due(), ui = GB.ui;
    ui.balloon({ cls: "cream", title: "지점장 안내", content: ui.el("div", { class: "b-col" }, [
      ui.el("div", { class: "guide-sub", text: S().day + "일차 할 일" }), todoList(), goalList(),
      ui.el("div", { class: "guide-note", text: d.day + "일차에는 빚 " + ui.won(d.debt) + "과 임대료 " + ui.won(d.rent) + (GB.state.weeklyWages() ? ", 직원 주급 " + ui.won(GB.state.weeklyWages()) : "") + "이 나가요." }),
    ]), buttons: [{ label: "알겠어요", cls: "wood go" }] });
  }
  // 위쪽 지점장 얼굴 단추: 시작 화면·낮 화면·전투에서는 숨김
  function hud(name) {
    var b = document.getElementById("btn-guide"), show = ["market", "hunt", "shop", "settle"].indexOf(name) >= 0;
    b.style.display = show ? "" : "none";
    if (show) { drawFace(b.querySelector("canvas")); refresh(); }
  }
  function refresh() {
    var b = document.getElementById("btn-guide"); if (!b || b.style.display === "none") return;
    b.querySelector("b").textContent = todos().filter(function (q) { return q.done; }).length + "/3";
  }
  window.addEventListener("DOMContentLoaded", function () { document.getElementById("btn-guide").addEventListener("click", open); hud("title"); });
  return { plan: plan, todos: todos, goals: goals, due: due, face: face, todoList: todoList, goalList: goalList, open: open, hud: hud, refresh: refresh };
})();
