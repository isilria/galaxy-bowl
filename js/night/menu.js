/* 음료·칵테일·꼬치를 본편 요리표에 넣어요 (js/data.js 다음에 바로 불러와요)
   - 음료 넷은 저녁에도 팔아요. 식사를 마친 손님이 가끔 한 잔 더 시켜요. 칵테일·꼬치·내 맘대로는 심야영업에만 (late: true)
   - kit: "night" = 직접 만들 때 조리대 대신 js/night/scene.js 화면으로. 만드는 법과 재료 칸 수는 js/night/data.js 의 같은 id
   - st "bar" 는 따로 기계가 없는 자리라 주방에 선 사람이면 누구나 만들어요
   이름·값·드는 재료·여는 날은 모두 우리가 정한 값이에요 (사용자가 고른 것 아님) */
(function () {
  var D = GB.data, I = D.ING;
  I.ing_rice_wine = { name: "별쌀술", price: 6, market: true, late: true };
  I.ing_moss_wine = { name: "이끼술", price: 5, market: true, late: true };
  I.ing_lava_wine = { name: "용암술", price: 7, market: true, late: true };
  function add(kind, id, name, need, price, taste, unlock, time) {
    var cost = Object.keys(need).reduce(function (a, k) { return a + I[k].price * need[k]; }, 0), d = { id: id, name: name, tier: 2, need: need, st: kind === "skewer" ? "burner" : "bar", cook: "any", cost: cost, price: price, taste: { terran: taste[0], krag: taste[1], lumina: taste[2] }, unlock: unlock, time: time, kit: "night", kind: kind, late: kind !== "drink" };
    D.DISHES.push(d); D.DISH[id] = d; return d;
  }
  var S = 2;      // 심야 메뉴는 두 번째 가게부터
  add("drink", "dr_rice", "별쌀 미숫가루", { ing_star_rice: 2, ing_tube_milk: 1 }, 26, [2, 1, 1], { day: 2 }, 7);
  add("drink", "dr_honey", "성운꿀 셰이크", { ing_tube_milk: 2, ing_nebula_honey: 1 }, 42, [1, 0, 2], { day: 3 }, 7);
  add("drink", "dr_fruit", "결정 과일 주스", { ing_crystal_fruit: 1 }, 40, [1, 1, 2], { day: 5 }, 7);
  add("drink", "dr_moss", "이끼 스무디", { ing_pipe_moss: 2, ing_tube_milk: 1 }, 32, [2, 2, 0], { ing: "ing_pipe_moss" }, 7);

  add("cocktail", "ck_galaxy", "은하수 사워", { ing_rice_wine: 1, ing_tube_milk: 1, ing_nebula_honey: 1 }, 52, [1, 0, 2], { shop: S }, 8);
  add("cocktail", "ck_highball", "결정 하이볼", { ing_rice_wine: 1, ing_crystal_fruit: 1 }, 44, [2, 1, 1], { shop: S }, 8);
  add("cocktail", "ck_tonic", "이끼 토닉", { ing_moss_wine: 2 }, 42, [2, 1, 0], { shop: S }, 8);
  add("cocktail", "ck_comet", "초록 혜성", { ing_moss_wine: 1, ing_crystal_fruit: 1, ing_nebula_honey: 1 }, 54, [1, 0, 2], { shop: S }, 8);
  add("cocktail", "ck_punch", "용암 펀치", { ing_lava_wine: 2, ing_lava_pepper: 1, ing_crystal_fruit: 1 }, 52, [1, 2, 0], { shop: S, ing: "ing_lava_pepper" }, 8);
  add("cocktail", "ck_desert", "붉은 사막", { ing_lava_wine: 2, ing_nebula_honey: 1 }, 50, [1, 2, 0], { shop: S }, 8);
  add("cocktail", "ck_moonmilk", "달빛 밀크펀치", { ing_lava_wine: 1, ing_tube_milk: 2, ing_nebula_honey: 1 }, 50, [1, 0, 2], { shop: S }, 8);
  add("cocktail", "ck_blackhole", "블랙홀", { ing_rice_wine: 1, ing_moss_wine: 1, ing_lava_wine: 1, ing_lava_pepper: 1 }, 60, [0, 2, 0], { shop: S, ing: "ing_lava_pepper" }, 9);
  add("cocktail", "free_ck", "내 맘대로 칵테일", { ing_rice_wine: 1, ing_moss_wine: 1, ing_lava_wine: 1 }, 52, [2, 2, 2], { shop: S }, 9).free = "cocktail";

  add("skewer", "sk_meat", "파고기 꼬치", { ing_meat: 2 }, 54, [2, 1, 0], { shop: S }, 13);
  add("skewer", "sk_mush", "버섯 고추 꼬치", { ing_spore_mushroom: 2, ing_lava_pepper: 1 }, 46, [1, 2, 0], { shop: S, ing: "ing_spore_mushroom" }, 13);
  add("skewer", "sk_snail", "달팽이 꼬치", { ing_rust_snail: 2 }, 52, [1, 2, 0], { shop: S, ing: "ing_rust_snail" }, 13);
  add("skewer", "sk_fruit", "꿀과일 꼬치", { ing_crystal_fruit: 1, ing_nebula_honey: 1 }, 50, [1, 0, 2], { shop: S }, 13);
  add("skewer", "free_sk", "내 맘대로 꼬치", { ing_meat: 1, ing_crystal_fruit: 1 }, 52, [2, 2, 2], { shop: S }, 13).free = "skewer";
  D.STATION.bar = "바";
  D.isExtra = function (d) { return d.kit === "night"; };      // 익히기 권유·할 일·장보기 셈에서 빼는 것
})();
