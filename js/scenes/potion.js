/* 물약 만들기 — 0단계는 자리만 (3단계 전투 때 함께 만듦) */
GB.scenes.potion = {
  title: "낮 · 물약 만들기",
  assetGroup: "potion",
  enter: function () { this.panel(); },
  panel: function () {
    var ui = GB.ui;
    ui.setPanel([
      ui.title("물약 만들기"),
      ui.text("물약은 주방에서 동작 두 개로 만들어요. 전투를 만드는 3단계 때 함께 넣을 자리예요."),
      ui.el("div", { class: "spacer" }),
      ui.button("저녁 영업하러 가기", function () { GB.go("shop"); }, "primary"),
    ]);
  },
  update: function () { return true; },
  draw: function (ctx, w, h, t) {
    var A = GB.assets, ids = this.ids, s = Math.min(w / 3.6, h * 0.5);
    ["item_moss_potion", "item_honey_potion", "item_crystal_potion"].forEach(function (id, i) {
      A.draw(ctx, id, w / 2 + (i - 1) * s * 1.15, h / 2 + Math.sin(t * 2 + i) * 4, s * 0.8, s, { shape: "round" });
    });
  },
};
