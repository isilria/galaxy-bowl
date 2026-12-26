/* 고용 게시판 — 지원자 카드 보고 고용하기, 우리 직원 돌보기(칭찬·식사·팁 나눔·내보내기)
   무대: 휴게실 게시판에 꽂힌 카드. 카드를 누르면 옆(아래) 판에 자세히 나와요. 낮 행동을 쓰지 않아요 */
GB.scenes.hire = (function () {
  var D = GB.data, C = GB.crew, tab = "board", sel = null, cards = [];
  function S() { return GB.state.get(); }
  function hired() { return GB.state.hiredList(); }
  function dots(v) { var n = Math.max(1, Math.min(5, Math.round(v * 5))); return "●".repeat(n) + "○".repeat(5 - n); }
  function stats(k) {
    var d = D.STAFF[k], h = GB.bdata.HERO[k];
    return [["손맛", dots(d.skill)], ["속도", dots(d.speed / 1.55)], ["체력", h ? dots(h.hp / 120) : dots(0.4)], ["전투", h ? dots(h.atk / 14) : "가게 일만"]];
  }
  function whenOpen(k) { var n = D.STAFF[k].need; return (n.rep ? D.RACES[n.rep[0]].name + " 평판 " + n.rep[1] + " 또는 " : "") + GB.ch.dt(n.day) + "부터" + (GB.shops.get().hire ? "" : ", 이사한 뒤"); }

  function bar(label, v, cls) {
    var ui = GB.ui, f = ui.el("div", { class: "pbar-fill " + cls }); f.style.width = Math.max(4, v) + "%";
    return ui.el("div", { class: "care" }, [ui.el("span", { text: label }), ui.el("div", { class: "pbar" }, [f]), ui.el("b", { text: String(v) })]);
  }
  function detail(k) {              // 지원자 자세히
    var ui = GB.ui, d = D.STAFF[k], ok = C.applicants().indexOf(k) >= 0, open = C.opens(k), s = S(), part = 0;
    if (!ok) return [ui.title(d.name), ui.text(s.staff[k].leftDay >= s.day ? "오늘 가게를 떠났어요. 내일 다시 연락해 볼 수 있어요." : "아직 연락이 없어요. " + whenOpen(k) + " 게시판에 와요.")];
    var end = Math.ceil(s.day / 7) * 7, days = end - s.day + 1; if (days < 7) part = Math.round(d.wage * days / 7);
    return [
      ui.el("div", { class: "who-top" }, [GB.bart.icon("", 56, k), ui.el("div", {}, [ui.el("div", { class: "panel-title", text: d.name }), ui.el("div", { text: D.RACES[d.race].name + " · " + d.role + " · 주급 " + ui.won(d.wage) })])]),
      ui.el("div", { class: "boss-note" }, [ui.el("div", { text: "“" + d.hello + "”" })]),
      ui.el("div", { class: "stat4" }, stats(k).map(function (q) { return ui.el("div", {}, [ui.el("span", { text: q[0] }), ui.el("b", { text: q[1] })]); })),
      d.note ? ui.el("div", { class: "hire-note" }, [ui.el("b", { text: d.note.join(" ") }), ui.el("div", { text: "원정은 고용하지 않아도 지금처럼 도와줘요. 고용하면 주급 " + GB.ui.josa(ui.won(d.wage), "을/를") + " 받고 저녁에 서빙도 해요." })]) : null,
      ui.text(d.perk),
      open.length ? ui.text("고용하면 바로 열리는 요리: " + open.map(function (x) { return x.name; }).join(", ") + (d.race === "lumina" && !s.cold ? ". 차가운 요리 셋은 큰 가게에 냉각대가 생기면 열려요." : "")) : null,
      ui.button("고용하기", function () {
        var after = GB.guide.due();
        ui.confirm(ui.josa(d.name, "을/를") + " 고용할까요?", "주급은 " + ui.won(d.wage) + "이고 7일째마다 나가요." + (part ? " 이번 주는 일한 날만큼 " + GB.ui.josa(ui.won(part), "이에요/예요") + "." : "") + " " + after.day + "일차에 나갈 돈이 모두 " + GB.ui.josa(ui.won(after.need + (part || d.wage)), "이/가") + " 돼요.", "고용하기", function () {
          C.hire(k); GB.sfx.play("join"); tab = "team"; sel = null; ui.toast(ui.josa(d.name, "이/가") + " 왔어요! 자리는 " + s.staff[k].role + (s.staff[k].role === "쉬기" ? " (영업 준비에서 바꿔요)" : "예요"), 2400); scene.panel(); GB.stage.requestDraw();
        });
      }, "primary"),
    ];
  }
  function board() {
    var ui = GB.ui, a = C.applicants(), wait = C.people().filter(function (k) { return !S().staff[k].hired && !C.open(k); });
    if (sel && !S().staff[sel].hired) return detail(sel).concat([ui.button("다른 지원자 보기", function () { sel = null; scene.panel(); GB.stage.requestDraw(); }, "small")]);
    return [
      ui.text(!GB.shops.get().hire ? "여기는 좁아서 지점장 혼자 일해요. 두 번째 가게로 이사하면 직원을 뽑을 수 있어요." : a.length ? "지원자가 " + a.length + "명 왔어요. 누르면 자세히 볼 수 있어요." : "지금은 새 지원자가 없어요."),
      a.length ? ui.el("div", { class: "list" }, a.map(function (k) { var d = D.STAFF[k]; return row(k, d.name, D.RACES[d.race].name + " · " + d.role + " · 주급 " + ui.won(d.wage) + (d.note ? " · " + d.note.join(" ") : ""), function () { sel = k; GB.sfx.play("tap"); scene.panel(); GB.stage.requestDraw(); }); })) : null,
      wait.length ? ui.el("div", { class: "sec", text: "곧 올 사람" }) : null,
      wait.length ? ui.el("div", { class: "list" }, wait.map(function (k) { return ui.el("div", { class: "list-item" }, [ui.el("span", { text: D.STAFF[k].name + " (" + D.STAFF[k].role + ")" }), ui.el("span", { text: whenOpen(k) })]); })) : null,
    ];
  }
  function row(k, name, sub, fn) { var ui = GB.ui, b = ui.el("button", { type: "button", class: "list-item who-row" }, [GB.bart.icon("", 42, k), ui.el("span", { class: "grow" }, [ui.el("b", { text: name }), ui.el("div", { text: sub })]), ui.el("span", { text: "›" })]); b.addEventListener("click", fn); return b; }

  function team() {
    var ui = GB.ui, s = S(), list = hired(), M = GB.state.RULES.mor, out = [];
    out.push(ui.el("div", { class: "list-item care-card" }, [GB.bart.icon("", 42, "owner"), ui.el("div", { class: "grow" }, [ui.el("b", { text: "지점장" }), bar("피로", C.cond("owner").fat, C.tired("owner") ? "low" : "ok")])]));
    list.forEach(function (k) {
      var c = C.cond(k);
      out.push(ui.el("div", { class: "list-item care-card" }, [GB.bart.icon("", 42, k), ui.el("div", { class: "grow" }, [
        ui.el("div", { class: "row-between" }, [ui.el("b", { text: D.STAFF[k].name + " " + C.face(k) }), ui.el("span", { text: C.off(k) ? "오늘 쉬는 날" : s.staff[k].role })]),
        bar("피로", c.fat, C.tired(k) ? "low" : "ok"), bar("사기", c.mor, c.mor < M.low ? "low" : c.mor < 50 ? "mid" : "ok"),
        ui.row([ui.button("칭찬", function () { if (!C.praise(k)) { ui.toast("칭찬은 하루에 한 명, 한 번이에요"); return; } GB.sfx.play("happy_" + D.STAFF[k].race); ui.toast(D.STAFF[k].name + " 사기 +" + M.praise); scene.panel(); }, "small" + (s.today.praised ? "" : " primary")), ui.button("내보내기", function () { letGo(k); }, "small")]),
      ])]));
    });
    if (!list.length) out.push(ui.text("아직 직원이 없어요. '지원자'에서 골라 보세요."));
    else {
      out.push(ui.el("div", { class: "sec", text: "팁 나눔 (많이 나누면 사기가 올라요)" }));
      out.push(ui.segmented([{ label: "안 나눔", value: 0 }, { label: "10%", value: 0.1 }, { label: "20%", value: 0.2 }], s.tipShare, function (v) { s.tipShare = v; GB.state.save(); }));
      out.push(ui.button(s.today.meal ? "오늘 직원 식사: " + D.DISH[s.today.meal].name : "직원 식사 차리기 (요리 하나)", mealBox, "small")); if (s.today.meal) out[out.length - 1].setAttribute("disabled", "");
    }
    if (C.team().some(C.tired)) out.push(ui.text("피로가 70을 넘으면 요리 솜씨가 떨어져요. 낮에 '우리 가게'를 고르면 모두 쉬어서 −40이에요."));
    return out;
  }
  function mealBox() {
    var ui = GB.ui, ds = GB.state.menu().map(function (m) { return D.DISH[m.dish]; }).filter(function (d) { return !d.kit && GB.state.servings(d) > 0; }), box;
    if (!ds.length) { ui.toast("창고에 만들 재료가 없어요"); return; }
    var good = function (d) { return hired().filter(function (k) { return D.STAFF[k].like === d.id || d.taste[D.STAFF[k].race] === 2; }).map(function (k) { return D.STAFF[k].name; }); };
    ds.sort(function (a, b) { return good(b).length - good(a).length || a.cost - b.cost; });
    box = ui.balloon({ title: "직원 식사 (하루 한 번)", content: ui.el("div", { class: "b-scroll" }, ds.slice(0, 8).map(function (d) { var g = good(d); return ui.choice("🍚", d.name, g.length ? ui.josa(g.join("·"), "이/가") + " 좋아해요" : "무난해요", function () { var r = C.meal(d.id); box.close(); if (r) { GB.sfx.play("eat_terran"); GB.sfx.play("heart"); ui.toast("잘 먹었습니다! " + r.map(function (q) { return D.STAFF[q.k].name + " 사기 +" + q.n; }).join(", "), 2200); } scene.panel(); }); })), buttons: [{ label: "닫기" }] });
  }
  function letGo(k) {
    var ui = GB.ui, d = D.STAFF[k], pay = d.wage + C.cond(k).tips;
    ui.confirm(ui.josa(d.name, "을/를") + " 내보낼까요?", "이번 주 급여 " + GB.ui.josa(ui.won(pay), "을/를") + " 다 주고 보내요." + (S().cash < pay ? " 지금은 돈이 모자라요." : " 나중에 다시 고용할 수 있어요."), "내보내기", function () { if (S().cash < pay) { ui.toast("줄 급여가 모자라요"); return; } C.fire(k); GB.layout.refreshHud(); scene.panel(); GB.stage.requestDraw(); });
  }

  var scene = {
    title: "", free: true, assetGroup: "hire",
    enter: function (p) { sel = null; tab = p && p.tab || (C.blue().length || (hired().length && !C.applicants().length) ? "team" : "board"); this.panel(); },
    panel: function () {
      var ui = GB.ui, n = C.applicants().length;
      ui.setPanel([
        ui.title("고용 게시판"),
        ui.segmented([{ label: "지원자" + (n ? " " + n : ""), value: "board" }, { label: "우리 직원 " + hired().length, value: "team" }], tab, function (v) { tab = v; sel = null; scene.panel(); GB.stage.requestDraw(); }),
      ].concat(tab === "board" ? board() : team()));
    },
    update: function () { return true; },
    bg: function (c, w, h, t) {
      var A = GB.sart, im = GB.assets.load("bg_hire");
      if (im.ok) { A.cover(c, im.img, 0, 0, w, h); c.fillStyle = "rgba(40,24,30,.28)"; c.fillRect(0, 0, w, h); } else A.corridor(c, 0, 0, w, h, t, { floor: 0.86 });
    },
    draw: function (c, w, h, t) {
      var A = GB.sart, B = GB.assets, ppl = C.people();
      // 코르크 게시판
      var m = Math.min(w, h) * 0.05, bw = Math.min(w - 4, h * 1.5), bh = Math.min(h - 6, bw * 1.15), bx = (w - bw) / 2, by = (h - bh) / 2;
      A.box(c, bx, by, bw, bh, 16, "#8b5a38", 4); A.box(c, bx + 11, by + 11, bw - 22, bh - 22, 8, "#d9a96c", 3);
      for (var i = 0; i < 40; i++) { c.fillStyle = "rgba(120,70,30,.22)"; c.fillRect(bx + 16 + ((i * 97) % 100) / 100 * (bw - 36), by + 16 + ((i * 53) % 100) / 100 * (bh - 36), 3, 3); }
      var cols = bw > bh * 0.95 ? 3 : 2, rows = Math.ceil(ppl.length / cols), gx = (bw - 34) / cols, gy = (bh - 34) / rows; cards = [];
      ppl.forEach(function (k, n) {
        var d = D.STAFF[k], isIn = S().staff[k].hired, ok = C.applicants().indexOf(k) >= 0, cw = Math.min(gx * 0.88, gy * 0.92), ch = Math.min(gy * 0.92, cw * 1.18), x = bx + 17 + gx * (n % cols + 0.5), y = by + 17 + gy * (Math.floor(n / cols) + 0.5), big = sel === k ? 1.05 : 1;
        c.save(); c.translate(x, y); c.rotate(sel === k ? 0 : [-0.03, 0.02, 0.035, -0.02, 0.015, -0.035][n % 6]); c.scale(big, big);
        A.box(c, -cw / 2 + 3, -ch / 2 + 4, cw, ch, 6, "rgba(60,30,10,.3)"); A.box(c, -cw / 2, -ch / 2, cw, ch, 6, isIn ? "#e4f3dc" : ok ? "#fffaf0" : "#cdbfa8", sel === k ? 5 : 2.5, sel === k ? "#d9583f" : null);
        var ps = Math.min(cw * 0.82, ch * 0.6); c.save(); A.box(c, -ps / 2, -ch / 2 + ch * 0.06, ps, ps * 0.92, 6, ok || isIn ? "#ffe0b0" : "#a99b86", 2); c.clip();
        if (ok || isIn) GB.bart.portrait(c, k, 0, -ch / 2 + ch * 0.06 + ps * 0.94, ps * 0.92, t); else { c.font = GB.font(ps * 0.5, 400, true); c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#fff"; c.fillText("?", 0, -ch / 2 + ch * 0.06 + ps * 0.48); } c.restore();
        if (d.note && ok && !isIn) { var nf = Math.max(13, Math.min(18, cw * 0.105)), nw = Math.min(cw + 10, nf * 7.4); A.box(c, -nw / 2, -ch / 2 + ch * 0.06 + ps * 0.92 - nf * 0.7, nw, nf * 1.6, nf * 0.8, "#5a3796", 2, "#fff"); c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#fff"; c.font = GB.font(nf, 700); c.fillText(d.note[0].replace(",", ""), 0, -ch / 2 + ch * 0.06 + ps * 0.92 + nf * 0.12, nw - 8); }      // 나리: 원정은 벌써 같이 다녀요. 자세한 말은 누르면
        c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#3a2010"; var f = Math.max(14, Math.min(22, ch * 0.12));
        c.font = GB.font(f, 400, true); c.fillText(d.name, 0, ch / 2 - ch * 0.2, cw - 8); c.font = GB.font(Math.max(13, f * 0.76)); c.fillText(isIn ? "우리 직원" : ok ? d.role + " " + GB.ui.won(d.wage) : d.need.day + "일차쯤", 0, ch / 2 - ch * 0.075, cw - 8);
        A.ell(c, 0, -ch / 2 + 2, 6, 6, isIn ? "#57965b" : "#d9583f", 2); c.restore();
        cards.push({ k: k, x: x - cw / 2, y: y - ch / 2, w: cw, h: ch });
      });
    },
    tap: function (x, y) { cards.forEach(function (q) { if (x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h) { GB.sfx.play("tap"); if (S().staff[q.k].hired) { tab = "team"; sel = null; } else { tab = "board"; sel = q.k; } scene.panel(); GB.stage.requestDraw(); } }); },
    _cards: function () { return cards; },
  };
  return scene;
})();
