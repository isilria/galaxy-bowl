/* 원정 — 한 번이 넓은 맵 한 장 (준비 화면, 맵으로 들어가기, 결과, 하던 원정 이어 가기). 0.8.0부터 본편
   exp = { v: 2, area, map, flip, seed, t: 세기, day, first, party, hp, bag, items, fell, snap: 맵 그대로 저장, res: 끝난 결과(가방에 넣기 전) }
   예전 원정(방 넷)을 하던 중에 저장한 게임은 fixOld 가 가방·체력을 그대로 들고 새 맵에서 이어 가게 바꿔요 */
GB.trip = (function () {
  var NX = GB.b2next, P = GB.b2plan, X = GB.b2dex, M = GB.b2data, R = GB.rules2, BD = GB.bdata, D = GB.data, H = GB.hunt, FX = GB.b2fx, V = GB.b2view, ui = GB.ui, E = ui.el;
  function S() { return GB.state.get(); }

  // ── 낮·장비·고용 화면이 쓰는 표를 새 능력치와 원정지로 바꾸기 ──
  BD.HERO = X.HERO; BD.SKILL = X.SKILL; BD.GEAR = NX.on ? NX.table() : X.GEAR; BD.AREA = P.AREA;
  BD.ITEM.item_smoke.text = "쫓기는 중이라도 그 자리에서 바로 돌아와요. 챙긴 재료는 그대로예요";
  BD.TRAIT_RACE = X.TRAIT_RACE;
  // 재료가 어디서 나나: 맵에 달린 열매 + 그곳 몬스터
  var SRC = {}; P.LIST.forEach(function (a) { var T = M.THEME[a], o = SRC[a] = { pick: [], mon: [], kinds: [] }; ["T", "B", "P"].forEach(function (c) { var id = M.GATH[T[c]].ing; if (o.pick.indexOf(id) < 0) o.pick.push(id); }); T.mons.forEach(function (w) { w.forEach(function (l) { l.forEach(function (k) { if (o.kinds.indexOf(k) < 0) o.kinds.push(k); }); }); }); });
  function kindsOf(a, t) { var o = []; [Math.max(0, t - 2), t - 1, Math.min(3, t)].forEach(function (w, i) { M.THEME[a].mons[w].forEach(function (l, j) { if (i === 1 || i === 0 && !j || i === 2 && j) l.forEach(function (k) { if (o.indexOf(k) < 0) o.push(k); }); }); }); return o; }
  function from(id, a) { return D.ING[id].where !== undefined && (SRC[a].pick.indexOf(id) >= 0 || SRC[a].kinds.some(function (k) { return X.MON[k].loot[0].id === id; })); }
  H.from = from;
  function places(id) { return P.LIST.filter(function (a) { return from(id, a); }).map(function (a) { return P.AREA[a].name; }); }      // 이 재료가 나는 원정지 이름들
  Object.keys(D.ING).forEach(function (id) { var l = D.ING[id].where ? places(id) : []; if (l.length) D.ING[id].where = l.slice(0, 2).join("·"); });      // data.js 의 where(예전 두 곳 이름)를 새 원정지 이름으로. 글이 길어지지 않게 가까운 두 곳만 (모두는 places)
  function open() { var d = S().day; return P.list().filter(function (a) { return P.AREA[a].day <= d; }); }

  // ── 다른 화면이 물어보는 말 ──
  function where(s) { var n = P.list().filter(function (a) { return P.AREA[a].day > s.day; })[0]; return "맵 하나에서 싸우고 재료를 따요. " + (n ? ui.josa(P.AREA[n].name, "은/는") + " " + GB.ch.dt(P.AREA[n].day) + "에 열려요." : "원정지가 모두 열렸어요."); }
  function count() { var l = open(); return l.length > 1 ? l.length + "곳" : P.AREA.pipes.name; }
  function news(s, L) {
    var fresh = open().filter(function (a) { return a !== "pipes" && !s.tips["open_" + a]; }); if (!fresh.length) return; fresh.forEach(function (a) { s.tips["open_" + a] = true; });
    var a = fresh[fresh.length - 1], A = P.AREA[a]; L.push("새 원정지가 열렸어요! " + (fresh.length > 1 ? fresh.map(function (q) { return P.AREA[q].name; }).join(", ") + "에 갈 수 있어요." : A.name + "까지 갈 수 있어요. " + A.desc + " 연료비는 " + GB.ui.josa(ui.won(A.fuel), "이에요/예요") + "."));
  }

  // ── 저장 ──
  function levels(party) { return party.map(function (k) { return S().party[k].lv; }); }
  function plan(a) {                          // 다음에 갈 맵 (준비 화면에서 본 그대로 나가요)
    var s = S(), q = s.next = s.next && s.next.day === s.day ? s.next : { day: s.day }; if (q[a]) return q[a];
    var l = P.AREA[a].maps, n = (s.trips || {})[a] || 0; return q[a] = { map: l[n % l.length], flip: Math.floor(n / l.length) % 2 === 1, seed: 1 + Math.floor(Math.random() * 1e9) };
  }
  function start(a, party, items) {
    var s = S(), A = P.AREA[a], carry = [], hp = {}, first = !s.trips, q = first && a === "pipes" ? { map: P.FIRST.map, flip: false, seed: 77 } : plan(a);
    if (A.fuel) { GB.state.addCash(-A.fuel); s.today.fuel += A.fuel; }
    (items || []).forEach(function (id) { var st = GB.state.takeItem(id); if (st) carry.push({ id: id, star: st }); });
    GB.crew.tripStart(party); if (a !== "pipes") s.did.belt = true;
    party.forEach(function (k) { hp[k] = R.heroStats(k, H.rec(k), NX.on).max; });
    s.exp = { v: 2, area: a, map: q.map, flip: q.flip, seed: q.seed, t: P.power(GB.state.week(), levels(party)), day: s.day, first: first && a === "pipes", party: party, hp: hp, bag: [], items: carry, fell: {}, snap: null, res: null };
    s.trips = s.trips || {}; s.trips[a] = (s.trips[a] || 0) + 1; s.next = null;
    s.today.dayAction = "원정"; s.phase = "원정";
    if (party.indexOf("nari") >= 0 && !s.staff.nari.hired) s.today.nariHelped = true;
    GB.state.save();
  }
  function fixOld(e) {                        // 방 넷 원정을 하던 저장
    var over = e.i >= e.rooms.length, a = e.area === "belt" ? "sea" : "pipes", q = plan(a), hp = {};
    e.party.forEach(function (k) { var m = R.heroStats(k, H.rec(k), NX.on).max; hp[k] = Math.max(Math.round(m * 0.5), Math.min(m, e.hp[k] || 0)); });       // 새 맵은 넓어서 적어도 절반은 채워 줘요
    var n = { v: 2, area: a, map: q.map, flip: q.flip, seed: q.seed, t: P.power(GB.state.week(), levels(e.party)), day: e.day || S().day, old: true, party: e.party, hp: hp, bag: e.bag || [], items: e.items || [], fell: e.fell || {}, snap: null, res: null };
    if (over || e.wait) n.res = { old: true, win: true, loot: e.wait || [], over: over };
    S().exp = n; S().next = null; GB.state.save(); return n;
  }

  // ── 맵으로 들어가기 ──
  function go() {
    var s = S(), e = s.exp, k = "map/" + e.area, F = e.first ? P.FIRST : {};
    GB.go("battle2", { trip: true, nx: NX.on, map: e.map, name: P.AREA[e.area].name, flip: e.flip, seed: e.seed, week: e.t, mons: F.mons, tune: F.tune || P.tune(e.area, e.t, e.party.length), snap: e.snap && e.snap.units ? e.snap : null, items: e.items, canAuto: s.roomStars[k] >= 3,
      party: e.party.map(function (q) { return { key: q, rec: H.rec(q), hp: Math.max(1, e.hp[q]) }; }), room4: Math.max(0, H.room4() - e.bag.length),
      coach: Object.keys(s.trips || {}).reduce(function (n, a) { return n + s.trips[a]; }, 0) <= 3 || NX.on && "nx", known: s.tips.coach || {}, onLearn: function (id) { s.tips.coach = s.tips.coach || {}; s.tips.coach[id] = true; },
      onKeep: function (Q) { e.snap = Q; e.items = Q.items; GB.state.save(); }, meal: GB.camp ? GB.camp.fx() : null, onEnd: function (res) { e.res = res; e.snap = null; e.items = res.items || []; settle(res); GB.state.save(); show(); } });
  }
  // 끝난 결과를 저장에 넣기 (경험치, 별, 쓰러진 사람). 재료는 가방에 고른 다음 창고로
  function settle(res) {
    var s = S(), e = s.exp, k = "map/" + e.area, ups = [], won = res.win || res.smoke || res.quit;
    e.party.forEach(function (q) {
      if (res.hp[q] <= 0) e.fell[q] = 1; var a = s.party[q].lv; if (!GB.state.gainXp(q, res.xp)) return; var b = s.party[q].lv, h = X.HERO[q];
      ups.push({ k: q, lv: b, ap: NX.on ? NX.apOf(q, b, 0) - NX.apOf(q, a, 0) : 0, learn: h.magic.concat(h.skills).filter(function (m) { return m.lv > a && m.lv <= b; }).map(function (m) { return m.id; }) });
    });
    if (!won) GB.crew.tire("owner", Math.round(GB.state.RULES.fat.fell * (GB.camp && GB.camp.coffee() ? 0.5 : 1)));      // 커피를 마신 날은 쓰러져도 피로 절반
    if (res.win) { res.best = res.stars >= 3 && !(s.roomStars[k] >= 3) && !res.auto; if (!res.auto) s.roomStars[k] = Math.max(s.roomStars[k] || 0, res.stars); }
    res.ups = ups; delete res.hp;
  }
  function show() {
    var e = S().exp, r = e.res; if (!r) return;
    var fin = function () { H.pack(r.loot, function () { e.res = { loot: [], win: r.win, done: true }; GB.state.save(); H.traits(function () { H.home(r.old ? "돌아왔어요" : r.win || r.smoke ? "가게로 돌아왔어요" : "겨우 돌아왔어요"); }); }); };
    if (r.done || r.old) { if (r.old && !r.over) { H.pack(r.loot, function () { e.res = null; GB.state.save(); GB.go("hunt"); }); return; } fin(); return; }
    GB.sfx.play("ship_land"); if ((r.ups || []).length) setTimeout(function () { if (GB.currentName === "battle2" || GB.currentName === "hunt") GB.sfx.play("level"); }, 1250);
    var body = [];
    if (r.win) body.push(E("div", { class: "result-stars", text: H.starStr(r.stars) + "☆".repeat(3 - r.stars) }), ui.text("★ 돌아오기 · " + (r.ko ? "☆" : "★") + " 아무도 안 쓰러지기 · " + (r.stars - (r.ko ? 1 : 2) > 0 ? "★" : "☆") + " 무리 둘 잡기"));
    else body.push(ui.text(r.smoke ? "연기 속으로 빠져나왔어요. 챙긴 재료는 그대로예요." : r.quit ? "서둘러 빠져나오느라 재료 절반을 흘렸어요." : "죽지는 않아요. 챙긴 재료의 절반을 흘리고 우주선에 실려 왔어요."));
    body.push(ui.text(r.turns + "차례 · 경험치 +" + r.xp + " · 딴 재료 " + (r.picked || 0) + "개"));
    (r.ups || []).forEach(function (u) { body.push(E("div", { class: "list-item total", text: "🎉 " + X.HERO[u.k].name + " 레벨 " + u.lv + "!" + (u.ap ? " 행동력 +" + u.ap + "." : "") + (u.learn.length ? " 새로 배움: " + u.learn.map(function (id) { return X.SKILL[id].name; }).join(", ") : "") })); });
    body.push(E("div", { class: "small-text", text: e.party.map(function (q) { var p = S().party[q]; return X.HERO[q].name + " Lv" + p.lv + (p.lv < NX.maxLv ? " (" + p.xp + "/" + NX.need(p.lv) + ")" : " (끝)"); }).join(" · ") }));
    if (r.best) body.push(ui.text("별 3개! 이제 이곳에서 '자동'을 쓸 수 있어요. 자동은 재료 ★이 하나 낮아요."));
    if (GB.b2bag) { var had = e.bag || [], room = H.room4(), all = had.concat(r.loot); body.push(E("div", { class: "bb-sec" }, [E("b", { text: "이번에 얻은 재료" }), E("span", { text: r.loot.length + "개" })]), GB.b2bag.grid(r.loot));      // 0.8.53: 그림 칸으로 얻은 것과 가방 전체
      body.push(E("div", { class: "bb-sec" }, [E("b", { text: "가방 전체" }), E("span", { text: all.length + " / " + room + "칸" })]), GB.b2bag.grid(all, GB.b2bag.countOf(r.loot))); if (all.length > room) body.push(E("div", { class: "bb-warn", text: "칸보다 " + (all.length - room) + "개 많아요. 다음 창에서 두고 갈 재료를 골라요." })); }
    else body = body.concat(r.loot.length ? H.rows(r.loot) : [ui.text("얻은 재료가 없어요.")]);
    ui.balloon({ title: r.win ? "무사히 돌아왔어요!" : r.smoke ? "연막탄으로 돌아왔어요" : r.quit ? "포기하고 돌아왔어요" : "모두 쓰러졌어요", closable: false, content: E("div", { class: "b-scroll" }, body), buttons: [{ label: "가방에 넣기", cls: "primary", onClick: fin }] });
  }

  // ── 전투 연습 (설정·준비 화면) ──
  function practice(back) {
    if (GB.currentName === "battle2") { ui.toast("지금은 원정 중이에요"); return; }
    var l = ["owner", "nari"].concat(["rock", "ciel", "haerang", "wingka"].filter(function (k) { return S().staff[k].hired; })).slice(0, 3);
    GB.go("battle2", { practice: true, nx: NX.on, back: back, map: "pipes1", name: "연습", week: P.power(GB.state.week(), levels(l)), seed: 0, party: l.map(function (k) { return { key: k, rec: H.rec(k) }; }), items: [{ id: "item_honey_potion", star: 2 }] });
  }

  // ── 준비 화면 ──
  var pick = { nari: true }, at = "pipes", carry = {}, pv = {}, scene;
  function mate(k) { return k === "owner" || pick[k]; }
  function party() { return ["owner"].concat(MATES.filter(mate)); }
  var MATES = ["nari", "rock", "ciel", "haerang", "wingka"];      // 0.9.4 해랑·윙카
  function chip(e) { return E("span", { class: "tr-e", style: "background:" + X.EL[e].dark }, [FX.chip(e, 18), E("b", { text: X.EL[e].name })]); }
  function itemRows() {
    var ids = Object.keys(BD.ITEM).filter(function (id) { return GB.state.itemCount(id) > 0; }), n = ids.reduce(function (a, id) { return a + (carry[id] || 0); }, 0), size = GB.state.bagSize(); if (!ids.length) return [];
    return [E("div", { class: "sec", text: "가져갈 물약·도구 (가방 " + size + "칸 중 " + n + "칸)" }), E("div", { class: "list" }, ids.map(function (id) {
      var have = GB.state.itemCount(id), v = carry[id] || 0, set = function (d) { return function () { var q = v + d; if (q < 0 || q > have) return; if (d > 0 && n >= 6) { ui.toast("재료 넣을 자리도 남겨요. 여섯 개까지예요"); return; } carry[id] = q; GB.sfx.play("tap"); repaint(); }; };
      return E("div", { class: "list-item tr-i" }, [GB.bart.icon(id, 38), E("span", { class: "grow" }, [E("b", { text: BD.ITEM[id].name }), E("div", { text: BD.ITEM[id].text })]), E("span", { class: "stepper" }, [ui.button("−", set(-1), "small"), E("span", { class: "step-val", text: v + "/" + have }), ui.button("+", set(1), "small")])]);
    }))];
  }
  // 무기 바꾸기 (사는 곳은 장비 공방)
  var BASE = { owner: "바로 옆 1칸 · 뒤에서 베면 재료 ★★★", nari: "바로 옆 1칸 · 뒤에서 베면 재료 ★★★", rock: "바로 옆 1칸 · 묵직한 한 방", haerang: "바로 옆 1칸 · 뒤에서 베면 재료 ★★★", wingka: "바로 옆 1칸 · 뒤에서 베면 재료 ★★★", ciel: (NX.on ? NX.HERO.ciel.rng : 2) + "칸 총 · 빗나가면 나무가 얼어요" };
  function gname(q) { return BD.GEAR[q.id].name + (q.lv ? " +" + q.lv : ""); }
  function armRows() {
    return [E("div", { class: "sec", text: "무기 (눌러서 바꾸기)" }), E("div", { class: "list" }, party().map(function (k) {
      var w = GB.crew.gearOf(k).w, r = E("button", { type: "button", class: "list-item who-row" }, [w ? GB.bart.icon(w.id, 42) : GB.bart.icon("", 42, k), E("span", { class: "grow" }, [E("b", { text: X.HERO[k].name + " · " + (w ? gname(w) : X.HERO[k].weapon) }), E("div", { text: w ? BD.GEAR[w.id].text : BASE[k] })])]);
      r.addEventListener("click", function () { armBox(k); }); return r;
    }))].concat(S().gear.some(function (q) { return BD.GEAR[q.id].slot === "w"; }) ? [] : [E("div", { class: "small-text", text: "다른 무기는 장비 공방에서 살 수 있어요." })]);
  }
  function armBox(k) {
    var cur = GB.crew.gearOf(k).w, l = S().gear.filter(function (q) { return BD.GEAR[q.id].slot === "w"; }).sort(function (a, c) { return X.ARMS.indexOf(a.id) - X.ARMS.indexOf(c.id); }), box;
    function row(ic, a, t, on, fn) { var r = E("button", { type: "button", class: "list-item who-row" + (on ? " hl" : "") }, [ic, E("span", { class: "grow" }, [E("b", { text: a }), E("div", { text: t })])]); r.addEventListener("click", function () { box.close(); fn(); GB.sfx.play("equip"); repaint(); GB.stage.requestDraw(); }); return r; }
    box = ui.balloon({ title: X.HERO[k].name + "의 무기", content: E("div", { class: "b-scroll" }, [row(GB.bart.icon("", 42, k), X.HERO[k].weapon + " (기본)", BASE[k], !cur, function () { if (cur) { cur.on = null; GB.state.save(); } })].concat(l.map(function (q) {
      return row(GB.bart.icon(q.id, 42), gname(q) + (q.on && q.on !== k ? " (" + X.HERO[q.on].name + "에게서)" : ""), BD.GEAR[q.id].text, q === cur, function () { GB.crew.wear(q, k); });
    }))), buttons: [{ label: "닫기" }] });
  }
  function repaint() { var p = document.getElementById("panel"), y = p.scrollTop; scene.panel(); p.scrollTop = y; }
  function prep() {
    var s = S(), A = P.AREA[at], need = H.need(at), first = !s.trips, t = P.power(GB.state.week(), levels(party())), nodes = [ui.title("원정 나갈 준비")];
    nodes.push(E("div", { class: "area2 tr-a" }, P.list().map(function (k) {
      var Q = P.AREA[k], shut = Q.day > s.day, b = E("button", { type: "button", class: "party-card" + (k === at ? " on" : "") + (shut ? " off" : "") }, [E("b", { text: Q.nick || Q.name }), E("span", {}, shut ? [GB.ch.d(Q.day) + "일차", E("i", { text: "에 열려요" })] : [E("i", { text: "연료비 " }), (Q.fuel ? ui.won(Q.fuel) : "없음") ])]);
      b.addEventListener("click", function () { if (shut) { ui.toast(ui.josa(Q.name, "은/는") + " " + GB.ch.dt(Q.day) + "에 열려요"); return; } at = k; GB.sfx.play("tap"); repaint(); GB.stage.requestDraw(); }); return b;
    })));
    nodes.push(ui.text(A.desc)); var bs = s.roomStars["map/" + at]; if (bs) nodes.push(ui.text("최고 기록 " + H.starStr(bs) + "☆".repeat(3 - bs) + (bs >= 3 ? " · 자동을 쓸 수 있어요" : " · 별 3개면 자동이 열려요")));
    if (first && at === "pipes") nodes.push(E("div", { class: "boss-note" }, [E("div", { class: "who", text: "지점장" }), E("div", { text: (Object.keys(s.roomStars).length ? "원정이 넓은 맵 하나로 바뀌었어요. 처음 한 번은 약한 몬스터만 있는 길로 갈게요." : "첫 원정이라 약한 몬스터만 있는 길로 갈게요.") + " 하나씩 알려 드릴게요." })]));
    if (NX.on && !first && !(s.tips.coach || {}).zone) nodes.push(E("div", { class: "boss-note" }, [E("div", { class: "who", text: "지점장" }), E("div", { text: "싸우는 법이 바뀌었어요. 한 칸에 행동력 0.5만 들고, 몬스터가 보는 칸도 지나갈 수 있어요. 적을 누르면 명중 확률이 나오고, 한 번 더 누르면 공격해요. 행동력을 늘리는 신발은 장비 공방에 있어요." })]));
    nodes.push(E("div", { class: "sec", text: "같이 갈 사람 (지점장 + 2명까지)" }));
    nodes.push(E("div", { class: "party-grid tr-p" }, ["owner"].concat(MATES).map(function (k) {
      var h = X.HERO[k], no = H.canJoin(k), st = R.heroStats(k, H.rec(k), NX.on); if (no && k !== "nari" && k !== "owner" && !s.staff[k].hired) return null;
      var c = E("button", { type: "button", class: "party-card" + (mate(k) ? " on" : "") + (no ? " off" : "") }, [E("b", { class: "tr-n" }, [FX.chip(h.elm, 20), document.createTextNode(h.name + " Lv" + s.party[k].lv)]), no ? E("span", { text: no }) : E("span", { class: "tr-s" }, [["체력", st.max], ["공격", st.atk], ["마력", st.mag]].concat(k === "owner" || s.staff[k].hired ? [["피로", GB.crew.cond(k).fat]] : []).map(function (q) { return E("i", {}, [E("u", { text: q[0] }), E("b", { text: String(q[1]) })]); })), no || k === "owner" || s.staff[k].hired ? null : E("span", { text: "저녁 한 그릇 대접" })].filter(Boolean));
      c.addEventListener("click", function () {
        if (k === "owner" || no) { ui.toast(no || "지점장은 꼭 가요"); return; }
        if (!pick[k] && MATES.filter(function (x) { return pick[x]; }).length >= 2) { ui.toast("동료는 두 명까지예요"); return; } pick[k] = !pick[k]; GB.sfx.play("tap"); repaint();
      }); return c;
    }).filter(Boolean)));
    nodes = nodes.concat(armRows());
    nodes = nodes.concat(itemRows());
    if (GB.camp) nodes = nodes.concat(GB.camp.prepRows(party(), repaint));      // 출발 전 캠핑 스탭밀 (js/camp/)
    nodes.push(E("div", { class: "sec", text: "이곳에서 나는 재료 (노란 줄은 창고에 모자란 재료)" }));
    var kinds = kindsOf(at, t), ids = SRC[at].pick.map(function (id) { return [id, "따기"]; }); kinds.forEach(function (k) { var id = X.MON[k].loot[0].id, o = ids.filter(function (q) { return q[0] === id; })[0]; if (o) { if (o[1] === "따기") o[1] = "따기 · 잡기"; } else ids.push([id, "잡기"]); });
    nodes.push(E("div", { class: "list" }, ids.map(function (q) { return E("div", { class: "list-item" + (need[q[0]] ? " hl" : "") }, [E("span", { class: "tr-n" }, [GB.bart.icon(q[0], 28), document.createTextNode(D.ING[q[0]].name + " (" + (s.stock[q[0]] || 0) + "개 있음)")]), E("b", { text: q[1] })]); })));
    nodes.push(E("div", { class: "sec", text: "만날 몬스터와 약점 속성" }));
    nodes.push(E("div", { class: "list" }, kinds.map(function (k) { var m = X.MON[k], w = X.weakTo(m.elm); return E("div", { class: "list-item" }, [E("span", { class: "tr-n" }, [FX.chip(m.elm, 22), document.createTextNode(m.name)]), E("span", { class: "tr-n" }, w.length ? w.filter(function (e) { return e !== "dark" || m.elm === "dark"; }).map(chip) : [E("span", { text: "상성 없음" })])]); })));
    var can = [], lack = [];
    D.DISHES.forEach(function (d) {
      if (d.late || d.unlock.lab && !(GB.research && GB.research.found(d.id))) return;      // 심야 메뉴는 저녁에 못 팔아요. 아직 못 찾은 숨은 요리도 빼요
      var hunt = Object.keys(d.need).filter(function (id) { return D.ING[id].where; }); if (!hunt.length || !GB.crew.cookHere(d.cook) || (d.unlock.cold && !s.cold) || !hunt.some(function (id) { return from(id, at); }) || hunt.some(function (id) { return !from(id, at) && (s.stock[id] || 0) < d.need[id]; })) return;
      var no = Object.keys(d.need).filter(function (id) { return D.ING[id].market && (s.stock[id] || 0) < d.need[id]; }); if (no.length) lack.push(d.name + "(" + no.map(function (id) { return D.ING[id].name; }).join("·") + ")"); else can.push(d.name);
    });
    if (can.length + lack.length) nodes.push(E("div", { class: "boss-note" + (can.length ? "" : " warn") }, [E("div", { class: "who", text: "지점장" }), E("div", { text: (can.length ? "다녀오시면 저녁에 " + ui.josa(can.join(", "), "을/를") + " 바로 만들 수 있어요." : "창고에 같이 쓸 시장 재료가 없어요.") + (lack.length ? " " + ui.josa(lack.join(", "), "은/는") + " 괄호 안 재료를 시장에서 사 두셔야 해요." : "") })]));
    nodes.push(E("div", { class: "spacer" }));
    nodes.push(E("div", { class: "sticky-bottom" }, [
      ui.button("원정 출발", function () {
        if (H.canJoin("owner")) { ui.toast("지점장이 오늘은 쉬어야 해요"); return; } if (s.cash < A.fuel) { ui.toast("연료비 " + GB.ui.josa(ui.won(A.fuel), "이/가") + " 모자라요"); return; }
        var bring = []; Object.keys(carry).forEach(function (id) { for (var i = 0; i < carry[id]; i++) bring.push(id); }); start(at, party(), bring); carry = {}; GB.sfx.play("ship_fly"); if (GB.camp && GB.camp.plan(party())) GB.camp.next(); else go();
      }, "primary"),
      E("div", { class: "panel-row tr-b" }, [ui.button("연습", function () { practice("hunt"); }, "small"), ui.button("싸우는 법", function () { GB.scenes.battle2.help(); }, "small")])]));
    ui.setPanel(nodes);
  }
  function back() {                           // 하던 원정으로 돌아가는 화면
    var s = S(), e = s.exp, A = P.AREA[e.area], hp = {}; if (e.snap) e.snap.units.forEach(function (u) { if (!u.side) hp[u.uid] = Math.max(0, u.hp); });
    ui.setPanel([ui.title(A.name + " 원정 중"), ui.text(e.snap ? e.snap.turn + "차례까지 했어요. 챙긴 재료는 " + (e.bag.length + e.snap.loot.length) + "개예요. 그 자리에서 이어 가요." : e.old ? "원정이 넓은 맵 한 장으로 바뀌었어요. 가방에 든 재료 " + e.bag.length + "개와 물약은 그대로예요." : "이제 막 도착했어요."),
      E("div", { class: "list" }, e.party.map(function (k) { var m = R.heroStats(k, H.rec(k), NX.on).max, v = k in hp ? hp[k] : e.hp[k], f = E("div", { class: "pbar-fill" + (v / m < 0.35 ? " low" : v / m < 0.6 ? " mid" : "") }); f.style.width = v / m * 100 + "%"; return E("div", { class: "list-item" }, [E("b", { text: X.HERO[k].name + " Lv" + s.party[k].lv }), E("div", { class: "pbar" }, [f]), E("span", { text: v + "/" + m })]); })),
      E("div", { class: "spacer" }), E("div", { class: "sticky-bottom" }, [GB.camp && !e.snap && GB.camp.pending() ? ui.button("스탭밀 이어서 만들기", function () { GB.camp.next(); }, "primary") : null, ui.button(e.snap ? "이어서 하기" : GB.camp && !e.snap && GB.camp.pending() ? "안 먹고 들어가기" : "들어가기", function () { if (GB.camp && !e.snap && GB.camp.pending()) GB.camp.skip(); go(); }, GB.camp && !e.snap && GB.camp.pending() ? "small" : "primary"), e.old && !e.snap ? ui.button("가게로 돌아가기", function () { e.res = { old: true, win: true, loot: [], over: true }; GB.state.save(); show(); }, "small") : null].filter(Boolean))]);
  }

  // 무대: 갈 맵을 통째로 보여 줘요 (미리 불러 두는 셈이라 들어갈 때 빨라요)
  function preview(a, w, h) {
    var e = S().exp, first = !S().trips, q = e ? e : first && a === "pipes" ? { map: P.FIRST.map, flip: false, seed: 77 } : plan(a), k = a + q.map + q.flip + w + "x" + h, r = pv.k === k ? pv : (pv = { k: k, n: 0, t: 0 }), now = Date.now();
    if (r.cv && (r.n >= 7 || now - r.t < 600)) return r.cv; r.t = now;
    var dp = Math.min(2, window.devicePixelRatio || 1), cv = document.createElement("canvas"), c, g = V.g, l = [], mp = M.MAP.filter(function (m) { return m.id === q.map; })[0]; cv.width = w * dp; cv.height = h * dp; c = cv.getContext("2d"); c.scale(dp, dp);
    var Q = R.create({ map: mp, party: [{ key: "owner", rec: {} }], week: 1, seed: q.seed, flip: q.flip, tune: P.tune(a, 1) }); g.mode = "iso"; V.use(Q); V.resize(w, h, { l: 8, r: 8, t: 8, b: 8 }); g.min = 8; V.setW(g.fit); V.bake(dp);
    for (var x = 0; x < Q.W; x++) for (var y = 0; y < Q.H; y++) l.push({ x: x, y: y, d: V.depth(x, y) }); l.sort(function (p, z) { return p.d - z.d; });
    l.forEach(function (o) { V.ground(c, o.x, o.y, 0); });
    l.forEach(function (o) {
      var i = o.x + "," + o.y, p = V.xy(o.x, o.y), C = Q.cover[i], G = Q.gath[i]; V.terrain(c, o.x, o.y, 0, false); if (Q.ter[i] === "grass") { V.grass(c, o.x, o.y, 0, false); V.grass(c, o.x, o.y, 0, true); }
      if (G) { if (!V.put(c, V.gathArt(G), p.x, p.y) && !g.art) V.gath(c, G, p.x, p.y + 2, g.s, 0, 0); }
      else if (C && C.lm) { var n = function (X1, Y1) { return (Q.cover[X1 + "," + Y1] || {}).lm; }; if (!n(o.x - 1, o.y) && !n(o.x, o.y + 1)) { var z = V.xy(o.x + 0.5, o.y - 0.5, R.ht(Q, o)); V.put(c, C.id, z.x, z.y); } }
      else if (C && !V.put(c, V.coverArt(C, Q.theme, o.x, o.y), p.x, p.y) && !g.art) { if (C.gas) V.gas(c, p.x, p.y + 2, g.s, 0, C.gas); else GB.bart.cover(c, C, p.x, p.y - g.s * 0.26, g.s); }
    });
    if (g.art) r.n++; r.cv = cv; return cv;
  }
  scene = {
    title: "", free: true, assetGroup: "hunt", _at: function (v) { if (v) at = v; return at; },
    enter: function () {
      var s = S(), e = s.exp; if (e && e.v !== 2) e = fixOld(e);
      if (e) s.phase = "원정"; else { if (P.AREA[at].day > s.day) at = "pipes"; Object.keys(carry).forEach(function (id) { carry[id] = Math.min(carry[id], GB.state.itemCount(id)); }); MATES.forEach(function (k) { if (H.canJoin(k)) pick[k] = false; }); }
      this.panel(); if (e && e.res) show();
    },
    panel: function () { if (S().exp) back(); else prep(); },
    update: function () { return true; },
    bg: function (c, w, h, t) { var th = M.THEME[S().exp ? S().exp.area : at], gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, th.sky[0]); gr.addColorStop(1, th.sky[1]); c.fillStyle = gr; c.fillRect(0, 0, w, h); GB.drawStars(c, w, h, t, 4); },
    draw: function (c, w, h, t) {
      var e = S().exp, a = e ? e.area : at, ph = Math.round(Math.min(h * 0.66, w * 0.62)), y = (h * 0.8 - ph) / 2 + Math.sin(t * 0.9) * 4; var im = preview(a, Math.round(w * 1.22), Math.round(ph * 1.22)); c.drawImage(im, -w * 0.11, y - ph * 0.11, w * 1.22, ph * 1.22);
      GB.assets.label(c, P.AREA[a].name, w / 2, Math.max(24, y + 4), 22);
      var l = e ? e.party : party(), us = Math.min(h * 0.24, w / 5); l.forEach(function (k, i) { GB.bart.unit(c, { id: X.HERO[k].id, key: k, side: 0 }, w / 2 + (i - (l.length - 1) / 2) * us * 0.95, h * 0.95, us, t + i, { vx: 0, vy: 1 }); });
    },
    tap: function (x, y) {      // 아래에 선 사람을 누르면 상태창
      var h = GB.stage.size().h, w = GB.stage.size().w, l = S().exp ? S().exp.party : party(), us = Math.min(h * 0.24, w / 5);
      l.forEach(function (k, i) { if (Math.abs(x - w / 2 - (i - (l.length - 1) / 2) * us * 0.95) < us * 0.475 && y > h * 0.95 - us && y < h) { GB.sfx.play("tap"); GB.status.open(k); } });
    },
  };
  GB.scenes.hunt = scene;
  H.start = start;
  var st = document.createElement("style"); st.textContent = ".tr-e{display:inline-flex;align-items:center;gap:3px;color:#fff;border-radius:13px;padding:1px 8px 1px 2px;font-size:14px}.tr-a{grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}.tr-a i{font-style:normal}.tr-a .party-card{padding:7px 8px;min-height:54px}.tr-a .party-card b{font-size:15.5px;letter-spacing:-.6px;white-space:nowrap}.tr-a .party-card span{font-size:14px;letter-spacing:-.5px;white-space:nowrap}.short .tr-a{grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}.short .tr-a .party-card{flex-direction:row;justify-content:space-between;align-items:center;padding:2px 8px;min-height:42px}.short .tr-a .party-card b{font-size:15px;letter-spacing:-1px}.short .tr-a i{display:none}.tr-b{flex-wrap:nowrap}.tr-b>.btn.small{flex:1 1 auto;padding-left:3px;padding-right:3px;min-width:0;letter-spacing:-.6px}.tr-p{grid-template-columns:repeat(2,minmax(0,1fr))}.short .tr-p .party-card{padding:7px 8px}.party-card .tr-n{white-space:nowrap;letter-spacing:-.4px}.short .tr-i{flex-wrap:wrap}.short .tr-i .grow{min-width:130px}.short .tr-i .stepper{margin-left:auto}.party-card .tr-s{display:grid;grid-template-columns:auto auto;gap:0 12px;justify-content:start}.tr-s i{font-style:normal;white-space:nowrap}.tr-s u{text-decoration:none;margin-right:5px}.tr-s b,.party-card .tr-s b{font-size:14.5px}.tr-n{display:inline-flex;align-items:center;gap:6px}"; document.head.appendChild(st);
  return { where: where, count: count, news: news, places: places, practice: practice, go: go, show: show, fixOld: fixOld, preview: preview, from: from, kindsOf: kindsOf, SRC: SRC };
})();
