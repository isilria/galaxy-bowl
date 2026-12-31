/* 0.9.4 새 재료 일곱과 새 요리 열 가지 (사용자 12-31 "시작하자" → 시안 "오 다 좋아")
   1장 필드마다 새 몹 하나와 그 재료: 배관 문어(배관구역) · 구름 메추리(자갈 들판) · 소금 대합(소금 바다) · 모래 두더지(붉은 모래 사막) · 결정 산양(결정 산)
   2장: 서리 성게(얼음 위성 바다) · 꿀단지 개미(벌집 하층)
   이름과 조리 방식은 시안대로(사용자가 고름). 값·입맛·시간·여는 조건은 모두 우리가 정한 것이라 바꿔도 돼요
   몹은 js/chapter/more-fight.js, 손동작은 js/cook/steps3.js. data.js 바로 다음에 불러요 */
(function () {
  var D = GB.data;
  Object.assign(D.ING, {
    ing_pipe_octo:   { name: "배관 문어 다리", price: 8, where: "배관구역" },
    ing_quail_egg:   { name: "구름 메추리알", price: 6, where: "자갈 들판" },
    ing_salt_clam:   { name: "소금 대합 살", price: 10, where: "소금 바다" },
    ing_ember_potato:{ name: "불씨 고구마", price: 6, where: "붉은 모래 사막" },
    ing_goat_milk:   { name: "결정 산양유", price: 9, where: "결정 산" },
    ing_frost_roe:   { name: "서리 성게알", price: 14, where: "얼음 위성 바다", ch: 2 },
    ing_honey_drop:  { name: "톡톡 꿀방울", price: 9, where: "벌집 하층", ch: 2 },
  });
  // [id, 이름, 단계, 재료, 자리, 누가, 원가, 값, 입맛(테·크·루·마·베), 여는 조건, 시간]
  var L = [
    ["dish_octo_stirfry", "배관 문어 볶음", 2, { ing_pipe_octo: 2, ing_oil: 1 }, "burner", "any", 19, 52, [2, 1, 0, 1, 1], { ing: "ing_pipe_octo" }, 14],
    ["dish_quail_skewer", "메추리알 꼬치 튀김", 2, { ing_quail_egg: 2, ing_oil: 1 }, "burner", "any", 15, 44, [1, 2, 0, 0, 1], { ing: "ing_quail_egg" }, 13],
    ["dish_clam_noodle", "소금 대합 칼국수", 2, { ing_salt_clam: 2, ing_star_rice: 1 }, "burner", "any", 24, 64, [2, 1, 1, 2, 0], { ing: "ing_salt_clam" }, 15],
    ["dish_ember_potato", "불씨 군고구마", 2, { ing_ember_potato: 2 }, "oven", "any", 12, 40, [2, 1, 1, 0, 0], { ing: "ing_ember_potato" }, 14],
    ["dish_potato_candy", "고구마 맛탕", 2, { ing_ember_potato: 1, ing_nebula_honey: 1, ing_oil: 1 }, "burner", "any", 21, 56, [1, 0, 2, 0, 1], { ing: "ing_ember_potato" }, 13],
    ["dish_goat_icecream", "산양유 아이스크림", 3, { ing_goat_milk: 2, ing_ice_crystal: 1 }, "cold", "lumina", 23, 66, [1, 0, 2, 1, 1], { ing: "ing_goat_milk", cook: "lumina", cold: true }, 13],
    ["dish_roe_bowl", "서리 성게알 덮밥", 3, { ing_frost_roe: 1, ing_star_rice: 1, ing_deep_kelp: 1 }, "cold", "maren", 25, 80, [1, 0, 1, 2, 0], { ing: "ing_frost_roe", cook: "maren" }, 15],
    ["dish_roe_risotto", "성게알 크림 리조또", 3, { ing_frost_roe: 1, ing_tube_milk: 1, ing_star_rice: 1 }, "burner", "any", 22, 70, [2, 0, 2, 1, 0], { ing: "ing_frost_roe" }, 15],
    ["dish_drop_jelly", "꿀방울 톡톡 젤리", 3, { ing_honey_drop: 2, ing_acid_fruit: 1 }, "cold", "vespa", 25, 70, [1, 0, 2, 0, 2], { ing: "ing_honey_drop", cook: "vespa" }, 12],
    ["dish_drop_gangjeong", "꿀방울 강정", 3, { ing_meat: 1, ing_honey_drop: 1, ing_oil: 1 }, "burner", "any", 20, 62, [2, 1, 1, 0, 2], { ing: "ing_honey_drop" }, 14],
  ];
  var NEW = [];
  L.forEach(function (q) {
    var t = q[8], d = { id: q[0], name: q[1], tier: q[2], need: q[3], st: q[4], cook: q[5], cost: q[6], price: q[7],
      taste: { terran: t[0], krag: t[1], lumina: t[2], maren: t[3], vespa: t[4] }, unlock: q[9], time: q[10], v094: true };
    if (D.DISH[d.id]) return; D.DISHES.push(d); D.DISH[d.id] = d; NEW.push(d.id);
  });
  D.NEW094 = NEW;
  // 요리 그림을 미리 불러올 자리 (js/assets.js USED)
  if (GB.assets && GB.assets.USED) ["shop", "cook"].forEach(function (g) { var u = GB.assets.USED[g]; if (u) NEW.forEach(function (id) { if (u.indexOf(id) < 0) u.push(id); }); });
})();
