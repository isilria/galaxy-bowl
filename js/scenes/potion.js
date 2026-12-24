/* 물약 공방 — 물약 만들기(조리 동작 두 개), 도시락 싸기, 도구 사기. 낮 행동을 쓰지 않아요
   모자란 시장 재료는 여기서 값을 치르고 바로 만들 수 있어요. '직접'은 잘하면 ★3, '맡기기'는 늘 ★2 */
GB.scenes.potion = (function () {
  var BD = GB.bdata, D = GB.data;
  function S() { return GB.state.get(); }
  function count(id) { return GB.state.itemCount(id); }
  // 모자란 재료: 시장 것은 값으로, 사냥 재료는 못 삼
  function cost(id) {
    var s = S(), n = BD.ITEM[id].need || {}, buy = 0, miss = [], list = [];
    Object.keys(n).forEach(function (g) { var l = n[g] - (s.stock[g] || 0); if (l > 0) { if (D.ING[g].market) { buy += l * D.ING[g].price; list.push(g); } else miss.push(D.ING[g].name); } });
    return { buy: buy, miss: miss, list: list };
  }
  function pay(id) {                // 재료 쓰기 (모자란 건 사서)
    var s = S(), q = cost(id), n = BD.ITEM[id].need || {};
    if (q.miss.length || s.cash < q.buy) return false;
    if (q.buy) { GB.state.addCash(-q.buy); s.today.items += q.buy; q.list.forEach(function (g) { GB.state.addStock(g, n[g] - (s.stock[g] || 0)); }); }
    GB.state.takeFor({ need: n }); GB.state.save(); return true;
  }
  function made(id, star) { GB.state.addItem(id, star, 1); S().did.potion = true; GB.state.save(); }
  function needText(id) { var s = S(), n = BD.ITEM[id].need; return Object.keys(n).map(function (g) { return D.ING[g].name + " " + (s.stock[g] || 0) + "/" + n[g]; }).join(" · "); }

  function choose(id) {
    var ui = GB.ui, I = BD.ITEM[id], q = cost(id), s = S();
    if (q.miss.length) { ui.toast(ui.josa(q.miss.join(", "), "은/는") + " 원정에서 구해 와야 해요"); return; }
    if (s.cash < q.buy) { ui.toast("재료 살 돈이 모자라요"); return; }
    ui.balloon({ title: I.name, content: ui.el("div", { class: "b-col" }, [ui.el("div", { class: "who-top" }, [GB.bart.icon(id, 60), ui.text(I.text)]), ui.text(needText(id) + (q.buy ? ". 모자란 재료는 " + ui.won(q.buy) + "에 사서 만들어요." : "")), I.kind === "potion" ? ui.text("직접 만들어 ★3이 나오면 효과가 1.25배예요.") : null]),
      buttons: I.kind !== "potion" ? [{ label: "닫기" }, { label: "만들기", cls: "primary", onClick: function () { if (pay(id)) { made(id, 2); GB.sfx.play("potion"); ui.toast(I.name + " 하나를 챙겼어요"); scene.panel(); } } }]
        : [{ label: "맡기기 (★2)", onClick: function () { if (pay(id)) { made(id, 2); GB.sfx.play("potion"); ui.toast(I.name + " ★★이 됐어요"); scene.panel(); } } }, { label: "직접 만들기", cls: "primary", onClick: function () { if (pay(id)) GB.go("cook", { brew: id }); } }] });
  }
  function lunch() {
    var ui = GB.ui, box, ds = GB.state.menu().map(function (m) { return D.DISH[m.dish]; }).filter(function (d) { return !d.kit && GB.state.servings(d) > 0; }).sort(function (a, b) { return a.cost - b.cost; });
    if (!ds.length) { ui.toast("도시락을 쌀 재료가 창고에 없어요"); return; }
    box = ui.balloon({ title: "무엇을 싸 갈까요?", content: ui.el("div", { class: "b-scroll" }, ds.slice(0, 6).map(function (d) { var f = GB.state.familiar(d.id); return ui.choice("🍱", d.name, (f ? "손에 익어서 ★3 도시락 · 체력 50" : "체력 40") + " · 저녁에 팔 것이 한 접시 줄어요", function () { box.close(); GB.state.takeFor(d); made("item_lunchbox", f ? 3 : 2); GB.sfx.play("dish"); ui.toast(d.name + " 도시락을 쌌어요"); scene.panel(); }); })), buttons: [{ label: "닫기" }] });
  }
  function buyTool(id) { var ui = GB.ui, I = BD.ITEM[id], s = S(); if (s.cash < I.cost) { ui.toast("돈이 모자라요"); return; } GB.state.addCash(-I.cost); s.today.items += I.cost; made(id, 2); GB.sfx.play("buy"); ui.toast(ui.josa(I.name, "을/를") + " 샀어요"); scene.panel(); }

  function row(id) {
    var ui = GB.ui, I = BD.ITEM[id], q = I.need ? cost(id) : null, off = q && q.miss.length, x = ui.el("button", { type: "button", class: "list-item who-row" + (off ? " poor" : "") }, [GB.bart.icon(id, 42),
      ui.el("span", { class: "grow" }, [ui.el("b", { text: I.name + (count(id) ? " · " + count(id) + "개" : "") }), ui.el("div", { text: I.text }), off ? ui.el("div", { class: "need", text: ui.josa(q.miss.join(", "), "이/가") + " 필요해요" }) : null]),
      ui.el("b", { text: I.cost ? ui.won(I.cost) : I.dish ? "싸기" : off ? "" : q.buy ? ui.won(q.buy) : "만들기" })]);
    x.addEventListener("click", function () { GB.sfx.play("tap"); if (I.dish) lunch(); else if (I.cost) buyTool(id); else choose(id); }); return x;
  }

  var scene = {
    title: "", free: true, assetGroup: "potion", made: made,
    enter: function (p) { this.panel(); if (p && p.done) GB.ui.toast(BD.ITEM[p.done].name + " " + "★".repeat(p.star) + "을 선반에 올렸어요", 2000); },
    panel: function () {
      var ui = GB.ui, ids = Object.keys(BD.ITEM), pot = ids.filter(function (id) { return BD.ITEM[id].kind === "potion"; });
      var can = function (id) { return cost(id).miss.length ? 1 : 0; }; pot = pot.map(function (id, i) { return { id: id, i: i }; }).sort(function (a, b) { return can(a.id) - can(b.id) || a.i - b.i; }).map(function (q) { return q.id; });
      ui.setPanel([ui.title("물약 공방"),
        ui.text("원정에 가져가 싸움 중에 써요. 하나가 가방 한 칸이고, 쓰는 데 행동력 1이에요."),
        ui.el("div", { class: "sec", text: "물약 만들기" }), ui.el("div", { class: "list" }, pot.map(row)),
        ui.el("div", { class: "sec", text: "도시락과 도구" }), ui.el("div", { class: "list" }, ids.filter(function (id) { return BD.ITEM[id].kind === "tool"; }).map(row)),
        ui.el("div", { class: "spacer" }), ui.el("div", { class: "sticky-bottom" }, [ui.button("정거장으로 돌아가기", function () { GB.go("day", { at: "potion" }); }, "small")])]);
    },
    update: function () { return true; },
    bg: function (c, w, h, t) {
      var A = GB.sart, im = GB.assets.load("bg_potion"), u = Math.min(w, h);
      if (im.ok) { A.cover(c, im.img, 0, 0, w, h); c.fillStyle = "rgba(40,24,50,.28)"; c.fillRect(0, 0, w, h); } else { A.corridor(c, 0, 0, w, h, t, { floor: 0.74 }); c.fillStyle = "rgba(120,90,170,.28)"; c.fillRect(0, 0, w, h); A.glow(c, w / 2, h * 0.6, u * 0.6, "120,240,170", 0.25); }
    },
    draw: function (c, w, h, t) {
      var A = GB.sart;
      // 선반: 가진 물약과 도구
      var ids = Object.keys(BD.ITEM), cols = w > h * 1.1 ? 6 : 4, rows = Math.ceil(ids.length / cols), sw = Math.min(w * 0.94, h * 1.25), cw = sw / cols, ch = Math.min(h * 0.86 / rows, cw * 1.12), x0 = (w - sw) / 2, y0 = Math.max(6, (h - ch * rows) * 0.42);
      A.box(c, x0 - 8, y0 - 6, sw + 16, ch * rows + 14, 14, "#7d5236", 4); A.box(c, x0 - 1, y0 + 1, sw + 2, ch * rows, 8, "#4c3f68", 2.5);
      for (var r = 1; r <= rows; r++) A.box(c, x0 - 4, y0 + ch * r - 9, sw + 8, 10, 3, "#d2a06a", 2.5);
      ids.forEach(function (id, i) {
        var n = count(id), x = x0 + cw * (i % cols + 0.5), y = y0 + ch * (Math.floor(i / cols) + 0.5), z = Math.min(cw, ch) * 0.62;
        c.save(); if (!n) c.globalAlpha = 0.32; GB.bart.item(c, id, x, y - 4 + (n ? Math.sin(t * 2 + i) * 1.5 : 0), z); c.restore();
        if (n) { A.ell(c, x + z * 0.42, y - z * 0.36, 13, 13, "#d9583f", 2.5, "#fff"); c.font = GB.font(15); c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#fff"; c.fillText(n, x + z * 0.42, y - z * 0.36 + 1); }
      });
    },
  };
  return scene;
})();
