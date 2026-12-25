/* 심야영업 — 저녁을 마친 뒤 그날그날 열지 고르기 (js/scenes/shop.js 가 불러요)
   규칙(사용자가 "좋아"한 것: 피로 벌칙, 가게를 한 번 옮긴 뒤, 그날그날. 숫자는 우리가 정한 것)
   - 두 번째 가게부터. 7일째 밤(정산하는 날)과 마지막 날은 없어요. 7일째 밤에는 피로가 0이 돼서 벌칙이 없어지기 때문이에요
   - 지점장은 꼭 서고 직원은 골라요. 선 사람은 피로가 RULES.fat.late 만큼 더 쌓이고 그날 밤에 안 풀려요 (crew.js night)
   - 지점장이 100이 되면 다음 날 가게를 쉬어요 (crew.js closed)
   today.late = { on: 지금 여는 중, crew: 선 사람, sales, tips, served } — 있으면 오늘은 이미 열었어요 */
GB.late = (function () {
  var LEN = 120, AGAIN = 0.5;      // 게임 초(1배속 2분) = 밤 10시~새벽 2시, 하나 더 시킬 확률
  function share() { return S().shopStage > 2 ? 0.25 : 0.36; }      // 저녁 행인의 몇 배. 큰 가게는 자리가 많아 그대로 두면 심야가 너무 벌려서 낮췄어요
  function S() { return GB.state.get(); }
  function F() { return GB.state.RULES.fat; }
  function on() { var l = S().today.late; return !!(l && l.on); }
  // 왜 못 여나: "" 이면 열 수 있어요. null 이면 아직 이야기할 때가 아님
  function why() {
    var s = S(); if (s.shopStage < 2) return null; if (s.today.late || s.today.lab) return null;      // 밤 실험을 한 날도 (밤에 하는 일은 하나만)
    if (s.day % 7 === 0) return "오늘은 한 주를 정산하는 날이라 심야영업은 쉬어요. 오늘 밤 푹 자면 다들 피로가 싹 풀려요.";
    return "";
  }
  function open() { return why() === ""; }
  // 심야 메뉴로 잠깐 바꿔 놓고 셈하기 (몇 접시 나오나, 뭘 더 사야 하나)
  function peek(fn) { var T = S().today, old = T.late; T.late = { on: true, crew: [] }; try { return fn(); } finally { if (old) T.late = old; else delete T.late; } }
  function guests() { return Math.max(2, Math.round(GB.forecast(true).expect * share())); }
  function orders() { return Math.round(guests() * (1 + AGAIN * 0.8)); }
  // 오늘 밤을 지나고 나면 피로가 얼마가 되나
  function after(k, late) { var f = GB.crew.cond(k).fat + F().evening + (late ? F().late : F().night); return Math.max(0, Math.min(100, f)); }
  function can(k) { return k === "owner" || GB.crew.working().indexOf(k) >= 0; }

  function choose(start) {
    var ui = GB.ui, s = S(), D = GB.data.STAFF, crew = { owner: true }, box, body = ui.el("div", { class: "b-scroll late-box" }), team = GB.state.hiredList().filter(can);
    team.forEach(function (k) { crew[k] = after(k, true) <= F().tired; });
    if (!team.some(function (k) { return crew[k]; }) && team.length && after(team[0], true) < 100) crew[team[0]] = true;
    function stock() { return peek(function () { var n = orders(); return { n: n, have: GB.state.plates(), shop: GB.state.shopping(n) }; }); }
    function face(k) { var f = after(k, crew[k]); return f >= 100 ? "bad" : f > F().tired ? "mid" : ""; }
    function row(k) {
      var f0 = GB.crew.cond(k).fat, f1 = after(k, crew[k]);
      return ui.el("div", { class: "late-row" }, [GB.bart.icon("", 38, k), ui.el("div", { class: "grow" }, [ui.el("b", { text: D[k].name }), ui.el("span", { class: "ft " + face(k), text: "내일 아침 피로 " + f0 + " → " + f1 })]),
        k === "owner" ? ui.el("span", { class: "tag", text: "꼭 서요" }) : ui.segmented([{ label: "같이 해요", value: true }, { label: "먼저 자요", value: false }], crew[k], function (v) { crew[k] = v; render(); })]);
    }
    function render() {
      var q = stock(), kids = [ui.el("div", { class: "place-text", text: "밤 10시부터 새벽 2시까지 칵테일과 꼬치를 팔아요. 손님은 " + guests() + "명쯤이고, 지금 재료로는 " + q.have + "접시 나와요." })];
      if (q.shop.items.length) kids.push(ui.el("div", { class: "late-buy" }, [ui.el("span", { class: "grow", text: q.shop.items.map(function (i) { return i.name + " " + i.n; }).join(", ") }), ui.button("재료 사기 " + ui.won(q.shop.cost), function () {
        if (s.cash < q.shop.cost) { ui.toast("돈이 모자라요"); return; }
        q.shop.items.forEach(function (i) { GB.state.addStock(i.id, i.n); }); GB.state.addCash(-q.shop.cost); s.today.ingredient += q.shop.cost; GB.sfx.play("buy"); render();
      }, "small primary")]));
      kids.push(ui.el("div", { class: "sec", text: "누가 설까요" })); ["owner"].concat(team).forEach(function (k) { kids.push(row(k)); });
      if (after("owner", true) >= 100) kids.splice(1, 0, ui.el("div", { class: "late-note bad", text: "오늘 열면 지점장이 앓아누워서 내일은 가게를 못 열어요!" }));      // 작은 화면에서도 바로 보이게 맨 위에
      else kids.push(ui.el("div", { class: "late-note", text: "심야에 서면 피로가 " + F().late + " 더 쌓이고 오늘 밤엔 안 풀려요. 지점장이 100이 되면 다음 날 가게를 쉬어요." }));
      body.innerHTML = ""; kids.forEach(function (n) { body.appendChild(n); });
    }
    render();
    box = ui.balloon({ title: "심야영업, 열까요?", content: body, buttons: [{ label: "오늘은 그만" }, { label: "불 켜기", cls: "primary", keepOpen: true, onClick: function () {
      if (!peek(function () { return GB.state.plates(); })) { ui.toast("만들 재료가 하나도 없어요. 먼저 재료를 사요", 1800); return; }
      box.close(); s.did.late = true; start(["owner"].concat(team.filter(function (k) { return crew[k]; })));
    } }] });
    return box;
  }
  return { LEN: LEN, share: share, AGAIN: AGAIN, on: on, why: why, open: open, choose: choose, guests: guests, orders: orders, peek: peek, after: after };
})();
