/* 하루 정산 — 매출·재료비·연료비, 7일마다 월세·급여·빚 갚기 */
GB.scenes.settle = (function () {
  var sum = null;

  function compute() {
    var s = GB.state.get(), R = GB.state.RULES, rows = [];
    rows.push({ name: "오늘 매출 (손님 " + s.today.served + "명)", v: s.today.sales });
    if (s.today.ingredient) rows.push({ name: "식재료 산 돈", v: -s.today.ingredient, paid: true });
    if (s.today.fuel) rows.push({ name: "원정 연료비", v: -s.today.fuel, paid: true });
    var week = s.day % 7 === 0, last = s.day >= R.lastDay;
    var bills = [];
    if (week) {
      bills.push({ name: "이번 주 월세", v: -R.rentWeek });
      bills.push({ name: "직원 주급 (요리사·서빙)", v: -(R.wageCookWeek + R.wageServerWeek) });
    }
    var due = 0;
    if (last) due = R.debtTotal - s.repaid;
    else if (R.dueDays.indexOf(s.day) >= 0) due = R.duePay;
    return { rows: rows, bills: bills, due: due, week: week, last: last };
  }

  function apply() {
    var s = GB.state.get(), R = GB.state.RULES;
    sum.bills.forEach(function (b) { s.cash += b.v; });
    sum.paidDue = 0;
    if (sum.due) {
      if (s.cash >= sum.due) { s.cash -= sum.due; s.repaid += sum.due; sum.paidDue = sum.due; }
      else sum.late = true;        // 연체 (1회 봐줌 + ₵200 규칙은 4단계에서)
    }
    s.phase = "정산";
    GB.state.save();
    GB.layout.refreshHud();
  }

  var scene = {
    title: "하루 정산",
    assetGroup: "",
    enter: function () { sum = compute(); apply(); this.panel(); },
    panel: function () {
      var ui = GB.ui, s = GB.state.get(), R = GB.state.RULES;
      var list = ui.el("div", { class: "list" });
      sum.rows.concat(sum.bills).forEach(function (r) {
        list.appendChild(ui.el("div", { class: "list-item" }, [ui.el("span", { text: r.name }), ui.el("span", { class: r.v < 0 ? "neg" : "pos", text: (r.v < 0 ? "−" : "+") + ui.won(Math.abs(r.v)) })]));
      });
      if (sum.due) list.appendChild(ui.el("div", { class: "list-item" }, [ui.el("span", { text: sum.late ? "빚 갚기 (돈이 모자라 못 냄)" : "빚 갚기" }), ui.el("span", { class: "neg", text: "−" + ui.won(sum.paidDue || sum.due) })]));
      list.appendChild(ui.el("div", { class: "list-item total" }, [ui.el("span", { text: "남은 돈" }), ui.el("span", { text: ui.won(s.cash) })]));
      var nextDue = R.dueDays.filter(function (d) { return d > s.day; })[0] || R.lastDay;
      ui.setPanel([
        ui.title(s.day + "일차 장부"),
        list,
        ui.text("다음 빚 갚는 날: " + nextDue + "일째" + (s.loot && s.today.loot.length ? "" : "")),
        ui.el("div", { class: "spacer" }),
        ui.button(sum.last ? "1장 결과 보기" : "다음 날로", function () {
          if (sum.last) {
            var ok = s.repaid >= R.debtTotal;
            ui.balloon({ title: ok ? "빚을 다 갚았어요!" : "빚을 다 못 갚았어요", text: ok ? "1장 '빚 갚기' 끝. 별 평가는 4단계에서 넣어요." : "남은 빚 " + ui.won(R.debtTotal - s.repaid) + ". 실패하면 마지막 주 첫날로 돌아가는 규칙은 나중에 넣어요.",
              buttons: [{ label: "처음 화면으로", cls: "primary", onClick: function () { GB.go("title"); } }] });
            return;
          }
          GB.state.newDay(); GB.go("day");
        }, "primary"),
      ]);
      if (sum.late) GB.ui.toast("돈이 모자라 오늘 빚을 못 냈어요");
    },
    update: function () { return true; },
    draw: function (ctx, w, h, t) {
      var s = GB.state.get(), R = GB.state.RULES, A = GB.assets, u = Math.min(w, h);
      GB.drawStars(ctx, w, h, t, 9);
      // 장부 화면 자리 + 빚 막대 + 4주 달력 (코드로 그림)
      var cx = w / 2;
      ctx.save(); ctx.textAlign = "center"; ctx.fillStyle = "#fff";
      ctx.font = GB.font(Math.max(18, u * 0.06));
      ctx.fillText("갚은 빚 " + GB.ui.won(s.repaid) + " / " + GB.ui.won(R.debtTotal), cx, h * 0.18);
      ctx.restore();
      var bw = Math.min(w * 0.8, 560), bx = cx - bw / 2, by = h * 0.24;
      ctx.fillStyle = "rgba(255,255,255,.14)"; A.roundRect(ctx, bx, by, bw, 18, 9); ctx.fill();
      ctx.fillStyle = "#ffc98a"; A.roundRect(ctx, bx, by, Math.max(18, bw * s.repaid / R.debtTotal), 18, 9); ctx.fill();
      // 28일 달력
      var cols = 7, cw = Math.min(bw / cols, (h * 0.55) / 4) * 0.9, ox = cx - cols * cw / 0.9 / 2, oy = h * 0.36;
      for (var d = 1; d <= 28; d++) {
        var c = (d - 1) % 7, r = Math.floor((d - 1) / 7), x = ox + c * cw / 0.9, y = oy + r * cw / 0.9;
        ctx.fillStyle = d < s.day ? "rgba(139,232,168,.35)" : d === s.day ? "rgba(255,201,138,.85)" : "rgba(255,255,255,.08)";
        A.roundRect(ctx, x, y, cw, cw, 8); ctx.fill();
        var dueDay = R.dueDays.indexOf(d) >= 0 || d === R.lastDay;
        if (dueDay) { ctx.strokeStyle = "#ff9aa6"; ctx.lineWidth = 2; ctx.stroke(); }
        ctx.fillStyle = d === s.day ? "#2a1606" : "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.font = GB.font(Math.max(12, cw * 0.32));
        ctx.fillText(String(d), x + cw / 2, y + cw / 2);
      }
      A.label(ctx, "분홍 테두리: 빚 갚는 날", cx, oy + 4 * cw / 0.9 + 14, 12);
    },
  };
  return scene;
})();
