/* 식자재 창고 창 (0.8.30) — 창고를 누르면 재고 목록, '배달 주문하기'를 누르면 고르는 목록. 규칙과 트럭은 js/cargo.js
   - 재료를 꾹 누르면 그 재료로 만드는 요리 (시장과 같은 창)
   - 창을 보는 동안 가게 시간은 직접 조리할 때처럼 천천히 흘러요 (js/scenes/shop.js update) */
GB.pantry = (function () {
  var C = GB.cargo, box = null, mode = "stock", cart = {}, B = null, R = {}, stamp = "", clock = 0;
  function S() { return GB.state.get(); }
  function ING(id) { return GB.data.ING[id]; }
  function pic(id) { return C.picEl(id); }
  function have(id) { return S().stock[id] || 0; }
  function needs() {      // 배운 요리에 드는 재료(true), 단골이 부탁한 재료("reg")
    var n = {}; GB.state.menu().forEach(function (m) { Object.keys(GB.data.DISH[m.dish].need).forEach(function (id) { n[id] = true; }); });
    if (GB.reg) Object.keys(GB.reg.wants()).forEach(function (id) { n[id] = "reg"; }); return n;
  }
  function kindOf(id) { return ING(id).late ? "late" : ING(id).market ? "market" : "hunt"; }
  function shown() { var big = S().shopStage >= 2; return Object.keys(GB.data.ING).filter(function (id) { return have(id) > 0 || ING(id).market && (big || !ING(id).late) || S().seen[id]; }); }      // 아직 못 본 원정 재료는 안 보여 줘요
  function uses(id, node) { GB.scenes.market.showUses(id, GB.ui.rect(node)); }

  // 앞으로 올 손님 몫으로 모자란 재료 (지점장 셈. 오는 중인 재료는 있는 것으로)
  function advice() {
    var k = GB.shopApi.open() ? Math.max(0, 1 - GB.shopApi.progress() / 0.86) : 1, late = GB.state.lateOn(), n = Math.ceil((late ? GB.late.orders() : GB.forecast().expect) * k) + (GB.shopApi.open() ? GB.shopApi.undecided() : 0);
    return C.withComing(function () { return { n: n, have: GB.state.plates(), shop: GB.state.shopping(n) }; });
  }

  // ── 재고 목록 ──
  function sorted(by) {
    var ids = shown(), out = [];
    if (by === "few") return [{ t: "적게 남은 것부터", list: ids.slice().sort(function (a, b) { return have(a) - have(b); }).map(function (id) { return { id: id, n: have(id) }; }) }];
    if (by === "star") { [3, 2, 1].forEach(function (st) { var L = ids.map(function (id) { return { id: id, n: GB.state.starsOf(id)[st], st: st }; }).filter(function (q) { return q.n > 0; }).sort(function (a, b) { return b.n - a.n; }); if (L.length) out.push({ st: st, list: L }); }); return out; }
    [["market", "시장 재료"], ["hunt", "원정 재료"], ["late", "심야 술"]].forEach(function (k) { var L = ids.filter(function (id) { return kindOf(id) === k[0]; }); if (L.length) out.push({ t: k[1], list: L.map(function (id) { return { id: id, n: have(id) }; }) }); }); return out;
  }
  function cell(q, by, need) {
    var E = GB.ui.el, st = GB.state.starsOf(q.id), odd = by !== "star" && (st[1] || st[3]), cm = C.coming(q.id);
    var c = E("div", { class: "bag-cell pan-cell" + (q.n ? "" : " zero") + (need[q.id] ? " need" : "") }, [E("b", { text: ING(q.id).name }), E("span", { class: "bag-in" }, [pic(q.id), E("b", { class: "pan-n", text: q.n + GB.state.unitOf(q.id) })]),
      cm && by !== "star" ? E("i", { class: "pan-tag", text: "+" + cm + " 오는 중" }) : null, odd ? E("span", { class: "pan-st" }, [3, 2, 1].filter(function (k) { return st[k]; }).map(function (k) { return E("span", { text: "★" + k + " " + st[k] }); })) : null]);
    return GB.ui.hold(c, function (n) { uses(q.id, n); });
  }
  function stockView() {
    var ui = GB.ui, E = ui.el, set = GB.layout.settings(), by = /star|few/.test(set.panSort) ? set.panSort : "kind", need = needs(), grid = E("div", { class: "bag-grid" });
    function lay() { grid.innerHTML = ""; var G = sorted(by); if (!G.length) grid.appendChild(E("div", { class: "bag-sec", text: "창고가 텅 비었어요" })); G.forEach(function (g) { var sum = g.list.reduce(function (a, q) { return a + q.n; }, 0); grid.appendChild(E("div", { class: "bag-sec" }, [E("b", { class: g.st ? "stars" : "", text: g.st ? "★".repeat(g.st) : g.t }), E("span", { text: sum + "개" })])); g.list.forEach(function (q) { grid.appendChild(cell(q, by, need)); }); }); }
    lay(); R.lay = lay; R.list = E("div", { class: "b-scroll" }, [grid]);
    var seg = ui.segmented([{ label: "종류 순", value: "kind" }, { label: "별 순", value: "star" }, { label: "적은 순", value: "few" }], by, function (v) { if (v === by) return; by = v; set.panSort = v; GB.layout.save(); GB.sfx.play("tap"); lay(); R.list.scrollTop = 0; });
    R.head = E("div", { class: "b-text" });
    return [R.head, seg, R.list, E("div", { class: "pan-foot" }, [E("div", { class: "pan-hint" }, [GB.icon("hand", 22), E("span", { text: "꾹 누르면 만드는 요리" })]), ui.button(C.busy() && C.canOrder() ? "배달 더 주문하기" : "배달 주문하기", function () { show("order"); }, "primary")])];
  }

  // ── 배달 주문 ──
  function orderView() {
    var ui = GB.ui, E = ui.el, need = needs(), list = E("div", { class: "list" }), nums = {}, q = advice(), s = S();
    function set(id, n) { cart[id] = Math.max(0, Math.min(99, n)); if (!cart[id]) delete cart[id]; GB.sfx.play("tap"); paint(); }
    C.goods().forEach(function (g) {
      nums[g.id] = E("b", { class: "pan-q", text: "0" });
      var minus = ui.button("−", function () { set(g.id, (cart[g.id] || 0) - 1); }, "small");
      var row = E("div", { class: "list-item pan-row" + (need[g.id] ? " hl" : "") }, [pic(g.id), E("span", { class: "grow" }, [E("b", { text: g.name }), E("span", { class: "pan-sub", "data-id": g.id })]), E("span", { class: "btns" }, [minus, nums[g.id], ui.button("+1", function () { set(g.id, (cart[g.id] || 0) + 1); }, "small"), ui.button("+5", function () { set(g.id, (cart[g.id] || 0) + 5); }, "small")])]);
      nums[g.id].sub = row.querySelector(".pan-sub"); nums[g.id].minus = minus; nums[g.id].g = g; list.appendChild(ui.hold(row, function (n) { uses(g.id, n); }));
    });
    var bill = E("div", { class: "pan-bill" }), ok = ui.button("", function () { send(); }, "primary"), fill = null;
    if (q.shop.items.length) fill = ui.button("지점장 말대로 담기 (" + ui.won(C.price(q.shop.buy).total) + ")", function () { cart = Object.assign({}, q.shop.buy); GB.sfx.play("page"); paint(); }, "small");
    R.head = null; R.list = E("div", { class: "b-scroll" }, [E("div", { class: "pan-boss" }, [E("span", { class: "grow", text: q.shop.items.length ? "지점장: 손님 " + q.n + "명쯤 더 받으려면 " + GB.ui.josa(q.shop.items.map(function (i) { return i.name + " " + i.n + "개"; }).join(", "), "이/가") + " 모자라요." : "지점장: 지금은 재료가 넉넉해요. 더 사 둬도 상하지 않아요." }), fill]), list,
      E("div", { class: "pan-sub2", text: "원정 재료는 배달이 안 돼요. 원정에서만 구할 수 있어요." })]);
    function paint() {
      Object.keys(nums).forEach(function (id) { var n = cart[id] || 0, b = nums[id], cm = C.coming(id); b.textContent = n; b.classList.toggle("on", n > 0); b.sub.textContent = ui.won(b.g.price) + (GB.state.packOf(id) > 1 ? "(" + GB.state.packOf(id) + GB.state.unitOf(id) + ")" : "") + " · 창고 " + have(id) + GB.state.unitOf(id) + (cm ? " · 오는 중 " + cm : "") + (need[id] === "reg" ? " · 단골 부탁" : ""); if (n) b.minus.removeAttribute("disabled"); else b.minus.setAttribute("disabled", ""); });
      var p = C.price(cart), short = p.total - S().cash, wait = !C.canOrder();
      bill.innerHTML = ""; bill.appendChild(E("span", { text: p.n ? "재료 " + ui.won(p.base) + " + 배달비 " + ui.won(p.fee) : "시장 값에 배달비 " + Math.round(C.RULE.fee * 100) + "%가 붙어요" })); bill.appendChild(E("span", { text: "가진 돈 " + ui.won(S().cash) }));
      ok.textContent = C.closed() ? "오늘 장부는 끝났어요. 내일 시켜요" : wait ? "짐을 다 넣고 나면 또 시킬 수 있어요" : !p.n ? "재료를 골라 주세요" : short > 0 ? "돈이 " + ui.won(short) + " 모자라요" : "배달 시키기 " + ui.won(p.total);
      if (wait || !p.n || short > 0) ok.setAttribute("disabled", ""); else ok.removeAttribute("disabled");
    }
    R.lay = paint; paint();
    return [R.list, E("div", { class: "pan-foot" }, [ui.button("재고 보기", function () { show("stock"); }, "pan-back"), bill, ok])];
  }
  function send() {
    var add = C.busy(), p = C.order(cart); if (!p) { GB.ui.toast("돈이 모자라요"); return; }
    cart = {}; GB.sfx.play("buy"); if (box) box.close();
    GB.ui.toast(add ? "오는 트럭에 재료 " + p.n + "개를 더 실었어요 (−" + GB.ui.won(p.total) + ")" : "재료 " + p.n + "개를 주문했어요 (−" + GB.ui.won(p.total) + "). 배달 트럭이 곧 와요!", 2200);
    GB.shopApi.refresh();
  }

  function headText() { return C.busy() ? C.say() + "." : "지금 재료로 " + GB.state.plates() + "접시 만들 수 있어요."; }
  function show(m) {
    mode = m; R = {}; var kids = m === "order" ? orderView() : stockView(); B.body.innerHTML = ""; kids.forEach(function (n) { B.body.appendChild(n); });
    B.title.textContent = m === "order" ? "배달 주문하기" : "식자재 창고"; if (R.head) R.head.textContent = headText(); stamp = key();
  }
  function key() { return JSON.stringify([S().stock, S().ship && S().ship.it, C.canOrder()]); }
  function open(m) {
    if (box) return; var E = GB.ui.el, body = E("div", { class: "b-col" }); cart = {};
    box = GB.ui.balloon({ cls: "bag-box pan-box", title: "식자재 창고", content: body, buttons: [], closable: true, noBar: true, onClose: function () { box = null; } });
    B = { body: body, title: body.parentNode.querySelector(".b-title") }; show(m || "stock");
  }
  // 가게가 도는 동안: 남은 시간 글과, 재료가 들어왔을 때 개수
  function tick(dt) {
    if (!box) return; clock -= dt; if (clock > 0) return; clock = 0.3; if (R.head) { var t = headText(); if (R.head.textContent !== t) R.head.textContent = t; }
    if (stamp !== key() && !GB.ui.pressing()) { if (mode === "stock") { var y = R.list.scrollTop; show("stock"); R.list.scrollTop = y; } else { stamp = key(); R.lay(); } }
  }
  return { open: open, isOpen: function () { return !!box; }, tick: tick, advice: advice, _cart: function () { return cart; } };
})();
