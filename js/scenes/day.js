/* 낮 — 정거장 배치도에서 갈 곳 고르기 (2026-12-23 시안 '밀어 보기')
   끌면 밀리고, 두 손가락·휠로 키우고, 갈 곳을 누르면 그 방만 밝아지면서 풍선창이 나와요.
   화면 밖에 있는 갈 곳은 가장자리 화살표로 알려 주고, 누르면 그쪽으로 옮겨 가요.
   이름표는 갈 수 있는 네 곳에만 달아요. */
GB.scenes.day = (function () {
  var NAME = { home: "우리 가게", market: "시장", potion: "물약 공방", dock: "도킹 스테이션" };
  var ORDER = ["market", "dock", "potion", "home"];
  var cam = { x: 0, y: 0, k: 1 }, move = null, sized = "", view = { w: 0, h: 0 }, tags = [], plates = [], fly = 0, flying = null, box = null, waiting = null, bg = null;

  function world() { return GB.station.WORLD[GB.layout.mode() === "portrait" ? "tall" : "wide"]; }
  function wname() { return GB.layout.mode() === "portrait" ? "tall" : "wide"; }
  function fit() { var w = world(); return Math.min(view.w / w.w, view.h / w.h); }
  function baseK() { return Math.min(2, Math.max(0.8, fit() * (GB.layout.mode() === "portrait" ? 1.62 : 1.5))); }
  function clamp(c) {
    var w = world(), m = 16, sw = view.w / c.k, sh = view.h / c.k;
    c.x = sw >= w.w + m * 2 ? w.w / 2 : Math.max(sw / 2 - m, Math.min(w.w + m - sw / 2, c.x));
    c.y = sh >= w.h + m * 2 ? w.h / 2 : Math.max(sh / 2 - m, Math.min(w.h + m - sh / 2, c.y));
    return c;
  }
  function sx(x) { return (x - cam.x) * cam.k + view.w / 2; }
  function sy(y) { return (y - cam.y) * cam.k + view.h / 2; }
  function rectOf(k) { var r = world().go[k]; return { x: sx(r.x), y: sy(r.y), w: r.w * cam.k, h: r.h * cam.k }; }
  function center(k, dy) { var r = world().go[k]; return clamp({ x: r.x + r.w / 2, y: r.y + r.h / 2 + (dy || 0), k: cam.k }); }
  function panTo(c, done) { move = { from: { x: cam.x, y: cam.y }, to: c, t: 0, done: done }; }

  function info() {
    var expect = GB.forecast ? GB.forecast().expect : 8, have = GB.state.plates(), lack = Math.max(0, expect - have), s = GB.state.get();
    return { expect: expect, have: have, lack: lack, hot: lack > 0 && s.cash >= 5 ? "market" : "dock" };
  }
  function sub(k, f) { return k === "market" ? (f.lack ? f.lack + "접시 모자라요" : "재료는 넉넉해요") : k === "dock" ? "원정 나가기" : k === "potion" ? "아직 준비 중" : "바로 저녁 영업"; }

  function go(k) {
    var s = GB.state.get();
    if (flying) return;
    if (k === "market") { s.today.dayAction = "시장"; GB.go("market"); }
    else if (k === "home") { s.today.dayAction = "쉬기"; GB.go("shop"); }
    else if (k === "dock") {                       // 우주선이 떠난 다음 원정 준비로
      var r = rectOf("dock"), far = r.x < 0 || r.y < 0 || r.x + r.w > view.w || r.y + r.h > view.h;
      flying = { t: 0 }; GB.sfx.play("steam");
      if (far) panTo(center("dock"));
    }
  }
  // 방을 누름: 방이 잘 보이게 옮긴 다음 풍선창
  function pick(k) {
    if (box || waiting || flying) return;
    GB.sfx.play("tap");
    var tall = GB.layout.mode() === "portrait", w = world().go[k], c = { k: cam.k };
    if (tall) { c.x = w.x + w.w / 2; c.y = w.y + view.h / cam.k / 2 - 24; }                  // 방을 위쪽으로, 풍선은 아래에
    else { var left = w.x + w.w / 2 < world().w / 2; c.x = w.x + w.w / 2 + (left ? 1 : -1) * view.w * 0.2 / cam.k; c.y = w.y + w.h / 2; }
    waiting = k; panTo(clamp(c), function () { waiting = null; open(k); });
  }
  function open(k) {
    if (GB.current !== scene) return;
    var ui = GB.ui, s = GB.state.get(), f = info(), r = rectOf(k), st = document.getElementById("stage").getBoundingClientRect(), ap = document.getElementById("app").getBoundingClientRect();
    var T = {
      market: ["시장 가기", (f.lack ? "오늘 손님은 " + f.expect + "명쯤인데 재료는 " + f.have + "접시예요. 모자란 재료를 사고 저녁 영업으로 가요." : "재료는 넉넉해요. 더 사 두고 싶으면 들렀다가 저녁 영업으로 가요."), [["가진 돈", ui.won(s.cash)]], "시장으로 가기"],
      dock: ["원정 나가기", "꼬마 우주선을 타고 배관구역으로 가서 재료를 사냥해요. 다녀오면 저녁 영업이에요.", [["연료비", "없음"], ["같이 가는 사람", GB.hunt.canJoin("nari") ? "지점장 혼자" : "나리"]], "출발하기"],
      potion: ["물약 공방", "아직 문을 열지 않았어요. 앞으로 여기서 원정에 가져갈 물약을 만들게 돼요.", [], ""],
      home: ["우리 가게", "낮에는 쉬고 바로 저녁 영업을 준비해요.", [["오늘 손님", f.expect + "명쯤"], ["재료", f.have + "접시"]], "영업 준비하기"],
    }[k];
    box = ui.balloon({
      cls: "cream", title: T[0], spot: { x: r.x + st.left - ap.left, y: r.y + st.top - ap.top, w: r.w, h: r.h },
      content: ui.el("div", { class: "b-col" }, [ui.el("div", { class: "place-text", text: T[1] }), T[2].length ? ui.el("div", { class: "facts" }, T[2].map(function (q) { return ui.el("span", {}, [q[0] + " ", ui.el("b", { text: q[1] })]); })) : null]),
      buttons: T[3] ? [{ label: "닫기", cls: "wood" }, { label: T[3], cls: "wood go", onClick: function () { go(k); } }] : [{ label: "알겠어요", cls: "wood go" }],
      onClose: function () { box = null; },
    });
  }

  // 화면에 그리는 이름표·화살표 (배치도를 키워도 글자 크기는 그대로)
  function pill(c, x, y, w, h, fill, ink, r) { GB.sart.box(c, x, y, w, h, r == null ? h / 2 : r, fill, 3, ink || "#7a4a2a"); }
  function txt(c, s, x, y, size, title, col) { c.font = GB.font(size, title ? 400 : 700, title); c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = col || "#3a2010"; c.fillText(s, x, y); }
  function labels(c, f) {
    plates = []; tags = [];
    var hot = box || waiting ? null : f.hot, big = view.w > 700;
    ORDER.forEach(function (k) {
      var r = rectOf(k), vx = Math.max(0, Math.min(view.w, r.x + r.w) - Math.max(0, r.x)), vy = Math.max(0, Math.min(view.h, r.y + r.h) - Math.max(0, r.y));
      if (vx * vy < r.w * r.h * 0.42 || vx < 96 || vy < 56) { tags.push({ k: k, r: r }); return; }
      var s2 = sub(k, f), t1 = big ? 22 : 19, t2 = big ? 16 : 15, h = big ? 56 : 50;
      c.font = GB.font(t2); var w = c.measureText(s2).width; c.font = GB.font(t1, 400, true); w = Math.max(w, c.measureText(NAME[k]).width) + 26;
      w = Math.min(w, Math.max(vx, 110) - 6);
      var x = Math.max(4, Math.min(view.w - w - 4, r.x + r.w * (k === "dock" && GB.layout.mode() !== "portrait" ? 0.35 : 0.5) - w / 2)), y = Math.min(r.y + r.h, view.h) - h - 6;
      y = Math.max(y, r.y + 4);
      pill(c, x, y, w, h, k === "potion" ? "#ddd3c4" : k === hot ? "#ffbe72" : "#fff8ea", k === hot ? "#7a3a0e" : null, 14);
      txt(c, NAME[k], x + w / 2, y + h * 0.34, t1, true); txt(c, s2, x + w / 2, y + h * 0.73, t2);
      plates.push({ k: k, x: x, y: y, w: w, h: h });
      if (k === hot) { var pw = big ? 118 : 104, ph = big ? 32 : 28; var py = Math.max(6, r.y - 4); if (py + ph < y) { pill(c, Math.max(4, Math.min(view.w - pw - 4, r.x + r.w / 2 - pw / 2)), py, pw, ph, "#d9583f", "#6e1f12"); txt(c, "지점장 추천", Math.max(4 + pw / 2, Math.min(view.w - 4 - pw / 2, r.x + r.w / 2)), py + ph / 2 + 1, big ? 17 : 15, true, "#fff"); } }
    });
    // 화면 밖 갈 곳: 가장자리 화살표
    c.font = GB.font(17, 400, true);
    tags.forEach(function (q) {
      var cx = q.r.x + q.r.w / 2, cy = q.r.y + q.r.h / 2, w = c.measureText(NAME[q.k]).width + 50, h = 42;
      q.a = Math.atan2(cy - view.h / 2, cx - view.w / 2); q.w = w; q.h = h;
      q.x = Math.max(6, Math.min(view.w - w - 6, cx - w / 2)); q.y = Math.max(8, Math.min(view.h - h - 8, cy - h / 2));
    });
    tags.sort(function (a, b) { return a.y - b.y; });
    for (var n = 0; n < 6; n++) tags.forEach(function (a, i) { tags.forEach(function (b, j) { if (j <= i || Math.abs(a.x + a.w / 2 - b.x - b.w / 2) > (a.w + b.w) / 2 + 4) return; var o = a.y + a.h + 6 - b.y; if (o > 0 && b.y + b.h + 6 > a.y) { if (b.y + o + b.h <= view.h - 8) b.y += o; else a.y -= o; } }); });
    tags.forEach(function (q) {
      var hotTag = q.k === hot; pill(c, q.x, q.y, q.w, q.h, hotTag ? "#ffbe72" : "#fff8ea", hotTag ? "#7a3a0e" : null);
      var left = Math.cos(q.a) < -0.35, ax = left ? q.x + 21 : q.x + q.w - 21;
      c.save(); c.translate(ax, q.y + q.h / 2); c.rotate(Math.round(q.a / (Math.PI / 4)) * Math.PI / 4); c.beginPath(); c.moveTo(-11, -3); c.lineTo(-1, -3); c.lineTo(-1, -9); c.lineTo(11, 0); c.lineTo(-1, 9); c.lineTo(-1, 3); c.lineTo(-11, 3); c.closePath(); c.fillStyle = "#d9583f"; c.fill(); c.restore();
      txt(c, NAME[q.k], q.x + q.w / 2 + (left ? 11 : -11), q.y + q.h / 2 + 1, 17, true);
    });
  }
  function hit(q, x, y, e) { return x >= q.x - e && x <= q.x + q.w + e && y >= q.y - e && y <= q.y + q.h + e; }

  var scene = {
    title: "",
    assetGroup: "station",
    enter: function () {
      var s = GB.state.get(); s.phase = "낮";
      var first = !s.known.length, fresh = GB.state.newlyKnown();
      box = null; waiting = null; move = null; flying = null; fly = 0; sized = "";
      GB.guide.plan(); GB.state.save();
      this.panel();
      if (!first && fresh.length) setTimeout(function () { if (GB.current === scene) GB.ui.toast("오늘부터 " + GB.ui.josa(fresh.map(function (id) { return GB.data.DISH[id].name; }).join(", "), "을/를") + " 낼 수 있어요!", 2600); }, 500);
    },
    leave: function () { flying = null; waiting = null; },
    panel: function () {
      var ui = GB.ui, f = info(), G = GB.guide;
      ui.setPanel([
        ui.el("div", { class: "g-who" }, [G.face(), ui.el("span", { text: "지점장 안내" })]),
        G.todoList(), G.goalList(),
        ui.button(f.hot === "market" ? "시장으로 가기" : "원정 나가기", function () { if (box || waiting) return; go(f.hot); }, "wood go"),
      ]);
    },
    resize: function (w, h) {
      var was = view.w + "x" + view.h; view.w = w; view.h = h;
      if (box) { box.close(); box = null; }
      if (sized !== wname()) { sized = wname(); cam.k = baseK(); var c = center(info().hot); cam.x = c.x; cam.y = c.y; }      // 처음엔 추천하는 곳이 가운데
      else if (was !== w + "x" + h) { cam.k = Math.max(cam.k, fit() * 0.96); clamp(cam); }
    },
    update: function (dt) {
      if (move) {
        move.t = Math.min(1, move.t + dt / 0.32); var e = 1 - Math.pow(1 - move.t, 3);
        cam.x = move.from.x + (move.to.x - move.from.x) * e; cam.y = move.from.y + (move.to.y - move.from.y) * e;
        if (move.t >= 1) { var d = move.done; move = null; if (d) d(); }
      }
      if (flying && !move) { flying.t += dt; fly = Math.min(1, flying.t / 0.85); if (fly >= 1 && !flying.gone) { flying.gone = true; GB.go("hunt"); } }
      return true;
    },
    draw: function (c, w, h, t) {
      if (!bg || bg.width !== Math.ceil(w) || bg.height !== Math.ceil(h)) { bg = document.createElement("canvas"); bg.width = Math.ceil(w); bg.height = Math.ceil(h); GB.sart.space(bg.getContext("2d"), 0, 0, w, h, 1); }
      c.drawImage(bg, 0, 0, w, h);
      var W = world(), dpr = Math.min(window.devicePixelRatio || 1, 2.5), img = GB.station.still(W, wname(), baseK() * dpr), f = info();
      c.save(); c.translate(w / 2 - cam.x * cam.k, h / 2 - cam.y * cam.k); c.scale(cam.k, cam.k);
      c.drawImage(img, 0, 0, W.w, W.h);
      GB.station.live(c, W, t, { hot: box || waiting || flying ? null : f.hot, fly: fly });
      c.restore();
      if (!flying) labels(c, f);
    },
    drag: function (dx, dy) { if (waiting || flying) return; move = null; cam.x -= dx / cam.k; cam.y -= dy / cam.k; clamp(cam); },
    zoom: function (f, x, y) {
      if (waiting || flying) return;
      var k = Math.max(fit() * 0.96, Math.min(baseK() * 1.9, cam.k * f)), wx = cam.x + (x - view.w / 2) / cam.k, wy = cam.y + (y - view.h / 2) / cam.k;
      move = null; cam.k = k; cam.x = wx - (x - view.w / 2) / k; cam.y = wy - (y - view.h / 2) / k; clamp(cam);
    },
    tap: function (x, y) {
      if (box || waiting || flying) return;
      for (var i = tags.length - 1; i >= 0; i--) if (hit(tags[i], x, y, 4)) { GB.sfx.play("swish"); panTo(center(tags[i].k)); return; }
      for (i = 0; i < plates.length; i++) if (hit(plates[i], x, y, 2)) { pick(plates[i].k); return; }
      for (i = 0; i < ORDER.length; i++) if (hit(rectOf(ORDER[i]), x, y, 0)) { pick(ORDER[i]); return; }
    },
    _debug: function () { return { cam: cam, view: view, tags: tags, plates: plates, rectOf: rectOf, box: box, waiting: waiting, moving: !!move }; },
  };
  return scene;
})();
