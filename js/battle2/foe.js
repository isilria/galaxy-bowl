/* 몬스터 창: 전투에서 적을 꾹 누르면 그 옆에 떠요 (사용자 결정 12-24 20:12)
   그림, 이름, 속성과 상성, 능력치, 특수기술, 얻는 재료, 그 재료로 만드는 요리. 요리 줄은 시장의 재료 목록(js/scenes/market.js dishRow)과 같은 것
   GB.b2foe.open(몬스터, 전투 화면이 주는 것 { S, intent, near, spot, one }) */
GB.b2foe = (function () {
  var BD = GB.b2dex, FX = GB.b2fx, R = GB.rules2, TOP = { hp: 90, atk: 16, def: 8, mag: 16, res: 8, spd: 12, luk: 12 }, cur = null;
  var DIR = { front: "앞에서", side: "옆에서", back: "뒤에서" };
  function E() { return GB.ui.el.apply(null, arguments); }
  function el(e) { return E("span", { class: "el-t", style: "background:" + BD.EL[e].dark }, [FX.chip(e, 22), E("b", { text: BD.EL[e].name })]); }
  function row(label, list, cls) { return E("div", { class: "fo-af " + cls }, [E("b", { text: label })].concat(list.length ? list.map(el) : [E("span", { text: "없음" })])); }
  // 살아 움직이는 그림: 창이 열려 있는 동안만 (1초에 열 번)
  function portrait(u) {
    var cv = E("canvas", { width: 260, height: 260, class: "fo-pic", "aria-label": u.name }), c = cv.getContext("2d"), n = 0, id = setInterval(paint, 100);
    function paint() { if (n > 3 && !cv.isConnected) { clearInterval(id); return; } n++; c.clearRect(0, 0, 260, 260); GB.bart.unit(c, u, 130, 212, 200, n / 10, { vx: 0, vy: 1, iso: true, tired: u.hp / u.max <= 0.35, sleep: u.sleep > 0, dizzy: !!u.dizzy, curl: u.roll ? 1 : 0, act: null }); }
    paint(); return E("div", { class: "fo-pw", style: "background:radial-gradient(circle at 50% 38%," + BD.EL[u.elm].lite + "," + BD.EL[u.elm].col + ")" }, [cv]);
  }
  function helper(u, S) {                    // 우리 편 가운데 누구의 무슨 마법이 잘 통하나
    var l = []; R.alive(S, 0).forEach(function (h) { var e = {}; h.magics.forEach(function (id) { var K = BD.SKILL[id]; if (K && K.mult && BD.aff(K.el, u.elm) > 1) e[K.el] = 1; }); Object.keys(e).forEach(function (k) { l.push(h.name + "의 " + BD.EL[k].full + " 마법"); }); }); return l;
  }
  function now(u, X) {                       // 지금 어떤지, 다음 차례에 뭘 할지
    var it = X.intent(u), t = it && it.target && R.get(X.S, it.target); if (!u.awake) return "아직 우리를 못 알아챘어요.";
    if (u.sleep > 0) return "자는 중이에요."; if (u.dizzy) return "어지러워서 이번 차례에는 못 움직여요."; if (!it) return "";
    if (it.act === "spore" && t) return "다음 차례: " + t.name + "에게 졸음 포자를 뿌려요."; if (it.act === "breath") return "다음 차례: 앞쪽 부채꼴로 불을 뿜어요. 주황 칸에서 비키세요."; if (it.act === "atk" && t) return "다음 차례: " + GB.ui.josa(t.name, "을/를") + " " + (it.dir ? DIR[it.dir] + " " : "") + "쳐요. 피해 " + Math.round(it.calc.base) + "쯤.";
    return { curl: "다음 차례: 몸을 말아요. 그다음에 굴러와요.", crash: "다음 차례: 굴러가다 부딪혀요.", flee: "다음 차례: 달아나요!", move: "다음 차례: 다가와요.", bait: "다음 차례: 미끼 쪽으로 가요." }[it.act] || "";
  }
  function open(u, X) {
    var ui = GB.ui, M = BD.MON[u.key], kids = [], near = X.near(u), D = GB.data, s = GB.state.get(), V7 = { hp: u.max, atk: Math.round(u.atk), def: u.def, mag: Math.round(u.mag), res: u.res, spd: u.spd, luk: u.luk }, say = now(u, X), good = helper(u, X.S), mark = {};
    if (cur) cur.close();
    if (near.length > 1) kids.push(E("div", { class: "fo-near" }, near.map(function (m) { var f = GB.bart.badge(m, 42), c = E("button", { type: "button", class: "fo-n" + (m === u ? " on" : ""), "aria-label": m.name, style: "border-color:" + BD.EL[m.elm].col }, [f || E("b", { text: m.name.slice(0, 1) }), FX.chip(m.elm, 20)]); c.addEventListener("click", function () { if (m === u) return; GB.sfx.play("tap"); open(m, X); }); return c; })));
    kids.push(E("div", { class: "fo-h" }, [portrait(u), E("div", { class: "grow" }, [
      E("div", { class: "sx-r" }, [E("span", { class: "el-t big", style: "background:" + BD.EL[u.elm].dark }, [FX.chip(u.elm, 26), E("b", { text: u.elm === "none" ? "무속성" : BD.EL[u.elm].name + "속성 (" + BD.EL[u.elm].full + ")" })])]),
      E("div", { class: "fo-hp" }, [E("i", {}, [E("u", { style: "width:" + Math.round(Math.max(0, u.hp) / u.max * 100) + "%" })]), E("b", { text: "체력 " + Math.max(0, u.hp) + "/" + u.max })]), say ? E("div", { class: "fo-say", text: say }) : null].filter(Boolean))]));
    kids.push(E("div", { class: "sec", text: "속성" }));
    if (u.elm === "none") kids.push(E("div", { class: "fo-t", text: "상성이 없어요. 모든 속성이 똑같이 통해요." }));
    else { kids.push(row("▲ 잘 통해요 " + BD.STRONG + "배", BD.weakTo(u.elm), "up"), row("▼ 덜 통해요 " + BD.SOFT + "배", BD.resists(u.elm), "dn")); if (good.length) kids.push(E("div", { class: "fo-t", text: "우리 편은 " + ui.josa(good.join(", "), "이/가") + " 잘 통해요." })); }
    kids.push(E("div", { class: "sec", text: "특수기술" })); (M.sp || []).forEach(function (q) { kids.push(E("div", { class: "list-item col fo-sp" }, [E("b", { text: q[0] }), E("div", { text: q[1] }), E("div", { class: "how", text: "이렇게: " + q[2] })])); });
    if (M.mg) kids.push(E("div", { class: "fo-t", text: "마법으로 쳐요. 방어력 말고 정신력이 막아 줘요." }));
    kids.push(E("div", { class: "sec", text: "능력치" }), E("div", { class: "sx-g fo-g" }, BD.STAT.map(function (q) { return E("div", { class: "sx-s" }, [E("span", { text: q[1] }), E("i", {}, [E("u", { style: "width:" + Math.round(Math.min(1, V7[q[0]] / TOP[q[0]]) * 100) + "%" })]), E("b", { text: String(V7[q[0]]) })]); }).concat([E("div", { class: "sx-s" }, [E("span", { text: "걸음" }), E("b", { text: R.mvOf(u) + "칸" })]), E("div", { class: "sx-s" }, [E("span", { text: "사거리" }), E("b", { text: u.shape === "box" ? "둘레 여덟 칸" : u.rng + "칸" + (u.shape === "line" ? " 일자" : "") })])])));
    kids.push(E("div", { class: "sec", text: "얻는 재료" })); M.loot.forEach(function (l) { mark[l.id] = 1; var cv = E("canvas", { width: 88, height: 88, class: "fo-ing" }), n = X.one ? 1 : l.min; GB.bart.ing(cv.getContext("2d"), l.id, 44, 44, 72); kids.push(E("div", { class: "list-item fo-lo" }, [cv, E("div", { class: "grow" }, [E("b", { text: D.ING[l.id].name }), E("div", { text: "창고에 " + (s.stock[l.id] || 0) + "개" })]), E("b", { text: (X.one || l.min === l.max ? n + "개" : l.min + "~" + l.max + "개") + (l.p ? " (" + Math.round(l.p * 100) + "%)" : "") })])); });
    kids.push(E("div", { class: "fo-t", text: u.elite ? "강한 몬스터라 늘 ★★★로 나와요." : "뒤에서 베거나 치명타로 베면 ★★★, 불로 잡으면 ★, 나머지는 ★★예요." }));
    var on = [], off = [], seen = {}, MK = GB.scenes.market; M.loot.forEach(function (l) { var q = MK.uses(l.id); q.on.forEach(function (z) { if (!seen[z.d.id]) { seen[z.d.id] = 1; on.push(z); } }); q.off.forEach(function (z) { if (!seen[z.d.id]) { seen[z.d.id] = 1; off.push(z); } }); });
    kids.push(E("div", { class: "sec", text: "이 재료로 만드는 요리 " + (on.length + off.length) + "가지" }), E("div", { class: "list" }, on.concat(off).map(function (z) { return MK.dishRow(z, mark); })));
    var box = ui.balloon({ cls: "cream ing-box foe-box", title: u.name, spot: X.spot(u), content: E("div", { class: "b-scroll" }, kids), buttons: [{ label: "닫기" }], hold: 350, onClose: function () { if (cur === box) cur = null; } }); cur = box; return box;
  }
  return { open: open };
})();
