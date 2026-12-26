/* 지점장 안내 — 오늘 할 일 셋 + 빚(갚는 날)과 다음 가게 이사까지 남은 돈
   낮 화면에서는 아래 쪽지에 늘 보이고, 누르면 풍선창으로 자세히 나와요. 다른 화면에서는 위쪽 지점장 얼굴을 눌러요.
   할 일은 그날 처음 볼 때 정해서 state.today.guide 에 저장해요 (하루 동안 안 바뀜) */
GB.guide = (function () {
  function S() { return GB.state.get(); }
  function net() { var T = S().today; return T.sales + T.tips - T.ingredient - T.fuel - T.ads - T.facility - T.gear - T.items - (GB.sg ? GB.sg.cost(T) : 0); }   // 오늘 남긴 돈

  // 다음 갚는 날과 그날 필요한 돈 (빚 + 임대료 + 주급)
  function due() {
    var s = S(), R = GB.state.RULES, C = GB.crew, d = R.dueDays.filter(function (x) { return x >= s.day; })[0];
    var day = d || (s.repaid >= R.debtTotal ? Math.ceil(s.day / 7) * 7 : GB.ch.n() === 2 && s.day > R.lastDay ? R.lastDay + Math.ceil((s.day - R.lastDay) / 7) * 7 : Math.max(R.lastDay, s.day)), q = C.dueOn(day), bills = C.bills(day), other = bills.reduce(function (a, b) { return a + b.v; }, 0), need = q.debt + q.fee + other;
    if (s.settledDay === s.day && day === s.day) return { day: day, need: 0, more: 0, left: 0, debt: q.debt, fee: q.fee, bills: bills };
    return { day: day, left: day - s.day, need: need, more: Math.max(0, need - s.cash), debt: q.debt, fee: q.fee, bills: bills };
  }
  function when(n) { return n === 0 ? "오늘" : n === 1 ? "내일" : n + "일 뒤"; }

  function make() {
    var s = S(), D = GB.data, expect = GB.forecast ? GB.forecast().expect : 8, d = due();
    var menu = GB.state.menu().map(function (m) { return m.dish; }).filter(function (id) { return !D.DISH[id].kit; });
    var fresh = menu.filter(function (id) { var u = D.DISH[id].unlock; return u.day === s.day && s.day > 1; })[0];
    var learn = menu.filter(function (id) { return !GB.state.familiar(id) && GB.state.servings(D.DISH[id]) > 0; }).sort(function (a, b) { return (s.mastery[b] || 0) - (s.mastery[a] || 0); })[0];
    var tryIt = tryNew(s, d);
    var second = tryIt ? { k: "do", id: tryIt } : fresh ? { k: "sell", id: fresh } : s.day % 2 === 0 && learn ? { k: "star", id: learn, from: s.mastery[learn] || 0 } : { k: "serve", n: Math.max(3, Math.round(expect * 0.7)) };
    // 갚는 날까지 하루에 얼마씩 남기면 되는지. 이미 넉넉하면 가게 넓히기 쪽으로
    var goal = d.more > 0 ? d.more / (d.left + 1) : Math.max(0, (GB.shops.target() ? GB.shops.target().move : 0) + d.need - s.cash) / 10;
    var earn = Math.max(50, Math.min(600, Math.ceil(goal / 5) * 5));
    return { day: s.day, ing: expect, second: second, earn: earn, done: {} };
  }
  // 새로 열린 것을 한 번씩 권해요 (해 보면 다시 안 나와요)
  var DO = { move: "다음 가게로 이사하기", tools: "조리도구 가게 구경하기", potion: "물약 하나 만들어 보기", hire: "고용 게시판에서 직원 구하기", gear: "장비 하나 사 입기", late: "저녁 마치고 심야영업 열어 보기", belt: "새 원정지에 다녀오기" };
  function tryNew(s, d) {
    var spare = s.cash - d.need, D = s.did;
    var to = GB.shops.target(); if (to && spare >= to.move + 100) return "move";
    if (s.day >= 8 && !D.belt && s.cash >= 40) return "belt";
    if (!D.late && GB.late.open() && GB.crew.cond("owner").fat <= 40) return "late";
    if (!D.hire && GB.crew.applicants().length && (s.day >= 8 || spare > 200)) return "hire";
    if (!D.tools && s.day >= 3 && spare >= 350) return "tools";
    if (!D.potion && s.day >= 2 && s.cash >= 60) return "potion";
    if (!D.gear && s.day >= 5 && spare >= 180) return "gear";
    return null;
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
    if (q.k === "do" ? (q.id === "move" ? s.movedDay === s.day : s.did[q.id]) : q.k === "sell" ? T.dishCount[q.id] > 0 : q.k === "star" ? (s.mastery[q.id] || 0) > q.from : T.served >= q.n) g.done.second = true;
    if (net() >= g.earn) g.done.earn = true; else if (T.served) g.done.earn = false;
    var rq = GB.reg && GB.reg.todo();
    return [
      { text: g.done.ing ? "재료 넉넉히 챙기기" : "재료 " + (g.ing - have) + "접시 더 구하기", done: !!g.done.ing },
      rq || { text: q.k === "do" ? DO[q.id] : q.k === "sell" ? "새 요리 " + D.DISH[q.id].name + " 팔기" : q.k === "star" ? D.DISH[q.id].name + " 직접 ★3 만들기" : "손님 " + q.n + "명 대접하기", done: !!g.done.second },
      { text: "오늘 " + GB.ui.won(g.earn) + " 남기기", done: !!g.done.earn },
    ];
  }
  function goals() {
    var s = S(), d = due(), to = GB.shops.target(), more = to ? Math.max(0, to.move - s.cash) : 0;
    return [
      { name: GB.ch.w("debt") + "·임대료", text: d.more > 0 ? when(d.left) + " " + GB.ui.won(d.more) + " 더" : when(d.left) + " · 다 모았어요", rate: d.need ? Math.min(1, s.cash / d.need) : 1 },
      to ? { name: GB.ui.josa(to.name, "으로/로") + " 이사", text: more > 0 ? GB.ui.won(more) + " 더" : "다 모았어요", rate: Math.min(1, s.cash / to.move) } : { name: "이사", text: "제일 큰 가게예요", rate: 1 },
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
    if (!im.ok) GB.assets.when("face_owner_normal", function () { drawFace(cv); });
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
      ui.el("div", { class: "guide-sub", text: GB.ch.dt() + " 할 일" }), todoList(), goalList(),
      ui.el("div", { class: "guide-note", text: GB.ch.dt(d.day) + "에는 " + (d.debt ? GB.ch.w("debt") + " " + ui.won(d.debt) + (d.fee ? "(연체료 " + ui.won(d.fee) + " 더)" : "") + ", " : "") + GB.ui.josa(d.bills.map(function (b) { return b.name.replace("이번 주 ", "").replace(" (주급 + 팁 나눔)", "") + " " + ui.won(b.v); }).join(", "), "이/가") + " 나가요." }),
    ]), buttons: (GB.crew.owed() > 0 && S().cash >= 100 ? [{ label: GB.ch.w("early"), cls: "wood", onClick: function () { payBox(); } }] : []).concat([{ label: "알겠어요", cls: "wood go" }]) });
  }
  // 빚은 언제든 더 갚아도 돼요 (이자가 없어서 손해는 없고, 손에 돈이 줄어요)
  function payBox(done) {
    var ui = GB.ui, s = S(), left = GB.crew.owed(), d = due(), od = (s.overdue || 0) + (s.lateFee || 0);      // 연체 이자가 있으면 이자부터 갚아요
    var amts = [100, 500, 1000, 3000].filter(function (n) { return n <= s.cash && n <= left; }); if (left <= s.cash && amts.indexOf(left) < 0) amts.push(left);
    var box = ui.balloon({ title: GB.ch.w("early"), content: ui.el("div", { class: "b-col" }, [ui.text((od ? "밀린 빚 " + ui.won(s.overdue || 0) + "에 밤마다 연체 이자가 붙는 중이에요(쌓인 이자 " + ui.won(s.lateFee || 0) + "). 갚으면 이자부터 빠져요. " : "이자가 없어서 일찍 갚아도 손해는 없어요. ") + "다만 " + d.day + "일차에 " + GB.ui.josa(ui.won(d.need), "이/가") + " 꼭 필요하니 그만큼은 남겨 두세요. 가진 돈은 " + GB.ui.josa(ui.won(s.cash), "이에요/예요") + "."), ui.row(amts.map(function (n) { return ui.button(ui.won(n), function () { box.close(); GB.crew.payDebt(n); ui.toast("빚 " + GB.ui.josa(ui.won(n), "을/를") + " 갚았어요. 이제 " + ui.won(GB.crew.owed()) + " 남았어요", 2200); GB.sfx.play("stamp"); GB.sfx.play("coin", 0.7); refresh(); if (done) done(); }, "small primary"); }))]), buttons: [{ label: "안 갚기" }] });
  }
  // 지점장 얼굴 단추: 왼쪽 위 정보표 옆(#btn-guide)과 떠 있는 화면(영업·낮)에서 써요
  function button() {
    var ui = GB.ui, cv = ui.el("canvas", { width: 128, height: 128 }), b = ui.el("button", { type: "button", class: "rb sq guide-btn", "aria-label": "지점장 안내" }, [cv, ui.el("b", { text: count() })]);
    b.addEventListener("click", open); drawFace(cv); return b;
  }
  function count() { return todos().filter(function (q) { return q.done; }).length + "/3"; }
  function hud(name) {
    var b = document.getElementById("btn-guide"), show = ["market", "hunt", "shop", "settle", "hire", "gear", "tools", "potion"].indexOf(name) >= 0;
    b.style.display = show ? "" : "none"; if (GB.status) GB.status.hud(show);
    if (show) { drawFace(b.querySelector("canvas")); refresh(); }
  }
  function refresh() {
    if (GB.currentName === "title") return;
    Array.prototype.forEach.call(document.querySelectorAll(".guide-btn b, .nf b"), function (b) { b.textContent = count(); });
  }
  window.addEventListener("DOMContentLoaded", function () { document.getElementById("btn-guide").addEventListener("click", open); document.getElementById("btn-settings").appendChild(GB.icon("gear", 27)); hud("title"); });
  return { plan: plan, todos: todos, goals: goals, due: due, face: face, todoList: todoList, goalList: goalList, open: open, payBox: payBox, button: button, hud: hud, refresh: refresh };
})();
