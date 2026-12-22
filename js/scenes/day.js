/* 낮 — 한 가지 행동 고르기 (시장 / 원정 / 물약 / 쉬기) */
GB.scenes.day = {
  title: "낮 · 오늘 할 일 하나 고르기",
  assetGroup: "market",
  enter: function () { GB.state.get().phase = "낮"; this.panel(); },
  panel: function () {
    var ui = GB.ui, s = GB.state.get(), R = GB.state.RULES;
    function pick(action, scene) { s.today.dayAction = action; GB.go(scene); }
    ui.setPanel([
      ui.title(s.day + "일차 낮"),
      ui.text("낮에는 한 가지만 할 수 있어요. 저녁엔 가게 문을 열어요."),
      ui.el("div", { class: "choices" }, [
      ui.choice("🛒", "시장 가기", "식재료를 사 와요", function () { pick("시장", "market"); }),
      ui.choice("🚀", "원정 나가기", "배관구역에서 재료 사냥 · 연료 " + ui.won(R.fuelExpedition), function () {
        if (s.cash < R.fuelExpedition) { ui.toast("연료비가 모자라요"); return; }
        GB.state.addCash(-R.fuelExpedition); s.today.fuel += R.fuelExpedition; pick("원정", "battle");
      }),
      ui.choice("🧪", "물약 만들기", "원정에 가져갈 회복 물약", function () { pick("물약", "potion"); }),
      ui.choice("☕", "쉬기", "바로 저녁 영업으로", function () { pick("쉬기", "shop"); }),
      ]),
    ]);
  },
  update: function () { return true; },
  draw: function (ctx, w, h, t) {
    var A = GB.assets;
    GB.drawStars(ctx, w, h, t, 2);
    // 정거장 복도와 가게 앞 (그림 자리)
    var cx = w / 2, cy = h * 0.55, s = Math.min(w, h);
    A.box(ctx, "", cx, cy, Math.min(w * 0.9, s * 1.2), Math.min(h * 0.7, s * 0.75));
    // 고를 수 있는 세 곳
    var iw = Math.min(w * 0.24, s * 0.26), ih = iw * 0.75;
    A.draw(ctx, "ing_star_rice", cx - iw * 1.15, cy, iw * 0.8, ih, { text: "시장" });
    A.draw(ctx, "scr_expedition_map", cx, cy, iw, ih, { text: "원정 지도" });
    A.draw(ctx, "item_moss_potion", cx + iw * 1.15, cy, iw * 0.8, ih, { text: "물약" });
    A.label(ctx, "하모니 정거장 복도 (낮 풍경 자리, 주문서에 없음)", cx, cy - Math.min(h * 0.7, s * 0.75) / 2 + 16, 12, w * 0.85);
    var d = GB.state.get().day;
    ctx.save();
    ctx.fillStyle = "#fff"; ctx.textAlign = "center";
    ctx.font = GB.font(Math.max(16, s * 0.06));
    ctx.fillText(d + "일차 아침", cx, h * 0.14 + Math.sin(t) * 2);
    ctx.restore();
  },
};
