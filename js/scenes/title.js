/* 시작 화면 — 저절로 영업하는 가게(js/title-live.js) + '우리 가게 장부' (2026-12-23 시안 3안, 뒤쪽은 12-24에 바꿈)
   그림 파일: scr_title(가로), scr_title_tall(세로). 없으면 js/scene-art.js 가 코드로 그려요 */
GB.scenes.title = {
  title: "",
  assetGroup: "title",
  enter: function () { this.panel(); GB.live.start(); },
  leave: function () { GB.live.stop(); },
  // 이어 하기를 누르면 가게 될 날 (보고까지 끝난 날이면 다음 날)
  book: function () {
    var s = GB.state.get(), R = GB.state.RULES, end = GB.chap.over() && (!s.chap || s.chap.day === s.day), day = s.settledDay === s.day && !end && !s.failed ? s.day + 1 : s.day;
    var due = R.dueDays.filter(function (d) { return d >= day; })[0];
    return { end: end, day: day, where: s.exp ? "원정" : s.today.eveDone && s.settledDay !== s.day ? "밤" : "낮", cash: s.cash, repaid: s.repaid, total: R.debtTotal,
             due: due ? GB.ch.dt(due) + " · " + GB.ui.won(R.duePay[due] + (s.overdue || 0) + (s.lateFee || 0)) : s.repaid >= R.debtTotal ? GB.ch.w("all") : GB.ch.dt(R.lastDay) + " · " + GB.ui.won(R.debtTotal - s.repaid) };
  },
  panel: function () {
    var ui = GB.ui, has = GB.state.hasSave(), R = GB.state.RULES, b = this.book();
    function row(k, v) { return ui.el("div", { class: "ledger-row" }, [ui.el("span", { text: k }), ui.el("b", { text: v })]); }
    function cont() {
      GB.sfx.play("tap");
      GB.state.load();
      var s = GB.state.get(), set = s.settledDay === s.day;
      if (set && s.failed) { GB.go(GB.chap.over() ? "chapter" : "settle"); return; }      // 가게를 잃은 저장: 어디서부터 다시 할지 골라요
      if (GB.chap.over() && (!s.chap || !s.chap.seen || s.chap.day === s.day)) { GB.go("chapter"); return; }      // 장이 끝난 저장: 도크의 장부로
      if (set) GB.state.newDay();     // 보고까지 끝난 날이면 다음 날 아침부터
      GB.go(s.exp ? "hunt" : s.today.eveDone ? "shop" : "day");                     // 원정 중이었으면 그 방 앞부터
    }
    function begin() { GB.sfx.play("tap"); GB.state.reset(); GB.go("day"); }
    ui.setPanel([
      ui.el("div", { class: "ledger-head" }, [ui.el("span", { text: "우리 가게 장부" }), has ? ui.el("span", { class: "day", text: b.end ? GB.ch.n() + "장 끝" : (GB.ch.n() === 2 ? "2장 " : "") + GB.ch.dt(b.day) + " " + b.where }) : null]),
    ].concat(has ? [
      row("가진 돈", ui.won(b.cash)),
      row(GB.ch.w("paid"), ui.won(b.repaid) + " / " + ui.won(b.total)),
      b.repaid < b.total ? row("다음 " + GB.ch.w("payDay"), b.due) : null,
      GB.state.get().best ? row("별 최고 기록", GB.chap.stars(GB.state.get().best.n)) : null,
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
      ] : [ui.button("시작하기", begin, "wood go"), GB.standalone ? ui.button("하던 저장 가져오기", function () { GB.carry.take(); }, "wood") : null]),
      ui.el("div", { class: "version", text: "버전 " + GB.config.version }),
    ]));
  },
  update: function (dt) {
    var a = GB.assets.load("scr_title"), still = a.ok || a.bad && GB.assets.load("scr_title_tall"), first = a.ok || still && (still.ok || still.bad);
    if (GB.live.update(dt, first) || a.bad && still.bad) return true;
    if (GB.live.on()) return false;
    this.idle = (this.idle || 0) + dt; if (this.idle < 0.25) return false; this.idle = 0; return true;      // 멈춘 그림일 때는 1초에 네 번만
  },
  draw: function (ctx, w, h, t) {
    // 장부가 가리지 않는 왼쪽에 간판을 맞춤
    var p = document.getElementById("panel"), S = GB.sart, f = GB.layout.safe(), left = Math.max(f.tlx, 0);
    var fw = Math.max(w * 0.4, p.offsetLeft), img = GB.assets.load("scr_title");
    if (img.bad) img = GB.assets.load("scr_title_tall");
    var fs = Math.min((fw - left) * 0.15, h * 0.13), cx = (left + fw) / 2 - (fw - left) * 0.13, ly = Math.max(f.t + fs * 0.75, h * 0.125);
    var live = GB.live.draw(ctx, w, h, t, left, fw);
    if (img.ok && live < 1) {
      ctx.save(); ctx.globalAlpha = 1 - live;
      ctx.fillStyle = "#2a2440"; ctx.fillRect(0, 0, w, h);
      S.cover(ctx, img.img, 0, 0, w, h);
      ctx.restore();
    }
    if (img.ok || live) {
      ctx.fillStyle = S.grad(ctx, 0, 0, 0, ly + fs * 1.9, [[0, "rgba(25,15,40,.62)"], [0.6, "rgba(25,15,40,.34)"], [1, "rgba(25,15,40,0)"]]); ctx.fillRect(0, 0, w, ly + fs * 1.9);
    } else {
      var sw = Math.min(fw * 0.82, h * 0.62), by = h * 0.9, wr = Math.min(fw * 0.4, h * 0.36);
      S.corridor(ctx, 0, 0, w, h, t, { night: true, floor: 0.8, windows: [[cx / w, (by - sw * 0.74 - wr * 0.42) / h, wr / Math.min(w, h), true]] });
      S.place(ctx, "home", cx, by, sw, t);
    }
    S.logo(ctx, GB.config.name, "하모니 정거장점", cx, ly + Math.sin(t * 1.4) * 2, fs);
  },
};
