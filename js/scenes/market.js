/* 시장 — 식재료 사기 (값은 기획서 식재료 표, 시장 재료는 늘 ★2)
   0.8.53: 왼쪽 상자를 짧게 누르면 장바구니에 하나 담고(사지 않아요), 오른쪽 판의 장바구니 탭에서 +/− 와 [구매하기]. 다른 탭은 내 재고. 목록만 판 안에서 스크롤
   짧게 누르면 (0.8.52까지) 하나 사고, 꾹 누르면 그 재료로 만드는 요리 목록이 풍선창으로 나와요 (0.8.20. 무대의 상자와 옆 판의 줄 둘 다) */
GB.scenes.market = {
  title: "", free: true,
  assetGroup: "market",
  cells: [],
  goods: function () {
    var ING = GB.data.ING, big = GB.state.get().shopStage >= 2;
    return Object.keys(ING).filter(function (id) { return ING[id].market && (big || !ING[id].late); }).map(function (id) { return { id: id, name: ING[id].name, price: ING[id].price }; });
  },
  /* 장바구니 (0.8.53, 사용자 12-26): 왼쪽 상자를 누르면 담기만 하고, 오른쪽 장바구니에서 +/− 로 양을 바꾼 뒤 [구매]에서 한 번에 사요.
     원두처럼 한 봉지에 여럿 든 재료는 봉지로 담고 창고에는 잔으로 들어가요(state.packOf). 장바구니는 그날 시장을 나갔다 와도 남아요 */
  cart: {}, cartDay: 0, tab: "cart",
  cartN: function () { var c = this.cart; return Object.keys(c).reduce(function (a, k) { return a + c[k]; }, 0); },
  cartCost: function () { var c = this.cart, ING = GB.data.ING; return Object.keys(c).reduce(function (a, k) { return a + c[k] * ING[k].price; }, 0); },
  put: function (id, n, quiet) {
    var c = this.cart; c[id] = Math.max(0, Math.min(99, (c[id] || 0) + n)); if (!c[id]) delete c[id];
    if (!quiet) { GB.sfx.play(n > 0 ? "tap" : "page"); this.flash = { id: id, t: Date.now() }; }
    this.tab = "cart"; this.panel(); GB.stage.requestDraw();
  },
  checkout: function () {
    var s = GB.state.get(), cost = this.cartCost(), c = this.cart, n = this.cartN(), ui = GB.ui; if (!n) return;
    if (s.cash < cost) { ui.toast("돈이 " + ui.won(cost - s.cash) + " 모자라요"); return; }
    GB.state.addCash(-cost); s.today.ingredient += cost; GB.sfx.play("buy");
    Object.keys(c).forEach(function (id) { GB.state.addStock(id, c[id] * GB.state.packOf(id)); });
    this.cart = {}; ui.toast("장바구니 재료 " + n + "개를 샀어요 (−" + ui.won(cost) + ")", 1300);
    GB.state.save(); GB.layout.refreshHud(); this.panel(); GB.stage.requestDraw();
  },
  enter: function () { var d = GB.state.get().day; if (this.cartDay !== d) { this.cart = {}; this.cartDay = d; this.tab = "cart"; } this.press = null; this.box = null; this.flash = null; this.panel(); },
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
    this.box = ui.balloon({ cls: "cream ing-box", title: (nm.charCodeAt(nm.length - 1) - 0xAC00) % 28 === 8 ? GB.ui.josa(nm, "으로/로") + " 만드는 요리" : ui.josa(nm, "으로/로") + " 만드는 요리", spot: spot, content: E("div", { class: "b-scroll" }, kids), buttons: [{ label: "닫기" }], hold: 350, onClose: function () { self.box = null; } });
  },
  cellAt: function (x, y) { return this.cells.filter(function (c) { return Math.abs(x - c.x) < c.w / 2 && Math.abs(y - c.y) < c.h / 2; })[0] || null; },
  holding: function (x, y) { var c = x == null ? null : this.cellAt(x, y); this.press = c ? { id: c.g.id, t: Date.now() } : null; },
  hold: function (x, y) { var c = this.cellAt(x, y), r = GB.stage.region(); if (!c) return false; this.showUses(c.g.id, { x: r.x + c.x - c.w / 2, y: r.y + c.y - c.h / 2, w: c.w, h: c.h }); return true; },
  panel: function () {
    var ui = GB.ui, E = ui.el, s = GB.state.get(), self = this, ING = GB.data.ING, St = GB.state;
    // 오늘 메뉴판 요리에 드는 재료
    var needs = {};
    St.menu().forEach(function (m) { var d = GB.data.DISH[m.dish]; Object.keys(d.need).forEach(function (id) { needs[id] = true; }); });
    if (GB.reg) Object.keys(GB.reg.wants()).forEach(function (id) { needs[id] = "reg"; });
    function pic(id) { var cv = E("canvas", { width: 84, height: 84, class: "mk-pic" }), c = cv.getContext("2d"), go = function () { c.clearRect(0, 0, 84, 84); GB.bart.ing(c, id, 42, 42, 76); }; go(); setTimeout(go, 350); setTimeout(go, 1200); return cv; }      // 그림이 늦게 오면 다시
    var was = this._was && this._was.tab === this.tab ? this._was.ids : null, now = {}; this._was = { tab: this.tab, ids: now };
    function row(id, cls, kids) { now[id] = 1; return E("div", { class: "mk-row" + cls + (was && !was[id] ? " new" : "") }, kids); }      // 새로 담긴 줄만 스르륵
    function unitTxt(id) { var k = St.packOf(id); return k > 1 ? "한 봉지 " + k + St.unitOf(id) : ""; }
    // 지점장 추천: 누르면 장바구니에만 담겨요
    var expect = GB.forecast ? GB.forecast().expect : 8, have = St.plates(), shop = St.shopping(expect), inCart = function (q) { return q.items.every(function (i) { return (self.cart[i.id] || 0) >= i.n; }); };
    var note = E("div", { class: "boss-note mk-boss" + (have < expect ? " warn" : "") }, [
      E("div", { class: "who", text: "지점장" }),
      E("div", { text: have < expect ? "손님 " + expect + "명쯤에 지금 재료로는 " + have + "접시예요. " + GB.ui.josa(shop.items.map(function (i) { return i.name + " " + i.n + "개"; }).join(", "), "을/를") + " 사면 넉넉해요." : "지금 재료로 " + have + "접시 만들 수 있어요. 오늘 손님 " + expect + "명쯤이면 충분해요." }),
      have < expect && shop.items.length ? ui.button(inCart(shop) ? "추천 재료 담았어요" : "추천대로 담기 (" + ui.won(shop.cost) + ")", function () {
        shop.items.forEach(function (i) { self.cart[i.id] = Math.max(self.cart[i.id] || 0, i.n); }); GB.sfx.play("page"); ui.toast("지점장 추천을 장바구니에 담았어요", 1100); self.tab = "cart"; self.panel(); GB.stage.requestDraw();
      }, "small primary" + (inCart(shop) ? " done" : "")) : null,
    ].filter(Boolean));
    // 탭: 장바구니 / 내 재고
    var n = this.cartN(), cost = this.cartCost(), tabs = E("div", { class: "mk-tabs", role: "tablist" }, [["cart", "장바구니" + (n ? " " + n : "")], ["stock", "내 재고"]].map(function (t) {
      var b = E("button", { type: "button", class: t[0] === self.tab ? "on" : "", role: "tab", text: t[1] }); b.addEventListener("click", function () { if (self.tab === t[0]) return; self.tab = t[0]; GB.sfx.play("page"); self.panel(); }); return b;
    }));
    var list = E("div", { class: "mk-list" }), foot = null;
    if (this.tab === "cart") {
      var ids = Object.keys(this.cart);
      if (!ids.length) list.appendChild(E("div", { class: "mk-empty" }, [GB.icon("hand", 30), E("span", { text: "왼쪽 상자를 누르면 여기에 담겨요. 꾹 누르면 그 재료로 만드는 요리가 나와요." })]));
      ids.forEach(function (id) {
        var q = self.cart[id], g = ING[id], u = unitTxt(id);
        list.appendChild(ui.hold(row(id, needs[id] ? " hl" : "", [pic(id), E("div", { class: "grow" }, [E("b", { text: g.name }), E("span", { class: "mk-sub", text: ui.won(g.price) + (u ? " (" + u + ")" : "") + " · 창고 " + (s.stock[id] || 0) + St.unitOf(id) + (needs[id] === "reg" ? " · 단골 부탁" : "") })]),
          E("span", { class: "mk-step" }, [ui.button("−", function () { self.put(id, -1, true); GB.sfx.play("page"); }, "small mk-pm"), E("b", { class: "mk-q", text: String(q) }), ui.button("+", function () { self.put(id, 1, true); GB.sfx.play("tap"); }, "small mk-pm")]),
          E("b", { class: "mk-sum", text: ui.won(q * g.price) })]), function (row) { self.showUses(id, ui.rect(row)); }));
      });
      var short = cost - s.cash, bt = ui.button(!n ? "담은 재료가 없어요" : short > 0 ? "돈이 " + ui.won(short) + " 모자라요" : "구매하기 " + ui.won(cost), function () { self.checkout(); }, "primary mk-buy");
      if (!n || short > 0) bt.setAttribute("disabled", "");
      foot = E("div", { class: "mk-foot" }, [E("div", { class: "mk-bill" }, [E("span", { text: "합계 " + ui.won(cost) }), E("span", { text: "가진 돈 " + ui.won(s.cash) })]), n ? ui.button("비우기", function () { self.cart = {}; GB.sfx.play("page"); self.panel(); GB.stage.requestDraw(); }, "small") : null, bt].filter(Boolean));
    } else {
      var shown = Object.keys(ING).filter(function (id) { return (s.stock[id] || 0) > 0 || ING[id].market && (s.shopStage >= 2 || !ING[id].late); });
      [["market", "시장 재료"], ["hunt", "원정 재료"], ["late", "심야 술"]].forEach(function (k) {
        var L = shown.filter(function (id) { return (ING[id].late ? "late" : ING[id].market ? "market" : "hunt") === k[0]; }); if (!L.length) return;
        list.appendChild(E("div", { class: "mk-sec", text: k[1] }));
        L.forEach(function (id) {
          var st = St.starsOf(id), odd = st[1] || st[3], h = s.stock[id] || 0;
          list.appendChild(ui.hold(row(id, (h ? "" : " zero") + (needs[id] ? " hl" : ""), [pic(id), E("div", { class: "grow" }, [E("b", { text: ING[id].name }), odd ? E("span", { class: "mk-sub", text: [3, 2, 1].filter(function (k2) { return st[k2]; }).map(function (k2) { return "★" + k2 + " " + st[k2]; }).join(" · ") }) : needs[id] ? E("span", { class: "mk-sub", text: needs[id] === "reg" ? "단골 부탁" : "배운 요리에 들어가요" }) : null].filter(Boolean)),
            E("b", { class: "mk-have", text: h + St.unitOf(id) })]), function (row) { self.showUses(id, ui.rect(row)); }));
        });
      });
    }
    ui.setPanel([
      ui.title("장보기"),
      note, GB.reg ? GB.reg.prepNote() : null, GB.ch2 ? GB.ch2.bookRows(function () { self.panel(); GB.layout.refreshHud(); }) : null,
      E("div", { class: "mk-box" }, [tabs, E("div", { class: "mk-in" }, [list, foot].filter(Boolean))]),
      ui.button("저녁 영업 준비하러 가기", function () { GB.go("shop"); }, "mk-go"),
    ]);
    var keep = this._scrollKeep; if (keep && keep.tab === this.tab) list.scrollTop = keep.y; list.addEventListener("scroll", function () { self._scrollKeep = { tab: self.tab, y: list.scrollTop }; });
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
  update: function () { return !!this.press || !!(this.flash && Date.now() - this.flash.t < 400); },
  bg: function (ctx, w, h, t) {
    var im = GB.assets.load("room_market");
    if (im.ok) { GB.sart.cover(ctx, im.img, 0, 0, w, h); ctx.fillStyle = "rgba(40,22,30,.38)"; ctx.fillRect(0, 0, w, h); }
    else { GB.sart.corridor(ctx, 0, 0, w, h, t || 0, { floor: 0.86 }); GB.assets.when("room_market", function () { GB.stage.requestDraw(); }); }
  },
  draw: function (ctx, w, h) {
    var A = GB.assets, s = GB.state.get(), self = this;
    this.layoutCells(w, h);
    var pr = this.press;
    this.cells.forEach(function (c) {      // 나무 상자에 담긴 재료 + 값표 (누르면 하나 사고, 꾹 누르면 요리 목록)
      var x = c.x - c.w / 2, y = c.y - c.h / 2, f = Math.max(13, Math.min(19, c.w * 0.12)), th = f * 2.55, B = GB.sart.box;
      B(ctx, x + 2, y + 5, c.w, c.h, 16, "rgba(30,14,8,.4)", 0.01); B(ctx, x, y, c.w, c.h, 16, "#c98f58", 3, "#5b3620"); B(ctx, x + 7, y + 7, c.w - 14, c.h - th - 11, 11, "#ffeccb", 2.5, "#8a5b38");
      GB.bart.ing(ctx, c.g.id, c.x, y + 7 + (c.h - th - 11) / 2, Math.min(c.w * 0.66, (c.h - th) * 0.8));
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#2f1808";
      ctx.font = GB.font(f, 700); ctx.fillText(c.g.name + " " + GB.ui.won(c.g.price), c.x, y + c.h - th * 0.68, c.w - 10);
      ctx.fillText("창고 " + (s.stock[c.g.id] || 0) + GB.state.unitOf(c.g.id) + (GB.state.packOf(c.g.id) > 1 ? " · 봉지 " + GB.state.packOf(c.g.id) + GB.state.unitOf(c.g.id) : ""), c.x, y + c.h - th * 0.27, c.w - 10);
      var inC = self.cart[c.g.id], fl = self.flash && self.flash.id === c.g.id ? Math.max(0, 1 - (Date.now() - self.flash.t) / 380) : 0;
      if (inC) {      // 장바구니에 담긴 수 (오른쪽 위 동그라미)
        var r = Math.max(15, c.w * 0.13) * (1 + fl * 0.35), bx = x + c.w - r * 0.55, by = y + r * 0.55; ctx.beginPath(); ctx.arc(bx, by, r, 0, 7); ctx.fillStyle = "#e0562a"; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = "#3a1a0c"; ctx.stroke();
        ctx.fillStyle = "#fff"; ctx.font = GB.font(Math.round(r * 1.05), 700); ctx.fillText(String(inC), bx, by + 1);
      }
      if (pr && pr.id === c.g.id) {      // 꾹 누르는 동안 둥글게 차는 고리 (짧게 누를 때는 거의 안 보이게 조금 늦게)
        var k = Math.min(1, (Date.now() - pr.t - 110) / (GB.HOLD - 110)), R = Math.min(c.w, c.h) * 0.3, cy = y + 7 + (c.h - th - 11) / 2; if (k > 0) { ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(c.x, cy, R, 0, 7); ctx.lineWidth = 9; ctx.strokeStyle = "rgba(67,40,26,.55)"; ctx.stroke(); ctx.beginPath(); ctx.arc(c.x, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); ctx.lineWidth = 6; ctx.strokeStyle = "#ffcf5a"; ctx.stroke(); }
      }
    });
  },
  tap: function (x, y) {
    var c = this.cellAt(x, y); if (c) this.put(c.g.id, 1);
  },
};
