/* 시장 — 식재료 사기 (값은 기획서 식재료 표, 시장 재료는 늘 ★2)
   짧게 누르면 하나 사고, 꾹 누르면 그 재료로 만드는 요리 목록이 풍선창으로 나와요 (0.8.20. 무대의 상자와 옆 판의 줄 둘 다) */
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
  enter: function () { this.press = null; this.box = null; this.panel(); },
  // ── 꾹 누르면: 이 재료로 만드는 요리 ──
  // 요리 그림. 넓은 여백 없이 꽉 차게
  pic: function (id) {
    var cv = GB.ui.el("canvas", { width: 144, height: 112, class: "ing-pic" }), paint = function () { var c = cv.getContext("2d"); c.clearRect(0, 0, 144, 112); GB.assets.draw(c, id, 72, 108, 136, 106, { anchor: "bottom", fit: true, shape: "round", showId: false }); };
    paint(); if (!GB.assets.load(id).ok) GB.assets.when(id, paint); return cv;
  },
  // 이 재료가 드는 요리: 지금 낼 수 있는 것 먼저, 그다음 아직 못 내는 것(까닭과 함께)
  uses: function (id) {
    var St = GB.state, on = [], off = [];
    GB.data.DISHES.forEach(function (d) {
      if (!d.need[id] || d.unlock.lab && !St.unlocked(d) && !(GB.research && GB.research.found(d.id))) return; var why = St.unlocked(d) ? GB.crew.cookHere(d.cook) ? "" : "지금은 만들 요리사가 없어요" : St.lockReason(d).replace(/(면|부터)$/, "$1 열려요");
      (why ? off : on).push({ d: d, why: why, n: why ? 0 : St.servings(d) });
    });
    on.sort(function (a, b) { return (b.n > 0) - (a.n > 0) || !!a.d.late - !!b.d.late; });
    return { on: on, off: off };
  },
  dishRow: function (z, mark) {      // mark: 짚어 보일 재료 {id: 1}. 전투의 몬스터 창도 이 줄을 써요
    var E = GB.ui.el, s = GB.state.get(), ING = GB.data.ING;
      var d = z.d, need = E("div", { class: "ing-need" }, Object.keys(d.need).map(function (k) { var have = s.stock[k] || 0, low = have < d.need[k]; return E("span", { class: (mark[k] ? "me" : "") + (low && !z.why ? " low" : ""), text: ING[k].name + " " + d.need[k] }); }));
      return E("div", { class: "list-item ing-dish" + (z.why ? " off" : "") }, [this.pic(d.id), E("div", { class: "grow" }, [E("b", { text: (GB.state.familiar(d.id) ? "★ " : "") + d.name + (d.late ? " (심야)" : "") }), need, z.why ? E("div", { class: "ing-why", text: z.why }) : null]), z.why ? null : E("span", { class: "ing-n" + (z.n ? "" : " no"), text: z.n ? z.n + "접시" : "모자라요" })]);
  },
  showUses: function (id, spot) {
    if (this.box) return; var ui = GB.ui, E = ui.el, s = GB.state.get(), ING = GB.data.ING, q = this.uses(id), self = this, kids = [], nm = ING[id].name;
    var hi = {}; hi[id] = 1; function row(z) { return self.dishRow(z, hi); }
    if (q.on.length) kids.push(E("div", { class: "sec", text: "배운 요리 " + q.on.length + "가지" }), E("div", { class: "list" }, q.on.map(row)));
    if (q.off.length) kids.push(E("div", { class: "sec", text: "아직 못 만드는 요리 " + q.off.length + "가지" }), E("div", { class: "list" }, q.off.map(row)));
    if (!kids.length) kids.push(ui.text("아직 이 재료를 쓰는 요리가 없어요."));
    if (GB.cookKit) GB.cookKit.buzz(12);
    this.box = ui.balloon({ cls: "cream ing-box", title: (nm.charCodeAt(nm.length - 1) - 0xAC00) % 28 === 8 ? nm + "로 만드는 요리" : ui.josa(nm, "으로/로") + " 만드는 요리", spot: spot, content: E("div", { class: "b-scroll" }, kids), buttons: [{ label: "닫기" }], hold: 350, onClose: function () { self.box = null; } });
  },
  cellAt: function (x, y) { return this.cells.filter(function (c) { return Math.abs(x - c.x) < c.w / 2 && Math.abs(y - c.y) < c.h / 2; })[0] || null; },
  holding: function (x, y) { var c = x == null ? null : this.cellAt(x, y); this.press = c ? { id: c.g.id, t: Date.now() } : null; },
  hold: function (x, y) { var c = this.cellAt(x, y), r = GB.stage.region(); if (!c) return false; this.showUses(c.g.id, { x: r.x + c.x - c.w / 2, y: r.y + c.y - c.h / 2, w: c.w, h: c.h }); return true; },
  panel: function () {
    var ui = GB.ui, s = GB.state.get(), self = this;
    // 오늘 메뉴판 요리에 드는 재료
    var needs = {};
    GB.state.menu().forEach(function (m) { var d = GB.data.DISH[m.dish]; Object.keys(d.need).forEach(function (id) { needs[id] = true; }); });
    if (GB.reg) Object.keys(GB.reg.wants()).forEach(function (id) { needs[id] = "reg"; });
    var list = ui.el("div", { class: "list" });
    this.goods().forEach(function (g) {
      list.appendChild(ui.hold(ui.el("div", { class: "list-item" + (needs[g.id] ? " hl" : "") }, [
        ui.el("span", { class: "grow", text: g.name + " " + ui.won(g.price) + " · " + (s.stock[g.id] || 0) + "개" + (needs[g.id] === "reg" ? " · 단골 부탁" : GB.data.ING[g.id].late ? " · 심야" : "") }),
        ui.el("span", { class: "btns" }, [
          ui.button("+1", function () { self.buy(g, 1); }, "small"),
          ui.button("+5", function () { self.buy(g, 5); }, "small"),
        ]),
      ]), function (row) { self.showUses(g.id, ui.rect(row)); }));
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
      note, GB.reg ? GB.reg.prepNote() : null, GB.ch2 ? GB.ch2.bookRows(function () { self.panel(); GB.layout.refreshHud(); }) : null,
      ui.text("오늘 쓴 돈 " + ui.won(s.today.ingredient) + ". 노란 줄은 배운 요리에 들어가는 재료예요."),
      ui.el("div", { class: "hold-tip" }, [GB.icon("hand", 24), ui.el("span", { text: "재료를 꾹 누르면 그 재료로 만드는 요리가 나와요" })]),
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
  update: function () { return !!this.press; },
  bg: function (ctx, w, h, t) {
    var im = GB.assets.load("room_market");
    if (im.ok) { GB.sart.cover(ctx, im.img, 0, 0, w, h); ctx.fillStyle = "rgba(40,22,30,.38)"; ctx.fillRect(0, 0, w, h); }
    else { GB.sart.corridor(ctx, 0, 0, w, h, t || 0, { floor: 0.86 }); GB.assets.when("room_market", function () { GB.stage.requestDraw(); }); }
  },
  draw: function (ctx, w, h) {
    var A = GB.assets, s = GB.state.get();
    this.layoutCells(w, h);
    var pr = this.press;
    this.cells.forEach(function (c) {      // 나무 상자에 담긴 재료 + 값표 (누르면 하나 사고, 꾹 누르면 요리 목록)
      var x = c.x - c.w / 2, y = c.y - c.h / 2, f = Math.max(13, Math.min(19, c.w * 0.12)), th = f * 2.55, B = GB.sart.box;
      B(ctx, x + 2, y + 5, c.w, c.h, 16, "rgba(30,14,8,.4)", 0.01); B(ctx, x, y, c.w, c.h, 16, "#c98f58", 3, "#5b3620"); B(ctx, x + 7, y + 7, c.w - 14, c.h - th - 11, 11, "#ffeccb", 2.5, "#8a5b38");
      GB.bart.ing(ctx, c.g.id, c.x, y + 7 + (c.h - th - 11) / 2, Math.min(c.w * 0.66, (c.h - th) * 0.8));
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#2f1808";
      ctx.font = GB.font(f, 700); ctx.fillText(c.g.name + " " + GB.ui.won(c.g.price), c.x, y + c.h - th * 0.68, c.w - 10);
      ctx.fillText("창고 " + (s.stock[c.g.id] || 0) + "개", c.x, y + c.h - th * 0.27, c.w - 10);
      if (pr && pr.id === c.g.id) {      // 꾹 누르는 동안 둥글게 차는 고리 (짧게 누를 때는 거의 안 보이게 조금 늦게)
        var k = Math.min(1, (Date.now() - pr.t - 110) / (GB.HOLD - 110)), R = Math.min(c.w, c.h) * 0.3, cy = y + 7 + (c.h - th - 11) / 2; if (k > 0) { ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(c.x, cy, R, 0, 7); ctx.lineWidth = 9; ctx.strokeStyle = "rgba(67,40,26,.55)"; ctx.stroke(); ctx.beginPath(); ctx.arc(c.x, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); ctx.lineWidth = 6; ctx.strokeStyle = "#ffcf5a"; ctx.stroke(); }
      }
    });
  },
  tap: function (x, y) {
    var c = this.cellAt(x, y); if (c) this.buy(c.g, 1);
  },
};
