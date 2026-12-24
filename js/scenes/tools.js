/* 조리도구 가게 — 화구·화덕·냉각대를 큰 것으로 바꾸기. 낮 행동을 쓰지 않아요
   값과 순서는 js/shops.js 의 TOOLS. 바꾸면 한 번에 만드는 접시가 늘고, 산 도구는 이사할 때 가져가요
   무대: 고른 도구의 지금 것 → 다음 것 (3D 조각이 오면 조각으로). 판: 도구마다 다음 것 하나 */
GB.scenes.tools = (function () {
  var KIND = ["burner", "oven", "cold"], pick = "burner", pop = 0;
  function S() { return GB.state.get(); }
  function shown() { return KIND.filter(function (k) { return k !== "cold" || S().cold || GB.shops.target(); }); }
  function redraw() { scene.panel(); GB.layout.refreshHud(); GB.stage.requestDraw(); }

  // 도구 그림. x, y = 바닥 가운데, s = 너비. 3D 조각이 있으면 그것, 없으면 그려요
  function art(c, k, q, x, y, s, dim) {
    var A = GB.sart, i, n = q.n;
    c.save(); if (dim) c.globalAlpha *= 0.5;
    A.ell(c, x, y, s * 0.55, s * 0.13, "rgba(30,15,10,.3)");
    if (GB.room && GB.room.has(q.piece) && GB.room.pieces()) { GB.room.piece(c, q.piece, x, y - s * 0.1, s / 190); c.restore(); return; }
    if (k === "burner") {
      var h = s * 0.62, w = s * (0.72 + n * 0.11); A.box(c, x - w / 2, y - h, w, h, s * 0.05, "#aeb9c6", 3); A.box(c, x - w / 2, y - h - s * 0.1, w, s * 0.13, s * 0.03, "#5b6478", 3);
      for (i = 0; i < q.v; i++) { var bx = x + ((i % (q.v / 2)) - (q.v / 2 - 1) / 2) * w / (q.v / 2 + 0.3), by = y - h - s * (i < q.v / 2 ? 0.075 : 0.015); A.ell(c, bx, by, s * 0.085, s * 0.026, "#ff9f3d", 2); A.ell(c, bx, by, s * 0.04, s * 0.012, "#fff2b0"); }
      for (i = 0; i < n; i++) A.box(c, x - w / 2 + w * (i + 0.12) / n, y - h * 0.72, w * 0.76 / n, h * 0.5, s * 0.03, "#2c3350", 2.4);
      if (n > 2) { A.box(c, x - w / 2, y - h - s * 0.62, w, s * 0.14, s * 0.03, "#8e99ab", 3); A.line(c, [[x - w * 0.46, y - h], [x - w * 0.46, y - h - s * 0.5]], 4, "#5b6478"); A.line(c, [[x + w * 0.46, y - h], [x + w * 0.46, y - h - s * 0.5]], 4, "#5b6478"); }
    } else if (k === "oven") {
      var hh = s * (0.52 + n * 0.24), ww = s * 0.86; A.box(c, x - ww / 2, y - hh, ww, hh, s * (n > 1 ? 0.06 : 0.3), n > 1 ? "#c9674a" : "#c98a62", 3);
      for (i = 0; i < n; i++) { var yy = y - hh * (0.1 + (i + 0.86) * 0.86 / n), dh = hh * 0.66 / n; A.box(c, x - ww * 0.36, yy, ww * 0.72, dh, s * 0.05, "#3a2230", 2.6); A.glow(c, x, yy + dh * 0.7, ww * 0.3, "255,170,70", 0.75); A.box(c, x - ww * 0.2, yy + dh * 0.62, ww * 0.4, dh * 0.2, 3, "#e2b45c", 1.8); }
    } else {
      var W = s * (n > 1 ? 1.12 : 0.8), H = s * 0.6; A.box(c, x - W / 2, y - H, W, H, s * 0.05, "#dff2f7", 3); A.box(c, x - W / 2, y - H - s * 0.08, W, s * 0.13, s * 0.03, "#8fd9ff", 3);
      for (i = 0; i < n; i++) { var X = x - W / 2 + W * (i + 0.5) / n; A.box(c, X - W * 0.38 / n, y - H * 0.7, W * 0.76 / n, H * 0.5, 4, "#a9dbe6", 2.4); A.line(c, [[X - s * 0.09, y - H * 0.45], [X + s * 0.09, y - H * 0.45]], 3, "#fff"); A.line(c, [[X, y - H * 0.6], [X, y - H * 0.3]], 3, "#fff"); }
      A.glow(c, x, y - H, W * 0.6, "190,240,255", 0.5);
    }
    c.restore();
  }
  function icon(k, q, size) { var cv = GB.ui.el("canvas", { width: 132, height: 132, class: "gi" }), c = cv.getContext("2d"); cv.style.width = cv.style.height = size + "px"; cv.style.flex = "0 0 auto"; art(c, k, q, 66, 116, 84); return cv; }

  function buy(k) {
    var ui = GB.ui, q = GB.shops.next(k), no = GB.shops.why(k), s = S(), d = GB.guide.due(), after = s.cash - q.cost, to = GB.shops.target();
    if (no) { ui.toast(no); return; }
    var note = after < d.need ? "사고 나면 " + d.day + "일차까지 " + ui.won(d.need - after) + "을 더 모아야 해요." : to && s.cash >= to.move && after < to.move ? "사고 나면 " + to.name + "로 옮길 돈이 " + ui.won(to.move - after) + " 모자라요." : "";
    ui.confirm(q.name + " " + ui.won(q.cost), q.say + " 만들 수 있어요. 쓰던 " + ui.josa(GB.shops.now(k).name, "은/는") + " 가게에서 가져가요." + (note ? " " + note : ""), "사기", function () {
      if (!GB.shops.buy(k)) return; pick = k; pop = 1; GB.sfx.play("install"); ui.toast(ui.josa(q.name, "을/를") + " 들여놨어요! 이제 한 번에 " + q.n + "접시예요", 2400); redraw();
    }, "안 사기");
  }

  var scene = {
    title: "", free: true, assetGroup: "tools",
    enter: function () { if (shown().indexOf(pick) < 0) pick = "burner"; pop = 0; S().did.tools = true; GB.state.save(); this.panel(); },
    panel: function () {
      var ui = GB.ui, SH = GB.shops, to = SH.target(), nodes = [ui.title("조리도구 가게")];
      nodes.push(ui.text("큰 도구는 한 번에 더 많이 만들어서 손님도 더 받아요. 이사할 때도 가져가요."));
      nodes.push(ui.el("div", { class: "list" }, shown().map(function (k) {
        var a = SH.now(k), q = SH.next(k), no = SH.why(k), free = q && !q.cost, far = q && q.shop > SH.get().n;
        var row = ui.el("div", { class: "list-item tool-row" + (pick === k ? " hl" : "") }, [icon(k, q || a, GB.layout.safe().H < 540 ? 44 : 58),
          ui.el("span", { class: "grow" }, [ui.el("b", { text: q ? q.name : a.name }), ui.el("div", { text: !q ? "제일 좋은 걸 쓰고 있어요" : free ? "차가운 요리 · " + SH.LIST[q.shop].name + "에 딸려 와요" : (k === "burner" ? "볶음·국물" : k === "oven" ? "화덕 요리" : "차가운 요리") + " " + q.n + "접시씩" }), q && q.guests && !far ? ui.el("div", { class: "pos", text: "손님 +" + (q.guests - (a.guests || 0)) + "명" }) : null, far && !free ? ui.el("div", { class: "neg", text: SH.LIST[q.shop].name + "부터" }) : null]),
          q && !free && !far ? ui.button(ui.won(q.cost), function () { pick = k; buy(k); }, "small" + (no ? "" : " primary")) : null]);
        row.addEventListener("click", function () { if (pick !== k) { pick = k; GB.sfx.play("tap"); redraw(); } }); return row;
      })));
      if (to) nodes.push(ui.text(to.name + "로 옮기면 " + (to.n === 2 ? "2단 오븐을" : "6구 화구와 3단 큰 오븐을") + " 놓을 수 있어요."));
      nodes.push(ui.el("div", { class: "spacer" }), ui.el("div", { class: "sticky-bottom" }, [ui.button("정거장으로 돌아가기", function () { GB.go("day", { at: "tools" }); }, "small")]));
      ui.setPanel(nodes);
    },
    update: function (dt) { if (pop > 0) pop = Math.max(0, pop - dt * 1.6); return true; },
    bg: function (c, w, h, t) {
      var A = GB.sart, im = GB.assets.load("bg_tools"), i, u = Math.min(w, h);
      if (im.ok) A.cover(c, im.img, 0, 0, w, h); else {
        A.corridor(c, 0, 0, w, h, t, { floor: 0.7, windows: [] });
        A.line(c, [[w * 0.03, h * 0.12], [w * 0.97, h * 0.12]], 8, "#6b4430");
        for (i = 0; i < 12; i++) { var x = w * (0.06 + i * 0.08), r = u * (i % 2 ? 0.036 : 0.048); A.line(c, [[x, h * 0.12], [x, h * 0.12 + u * 0.05]], 3.5, "#5b6478"); A.ell(c, x, h * 0.12 + u * 0.05 + r, r, r, ["#c98f55", "#8e99ab", "#d9583f", "#5fa8a0"][i % 4], 3); A.ell(c, x, h * 0.12 + u * 0.05 + r, r * 0.6, r * 0.6, "rgba(255,255,255,.25)"); }
      }
      c.fillStyle = "rgba(40,24,30,.18)"; c.fillRect(0, 0, w, h);
    },
    draw: function (c, w, h, t) {
      var A = GB.sart, a = GB.shops.now(pick), q = GB.shops.next(pick), s = Math.min(w * 0.36, h * 0.42), y = h * 0.8, L = a && q ? [[a, w * 0.27, s * 0.8, "지금"], [q, w * 0.71, s, "다음"]] : [[q || a, w * 0.5, s * 1.15, a ? "지금" : "다음"]];
      L.forEach(function (z) {
        var k = a && z[0] === a && pop > 0 ? 1 + Math.sin(pop * Math.PI) * 0.12 : 1;
        A.ell(c, z[1], y, z[2] * 0.72, z[2] * 0.18, "rgba(255,226,160,.6)"); art(c, pick, z[0], z[1], y, z[2] * k);
        GB.assets.label(c, z[3] + " · " + z[0].n + "접시", z[1], y + z[2] * 0.18 + 22, 17, w * 0.46);
      });
      if (L.length > 1) { var ax = w * 0.485, ay = y - s * 0.34, g = Math.sin(t * 3) * 4; A.line(c, [[ax - 20 + g, ay], [ax + 12 + g, ay]], 8, "#ffcf5a"); c.beginPath(); c.moveTo(ax + 8 + g, ay - 14); c.lineTo(ax + 28 + g, ay); c.lineTo(ax + 8 + g, ay + 14); c.closePath(); c.fillStyle = "#ffcf5a"; c.fill(); }
    },
    _debug: { buy: buy, art: art },
  };
  return scene;
})();
