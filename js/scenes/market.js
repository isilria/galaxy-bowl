/* 시장 — 식재료 사기 (값은 기획서 식재료 표, 시장 재료는 늘 ★2) */
GB.scenes.market = {
  title: "시장 · 식재료 사기",
  assetGroup: "market",
  cells: [],
  goods: function () {
    var ING = GB.data.ING;
    return Object.keys(ING).filter(function (id) { return ING[id].market; }).map(function (id) { return { id: id, name: ING[id].name, price: ING[id].price }; });
  },
  buy: function (g, n) {
    var s = GB.state.get(), cost = g.price * n;
    if (s.cash < cost) { GB.ui.toast("돈이 모자라요"); return; }
    GB.state.addCash(-cost);
    s.today.ingredient += cost;
    GB.state.addStock(g.id, n);
    GB.ui.toast(g.name + " " + n + "개 샀어요 (−" + GB.ui.won(cost) + ")", 900);
    this.panel(); GB.stage.requestDraw();
  },
  enter: function () { this.panel(); },
  panel: function () {
    var ui = GB.ui, s = GB.state.get(), self = this;
    // 오늘 메뉴판 요리에 드는 재료
    var needs = {};
    GB.state.menu().forEach(function (m) { var d = GB.data.DISH[m.dish]; Object.keys(d.need).forEach(function (id) { needs[id] = true; }); });
    var list = ui.el("div", { class: "list" });
    this.goods().forEach(function (g) {
      list.appendChild(ui.el("div", { class: "list-item" + (needs[g.id] ? " hl" : "") }, [
        ui.el("span", { class: "grow", text: g.name + " " + ui.won(g.price) + " · " + (s.stock[g.id] || 0) + "개" }),
        ui.el("span", { class: "btns" }, [
          ui.button("+1", function () { self.buy(g, 1); }, "small"),
          ui.button("+5", function () { self.buy(g, 5); }, "small"),
        ]),
      ]));
    });
    var expect = GB.forecast ? GB.forecast().expect : 8, have = GB.state.plates(), shop = GB.state.shopping(expect);
    var note = ui.el("div", { class: "boss-note" + (have < expect ? " warn" : "") }, [
      ui.el("div", { class: "who", text: "지점장" }),
      ui.el("div", { text: have < expect
        ? "오늘 손님 " + expect + "명쯤에 지금 재료로는 " + have + "접시예요. " + shop.items.map(function (i) { return i.name + " " + i.n + "개"; }).join(", ") + "를 사면 넉넉해요."
        : "지금 재료로 " + have + "접시 만들 수 있어요. 오늘 손님 " + expect + "명쯤이면 충분해요." }),
      have < expect && shop.items.length ? ui.button("지점장 말대로 사기 (" + ui.won(shop.cost) + ")", function () {
        if (s.cash < shop.cost) { ui.toast("돈이 모자라요"); return; }
        shop.items.forEach(function (i) { GB.state.addStock(i.id, i.n); });
        GB.state.addCash(-shop.cost); s.today.ingredient += shop.cost;
        ui.toast("지점장이 말한 재료를 샀어요 (−" + ui.won(shop.cost) + ")"); self.panel(); GB.stage.requestDraw();
      }, "small primary") : null,
    ]);
    ui.setPanel([
      ui.title("장보기"),
      note,
      ui.text("오늘 쓴 돈 " + ui.won(s.today.ingredient) + ". 노란 줄은 배운 요리에 들어가는 재료예요."),
      list,
      ui.el("div", { class: "spacer" }),
      ui.button("저녁 영업 준비하러 가기", function () { GB.go("shop"); }, "primary"),
    ]);
  },
  layoutCells: function (w, h) {
    var goods = this.goods();
    var cols = w > h ? 4 : 2, rows = Math.ceil(goods.length / cols);
    var cw = Math.min(w / cols, h / rows) * 0.86, ch = cw;
    var ox = (w - cols * cw / 0.86) / 2, oy = (h - rows * ch / 0.86) / 2;
    this.cells = goods.map(function (g, i) {
      var c = i % cols, r = Math.floor(i / cols);
      return { g: g, x: ox + (c + 0.5) * cw / 0.86, y: oy + (r + 0.5) * ch / 0.86, w: cw, h: ch };
    });
  },
  update: function () { return false; },
  draw: function (ctx, w, h) {
    var A = GB.assets, s = GB.state.get();
    this.layoutCells(w, h);
    this.cells.forEach(function (c) {
      A.box(ctx, "", c.x, c.y, c.w, c.h);
      A.draw(ctx, c.g.id, c.x, c.y - c.h * 0.08, c.w * 0.55, c.w * 0.55, { labelSize: 11 });
      A.label(ctx, c.g.name + " " + GB.ui.won(c.g.price) + " · " + (s.stock[c.g.id] || 0) + "개", c.x, c.y + c.h * 0.36, Math.max(12, c.w * 0.075), c.w * 0.95);
    });
  },
  tap: function (x, y) {
    for (var i = 0; i < this.cells.length; i++) {
      var c = this.cells[i];
      if (Math.abs(x - c.x) < c.w / 2 && Math.abs(y - c.y) < c.h / 2) { this.buy(c.g, 1); return; }
    }
  },
};
