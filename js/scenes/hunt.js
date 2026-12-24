/* 원정 — 나갈 준비, 방 네 개 지나가기(전투·채집·사건·큰 방), 가방, 돌아오기
   진행 상황은 state.exp에 방마다 저장해서, 앱을 닫았다 열어도 그 방 앞부터 이어 해요.
   exp = { area, i:지금 방 번호, rooms:[{kind, mons, seed, big, week}], party:[이름], hp:{이름:체력}, bag:[{id,star}], fell:{}, stars:[] } */
GB.hunt = (function () {
  var BD = GB.bdata, R = GB.rules, D = GB.data;
  function S() { return GB.state.get(); }
  function rec(k) { return GB.crew.rec(k); }                 // 레벨·특기 + 입은 장비
  function area() { return BD.AREA[S().exp ? S().exp.area : "pipes"]; }
  function canJoin(k) {              // 나리는 고용 전에도 같이 가요. 쓰러진 사람은 다음 날 쉬어요
    var s = S();
    if (s.rest[k] >= s.day) return "오늘은 쉬는 날";
    if (k === "nari" || k === "owner" || s.staff[k].hired) return "";
    return "아직 직원이 아니에요";
  }
  function rooms(area) {
    var A = BD.AREA[area], w = GB.state.week(), sm = R.shuffle(A.small[w - 1].slice(), Math.random), s = S();
    function mons(list) { return list.map(function (k) { return { k: k, elite: w >= 2 && Math.random() < 0.1 }; }); }
    var x = Math.random(), mid = !s.tips.gather || x < 0.35 ? "gather" : x < 0.6 ? "event" : "battle";
    function room(kind, o) { return Object.assign({ kind: kind, seed: Math.floor(Math.random() * 1e9), week: w }, o); }
    return [room("battle", { mons: mons(sm[0]) }), mid === "battle" ? room("battle", { mons: mons(sm[2]) }) : room(mid, { ev: Math.floor(Math.random() * 3) }), room("battle", { mons: mons(sm[1]) }), room("battle", { mons: mons(A.big[w - 1]), big: true })];
  }
  function start(area, party, items) {
    var s = S(), hp = {}, A = BD.AREA[area], carry = [];
    if (A.fuel) { GB.state.addCash(-A.fuel); s.today.fuel += A.fuel; }
    (items || []).forEach(function (id) { var st = GB.state.takeItem(id); if (st) carry.push({ id: id, star: st }); });
    GB.crew.tripStart(party); if (area === "belt") s.did.belt = true;
    party.forEach(function (k) { hp[k] = R.heroStats(k, rec(k)).max; });
    s.exp = { area: area, day: s.day, i: 0, rooms: rooms(area), party: party, hp: hp, bag: [], fell: {}, stars: [], wait: null, items: carry };
    s.today.dayAction = "원정"; s.phase = "원정";
    if (party.indexOf("nari") >= 0 && !s.staff.nari.hired) s.today.nariHelped = true;
    GB.state.save();
  }
  function starStr(n) { return "★".repeat(n); }
  function group(list) {             // [{id, star}] → "배관쥐 고기 ★★ ×3"
    var m = {}; list.forEach(function (l) { var k = l.id + "|" + l.star; m[k] = (m[k] || 0) + 1; });
    return Object.keys(m).sort(function (a, b) { return b.split("|")[1] - a.split("|")[1]; }).map(function (k) { var a = k.split("|"); return { id: a[0], star: +a[1], n: m[k], name: D.ING[a[0]].name }; });
  }
  function rows(list) { return group(list).map(function (g) { return GB.ui.el("div", { class: "list-item" + (g.star === 3 ? " hl" : "") }, [GB.ui.el("span", { text: g.name + (g.n > 1 ? " ×" + g.n : "") }), GB.ui.el("b", { class: "stars", text: starStr(g.star) })]); }); }

  function room4() { return GB.state.bagSize() - (S().exp.items || []).length; }        // 물약이 한 칸씩 차지해요
  // 가방에 넣기. 넘치면 무엇을 두고 올지 골라요 (덜 좋은 것부터 골라져 있음)
  function pack(loot, done) {
    var e = S().exp, all = e.bag.concat(loot), size = room4();
    if (all.length <= size) { e.bag = all; e.wait = null; GB.state.save(); done(); return; }
    var over = all.length - size, need = need0(), idx = all.map(function (_, i) { return i; }).sort(function (a, b) { return all[a].star - all[b].star || (need[all[b].id] ? 1 : 0) - (need[all[a].id] ? 1 : 0) || b - a; });
    var drop = {}; idx.slice(0, over).forEach(function (i) { drop[i] = true; });
    var ui = GB.ui, grid = ui.el("div", { class: "bag-grid" }), head = ui.el("div", { class: "b-text" }), ok;
    function paint() {
      var n = Object.keys(drop).length; grid.innerHTML = "";
      head.textContent = "재료를 " + size + "칸 넣을 수 있어요" + (size < GB.state.bagSize() ? "(물약·도구가 " + (GB.state.bagSize() - size) + "칸)" : "") + ". 두고 갈 재료 " + over + "개를 골라요. (" + n + "개 고름)";
      all.forEach(function (l, i) { var c = ui.el("button", { type: "button", class: "bag-cell" + (drop[i] ? " drop" : "") }, [ui.el("b", { text: D.ING[l.id].name }), ui.el("span", { class: "stars", text: drop[i] ? "두고 가요" : starStr(l.star) })]); c.addEventListener("click", function () { if (drop[i]) delete drop[i]; else drop[i] = true; GB.sfx.play("tap"); paint(); }); grid.appendChild(c); });
      if (ok) { if (n === over) ok.removeAttribute("disabled"); else ok.setAttribute("disabled", ""); }
    }
    ok = ui.button("이대로 챙기기", function () { box.close(); e.bag = all.filter(function (_, i) { return !drop[i]; }); e.wait = null; GB.state.save(); done(); }, "primary");
    paint();
    var box = ui.balloon({ title: "가방이 가득 찼어요", content: ui.el("div", { class: "b-col" }, [head, ui.el("div", { class: "b-scroll" }, [grid]), ok]), buttons: [], closable: false });
  }
  // 오늘 모자란 사냥 재료 (배운 요리에 드는데 창고에 2개 미만)
  function need0(where) {
    var s = S(), n = {}, W = where || (s.exp ? s.exp.area : "pipes"), inBag = {};
    if (s.exp) s.exp.bag.forEach(function (l) { inBag[l.id] = (inBag[l.id] || 0) + 1; });
    Object.keys(D.ING).forEach(function (id) { if (GB.hunt.from(id, W) && (s.stock[id] || 0) + (inBag[id] || 0) < 2) n[id] = true; });
    return n;
  }

  // 가방을 창고로 옮기고 원정 끝
  function bank() {
    var s = S(), e = s.exp; if (!e) return [];
    var got = e.bag.slice();
    got.forEach(function (l) { GB.state.addStock(l.id, 1, l.star); s.today.loot.push(l.id); });
    Object.keys(e.fell).forEach(function (k) { if (k !== "owner") s.rest[k] = s.day + 1; });
    (e.items || []).forEach(function (q) { GB.state.addItem(q.id, q.star); });          // 안 쓴 물약은 선반으로
    s.exp = null; GB.state.save();
    return got;
  }

  function roomKey(room) { return S().exp.area + "/" + (room.big ? "big" : "small"); }
  function battle(room) {
    var s = S(), e = s.exp;
    GB.go("battle", { room: room, area: e.area, items: e.items || [], canAuto: s.roomStars[roomKey(room)] >= 3, party: e.party.map(function (k) { return { key: k, rec: rec(k), hp: Math.max(1, e.hp[k]) }; }), onEnd: function (res) { after(room, res); } });
  }
  function after(room, res) {
    var s = S(), e = s.exp, ui = GB.ui;
    if (res.items) e.items = res.items;
    if (res.retreat) { home("retreat"); return; }
    if (res.smoke) {                 // 연막탄: 이 방만 건너뛰어요
      e.party.forEach(function (k) { e.hp[k] = Math.max(1, res.hp[k]); if (res.hp[k] <= 0) e.fell[k] = 1; }); e.stars[e.i] = 0; e.i++; e.wait = null; GB.state.save();
      ui.balloon({ title: "연기 속으로 빠져나왔어요", text: "이 방 재료는 못 얻었지만 가방은 그대로예요.", closable: false, buttons: [{ label: "계속 가기", cls: "primary", onClick: next }] }); return;
    }
    if (!res.win) {                  // 모두 쓰러지면 재료 하나만
      e.party.forEach(function (k) { e.fell[k] = 1; }); GB.crew.tire("owner", GB.state.RULES.fat.fell);
      var all = e.bag.concat(res.loot);
      if (!all.length) { e.bag = []; home("lose"); return; }
      var opts = group(all);
      var box = ui.balloon({ title: "모두 쓰러졌어요", closable: false, buttons: [], content: ui.el("div", { class: "b-col" }, [ui.text("죽지는 않아요. 가방에서 재료 하나만 골라 들고 돌아가요."), ui.el("div", { class: "b-scroll" }, opts.map(function (g) { return ui.button(g.name + " " + starStr(g.star), function () { box.close(); e.bag = [{ id: g.id, star: g.star }]; home("lose"); }, "small"); }))]) });
      return;
    }
    var heal = e.party.some(function (k) { return BD.HERO[k].race === "lumina"; }) ? GB.state.RULES.roomHealLumina : GB.state.RULES.roomHeal, ups = [];
    e.party.forEach(function (k) {
      var old = R.heroStats(k, rec(k)).max, hp = res.hp[k];
      if (hp <= 0) e.fell[k] = 1;
      hp += Math.round((old - hp) * heal);
      if (GB.state.gainXp(k, res.xp)) { var nw = R.heroStats(k, rec(k)).max; hp += nw - old; ups.push(BD.HERO[k].name + " 레벨 " + rec(k).lv); }
      e.hp[k] = hp;
    });
    var rk = roomKey(room), first3 = res.stars >= 3 && !(s.roomStars[rk] >= 3) && !res.auto;
    if (!res.auto) s.roomStars[rk] = Math.max(s.roomStars[rk] || 0, res.stars);
    e.stars[e.i] = res.stars; e.i++; e.wait = res.loot;
    GB.state.save();                 // 방이 끝나면 바로 저장 (가방에 넣기 전에 닫아도 다시 열면 이어서 넣어요)
    var body = [ui.el("div", { class: "result-stars", text: starStr(res.stars) + "☆".repeat(3 - res.stars) }), ui.text((res.ko ? "쓰러진 동료가 있었어요 · " : "아무도 안 쓰러졌어요 · ") + res.turns + "차례 · 경험치 +" + res.xp)];
    if (ups.length) body.push(ui.el("div", { class: "list-item total", text: "🎉 " + ups.join(", ") + "!" }));
    if (first3) body.push(ui.text("별 3개! 이제 " + (room.big ? "큰 방" : "작은 방") + "에서 '자동'을 쓸 수 있어요. 자동은 재료 ★이 하나 낮아요."));
    body = body.concat(rows(res.loot));
    if (!res.loot.length) body.push(ui.text("얻은 재료가 없어요."));
    ui.balloon({ title: room.big ? "큰 방을 이겼어요!" : "방을 이겼어요!", closable: false, content: ui.el("div", { class: "b-scroll" }, body), buttons: [{ label: "가방에 넣기", cls: "primary", onClick: function () { pack(res.loot, function () { traits(next); }); } }] });
  }
  function next() { if (S().exp.i >= S().exp.rooms.length) home("done"); else GB.go("hunt"); }

  // 레벨 3·6·10 특기 고르기
  function traits(done) {
    var p = GB.state.pendingTraits().filter(function (t) { return !S().exp || S().exp.party.indexOf(t.k) >= 0; })[0], ui = GB.ui;
    if (!p) { done(); return; }
    var h = BD.HERO[p.k], K = BD.SKILL[h.extra];
    function pick(v) { return function () { box.close(); S().party[p.k].traits[p.lv] = v; GB.state.save(); GB.sfx.play("perfect"); traits(done); }; }
    var box = ui.balloon({ title: h.name + " 레벨 " + p.lv + " · 특기 고르기", closable: false, buttons: [], content: ui.el("div", { class: "b-col" }, [
      ui.choice("⚔", "원정 쪽", p.lv === 3 ? "새 기술 '" + K.name + "' — " + K.text : "체력 +15, 공격 +2", pick("war")),
      ui.choice("🍳", "요리 쪽", "가게에서 요리와 걸음이 15% 빨라져요", pick("shop")),
      ui.text("한 번 고르면 바꿀 수 없어요.")]) });
  }

  function home(how, title) {
    var s = S(), e = s.exp, fell = Object.keys(e.fell).filter(function (k) { return k !== "owner"; }), done = e.i, got = bank(), ui = GB.ui;
    var t = { done: "원정 성공! 끝까지 다녀왔어요", retreat: "무사히 돌아왔어요", lose: "겨우 돌아왔어요" }[how], body = rows(got);
    if (!body.length) body.push(ui.text("가져온 재료가 없어요."));
    else body.unshift(ui.text("창고에 재료 " + got.length + "개를 넣었어요."));
    var ds = GB.state.menu().map(function (m) { return D.DISH[m.dish]; }).filter(function (d) { return Object.keys(d.need).some(function (id) { return got.some(function (l) { return l.id === id; }); }); });
    if (ds.length) body.push(ui.text("이 재료로 만드는 요리: " + ds.map(function (d) { return d.name + (GB.state.servings(d) ? "" : " (다른 재료 모자람)"); }).join(", ")));
    if (s.today.nariHelped) body.push(ui.text("나리는 저녁에 한 그릇 대접받기로 했어요."));
    if (fell.length) body.push(ui.text("쓰러졌던 " + ui.josa(fell.map(function (k) { return BD.HERO[k].name; }).join("·"), "은/는") + " 내일 하루 쉬어요."));
    var go = function () { GB.go("shop"); };
    ui.balloon({ title: title || t, closable: false, content: ui.el("div", { class: "b-scroll" }, body), buttons: [{ label: "저녁 영업 준비하기", cls: "primary", onClick: go }] });
  }
  return { from: function (id, a) { return D.ING[id].where === BD.AREA[a].name; }, start: start, bank: bank, pack: pack, battle: battle, after: after, next: next, home: home, traits: traits, canJoin: canJoin, need: need0, rec: rec, room4: room4, group: group, rows: rows, starStr: starStr };
})();

/* 원정 화면: 나가기 전 준비 + 방과 방 사이 */
GB.scenes.hunt = (function () {
  var BD = GB.bdata, D = GB.data, pick = null, where = null, carry = {};
  var ICON = { battle: "⚔", gather: "🌿", event: "❓" }, NAME = { battle: "전투", gather: "채집", event: "무슨 일이" };
  var EVENTS = [
    { t: "다친 우주 여행자", d: "배관 옆에 여행자가 주저앉아 있어요. 배가 고프대요.", a: [
      { l: "재료 하나 나눠 주기", can: function (e) { return e.bag.length > 0; }, no: "가방이 비어서 나눠 줄 게 없어요", f: function (e) { var w = e.bag.map(function (l, i) { return { l: l, i: i }; }).sort(function (a, b) { return a.l.star - b.l.star; })[0]; e.bag.splice(w.i, 1); GB.state.addCash(30); return D.ING[w.l.id].name + " 하나를 나눠 줬어요. 여행자가 고맙다며 ₵30을 쥐여 줬어요."; } },
      { l: "길만 알려 주기", f: function () { return "출구를 알려 줬어요. 여행자가 손을 흔들어요."; } }] },
    { t: "수상한 상자", d: "먼지 쌓인 상자가 있어요. 안에서 달그락 소리가 나요.", a: [
      { l: "열어 보기", f: function (e) { if (Math.random() < 0.65) return { text: "성운꿀 두 병이 들어 있었어요!", loot: [{ id: "ing_nebula_honey", star: 2 }, { id: "ing_nebula_honey", star: 2 }] }; hurt(e, 8); return "앗, 뜨거운 증기! 모두 체력이 8 줄었어요."; } },
      { l: "그냥 두기", f: function () { return "건드리지 않고 지나갔어요."; } }] },
    { t: "새는 배관", d: "배관에서 물이 새요. 이끼가 잔뜩 자라 있어요.", a: [
      { l: "잠그고 이끼 뜯기", f: function (e) { hurt(e, 5); return { text: "젖어서 모두 체력이 5 줄었지만, 이끼를 셋 뜯었어요.", loot: [0, 1, 2].map(function () { return { id: "ing_pipe_moss", star: 2 }; }) }; } },
      { l: "옆에서 쉬어 가기", f: function (e) { e.party.forEach(function (k) { var m = GB.rules.heroStats(k, GB.hunt.rec(k)).max; e.hp[k] = Math.min(m, e.hp[k] + 12); }); return "따뜻한 배관 옆에서 쉬었어요. 모두 체력 +12."; } }] },
  ];
  var BELT = [
    { t: "길 잃은 광부", d: "크라그 광부가 바위에 앉아 있어요. 배에서 꼬르륵 소리가 나요.", a: [
      { l: "재료 하나 나눠 주기", can: function (e) { return e.bag.length > 0; }, no: "가방이 비어서 나눠 줄 게 없어요", f: function (e) { var w = e.bag.map(function (l, i) { return { l: l, i: i }; }).sort(function (a, b) { return a.l.star - b.l.star; })[0], s = GB.state.get(); e.bag.splice(w.i, 1); GB.state.addCash(40); s.rep.krag = Math.min(100, s.rep.krag + 2); return D.ING[w.l.id].name + " 하나를 나눠 줬어요. 광부가 ₵40을 쥐여 주고 동료들에게 가게 이야기를 해 주겠대요. 크라그 평판 +2."; } },
      { l: "정거장 쪽을 알려 주기", f: function () { return "저 멀리 불빛을 가리켰어요. 광부가 고개를 끄덕여요."; } }] },
    { t: "떠다니는 보급 상자", d: "누가 잃어버린 보급 상자가 둥둥 떠 있어요. 옆에 금이 가 있어요.", a: [
      { l: "끌어와서 열기", f: function (e) { if (Math.random() < 0.65) return { text: "결정 과일 두 개가 들어 있었어요!", loot: [{ id: "ing_crystal_fruit", star: 2 }, { id: "ing_crystal_fruit", star: 2 }] }; hurt(e, 8); return "펑! 산소통이 터졌어요. 모두 체력이 8 줄었어요."; } },
      { l: "그냥 두기", f: function () { return "건드리지 않고 지나갔어요."; } }] },
    { t: "작은 운석 소나기", d: "자갈만 한 운석이 쏟아져요. 그 사이에 광물 소금이 반짝여요.", a: [
      { l: "뛰어들어 줍기", f: function (e) { hurt(e, 6); return { text: "콩콩 맞아서 모두 체력이 6 줄었지만, 광물 소금을 셋 주웠어요.", loot: [0, 1, 2].map(function () { return { id: "ing_mineral_salt", star: 2 }; }) }; } },
      { l: "큰 바위 뒤에서 쉬기", f: function (e) { e.party.forEach(function (k) { var m = GB.rules.heroStats(k, GB.hunt.rec(k)).max; e.hp[k] = Math.min(m, e.hp[k] + 12); }); return "바위 뒤에서 숨을 돌렸어요. 모두 체력 +12."; } }] },
  ];
  function evOf(e, room) { var L = e.area === "belt" ? BELT : EVENTS; return L[room.ev % L.length]; }
  function hurt(e, n) { e.party.forEach(function (k) { e.hp[k] = Math.max(1, e.hp[k] - n); }); }

  function runEvent(room) {
    var ui = GB.ui, e = GB.state.get().exp, ev = evOf(e, room);
    var box = ui.balloon({ title: ev.t, closable: false, buttons: [], content: ui.el("div", { class: "b-col" }, [ui.text(ev.d)].concat(ev.a.map(function (a, i) {
      var ok = !a.can || a.can(e), x = ui.button(ok ? a.l : a.no, function () {
        box.close(); var r = a.f(e); if (typeof r === "string") r = { text: r }; e.i++; e.wait = r.loot || null; GB.state.save(); GB.layout.refreshHud();
        ui.balloon({ title: ev.t, text: r.text, closable: false, buttons: [{ label: "좋아요", cls: "primary", onClick: function () { GB.hunt.pack(r.loot || [], function () { GB.hunt.next(); }); } }] });
      }, i ? "" : "primary"); if (!ok) x.setAttribute("disabled", ""); return x; }))) });
  }

  // 가방 보기. 방과 방 사이에서는 회복약·도시락을 바로 먹을 수 있어요
  function bagBox() {
    var ui = GB.ui, e = GB.state.get().exp, box, it = (e.items || []);
    var hurtOne = function () { return e.party.map(function (k) { return { k: k, lack: GB.rules.heroStats(k, GB.hunt.rec(k)).max - e.hp[k] }; }).sort(function (a, b) { return b.lack - a.lack; })[0]; };
    box = ui.balloon({ title: "가방", content: ui.el("div", { class: "b-scroll" }, (e.bag.length ? GB.hunt.rows(e.bag) : [ui.text("재료는 아직 없어요.")]).concat(it.map(function (q, i) {
      var I = BD.ITEM[q.id], w = hurtOne(), can = I.heal >= 40 && w.lack > 0;
      return ui.el("div", { class: "list-item" }, [GB.bart.icon(q.id, 34), ui.el("span", { class: "grow", text: I.name + " " + "★".repeat(q.star) }), can ? ui.button(BD.HERO[w.k].name + " 먹이기", function () { e.hp[w.k] += Math.min(w.lack, Math.round(I.heal * BD.QUAL[q.star])); it.splice(i, 1); GB.state.save(); GB.sfx.play("heal"); box.close(); scene.panel(); }, "small") : null]);
    }))), buttons: [{ label: "닫기" }] });
  }
  // 가져갈 물약·도구 (하나에 가방 한 칸)
  function itemPick() {
    var ui = GB.ui, ids = Object.keys(BD.ITEM).filter(function (id) { return GB.state.itemCount(id) > 0; }), n = ids.reduce(function (a, id) { return a + (carry[id] || 0); }, 0), size = GB.state.bagSize();
    if (!ids.length) return [];
    return [ui.el("div", { class: "sec", text: "가져갈 물약·도구 (가방 " + size + "칸 중 " + n + "칸)" }), ui.el("div", { class: "list" }, ids.map(function (id) {
      var have = GB.state.itemCount(id), v = carry[id] || 0, set = function (d) { return function () { var q = v + d; if (q < 0 || q > have) return; if (d > 0 && n >= 6) { ui.toast("재료 넣을 자리도 남겨요. 여섯 개까지예요"); return; } carry[id] = q; GB.sfx.play("tap"); var p = document.getElementById("panel"), y = p.scrollTop; scene.panel(); p.scrollTop = y; }; };
      return ui.el("div", { class: "list-item" }, [GB.bart.icon(id, 38), ui.el("span", { class: "grow" }, [ui.el("b", { text: BD.ITEM[id].name }), ui.el("div", { text: BD.ITEM[id].text })]), ui.el("span", { class: "stepper" }, [ui.button("−", set(-1), "small"), ui.el("span", { class: "step-val", text: v + "/" + have }), ui.button("+", set(1), "small")])]);
    }))];
  }

  var scene = {
    title: "", free: true, assetGroup: "hunt",
    _carry: function () { return carry; }, _where: function (v) { if (v) where = v; return where; },
    _events: EVENTS, _belt: BELT,
    enter: function () {
      var s = GB.state.get(), e = s.exp;
      if (e) s.phase = "원정";
      else { if (!where || BD.AREA[where].day > s.day) where = "pipes"; Object.keys(carry).forEach(function (id) { carry[id] = Math.min(carry[id], GB.state.itemCount(id)); }); pick = pick || { nari: true }; Object.keys(BD.HERO).forEach(function (k) { if (GB.hunt.canJoin(k)) pick[k] = false; }); }
      this.panel();
      var on = function () { GB.hunt.traits(function () { if (e.i >= e.rooms.length) GB.hunt.home("done"); }); };
      if (e) { if (e.wait) GB.hunt.pack(e.wait, on); else on(); }
    },
    panel: function () { if (GB.state.get().exp) this.route(); else this.prep(); },
    prep: function () {
      var ui = GB.ui, s = GB.state.get(), A = BD.AREA[where], need = GB.hunt.need(where), w = GB.state.week(), nodes = [ui.title("원정 나갈 준비")];
      nodes.push(ui.el("div", { class: "area2" }, ["pipes", "belt"].map(function (k) {
        var Q = BD.AREA[k], shut = Q.day > s.day, b = ui.el("button", { type: "button", class: "party-card" + (k === where ? " on" : "") + (shut ? " off" : "") }, [ui.el("b", { text: Q.name }), ui.el("span", { text: shut ? Q.day + "일차에 열려요" : Q.fuel ? "연료비 " + ui.won(Q.fuel) : "연료비 없음" })]);
        b.addEventListener("click", function () { if (shut) { ui.toast("도크가 우주선을 고치는 중이에요. " + Q.day + "일차에 열려요"); return; } where = k; GB.sfx.play("tap"); scene.panel(); GB.stage.requestDraw(); }); return b;
      })));
      nodes.push(ui.text(A.desc + " 방 네 개를 지나고, 저녁 영업 전에 돌아와요."));
      nodes.push(ui.el("div", { class: "sec", text: "같이 갈 사람 (지점장 + 2명까지)" }));
      var grid = ui.el("div", { class: "party-grid" });
      ["owner", "nari", "rock", "ciel"].forEach(function (k) {
        var h = BD.HERO[k], no = GB.hunt.canJoin(k), on = k === "owner" || pick[k], st = GB.rules.heroStats(k, GB.hunt.rec(k)), c0 = GB.crew.cond(k);
        if (no && k !== "nari" && k !== "owner" && !s.staff[k].hired) return;
        var c = ui.el("button", { type: "button", class: "party-card" + (on ? " on" : "") + (no ? " off" : "") }, [ui.el("b", { text: h.name + " Lv" + s.party[k].lv }), ui.el("span", { text: no || "체력 " + st.max + " · 공격 " + st.atk + (k === "owner" || s.staff[k].hired ? " · 피로 " + c0.fat : "") }), ui.el("span", { text: st.skills.map(function (id) { return BD.SKILL[id].icon; }).join(" ") + " " + { terran: "지휘", krag: "막기", lumina: "치유" }[h.race] })]);
        c.addEventListener("click", function () {
          if (k === "owner" || no) { ui.toast(no || "지점장은 꼭 가요"); return; }
          if (!pick[k] && ["nari", "rock", "ciel"].filter(function (x) { return pick[x]; }).length >= 2) { ui.toast("동료는 두 명까지예요"); return; }
          pick[k] = !pick[k]; GB.sfx.play("tap"); scene.panel();
        });
        grid.appendChild(c);
      });
      nodes.push(grid);
      if (pick.nari && !s.staff.nari.hired) nodes.push(ui.text("나리는 아직 직원이 아니지만 따라와요. 돈 대신 오늘 저녁 한 그릇을 대접해요."));
      nodes = nodes.concat(itemPick());
      nodes.push(ui.el("div", { class: "sec", text: "만날 몬스터와 재료 (노란 줄은 창고에 모자란 재료)" }));
      var kinds = {}; A.small[w - 1].concat([A.big[w - 1]]).forEach(function (r) { r.forEach(function (m) { kinds[m] = 1; }); });
      nodes.push(ui.el("div", { class: "list" }, Object.keys(kinds).map(function (m) { var M = BD.MON[m], id = M.loot[0].id; return ui.el("div", { class: "list-item" + (need[id] ? " hl" : "") }, [ui.el("span", { text: M.name + " · 약점 " + BD.EL[M.weak].icon + BD.EL[M.weak].name }), ui.el("b", { text: D.ING[id].name + " (" + (s.stock[id] || 0) + "개 있음)" })]); })));
      // 잡아 온 재료로 저녁에 만들려면 시장 재료도 있어야 해요 (낮에는 한 가지만 하니까 미리 알려 줌)
      var can = [], lack = [];
      D.DISHES.forEach(function (d) {
        if (!GB.crew.cookHere(d.cook) || (d.unlock.cold && !s.cold) || !Object.keys(d.need).some(function (id) { return D.ING[id].where; }) || Object.keys(d.need).some(function (id) { return D.ING[id].where && D.ING[id].where !== A.name; })) return;
        var no = Object.keys(d.need).filter(function (id) { return D.ING[id].market && (s.stock[id] || 0) < d.need[id]; });
        if (no.length) lack.push(d.name + "(" + no.map(function (id) { return D.ING[id].name; }).join("·") + ")"); else can.push(d.name);
      });
      nodes.push(ui.el("div", { class: "boss-note" + (can.length ? "" : " warn") }, [ui.el("div", { class: "who", text: "지점장" }), ui.el("div", { text: (can.length ? "잡아 오시면 저녁에 " + ui.josa(can.join(", "), "을/를") + " 바로 만들 수 있어요." : "창고에 같이 쓸 시장 재료가 없어요.") + (lack.length ? " " + ui.josa(lack.join(", "), "은/는") + " 괄호 안 재료를 시장에서 사 두셔야 해요." : "") })]));
      nodes.push(ui.el("div", { class: "spacer" }));
      nodes.push(ui.el("div", { class: "sticky-bottom" }, [
        ui.button("원정 출발", function () {
          if (GB.hunt.canJoin("owner")) { ui.toast("지점장이 오늘은 쉬어야 해요"); return; }
          if (s.cash < A.fuel) { ui.toast("연료비 " + ui.won(A.fuel) + "이 모자라요"); return; }
          var bring = []; Object.keys(carry).forEach(function (id) { for (var i = 0; i < carry[id]; i++) bring.push(id); });
          GB.hunt.start(where, ["owner"].concat(["nari", "rock", "ciel"].filter(function (k) { return pick[k]; })), bring); GB.go("hunt");
        }, "primary"),
        ui.row([ui.button("뒤로", function () { GB.go("day"); }, "small"), ui.button("연습 한 판", function () { GB.go("battle", { practice: true, back: "hunt" }); }, "small"), ui.button("싸우는 법", function () { GB.scenes.battle.help(); }, "small")]),
      ]));
      ui.setPanel(nodes);
    },
    route: function () {   // 방과 방 사이
      var ui = GB.ui, s = GB.state.get(), e = s.exp, room = e.rooms[e.i], nodes = [];
      if (!room) { ui.setPanel([ui.title("원정 끝")]); return; }
      nodes.push(ui.title((e.i + 1) + "번째 방" + (room.big ? " · 큰 방" : "") + " · " + NAME[room.kind]));
      if (room.kind === "battle") {
        var cnt = {}; room.mons.forEach(function (m) { var k = m.k + (m.elite ? "!" : ""); cnt[k] = (cnt[k] || 0) + 1; });
        var need = GB.hunt.need();
        nodes.push(ui.el("div", { class: "list" }, Object.keys(cnt).map(function (k) { var M = BD.MON[k.replace("!", "")]; return ui.el("div", { class: "list-item" + (need[M.loot[0].id] ? " hl" : "") }, [ui.el("span", { text: (k.slice(-1) === "!" ? "✨강한 " : "") + M.name + (cnt[k] > 1 ? " ×" + cnt[k] : "") }), ui.el("b", { text: D.ING[M.loot[0].id].name })]); })));
      } else nodes.push(ui.text( room.kind === "gather" ? (e.area === "belt" ? "광물 소금이 박힌 바위가 있어요. 톡톡 두드려 캐요." : "이끼와 버섯이 자란 방이에요. 문질러서 따요.") : "안에서 무슨 소리가 나요."));
      nodes.push(ui.el("div", { class: "list" }, e.party.map(function (k) { var st = GB.rules.heroStats(k, GB.hunt.rec(k)), f = ui.el("div", { class: "pbar-fill" + (e.hp[k] / st.max < 0.35 ? " low" : e.hp[k] / st.max < 0.6 ? " mid" : "") }); f.style.width = e.hp[k] / st.max * 100 + "%"; return ui.el("div", { class: "list-item" }, [ui.el("b", { text: BD.HERO[k].name + " Lv" + s.party[k].lv }), ui.el("div", { class: "pbar" }, [f]), ui.el("span", { text: e.hp[k] + "/" + st.max })]); })));
      nodes.push(ui.el("div", { class: "spacer" }));
      nodes.push(ui.el("div", { class: "sticky-bottom" }, [
        ui.button(room.kind === "battle" ? "들어가서 싸우기" : "들어가 보기", function () { if (room.kind === "battle") GB.hunt.battle(room); else if (room.kind === "gather") GB.go("gather"); else runEvent(room); }, "primary"),
        ui.row([ui.button("가방 " + (e.bag.length + (e.items || []).length) + "/" + GB.state.bagSize(), bagBox, "small"),
          ui.button("가게로 돌아가기", function () { ui.confirm("여기서 돌아갈까요?", "가방에 든 재료 " + e.bag.length + "개를 들고 가게로 돌아가요.", "돌아가기", function () { GB.hunt.home("retreat"); }); }, "small")]),
      ]));
      ui.setPanel(nodes);
    },
    update: function () { return true; },
    bg: function (ctx, w, h, t) {
      var e = GB.state.get().exp, A = GB.assets, belt = (e ? e.area : where) === "belt", bgid = belt ? "bg_asteroid" : "bg_pipes";
      if (A.load(bgid).ok) { GB.sart.cover(ctx, A.load(bgid).img, 0, 0, w, h); ctx.fillStyle = "rgba(20,18,48,.42)"; ctx.fillRect(0, 0, w, h); } else if (belt) { GB.sart.space(ctx, 0, 0, w, h, t); rocks(ctx, w, h, t); } else { ctx.fillStyle = "#1c1a38"; ctx.fillRect(0, 0, w, h); GB.drawStars(ctx, w, h, t, 5); }
    },
    draw: function (ctx, w, h, t) {
      var s = GB.state.get(), e = s.exp, A = GB.assets, n = 4, vert = h > w * 1.1, belt = (e ? e.area : where) === "belt";
      var pts = [], sz = Math.min(vert ? h / 6.2 : w / 6, vert ? w / 3 : h / 3);
      for (var i = 0; i < n; i++) { var f = (i + 0.5) / n; pts.push(vert ? { x: w / 2 + (i % 2 ? 1 : -1) * w * 0.17, y: h * (0.9 - f * 0.84) } : { x: w * (0.06 + f * 0.88), y: h * 0.56 + (i % 2 ? -1 : 1) * h * 0.1 }); }
      ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
      (belt ? [["rgba(255,226,160,.22)", 0.2], ["rgba(255,226,160,.75)", 0.05]] : [["#231a33", 0.36], ["#c07a4a", 0.28], ["rgba(255,226,190,.5)", 0.06]]).forEach(function (l) { ctx.beginPath(); pts.forEach(function (p, i) { if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }); ctx.strokeStyle = l[0]; ctx.lineWidth = sz * l[1]; ctx.stroke(); });
      pts.forEach(function (p, i) {
        var now = e && e.i === i, done = e && e.i > i, big = i === n - 1, r = sz * (big ? 0.5 : 0.42) * (now ? 1 + Math.sin(t * 4) * 0.03 : 1), room = e && e.rooms[i];
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fillStyle = done ? "#3f6b58" : now ? "#f39a4c" : "#3b3566"; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = now ? "#fff2cf" : "#231a33"; ctx.stroke();
        ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#fff"; ctx.font = GB.font(r * 0.8);
        ctx.fillText(done ? "✓" : room ? (big ? "👑" : belt && room.kind === "gather" ? "⛏" : ICON[room.kind]) : big ? "👑" : "?", p.x, p.y);
        A.label(ctx, big ? "큰 방" : room ? NAME[room.kind] : (i + 1) + "번째 방", p.x, p.y + r + 14, 15);
        if (done && e.stars[i]) A.label(ctx, "★".repeat(e.stars[i]), p.x, p.y - r - 12, 15);
      });
      ctx.restore();
      var party = e ? e.party : ["owner"].concat(["nari", "rock", "ciel"].filter(function (k) { return pick && pick[k]; })), at = pts[e ? Math.min(3, e.i) : 0], us = sz * 0.62;
      party.forEach(function (k, i) {
        var x = at.x + (i - (party.length - 1) / 2) * us * 0.85, y = at.y + sz * 0.1;
        if (vert) { x = at.x < w / 2 ? at.x + sz * 0.75 + i * us * 0.8 : at.x - sz * 0.75 - i * us * 0.8; y = at.y + sz * 0.25; } else y = at.y - sz * 0.62;
        GB.bart.unit(ctx, { id: BD.HERO[k].id, key: k, side: 0 }, x, y, us, t + i, { vx: 0, vy: 1 });
      });
    },
  };
  // 소행성대 배경: 천천히 떠다니는 바위
  function rocks(c, w, h, t) {
    for (var i = 0; i < 9; i++) { var r = Math.min(w, h) * (0.035 + (i * 37 % 10) / 130), x = ((i * 0.137 + t * 0.004 * (1 + i % 3)) % 1.1 - 0.05) * w, y = (((i * 0.311) % 1) * 0.92 + 0.04) * h; c.save(); c.translate(x, y); c.rotate(i + t * 0.08 * (i % 2 ? 1 : -1)); GB.sart.ell(c, 0, 0, r * 1.2, r, i % 3 ? "#7d7389" : "#92868f", 2.5, "#231a33"); GB.sart.ell(c, r * 0.35, -r * 0.2, r * 0.25, r * 0.18, "rgba(40,30,55,.35)"); GB.sart.ell(c, -r * 0.4, r * 0.25, r * 0.18, r * 0.13, "rgba(40,30,55,.35)"); c.restore(); }
  }
  scene._rocks = rocks;
  return scene;
})();

/* 채집 방 — 배관구역은 이끼·버섯을 문질러 따고, 소행성대는 바위를 톡톡 두드려 소금을 캐요 (15초, 모두 따면 하나가 ★3) */
GB.scenes.gather = (function () {
  var st = null, SEC = 15;
  function place(w, h) { st.items.forEach(function (m) { m.x = w * m.u; m.y = h * m.v; }); st.r = Math.min(w, h) * 0.13; }
  function finish() {
    if (st.done) return; st.done = true;
    var got = st.items.filter(function (m) { return m.p >= 1; }), all = got.length === st.items.length, loot = got.map(function (m, i) { return { id: m.id, star: all && i === 0 ? 3 : 2 }; }), s = GB.state.get(), ui = GB.ui;
    var glove = s.exp.party.some(function (k) { var x = GB.crew.gearOf(k).x; return x && GB.bdata.GEAR[x.id].pick; }); if (glove && loot.length) loot.push({ id: loot[0].id, star: 2 });
    s.exp.i++; s.exp.wait = loot; s.tips.gather = true; GB.state.save(); GB.sfx.play(all ? "perfect" : "good");
    ui.balloon({ title: all ? "모두 땄어요!" : got.length + "개 땄어요", closable: false, content: ui.el("div", { class: "b-scroll" }, (all ? [ui.text(st.tap ? "서두른 덕에 하나는 아주 깨끗해요." : "서두른 덕에 하나는 아주 싱싱해요.")] : []).concat(glove && loot.length ? [ui.text("수확 장갑 덕에 하나 더 챙겼어요.")] : []).concat(GB.hunt.rows(loot))), buttons: [{ label: "가방에 넣기", cls: "primary", onClick: function () { GB.hunt.pack(loot, function () { GB.hunt.next(); }); } }] });
  }
  var scene = {
    title: "", free: true, assetGroup: "hunt",
    _debug: { st: function () { return st; } },
    enter: function () {
      var pos = GB.rules.shuffle([[0.2, 0.3], [0.52, 0.22], [0.8, 0.34], [0.3, 0.68], [0.68, 0.72]], Math.random), A = GB.bdata.AREA[GB.state.get().exp ? GB.state.get().exp.area : "pipes"], ids = A.gather;
      st = { tap: !!A.tapGather, t: SEC, go: false, done: false, puffs: [], items: pos.map(function (p, i) { return { u: p[0], v: p[1], id: ids[i % 2], p: 0, wob: 0 }; }) };
      this.panel();
    },
    leave: function () { st = null; },
    panel: function () { if (!st) return; var ui = GB.ui; ui.setPanel([ui.title(st.tap ? "광물 소금 캐기" : "이끼와 버섯 따기"), ui.text((st.tap ? "바위를 빠르게 톡톡 두드리면 깨지면서 소금과 감자가 나와요." : "덩이 위를 손가락으로 쓱쓱 문지르면 떨어져요.") + " 15초 안에 다섯 개를 모두 따면 하나가 ★★★이에요."), ui.el("div", { class: "spacer" }), ui.button("그만 따고 나가기", finish, "small")]); },
    resize: function (w, h) { if (st) place(w, h); },
    update: function (dt) {
      if (!st) return false;
      if (st.go && !st.done) { st.t -= dt; if (st.t <= 0) { st.t = 0; finish(); } }
      st.items.forEach(function (m) { m.wob = Math.max(0, m.wob - dt * 4); if (m.p >= 1) m.fly = Math.min(1, (m.fly || 0) + dt * 2); });
      st.puffs.forEach(function (p) { p.t += dt * 2; p.x += p.vx * dt; p.y += p.vy * dt; }); st.puffs = st.puffs.filter(function (p) { return p.t < 1; });
      return true;
    },
    bg: function (ctx, w, h, t) {
      if (!st) return; var A = GB.assets, id = st.tap ? "bg_asteroid" : "bg_pipes";
      if (A.load(id).ok) { GB.sart.cover(ctx, A.load(id).img, 0, 0, w, h); ctx.fillStyle = "rgba(20,18,48,.35)"; ctx.fillRect(0, 0, w, h); return; }
      if (st.tap) { GB.sart.space(ctx, 0, 0, w, h, t); GB.scenes.hunt._rocks(ctx, w, h, t); return; }
      ctx.fillStyle = "#1c1a38"; ctx.fillRect(0, 0, w, h);
      for (var i = 0; i < 4; i++) { var y = h * (0.16 + i * 0.24); ctx.fillStyle = "#231a33"; ctx.fillRect(0, y - 4, w, h * 0.12 + 8); ctx.fillStyle = "#b36f45"; ctx.fillRect(0, y, w, h * 0.12); ctx.fillStyle = "rgba(255,226,190,.35)"; ctx.fillRect(0, y + h * 0.02, w, h * 0.02); }
    },
    draw: function (ctx, w, h, t) {
      if (!st) return;
      var A = GB.assets;
      st.items.forEach(function (m) {
        if (m.fly >= 1) return;
        ctx.save(); ctx.globalAlpha = 1 - (m.fly || 0);
        var x = m.x + Math.sin(t * 40) * m.wob * 4, y = m.y - (m.fly || 0) * 60, s = st.r * 2;
        if (st.tap && !m.fly) { GB.bart.cover(ctx, { kind: "half", id: "cover_rock_small", hp: 30 - m.p * 28 }, x, y, s * 1.2); GB.bart.ing(ctx, m.id, x + s * 0.12, y - s * 0.05, s * 0.4); }
        else [[-0.3, 0.12, 0.75], [0.32, 0.1, 0.7], [0, -0.12, 1]].forEach(function (d) { GB.bart.ing(ctx, m.id, x + d[0] * s, y + d[1] * s, s * d[2] * 0.8); });
        if (m.p > 0 && m.p < 1) { ctx.beginPath(); ctx.arc(m.x, m.y, st.r * 1.15, -Math.PI / 2, -Math.PI / 2 + m.p * Math.PI * 2); ctx.lineWidth = 8; ctx.strokeStyle = "#ffe08a"; ctx.stroke(); }
        ctx.restore();
      });
      st.puffs.forEach(function (p) { ctx.globalAlpha = 1 - p.t; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, 7); ctx.fill(); }); ctx.globalAlpha = 1;
      A.label(ctx, st.go ? "남은 시간 " + Math.ceil(st.t) + "초 · " + st.items.filter(function (m) { return m.p >= 1; }).length + "/5" : (st.tap ? "두드리기" : "문지르기") + " 시작하면 시간이 가요", w / 2, h - 24, 18);
    },
    pointer: function (ty, x, y) {
      if (!st || st.done) return;
      if (ty === "down") st.last = { x: x, y: y };
      if (ty === "down" && st.tap) {
        var hit = st.items.filter(function (m) { return m.p < 1 && Math.hypot(x - m.x, y - m.y) < st.r * 1.35; })[0];
        if (hit) { st.go = true; hit.p = Math.min(1, hit.p + 0.17); hit.wob = 1; GB.sfx.play(hit.p >= 1 ? "crack" : "tap"); for (var q = 0; q < 4; q++) st.puffs.push({ x: x, y: y, vx: (Math.random() - 0.5) * 160, vy: -Math.random() * 120, t: 0, c: GB.bart.INGCOL[hit.id] }); if (navigator.vibrate) navigator.vibrate(8); if (st.items.every(function (m) { return m.p >= 1; })) setTimeout(function () { if (st) finish(); }, 450); }
        return;
      }
      if (ty === "move" && st.last && !st.tap) {
        var d = Math.hypot(x - st.last.x, y - st.last.y); st.last = { x: x, y: y };
        st.items.forEach(function (m) {
          if (m.p >= 1 || Math.hypot(x - m.x, y - m.y) > st.r * 1.15) return;
          st.go = true; m.p = Math.min(1, m.p + d / (st.r * 11)); m.wob = 1; GB.sfx.play("scrub");
          if (Math.random() < 0.5) st.puffs.push({ x: x, y: y, vx: (Math.random() - 0.5) * 120, vy: -Math.random() * 100, t: 0, c: GB.bart.INGCOL[m.id] });
          if (m.p >= 1) { GB.sfx.play("pop"); if (navigator.vibrate) navigator.vibrate(12); if (st.items.every(function (q) { return q.p >= 1; })) setTimeout(function () { if (st) finish(); }, 450); }
        });
      }
      if (ty === "up") st.last = null;
    },
  };
  return scene;
})();
