/* 밤 실험 (연구) 규칙 — 무엇을 섞으면 무엇이 나오나, 지점장의 힌트, 저장. 화면은 js/research/scene.js, 손동작은 직접 조리 화면(js/scenes/cook.js)
   사용자가 정한 것 (12-23 기획서): 창고 재료 2~3개 + 조리법 하나 → 손동작을 한 번 직접 → 맞으면 도감, 틀리면 지점장이 먹어 보고 힌트. 하룻밤에 한 번, 심야영업·자기와 셋 중 하나만. 실패해도 재료 일부를 돌려줌
   우리가 정한 것: 숨은 요리 둘의 이름·값·입맛, 특별 요리 둘을 먼저 찾는 길, 3일차부터, 7일째 밤은 쉼, 절반(반올림) 돌려주기, 같은 요리를 세 번 못 찾으면 재료 하나를 콕 집어 주기, 지점장은 그날 밤 피로가 안 풀림
   저장: state.lab = { found: { 요리: 날 }, tries: [{ set, m, day, ok, say }], fails: { 요리: 번 }, named: { 요리: 재료 } }
        state.today.lab = { st: "cook" 만드는 중 | "taste" 맛보기 앞 | "done", set, m, took: { 재료: 별 }, sc, ok, say, back } */
(function () {      // 숨은 요리 둘을 요리표에 (js/data.js 다음에 불러와요). unlock.lab = 찾아야 열려요
  var D = GB.data;
  [{ id: "dish_honey_mushroom", name: "꿀 포자 버섯 구이", tier: 2, need: { ing_spore_mushroom: 2, ing_nebula_honey: 1 }, st: "burner", cook: "any", cost: 24, price: 66, taste: { terran: 2, krag: 0, lumina: 2 }, unlock: { lab: true }, time: 13 },
   { id: "dish_salt_sherbet", name: "소행성 소금 셔벗", tier: 2, need: { ing_ice_crystal: 1, ing_mineral_salt: 1, ing_crystal_fruit: 1 }, st: "cold", cook: "any", cost: 24, price: 68, taste: { terran: 1, krag: 2, lumina: 2 }, unlock: { lab: true, cold: true }, time: 13 },
  ].forEach(function (d) { D.DISHES.push(d); D.DISH[d.id] = d; });
})();
GB.research = (function () {
  var D = GB.data, FROM = 3, J = function (a, b) { return GB.ui.josa(a, b); };
  // 조리법 다섯. art = 조리 화면 그림
  var METHOD = {
    pan:   { name: "팬", way: "굽기", art: "ck_pan", to: "팬에 구워" },
    oven:  { name: "화덕", way: "은근히 굽기", art: "ck_oven_1", to: "화덕에 은근히 구워" },
    pot:   { name: "냄비", way: "끓이기", art: "ck_pot", to: "냄비에 끓여" },
    fryer: { name: "튀김솥", way: "튀기기", art: "ck_fryer", to: "튀김솥에 튀겨" },
    cold:  { name: "냉각대", way: "얼리기", art: "ck_ice_bowl", to: "냉각대에서 얼려" },
  }, MO = Object.keys(METHOD);
  // 재료의 말: taste "○○ 맛은 좋은데", feel "○○ 걸 넣으면"
  var SAY = {
    ing_star_rice: ["고슬고슬한 맛", "든든하게 받쳐 주는"], ing_meat: ["고소한 맛", "씹는 맛이 있는"], ing_oil: ["기름진 맛", "윤기 도는"], ing_ice_crystal: ["시원한 맛", "차갑고 사각한"], ing_nebula_honey: ["달콤한 맛", "달콤한"], ing_crystal_fruit: ["상큼한 맛", "상큼한"], ing_float_egg: ["보들보들한 맛", "보들보들한"], ing_tube_milk: ["부드러운 맛", "부드러운"], ing_star_bean: ["쌉싸름한 맛", "향긋하고 쌉싸름한"],
    ing_pipe_moss: ["쌉싸름한 맛", "쌉싸름한"], ing_spore_mushroom: ["깊은 향", "숲 향이 깊은"], ing_rust_snail: ["쫄깃한 맛", "쫄깃쫄깃한"], ing_pipe_rat_meat: ["진한 고기 맛", "진한 고기 맛이 나는"], ing_gravel_potato: ["포슬포슬한 맛", "포슬포슬한"], ing_mineral_salt: ["짭짤한 맛", "짭짤한"], ing_lava_pepper: ["매콤한 맛", "매콤한"], ing_meteor_crab: ["달큰한 게살 맛", "살이 통통한"], ing_king_crab: ["진한 게살 맛", "살이 통통한"],
  };
  // 찾을 요리 넷. miss = 재료는 맞고 조리법만 틀렸을 때, clue = 노트의 물음표 카드에 적는 말
  var FIND = [
    { id: "dish_honey_mushroom", set: ["ing_spore_mushroom", "ing_nebula_honey"], m: "pan", hidden: true, clue: "숲 향이 깊은 것에 달콤한 것을 발라 노릇하게", yes: "버섯 향에 꿀이 스며서… 이건 제가 다 먹고 싶어요!",
      miss: { pot: "재료는 맞는데 물이 많아요. 팬에 구워 보면 어떨까요?", fryer: "꿀이 기름에 다 녹아 버렸어요. 재료는 맞으니까 팬에 살살 구워 보면 어떨까요?", oven: "꿀이 스미기 전에 말라 버렸어요. 재료는 맞아요. 팬에 구워 보면 어떨까요?", cold: "차가우니까 버섯 향이 잠들어 버렸어요. 재료는 맞으니 따뜻하게, 팬에 구워 봐요." } },
    { id: "dish_salt_sherbet", set: ["ing_ice_crystal", "ing_mineral_salt", "ing_crystal_fruit"], m: "cold", hidden: true, clue: "차갑고, 짭짤하고, 상큼한 것을 함께 얼려서", yes: "짭짤한데 상큼하고, 사각사각 시원해요! 크라그 손님도 좋아하겠어요.",
      miss: { any: "다 녹아서 바닷물이 됐어요. 재료는 딱 좋은데, 끝까지 차갑게 두면 어떨까요?" } },
    { id: "dish_salt_crab", set: ["ing_meteor_crab", "ing_mineral_salt"], m: "oven", clue: "도크네 고향 잔칫상. 통통한 살을 짭짤하게 덮어서", yes: "살이 촉촉하고 짭짤해요. 도크가 말하던 고향 맛이 이거였네요!",
      miss: { pan: "소금 맛은 맞는데 겉만 탔어요. 더 오래 은근히 구워야겠어요.", pot: "소금이 다 풀려서 국이 됐어요. 재료는 맞으니 은근히 구워 보면 어떨까요?", fryer: "소금 껍질이 와르르 떨어졌어요. 재료는 맞아요. 은근히 오래 구워 봐요.", cold: "꽁꽁 얼어서 이가 안 들어가요. 재료는 맞으니 은근히 구워 봐요." } },
    { id: "dish_nebula_ice", set: ["ing_ice_crystal", "ing_nebula_honey", "ing_crystal_fruit"], m: "cold", clue: "오팔이 시로 쓰던 것. 차가운 눈밭에 달콤한 은하와 상큼한 별", yes: "입 안에서 은하가 녹아요… 오팔이 들으면 시를 열 편은 쓰겠어요!",
      miss: { any: "얼음이 다 녹아서 달콤한 물이 됐어요. 재료는 딱 맞으니까 차갑게 해 봐요." } },
  ];
  function S() { return GB.state.get(); }
  function of() { var s = S(); return s.lab = s.lab || { found: {}, tries: [], fails: {}, named: {} }; }
  function found(id) { var l = S().lab; return !!(l && l.found && l.found[id]); }
  function cook(d) { return d.cook !== "any" && !GB.state.hasCook(d.cook) ? GB.data.RACES[d.cook].name + " 요리사" : null; }
  function same(a, b) { return a.length === b.length && a.every(function (q) { return b.indexOf(q) >= 0; }); }
  // 특별 요리는 단골에게서 이미 배웠으면 찾을 것에서 빠져요
  function knows(f) { return found(f.id) || !f.hidden && !(GB.reg && GB.reg.locks(f.id)); }
  function left() { return FIND.filter(function (f) { return !knows(f); }); }

  // ── 오늘 밤에 할 수 있나 ── "" 할 수 있음 · null 이야기할 때가 아님 · 그 밖에는 못 하는 까닭
  function why() {
    var s = S(), t = s.today.lab; if (s.day < FROM || s.today.late || t && t.st === "done") return null;
    if (t) return "";                                  // 하다 만 실험
    if (s.day % 7 === 0) return s.shopStage < 2 ? "오늘은 한 주를 정산하는 날이라 실험은 쉬어요. 오늘 밤 푹 자면 다들 피로가 싹 풀려요." : null;      // 두 번째 가게부터는 심야영업 쪽 안내가 같은 말을 해요
    if (!left().length) return null;
    if (stock().length < 2) return "실험을 하려면 창고에 재료가 두 가지는 있어야 해요.";
    return "";
  }
  function stock() { var s = S(); return Object.keys(D.ING).filter(function (id) { return !D.ING[id].late && (s.stock[id] || 0) > 0; }); }
  function methods() { return MO.filter(function (m) { return m !== "cold" || S().cold; }); }
  function after() { var F = GB.state.RULES.fat, f = GB.crew.cond("owner").fat; return { now: f, lab: Math.min(100, f + F.evening), sleep: Math.max(0, f + F.evening + F.night) }; }      // 내일 아침 지점장 피로: 실험했을 때와 잤을 때
  // 고른 재료로 이미 파는 요리가 있으면
  function already(set) { return D.DISHES.filter(function (d) { return !d.kit && same(Object.keys(d.need), set) && GB.state.unlocked(d); })[0] || null; }
  function tried(set, m) { return of().tries.filter(function (t) { return t.m === m && same(t.set, set); })[0] || null; }

  // ── 맛 보기 ──
  function near(set, m) {            // 제일 비슷한 찾을 요리
    var best = null; left().forEach(function (f, i) {
      var hit = f.set.filter(function (q) { return set.indexOf(q) >= 0; }).length; if (!hit) return;
      var v = hit * 2 - (set.length - hit) - (f.set.length - hit) * 0.5 - (m === f.m ? 0 : 0.5) - (D.DISH[f.id].unlock.cold && !S().cold ? 3 : 0) - i * 0.01; if (!best || v > best.v) best = { f: f, v: v };
    }); return best && best.f;
  }
  function nm(id) { return D.ING[id].name; }
  var STRONG = ["ing_mineral_salt", "ing_nebula_honey", "ing_spore_mushroom", "ing_meteor_crab", "ing_crystal_fruit", "ing_ice_crystal"];
  function judge(set, m) {
    var hit = left().filter(function (f) { return same(f.set, set); })[0]; if (hit && hit.m === m) return { ok: true, id: hit.id, say: hit.yes };
    if (hit) return { ok: false, near: hit.id, say: (hit.miss[m] || hit.miss.any) + (hit.m === "cold" && !S().cold ? " 지금 가게엔 냉각대가 없으니, 큰 가게로 옮기면 꼭 다시 해 봐요." : "") };
    var old = FIND.filter(function (f) { return knows(f) && same(f.set, set) && f.m === m; })[0], sell = old ? D.DISH[old.id] : already(set); if (sell) return { ok: false, say: "이건 " + J(sell.name, "이네요/네요") + "! 이미 아는 맛이에요. 다음엔 재료를 하나 바꿔 봐요." };
    var f = near(set, m); if (!f) return { ok: false, say: "음… 재료끼리 서로 모르는 사이 같은 맛이에요. 향이 또렷한 재료부터 시작해 볼까요? 노트에 적어 둔 힌트도 봐 주세요." };
    var inn = STRONG.filter(function (q) { return f.set.indexOf(q) >= 0 && set.indexOf(q) >= 0; }), miss = f.set.filter(function (q) { return set.indexOf(q) < 0; }), extra = set.filter(function (q) { return f.set.indexOf(q) < 0; }), t = SAY[inn[0]][0], say;
    if (!miss.length) say = "맛이 조금 복잡해요. " + J(nm(extra[0]), "을/를") + " 빼 보면 어떨까요?";
    else if (miss.length === 1 && extra.length === 1) say = J(t, "은/는") + " 좋은데, " + nm(extra[0]) + " 대신 " + SAY[miss[0]][1] + " 걸 넣으면 좋겠어요.";
    else if (miss.length === 1 && !extra.length) say = J(t, "은/는") + " 좋은데 뭔가 하나 모자라요. " + SAY[miss[0]][1] + " 걸 더하면 좋겠어요.";
    else say = nm(inn[0]) + " 말고는 다 겉돌아요. " + J(nm(inn[0]), "이랑/랑") + " " + SAY[miss[0]][1] + " 게 잘 어울릴 것 같아요.";
    if (m !== f.m) say += f.m === "cold" ? " 차갑게 해 봐도 좋겠고요." : m === "cold" ? " 이건 따뜻한 쪽이 낫겠어요." : m === "pot" ? " 물기도 적은 편이 낫겠어요." : "";
    return { ok: false, near: f.id, say: say };
  }

  // ── 재료 쓰고 돌려주기 ──
  function begin(set, m) {
    var s = S(), took = {}; if (set.length < 2 || set.length > 3 || set.some(function (id) { return !(s.stock[id] > 0); }) || methods().indexOf(m) < 0 || why() !== "" || s.today.lab) return false;
    set.forEach(function (id) { var was = GB.state.starsOf(id), n = {}, now; n[id] = 1; GB.state.takeFor({ need: n }); now = GB.state.starsOf(id); took[id] = [3, 2, 1].filter(function (q) { return was[q] > now[q]; })[0] || 2; });
    s.today.lab = { st: "cook", set: set.slice(), m: m, took: took }; s.did.lab = true; GB.state.save(); return true;
  }
  function cooked(sc, plate) { var t = S().today.lab; if (!t || t.st !== "cook") return; t.st = "taste"; t.sc = sc; t.plate = plate || null; GB.state.save(); }
  function taste() {                // 지점장이 먹어 보기. 한 번만 셈하고 결과를 today.lab 에 남겨요
    var s = S(), t = s.today.lab, L = of(); if (!t || t.st === "cook") return null; if (t.st === "done") return t;
    var r = judge(t.set, t.m); t.ok = r.ok; t.say = r.say; t.st = "done"; t.back = {};
    if (r.ok) { t.id = r.id; L.found[r.id] = s.day; if (t.sc === 3) GB.state.addMastery(r.id); }
    else {
      if (r.near) { var f = FIND.filter(function (q) { return q.id === r.near; })[0], n = L.fails[r.near] = (L.fails[r.near] || 0) + 1; if (n >= 3 && !L.named[r.near]) { var pick = f.set.filter(function (q) { return t.set.indexOf(q) < 0; })[0] || f.set[0]; L.named[r.near] = pick; t.name = pick; } }
      // 절반(반올림)은 비싼 것부터 창고로
      t.set.slice().sort(function (a, b) { return D.ING[b].price - D.ING[a].price; }).slice(0, Math.round(t.set.length / 2)).forEach(function (id) { GB.state.addStock(id, 1, t.took[id]); t.back[id] = 1; });
    }
    L.tries.unshift({ set: t.set, m: t.m, day: s.day, ok: r.ok, id: r.id, say: t.say, name: t.name }); L.tries.length = Math.min(L.tries.length, 30); GB.state.save(); return t;
  }

  // ── 손동작: 고른 재료와 조리법으로 짧은 조리 차례 ──
  var BITS = { ing_star_rice: "rice", ing_meat: "meat", ing_float_egg: "egg", ing_crystal_fruit: "fruit", ing_pipe_moss: "moss", ing_spore_mushroom: "mushroom", ing_rust_snail: "snail", ing_pipe_rat_meat: "rat", ing_gravel_potato: "potato", ing_lava_pepper: "pepper", ing_meteor_crab: "meat", ing_king_crab: "meat" };
  var WET = { ing_nebula_honey: "#b06ee8", ing_tube_milk: "#f6f7ff", ing_oil: "#f2d36b", ing_ice_crystal: "#bfe9ff", ing_mineral_salt: "#efe9fb" };
  var PREP = {
    meat: ["chop", "고기 썰기", { ing: "meat", cuts: 3, out: "meat", n: 6, chip: ["#e58a7e", "#ffe6e0"], say: "고기를 톡톡 눌러 썰어요" }], rat: ["chop", "고기 썰기", { ing: "rat", cuts: 2, out: "rat", n: 3, chip: ["#d9857a", "#ffe6e0"], say: "고기를 톡톡 눌러 썰어요" }],
    potato: ["chop", "감자 썰기", { ing: "potato", cuts: 3, out: "potato", n: 8, chip: ["#f0dca0", "#fff4d0"], say: "감자를 톡톡 눌러 썰어요" }], pepper: ["chop", "용암 고추 썰기", { ing: "pepper", cuts: 4, out: "pepper", n: 7, chip: ["#ff5a3a", "#ffd98a"], say: "고추를 톡톡 눌러 썰어요" }],
    fruit: ["chop", "결정 과일 썰기", { ing: "fruit", cuts: 3, ang: 0.35, out: "fruit", n: 4, word: "반짝!", chip: ["#8fe8d2", "#ffffff"], say: "과일을 비스듬한 선대로 썰어요" }], moss: ["scrub", "배관 이끼 씻기", { ing: "moss", out: "moss", n: 7, what: "흙" }],
    mushroom: ["mince", "포자 버섯 다지기", { k: "mushroom", out: "mushroom", n: 7, word: "먹기 좋게!", chip: ["#b9a2d6", "#ffffff"], say: "버섯을 톡톡 눌러 잘라요" }], snail: ["twist", "달팽이 살살 꺼내기", {}],
  };
  function steps(set, m) {
    var solid = set.filter(function (q) { return BITS[q]; }), wet = set.filter(function (q) { return WET[q]; }), crab = solid.filter(function (q) { return /crab/.test(q); })[0], L = [], head = null, i, has = function (q) { return set.indexOf(q) >= 0; }, ks = solid.map(function (q) { return BITS[q]; }).filter(function (k, j, a) { return a.indexOf(k) === j; });
    var c1 = WET[wet[0]] || "#cfe8f5", c2 = WET[wet[1]] || (has("ing_lava_pepper") ? "#e2541e" : has("ing_crystal_fruit") ? "#8fe8d2" : has("ing_spore_mushroom") ? "#b9a2d6" : "#ffe296");
    function prep() { for (i = 0; i < ks.length; i++) if (PREP[ks[i]] && !(crab && ks[i] === "meat")) { head = ks[i]; L.push(PREP[head]); return; } }
    function rest() { return ks.filter(function (k) { return k !== head; }); }
    function mix(o) { L.push(["stir", "재료 섞기", Object.assign({ a: c1, b: c2, laps: 2, say: "재료를 그릇에 넣고 빙글빙글 섞어요" }, o)]); }
    function last(cup) { if (has("ing_nebula_honey")) L.push(["sauce", "성운꿀 늘어뜨리기", { pat: cup ? "spiral" : "swirl", col: "honey", say: "꿀을 물결로 늘어뜨려요", word: "주르륵!" }]); if (has("ing_mineral_salt")) L.push(["dust", "광물 소금 뿌리기", { col: "salt" }]); }
    if (m === "oven") {
      if (crab && has("ing_mineral_salt")) { L.push(["cover", "소금 껍질로 덮기", {}], ["oven", "화덕에 굽기", { rate: 0.85 }], ["crack", "소금 껍질 깨기", {}], ["dish", "접시에 담기", { say: "게를 접시로 옮겨요" }]); return L; }
      prep(); L.push(["knead", "반죽에 감싸기", { n: 3, obj: { k: "bread", c: 0 } }], ["oven", "화덕에 굽기", {}], ["dish", "접시에 담기", { say: "갓 구운 걸 접시로 옮겨요" }]); last(); return L;
    }
    if (m === "cold") {
      if (has("ing_ice_crystal")) { L.push(["freeze", "흔들어 얼리기", { obj: { k: "ice" } }], ["crank", "손잡이 돌려 갈기", {}]); last(true); if (has("ing_crystal_fruit")) L.push(["top", "결정 과일 올리기", { amt: ["fruit"] }]); return L; }
      mix({ obj: { k: "mold" } }); L.push(["freeze", "흔들어 굳히기", {}], ["flick", "틀 두드려 빼기", {}]); last(); return L;
    }
    prep(); if (!ks.length) mix({ out: "mush", n: 3 });
    if (m === "pot") { L.push(["fill", "냄비에 넣기", { to: "pot", add: rest().concat([{ k: "soup", n: 8, col: c1 }]) }], ["boil", "저어 끓여 그릇에 붓기", { bowl: "ck_soup_bowl", col: [c1, c2], broth: c2, rate: 1.3, say: "눌어붙지 않게 빙글빙글 저어요" }]); return L; }
    if (m === "fryer") L.push(["fill", "뜰채에 담기", { to: "basket", add: rest() }], ["fry", "튀겨서 털어 담기", {}]);
    else L.push(["fill", "팬에 넣기", { to: "pan", add: rest() }], ["toss", "팬 흔들어 굽고 긁어 담기", {}]);
    last(); return L;
  }
  function plate(m, set) { return m === "pot" ? "ck_soup_bowl" : m === "cold" && set.indexOf("ing_ice_crystal") >= 0 ? "ck_ice_bowl" : "ck_plate"; }
  function recipe() { var t = S().today.lab; return { name: t.set.map(nm).join(" + "), steps: steps(t.set, t.m).map(function (x) { return { kind: x[0], name: x[1], opt: x[2] || {} }; }), plate: plate(t.m, t.set) }; }

  // ── 다른 화면에 한 줄씩 ──
  function report(T) {
    var t = T.lab; if (!t || t.st !== "done") return null;
    if (t.ok) { var d = D.DISH[t.id], c = cook(d); return "밤 실험에서 " + J(d.name, "을/를") + " 찾았어요! " + (c ? J(c, "이/가") + " 오면 메뉴에 올릴게요." : d.unlock.cold && !S().cold ? "큰 가게로 옮기면 메뉴에 올릴게요." : "내일부터 재료만 있으면 팔 수 있어요."); }
    return "밤 실험은 아직이에요. 그래도 힌트는 실험 노트에 적어 뒀어요." + (GB.crew.tired("owner") ? " 늦게까지 했더니 오늘 피로는 안 풀렸어요." : "");
  }
  return { FIND: FIND, METHOD: METHOD, SAY: SAY, FROM: FROM, of: of, found: found, knows: knows, left: left, why: why, stock: stock, methods: methods, after: after, already: already, tried: tried, judge: judge, BITS: BITS, WET: WET, begin: begin, cooked: cooked, taste: taste, steps: steps, plate: plate, recipe: recipe, report: report, cook: cook, same: same };
})();
