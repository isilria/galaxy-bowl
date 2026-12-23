/* 시작 화면 — 가게 그림 + '우리 가게 장부' (2026-12-23 시안 3안)
   그림 파일: scr_title(가로), scr_title_tall(세로). 없으면 js/scene-art.js 가 코드로 그려요 */
GB.scenes.title = {
  title: "",
  assetGroup: "title",
  enter: function () { this.panel(); },
  // 이어 하기를 누르면 가게 될 날 (보고까지 끝난 날이면 다음 날)
  book: function () {
    var s = GB.state.get(), R = GB.state.RULES, day = s.settledDay === s.day ? s.day + 1 : s.day;
    var due = R.dueDays.filter(function (d) { return d >= day; })[0];
    return { day: day, where: s.exp ? "원정" : "낮", cash: s.cash, repaid: s.repaid, total: R.debtTotal,
             due: due ? due + "일차 · " + GB.ui.won(R.duePay[due]) : R.lastDay + "일차 · " + GB.ui.won(R.debtTotal - s.repaid) };
  },
  panel: function () {
    var ui = GB.ui, has = GB.state.hasSave(), R = GB.state.RULES, b = this.book();
    function row(k, v) { return ui.el("div", { class: "ledger-row" }, [ui.el("span", { text: k }), ui.el("b", { text: v })]); }
    function cont() {
      GB.state.load();
      var s = GB.state.get();
      if (s.settledDay === s.day) GB.state.newDay();     // 보고까지 끝난 날이면 다음 날 아침부터
      GB.go(s.exp ? "hunt" : "day");                     // 원정 중이었으면 그 방 앞부터
    }
    function begin() { GB.state.reset(); GB.go("day"); }
    ui.setPanel([
      ui.el("div", { class: "ledger-head" }, [ui.el("span", { text: "우리 가게 장부" }), has ? ui.el("span", { class: "day", text: b.day + "일차 " + b.where }) : null]),
    ].concat(has ? [
      row("가진 돈", ui.won(b.cash)),
      row("갚은 빚", ui.won(b.repaid) + " / " + ui.won(b.total)),
      row("다음 갚는 날", b.due),
      ui.el("div", { class: "ledger-bar" }, [ui.el("i", { style: "width:" + Math.min(100, b.repaid / b.total * 100) + "%" })]),
    ] : [
      ui.el("div", { class: "ledger-text", text: "지점장과 함께 4주 안에 가게 빚을 모두 갚아요." }),
      row("처음 가진 돈", ui.won(R.startCash)),
      row("갚을 빚", ui.won(R.debtTotal)),
      ui.el("div", { style: "height:14px;flex:0 0 auto" }),
    ]).concat([
      ui.el("div", { class: "ledger-btns" }, has ? [
        ui.button("이어 하기", cont, "wood go"),
        ui.button("새로 시작", function () { ui.confirm("새로 시작할까요?", "저장된 진행이 지워지고 1일차부터 시작해요.", "새로 시작", begin); }, "wood"),
      ] : [ui.button("시작하기", begin, "wood go")]),
      ui.el("div", { class: "version", text: "버전 " + GB.config.version }),
    ]));
  },
  update: function () { return true; },
  draw: function (ctx, w, h, t) {
    // 장부가 가리지 않는 자리에만 그림의 중심을 맞춤
    var p = document.getElementById("panel"), tall = GB.layout.mode() === "portrait", S = GB.sart;
    var r = p.getBoundingClientRect(), c = document.getElementById("stage").getBoundingClientRect();
    var fw = tall ? w : Math.max(w * 0.4, r.left - c.left), fh = tall ? Math.max(h * 0.25, r.top - c.top) : h;
    var img = GB.assets.load(tall ? "scr_title_tall" : "scr_title");
    if (img.bad) img = GB.assets.load(tall ? "scr_title" : "scr_title_tall");
    var fs = Math.min(fw * 0.139, fh * (tall ? 0.15 : 0.13)), cx = tall ? w / 2 - (w < 460 ? 14 : 0) : fw / 2, ly = tall ? Math.max(fs * 0.95, fh * 0.145) : Math.max(fs * 1.1, h * 0.14);
    if (img.ok) {
      ctx.fillStyle = "#2a2440"; ctx.fillRect(0, 0, w, h);
      S.cover(ctx, img.img, 0, 0, w, tall ? fh + 40 : h);
      ctx.fillStyle = S.grad(ctx, 0, 0, 0, ly + fs * 1.6, [[0, "rgba(25,15,40,.55)"], [1, "rgba(25,15,40,0)"]]); ctx.fillRect(0, 0, w, ly + fs * 1.6);
    } else {
      var ah = tall ? fh + 40 : h, sw = tall ? Math.min(w * 0.72, fh * 0.6) : Math.min(fw * 0.82, h * 0.62), by = tall ? fh - Math.min(16, fh * 0.04) : h * 0.9, wr = tall ? Math.min(w * 0.4, fh * 0.42) : Math.min(fw * 0.4, h * 0.36);
      S.corridor(ctx, 0, 0, w, ah, t, { night: true, floor: tall ? (by - sw * 0.16) / ah : 0.8, windows: [[(tall ? w / 2 : cx) / w, (by - sw * 0.74 - wr * 0.42) / ah, wr / Math.min(w, ah), true]] });
      S.place(ctx, "home", tall ? w / 2 : cx, by, sw, t);
    }
    S.logo(ctx, GB.config.name, "하모니 정거장점", cx, ly + Math.sin(t * 1.4) * 2, fs);
  },
};
