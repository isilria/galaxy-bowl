/* 재료의 양과 손님 부탁 — 무엇을 얼마나 넣을 수 있는지, 넣은 양이 맛과 만족도를 어떻게 바꾸는지
   양은 네 단계: 0 안 넣음 · 1 적게 · 2 보통 · 3 많이. 부탁 = { k: 재료, lv: 0·1·3 }
   - 부탁이 없으면 정량(보통의 한가운데)이 제일 좋아요. 덜 넣거나 더 넣으면 손맛 별과 만족도가 같이 내려가요
   - 한 줌(h 조각)씩 n번이면 보통. lo~hi번이 보통, 그보다 적으면 적게, 많으면 많이, max번까지 */
GB.cookAmt = (function () {
  var C = { n: 4, lo: 3, hi: 5, max: 8 };
  function u(h, o) { var q = { h: h }, k; for (k in C) q[k] = C[k]; for (k in o || {}) q[k] = o[k]; return q; }
  var UNIT = {
    rice: u(10), leek: u(4), egg: u(3), moss: u(2), pepper: u(2), potato: u(2), meat: u(1), fruit: u(1, { hi: 4, max: 6 }),
    steak: u(1, { n: 2, lo: 2, hi: 2, max: 3 }), butter: u(1, { n: 2, lo: 2, hi: 2, max: 4 }), topmeat: u(1, { n: 3, lo: 2, hi: 3, max: 5 }), topmoss: u(1, { n: 3, lo: 2, hi: 3, max: 5 }),
    dust: u(1, { n: 14, lo: 8, hi: 20, max: 32 }),
    kelp: u(1, { n: 3, lo: 2, hi: 3, max: 5 }), tsalt: u(1, { n: 3, lo: 2, hi: 3, max: 5 }), acid: u(1, { n: 3, lo: 2, hi: 3, max: 5 }), pollen: u(1, { n: 3, lo: 2, hi: 3, max: 5 }), qhoney: u(1, { n: 3, lo: 2, hi: 3, max: 5 }),      // 2장
  };
  // 이름, 많이 넣었을 때의 맛, 좋아하는·싫어하는 종족
  var ING = {
    rice: ["밥", "든든한 맛", "terran", ""], plum: ["매실", "새콤한 맛", "lumina", ""], leek: ["파", "향긋한 맛", "", "lumina"], egg: ["달걀", "부드러운 맛", "terran", ""], cream: ["크림", "부드러운 맛", "lumina terran", "krag"], ketchup: ["케첩", "새콤달콤한 맛", "terran", ""],
    honey: ["꿀", "달콤한 맛", "lumina", "krag"], steak: ["고기", "고소한 맛", "terran krag", ""], topmeat: ["고기", "고소한 맛", "terran krag", ""], meat: ["고기", "고소한 맛", "terran krag", ""], topmoss: ["이끼", "쌉싸름한 맛", "krag", "lumina"], moss: ["이끼", "쌉싸름한 맛", "krag", "lumina"],
    pepper: ["고추", "매콤한 맛", "krag", "lumina"], potato: ["감자", "포슬한 맛", "krag", ""], sauce: ["소스", "짭짤한 맛", "krag", "lumina"], butter: ["버터", "고소한 맛", "terran", ""], herb: ["허브", "향긋한 맛", "terran lumina", ""], chili: ["고춧가루", "매콤한 맛", "krag", "lumina"],
    salt: ["소금", "짭짤한 맛", "krag", "lumina"], gem: ["결정 가루", "바삭한 맛", "krag lumina", ""], sugar: ["설탕", "달콤한 맛", "lumina", "krag"], fruit: ["과일", "상큼한 맛", "lumina", ""],
    kelp: ["다시마", "바다 향", "maren", ""], tsalt: ["소금", "짭짤한 맛", "krag", "lumina"], acid: ["산성 열매", "새콤한 맛", "vespa", "lumina"], pollen: ["꽃가루", "포근한 단맛", "vespa lumina", ""], qhoney: ["여왕벌 꿀", "진한 꿀맛", "vespa lumina", "krag"],
  };
  // 요리마다 손님이 부탁할 수 있는 것 (조리 차례 recipes.js의 amt와 짝)
  var DISH = {
    dish_star_riceball: ["rice", "plum"], dish_float_friedrice: ["egg", "leek", "rice"], dish_tube_soup: ["cream"], dish_zero_g_omelet: ["ketchup"], dish_nebula_toast: ["honey"], dish_station_set: ["steak"],
    dish_gravity_noodle: ["topmeat", "topmoss"], dish_moss_bibimbap: ["pepper", "moss", "rice"], dish_pebble_croquette: ["sauce"], dish_comet_dumpling: ["sauce"], dish_snail_butter: ["butter", "herb"], dish_pipe_skewer: ["chili"],
    dish_pebble_fry: ["salt"], dish_geode_bread: ["gem"], dish_lava_stew: ["meat", "potato", "pepper"], dish_salt_crab: ["herb"], dish_moon_jelly: ["cream"], dish_cloud_candy: ["sugar"], dish_crystal_tart: ["fruit"], dish_nebula_ice: ["fruit", "honey"], dish_king_crab_steam: ["sauce"], dish_honey_mushroom: ["honey"], dish_salt_sherbet: ["fruit", "salt"],
  };
  // 2장 요리 (js/cook/steps2.js의 양 고르기와 짝)
  [["dish_icefish_ferment", "kelp"], ["dish_kelp_roll", "rice"], ["dish_shrimp_tempura", "tsalt"], ["dish_spore_sour", "acid"], ["dish_acid_sweet_meat", "acid"], ["dish_pollen_dumpling", "pollen"], ["dish_queen_pickle", "acid"], ["dish_queen_cake", "qhoney"]].forEach(function (p) { DISH[p[0]] = [p[1]]; });
  var ONLY_MORE = { rice: "dish_star_riceball", plum: "dish_star_riceball" }, CAN_SKIP = { leek: 1 }, LV = ["빼고", "조금", "보통", "많이"];
  function unit(k) { return UNIT[k] || UNIT.dust; }
  function level(k, n) { var q = unit(k); return n <= 0 ? 0 : n < q.lo ? 1 : n <= q.hi ? 2 : 3; }
  function center(k, lv) { var q = unit(k); return lv <= 0 ? 0 : lv === 1 ? Math.max(1, q.lo - 1) : lv === 2 ? q.n : Math.min(q.max, q.hi + 1); }
  // 딱 맞는 칸 [처음, 끝]. 보통은 정량 하나(가루는 앞뒤로 셋씩), 많이는 보통을 넘긴 두 칸, 조금은 보통 아래
  function zone(k, lv) { var q = unit(k), d = q.n > 9; return lv <= 0 ? [0, 0] : lv === 1 ? [d ? 3 : 1, q.lo - 1] : lv === 2 ? [q.n - (d ? 3 : 0), q.n + (d ? 3 : 0)] : [q.hi + 1, Math.min(q.max, q.hi + (d ? 8 : 2))]; }
  function fit(k, u, lv) { var z = zone(k, lv); return u >= z[0] && u <= z[1] ? 1 : level(k, u) === lv ? 0.7 : 0.25; }      // 딱 맞으면 1, 조금 어긋나면 0.7, 다른 양이면 0.25
  function likes(k, race) { return ING[k][2].indexOf(race) >= 0 ? 1 : ING[k][3] && ING[k][3].indexOf(race) >= 0 ? -1 : 0; }
  function name(k) { return ING[k][0]; }
  function label(r) { return r ? name(r.k) + " " + LV[r.lv] : ""; }                                           // 달걀 많이
  function say(r) { return r.lv === 3 ? name(r.k) + " 많이요!" : r.lv === 0 ? GB.ui.josa(name(r.k), "은/는") + " 빼 주세요" : name(r.k) + " 조금만요"; }      // 손님 말풍선
  // 부탁하는 손님은 둘째 날부터 가끔, 날이 갈수록 늘어요 (10명에 1명 → 4명)
  function chance(day) { return day < 2 ? 0 : Math.min(0.42, 0.08 + 0.018 * day); }
  function request(dish, race, day, rnd) {
    rnd = rnd || Math.random; if (!DISH[dish] || rnd() >= chance(day)) return null; var L = DISH[dish], w = L.map(function (k) { return likes(k, race) ? 2 : 1; }), s = rnd() * w.reduce(function (a, b) { return a + b; }, 0), i = 0; while (s > w[i] && i < L.length - 1) s -= w[i++];
    var k = L[i], lk = likes(k, race), up = ONLY_MORE[k] === dish || rnd() < (lk > 0 ? 0.88 : lk < 0 ? 0.15 : 0.65); return { k: k, lv: up ? 3 : CAN_SKIP[k] && rnd() < 0.5 ? 0 : 1 };
  }
  function same(a, b) { return !a && !b || !!a && !!b && a.k === b.k && a.lv === b.lv; }
  /* 넣은 양으로 만족도 배율. amt 에 없는 재료는 보통으로 봐요
     부탁을 맞추면 1.15배에 팁, 보통으로 나가면 0.85배, 거꾸로면 0.7배 */
  function judge(dish, race, req, amt) {
    var f = 1, out = { f: 1, ok: null, more: null }; amt = amt || {};
    (DISH[dish] || []).forEach(function (k) {
      var lv = amt[k] == null ? 2 : amt[k], lk = likes(k, race); if (req && req.k === k) { out.ok = lv === req.lv; out.f = out.ok ? 1.15 : (req.lv === 3 ? lv < 2 : lv > 2) ? 0.7 : 0.85; if (req.lv === 1 && lv === 0 || req.lv === 0 && lv === 1) out.f = 0.95; return; }
      if (lv === 3) f *= lk < 0 ? 0.9 : 0.96; else if (lv < 2) f *= lk > 0 ? 0.9 : 0.95;
    }); out.f *= Math.max(0.8, Math.min(1.08, f)); return out;
  }
  function review(race, req, j) {
    var n = req && name(req.k), J = GB.ui.josa; if (req && j.ok) return { terran: "부탁한 대로 해 주셨네요. " + n + " 양이 딱 좋아요!", krag: "크하하! " + J(n, "이/가") + " 내가 말한 그대로군!", lumina: "부탁을 기억해 주셨네요. 반짝여요 ✨", maren: "부탁한 그대로네요. 물결처럼 고요한 맛이에요.", vespa: "윙! " + J(n, "이/가") + " 딱 말한 만큼이에요!" }[race];
    if (req) return { 3: J(n, "을/를") + " 많이 달라고 했는데 적었어요.", 1: J(n, "을/를") + " 조금만 달라고 했는데…", 0: J(n, "을/를") + " 빼 달라고 했는데 들어 있었어요." }[req.lv]; return j.more ? GB.ui.josa(ING[j.more][1], "이/가") + " 진해서 좋았어요!" : null;
  }
  // 직원이 만들 때: 솜씨가 좋을수록 부탁을 잘 지켜요 (못 지키면 보통으로 나가요)
  function staff(req, skill, familiar) { var a = {}; if (req) a[req.k] = Math.random() < Math.min(0.97, 0.55 + 0.4 * skill + (familiar ? 0.15 : 0)) ? req.lv : 2; return a; }
  // 완성 화면에 보여 줄 맛 한 줄
  function flavor(dish, amt) { var hi = (DISH[dish] || []).filter(function (k) { return (amt || {})[k] === 3; }), lo = (DISH[dish] || []).filter(function (k) { return amt && amt[k] != null && amt[k] < 2; }); return hi.length ? GB.ui.josa(hi.map(function (k) { return ING[k][1]; }).join(", "), "이/가") + " 진해요" : lo.length ? lo.map(name).join(", ") + (lo.length ? " 맛이 옅어요" : "") : ""; }
  return { UNIT: UNIT, ING: ING, DISH: DISH, LV: LV, unit: unit, zone: zone, fit: fit, level: level, center: center, likes: likes, name: name, label: label, say: say, chance: chance, request: request, same: same, judge: judge, review: review, staff: staff, flavor: flavor };
})();
