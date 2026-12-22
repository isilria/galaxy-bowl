/* 하루 정산 — 영업이 끝나면 지점장이 주인(플레이어)에게 오늘을 보고해요
   매출·팁·재료비·연료비·광고비, 7일마다 임대료·주급, 빚 갚는 날, 종족별 평판, 손님 한 줄 리뷰 */
GB.scenes.settle = (function () {
  var D = GB.data;
  var sum = null, rep = null;          // 장부, 보고 대사

  function compute() {
    var s = GB.state.get(), R = GB.state.RULES, rows = [];
    rows.push({ name: "오늘 매출 (손님 " + s.today.served + "명)", v: s.today.sales });
    if (s.today.tips) rows.push({ name: "팁", v: s.today.tips });
    if (s.today.ingredient) rows.push({ name: "식재료 산 돈", v: -s.today.ingredient });
    if (s.today.fuel) rows.push({ name: "원정 연료비", v: -s.today.fuel });
    if (s.today.ads) rows.push({ name: "입간판·광고", v: -s.today.ads });
    var week = s.day % 7 === 0, last = s.day >= R.lastDay;
    var bills = [];
    if (week) {
      bills.push({ name: "이번 주 임대료", v: -(s.shopStage >= 2 ? 600 : R.rentWeek) });
      var wages = GB.state.weeklyWages();
      if (wages) bills.push({ name: "직원 주급", v: -wages });
    }
    var due = 0;
    if (last) due = R.debtTotal - s.repaid;
    else if (R.dueDays.indexOf(s.day) >= 0) due = R.duePay;
    return { rows: rows, bills: bills, due: due, week: week, last: last };
  }

  function apply() {
    var s = GB.state.get();
    if (s.settledDay === s.day) { sum.paidDue = s.today.paidDue || 0; sum.late = !!s.today.late; return; }   // 두 번 빼지 않게
    sum.bills.forEach(function (b) { s.cash += b.v; });
    sum.paidDue = 0;
    if (sum.due) {
      if (s.cash >= sum.due) { s.cash -= sum.due; s.repaid += sum.due; sum.paidDue = sum.due; }
      else sum.late = true;        // 연체 (1회 봐줌 + ₵200 규칙은 4단계에서)
    }
    s.today.paidDue = sum.paidDue; s.today.late = !!sum.late;
    s.settledDay = s.day;
    s.phase = "정산";
    GB.state.save();
    GB.layout.refreshHud();
  }

  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  // 지점장 보고 대사 만들기
  function report() {
    var s = GB.state.get(), R = GB.state.RULES, T = s.today, L = [];
    L.push("주인님, " + s.day + "일차 영업 보고드려요.");
    if (T.passers) L.push("오늘 가게 앞을 " + T.passers + "명쯤 지나갔고, 그중 " + T.entered + "명이 들어오셨어요. 끝까지 드시고 가신 분은 " + T.served + "명이에요.");
    else L.push("오늘 끝까지 드시고 가신 손님은 " + T.served + "명이에요.");
    var bad = [];
    if (T.angry) bad.push(T.angry + "명은 기다리다 화가 나서 그냥 가셨어요");
    if (T.missed) bad.push(T.missed + "명은 자리가 없어서 돌아가셨어요");
    if (T.noFood) bad.push(T.noFood + "명은 메뉴판에 마음에 드는 게 없다며 나가셨어요");
    if (bad.length) L.push(bad.join(". ") + ".");
    L.push("매출은 " + GB.ui.won(T.sales) + (T.tips ? ", 팁은 " + GB.ui.won(T.tips) : "") + " 받았어요.");
    var best = Object.keys(T.dishCount).sort(function (a, b) { return T.dishCount[b] - T.dishCount[a]; })[0];
    if (best) L.push("제일 많이 나간 건 " + D.DISH[best].name + "(" + T.dishCount[best] + "접시)예요.");
    if (T.soldOut.length) L.push(T.soldOut.join(", ") + "은(는) 중간에 품절됐어요. 재료를 더 사 두면 좋겠어요.");
    var byRace = {};
    T.reviews.forEach(function (r) { (byRace[r.race] = byRace[r.race] || []).push(r); });
    Object.keys(byRace).forEach(function (race) {
      var list = byRace[race], bads = list.filter(function (r) { return r.band === "bad"; }), goods = list.filter(function (r) { return r.band === "good"; });
      var nm = D.RACES[race].name;
      if (bads.length > goods.length) {
        var tip = { terran: "따뜻한 국물 요리를 내면 좋아하실 거예요.", krag: "짜고 바삭한 요리가 있으면 좋아하실 거예요.", lumina: "달고 차가운 요리를 찾으세요." }[race];
        L.push(nm + " 손님이 \"" + pick(bads).text + "\" 하셨어요. " + tip);
      } else if (goods.length) L.push(nm + " 손님은 \"" + pick(goods).text + "\" 하셨어요.");
    });
    var plates = s.menu.reduce(function (a, m) { return a + GB.state.servings(D.DISH[m.dish]); }, 0);
    var tomorrow = Math.round(R.baseGuests + R.guestsPerDay * s.day);
    if (plates < tomorrow) L.push("지금 재료로는 메뉴판 요리를 " + plates + "접시밖에 못 만들어요. 내일 낮에 장을 보시면 좋겠어요.");
    if (sum.week) L.push("오늘은 주말 정산 날이라 " + sum.bills.map(function (b) { return b.name + " " + GB.ui.won(-b.v); }).join(", ") + "이(가) 나갔어요.");
    if (sum.due) L.push(sum.late ? "돈이 모자라서 오늘 빚 " + GB.ui.won(sum.due) + "을 못 갚았어요…" : "빚 " + GB.ui.won(sum.paidDue) + "을 갚았어요. 이제 " + GB.ui.won(R.debtTotal - s.repaid) + " 남았어요.");
    var nextDue = R.dueDays.filter(function (d) { return d > s.day; })[0] || R.lastDay;
    if (!sum.last) L.push("다음 빚 갚는 날은 " + nextDue + "일째예요. 내일도 잘 부탁드려요!");
    return L;
  }

  var view = { i: 0, shown: 0 };

  function nextLine() {
    if (view.shown < rep[view.i].length) { view.shown = rep[view.i].length; return; }
    if (view.i < rep.length - 1) { view.i++; view.shown = 0; }
    scene.panel();
  }

  function stars(v) { var n = Math.round(v / 20); return "★".repeat(n) + "☆".repeat(5 - n); }

  var scene = {
    title: "",
    assetGroup: "report",
    enter: function () { sum = compute(); apply(); rep = report(); view = { i: 0, shown: 0 }; this.panel(); },
    panel: function () {
      var ui = GB.ui, s = GB.state.get(), R = GB.state.RULES;
      var list = ui.el("div", { class: "list" });
      sum.rows.concat(sum.bills).forEach(function (r) {
        list.appendChild(ui.el("div", { class: "list-item" }, [ui.el("span", { text: r.name }), ui.el("span", { class: r.v < 0 ? "neg" : "pos", text: (r.v < 0 ? "−" : "+") + ui.won(Math.abs(r.v)) })]));
      });
      if (sum.due) list.appendChild(ui.el("div", { class: "list-item" }, [ui.el("span", { text: sum.late ? "빚 갚기 (돈이 모자라 못 냄)" : "빚 갚기" }), ui.el("span", { class: "neg", text: "−" + ui.won(sum.paidDue || sum.due) })]));
      list.appendChild(ui.el("div", { class: "list-item total" }, [ui.el("span", { text: "남은 돈" }), ui.el("span", { text: ui.won(s.cash) })]));
      var reps = ui.el("div", { class: "list" }, Object.keys(D.RACES).map(function (r) {
        var dlt = s.today.repDelta[r] || 0;
        return ui.el("div", { class: "list-item" }, [ui.el("span", { text: D.RACES[r].name + " 평판 " + stars(s.rep[r]) }),
          ui.el("span", { class: dlt > 0 ? "pos" : dlt < 0 ? "neg" : "", text: (dlt > 0 ? "+" : "") + Math.round(dlt * 10) / 10 })]);
      }));
      var revs = s.today.reviews.slice(-3).reverse().map(function (r) {
        return ui.el("div", { class: "list-item col" }, [ui.el("div", { class: "small-text", text: D.RACES[r.race].name + " 손님 · " + (r.dish || "") + (r.angry ? " · 화나서 감" : "") }), ui.el("div", { text: "\"" + r.text + "\"" })]);
      });
      var done = view.i >= rep.length - 1;
      ui.setPanel([
        ui.title(s.day + "일차 장부"),
        list,
        ui.el("div", { class: "sec", text: "종족별 평판" }),
        reps,
        revs.length ? ui.el("div", { class: "sec", text: "손님 한마디" }) : null,
        revs.length ? ui.el("div", { class: "list" }, revs) : null,
        ui.el("div", { class: "spacer" }),
        ui.el("div", { class: "sticky-bottom" }, [done ? ui.button(sum.last ? "1장 결과 보기" : "다음 날로", function () {
          if (sum.last) {
            var ok = s.repaid >= R.debtTotal;
            ui.balloon({ title: ok ? "빚을 다 갚았어요!" : "빚을 다 못 갚았어요", text: ok ? "1장 '빚 갚기' 끝. 별 평가는 5단계에서 넣어요." : "남은 빚 " + ui.won(R.debtTotal - s.repaid) + ". 실패하면 마지막 주 첫날로 돌아가는 규칙은 나중에 넣어요.",
              buttons: [{ label: "처음 화면으로", cls: "primary", onClick: function () { GB.go("title"); } }] });
            return;
          }
          GB.state.newDay(); GB.go("day");
        }, "primary") : ui.button("보고 계속 듣기 (" + (view.i + 1) + "/" + rep.length + ")", nextLine, "primary"),
        done ? null : ui.button("보고 건너뛰기", function () { view.i = rep.length - 1; view.shown = 999; scene.panel(); }, "small")]),
      ]);
      if (sum.late) GB.ui.toast("돈이 모자라 오늘 빚을 못 냈어요");
    },
    update: function (dt) {
      if (rep && view.shown < rep[view.i].length) view.shown = Math.min(rep[view.i].length, view.shown + dt * 38);
      return true;
    },
    draw: function (ctx, w, h, t) {
      var A = GB.assets, s = GB.state.get(), R = GB.state.RULES;
      GB.drawStars(ctx, w, h, t, 9);
      var portrait = h > w * 0.9;
      // 지점장 (전신 그림 자리) — 주인에게 보고하는 장면
      var ch = Math.min(h * (portrait ? 0.46 : 0.78), w * 0.42), cw = ch * 0.55;
      var px = portrait ? w * 0.2 : w * 0.18, py = h * 0.96;
      ctx.save(); ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(px, py, cw * 0.6, cw * 0.15, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      A.draw(ctx, "chr_owner_stand", px, py + Math.sin(t * 2) * 2, cw, ch, { anchor: "bottom", shape: "char", fill: "#e98a6a", labelSize: 12, text: "지점장" });
      // 말풍선
      var bx = portrait ? w * 0.05 : w * 0.36, by = portrait ? h * 0.05 : h * 0.08;
      var bw = portrait ? w * 0.9 : w * 0.6, bh = portrait ? h * 0.36 : h * 0.5;
      ctx.save();
      ctx.fillStyle = "#fffaf0"; ctx.strokeStyle = "rgba(80,50,20,.5)"; ctx.lineWidth = 2;
      A.roundRect(ctx, bx, by, bw, bh, 22); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      if (portrait) { ctx.moveTo(px - 14, by + bh - 1); ctx.lineTo(px + 14, by + bh - 1); ctx.lineTo(px, by + bh + 22); }
      else { ctx.moveTo(bx + 1, by + bh * 0.62); ctx.lineTo(bx + 1, by + bh * 0.8); ctx.lineTo(bx - 24, by + bh * 0.78); }
      ctx.closePath(); ctx.fill();
      var fs = Math.max(16, Math.min(22, bw * 0.045));
      ctx.fillStyle = "#8a4a14"; ctx.font = GB.font(Math.max(14, fs * 0.8));
      ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.fillText("지점장 보고", bx + 18, by + 14);
      var line = rep ? rep[view.i].slice(0, Math.floor(view.shown)) : "";
      ctx.fillStyle = "#2a1606"; ctx.font = GB.font(fs, 700);
      wrap(ctx, line, bx + 18, by + 18 + fs * 1.4, bw - 36, fs * 1.45);
      if (rep && view.shown >= rep[view.i].length) {
        ctx.fillStyle = "#a0521a"; ctx.font = GB.font(Math.max(14, fs * 0.78));
        ctx.textAlign = "right"; ctx.fillText(view.i < rep.length - 1 ? "눌러서 계속 ▶ " + (view.i + 1) + "/" + rep.length : "보고 끝 ✓", bx + bw - 18, by + bh - fs * 1.3 + Math.sin(t * 5) * 2);
      }
      ctx.restore();
      // 빚 막대 + 28일 달력
      var mw = w * 0.5, mx = portrait ? w * 0.44 : w * 0.42, my = portrait ? h * 0.52 : h * 0.66;
      if (portrait) { mw = w * 0.52; }
      A.label(ctx, "갚은 빚 " + GB.ui.won(s.repaid) + " / " + GB.ui.won(R.debtTotal), mx + mw / 2, my - 16, 14);
      ctx.fillStyle = "rgba(255,255,255,.16)"; A.roundRect(ctx, mx, my, mw, 16, 8); ctx.fill();
      ctx.fillStyle = "#ffc98a"; A.roundRect(ctx, mx, my, Math.max(16, mw * s.repaid / R.debtTotal), 16, 8); ctx.fill();
      var cell = Math.min(mw / 7.4, (h - my - 40) / 4.6), ox = mx + (mw - cell * 7.2) / 2, oy = my + 30;
      for (var d = 1; d <= 28; d++) {
        var c = (d - 1) % 7, r = Math.floor((d - 1) / 7), x = ox + c * cell * 1.03, y = oy + r * cell * 1.03;
        ctx.fillStyle = d < s.day ? "rgba(139,232,168,.4)" : d === s.day ? "rgba(255,201,138,.9)" : "rgba(255,255,255,.1)";
        A.roundRect(ctx, x, y, cell, cell, 6); ctx.fill();
        if (R.dueDays.indexOf(d) >= 0 || d === R.lastDay) { ctx.strokeStyle = "#ff9aa6"; ctx.lineWidth = 2; ctx.stroke(); }
        ctx.fillStyle = d === s.day ? "#2a1606" : "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.font = GB.font(Math.max(11, cell * 0.38));
        ctx.fillText(String(d), x + cell / 2, y + cell / 2);
      }
    },
    tap: function () { if (rep) nextLine(); },
  };

  // 줄바꿈 (띄어쓰기 우선, 긴 낱말은 글자 단위)
  function wrap(ctx, text, x, y, maxW, lh) {
    var words = text.split(" "), line = "";
    words.forEach(function (wd) {
      var test = line ? line + " " + wd : wd;
      if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, y); y += lh; line = wd; }
      else line = test;
      while (ctx.measureText(line).width > maxW) {
        var k = line.length; while (k > 1 && ctx.measureText(line.slice(0, k)).width > maxW) k--;
        ctx.fillText(line.slice(0, k), x, y); y += lh; line = line.slice(k);
      }
    });
    if (line) ctx.fillText(line, x, y);
  }
  return scene;
})();
