/* 시장 — 식재료 사기 (값은 기획서 식재료 표, 시장 재료는 늘 ★2)
   0.8.53: 왼쪽 상자를 짧게 누르면 장바구니에 하나 담고(사지 않아요), 오른쪽 판의 장바구니 탭에서 +/− 와 [구매하기]. 다른 탭은 내 재고. 목록만 판 안에서 스크롤
   0.9.7: 왼쪽 위 탭 [재료 | 조리법] (사용자 01-02 "레시피 북 사는거를 거기로 옮겨줘 … 장바구니가 너무 영역이 좁아서"). 조리법 탭엔 레시피북 카드, 오른쪽 판엔 레시피북 줄을 빼서 장바구니가 넓어져요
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
  cart: {}, cartDay: 0, tab: "cart", side: "ing", tabs: null, cards: [],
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
  enter: function () { var d = GB.state.get().day; if (this.cartDay !== d) { this.cart = {}; this.cartDay = d; this.tab = "cart"; } this.side = GB.config.labMarketSide || "ing"; this.press = null; this.box = null; this.flash = null; this.panel(); },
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
  cellAt: function (x, y) { if (this.side === "book" || this.tabAt(x, y)) return null; return this.cells.filter(function (c) { return Math.abs(x - c.x) < c.w / 2 && Math.abs(y - c.y) < c.h / 2; })[0] || null; },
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
      note, GB.reg ? GB.reg.prepNote() : null,
      E("div", { class: "mk-box" }, [tabs, E("div", { class: "mk-in" }, [list, foot].filter(Boolean))]),
      ui.button("저녁 영업 준비하러 가기", function () { GB.go("shop"); }, "mk-go"),
    ]);
    var keep = this._scrollKeep; if (keep && keep.tab === this.tab) list.scrollTop = keep.y; list.addEventListener("scroll", function () { self._scrollKeep = { tab: self.tab, y: list.scrollTop }; });
  },
  // ── 왼쪽 탭 [재료 | 조리법] (레시피북이 진열대에 있을 때만) ──
  books: function () { return GB.ch2 && GB.ch2.shelf ? GB.ch2.shelf() : []; },
  seen: function () { var c = GB.state.get().ch2; return c ? c.seenBooks || (c.seenBooks = {}) : {}; },
  fresh: function () { var sn = this.seen(); return this.books().some(function (k) { return !GB.ch2.hasBook(k) && !sn[k]; }); },
  // 상태 단추와 겹치지 않게: 그 단추의 자리(무대 기준)
  avoid: function () {
    var b = document.getElementById("btn-status"), app = document.getElementById("app"), r = GB.stage.region(); if (!b || !b.offsetWidth || b.style.display === "none") return null;
    var x = 0, y = 0, e = b; while (e && e !== app) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
    return { x: x - r.x, y: y - r.y, w: b.offsetWidth, h: b.offsetHeight };
  },
  layoutTabs: function (w, TH, gx) {
    if (!TH) { this.tabs = null; this.side = "ing"; return; }
    var tw = Math.min(380, Math.max(220, w * 0.46)), x = gx, a = this.avoid();
    if (a && a.y < TH && a.x < x + tw && a.x + a.w + 10 > x) x = a.x + a.w + 12;
    x = Math.max(4, Math.min(x, w - tw - 4));
    this.tabs = { x: x, y: 2, w: tw, h: TH - 10 };
  },
  layoutCells: function (w, h) {
    var goods = this.goods();
    var TH = this.books().length ? Math.max(46, Math.min(64, h * 0.12)) : 0, top = TH;
    h -= TH;
    var cols = w > h * 1.25 ? 4 : w > h * 0.7 ? 3 : 2, rows = Math.ceil(goods.length / cols);
    var cw = Math.min(w / cols, h / rows) * 0.86, ch = cw;
    var ox = (w - cols * cw / 0.86) / 2, oy = (h - rows * ch / 0.86) / 2;
    this.cells = goods.map(function (g, i) {
      var c = i % cols, r = Math.floor(i / cols);
      return { g: g, x: ox + (c + 0.5) * cw / 0.86, y: top + oy + (r + 0.5) * ch / 0.86, w: cw, h: ch };
    });
    this.layoutTabs(w, TH, ox + cw * 0.07);
    // 조리법 탭: 레시피북 카드
    var L = this.books(), n = Math.max(L.length, 1), gap = 14, foot = 48, cw2 = Math.min(w - 16, 760), chh = Math.min(250, (h - 10 - foot - gap * (n - 1)) / n);
    this.cards = L.map(function (k, i) { return { k: k, x: (w - cw2) / 2, y: top + 6 + i * (chh + gap), w: cw2, h: chh }; });
    this.cardFoot = { y: top + 6 + L.length * (chh + gap), w: cw2 };
  },
  update: function () { return !!this.press || !!(this.flash && Date.now() - this.flash.t < 400); },
  bg: function (ctx, w, h, t) {
    var im = GB.assets.load("room_market");
    if (im.ok) { GB.sart.cover(ctx, im.img, 0, 0, w, h); ctx.fillStyle = "rgba(40,22,30,.38)"; ctx.fillRect(0, 0, w, h); }
    else { GB.sart.corridor(ctx, 0, 0, w, h, t || 0, { floor: 0.86 }); GB.assets.when("room_market", function () { GB.stage.requestDraw(); }); }
  },
  drawTabs: function (ctx) {
    var T = this.tabs, B = GB.sart.box, self = this; if (!T) return;
    B(ctx, T.x + 2, T.y + 4, T.w, T.h, 20, "rgba(30,14,8,.4)", 0.01); B(ctx, T.x, T.y, T.w, T.h, 20, "#c98f58", 3, "#5b3620");
    [["ing", "재료"], ["book", "조리법"]].forEach(function (q, i) {
      var sx = T.x + 6 + i * (T.w - 12) / 2, sw = (T.w - 12) / 2, on = self.side === q[0];
      if (on) B(ctx, sx, T.y + 5, sw, T.h - 10, 15, "#ffeccb", 2.5, "#8a5b38");
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#2f1808"; ctx.font = GB.font(Math.max(17, Math.min(24, T.h * 0.44)), 700); ctx.fillText(q[1], sx + sw / 2, T.y + T.h / 2 + 1);
    });
    if (this.side !== "book" && this.fresh()) {      // 새 레시피북이 들어왔어요
      var r = Math.max(11, T.h * 0.24), bx = T.x + T.w - r * 0.5, by = T.y + r * 0.4; ctx.beginPath(); ctx.arc(bx, by, r, 0, 7); ctx.fillStyle = "#e0562a"; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = "#3a1a0c"; ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.font = GB.font(Math.round(r * 0.95), 700); ctx.fillText("새", bx, by + 1);
    }
  },
  drawCards: function (ctx) {
    var B = GB.sart.box, s = GB.state.get(), BK = GB.ch2.BOOKS, D = GB.data.DISH, A = GB.assets;
    this.cards.forEach(function (c) {
      var b = BK[c.k], have = GB.ch2.hasBook(c.k), p = Math.max(10, c.h * 0.06), f = Math.max(15, Math.min(24, c.h * 0.11));
      B(ctx, c.x + 2, c.y + 5, c.w, c.h, 18, "rgba(30,14,8,.4)", 0.01); B(ctx, c.x, c.y, c.w, c.h, 18, "#c98f58", 3, "#5b3620"); B(ctx, c.x + 7, c.y + 7, c.w - 14, c.h - 14, 12, "#ffeccb", 2.5, "#8a5b38");
      // 책
      var bw = Math.min(c.h * 0.34, 70), bh = bw * 1.25, bx = c.x + 7 + p, by = c.y + 7 + p, col = c.k === "sea" ? "#5096be" : c.k === "hive" ? "#e6aa32" : "#9a7ad0";
      B(ctx, bx, by, bw, bh, 7, col, 2.5, "#43281a"); ctx.fillStyle = "rgba(0,0,0,.22)"; ctx.fillRect(bx + bw * 0.1, by + 3, bw * 0.08, bh - 6); B(ctx, bx + bw * 0.3, by + bh * 0.25, bw * 0.58, bh * 0.2, 4, "#fff6dc", 1.6, "#43281a");
      // 이름·설명
      var tx = bx + bw + p * 1.2; ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.fillStyle = "#2f1808"; ctx.font = GB.font(f * 1.25, 700); ctx.fillText(b.name, tx, by, c.w - (tx - c.x) - 14);
      var sub = (b.text.split(". ")[1] || b.text).replace(/\.$/, ""); ctx.fillStyle = "#4a2a14"; ctx.font = GB.font(f * 0.78, 700); ctx.fillText(sub, tx, by + f * 1.5, c.w - (tx - c.x) - 14);
      // 요리 그림 둘
      var btnW = Math.min(170, c.w * 0.26), picH = Math.max(40, c.h - (by + f * 2.5 - c.y) - f * 1.6 - 14), picW = Math.min(picH * 1.3, (c.w - (tx - c.x) - btnW - 30) / b.dishes.length - 10);
      b.dishes.forEach(function (id, i) {
        var cx = tx + picW / 2 + i * (picW + 14), py = by + f * 2.5 + picH; A.draw(ctx, id, cx, py, picW, picH, { anchor: "bottom", fit: true, showId: false }); if (!A.load(id).ok) A.when(id, function () { GB.stage.requestDraw(); });
        ctx.textAlign = "center"; ctx.textBaseline = "top"; ctx.fillStyle = "#2f1808"; ctx.font = GB.font(f * 0.74, 700); ctx.fillText(D[id] ? D[id].name : id, cx, py + 4, picW + 12);
      });
      // 단추
      var bh2 = Math.min(58, c.h * 0.3), bX = c.x + c.w - 7 - p - btnW, bY = c.y + c.h - 7 - p - bh2; c.btn = { x: bX, y: bY, w: btnW, h: bh2 };
      if (have) B(ctx, bX, bY, btnW, bh2, bh2 / 2, "#cee8be", 2.5, "#4a783c");
      else { B(ctx, bX, bY + 4, btnW, bh2, bh2 / 2, "#b57434", 0.01); B(ctx, bX, bY, btnW, bh2, bh2 / 2, s.cash >= b.price ? "#ffc16e" : "#e8d8c4", 2.5, "#43281a"); }
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = have ? "#244c1e" : "#2f1808"; ctx.font = GB.font(f * 0.95, 700); ctx.fillText(have ? "배웠어요" : "사기 " + GB.ui.won(b.price), bX + btnW / 2, bY + bh2 / 2 + 1);
    });
    // 다음 레시피북 안내
    var F = this.cardFoot, nx = Object.keys(BK).filter(function (k) { return GB.ch2.shelf().indexOf(k) < 0; }).map(function (k) { return BK[k].from; }).sort(function (a, b) { return a - b; })[0];
    if (F && nx) { var fx = (this._w - F.w) / 2; B(ctx, fx, F.y, F.w, 40, 16, "rgba(40,22,30,.72)"); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#fff"; ctx.font = GB.font(17, 700); ctx.fillText("다음 레시피북은 2장 " + nx + "일째에 들어와요", this._w / 2, F.y + 21); }
  },
  draw: function (ctx, w, h) {
    var A = GB.assets, s = GB.state.get(), self = this;
    this._w = w; this.layoutCells(w, h); this.drawTabs(ctx);
    if (this.side === "book") { this.drawCards(ctx); return; }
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
  tabAt: function (x, y) { var T = this.tabs; if (!T || x < T.x || x > T.x + T.w || y < T.y || y > T.y + T.h) return null; return x < T.x + T.w / 2 ? "ing" : "book"; },
  setSide: function (k) {
    if (this.side === k) return; this.side = k; this.press = null; GB.sfx.play("page");
    if (k === "book") { var sn = this.seen(); this.books().forEach(function (b) { sn[b] = 1; }); GB.state.save(); }
    GB.stage.requestDraw();
  },
  buy: function (c) {
    var ui = GB.ui, b = GB.ch2.BOOKS[c.k], self = this, names = b.dishes.map(function (id) { return GB.data.DISH[id].name; }).join(", ");
    if (GB.ch2.hasBook(c.k)) { ui.toast(ui.josa(names, "을/를") + " 이미 배웠어요", 1200); return; }
    ui.confirm(b.name + " " + ui.won(b.price), b.text, "사기", function () { if (GB.ch2.buyBook(c.k)) { ui.toast(ui.josa(names, "을/를") + " 배웠어요!", 2400); self.panel(); GB.layout.refreshHud(); GB.stage.requestDraw(); } }, "안 사기");
  },
  tap: function (x, y) {
    var t = this.tabAt(x, y); if (t) { this.setSide(t); return; }
    if (this.side === "book") { var k = this.cards.filter(function (c) { return x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h; })[0]; if (k) this.buy(k); return; }
    var c = this.cellAt(x, y); if (c) this.put(c.g.id, 1);
  },
};
