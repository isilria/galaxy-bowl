/* 직접 조리 — 0단계: 5단계 흐름과 타이밍 막대 자리
   (2단계에서 문지르기·그리기·길게 누르기 같은 손 동작 11가지로 바꿀 자리) */
GB.scenes.cook = (function () {
  var DUMPLING = [
    { name: "반죽 밀기", hint: "막대가 가운데 올 때 누르기", ing: "ing_star_rice" },
    { name: "소 넣기", hint: "고기와 버섯을 한 숟갈", ing: "ing_meat" },
    { name: "별 모양 빚기", hint: "다섯 귀퉁이를 꼭꼭", ing: "ing_spore_mushroom" },
    { name: "찜통에 찌기", hint: "김이 오를 때까지", ing: null },
    { name: "혜성 소스 뿌리기", hint: "꼬리처럼 길게", ing: null },
  ];
  var STEPS = DUMPLING;
  // 요리마다 조리 단계 만들기 (2단계에서 손 동작 11가지로 바꿀 자리). 기본 요리는 2~3동작
  function stepsFor(dishId) {
    if (dishId === "dish_comet_dumpling") return DUMPLING;
    var d = GB.data && GB.data.DISH[dishId];
    if (!d) return DUMPLING;
    var ids = Object.keys(d.need), out = [];
    var prepN = d.tier === 1 ? Math.min(2, ids.length) : Math.min(3, ids.length);
    for (var i = 0; i < prepN; i++) out.push({ name: GB.data.ING[ids[i]].name + " 손질", hint: "막대가 가운데 올 때 누르기", ing: ids[i] });
    var act = { burner: "화구에서 볶기", oven: "화덕에 굽기", cold: "냉각대에서 식히기" }[d.st];
    out.push({ name: act, hint: "알맞게 익었을 때", ing: null });
    if (d.tier > 1) out.push({ name: "예쁘게 담기", hint: "접시 가운데에", ing: null });
    return out;
  }
  var st = null;

  function judge(pos) {
    var d = Math.abs(pos - 0.5);
    if (d < 0.07) return "완벽";
    if (d < 0.18) return "좋음";
    return "아쉬움";
  }
  function stars(results) {
    var perfect = results.filter(function (r) { return r === "완벽"; }).length;
    var miss = results.filter(function (r) { return r === "아쉬움"; }).length;
    var s = 2;                                   // 기본 ★2
    if (perfect >= Math.ceil(results.length / 2)) s += 1;   // 완벽이 절반 이상 ★+1
    if (miss >= 2) s -= 1;                       // 아쉬움 2개 이상 ★-1
    return Math.max(1, Math.min(3, s));
  }

  function press() {
    if (!st || st.finished) return;
    var r = judge(st.pos);
    st.results.push(r);
    st.flash = { text: r, t: 0.9 };
    if (st.results.length >= STEPS.length) {
      st.finished = true;
      var sc = stars(st.results);
      setTimeout(function () {
        var count = function (k) { return st.results.filter(function (x) { return x === k; }).length; };
        GB.ui.balloon({
          title: st.name + " 완성 " + "★".repeat(sc),
          text: "완벽 " + count("완벽") + " · 좋음 " + count("좋음") + " · 아쉬움 " + count("아쉬움"),
          closable: false,
          buttons: [{ label: st.uid ? "손님에게 내기" : "가게로 가기", cls: "primary", onClick: function () {
            GB.go("shop", st.uid ? { cooked: { uid: st.uid, stars: sc } } : {});
          } }],
        });
      }, 700);
    } else {
      st.speed *= 1.08;
    }
    scene.panel();
  }

  var scene = {
    title: "조리",
    assetGroup: "cook",
    enter: function (p) {
      STEPS = stepsFor(p.dish || "dish_comet_dumpling");
      st = { uid: p.uid || null, dish: p.dish || "dish_comet_dumpling", name: p.name || "별똥별 만두",
             results: [], pos: 0, dir: 1, speed: 0.9, finished: false, flash: null };
      this.panel();
    },
    panel: function () {
      var ui = GB.ui, i = Math.min(st.results.length, STEPS.length - 1);
      var list = ui.el("div", { class: "list" });
      STEPS.forEach(function (s, k) {
        var r = st.results[k];
        list.appendChild(ui.el("div", { class: "list-item" + (k === st.results.length ? " total" : "") }, [
          ui.el("span", { text: (k + 1) + ". " + s.name }), ui.el("span", { text: r || (k === st.results.length ? "지금" : "") }),
        ]));
      });
      ui.setPanel([
        ui.title(st.name),
        list,
        ui.el("div", { class: "spacer" }),
        ui.button(st.finished ? "완성!" : "지금 누르기", press, "primary"),
        ui.text("무대를 눌러도 돼요. " + STEPS[i].hint),
      ]);
    },
    update: function (dt) {
      if (!st) return false;
      if (!st.finished) {
        st.pos += st.dir * st.speed * dt;
        if (st.pos > 1) { st.pos = 1; st.dir = -1; }
        if (st.pos < 0) { st.pos = 0; st.dir = 1; }
      }
      if (st.flash) { st.flash.t -= dt; if (st.flash.t <= 0) st.flash = null; }
      return true;
    },
    draw: function (ctx, w, h, t) {
      var A = GB.assets, portrait = h > w;
      var i = Math.min(st.results.length, STEPS.length - 1), step = STEPS[i];
      // 위: 목표 요리 + 재료
      var top = h * 0.2, s = Math.min(w, h);
      A.draw(ctx, st.dish, w * (portrait ? 0.25 : 0.18), top, s * 0.22, s * 0.22, { shape: "round" });
      A.label(ctx, "목표: " + st.name, w * (portrait ? 0.25 : 0.18), top + s * 0.15, 13);
      var ingIds = GB.data && GB.data.DISH[st.dish] ? Object.keys(GB.data.DISH[st.dish].need) : ["ing_star_rice", "ing_meat", "ing_spore_mushroom"];
      ingIds.forEach(function (id, k) {
        A.draw(ctx, id, w * (portrait ? 0.55 : 0.5) + k * s * 0.16, top, s * 0.13, s * 0.13, { labelSize: 11 });
      });
      // 가운데: 조리대 (코드로 그릴 자리)
      var bx = w / 2, by = h * 0.55, bw = Math.min(w * 0.86, s * 1.3), bh = h * 0.34;
      A.box(ctx, "", bx, by, bw, bh, "rgba(255,255,255,.06)");
      ctx.save(); ctx.fillStyle = "#fff"; ctx.textAlign = "center";
      ctx.font = GB.font(Math.max(18, s * 0.06));
      ctx.fillText((i + 1) + "단계 · " + step.name, bx, by - bh * 0.18);
      ctx.restore();
      if (step.ing) A.draw(ctx, step.ing, bx, by + bh * 0.12, s * 0.12, s * 0.12, { labelSize: 11 });
      else A.draw(ctx, st.dish, bx, by + bh * 0.12 + Math.sin(t * 4) * 2, s * 0.14, s * 0.14, { shape: "round", labelSize: 11 });
      // 아래: 타이밍 막대
      var mw = Math.min(w * 0.8, 520), mh = 22, mx = (w - mw) / 2, my = h * 0.86;
      ctx.save();
      A.roundRect(ctx, mx, my, mw, mh, 11); ctx.fillStyle = "rgba(255,255,255,.14)"; ctx.fill();
      ctx.fillStyle = "rgba(139,232,168,.45)"; A.roundRect(ctx, mx + mw * 0.32, my, mw * 0.36, mh, 8); ctx.fill();
      ctx.fillStyle = "rgba(255,213,120,.85)"; A.roundRect(ctx, mx + mw * 0.43, my, mw * 0.14, mh, 6); ctx.fill();
      var px = mx + mw * st.pos;
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(px, my + mh / 2, mh * 0.7, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      if (st.flash) {
        var a = Math.min(1, st.flash.t * 2);
        ctx.save(); ctx.globalAlpha = a; ctx.textAlign = "center"; ctx.fillStyle = st.flash.text === "완벽" ? "#ffd98a" : st.flash.text === "좋음" ? "#c4f5d3" : "#ffc2ca";
        ctx.font = GB.font(Math.max(24, s * 0.09));
        ctx.fillText(st.flash.text + "!", bx, by - bh * 0.5 - (0.9 - st.flash.t) * 30);
        ctx.restore();
      }
    },
    tap: function () { press(); },
  };
  return scene;
})();
