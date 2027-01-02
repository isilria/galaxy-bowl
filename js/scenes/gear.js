/* 장비 공방 — 장비 사기, 입히기, 강화, 팔기(산 값의 65%) (장비점 + 도크 공방). 낮 행동을 쓰지 않아요
   무대: 고른 사람과 입은 장비 네 칸(누르면 그 탭으로). 판: 사람 고르기(얼굴 단추) → 무기·방어구·신발·장신구 탭 → 지금 낀 것, 가진 것, 살 수 있는 것
   강화는 지금 낀 것 옆에, 가방 넓히기는 장신구 탭 맨 아래에 있어요 */
GB.scenes.gear = (function () {
  var BD = GB.bdata, C = GB.crew, who = "owner", tab = "w", spots = [];
  function S() { return GB.state.get(); }
  function people() { return ["owner", "nari", "rock", "ciel", "haerang", "wingka"].filter(function (k) { return k === "owner" || k === "nari" || S().staff[k].hired; }); }
  function gname(g) { return BD.GEAR[g.id].name + (g.lv ? " +" + g.lv : ""); }
  function upText(slot) { return { w: "공격 +1", a: "방어 +1", s: "민첩 +1", x: "체력 +6" }[slot]; }
  function baseName(k, slot) { return slot === "w" ? BD.HERO[k].weapon + " (기본)" : "비어 있음"; }
  function redraw() { GB.spr.trim(); scene.panel(); GB.layout.refreshHud(); GB.stage.requestDraw(); }

  // 지점장 추천: 갚을 돈을 빼고도 살 수 있는 것 가운데
  function advice() {
    var s = S(), free = s.cash - GB.guide.due().need, own = function (id) { return s.gear.some(function (g) { return g.id === id; }); };
    var want = ["gear_laser_sword", "gear_vest", "gear_boost_boots", "gear_heat_pistol", "gear_aim_goggles"].filter(function (id) { return !own(id); });
    var pick = want.filter(function (id) { return BD.GEAR[id].cost <= free; })[0];
    if (pick) return { id: pick, text: "갚을 돈을 빼고도 여유가 있어요. " + GB.ui.josa(BD.GEAR[pick].name, "을/를") + " 먼저 사는 게 좋겠어요." };
    return { id: null, text: "장비는 급하지 않아요. " + GB.ch.dt(GB.guide.due().day) + "에 나갈 돈부터 모으고 천천히 사도 돼요." };
  }
  function buy(id) {
    var ui = GB.ui, G = BD.GEAR[id], s = S(), d = GB.guide.due();
    var ms = C.matShort ? C.matShort(id) : []; if (ms.length) { ui.toast(ms.map(function (m) { return GB.data.ING[m.id].name + " " + (m.need - m.have) + "개"; }).join(", ") + "가 더 있어야 해요"); return; }      // 0.9.4 재료도 드는 장비
    if (s.cash < G.cost) {
      if (G.out) { ui.balloon({ title: G.name + " " + ui.won(G.cost), content: ui.el("div", { class: "who-top" }, [look(id), ui.el("div", {}, [ui.text(G.text), ui.text("돈이 " + ui.won(G.cost - s.cash) + " 모자라요.")])]), onClose: GB.spr.trim }); return; }      // 옷은 돈이 모자라도 입은 모습을 볼 수 있어요
      ui.toast("돈이 " + ui.won(G.cost - s.cash) + " 모자라요"); return;
    }
    var after = s.cash - G.cost, box = ui.balloon({ title: G.name + " " + ui.won(G.cost), content: ui.el("div", { class: "b-col" }, [
      ui.el("div", { class: "who-top" }, [G.out ? look(id) : GB.bart.icon(id, 60), ui.text(G.text)]), G.mat ? ui.text("재료 " + C.matText(id) + "도 같이 들어요.") : null, after < d.need ? ui.text("사고 나면 " + GB.ch.dt(d.day) + "까지 " + GB.ui.josa(ui.won(d.need - after), "을/를") + " 더 모아야 해요.") : null, ui.text(G.out ? "누가 입을까요?" : "누가 쓸까요?"),
      ui.row(people().map(function (k) { return ui.button(BD.HERO[k].name, function () { box.close(); C.wear(C.buyGear(id), k); who = k; GB.sfx.play("buy"); ui.toast(ui.josa(BD.HERO[k].name, "이/가") + " " + ui.josa(G.name, "을/를") + " 갖췄어요!"); redraw(); }, "small primary"); }))]), buttons: [{ label: "안 사기" }], onClose: G.out ? GB.spr.trim : null });
  }
  function setTab(v) { if (tab === v) return; tab = v; GB.sfx.play("tap"); redraw(); }
  function put(g) {                // 가진 것을 고른 사람에게
    var ui = GB.ui, from = g.on; C.wear(g, who); GB.sfx.play("equip");
    ui.toast(from ? ui.josa(BD.HERO[from].name, "이/가") + " 쓰던 " + ui.josa(gname(g), "을/를") + " 가져왔어요" : ui.josa(BD.HERO[who].name, "이/가") + " " + ui.josa(gname(g), "을/를") + " 갖췄어요!"); redraw();
  }
  function strong(g) {
    var ui = GB.ui, s = S(), m = C.upMat(), cost = BD.UPCOST[g.lv], slot = BD.GEAR[g.id].slot;
    if (!m) { ui.toast("사냥 재료가 같은 걸로 2개 필요해요"); return; }
    if (s.cash < cost) { ui.toast("돈이 " + ui.won(cost - s.cash) + " 모자라요"); return; }
    ui.confirm(gname(g) + " 강화", GB.ui.josa(ui.won(cost), "과/와") + " " + GB.data.ING[m].name + " 2개로 +" + GB.ui.josa((g.lv + 1), "이/가") + " 돼요. " + upText(slot) + ". 실패는 없어요.", "강화하기", function () { if (C.upgrade(g)) { GB.sfx.play("forge"); ui.toast(GB.ui.josa(gname(g), "이/가") + " 됐어요!"); redraw(); } });
  }
  function sell(g) {               // 실수로 팔지 않게 한 번 물어요
    var ui = GB.ui, G = BD.GEAR[g.id], v = C.sellPrice(g), nm = gname(g), on = g.on, H = on && BD.HERO[on];
    ui.balloon({ title: nm + " 팔기", cls: "g-sell", content: ui.el("div", { class: "who-top" }, [GB.bart.icon(g.id, 60), ui.el("div", { class: "b-col" }, [ui.text("산 값 " + ui.won(G.cost) + "의 65%인 " + ui.won(v) + "에 팔려요."),
      on ? ui.text("지금 " + ui.josa(H.name, "이/가") + " 끼고 있어요. 팔면 " + (G.slot === "w" ? "처음 쓰던 " + ui.josa(H.weapon, "으로/로") + " 돌아가요." : BD.SLOT[G.slot] + " 칸이 비어요.")) : null, g.lv ? ui.text("+" + g.lv + "까지 강화한 것도 함께 사라져요.") : null].filter(Boolean))]),
      buttons: [{ label: "안 팔기" }, { label: ui.won(v) + "에 팔기", cls: "primary", onClick: function () { if (!C.sellGear(g)) return; GB.sfx.play("coin"); ui.toast(ui.josa(nm, "을/를") + " 팔았어요 (+" + ui.won(v) + ")"); redraw(); } }] });
  }
  function mineRow(q) {            // 가진 것 한 줄: 누르면 껴요. 오른쪽에 끼기·팔기
    var ui = GB.ui, k = kind(q.id), x = ui.el("div", { class: "list-item who-row g-mine" }, [GB.bart.icon(q.id, 42), ui.el("span", { class: "grow" }, [ui.el("b", {}, [k ? ui.el("i", { class: "g-tag" + (/총|활|포/.test(k) ? " gun" : ""), text: k }) : null, document.createTextNode(gname(q))].filter(Boolean)), ui.el("div", { text: q.on ? ui.josa(BD.HERO[q.on].name, "이/가") + " 끼고 있어요" : BD.GEAR[q.id].text })]),
      ui.el("span", { class: "g-btns" }, [ui.button(q.on ? "가져오기" : "끼기", function () { put(q); }, "small primary"), ui.button("팔기", function () { sell(q); }, "small")])]);
    x.addEventListener("click", function (e) { if (!e.target.closest("button")) put(q); }); return x;
  }
  function kind(id) { var G = BD.GEAR[id]; return G.slot === "w" ? (G.gun ? G.w === "bow" ? "활" : G.w === "launcher" ? "포" : "총" : "근접") : G.out ? "옷" : ""; }
  // 입은 모습 미리 보기 (사기 창). 그림이 올 때까지는 원래 옷
  function look(id) {
    var cv = GB.ui.el("canvas", { class: "g-look" }), n = 0, iv; cv.width = 300; cv.height = 340;
    function paint() { if (n > 3 && !cv.isConnected) { clearInterval(iv); return; } n++; var c = cv.getContext("2d"); if (!c) return; c.clearRect(0, 0, 300, 340); GB.bart.unit(c, { id: BD.HERO[who].id, key: who, side: 0, out: BD.GEAR[id].out }, 150, 302, 232, n / 10, { vx: 0, vy: 1, iso: true, act: { bare: 1 } }); }
    paint(); iv = setInterval(paint, 100); return cv;
  }
  function row(id, name, text, fn, right, tag) {
    var ui = GB.ui, x = ui.el("button", { type: "button", class: "list-item who-row" }, [GB.bart.icon(id, 42), ui.el("span", { class: "grow" }, [ui.el("b", {}, [tag ? ui.el("i", { class: "g-tag" + (/총|활|포/.test(tag) ? " gun" : ""), text: tag }) : null, document.createTextNode(name)].filter(Boolean)), ui.el("div", { text: text })]), right ? ui.el("b", { text: right }) : null]);
    x.addEventListener("click", fn); return x;
  }
  var EMPTY = { w: "⚔", a: "🦺", s: "👟", x: "✨" }, BOSS = { w: "철갑 집게 망치", a: "불꽃 비늘 조끼", x: "대왕게 행운 열쇠고리" };
  function peopleRow() {           // 사람: 얼굴 단추
    var ui = GB.ui;
    return ui.el("div", { class: "g-who" }, people().map(function (k) { var b = ui.el("button", { type: "button", class: k === who ? "on" : "", "aria-label": BD.HERO[k].name }, [GB.bart.icon("", 44, k), k === who ? ui.el("span", { text: BD.HERO[k].name }) : null].filter(Boolean)); b.addEventListener("click", function () { if (who === k) return; who = k; GB.sfx.play("tap"); redraw(); }); return b; }));
  }
  function tabRow(ad) {         // 종류: 서류철 같은 탭. 가진 개수 (낀 것 그림은 왼쪽 무대에)
    var ui = GB.ui;
    return ui.el("div", { class: "g-tabs", role: "tablist" }, ["w", "a", "s", "x"].map(function (sl) {
      var n = S().gear.filter(function (q) { return BD.GEAR[q.id].slot === sl; }).length, rec = sl !== tab && ad.id && BD.GEAR[ad.id].slot === sl, b = ui.el("button", { type: "button", role: "tab", "aria-selected": String(sl === tab), class: sl === tab ? "on" : "" }, [ui.el("span", { class: "g-t" }, [ui.el("b", { text: BD.SLOT[sl] }), rec ? ui.el("span", { class: "g-rec", text: "추천" }) : ui.el("span", { text: n ? n + "개" : "없음" })])]);
      b.addEventListener("click", function () { setTab(sl); }); return b;
    }));
  }

  var scene = {
    title: "", free: true, assetGroup: "gear",
    enter: function () { scene._keep = null; if (people().indexOf(who) < 0) who = "owner"; this.panel(); },
    panel: function () {
      var ui = GB.ui, s = S(), g = C.gearOf(who), st = GB.rules2.heroStats(who, C.rec(who), GB.b2next.on), ad = advice(), it = g[tab], word = BD.SLOT[tab], box = [], nodes = [ui.title("장비 공방"), peopleRow()];
      nodes.push(ui.el("div", { class: "g-stat" }, [["체력", st.max], ["공격", st.atk], ["방어", st.def], ["행동력", st.apMax]].map(function (q) { return ui.el("span", {}, [q[0] + " ", ui.el("b", { text: String(q[1]) })]); })));
      nodes.push(tabRow(ad));
      function sec(t) { box.push(ui.el("div", { class: "sec", text: t })); }
      sec("지금 낀 " + word);
      box.push(ui.el("div", { class: "list" }, [ui.el("div", { class: "list-item g-now" + (it ? " it" : "") }, [it ? GB.bart.icon(it.id, 46) : tab === "w" ? GB.bart.icon("", 46, who) : ui.el("span", { class: "gi empty", text: EMPTY[tab] }),
        ui.el("span", { class: "grow" }, [ui.el("b", { text: it ? gname(it) : baseName(who, tab) }), ui.el("div", { text: it ? BD.GEAR[it.id].text + (it.lv >= 3 ? " · 끝까지 강화했어요" : "") : tab === "w" ? "처음부터 쓰던 무기예요" : "아직 아무것도 안 꼈어요" })]),
        it ? ui.el("span", { class: "g-btns" }, [it.lv < 3 ? ui.button("강화", function () { strong(it); }, "small primary") : null, ui.button("빼기", function () { it.on = null; GB.state.save(); GB.sfx.play("tap"); redraw(); }, "small"), ui.button("팔기", function () { sell(it); }, "small")].filter(Boolean)) : null].filter(Boolean))]));
      var mine = s.gear.filter(function (q) { return BD.GEAR[q.id].slot === tab && q !== it; });
      if (mine.length) {
        sec("가진 " + word);
        box.push(ui.el("div", { class: "list" }, mine.map(mineRow)));
      }
      sec("살 수 있는 " + word);
      var ids = Object.keys(BD.GEAR).filter(function (id) { return BD.GEAR[id].slot === tab && (BD.GEAR[id].ch || 1) <= GB.ch.n(); });      // 0.9.4 ch 2 장비는 2장부터
      (tab === "w" ? ["근접", "총"] : tab === "a" ? ["", "옷"] : [""]).forEach(function (kd) {
        if (kd) box.push(ui.el("div", { class: "g-sub" }, [ui.el("i", { class: "g-tag" + (kd === "총" ? " gun" : ""), text: kd === "총" ? "총과 활" : kd }), ui.el("span", { text: kd === "옷" ? "입으면 원정에서 모습이 달라져요" : kd === "총" ? "멀리서 쏴요. 활과 유탄포는 바위를 넘겨 쏴요" : "바로 옆이나 2칸 앞까지 닿아요" })]));
        box.push(ui.el("div", { class: "list" }, ids.filter(function (id) { return tab === "w" ? !!BD.GEAR[id].gun === (kd === "총") : kind(id) === kd; }).map(function (id) {
          var G = BD.GEAR[id], n = s.gear.filter(function (q) { return q.id === id; }).length, r = row(id, G.name + (n ? " (" + n + "개 있음)" : ""), G.text + (G.mat ? " · 재료 " + C.matText(id) : ""), function () { buy(id); }, ui.won(G.cost), id === ad.id ? "추천" : (G.ch === 2 ? "새것" : "")); if (id === ad.id) r.classList.add("hl"); if (s.cash < G.cost || G.mat && C.matShort(id).length) r.classList.add("poor"); return r;
        })));
      });
      if (tab === "x") { var RB = GB.state.RULES, now = GB.state.bagSize(), cost = GB.state.bagCost(); sec("원정 가방"); box.push(ui.el("div", { class: "list" }, [ui.el("div", { class: "list-item" + (cost && s.cash < cost ? " poor" : "") }, [ui.el("span", { class: "gi empty", text: "🎒" }), ui.el("span", { class: "grow" }, [ui.el("b", { text: cost ? "가방 넓히기" : "가방이 제일 커요" }), ui.el("div", { text: cost ? now + "칸 → " + (now + RB.bagPlus) + "칸 (" + RB.bagMax + "칸까지)" : now + "칸" })]), cost ? ui.button(ui.won(cost), function () { var c = GB.state.bagCost(); if (!c) return; if (s.cash < c) { ui.toast("돈이 모자라요"); return; } GB.state.addCash(-c); s.today.facility += c; s.bag = (s.bag || 0) + RB.bagPlus; GB.state.save(); GB.sfx.play("buy"); ui.toast("가방이 " + GB.state.bagSize() + "칸이 됐어요!"); redraw(); }, "small") : null].filter(Boolean))])); }      // 2칸씩 24칸까지 (0.8.53, 사용자 12-26)
      box.push(ui.el("div", { class: "boss-note" }, [ui.el("div", { class: "who", text: "지점장" }), ui.el("div", { text: ad.text })]));
      if (tab === "s") box.push(ui.text("싸울 때 한 칸 걷는 데 행동력이 0.5 들어요. 행동력 +1이면 두 칸을 더 걸어요."));
      else box.push(ui.text(ui.josa(BOSS[tab], "은/는") + " 소금 바다·붉은 모래 사막 4주차 우두머리에게서 얻는 재료로 만들어요."));
      nodes.push(ui.el("div", { class: "g-box" }, box));
      var p = document.getElementById("panel"), y = p.scrollTop, k = who + tab; ui.setPanel(nodes); var top = p.querySelector(".g-box").offsetTop - p.querySelector(".g-tabs").offsetHeight; p.scrollTop = scene._keep === k ? y : Math.min(y, Math.max(0, top)); scene._keep = k;      // 탭을 바꾸면 그 탭 맨 위부터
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
      A.ell(c, x, y, s * 0.42, s * 0.1, "rgba(255,226,160,.55)"); GB.bart.unit(c, { id: BD.HERO[who].id, key: who, side: 0 }, x, y, s, t, { vx: 0, vy: 1, iso: true, wscale: 0.88 });      // 0.9.5 전투와 같은 마름모 그림(d)으로: 무기 크기와 쥐는 손이 전투와 같아요
      ["w", "a", "x", "s"].forEach(function (sl, i) {
        var q = Math.min(76, w * 0.17, s * 0.5 - 24), X = i % 2 ? x + s * 0.5 + q * 0.3 : x - s * 0.5 - q * 0.3, Y = y - s * [0.74, 0.74, 0.24, 0.24][i], it = g[sl]; X = Math.max(q * 0.6, Math.min(w - q * 0.6, X));
        if (sl === tab) A.box(c, X - q / 2 - 5, Y - q / 2 - 5, q + 10, q + 10, 18, "#f0913f", 0); A.box(c, X - q / 2, Y - q / 2, q, q, 14, it ? "#fff8ea" : sl === tab ? "#f3dfc0" : "rgba(255,248,234,.5)", 3, "#7a4a2a"); if (it) GB.bart.gear(c, it.id, X, Y, q * 0.8);
        GB.assets.label(c, it ? BD.GEAR[it.id].name + (it.lv ? " +" + it.lv : "") : BD.SLOT[sl], X, Y + q / 2 + 13, 14, w * 0.32); spots.push({ sl: sl, x: X, y: Y, r: q * 0.7 });
      });
    },
    tap: function (x, y) { spots.forEach(function (q) { if (Math.hypot(x - q.x, y - q.y) < q.r) { setTab(q.sl); } }); },
  };
  return scene;
})();
