/* 상태창: 장사 중, 낮(갈 곳 고르기와 들르는 곳), 전투 중 어디서나 '상태' 단추를 누르거나 사람을 눌러서 열어요 (사용자 부탁 12-25 10:46)
   왼쪽: 모습, 이름, 레벨과 경험치, 피로, 사기 (전투 중에는 지금 체력·행동력·기력)
   오른쪽 탭: 능력치 · 장비 · 스킬 · 숙련도. 보기만 하는 창이라 아무것도 안 바뀌어요
   '숙련도'는 게임에 있던 값 셋: 손맛(crew.skill), 속도(crew.speed), 직접 ★3으로 만든 횟수(state.mastery, 세 번이면 손에 익은 요리)
   열려 있는 동안 가게(js/scenes/shop.js update)와 전투(js/battle2/scene.js update)는 멈춰 있어요: GB.status.isOpen()
   GB.status.open(누구, { units: 전투 중인 사람들, recs: 그 사람들의 장비 기록, doing: 지금 하는 일 글, log: 전투 기록 열기 }) */
GB.status = (function () {
  var D = GB.data, C = GB.crew, box = null, who = "owner", tab = "stat", X = {}, el = {};
  var TABS = [["stat", "능력치"], ["gear", "장비"], ["skill", "스킬"], ["craft", "숙련도"]], TOP = { hp: 200, atk: 26, def: 16, mag: 26, res: 16, spd: 16, luk: 16 };
  var NONE = { a: "🦺", s: "👟", x: "✨" }, TRAIT = [3, 6, 10];
  function E() { return GB.ui.el.apply(null, arguments); }
  function S() { return GB.state.get(); }
  function BD() { return GB.b2dex; }
  function hero(k) { return BD().HERO[k] || null; }              // 원정에 갈 수 있는 사람만 있어요
  function live(k) { return (X.units || []).filter(function (u) { return u.key === k; })[0] || null; }      // 지금 싸우는 중이면 그 사람
  function rec(k) { return X.recs && X.recs[k] || C.rec(k); }
  function staff(k) { return k === "owner" || S().staff[k].hired; }
  function people() { return Object.keys(D.STAFF).filter(function (k) { return staff(k) || k === "nari" || live(k); }); }      // 나리는 고용 전에도 원정을 같이 가요
  function chip(e, n) { return E("span", { class: "el-t", style: "background:" + BD().EL[e].dark }, [GB.b2fx.chip(e, n || 20), E("b", { text: BD().EL[e].name })]); }
  function sec(t) { return E("div", { class: "sec", text: t }); }
  function note(t) { return E("div", { class: "stw-t", text: t }); }
  function half(n) { return String(Math.round(n * 10) / 10); }

  // ── 왼쪽: 모습과 지금 상태 ──
  function bar(label, v, max, cls, txt) { return E("div", { class: "stw-b" }, [E("span", { text: label }), E("i", {}, [E("u", { class: cls || "", style: "width:" + Math.round(Math.max(0, Math.min(1, v / max)) * 100) + "%" })]), E("b", { text: txt || String(v) })]); }
  function picture(k) {
    var h = hero(k), u = live(k), cv = E("canvas", { width: 280, height: 280, "aria-label": D.STAFF[k].name }), c = cv.getContext("2d"), n = 0, id = setInterval(paint, 100);
    function paint() {
      if (n > 3 && !cv.isConnected) { clearInterval(id); return; } n++; if (!c) return; c.clearRect(0, 0, 280, 280);
      if (h) GB.bart.unit(c, u || { id: h.id, key: k, side: 0 }, 140, 252, 218, n / 10, { vx: 0, vy: 1, tired: u ? u.hp / u.max <= 0.35 : C.tired(k), sleep: !!u && u.sleep > 0 }); else body(c, k, n / 10);
    }
    paint(); var e = h && BD().EL[h.elm]; return E("div", { class: "stw-pic", style: "background:radial-gradient(circle at 50% 36%," + (e ? e.lite + "," + e.col : "#fff3d9,#f0c98a") + ")" }, [cv]);
  }
  // 원정에 안 가는 직원(도담·조약돌·반디): 가게에서 일하는 그림의 온몸. 아직 오는 중이면 얼굴 그림
  function body(c, k, t) {
    if (!GB.spr.ready(k, "s")) { GB.bart.portrait(c, k, 140, 276, 262, t); return; } var tired = C.tired(k), happy = !tired && C.cond(k).mor >= GB.state.RULES.mor.high;
    GB.sart.ell(c, 140, 250, 50, 15, "rgba(0,0,0,.28)"); GB.spr.draw(c, k, "s", "i_se_" + (happy ? "happy" : "normal"), 140, 252, 126, { sy: 1 + (tired ? 0.02 : 0.013) * Math.sin(t * (tired ? 1.6 : 2.6)), back: GB.spr.aura(k, t) });
  }
  function left(k) {
    var d = D.STAFF[k], h = hero(k), u = live(k), p = S().party[k], N = GB.b2next, lv = u ? u.lv : p ? p.lv : 0, c = C.cond(k), M = C.off(k) ? "오늘은 쉬는 날" : c.fat > GB.state.RULES.fat.tired ? "많이 지쳤어요" : c.fat > 40 ? "조금 지쳤어요" : "쌩쌩해요";
    var job = D.RACES[d.race].name + " · " + (k === "owner" ? "지점장" : !staff(k) ? "원정 동료" : d.role), kids = [picture(k), E("div", { class: "stw-n" }, [h ? chip(h.elm) : null, E("b", { text: d.name })].filter(Boolean)), E("div", { class: "stw-j", text: job })];
    if (h) { kids.push(E("div", { class: "stw-lv", text: "레벨 " + lv + (lv >= N.maxLv ? " (끝)" : "") })); if (lv < N.maxLv && p && p.lv === lv) kids.push(bar("경험치", p.xp, N.need(lv), "xp", p.xp + "/" + N.need(lv))); }
    if (u) kids.push(bar("체력", u.hp, u.max, u.hp / u.max <= 0.35 ? "bad" : "good", Math.max(0, u.hp) + "/" + u.max), bar("행동력", u.ap, u.apMax, "ap", half(u.ap) + "/" + half(u.apMax)), bar("기력", u.ki, u.kiMax, "ki", u.ki + "/" + u.kiMax));
    if (staff(k)) { kids.push(bar("피로", c.fat, 100, C.tired(k) ? "bad" : c.fat > 40 ? "mid" : "good")); if (k !== "owner") kids.push(bar("사기", c.mor, 100, c.mor < GB.state.RULES.mor.low ? "bad" : c.mor < 50 ? "mid" : "good")); kids.push(E("div", { class: "stw-m" + (C.tired(k) || C.off(k) ? " bad" : ""), text: M })); }
    else kids.push(note("아직 직원이 아니라 피로는 안 쌓여요."));
    if (X.doing && X.doing[k]) kids.push(note("지금: " + X.doing[k]));
    return kids;
  }

  // ── 능력치 ──
  function calc(k, gear) { var r = rec(k); return GB.rules2.heroStats(k, gear ? r : Object.assign({}, r, { gear: {} }), GB.b2next.on); }
  function sums(k) {               // 전투 중이면 그 판의 값, 아니면 지금 레벨과 장비로 계산한 값
    var u = live(k), a = calc(k, true), W = Object.assign({}, hero(k), GB.b2next.HERO[k] || {}, a.gear.weapon || {});
    if (u) return { hp: u.max, atk: Math.round(u.atk), def: u.def, mag: Math.round(u.mag), res: u.res, spd: u.spd, luk: u.luk, ap: u.apMax, ki: u.kiMax, rng: u.rng, min: u.min, shape: u.shape, crit: u.critUp || 0, wise: u.wise };
    return { hp: a.max, atk: a.atk, def: a.def, mag: a.mag, res: a.res, spd: a.spd, luk: a.luk, ap: a.apMax, ki: a.kiMax, rng: W.rng, min: W.min || 0, shape: W.shape, crit: a.gear.crit, wise: a.magics.indexOf("m2") >= 0 ? GB.rules2.RULE.wise : 1 };
  }
  function statTab(k) {
    var B = BD(), v = sums(k), g = calc(k, true), n = calc(k, false), h = hero(k), R = GB.rules2.RULE, plus = { hp: g.max - n.max }, lv = live(k) ? live(k).lv : S().party[k].lv;
    ["atk", "def", "mag", "res", "spd", "luk"].forEach(function (q) { plus[q] = g[q] - n[q]; }); var ap = g.apMax - n.apMax;
    function add(q) { return q ? E("em", { class: q < 0 ? "dn" : "", text: (q > 0 ? "+" : "−") + half(Math.abs(q)) }) : null; }
    var rows = B.STAT.map(function (q) { return E("div", { class: "stw-s" }, [E("span", { text: q[1] }), E("i", {}, [E("u", { style: "width:" + Math.round(Math.min(1, v[q[0]] / TOP[q[0]]) * 100) + "%" })]), E("b", {}, [String(v[q[0]]), add(plus[q[0]])])]); });
    var more = [["행동력", half(v.ap), ap], ["기력", String(v.ki)], ["사거리", (v.min ? v.min + "~" : "") + v.rng + "칸" + (v.shape === "line" ? " 일자" : "")], ["치명타", Math.round((R.crit + v.luk * R.luk + v.crit) * 100) + "%"]];
    var out = [E("div", { class: "stw-g" }, rows), E("div", { class: "stw-g two" }, more.map(function (q) { return E("div", { class: "stw-s" }, [E("span", { text: q[0] }), E("b", {}, [q[1], add(q[2])])]); }))];
    if (Object.keys(plus).some(function (q) { return plus[q]; }) || ap) out.push(note("초록 숫자는 장비로 오른 만큼이에요."));
    out.push(sec("속성"), E("div", { class: "stw-r" }, [E("span", { text: "잘 통하는 상대" })].concat(B.EL[h.elm].beats.map(function (e) { return chip(e); }))), E("div", { class: "stw-r" }, [E("span", { text: "아픈 공격" })].concat(B.weakTo(h.elm).map(function (e) { return chip(e); }))));
    out.push(sec("무엇에 쓰나요"), E("div", { class: "stw-k" }, B.STAT.map(function (q) { return E("div", {}, [E("b", { text: q[1] }), document.createTextNode(q[2])]); }).concat([E("div", {}, [E("b", { text: "행동력" }), document.createTextNode("한 칸 걷기 " + GB.b2next.step + ", 공격은 보통 2" + (lv < 9 ? ". 레벨 3·5·7·9에 0.5씩 올라요" : ""))]), E("div", {}, [E("b", { text: "기력" }), document.createTextNode("스킬을 쓸 때 들어요")])])));
    return out;
  }

  // ── 장비 ──
  function gearTab(k) {
    var B = GB.bdata, g = rec(k).gear || {}, h = hero(k), w = Object.assign({}, h, GB.b2next.HERO[k] || {});
    return ["w", "a", "s", "x"].map(function (sl) {
      var it = g[sl], G = it && (GB.b2next.on ? GB.b2next.gear(it.id) : B.GEAR[it.id]), base = sl === "w" && !it, up = it && it.lv ? { w: "공격 +", a: "방어 +", s: "민첩 +", x: "체력 +" }[sl] + it.lv * (sl === "x" ? 6 : 1) : "";
      return E("div", { class: "list-item stw-q" + (it || base ? "" : " none") }, [it ? GB.bart.icon(it.id, 50) : base ? GB.bart.icon("", 50, k) : E("span", { class: "gi empty", text: NONE[sl] }), E("div", { class: "grow" }, [E("div", { class: "stw-sl", text: B.SLOT[sl] }), E("b", { text: it ? G.name + (it.lv ? " +" + it.lv : "") : base ? h.weapon + " (기본)" : "비어 있음" }),
        it || base ? E("div", { text: it ? G.text.replace(/ (?=[+−]?\d)/g, "\u00a0") + (up ? " · 강화로 " + up : "") : w.rng > 1 ? w.rng + "칸 안에서 쏴요" : "바로 옆 1칸을 쳐요" }) : null].filter(Boolean))]);
    }).concat([note(X.units ? "장비는 원정을 마치고 장비 공방에서 바꿔요." : "장비는 낮에 장비 공방에서 사고 바꿔요.")]);
  }

  // ── 스킬 ──
  function power(id, v) {          // "피해 14 · " 지금 능력치로 낼 수 있는 만큼 (글에 같은 숫자가 있으면 안 붙여요)
    var K = BD().SKILL[id], T = GB.b2tell, p = K.passive ? null : T.power(id, v), h = K.passive ? 0 : T.heals(id, v), n = p ? p.lo + (p.hi > p.lo ? "~" + p.hi : "") + (p.hits > 1 ? " ×" + p.hits : "") : String(h || ""); return !n || !p && K.text.indexOf(n) >= 0 ? "" : (p ? "피해 " : "치유 ") + n + " · ";
  }
  function skillTab(k) {
    var B = BD(), h = hero(k), u = live(k), p = rec(k), lv = u ? u.lv : p.lv || 1, tr = p.traits || {}, v = u || GB.rules2.hero(k, p, null, GB.b2next.on), out = [], own = h.magic.concat(h.skills).map(function (q) { return q.id; });
    function row(id, need) {
      var K = B.SKILL[id], lock = need > lv;
      function tell() { GB.b2tell.open(id, { u: v, mates: people().filter(hero).map(function (q) { return { key: q, id: hero(q).id, name: hero(q).name, side: 0 }; }), live: !!u, lock: lock ? need : null }); }
      var line = E("div", { class: "list-item col stw-sk" + (lock ? " lock" : "") }, [E("div", { class: "row-between" }, [E("span", { class: "stw-r" }, [K.el && K.magic ? GB.b2fx.chip(K.el, 24) : null, E("b", { text: (K.magic ? "" : K.icon + " ") + K.name })].filter(Boolean)), E("span", { class: "tag" + (lock ? "" : " fam"), text: lock ? "🔒 레벨 " + need + "에 배워요" : K.passive ? "늘 켜짐" : "기력 " + K.ki })]), E("div", { text: power(id, v) + GB.b2tell.words(id) })]);
      line.addEventListener("click", tell); return GB.ui.hold(line, tell);      // 톡 눌러도, 꾹 눌러도 설명창
    }
    var know = function (l) { return l.filter(function (q) { return q.lv <= lv; }).length + "/" + l.length; }, ex = tr[3] === "war" ? [h.extra] : []; ex = ex.filter(function (id) { return own.indexOf(id) < 0; });
    out.push(note("누르면 설명과 쓰는 모습이 나와요."), sec("마법 " + know(h.magic))); h.magic.forEach(function (q) { out.push(row(q.id, q.lv)); });
    out.push(sec("기술 " + know(h.skills.concat(ex.map(function (id) { return { id: id, lv: 1 }; }))))); h.skills.forEach(function (q) { out.push(row(q.id, q.lv)); }); ex.forEach(function (id) { out.push(row(id, 1)); });
    var T = GB.bdata.TRAIT_RACE[h.race]; out.push(sec("타고난 것"), E("div", { class: "list-item col stw-sk" }, [E("b", { text: "✦ " + T.name }), E("div", { text: T.text })]));
    out.push(sec("특기 (레벨 3, 6, 10에 하나씩)")); TRAIT.forEach(function (l) {
      var q = tr[l], t = q === "war" ? l === 3 ? "원정 쪽: 새 기술 " + B.SKILL[h.extra].name : "원정 쪽: 체력 +15, 공격과 마력 +2" : q === "shop" ? "요리 쪽: 가게에서 요리와 걸음 15% 빠르게" : lv >= l ? "원정에서 돌아오면 고를 수 있어요" : "아직이에요";
      out.push(E("div", { class: "list-item stw-tr" + (q ? "" : " lock") }, [E("span", { class: "tag" + (q ? " fam" : ""), text: "레벨 " + l }), E("span", { class: "grow", text: t })]));
    });
    return out;
  }

  // ── 숙련도: 가게 일 솜씨와 손에 익은 요리 ──
  function craftTab(k) {
    var R = GB.state.RULES, d = D.STAFF[k], c = C.cond(k), sk = C.skill(k), sp = C.speed(k), why = [], tr = GB.state.shopTrait(k), s = S(), n = R.familiarAt;
    if (C.tired(k)) why.push("많이 지쳐서 손맛 −25, 속도 −15%"); if (k !== "owner" && staff(k)) { if (c.mor >= R.mor.high) why.push("기분이 좋아서 손맛 +8"); if (c.mor < R.mor.low) why.push("사기가 낮아서 손맛 −12"); } if (tr > 1) why.push("특기로 속도 +" + Math.round((tr - 1) * 100) + "%");
    var role = k === "owner" ? s.ownerRole || "화구" : s.staff[k].role, out = [];
    if (!hero(k)) out.push(note(GB.ui.josa(d.name, "은/는") + " 가게 일만 해요. 원정에는 안 가요."));
    out.push(sec("가게 일 솜씨"), E("div", { class: "stw-g one" }, [["손맛", sk, 1, String(Math.round(sk * 100))], ["속도", sp, 1.6, "×" + (Math.round(sp * 100) / 100)]].map(function (q) { return E("div", { class: "stw-s" }, [E("span", { text: q[0] }), E("i", {}, [E("u", { style: "width:" + Math.round(Math.min(1, q[1] / q[2]) * 100) + "%" })]), E("b", { text: q[3] })]); })));
    why.forEach(function (t) { out.push(note(t)); });
    out.push(note("손맛이 높을수록 맡긴 요리에 별이 잘 나오고, 속도가 빠를수록 요리와 걸음이 빨라요."));
    if (staff(k)) out.push(note("맡은 자리: " + role + (d.perk ? " · " + d.perk : "")));
    var list = D.DISHES.filter(function (q) { return GB.state.unlocked(q) || s.mastery[q.id]; }).map(function (q, i) { return { d: q, n: Math.min(n, s.mastery[q.id] || 0), i: i }; }).sort(function (a, b) { return b.n - a.n || a.i - b.i; }), ok = list.filter(function (q) { return q.n >= n; }).length;
    out.push(sec("손에 익은 요리 " + ok + "/" + list.length), note("직접 조리로 ★3을 " + n + "번 내면 익어요. 익은 요리는 누구에게 맡겨도 ★2 이상 나와요."));
    out.push(E("div", { class: "stw-d" }, list.map(function (q) { var full = q.n >= n, dots = []; for (var i = 0; i < n; i++) dots.push(E("i", { class: i < q.n ? "on" : "" })); return E("div", { class: full ? "ok" : "" }, [GB.scenes.market.pic(q.d.id), E("div", { class: "grow" }, [E("b", { text: q.d.name }), E("span", { class: "stw-p" }, full ? [E("em", { text: "★ 익숙해요" })] : dots.concat([E("em", { text: q.n + "/" + n })]))])]); })));
    return out;
  }

  // ── 창 ──
  function fill(keep) {
    var h = hero(who), list = h ? TABS : TABS.slice(3), at = h ? tab : "craft", y = keep ? el.right.scrollTop : 0;
    el.who.innerHTML = ""; people().forEach(function (k) { var b = E("button", { type: "button", class: k === who ? "on" : "", "aria-label": D.STAFF[k].name }, [GB.bart.icon("", 42, k)]); b.addEventListener("click", function () { if (k === who) return; who = k; GB.sfx.play("tap"); fill(); }); el.who.appendChild(b); });
    el.left.innerHTML = ""; left(who).forEach(function (n) { el.left.appendChild(n); }); el.left.scrollTop = 0;
    el.tabs.innerHTML = ""; list.forEach(function (q) { var b = E("button", { type: "button", role: "tab", "aria-selected": String(q[0] === at), class: q[0] === at ? "on" : "", text: q[1] }); b.addEventListener("click", function () { if (tab === q[0]) return; tab = q[0]; GB.sfx.play("tap"); fill(); }); el.tabs.appendChild(b); });
    el.right.innerHTML = ""; ({ stat: statTab, gear: gearTab, skill: skillTab, craft: craftTab }[at])(who).forEach(function (n) { el.right.appendChild(n); }); el.right.scrollTop = y;
  }
  function open(k, o) {
    if (box) return; X = o || {}; if (k) who = k; if (people().indexOf(who) < 0) who = "owner";
    el = { who: E("div", { class: "stw-w" }), left: E("div", { class: "stw-l b-scroll" }), tabs: E("div", { class: "seg", role: "tablist" }), right: E("div", { class: "stw-c b-scroll" }) }; fill();
    box = GB.ui.balloon({ cls: "cream stw", content: E("div", { class: "stw-in" }, [E("div", { class: "stw-h" }, [E("div", { class: "b-title", text: "상태" }), el.who]), E("div", { class: "stw-m2" }, [el.left, E("div", { class: "stw-x" }, [el.tabs, el.right])])]), hold: 350,
      buttons: (X.log ? [{ label: "전투 기록", onClick: function () { setTimeout(X.log, 60); } }] : []).concat([{ label: "닫기", cls: "primary" }]), onClose: function () { box = null; } });
  }
  // 정보줄(시장·원정 준비·영업 준비처럼 옆 판이 있는 화면)의 단추. 보이는 화면은 지점장 단추와 같아요
  function hud(show) { document.getElementById("btn-status").style.display = show ? "" : "none"; }
  function button(o, cls, size) { return GB.ui.rb("card", "상태", function () { GB.sfx.play("tap"); var q = o ? o() : {}; if (q) open(q.k, q); }, cls || "sq", size || 25); }
  window.addEventListener("DOMContentLoaded", function () { var b = document.getElementById("btn-status"); b.insertBefore(GB.icon("card", 25), b.firstChild); b.addEventListener("click", function () { GB.sfx.play("tap"); open(null, GB.shopApi && GB.currentName === "shop" ? { doing: GB.shopApi.doing() } : {}); }); });
  return { open: open, isOpen: function () { return !!box; }, close: function () { if (box) box.close(); }, hud: hud, button: button, people: people, _debug: function () { return { who: who, tab: tab, el: el, sums: sums, set: function (k, t) { who = k || who; tab = t || tab; fill(); } }; } };
})();
