/* 장비 공방 — 장비 사기, 입히기, 강화 (장비점 + 도크 공방). 낮 행동을 쓰지 않아요
   무대: 고른 사람과 입은 장비 세 칸. 판: 세 칸 + 살 수 있는 장비 */
GB.scenes.gear = (function () {
  var BD = GB.bdata, C = GB.crew, who = "owner", spots = [];
  function S() { return GB.state.get(); }
  function people() { return ["owner", "nari", "rock", "ciel"].filter(function (k) { return k === "owner" || k === "nari" || S().staff[k].hired; }); }
  function gname(g) { return BD.GEAR[g.id].name + (g.lv ? " +" + g.lv : ""); }
  function upText(slot) { return { w: "공격 +1", a: "방어 +1", x: "체력 +6" }[slot]; }
  function baseName(k, slot) { return slot === "w" ? BD.HERO[k].weapon + " (기본)" : "비어 있음"; }
  function redraw() { scene.panel(); GB.layout.refreshHud(); GB.stage.requestDraw(); }

  // 지점장 추천: 갚을 돈을 빼고도 살 수 있는 것 가운데
  function advice() {
    var s = S(), free = s.cash - GB.guide.due().need, own = function (id) { return s.gear.some(function (g) { return g.id === id; }); };
    var want = ["gear_laser_sword", "gear_vest", "gear_boost_boots", "gear_heat_pistol", "gear_aim_goggles"].filter(function (id) { return !own(id); });
    var pick = want.filter(function (id) { return BD.GEAR[id].cost <= free; })[0];
    if (pick) return { id: pick, text: "갚을 돈을 빼고도 여유가 있어요. " + GB.ui.josa(BD.GEAR[pick].name, "을/를") + " 먼저 사는 게 좋겠어요." };
    return { id: null, text: "장비는 급하지 않아요. " + GB.guide.due().day + "일차에 나갈 돈부터 모으고 천천히 사도 돼요." };
  }
  function buy(id) {
    var ui = GB.ui, G = BD.GEAR[id], s = S(), d = GB.guide.due();
    if (s.cash < G.cost) { ui.toast("돈이 " + ui.won(G.cost - s.cash) + " 모자라요"); return; }
    var after = s.cash - G.cost, box = ui.balloon({ title: G.name + " " + ui.won(G.cost), content: ui.el("div", { class: "b-col" }, [
      ui.el("div", { class: "who-top" }, [GB.bart.icon(id, 60), ui.text(G.text)]), after < d.need ? ui.text("사고 나면 " + d.day + "일차까지 " + ui.won(d.need - after) + "을 더 모아야 해요.") : null, ui.text("누가 쓸까요?"),
      ui.row(people().map(function (k) { return ui.button(BD.HERO[k].name, function () { box.close(); C.wear(C.buyGear(id), k); who = k; GB.sfx.play("coin"); ui.toast(ui.josa(BD.HERO[k].name, "이/가") + " " + ui.josa(G.name, "을/를") + " 갖췄어요!"); redraw(); }, "small primary"); }))]), buttons: [{ label: "안 사기" }] });
  }
  function change(slot) {           // 이 칸에 무엇을 입힐지
    var ui = GB.ui, list = S().gear.filter(function (g) { return BD.GEAR[g.id].slot === slot; }), cur = C.gearOf(who)[slot], box;
    if (!list.length) { ui.toast("가진 " + ui.josa(BD.SLOT[slot], "이/가") + " 없어요. 아래에서 사 보세요"); return; }
    box = ui.balloon({ title: BD.HERO[who].name + " · " + BD.SLOT[slot], content: ui.el("div", { class: "b-scroll" }, list.map(function (g) {
      return pickRow(g.id, gname(g), g === cur ? "지금 입고 있어요" : g.on ? BD.HERO[g.on].name + "에게서 가져와요" : "쉬고 있어요", function () { box.close(); C.wear(g, who); GB.sfx.play("place"); redraw(); });
    }).concat(cur ? [ui.button("벗기", function () { box.close(); cur.on = null; GB.state.save(); redraw(); }, "small")] : [])), buttons: [{ label: "닫기" }] });
  }
  function strong(g) {
    var ui = GB.ui, s = S(), m = C.upMat(), cost = BD.UPCOST[g.lv], slot = BD.GEAR[g.id].slot;
    if (!m) { ui.toast("사냥 재료가 같은 걸로 2개 필요해요"); return; }
    if (s.cash < cost) { ui.toast("돈이 " + ui.won(cost - s.cash) + " 모자라요"); return; }
    ui.confirm(gname(g) + " 강화", ui.won(cost) + "과 " + GB.data.ING[m].name + " 2개로 +" + (g.lv + 1) + "이 돼요. " + upText(slot) + ". 실패는 없어요.", "강화하기", function () { if (C.upgrade(g)) { GB.sfx.play("perfect"); ui.toast(gname(g) + "이 됐어요!"); redraw(); } });
  }
  function pickRow(id, a, b, fn, right) { var ui = GB.ui, x = ui.el("button", { type: "button", class: "list-item who-row" }, [GB.bart.icon(id, 42), ui.el("span", { class: "grow" }, [ui.el("b", { text: a }), ui.el("div", { text: b })]), right ? ui.el("b", { text: right }) : null]); x.addEventListener("click", fn); return x; }

  var scene = {
    title: "", free: true, assetGroup: "gear",
    enter: function () { if (people().indexOf(who) < 0) who = "owner"; this.panel(); },
    panel: function () {
      var ui = GB.ui, s = S(), g = C.gearOf(who), st = GB.rules2.heroStats(who, C.rec(who)), ad = advice(), nodes = [ui.title("장비 공방")];
      nodes.push(ui.segmented(people().map(function (k) { return { label: BD.HERO[k].name, value: k }; }), who, function (v) { who = v; redraw(); }));
      nodes.push(ui.text("체력 " + st.max + " · 공격 " + st.atk + " · 방어 " + st.def + " · 걸음 " + st.mv + "칸"));
      nodes.push(ui.el("div", { class: "list" }, ["w", "a", "x"].map(function (sl) {
        var it = g[sl], up = it && it.lv < 3;
        return ui.el("div", { class: "list-item" }, [it ? GB.bart.icon(it.id, 40) : ui.el("span", { class: "gi empty", text: { w: "⚔", a: "🦺", x: "✨" }[sl] }), ui.el("span", { class: "grow" }, [ui.el("b", { text: it ? gname(it) : baseName(who, sl) }), ui.el("div", { text: it ? BD.GEAR[it.id].text : BD.SLOT[sl] })]),
          up ? ui.button("강화", function () { strong(it); }, "small") : null, s.gear.some(function (q) { return BD.GEAR[q.id].slot === sl && q !== it; }) ? ui.button("바꾸기", function () { change(sl); }, "small") : null]);
      })));
      nodes.push(ui.el("div", { class: "boss-note" }, [ui.el("div", { class: "who", text: "지점장" }), ui.el("div", { text: ad.text })]));
      nodes.push(ui.el("div", { class: "sec", text: "살 수 있는 장비" }));
      nodes.push(ui.el("div", { class: "list" }, Object.keys(BD.GEAR).map(function (id) { var G = BD.GEAR[id], n = s.gear.filter(function (q) { return q.id === id; }).length, r = pickRow(id, G.name + (n ? " (" + n + "개 있음)" : ""), G.text, function () { buy(id); }, ui.won(G.cost)); if (id === ad.id) r.classList.add("hl"); if (s.cash < G.cost) r.classList.add("poor"); return r; })));
      if (!s.bag) nodes.push(ui.el("div", { class: "list-item" }, [ui.el("span", { class: "grow" }, [ui.el("b", { text: "원정 가방 넓히기" }), ui.el("div", { text: "12칸 → 16칸" })]), ui.button(ui.won(GB.state.RULES.bagCost), function () { var R = GB.state.RULES; if (s.cash < R.bagCost) { ui.toast("돈이 모자라요"); return; } GB.state.addCash(-R.bagCost); s.today.facility += R.bagCost; s.bag = R.bagPlus; GB.state.save(); GB.sfx.play("coin"); ui.toast("가방이 16칸이 됐어요!"); redraw(); }, "small")]));
      nodes.push(ui.text("우두머리 재료로 만드는 충격봉, 갑각 조끼, 행운 열쇠고리는 우두머리가 나타나면 만들 수 있어요."));
      nodes.push(ui.el("div", { class: "spacer" }), ui.el("div", { class: "sticky-bottom" }, [ui.button("정거장으로 돌아가기", function () { GB.go("day", { at: "gear" }); }, "small")]));
      var p = document.getElementById("panel"), y = p.scrollTop; ui.setPanel(nodes); p.scrollTop = scene._keep === who ? y : 0; scene._keep = who;
    },
    update: function () { return true; },
    bg: function (c, w, h, t) {
      var A = GB.sart, im = GB.assets.load("bg_workshop");
      if (im.ok) A.cover(c, im.img, 0, 0, w, h); else {
        A.corridor(c, 0, 0, w, h, t, { floor: 0.7, windows: [[0.1, 0.2, 0.07]] });
        var u = Math.min(w, h); [-1, 1].forEach(function (d) { A.prop.crate(c, w / 2 + d * w * 0.4, h * 0.8, u * 0.16, d < 0 ? "#cf9c62" : "#7fa3a0"); });
        A.box(c, w / 2 - w * 0.3, h * 0.11, w * 0.6, u * 0.03, 4, "#8b5a38", 2.5); ["gear_laser_sword", "gear_cryo_rifle", "gear_energy_shield", "gear_vest"].forEach(function (id, i) { GB.bart.gear(c, id, w / 2 + (i - 1.5) * w * 0.145, h * 0.11 + u * 0.1, u * 0.13); });
      }
      c.fillStyle = "rgba(40,24,30,.22)"; c.fillRect(0, 0, w, h);
    },
    draw: function (c, w, h, t) {
      var A = GB.sart, s = Math.min(w * 0.66, h * 0.74), x = w / 2, y = h * 0.95, g = C.gearOf(who); spots = [];
      A.ell(c, x, y, s * 0.42, s * 0.1, "rgba(255,226,160,.55)"); GB.bart.unit(c, { id: BD.HERO[who].id, key: who, side: 0 }, x, y, s, t, { vx: 0, vy: 1 });
      ["w", "a", "x"].forEach(function (sl, i) {
        var q = Math.min(76, w * 0.17, s * 0.5 - 24), X = i === 1 ? x + s * 0.5 + q * 0.3 : x - s * 0.5 - q * 0.3, Y = y - s * [0.74, 0.5, 0.2][i], it = g[sl]; X = Math.max(q * 0.6, Math.min(w - q * 0.6, X));
        A.box(c, X - q / 2, Y - q / 2, q, q, 14, it ? "#fff8ea" : "rgba(255,248,234,.5)", 3, "#7a4a2a"); if (it) GB.bart.gear(c, it.id, X, Y, q * 0.8);
        GB.assets.label(c, it ? BD.GEAR[it.id].name + (it.lv ? " +" + it.lv : "") : BD.SLOT[sl], X, Y + q / 2 + 13, 14, w * 0.32); spots.push({ sl: sl, x: X, y: Y, r: q * 0.7 });
      });
    },
    tap: function (x, y) { spots.forEach(function (q) { if (Math.hypot(x - q.x, y - q.y) < q.r) { GB.sfx.play("tap"); change(q.sl); } }); },
  };
  return scene;
})();
