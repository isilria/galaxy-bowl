/* 타이틀 화면 */
GB.scenes.title = {
  title: "",
  assetGroup: "title",
  enter: function () { this.panel(); },
  panel: function () {
    var ui = GB.ui, has = GB.state.hasSave();
    ui.setPanel([
      ui.title(GB.config.name),
      ui.text("하모니 정거장 복도 구석의 작은 식당 \"은하 한 그릇 하모니점\". 화면에 나오지 않는 주인인 당신이 지점장과 함께 4주 안에 빚 ₵11,000을 갚아야 해요."),
      ui.el("div", { class: "spacer" }),
      ui.stack([
        has ? ui.button("이어 하기", function () {
          GB.state.load();
          var s = GB.state.get();
          if (s.settledDay === s.day) GB.state.newDay();     // 보고까지 끝난 날이면 다음 날 아침부터
          GB.go(s.exp ? "hunt" : "day");                     // 원정 중이었으면 그 방 앞부터
        }, "primary") : null,
        ui.button(has ? "새로 시작" : "시작하기", function () {
          if (has) ui.confirm("새로 시작할까요?", "저장된 진행이 지워지고 1일차부터 시작해요.", "새로 시작", function () { GB.state.reset(); GB.go("day"); });
          else { GB.state.reset(); GB.go("day"); }
        }, has ? "" : "primary"),
      ]),
      ui.text("버전 " + GB.config.version + " · 그림은 아직 자리만 있어요"),
    ]);
  },
  update: function () { return true; },
  draw: function (ctx, w, h, t) {
    var A = GB.assets;
    A.draw(ctx, "scr_title", w / 2, h / 2, w, h, { showId: false, alpha: 0.55 });
    GB.drawStars(ctx, w, h, t);
    A.label(ctx, "scr_title (배경 자리)", w / 2, 22, 12);
    // 로고 (춤추는사람들 글꼴로 만들 예정)
    var fs = Math.min(w * 0.12, h * 0.14);
    ctx.save();
    ctx.font = GB.font(fs, 400, true);
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    var bob = Math.sin(t * 1.6) * 4;
    ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillText(GB.config.name, w / 2 + 3, h * 0.3 + 4 + bob);
    ctx.fillStyle = "#ffd59e"; ctx.fillText(GB.config.name, w / 2, h * 0.3 + bob);
    ctx.font = GB.font(Math.max(14, fs * 0.24));
    ctx.fillStyle = "#fff"; ctx.fillText("우주정거장 식당 경영", w / 2, h * 0.3 + fs * 0.75 + bob);
    ctx.restore();
    // 직원 넷 (전신 그림 자리)
    var ids = ["chr_nari_stand", "chr_owner_stand", "chr_rock_stand", "chr_ciel_stand"];
    var ch = Math.min(h * 0.38, w * 0.3), cw = ch * 0.55, gap = Math.min(w / 4.4, cw * 1.5);
    ids.forEach(function (id, i) {
      var x = w / 2 + (i - 1.5) * gap, y = h * 0.93 + Math.sin(t * 2 + i) * 2;
      A.draw(ctx, id, x, y, cw * (id === "chr_rock_stand" ? 1.25 : 1), ch * (id === "chr_rock_stand" ? 1.1 : 1), { anchor: "bottom", shape: "char", labelSize: 11 });
    });
  },
};
