/* 낮 — 정거장 배치도에서 갈 곳 고르기 (2026-12-23 시안 '밀어 보기', 0.5.0부터 화면 가득)
   끌면 밀리고, 두 손가락·휠로 키우고, 갈 곳을 누르면 그 방만 밝아지면서 풍선창이 나와요.
   화면 밖에 있는 갈 곳은 가장자리 화살표로 알려 주고, 누르면 그쪽으로 옮겨 가요.
   이름표는 갈 수 있는 곳에만 달아요. 조리도구 가게·고용 게시판·장비 공방·물약 공방은 들렀다 돌아올 수 있고(낮 행동을 안 써요),
   시장과 원정 준비도 뒤로 가기로 돌아올 수 있고(0.8.20), 원정을 떠나거나 우리 가게(쉬기)를 고르면 저녁으로 이어져요.
   가게 자리 셋(shop1~3)은 늘 보여요. 다음에 옮겨 갈 가게는 '임대' 간판이 붙어 있고, 누르면 여기서 이사해요. */
GB.scenes.day = (function () {
  var NAME = { home: "우리 가게", tools: "조리도구 가게", market: "시장", potion: "물약 공방", dock: "도킹 스테이션", hire: "고용 게시판", gear: "장비 공방", popup: "이동상인" };
  var ORDER = ["market", "dock", "tools", "potion", "gear", "hire", "home"], VISIT = { tools: 1, potion: 1, gear: 1, hire: 1 };
  var PLATEY = { gear: 0.05, popup: 1.0 };           // 장비 공방 이름표는 방 위쪽에 (옆 고용 게시판 것과 안 겹치게)
  var cam = { x: 0, y: 0, k: 1 }, move = null, sized = "", view = { w: 0, h: 0 }, tags = [], plates = [], fly = 0, from = null, flying = null, box = null, waiting = null, bg = null, moving = null;

  function nameOf(k) { return lot(k) ? GB.shops.LIST[lot(k)].name : NAME[k]; }
  function world() { return GB.station.world(); }
  function lot(k) { var m = /^shop(\d)$/.exec(k); return m ? +m[1] : 0; }                     // "shop2" → 2 (가게 자리)
  function place(k) { return k === "popup" ? GB.evt.stall() : lot(k) ? world().shops[lot(k)] : world().go[k]; }
  function popOn() { return !!(GB.evt && GB.evt.pop()); }      // 오늘 이동상인 팝업스토어가 왔나 (js/event/event.js)
  function keys() { var to = GB.shops.target(); return ORDER.concat(popOn() ? ["popup"] : [], to ? ["shop" + to.n] : []); }      // 이름표가 붙는 곳: 갈 곳들 + 다음에 옮겨 갈 가게
  function ready() { var to = GB.shops.target(); return !!to && GB.state.get().cash >= to.move; }
  function fit() { var w = world(); return Math.min(view.w / w.w, view.h / w.h); }
  // 아래 쪽지 줄만큼 남기고 정거장이 위아래로 꽉 차게
  function low() { return 82 * GB.layout.u() + GB.layout.safe().b; }
  function baseK() { return Math.max(0.6, (view.h - low()) / (world().h + 20)); }
  function clamp(c) {
    var w = world(), f = GB.layout.safe(), sw = view.w / c.k, sh = view.h / c.k, bot = low() / c.k, L = f.l > 40 ? f.l / c.k : 12, Rt = f.r > 40 ? f.r / c.k : 12, T = f.t > 40 ? f.t / c.k : 10;
    var x0 = sw / 2 - L, x1 = w.w + Rt - sw / 2, y0 = sh / 2 - T, y1 = w.h + bot + 8 - sh / 2;
    c.x = x0 > x1 ? (x0 + x1) / 2 : Math.max(x0, Math.min(x1, c.x));
    c.y = y0 > y1 ? (y0 + y1) / 2 : Math.max(y0, Math.min(y1, c.y));
    return c;
  }
  function sx(x) { return (x - cam.x) * cam.k + view.w / 2; }
  function sy(y) { return (y - cam.y) * cam.k + view.h / 2; }
  function rectOf(k) { var r = place(k); return { x: sx(r.x), y: sy(r.y), w: r.w * cam.k, h: r.h * cam.k }; }
  function center(k, dy) { var r = place(k); return clamp({ x: r.x + r.w / 2, y: r.y + r.h / 2 + (dy || 0), k: cam.k }); }
  function panTo(c, done) { move = { from: { x: cam.x, y: cam.y }, to: c, t: 0, done: done }; }

  function info() {
    var expect = GB.forecast ? GB.forecast().expect : 8, have = GB.state.plates(), lack = Math.max(0, expect - have), s = GB.state.get();
    if (GB.crew.closed()) return { expect: 0, have: have, lack: 0, hot: "home", closed: true };
    return { expect: expect, have: have, lack: lack, hot: lack > 0 && s.cash >= 5 ? "market" : "dock" };
  }
  function sub(k, f) { return lot(k) ? GB.shops.seats(lot(k)) + "석 · 옮겨 갈 곳" : k === "tools" ? toolSub() : k === "market" ? (f.lack ? f.lack + "접시 모자라요" : "재료는 넉넉해요") : k === "dock" ? "원정 나가기" : k === "popup" ? "원정 재료 " + GB.evt.pop().items.length + "가지" : k === "potion" ? (items() ? "물약·도구 " + items() + "개" : "물약 만들기") : k === "gear" ? "장비 사고 강화" : k === "hire" ? hireSub() : f.closed ? "오늘은 쉬는 날" : "바로 저녁 영업"; }
  function items() { var s = GB.state.get(); return Object.keys(s.items).reduce(function (a, id) { return a + GB.state.itemCount(id); }, 0); }
  function toolSub() { return ["burner", "oven", "cold"].some(function (t) { var q = GB.shops.next(t); return q && q.cost && !GB.shops.why(t); }) ? "살 수 있는 게 있어요" : "화구·오븐 키우기"; }
  function hireSub() { if (!GB.shops.get().hire) return "다음 가게부터"; var b = GB.crew.blue().length, n = GB.crew.applicants().length; return b ? "고민 있는 직원 " + b + "명" : n ? "지원자 " + n + "명" : "직원 " + GB.state.hiredList().length + "명"; }

  function go(k) {
    var s = GB.state.get();
    if (flying || moving) return;
    if (k === "market") { s.today.dayAction = "시장"; GB.go("market"); }
    else if (k === "home") { s.today.dayAction = "쉬기"; if (!s.today.rested) { s.today.rested = true; GB.crew.restDay(); } GB.go("shop"); }
    else if (VISIT[k]) GB.go(k);
    else if (k === "dock") {                       // 우주선이 떠난 다음 원정 준비로
      var r = rectOf("dock"), far = r.x < 0 || r.y < 0 || r.x + r.w > view.w || r.y + r.h > view.h;
      flying = { t: 0 };      // 소리는 배가 움직이기 시작할 때 (아래 update)
      if (far) panTo(center("dock"));
    }
  }
  // 방을 누름: 방이 잘 보이게 옮긴 다음 풍선창
  function pick(k) {
    if (box || waiting || flying || moving) return;
    GB.sfx.play("tap");
    var w = place(k), left = w.x + w.w / 2 < world().w / 2, c = { k: cam.k, x: w.x + w.w / 2 + (left ? 1 : -1) * view.w * 0.2 / cam.k, y: w.y + w.h / 2 };
    waiting = k; panTo(clamp(c), function () { waiting = null; if (lot(k)) openLot(lot(k)); else open(k); });
  }
  function open(k) {
    if (GB.current !== scene) return;
    if (k === "popup") { box = GB.evt.popOpen(rectOf("popup"), function () { box = null; }); return; }
    var ui = GB.ui, s = GB.state.get(), f = info(), r = rectOf(k);
    var no = GB.hunt.canJoin("owner"), fat = GB.crew.cond("owner").fat, hs = GB.crew.applicants();
    var T = {
      market: ["시장 가기", (f.lack ? "오늘 손님은 " + f.expect + "명쯤인데 재료는 " + f.have + "접시예요. 모자란 재료를 사요. 장을 보고 저녁 영업으로 가도 되고, 정거장으로 돌아와도 돼요." : "재료는 넉넉해요. 더 사 두고 싶으면 들러요. 장을 보고 정거장으로 돌아와도 돼요."), [["가진 돈", ui.won(s.cash)]], "시장으로 가기"],
      dock: ["원정 나가기", no ? "지점장이 오늘은 푹 쉬어야 해요. 원정은 내일 가요." : "꼬마 우주선을 타고 재료를 사냥해요. " + GB.trip.where(s) + " 다녀오면 저녁 영업이에요.", [["갈 곳", GB.trip.count(s)], ["지점장 피로", String(fat)]], no ? "" : "출발하기"],
      tools: ["조리도구 가게", "화구와 오븐을 큰 걸로 바꾸면 한 번에 더 많이 만들어요. 산 도구는 이사할 때 가져가요. 들렀다가 다른 데도 갈 수 있어요.", [["화구", GB.shops.now("burner").name], ["가진 돈", ui.won(s.cash)]], "들어가기"],
      potion: ["물약 공방", "원정에 가져갈 물약을 만들고 도구를 챙겨요. 들렀다가 다른 데도 갈 수 있어요.", [["가진 것", items() + "개"], ["가진 돈", ui.won(s.cash)]], "들어가기"],
      gear: ["장비 공방", "무기와 방어구를 사서 갖추고, 사냥 재료로 강화해요. 들렀다가 다른 데도 갈 수 있어요.", [["가진 장비", s.gear.length + "개"], ["가진 돈", ui.won(s.cash)]], "들어가기"],
      hire: ["고용 게시판", !GB.shops.get().hire ? "첫 가게는 좁아서 지점장 혼자 해요. " + GB.ui.josa(GB.shops.LIST[2].name, "으로/로") + " 옮기면 직원을 구할 수 있어요." : hs.length ? ui.josa(hs.map(function (q) { return GB.data.STAFF[q].name; }).join("·"), "이/가") + " 지원했어요. 직원 칭찬과 식사도 여기서 챙겨요." : GB.state.hiredList().length ? "직원 피로와 사기를 보고 칭찬과 식사를 챙겨요. 새 지원자는 아직 없어요." : "아직 지원자가 없어요. 내일이면 나리가 지원할 거예요.", [["직원", GB.state.hiredList().length + "명"], ["지원자", hs.length + "명"]], "들어가기"],
      home: f.closed ? ["우리 " + GB.shops.get().name, "지점장이 많이 지쳐서 오늘은 가게 문을 못 열어요. 하루 푹 쉬고 내일 다시 열어요.", [["지점장 피로", String(fat)]], "하루 쉬기"] : ["우리 " + GB.shops.get().name, "낮에는 쉬고 바로 저녁 영업을 준비해요. 쉬면 모두 피로가 40 줄어요.", [["지점장 피로", String(fat)], ["오늘 손님", f.expect + "명쯤"], ["재료", f.have + "접시"]], "영업 준비하기"],
    }[k];
    box = ui.balloon({
      cls: "cream", title: T[0], spot: r,
      content: ui.el("div", { class: "b-col" }, [ui.el("div", { class: "place-text", text: T[1] }), T[2].length ? ui.el("div", { class: "facts" }, T[2].map(function (q) { return ui.el("span", {}, [q[0] + " ", ui.el("b", { text: q[1] })]); })) : null]),
      buttons: T[3] ? [{ label: "닫기", cls: "wood" }, { label: T[3], cls: "wood go", onClick: function () { go(k); } }] : [{ label: "알겠어요", cls: "wood go" }],
      onClose: function () { box = null; },
    });
  }

  // 가게 자리를 눌렀을 때: 다음 가게면 이사, 더 큰 가게면 순서 안내, 나온 가게면 새 주인
  function openLot(n) {
    if (GB.current !== scene) return;
    var ui = GB.ui, SH = GB.shops, q = SH.LIST[n], s = GB.state.get(), me = SH.get(), mode = GB.station.mode(n), lack = q.move - s.cash, d = GB.guide.due(), short = d.need - (s.cash - q.move);
    var text, facts = [], btns = [{ label: "알겠어요", cls: "wood go" }];
    if (mode === "next") text = "예전에 우리가 있던 " + q.name + " 자리예요. 지금은 " + ui.josa(q.next, "이/가") + " 들어와 있어요.";
    else {
      facts = [["이사 비용", ui.won(q.move)], ["자리", me.n + 1 === n ? SH.seats(me.n) + " → " + SH.seats(n) + "석" : SH.seats(n) + "석"], ["임대료", "일주일 " + ui.won(q.rent)]];
      if (n !== me.n + 1) text = "넓고 번듯한 자리지만 아직은 일러요. 먼저 " + GB.ui.josa(SH.LIST[n - 1].name, "으로/로") + " 옮긴 다음에 와요.";
      else {
        text = (n === 2 ? "직원을 구할 수 있고 손님이 더 와요. 2단 오븐도 놓을 수 있어요." : "냉각대가 딸려 있어서 루미나 손님이 좋아하는 차가운 요리를 낼 수 있어요. 손님이 훨씬 많이 와요.") + " " + (lack > 0 ? "돈이 " + ui.won(lack) + " 모자라요." : short > 0 ? "다만 옮기고 나면 " + d.day + "일차까지 " + GB.ui.josa(ui.won(short), "을/를") + " 더 모아야 해요." : "옮겨도 " + d.day + "일차에 나갈 돈은 남아요.");
        if (lack <= 0) btns = [{ label: "나중에", cls: "wood" }, { label: "이사하기", cls: "wood go", onClick: function () { moveTo(n); } }];
      }
    }
    box = ui.balloon({ cls: "cream", title: mode === "next" ? q.next : q.name + (mode === "lease" ? " (임대)" : ""), spot: rectOf("shop" + n),
      content: ui.el("div", { class: "b-col" }, [ui.el("div", { class: "place-text", text: text }), facts.length ? ui.el("div", { class: "facts" }, facts.map(function (z) { return ui.el("span", {}, [z[0] + " ", ui.el("b", { text: z[1] })]); })) : null]),
      buttons: btns, onClose: function () { box = null; } });
  }
  // 이삿날: 상자들이 복도를 지나 새 가게로 가고, 다 옮기면 새 가게가 열려요
  function moveTo(n) {
    var W = world(), a = W.shops[GB.shops.get().n], b = W.shops[n], q = GB.shops.move(); if (!q) return;
    moving = { t: 0, a: { x: a.x + a.w / 2, y: 276 }, b: { x: b.x + b.w / 2, y: 276 }, n: n };
    GB.sfx.play("boxes"); ui0(); cam.k = Math.min(cam.k, baseK()); panTo(clamp({ k: cam.k, x: b.x + b.w / 2, y: b.y + b.h / 2 }));
  }
  function ui0() { GB.ui.setOverlay([]); }
  function moved(n) {
    var ui = GB.ui, q = GB.shops.LIST[n]; GB.sfx.play("fanfare"); GB.guide.plan(); scene.panel();
    var L = n === 2 ? ["자리가 " + GB.shops.seats(2) + "개로 늘었어요. 이제 고용 게시판에서 직원을 구할 수 있어요.", "쓰던 화구와 화덕은 그대로 가져왔어요. 조리도구 가게에 2단 오븐도 새로 들어왔어요."]
      : ["자리가 " + GB.shops.seats(3) + "개예요. 냉각대가 딸려 있어서 차가운 요리도 낼 수 있어요.", "가게가 번듯해서 같은 요리도 값을 더 받아요. 6구 화구와 3단 큰 오븐을 들이면 손님이 더 와요."].concat(GB.state.get().staff.ciel.hired && GB.state.get().staff.ciel.role === "냉각대" ? ["냉각대는 시엘이 맡았어요."] : []);
    ui.balloon({ cls: "cream", title: GB.ui.josa(q.name, "으로/로") + " 이사했어요!", content: ui.el("div", { class: "b-col" }, L.concat(["오늘 저녁에는 구경 온 손님이 조금 더 올 거예요."]).map(function (t) { return ui.el("div", { class: "place-text", text: t }); })), buttons: [{ label: "좋아요", cls: "wood go" }] });
  }
  function boxes(c) {                 // 배치도 좌표. 상자 여섯이 줄지어 가요
    for (var i = 0; i < 6; i++) { var e = Math.max(0, Math.min(1, (moving.t - i * 0.12) / 1.3)); if (e <= 0 || e >= 1) continue; e = e * e * (3 - 2 * e); GB.sart.prop.crate(c, moving.a.x + (moving.b.x - moving.a.x) * e, 264 - Math.abs(Math.sin(e * 34 + i)) * 7, 24, ["#cf9c62", "#7fa3a0", "#d9825f"][i % 3]); }
  }

  // 화면에 그리는 이름표·화살표 (배치도를 키워도 글자 크기는 그대로)
  function pill(c, x, y, w, h, fill, ink, r) { GB.sart.box(c, x, y, w, h, r == null ? h / 2 : r, fill, 3, ink || "#7a4a2a"); }
  function txt(c, s, x, y, size, title, col, max) { c.font = GB.font(size, title ? 400 : 700, title); c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = col || "#3a2010"; c.fillText(s, x, y, max || undefined); }
  function labels(c, f) {
    plates = []; tags = [];
    var hot = box || waiting ? null : f.hot, big = view.w > 760 && view.h > 520, u = GB.layout.u(), S0 = GB.layout.safe();
    // 떠 있는 단추(정보표·설정·쪽지·큰 단추)를 피해서 이름표를 놓아요
    var keep = [{ x: 0, y: 0, w: S0.tlx + 250 * u, h: S0.t + 54 * u }, { x: view.w - S0.r - 58 * u, y: 0, w: S0.r + 58 * u, h: S0.try + (GB.reg ? 196 : 126) * u }, { x: 0, y: view.h - low(), w: view.w, h: low() }, { x: view.w - S0.brx - 200 * u, y: view.h - S0.b - 78 * u, w: S0.brx + 200 * u, h: S0.b + 78 * u }];
    var hitKeep = function (q) { return keep.filter(function (z) { return q.x < z.x + z.w && z.x < q.x + q.w && q.y < z.y + z.h && z.y < q.y + q.h; })[0]; };
    keys().forEach(function (k) {
      var r = rectOf(k), vx = Math.max(0, Math.min(view.w, r.x + r.w) - Math.max(0, r.x)), vy = Math.max(0, Math.min(view.h, r.y + r.h) - Math.max(0, r.y));
      if (vx * vy < r.w * r.h * 0.42 || vx < Math.min(84, r.w * 0.7) || vy < 56) { if (!lot(k) || ready()) tags.push({ k: k, r: r }); return; }      // 이사는 돈이 모였을 때만 화살표로 알려요
      var s2 = sub(k, f), t1 = big ? 22 : 19, t2 = big ? 16 : 15, h = big ? 56 : 50;
      c.font = GB.font(t2); var w = c.measureText(s2).width; c.font = GB.font(t1, 400, true); w = Math.max(w, c.measureText(nameOf(k)).width) + 26;
      w = Math.min(w, Math.max(vx, 100) - 4);
      var x = Math.max(4, Math.min(view.w - w - 4, r.x + r.w * (k === "dock" ? 0.35 : 0.5) - w / 2)), y = Math.min(r.y + r.h, view.h) - h - 6;
      if (PLATEY[k]) y = r.y + r.h * PLATEY[k];
      x = Math.max(S0.l, Math.min(view.w - S0.r - w, x)); y = Math.max(y, r.y + 4);
      var z = hitKeep({ x: x, y: y, w: w, h: h });
      if (z) { if (z.y > 0) y = Math.max(r.y + 4, z.y - h - 4); else if (z.y + z.h + h + 4 < r.y + r.h) y = z.y + z.h + 4; else x = z.x > 0 ? z.x - w - 4 : z.x + z.w + 4; }
      pill(c, x, y, w, h, k === hot ? "#ffbe72" : "#fff8ea", k === hot ? "#7a3a0e" : null, 14);
      txt(c, nameOf(k), x + w / 2, y + h * 0.34, t1, true); txt(c, s2, x + w / 2, y + h * 0.73, t2, false, null, w - 10);
      plates.push({ k: k, x: x, y: y, w: w, h: h });
      if (k === hot) { var pw = big ? 118 : 104, ph = big ? 32 : 28; var py = Math.max(S0.t, r.y - 4); if (py + ph < y && !hitKeep({ x: r.x + r.w / 2 - pw / 2, y: py, w: pw, h: ph })) { pill(c, Math.max(4, Math.min(view.w - pw - 4, r.x + r.w / 2 - pw / 2)), py, pw, ph, "#d9583f", "#6e1f12"); txt(c, "지점장 추천", Math.max(4 + pw / 2, Math.min(view.w - 4 - pw / 2, r.x + r.w / 2)), py + ph / 2 + 1, big ? 17 : 15, true, "#fff"); } }
    });
    // 화면 밖 갈 곳: 가장자리 화살표
    c.font = GB.font(17, 400, true);
    tags.forEach(function (q) {
      var cx = q.r.x + q.r.w / 2, cy = q.r.y + q.r.h / 2, w = c.measureText(nameOf(q.k)).width + 50, h = 42;
      q.a = Math.atan2(cy - view.h / 2, cx - view.w / 2); q.w = w; q.h = h;
      q.x = Math.max(S0.l, Math.min(view.w - w - S0.r, cx - w / 2)); q.y = Math.max(S0.t + 62 * u, Math.min(view.h - low() - h - 6, cy - h / 2));
      if (hitKeep(q)) q.y = Math.min(q.y, view.h - low() - h - 6);
    });
    tags.sort(function (a, b) { return a.y - b.y; });
    for (var n = 0; n < 6; n++) tags.forEach(function (a, i) { tags.forEach(function (b, j) { if (j <= i || Math.abs(a.x + a.w / 2 - b.x - b.w / 2) > (a.w + b.w) / 2 + 4) return; var o = a.y + a.h + 6 - b.y; if (o > 0 && b.y + b.h + 6 > a.y) { if (b.y + o + b.h <= view.h - low() - 6 && !hitKeep({ x: b.x, y: b.y + o, w: b.w, h: b.h })) b.y += o; else a.y -= o; } }); });
    // 화살표가 이름표를 가리면 가장 가까운 빈자리로 비켜요
    var over = function (a, b, m) { return a.x < b.x + b.w + m && b.x < a.x + a.w + m && a.y < b.y + b.h + m && b.y < a.y + a.h + m; };
    tags.forEach(function (q) {
      if (!plates.some(function (p) { return over(q, p, -2); })) return;
      var L = []; plates.concat(tags).forEach(function (p) { if (p === q) return; [[p.x - q.w - 6, q.y], [p.x + p.w + 6, q.y], [q.x, p.y - q.h - 6], [q.x, p.y + p.h + 6], [p.x - q.w - 6, p.y], [p.x + p.w + 6, p.y]].forEach(function (z) { L.push({ x: z[0], y: z[1], w: q.w, h: q.h }); }); });
      var ok = L.filter(function (z) { return z.x >= S0.l && z.y >= S0.t && z.x + z.w <= view.w - S0.r && z.y + z.h <= view.h - 4 && !hitKeep(z) && !plates.some(function (p) { return over(z, p, 2); }) && !tags.some(function (t) { return t !== q && over(z, t, 2); }); }).sort(function (m, n) { return Math.hypot(m.x - q.x, m.y - q.y) - Math.hypot(n.x - q.x, n.y - q.y); })[0];
      if (ok) { q.x = ok.x; q.y = ok.y; }
    });
    tags.forEach(function (q) {
      var hotTag = q.k === hot; pill(c, q.x, q.y, q.w, q.h, hotTag ? "#ffbe72" : "#fff8ea", hotTag ? "#7a3a0e" : null);
      var left = Math.cos(q.a) < -0.35, ax = left ? q.x + 21 : q.x + q.w - 21;
      c.save(); c.translate(ax, q.y + q.h / 2); c.rotate(Math.round(q.a / (Math.PI / 4)) * Math.PI / 4); c.beginPath(); c.moveTo(-11, -3); c.lineTo(-1, -3); c.lineTo(-1, -9); c.lineTo(11, 0); c.lineTo(-1, 9); c.lineTo(-1, 3); c.lineTo(-11, 3); c.closePath(); c.fillStyle = "#d9583f"; c.fill(); c.restore();
      txt(c, nameOf(q.k), q.x + q.w / 2 + (left ? 11 : -11), q.y + q.h / 2 + 1, 17, true);
    });
  }
  function regBook(u) { if (GB.reg) u.appendChild(GB.ui.rb("heart", "단골", function () { if (!box && !waiting && !flying && !moving) GB.regUI.book(); }, "sq reg-bk", 25)); return u; }      // 단골 수첩
  function hit(q, x, y, e) { return x >= q.x - e && x <= q.x + q.w + e && y >= q.y - e && y <= q.y + q.h + e; }

  // 아침 소식: 새 원정지가 열린 날, 고민하는 직원, 쉬어야 하는 사람 (하루 한 번)
  function news(s) {
    if (s.today.news) return; s.today.news = true;
    var ui = GB.ui, C = GB.crew, L = [], b = C.blue()[0], off = C.team().filter(C.off), J = ui.josa, nm = function (k) { return GB.data.STAFF[k].name; };
    GB.trip.news(s, L);
    if (GB.reg) GB.reg.news(s, L);
    if (GB.ch2) GB.ch2.news(s, L);
    if (GB.evt) GB.evt.news(s, L);      // 손님 사건·주말 행사·축제·이동상인
    if (off.length) L.push(J(off.map(nm).join("·"), "은/는") + " 오늘 하루 쉬어요." + (off.indexOf("owner") >= 0 ? " 지점장 피로가 100까지 쌓여서 오늘은 가게도 원정도 쉬어요. '우리 가게'로 가서 하루를 마쳐요." : ""));
    if (b) L.push(J(nm(b), "이/가") + " “그만둘까…” 하고 중얼거려요. 고용 게시판에서 칭찬이나 직원 식사를 챙겨 주세요.");
    GB.state.save();
    if (L.length) setTimeout(function () { if (GB.current === scene && !box && !waiting) ui.balloon({ cls: "cream", title: "아침 소식", content: ui.el("div", { class: "b-col" }, L.map(function (t) { return ui.el("div", { class: "place-text", text: t }); })), buttons: [{ label: "알겠어요", cls: "wood go" }] }); }, 700);
  }

  var scene = {
    title: "",
    assetGroup: "station",
    enter: function (p) {
      var s = GB.state.get(); s.phase = "낮"; from = p && p.at || null;
      var first = !s.known.length, fresh = GB.state.newlyKnown();
      box = null; waiting = null; move = null; flying = null; moving = null; fly = 0; sized = "";
      GB.guide.plan(); GB.state.save();
      this.panel();
      if (!first && fresh.length) setTimeout(function () { if (GB.current === scene) GB.sfx.play("learn", 0.8), GB.ui.toast("오늘부터 " + GB.ui.josa(fresh.slice(0, 3).map(function (id) { return GB.data.DISH[id].name; }).join(", ") + (fresh.length > 3 ? " 등 " + fresh.length + "가지" : ""), "을/를") + " 낼 수 있어요!", 2600); }, 500);
      news(s);
      if (/[?&]pop=1/.test(window.location.search) && popOn()) setTimeout(function () { if (GB.current === scene && !box && !waiting && !document.querySelector(".balloon")) pick("popup"); }, 1400);      // 시험용 주소: 이동상인 가게를 바로 열어 봐요
    },
    leave: function () { if (flying && !flying.gone) GB.sfx.cut("ship_go"); flying = null; waiting = null; },
    panel: function () {
      var ui = GB.ui, f = info(), G = GB.guide, s = GB.state.get(), td = G.todos(), tiny = document.getElementById("app").classList.contains("short");
      var next = td.filter(function (q) { return !q.done; })[0] || td[0];
      var list = tiny ? ui.el("div", { class: "todo" }, [ui.el("div", { class: next.done ? "on" : "" }, [ui.el("i"), ui.el("span", { text: next.text })])]) : G.todoList();
      var note = ui.el("button", { type: "button", class: "note", "aria-label": "지점장 안내", onclick: function () { if (!box && !waiting && !flying) G.open(); } }, [ui.el("div", { class: "nf" }, [G.face(), ui.el("b", { text: td.filter(function (q) { return q.done; }).length + "/3" })]), list]);
      ui.setPanel([]);
      ui.setOverlay([
        ui.el("div", { class: "plate" }, [ui.el("span", { text: GB.ch.dt() + " 낮" }), ui.el("b", { text: ui.won(s.cash) })]), regBook(ui.utils(false, GB.status.button(function () { return box || waiting || flying || moving ? null : {}; }))),
        ui.el("div", { class: "corner-l" }, [note]),
        ui.el("div", { class: "corner-r" }, [ui.rb(f.closed ? "door" : f.hot === "market" ? "market" : "ship", f.closed ? "하루 쉬기" : f.hot === "market" ? "시장으로 가기" : "원정 나가기", function () { if (box || waiting) return; go(f.hot); }, "wide or", 34)]),
      ]);
    },
    resize: function (w, h) {
      var was = view.w + "x" + view.h; view.w = w; view.h = h;
      if (box) { box.close(); box = null; }
      if (!sized) { sized = "1"; cam.k = baseK(); var c = center(from || info().hot); cam.x = c.x; cam.y = c.y; }      // 처음엔 추천하는 곳이 가운데
      else if (was !== w + "x" + h) { cam.k = Math.max(baseK() * 0.8, Math.min(baseK() * 1.9, cam.k)); if (Math.abs(parseFloat(was.split("x")[1]) - h) > 1) cam.k = baseK(); clamp(cam); }
    },
    update: function (dt) {
      if (move) {
        move.t = Math.min(1, move.t + dt / 0.32); var e = 1 - Math.pow(1 - move.t, 3);
        cam.x = move.from.x + (move.to.x - move.from.x) * e; cam.y = move.from.y + (move.to.y - move.from.y) * e;
        if (move.t >= 1) { var d = move.done; move = null; if (d) d(); }
      }
      if (moving) { moving.t += dt; if (moving.t > 2.1) { var mn = moving.n; moving = null; moved(mn); } }
      if (flying && !move) { if (!flying.t) GB.sfx.play("ship_go"); flying.t += dt; fly = Math.min(1, flying.t / (GB.room ? GB.room.FLY : 0.85)); if (fly >= 1 && !flying.gone) { flying.gone = true; GB.go("hunt"); } }
      return true;
    },
    draw: function (c, w, h, t) {
      if (!bg || bg.width !== Math.ceil(w) || bg.height !== Math.ceil(h)) { bg = document.createElement("canvas"); bg.width = Math.ceil(w); bg.height = Math.ceil(h); GB.sart.space(bg.getContext("2d"), 0, 0, w, h, 1); }
      c.drawImage(bg, 0, 0, w, h);
      var W = world(), dpr = Math.min(window.devicePixelRatio || 1, 2.5), img = GB.station.still(W, "wide", baseK() * dpr), f = info();
      c.save(); c.translate(w / 2 - cam.x * cam.k, h / 2 - cam.y * cam.k); c.scale(cam.k, cam.k);
      c.drawImage(img, 0, 0, W.w, W.h);
      GB.station.live(c, W, t, { hot: box || waiting || flying ? null : f.hot, fly: fly });
      if (GB.evt) GB.evt.drawStall(c, t);      // 이동상인 가판대
      if (moving) boxes(c);
      c.restore();
      if (!flying && !moving) labels(c, f);
    },
    drag: function (dx, dy) { if (waiting || flying || moving) return; move = null; cam.x -= dx / cam.k; cam.y -= dy / cam.k; clamp(cam); },
    zoom: function (f, x, y) {
      if (waiting || flying || moving) return;
      var k = Math.max(Math.min(fit(), baseK()) * 0.96, Math.min(baseK() * 1.9, cam.k * f)), wx = cam.x + (x - view.w / 2) / cam.k, wy = cam.y + (y - view.h / 2) / cam.k;
      move = null; cam.k = k; cam.x = wx - (x - view.w / 2) / k; cam.y = wy - (y - view.h / 2) / k; clamp(cam);
    },
    tap: function (x, y) {
      if (box || waiting || flying || moving) return;
      for (var i = tags.length - 1; i >= 0; i--) if (hit(tags[i], x, y, 4)) { GB.sfx.play("whoosh"); panTo(center(tags[i].k)); return; }
      for (i = 0; i < plates.length; i++) if (hit(plates[i], x, y, 2)) { pick(plates[i].k); return; }
      if (popOn() && hit(rectOf("popup"), x, y, 4)) { pick("popup"); return; }
      for (i = 0; i < ORDER.length; i++) if (hit(rectOf(ORDER[i]), x, y, 0)) { pick(ORDER[i]); return; }
      for (i = 1; i <= 3; i++) if (hit(rectOf("shop" + i), x, y, 0)) { pick("shop" + i); return; }
    },
    _debug: function () { return { pick: pick, keys: keys, boxes: moving, cam: cam, view: view, tags: tags, plates: plates, rectOf: rectOf, box: box, waiting: waiting, moving: !!move }; },
  };
  return scene;
})();
