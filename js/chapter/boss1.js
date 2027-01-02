/* 0.9.5 1장 우두머리 둘 (사용자 01-02 "우두머리도 넣자", 시안에서 전갈 대신 "불꽃 도마뱀왕")
   철갑 대왕게: 소금 바다 4주차. 쇠 갑옷(껍데기 규칙 shell) + 큰 쇠 집게로 붙잡기(grab: 두 번 칠 때 한 번, 잡힌 사람은 다음 차례에 못 걸어요)
   불꽃 도마뱀왕: 붉은 모래 사막 4주차. 세 차례에 한 번 목도리를 펴고 앞쪽 부채꼴(1·3·3칸)로 불 뿜기(breath). 규칙은 js/battle2/rules.js
   모습은 블렌더로 빚은 3D (galaxy-bowl-assets/boss3d/monsters5.py), 표는 js/chapter/art4.js
   능력치·전리품·경험치·재료값·요리 값·장비 셋 숫자는 우리가 정한 것 (사용자가 고른 것 아님) */
(function () {
  var B = GB.bdata, X = GB.b2dex, M = GB.b2data, NX = GB.b2next, D = GB.data, o = function () { return Object.assign.apply(null, [{}].concat([].slice.call(arguments))); };
  // 재료: 대왕게 살은 예전부터 있던 것(얻을 데가 없었어요). 도마뱀 꼬리살과 장비 재료 둘은 새것
  if (D) { D.ING.ing_king_crab.where = "소금 바다 우두머리";
  Object.assign(D.ING, {
    ing_flame_tail:  { name: "불꽃 도마뱀 꼬리살", price: 40, where: "붉은 모래 사막 우두머리" },
    ing_iron_plate:  { name: "대왕게 쇠 등딱지", price: 30, where: "소금 바다 우두머리", gearOnly: true },
    ing_flame_scale: { name: "불꽃 목도리 비늘", price: 30, where: "붉은 모래 사막 우두머리", gearOnly: true },
  }); }
  var MON = {
    kingcrab: { name: "철갑 대왕게", id: "mon_king_crab", hp: 110, atk: 9, def: 3, spd: 3, mv: 2, rng: 1, shape: "man", xp: 70, boss: true, shell: true, grab: true,
                loot: [{ id: "ing_king_crab", min: 1, max: 2 }, { id: "ing_iron_plate", min: 1, max: 1 }, { id: "ing_mineral_salt", min: 1, max: 2 }],
                tip: "소금 바다의 우두머리. 쇠 갑옷이라 앞과 옆은 무기가 잘 안 들어요. 두 번에 한 번 큰 집게로 붙잡으면 다음 차례에 못 걸어요." },
    lizard:   { name: "불꽃 도마뱀왕", id: "mon_flame_lizard", hp: 90, atk: 9, def: 2, spd: 6, mv: 3, rng: 1, shape: "man", xp: 70, boss: true, breath: true, fireproof: true,
                loot: [{ id: "ing_flame_tail", min: 1, max: 1 }, { id: "ing_flame_scale", min: 1, max: 1 }, { id: "ing_lava_pepper", min: 1, max: 2 }],
                tip: "붉은 모래 사막의 우두머리. 세 차례에 한 번 목도리를 펴고 앞쪽 부채꼴로 불을 뿜어요. 주황 칸에서 비키세요." },
  };
  var MX = { kingcrab: { elm: "earth", mag: 0, res: 4, luk: 4 }, lizard: { elm: "fire", mag: 10, res: 4, luk: 6 } };
  var SP = {
    kingcrab: [["쇠 갑옷", "앞과 옆에서 무기로 치면 피해가 절반도 안 돼요.", "뒤로 돌아가거나 마법, 광선 망치·너클을 쓰세요."], ["큰 쇠 집게", "두 번 칠 때 한 번, 바로 옆 사람을 꽉 붙잡아요. 잡힌 사람은 다음 차례에 못 걸어요(치기·마법은 돼요).", "혼자 붙지 말고, 붙잡히면 동료가 도와 치세요."]],
    lizard:   [["불 뿜기", "세 차례에 한 번 목도리를 펴고 앞쪽 1칸, 3칸, 3칸 부채꼴로 불을 뿜어요. 풀숲도 타요.", "예고된 주황 칸에서 비키세요. 물 마법이 잘 통해요."], ["날랜 발", "걸음이 빨라 금방 다가와요.", "엄폐물 뒤에서 기다렸다 치세요."]],
  };
  Object.keys(MON).forEach(function (k) { B.MON[k] = MON[k]; X.MON[k] = o(MON[k], MX[k], { sp: SP[k] }); });
  NX.MV.kingcrab = 1;
  Object.assign(NX.XP, { kingcrab: 80, lizard: 80 });
  // 4주차 첫 무리에 우두머리 (2장 고래·여왕벌과 같이 rules.squads 가 4주차에 한 번만 불러요)
  var T = M.THEME;
  if (T.sea) T.sea.mons[3][0] = ["kingcrab", "crab"];
  if (T.desert) T.desert.mons[3][0] = ["lizard", "pepper"];
  ["sea", "desert"].forEach(function (a) { var A = GB.b2plan && GB.b2plan.AREA[a]; if (A) A.desc += a === "sea" ? " 4주차에는 철갑 대왕게가 나와요." : " 4주차에는 불꽃 도마뱀왕이 나와요."; });

  // 새 요리: 불꽃 꼬리 철판구이 (대왕게 통찜은 예전부터 있던 4단계 특선)
  var d = { id: "dish_flame_tail", name: "불꽃 꼬리 철판구이", tier: 4, need: { ing_flame_tail: 1, ing_lava_pepper: 1, ing_oil: 1 }, st: "burner", cook: "krag", cost: 49, price: 150,
    taste: { terran: 1, krag: 2, lumina: 0, maren: 0, vespa: 1 }, unlock: { ing: "ing_flame_tail", cook: "krag" }, time: 22, v095: true };
  if (D && !D.DISH[d.id]) { D.DISHES.push(d); D.DISH[d.id] = d; }
  if (GB.assets && GB.assets.USED) ["shop", "cook"].forEach(function (g) { var u = GB.assets.USED[g]; if (u && u.indexOf(d.id) < 0) u.push(d.id); });
  if (GB.dishTell && GB.dishTell.TEXT) Object.assign(GB.dishTell.TEXT, {
    dish_flame_tail: "불꽃 도마뱀왕의 꼬리살을 뜨거운 철판에 지글지글 구웠어요. 용암 고추 양념이 매콤하게 배어 크라그 손님이 좋아해요.",
    dish_king_crab_steam: "철갑 대왕게를 통째로 큰 찜통에 쪄서 소금 고추 양념을 곁들였어요. 소금 바다 우두머리에게서 얻는 살이라 귀해요.",
  });
  if (GB.cookRecipes && GB.cookRecipes.dishes) GB.cookRecipes.dishes.dish_flame_tail = [
    ["chop", "꼬리살 두툼하게 썰기", { ing: "meat", cuts: 3, out: "steak", n: 3, word: "두툼하게!", chip: ["#ff8a5a", "#ffe0c8"], say: "꼬리살을 톡톡 눌러 썰어요" }],
    ["fill", "철판에 올리기", { to: "pan" }], ["toss", "뒤집으며 굽기", {}],
    ["sauce", "불꽃 양념 물결", { pat: "swirl", col: "red", say: "매운 양념을 물결로 뿌려요" }], ["serve", "서빙", {}]];

  // 우두머리 재료 장비 셋 (공방 글 "우두머리가 나타나면 우두머리 재료로 만들 수 있어요"가 가리키던 것)
  var L = {
    gear_crab_hammer: { name: "철갑 집게 망치", slot: "w", cost: 460, atk: 7, rng: 1, w: "hammer", el: "none", kind: "blunt", crack: true, sap: -0.5, mat: { ing_iron_plate: 1, ing_flame_scale: 1 }, text: "바로 옆 1칸 · 공격 +7 · 껍데기와 집게를 뚫어요 · 무거워서 행동력 −0.5" },
    gear_scale_vest:  { name: "불꽃 비늘 조끼", slot: "a", cost: 420, def: 4, res: 4, mat: { ing_flame_scale: 1, ing_iron_plate: 1 }, text: "방어 +4 · 정신력 +4" },
    gear_crab_charm:  { name: "대왕게 행운 열쇠고리", slot: "x", cost: 380, luk: 6, crit: 0.03, mat: { ing_iron_plate: 1 }, text: "행운 +6 · 치명타 +3%" },
  };
  Object.keys(L).forEach(function (k) { B.GEAR[k] = L[k]; if (X.GEAR) X.GEAR[k] = L[k]; });
  if (X.ORDER) { var at = X.ORDER.indexOf("gear_beam_hammer"); X.ORDER.splice(at + 1, 0, "gear_crab_hammer"); }
  GB.gear095 = Object.keys(L);
})();
