/* 원정 캠핑 스탭밀 (0.8.53 본편) — 원정지에 내려서 그 땅에서 캠핑 장비로 밥이나 모카포트 커피를 직접 만들어 다 같이 먹어요
   - 고르는 곳: 원정 준비 화면(js/battle2/trip.js prep)의 '출발 전 스탭밀' 칸. 밥만 · 커피만 · 둘 다 · 안 먹기
   - 흐름: [원정 출발] → 도착 → 직접 조리 화면을 캠핑 그림으로(js/scenes/cook.js 의 camp, art.js CAMP, kit.js floor) → 커피(js/camp/moka.js) → 다 같이 먹기 → 맵으로
   - 재료는 같이 가는 사람 수만큼(최대 3인분). 다 만든 순간 창고에서 빠져요. 그만두면 안 빠져요
   - 효과는 그날 원정 내내(js/battle2/rules.js eat). 기획서 '1장 요리 21가지의 효과' 표의 아침 식사 효과 그대로
   저장: s.exp.meal = { dish, coffee, n, stage: "food" | "coffee" | "eat" | "done" | "skip", sc, csc } */
GB.camp = (function () {
  var D = GB.data;
  function S() { return GB.state.get(); }
  // ── 우리가 정한 것(사용자가 고른 것 아님): 별에 따른 세기, 커피 효과, 원두 값, 캠핑에서 못 하는 동작 ──
  var RULE = { star: { 1: 0.4, 2: 0.7, 3: 1 }, onOffFrom: 2, beanPerCup: 1, maxN: 3 };
  // 버너 하나와 롤 테이블로 안 되는 동작이 든 요리는 캠핑 메뉴에서 빼요 (오븐, 튀김, 냉각대, 얼음 기계, 솜사탕 기계, 찜통, 뒷줄 작은 화구)
  var NO = { oven: 1, fry: 1, freeze: 1, crank: 1, cloud: 1, lid: 1, collect: 1, simmer: 1 };
  /* 아침 식사 효과 (기획서 표). hp 체력 / atkP 공격 % / def 방어 / regen 차례마다 회복 / ap1 첫 차례 행동력 / ki 기력 / mvT 처음 3차례 걸음 +1 / mv 걸음
     noSleep 졸림 안 걸림(이 게임엔 독이 없어서 졸림만) / hit 명중 / cover 엄폐 뒤에서 덜 맞음 / bag 가방 칸 / watch 경계 사격 감점 없음 / crit 치명타 / water 물(얼음) 기술 % */
  var FX = {
    dish_star_riceball: { hp: 10, t: "체력 +10" }, dish_float_friedrice: { hp: 15, t: "체력 +15" }, dish_tube_soup: { regen: 3, t: "차례마다 체력 3 회복" },
    dish_zero_g_omelet: { ap1: 1, t: "첫 차례 행동력 +1" }, dish_nebula_toast: { ki: 1, t: "기력 1칸 찬 채로 시작" }, dish_station_set: { hp: 20, t: "체력 +20" },
    dish_gravity_noodle: { mvT: 3, t: "처음 3차례 걸음 +1" }, dish_moss_bibimbap: { noSleep: 1, t: "졸림에 안 걸림" }, dish_pebble_croquette: { def: 1, t: "방어 +1" },
    dish_comet_dumpling: { hit: 0.05, t: "명중 +5%" }, dish_snail_butter: { def: 2, t: "방어 +2" }, dish_pipe_skewer: { atkP: 0.05, t: "공격 +5%" },
    dish_pebble_fry: { cover: 0.05, t: "엄폐 뒤에서 맞을 확률 −5%" }, dish_geode_bread: { bag: 2, t: "가방 +2칸" }, dish_lava_stew: { atkP: 0.10, t: "공격 +10%" },
    dish_salt_crab: { def: 3, t: "방어 +3" }, dish_moon_jelly: { mv: 1, t: "걸음 +1" }, dish_cloud_candy: { watch: 1, t: "경계 사격 명중 감점 없음" },
    dish_crystal_tart: { crit: 0.05, t: "치명타 확률 +5%" }, dish_nebula_ice: { water: 0.2, t: "얼음(물) 기술 +20%" }, dish_king_crab_steam: { hp: 30, def: 2, t: "체력 +30, 방어 +2" },
    dish_honey_mushroom: { hp: 12, t: "체력 +12" }, dish_salt_sherbet: { water: 0.1, t: "얼음(물) 기술 +10%" },      // 숨은 요리 둘은 표에 없어서 우리가 정함
    camp_coffee: { hit: 0.10, dodge: 0.10, noSleep: 1, rest: 0.5, t: "명중 +10%, 회피 +10%, 졸림에 안 걸림, 원정 피로 절반" },      // 사용자 12-26: 명중·회피를 더 높이고 전투 피로는 반만. 숫자(+10%)는 우리가 정함
  };
  var COFFEE = { id: "camp_coffee", name: "모카포트 커피", bean: "ing_star_bean" };
  var ON = { noSleep: 1, watch: 1 };          // 켜지고 꺼지는 효과는 ★2부터

  function recipe(id) { return GB.cookRecipes.dishes[id]; }
  function campable(id) { var r = recipe(id); return !!r && !r.some(function (x) { return NO[x[0]]; }); }
  function count(party) { return Math.min(RULE.maxN, (party || []).length || 1); }
  // 지금 캠핑에서 만들 수 있는 요리 (배운 요리 중 버너 하나로 되는 것). n 인분 재료가 있는지도
  function menu(n) {
    return GB.state.menu().map(function (m) { return D.DISH[m.dish]; }).filter(function (d) { return d && !d.late && campable(d.id) && FX[d.id]; })
      .map(function (d) { var st = {}; Object.keys(d.need).forEach(function (k) { st[k] = S().stock[k] || 0; }); return { d: d, ok: GB.state.servings(d) >= n, fx: FX[d.id] }; });
  }
  function beans() { return S().stock[COFFEE.bean] || 0; }
  function coffeeOk(n) { return beans() >= n * RULE.beanPerCup; }

  // ── 준비 화면에서 고른 것 (원정을 떠나기 전이라 저장에 안 넣고 화면에만) ──
  var pick = { mode: "none", dish: null };
  function choice() { return pick; }
  function set(mode, dish) { pick.mode = mode; if (dish !== undefined) pick.dish = dish; }
  // 출발할 때: 고른 것이 아직 가능하면 저장에 넣어요
  function plan(party) {
    var e = S().exp, n = count(party), m = pick.mode, wantFood = m === "food" || m === "both", wantCof = m === "coffee" || m === "both";
    if (wantFood && !(pick.dish && menu(n).some(function (q) { return q.d.id === pick.dish && q.ok; }))) wantFood = false;
    if (wantCof && !coffeeOk(n)) wantCof = false;
    if (!e || (!wantFood && !wantCof)) return false;
    e.meal = { dish: wantFood ? pick.dish : null, coffee: wantCof, n: n, stage: wantFood ? "food" : "coffee", sc: 0, csc: 0 }; GB.state.save(); return true;
  }
  function meal() { var e = S().exp; return e && e.meal || null; }
  function pending() { var m = meal(); return !!m && /^(food|coffee|eat)$/.test(m.stage); }

  // ── 진행 ──
  function ground() { var e = S().exp; return e ? e.area : "pipes"; }
  function next() {
    var m = meal(); if (!m) { GB.trip.go(); return; }
    if (m.stage === "food") { GB.go("cook", { dish: m.dish, camp: { area: ground(), n: m.n, what: "food" } }); return; }
    if (m.stage === "coffee") { GB.go("cook", { dish: COFFEE.id, name: COFFEE.name, camp: { area: ground(), n: m.n, what: "coffee" } }); return; }
    if (m.stage === "eat") { eat(); return; }
    GB.trip.go();
  }
  // 조리 화면에서 다 만들었을 때 (sc = 별). 재료를 이때 써요
  function cooked(what, sc) {
    var m = meal(); if (!m) return;
    if (what === "food") { var d = D.DISH[m.dish]; for (var i = 0; i < m.n; i++) if (GB.state.servings(d) > 0) GB.state.takeFor(d); m.sc = sc; m.stage = m.coffee ? "coffee" : "eat"; }
    else { GB.state.get().stock[COFFEE.bean] = Math.max(0, beans() - m.n * RULE.beanPerCup); m.csc = sc; m.stage = "eat"; rested(); }
    GB.state.save();
  }
  // 커피를 마신 일행: 원정 출발 때 쌓인 피로를 절반 돌려줘요 (15 → 7). 한 원정에 한 번
  function rested() { var e = S().exp, m = meal(); if (!e || !m || m.rested) return; m.rested = true; var back = Math.ceil(GB.state.RULES.fat.trip * FX.camp_coffee.rest); (e.party || []).forEach(function (k) { if (k === "owner" || S().staff[k] && S().staff[k].hired) GB.crew.tire(k, -back); }); }
  function coffee() { var m = meal(); return !!(m && m.coffee && m.csc); }      // 오늘 원정에서 커피를 마셨나
  function skip() { var m = meal(); if (m) { m.stage = "skip"; GB.state.save(); } }

  // 같이 먹은 효과 하나로 모으기 (전투에 넘겨요)
  function scaled(f, sc) {
    var k = RULE.star[sc] || 0.7, o = {};
    Object.keys(f).forEach(function (key) {
      if (key === "t") return; var v = f[key]; if (key === "rest") { o[key] = v; return; }      // 커피의 피로 절반은 별과 상관없이
      if (ON[key]) { if (sc >= RULE.onOffFrom) o[key] = 1; return; }
      if (key === "mvT" || key === "mv" || key === "ap1" || key === "ki" || key === "bag") { o[key] = sc >= 2 ? v : 0; if (key === "mvT" && sc < 3 && sc >= 2) o[key] = Math.max(1, v - 1); return; }      // 칸·차례로 세는 것은 ★2부터, ★2면 처음 2차례
      o[key] = typeof v === "number" && v < 1 ? Math.round(v * k * 1000) / 1000 : Math.max(1, Math.round(v * k));
    });
    return o;
  }
  function add(a, b) { Object.keys(b).forEach(function (k) { if (!b[k]) return; a[k] = ON[k] ? 1 : (a[k] || 0) + b[k]; }); return a; }
  function fx() {
    var m = meal(); if (!m || m.stage !== "done") return null; var o = {};
    if (m.dish && m.sc) add(o, scaled(FX[m.dish], m.sc)); if (m.coffee && m.csc) add(o, scaled(FX.camp_coffee, m.csc));
    return Object.keys(o).length ? o : null;
  }
  function bag() { var f = fx(); return f && f.bag || 0; }
  // 효과를 사람이 읽는 말로 (별에 따라 줄어든 값)
  function words(f) {
    if (!f) return []; var l = [];
    if (f.hp) l.push("체력 +" + f.hp); if (f.atkP) l.push("공격 +" + Math.round(f.atkP * 100) + "%"); if (f.def) l.push("방어 +" + f.def); if (f.regen) l.push("차례마다 체력 " + f.regen + " 회복");
    if (f.ap1) l.push("첫 차례 행동력 +" + f.ap1); if (f.ki) l.push("기력 " + f.ki + "칸 찬 채로"); if (f.mvT) l.push("처음 " + f.mvT + "차례 걸음 +1"); if (f.mv) l.push("걸음 +" + f.mv);
    if (f.noSleep) l.push("졸림에 안 걸림"); if (f.hit) l.push("명중 +" + Math.round(f.hit * 100) + "%"); if (f.dodge) l.push("회피 +" + Math.round(f.dodge * 100) + "%"); if (f.rest) l.push("원정 피로 절반"); if (f.cover) l.push("엄폐 뒤에서 덜 맞음 " + Math.round(f.cover * 100) + "%"); if (f.bag) l.push("가방 +" + f.bag + "칸");
    if (f.watch) l.push("경계 사격 감점 없음"); if (f.crit) l.push("치명타 +" + Math.round(f.crit * 100) + "%"); if (f.water) l.push("얼음 기술 +" + Math.round(f.water * 100) + "%");
    return l;
  }

  // ── 다 같이 먹기: 둘러앉아 먹고 효과를 보여 준 뒤 맵으로 ──
  function eat() {
    var m = meal(), e = S().exp, ui = GB.ui, E = ui.el, X = GB.b2dex; if (!m || !e) { GB.trip.go(); return; }
    m.stage = "done"; GB.state.save(); GB.sfx.play("dish");
    var names = e.party.map(function (k) { return X.HERO[k].name; }), what = [m.dish && m.sc ? D.DISH[m.dish].name : null, m.coffee && m.csc ? COFFEE.name : null].filter(Boolean).join("과 ");
    var faces = E("div", { class: "cm-faces" }, e.party.map(function (k, i) { return E("div", { class: "cm-face" }, [GB.bart.icon("", 54, k), E("b", { text: ["냠냠", "후루룩", "맛있다!"][i % 3] })]); }));
    var f = fx(), kids = [faces, ui.text(ui.josa(names.join("·"), "이/가") + " 둘러앉아 " + ui.josa(what, "을/를") + " 먹었어요.")];
    if (f) kids.push(E("div", { class: "list" }, words(f).map(function (w) { return E("div", { class: "list-item hl" }, [E("span", { text: w }), E("b", { text: "오늘 원정 내내" })]); })));
    else kids.push(ui.text("배는 든든한데, 별이 낮아서 특별한 효과는 없어요."));
    ui.balloon({ title: "다 같이 잘 먹었어요", closable: false, content: E("div", { class: "b-col" }, kids), buttons: [{ label: "맵으로 들어가기", cls: "primary", onClick: function () { GB.trip.go(); } }] });
  }

  // 준비 화면의 '출발 전 스탭밀' 칸
  function prepRows(party, repaint) {
    var ui = GB.ui, E = ui.el, n = count(party), list = menu(n), p = pick, rows = [];
    if (p.dish && !list.some(function (q) { return q.d.id === p.dish && q.ok; })) p.dish = null;
    if (!p.dish) { var first = list.filter(function (q) { return q.ok; })[0]; if (first) p.dish = first.d.id; }
    rows.push(E("div", { class: "sec", text: "출발 전 스탭밀 (도착하면 캠핑 장비로 직접 만들어 " + n + "명이 같이 먹어요)" }));
    rows.push(ui.segmented([{ label: "안 먹기", value: "none" }, { label: "밥만", value: "food" }, { label: "커피만", value: "coffee" }, { label: "밥과 커피", value: "both" }], p.mode, function (v) { p.mode = v; GB.sfx.play("tap"); repaint(); }));
    if (p.mode === "food" || p.mode === "both") {
      if (!list.length) rows.push(ui.text("캠핑에서 만들 수 있는 요리가 아직 없어요. 버너 하나로 되는 요리만 돼요."));
      rows.push(E("div", { class: "list cm-list" }, list.map(function (q) {
        var r = E("button", { type: "button", class: "list-item who-row" + (q.d.id === p.dish ? " hl" : "") + (q.ok ? "" : " off") }, [cv(q.d.id), E("span", { class: "grow" }, [E("b", { text: q.d.name }), E("div", { text: q.fx.t + (q.ok ? "" : " · 재료 " + n + "인분이 모자라요") })])]);
        r.addEventListener("click", function () { if (!q.ok) { ui.toast(q.d.name + " 재료가 " + n + "인분 있어야 해요"); return; } p.dish = q.d.id; GB.sfx.play("tap"); repaint(); }); return r;
      })));
    }
    if (p.mode === "coffee" || p.mode === "both") {
      var ok = coffeeOk(n); rows.push(E("div", { class: "list" }, [E("div", { class: "list-item" + (ok ? " hl" : " off") }, [GB.bart.icon ? icon(COFFEE.bean) : null, E("span", { class: "grow" }, [E("b", { text: "모카포트 커피 " + n + "잔" }), E("div", { text: FX.camp_coffee.t + " · 원두 " + n + "잔 몫 (창고에 " + beans() + "잔)" + (ok ? "" : " · 시장에서 한 봉지 ₵" + GB.data.ING[COFFEE.bean].price + "에 12잔") })])].filter(Boolean))]));
    }
    if (p.mode !== "none") rows.push(E("div", { class: "small-text", text: "별이 낮으면 효과가 줄어요(★3 그대로, ★2 70%, ★1 40%). 재료는 다 만들었을 때 빠져요." }));
    return rows;
  }
  function cv(id) { var c = GB.ui.el("canvas", { width: 84, height: 84, class: "cm-pic" }); try { GB.assets.draw(c.getContext("2d"), id, 42, 42, 80, 80, { fit: true, showId: false, shape: "round" }); } catch (e) {} return c; }
  function icon(id) { var c = GB.ui.el("canvas", { width: 84, height: 84, class: "cm-pic" }), go = function () { var x = c.getContext("2d"); x.clearRect(0, 0, 84, 84); GB.bart.ing(x, id, 42, 42, 74); }; go(); GB.assets.when && GB.assets.when(id, go); return c; }

  var st = document.createElement("style"); st.textContent = ".cm-faces{display:flex;justify-content:center;gap:16px;margin:4px 0 8px}.cm-face{display:flex;flex-direction:column;align-items:center;gap:2px}.cm-face b{color:#fff;background:#6b3f2a;border-radius:12px;padding:1px 10px;font-size:15px}.cm-pic{width:42px;height:42px;flex:0 0 42px}.cm-list .off,.list-item.off{opacity:.55}"; document.head.appendChild(st);
  return { RULE: RULE, FX: FX, COFFEE: COFFEE, campable: campable, menu: menu, count: count, choice: choice, set: set, plan: plan, meal: meal, pending: pending, next: next, cooked: cooked, skip: skip, fx: fx, bag: bag, words: words, scaled: scaled, prepRows: prepRows, eat: eat, beans: beans, coffee: coffee };
})();
