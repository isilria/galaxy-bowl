/* 요리 23가지와 물약 7가지의 조리 차례. [동작(js/cook/steps.js의 S.이름), 이름, 옵션] — serve는 접시를 배식구로 밀기
   손질 → 불 → 담기 → 서빙. 재료를 옮기는 fill·lid·simmer·dish·nori·serve는 평가하지 않아요 */
GB.cookRecipes = (function () {
  var SERVE = ["serve", "서빙", {}], MILK = "#f6f7ff", HONEY = "#b06ee8", WATER = "#cfe8f5";
  var R = {
    // 1단계 기본 요리
    dish_star_riceball: [["onigiri", "꾹꾹 쥐어 세모로", {}], ["nori", "김 두르기", {}], ["dish", "접시에 담기", { say: "주먹밥을 접시로 옮겨요" }], SERVE],
    dish_float_friedrice: [["chop", "파 송송 썰기", { ing: "leek", cuts: 5, out: "leek", n: 15, say: "파를 톡톡 눌러 썰어요" }], ["fill", "팬에 넣기", { to: "pan", add: ["rice", "egg"], amt: ["leek", "rice", "egg"] }], ["toss", "팬 흔들어 볶고 긁어 담기", {}], SERVE],
    dish_tube_soup: [["squeeze", "튜브 우유 쭉 짜기", { col: MILK }], ["fill", "냄비에 붓기", { to: "pot", say: "우유 그릇을 냄비로 끌어다 부어요" }], ["boil", "저어 끓여 그릇에 붓기", { bowl: "ck_soup_bowl", col: [MILK, "#fff0c8"], say: "눌어붙지 않게 빙글빙글 저어요" }], ["sauce", "크림 나선 그리기", { pat: "spiral", col: "cream", say: "크림으로 나선을 그려요", amt: "cream" }], SERVE],
    dish_zero_g_omelet: [["catch", "떠다니는 달걀 잡기", {}], ["fill", "팬에 붓기", { to: "pan", say: "달걀 그릇을 팬으로 끌어다 부어요" }], ["omelet", "기울여 펴고 돌돌 말기", {}], ["sauce", "케첩 물결 그리기", { pat: "swirl", col: "ketchup", say: "케첩으로 물결을 그려요", amt: "ketchup" }], SERVE],
    dish_nebula_toast: [["chop", "별쌀 빵 도톰하게 썰기", { ing: "bread", cuts: 2, out: "toast", n: 2, word: "도톰하게!", chip: ["#f0c182", "#fff4da"], say: "빵을 톡톡 눌러 썰어요" }], ["fill", "팬에 올리기", { to: "pan" }], ["toss", "앞뒤로 노릇하게 굽기", { flip: true }], ["sauce", "성운꿀 늘어뜨리기", { pat: "swirl", col: "honey", say: "꿀을 물결로 늘어뜨려요", word: "주르륵!", amt: "honey" }], SERVE],
    dish_station_set: [["simmer", "국 올려 두기", { dur: 12 }], ["chop", "고기 썰기", { ing: "meat", cuts: 2, out: "steak", n: 2, word: "큼직하게!", chip: ["#e58a7e", "#ffe6e0"], say: "고기를 톡톡 눌러 썰어요" }], ["fill", "팬에 올리기", { to: "pan", amt: ["steak"] }], ["toss", "고기 굽기", { flip: true, stay: true }], ["collect", "국 내리기", { st: "soup", plate: 1 }], ["arrange", "칸마다 맞춰 담기", {}], SERVE],
    // 2단계 사냥 재료 요리
    dish_gravity_noodle: [["pull", "면 늘리고 접기", {}], ["fill", "냄비에 넣기", { to: "pot" }], ["boil", "저어 삶아 그릇에 붓기", { bowl: "ck_noodle_bowl", tool: "ck_chopsticks", col: ["#bee2ec", "#ffe296"], broth: "#ffdf9a", word: "쫄깃하게 익었어요!" }], ["top", "고명 올리기", { amt: ["topmeat", "topmoss"], word: "먹음직스럽게!" }], SERVE],
    dish_moss_bibimbap: [["scrub", "배관 이끼 씻기", { ing: "moss", out: "moss", n: 7, what: "흙" }], ["chop", "용암 고추 썰기", { ing: "pepper", cuts: 4, out: "pepper", n: 7, chip: ["#ff5a3a", "#ffd98a"], say: "고추를 톡톡 눌러 썰어요" }], ["fill", "돌솥에 넣기", { to: "stonepot", add: ["rice"], amt: ["pepper", "moss", "rice"] }], ["crust", "꾹 눌러 누룽지 만들기", {}], ["stir", "이쪽저쪽 비비기", { inPlate: true, alt: true, laps: 4, tool: "ck_spoon", word: "골고루 비볐어요!" }], ["sauce", "매운 소스 고리", { pat: "ring", col: "red", say: "매운 소스를 둥글게 둘러요" }], SERVE],
    dish_pebble_croquette: [["scrub", "자갈 감자 닦기", { ing: "potato", out: "potato", n: 6, what: "흙" }], ["mince", "꾹꾹 으깨기", { eat: true, k: "potato", out: "mush", mash: true, say: "감자를 톡톡 눌러 으깨요", word: "포슬포슬!", chip: ["#f0dca0", "#fff4d0"] }], ["roll", "빵가루에 데굴데굴", { eat: true }], ["fill", "뜰채에 담기", { to: "basket" }], ["fry", "튀겨서 털어 담기", {}], ["sauce", "소스 물결 그리기", { pat: "swirl", col: "brown", say: "소스를 물결로 뿌려요", amt: "sauce" }], SERVE],
    dish_comet_dumpling: [["mince", "만두소 다지기", { k: "meat", k2: "mushroom", out: "mush", word: "잘게 다졌어요!" }], ["pinch", "별 모양으로 집기", { eat: true }], ["fill", "찜통에 넣기", { to: "steamer" }], ["lid", "뚜껑 덮어 두기", { dur: 6 }], ["sauce", "혜성 꼬리 그리기", { pat: "comet", col: "comet", say: "찌는 동안 접시에 매운 소스로 혜성 꼬리를 그려요", amt: "sauce" }], ["collect", "찜통 열기", { st: "steam", plate: 1 }], ["dish", "접시에 담기", { from: "steam", say: "만두를 접시로 옮겨요" }], SERVE],
    dish_snail_butter: [["twist", "달팽이 살살 꺼내기", {}], ["scrub", "녹슨 껍데기 닦기", { shell: true, what: "녹" }], ["fill", "팬에 넣기", { to: "pan", add: ["butter"], amt: ["butter"] }], ["toss", "버터 끼얹어 굽기", { butter: true, say: "팬을 흔들어 버터를 골고루 끼얹어요" }], ["dust", "허브 뿌리기", { col: "herb", amt: "herb" }], SERVE],
    dish_pipe_skewer: [["chop", "배관쥐 고기 썰기", { ing: "rat", cuts: 2, out: "rat", n: 3, word: "네모나게!", chip: ["#d9857a", "#ffe6e0"], say: "고기를 톡톡 눌러 썰어요" }], ["skewer", "꼬치에 꿰기", {}], ["glaze", "나선 양념 바르기", {}], ["oven", "오븐에 굽기", {}], ["dish", "접시에 담기", { say: "꼬치를 접시로 옮겨요" }], ["dust", "고춧가루 뿌리기", { col: "red", amt: "chili" }], SERVE],
    // 3단계 종족 요리
    dish_pebble_fry: [["scrub", "자갈 감자 닦기", { ing: "potato", what: "흙" }], ["chop", "길쭉하게 썰기", { ing: "potato", cuts: 5, out: "fry", n: 11, word: "길쭉하게!", chip: ["#f0dca0", "#fff4d0"], say: "감자를 톡톡 눌러 썰어요" }], ["fill", "뜰채에 담기", { to: "basket" }], ["fry", "두 번 튀겨 바삭하게", { twice: true }], ["dust", "광물 소금 뿌리기", { col: "salt", amt: "salt" }], SERVE],
    dish_geode_bread: [["knead", "광물 반죽 치대기", { n: 6, obj: { k: "bread", c: 0 } }], ["oven", "오븐에 굽기", {}], ["split", "쩍 갈라 결정 보이기", {}], ["dish", "접시에 담기", { say: "빵을 접시로 옮겨요" }], ["dust", "결정 가루 뿌리기", { col: "galaxy", amt: "gem" }], SERVE],
    dish_lava_stew: [["chop", "감자 썰기", { ing: "potato", cuts: 3, out: "potato", n: 8, word: "큼직하게!", chip: ["#f0dca0", "#fff4d0"], say: "감자를 톡톡 눌러 썰어요" }], ["fill", "냄비에 넣기", { to: "pot", add: [{ k: "meat", n: 5 }, { k: "pepper", n: 6 }], amt: ["potato", "meat", "pepper"] }], ["boil", "거품 터뜨리며 끓여 붓기", { pop: true, bowl: "ck_soup_bowl", col: ["#ff9a5a", "#e2541e"], broth: "#e2541e", rate: 0.8 }], ["dust", "고추 가루 뿌리기", { col: "red" }], SERVE],
    dish_salt_crab: [["cover", "소금 껍질로 덮기", {}], ["oven", "오븐에 굽기", { rate: 0.85 }], ["crack", "소금 껍질 깨기", {}], ["dish", "접시에 담기", { say: "게를 접시로 옮겨요" }], ["dust", "허브 뿌리기", { col: "herb", amt: "herb" }], SERVE],
    dish_moon_jelly: [["stir", "꿀 젤리 섞기", { a: HONEY, b: "#e6d0fa", laps: 3, obj: { k: "mold" } }], ["freeze", "흔들어 굳히기", {}], ["flick", "틀 두드려 빼기", {}], ["sauce", "초승달 그리기", { pat: "crescent", col: "moon", say: "젤리 둘레에 초승달을 그려요", amt: "cream" }], SERVE],
    dish_cloud_candy: [["fill", "꿀 붓기", { to: "pot", add: [{ k: "soup", n: 16, col: HONEY }], say: "성운꿀을 냄비로 끌어다 부어요" }], ["boil", "꿀 녹여 기계에 붓기", { bowl: "ck_cloud_machine", bowlName: "솜사탕 기계", col: [HONEY, "#d79bff"], rate: 1.2 }], ["cloud", "막대에 구름 감기", {}], ["freeze", "살짝 굳히기", {}], ["dish", "접시에 담기", { say: "솜사탕을 접시로 옮겨요", type: "ck_plate" }], ["dust", "설탕 비 뿌리기", { col: "sugar", amt: "sugar" }], SERVE],
    dish_crystal_tart: [["knead", "타르트 반죽", { n: 4, obj: { k: "tart", c: 0 } }], ["oven", "오븐에 넣어 두기", { later: true, dur: 8 }], ["chop", "결정 과일 비스듬히 썰기", { ing: "fruit", cuts: 3, ang: 0.35, out: "fruit", n: 4, word: "반짝!", chip: ["#8fe8d2", "#ffffff"], say: "과일을 비스듬한 선대로 썰어요" }], ["collect", "타르트 꺼내기", { st: "oven" }], ["dish", "접시에 담기", { say: "타르트를 접시로 옮겨요" }], ["top", "보석처럼 올리기", { amt: ["fruit"] }], SERVE],
    dish_nebula_ice: [["freeze", "흔들어 얼리기", { obj: { k: "ice" } }], ["crank", "손잡이 돌려 갈기", {}], ["sauce", "은하 소용돌이", { pat: "spiral", col: "galaxy", type: "ck_ice_bowl", say: "성운꿀로 소용돌이를 그려요", amt: "honey" }], ["top", "결정 과일 올리기", { amt: ["fruit"] }], SERVE],
    // 밤 실험으로 찾는 숨은 요리 (js/research/)
    dish_honey_mushroom: [["mince", "포자 버섯 썰기", { k: "mushroom", out: "mushroom", n: 7, word: "먹기 좋게!", chip: ["#b9a2d6", "#ffffff"], say: "버섯을 톡톡 눌러 잘라요" }], ["fill", "팬에 넣기", { to: "pan" }], ["toss", "노릇하게 구워 긁어 담기", {}], ["sauce", "성운꿀 늘어뜨리기", { pat: "swirl", col: "honey", say: "꿀을 물결로 늘어뜨려요", word: "주르륵!", amt: "honey" }], SERVE],
    dish_salt_sherbet: [["freeze", "흔들어 얼리기", { obj: { k: "ice" } }], ["crank", "손잡이 돌려 갈기", {}], ["dust", "광물 소금 솔솔", { col: "salt", amt: "salt" }], ["top", "결정 과일 올리기", { amt: ["fruit"] }], SERVE],
    // 4단계 특선
    dish_king_crab_steam: [["legs", "다리 비틀어 떼기", {}], ["lid", "큰 찜통에 올려 두기", { obj: true, dur: 11 }], ["stir", "소금 고추 양념 섞기", { a: "#f6f0ff", b: "#ff5a3a", laps: 3 }], ["sauce", "접시에 양념 고리", { pat: "ring", col: "red", say: "찌는 동안 접시에 양념을 둘러요", amt: "sauce" }], ["collect", "찜통 열기", { st: "steam", plate: 1 }], ["dish", "통째로 담기", { from: "steam", say: "대왕게를 접시로 옮겨요" }], SERVE],
  };
  // 물약: 물약 공방에서 '직접 만들기'
  var BREW = {
    item_honey_potion: [["stir", "꿀과 얼음 가루 섞기", { a: HONEY, b: "#bfe9ff", laps: 3, out: "soup" }], ["fill", "냄비에 붓기", { to: "pot" }], ["boil", "약한 불에 달이기", { nopour: true, col: [HONEY, "#d79bff"] }]],
    item_rice_potion: [["mince", "별쌀 곱게 빻기", { k: "rice", out: "rice", n: 20, say: "별쌀을 톡톡 빻아요", word: "고운 가루!", chip: ["#fffaf0", "#ffe9b0"] }], ["stir", "꿀물에 풀기", { eat: true, a: "#e6c8ff", b: "#fffaf0", bits: "rice", laps: 3 }]],
    item_lava_potion: [["chop", "용암 고추 썰기", { ing: "pepper", cuts: 4, out: "pepper", n: 7, chip: ["#ff5a3a", "#ffd98a"], say: "고추를 톡톡 눌러 썰어요" }], ["fill", "냄비에 넣기", { to: "pot", add: [{ k: "soup", n: 8, col: WATER }] }], ["boil", "부글부글 끓이기", { nopour: true, pop: true, col: ["#ffb08a", "#ff5a2d"] }]],
    item_crystal_potion: [["mince", "결정 과일 으깨기", { k: "fruit", out: "fruit", mash: true, say: "과일을 톡톡 눌러 으깨요", word: "반짝반짝!", chip: ["#8fe8d2", "#fff"] }], ["freeze", "흔들어 차갑게", { obj: { k: "ice" } }]],
    item_moss_potion: [["scrub", "이끼 깨끗이 씻기", { ing: "moss", out: "moss", what: "흙" }], ["stir", "우유에 섞기", { eat: true, a: MILK, b: "#74c069", bits: "moss", laps: 3 }]],
    item_mushroom_potion: [["mince", "버섯 잘게 다지기", { k: "mushroom", out: "mushroom", word: "잘게 다졌어요!", chip: ["#b9a2d6", "#fff"] }], ["fill", "냄비에 넣기", { to: "pot", add: [{ k: "soup", n: 8, col: WATER }] }], ["boil", "진하게 달이기", { nopour: true, col: ["#d8c8ee", "#9a6ad0"] }]],
    item_snail_potion: [["twist", "달팽이 살살 꺼내기", {}], ["stir", "기름에 끈끈하게 젓기", { eat: true, a: "#f2d36b", b: "#b8733e", bits: "snail", laps: 3 }]],
  };
  /* 2장 요리 열 가지: 조리 동작은 1장 요리 것을 빌리고 차례 이름만 바꿨어요 (그림은 1장 재료 그대로라 나중에 다듬을 것) */
  var BORROW = {
    dish_icefish_ferment: ["dish_honey_mushroom", ["얼음 물고기 저미기", "얼음판에 올리기", "살짝 숙성시켜 담기", "다시마 소스 늘어뜨리기"]],
    dish_kelp_roll: ["dish_star_riceball", ["밥 꾹꾹 쥐기", "깊은 바다 다시마 두르기", "접시에 담기"]],
    dish_shrimp_tempura: ["dish_pebble_fry", ["빛 새우 손질하기", "길쭉하게 펴기", "뜰채에 담기", "두 번 튀겨 바삭하게", "소금 솔솔"]],
    dish_whale_aged: ["dish_salt_crab", ["소금 얼음으로 덮기", "차갑게 숙성시키기", "소금 얼음 깨기", "접시에 담기", "허브 뿌리기"]],
    dish_spore_sour: ["dish_honey_mushroom", ["포자 버섯 썰기", "팬에 넣기", "새콤하게 볶아 긁어 담기", "산성 열매 소스 두르기"]],
    dish_acid_sweet_meat: ["dish_pebble_croquette", ["고기 손질하기", "고기 다지기", "튀김옷 굴리기", "뜰채에 담기", "튀겨서 털어 담기", "새콤한 소스 물결"]],
    dish_pollen_dumpling: ["dish_comet_dumpling", ["만두소 다지기", "동그랗게 집기", "찜통에 넣기", "뚜껑 덮어 두기", "꽃가루 소스 그리기", "찜통 열기", "접시에 담기"]],
    dish_queen_pickle: ["dish_moon_jelly", ["꿀 절임물 섞기", "흔들어 재우기", "단지 두드려 빼기", "꿀 고리 그리기"]],
    dish_whale_roast: ["dish_pipe_skewer", ["고래 고기 썰기", "꼬치에 꿰기", "나선 양념 바르기", "오븐에 굽기", "접시에 담기", "얼음 소금 뿌리기"]],
    dish_queen_cake: ["dish_crystal_tart", ["케이크 반죽", "오븐에 넣어 두기", "꿀 열매 썰기", "케이크 꺼내기", "접시에 담기", "왕관처럼 올리기"]],
  };
  Object.keys(BORROW).forEach(function (k) { var b = BORROW[k], src = R[b[0]]; R[k] = src.map(function (x, i) { return x === SERVE ? x : [x[0], b[1][i] || x[1], x[2]]; }); });
  function steps(id) { return (R[id] || BREW[id] || R.dish_float_friedrice).map(function (x) { return { kind: x[0], name: x[1], opt: x[2] || {} }; }); }
  // 이 요리를 담을 그릇. 도중에 접시가 다른 그릇으로 바뀌어 보이지 않게 처음부터 이걸로 (정거장 정식 = 식판)
  function plate(id) { var t = null; steps(id).forEach(function (s) { t = t || (s.kind === "arrange" ? "ck_plate_set" : s.kind === "boil" && !s.opt.nopour ? s.opt.bowl : s.kind === "crank" ? "ck_ice_bowl" : null); }); return t || "ck_plate"; }
  return { dishes: R, brews: BREW, steps: steps, plate: plate };
})();
