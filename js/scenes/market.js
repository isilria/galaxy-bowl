/* 시장 — 식재료 사기 (0단계: 값은 임시) */
GB.scenes.market = {
  title: "시장 · 식재료 사기",
  assetGroup: "market",
  // 값은 임시. 기획서 수치 표의 식재료 17개 값으로 바꿀 자리
  goods: [
    { id: "ing_star_rice", name: "별쌀", price: 4 },
    { id: "ing_meat", name: "고기", price: 6 },
    { id: "ing_float_egg", name: "부유 달걀", price: 3 },
    { id: "ing_tube_milk", name: "튜브 우유", price: 4 },
    { id: "ing_mineral_salt", name: "광물 소금", price: 2 },
    { id: "ing_oil", name: "기름", price: 2 },
  ],
  cells: [],
  enter: function () { this.panel(); },
  panel: function () {
    var ui = GB.ui, s = GB.state.get(), self = this;
    var names = {}; this.goods.forEach(function (g) { names[g.id] = g.name; });
    var list = ui.el("div", { class: "list" });
    Object.keys(s.stock).forEach(function (id) {
      if (!s.stock[id]) return;
      list.appendChild(ui.el("div", { class: "list-item" }, [ui.el("span", { text: names[id] || id }), ui.el("span", { text: s.stock[id] + "개" })]));
    });
    ui.setPanel([
      ui.title("장바구니"),
      ui.text("그림을 누르면 하나씩 사요. 오늘 쓴 돈 " + ui.won(s.today.ingredient)),
      list,
      ui.el("div", { class: "spacer" }),
      ui.button("저녁 영업하러 가기", function () { GB.go("shop"); }, "primary"),
    ]);
  },
  layoutCells: function (w, h) {
    var cols = w > h ? 3 : 2, rows = Math.ceil(this.goods.length / cols);
    var cw = Math.min(w / cols, h / rows) * 0.86, ch = cw;
    var ox = (w - cols * cw / 0.86) / 2, oy = (h - rows * ch / 0.86) / 2;
    this.cells = this.goods.map(function (g, i) {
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
      A.label(ctx, c.g.name + " " + GB.ui.won(c.g.price) + "  ·  가진 것 " + (s.stock[c.g.id] || 0), c.x, c.y + c.h * 0.36, Math.max(12, c.w * 0.07), c.w * 0.95);
    });
  },
  tap: function (x, y) {
    var s = GB.state.get();
    for (var i = 0; i < this.cells.length; i++) {
      var c = this.cells[i];
      if (Math.abs(x - c.x) < c.w / 2 && Math.abs(y - c.y) < c.h / 2) {
        if (s.cash < c.g.price) { GB.ui.toast("돈이 모자라요"); return; }
        GB.state.addCash(-c.g.price);
        s.today.ingredient += c.g.price;
        s.stock[c.g.id] = (s.stock[c.g.id] || 0) + 1;
        GB.ui.toast(c.g.name + " 하나 샀어요", 900);
        this.panel(); GB.stage.requestDraw();
        return;
      }
    }
  },
};
