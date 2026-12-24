/* 시장 — 식재료 사기 (값은 기획서 식재료 표, 시장 재료는 늘 ★2) */
GB.scenes.market = {
  title: "", free: true,
  assetGroup: "market",
  cells: [],
  goods: function () {
    var ING = GB.data.ING, big = GB.state.get().shopStage >= 2;
    return Object.keys(ING).filter(function (id) { return ING[id].market && (big || !ING[id].late); }).map(function (id) { return { id: id, name: ING[id].name, price: ING[id].price }; });
  },
  buy: function (g, n) {
    var s = GB.state.get(), cost = g.price * n;
    if (s.cash < cost) { GB.ui.toast("돈이 모자라요"); return; }
    GB.state.addCash(-cost);
    s.today.ingredient += cost; GB.sfx.play("buy");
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
    if (GB.reg) Object.keys(GB.reg.wants()).forEach(function (id) { needs[id] = "reg"; });
    var list = ui.el("div", { class: "list" });
    this.goods().forEach(function (g) {
      list.appendChild(ui.el("div", { class: "list-item" + (needs[g.id] ? " hl" : "") }, [
        ui.el("span", { class: "grow", text: g.name + " " + ui.won(g.price) + " · " + (s.stock[g.id] || 0) + "개" + (needs[g.id] === "reg" ? " · 단골 부탁" : GB.data.ING[g.id].late ? " · 심야" : "") }),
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
        GB.state.addCash(-shop.cost); s.today.ingredient += shop.cost; GB.sfx.play("buy");
        ui.toast("지점장이 말한 재료를 샀어요 (−" + ui.won(shop.cost) + ")"); self.panel(); GB.stage.requestDraw();
      }, "small primary") : null,
    ]);
    ui.setPanel([
      ui.title("장보기"),
      note, GB.reg ? GB.reg.prepNote() : null,
      ui.text("오늘 쓴 돈 " + ui.won(s.today.ingredient) + ". 노란 줄은 배운 요리에 들어가는 재료예요."),
      list,
      ui.el("div", { class: "spacer" }),
      ui.button("저녁 영업 준비하러 가기", function () { GB.go("shop"); }, "primary"),
    ]);
  },
  layoutCells: function (w, h) {
    var goods = this.goods();
    var cols = w > h * 1.25 ? 4 : w > h * 0.7 ? 3 : 2, rows = Math.ceil(goods.length / cols);
    var cw = Math.min(w / cols, h / rows) * 0.86, ch = cw;
    var ox = (w - cols * cw / 0.86) / 2, oy = (h - rows * ch / 0.86) / 2;
    this.cells = goods.map(function (g, i) {
      var c = i % cols, r = Math.floor(i / cols);
      return { g: g, x: ox + (c + 0.5) * cw / 0.86, y: oy + (r + 0.5) * ch / 0.86, w: cw, h: ch };
    });
  },
  update: function () { return false; },
  bg: function (ctx, w, h, t) {
    var im = GB.assets.load("room_market");
    if (im.ok) { GB.sart.cover(ctx, im.img, 0, 0, w, h); ctx.fillStyle = "rgba(40,22,30,.38)"; ctx.fillRect(0, 0, w, h); }
    else { GB.sart.corridor(ctx, 0, 0, w, h, t || 0, { floor: 0.86 }); GB.assets.when("room_market", function () { GB.stage.requestDraw(); }); }
  },
  draw: function (ctx, w, h) {
    var A = GB.assets, s = GB.state.get();
    this.layoutCells(w, h);
    this.cells.forEach(function (c) {      // 나무 상자에 담긴 재료 + 값표 (누르면 하나 사요)
      var x = c.x - c.w / 2, y = c.y - c.h / 2, f = Math.max(13, Math.min(19, c.w * 0.12)), th = f * 2.55, B = GB.sart.box;
      B(ctx, x + 2, y + 5, c.w, c.h, 16, "rgba(30,14,8,.4)", 0.01); B(ctx, x, y, c.w, c.h, 16, "#c98f58", 3, "#5b3620"); B(ctx, x + 7, y + 7, c.w - 14, c.h - th - 11, 11, "#ffeccb", 2.5, "#8a5b38");
      GB.bart.ing(ctx, c.g.id, c.x, y + 7 + (c.h - th - 11) / 2, Math.min(c.w * 0.66, (c.h - th) * 0.8));
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#2f1808";
      ctx.font = GB.font(f, 700); ctx.fillText(c.g.name + " " + GB.ui.won(c.g.price), c.x, y + c.h - th * 0.68, c.w - 10);
      ctx.fillText("창고 " + (s.stock[c.g.id] || 0) + "개", c.x, y + c.h - th * 0.27, c.w - 10);
    });
  },
  tap: function (x, y) {
    for (var i = 0; i < this.cells.length; i++) {
      var c = this.cells[i];
      if (Math.abs(x - c.x) < c.w / 2 && Math.abs(y - c.y) < c.h / 2) { this.buy(c.g, 1); return; }
    }
  },
};
