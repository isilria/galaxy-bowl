/* 1장 데이터 — 기획서 '수치 표 (1장 빚 갚기)'와 '종족' 표 기준
   그림 ID는 에셋 주문서 이름 그대로 */
GB.data = (function () {
  // 종족: 입맛, 오는 비율, 인내심(초, 게임 시간), 성격 비율
  var RACES = {
    terran: { name: "테란", share: 0.55, patience: 70, color: "#f0b27a", likes: "고루 좋아함 · 따뜻한 국물",
              persona: { calm: 0.5, hasty: 0.35, rude: 0.15 }, cus: ["cus_terran_01", "cus_terran_02", "cus_terran_03", "cus_terran_04"] },
    krag:   { name: "크라그", share: 0.30, patience: 85, color: "#9fb0a0", likes: "아주 짜고 바삭함",
              persona: { calm: 0.4, hasty: 0.3, rude: 0.3 }, cus: ["cus_krag_01", "cus_krag_02", "cus_krag_03"] },
    lumina: { name: "루미나", share: 0.15, patience: 60, color: "#8fe3f0", likes: "달고 차가운 맛",
              persona: { calm: 0.7, hasty: 0.25, rude: 0.05 }, cus: ["cus_lumina_01", "cus_lumina_02", "cus_lumina_03"] },
    // 2장 (기획서 '종족', '2장: 광장 입점 심사'). 기다림·성격·손님 몫은 우리가 정함
    maren:  { name: "마렌", share: 0, patience: 75, color: "#7fd0c8", likes: "날것과 발효", ch: 2,
              persona: { calm: 0.6, hasty: 0.2, rude: 0.2 }, cus: ["cus_maren_01", "cus_maren_02"] },
    vespa:  { name: "베스파", share: 0, patience: 55, color: "#e8c25a", likes: "시큼하고 톡 쏘는 맛", ch: 2,
              persona: { calm: 0.3, hasty: 0.55, rude: 0.15 }, cus: ["cus_vespa_01", "cus_vespa_02"] },
  };
  var SHARE2 = { terran: 0.36, krag: 0.22, lumina: 0.12, maren: 0.15, vespa: 0.15 };      // 2장 손님 몫 (우리가 정함)
  function share(r) { return GB.state && GB.state.chN() === 2 ? SHARE2[r] || 0 : RACES[r].share; }
  var PERSONA = { calm: { name: "온순", icon: "🙂", patience: 1.15 }, hasty: { name: "급함", icon: "⏱", patience: 0.65 }, rude: { name: "시비", icon: "💢", patience: 0.9 } };

  // 식재료 17개 (시장 8개는 살 수 있음, 나머지는 사냥 재료 — 원가는 비교용)
  var ING = {
    ing_star_rice:      { name: "별쌀", price: 4, market: true },
    ing_meat:           { name: "가축 고기", price: 8, market: true },
    ing_oil:            { name: "기름", price: 3, market: true },
    ing_ice_crystal:    { name: "얼음 결정", price: 5, market: true },
    ing_nebula_honey:   { name: "성운꿀", price: 12, market: true },
    ing_crystal_fruit:  { name: "결정 과일", price: 14, market: true },
    ing_float_egg:      { name: "부유 달걀", price: 3, market: true },
    ing_tube_milk:      { name: "튜브 우유", price: 4, market: true },
    ing_star_bean:      { name: "별빛 원두", price: 6, market: true, pack: 12, unit: "잔" },      // 0.8.53 캠핑 스탭밀 모카포트 커피. ₵6에 한 봉지 = 12잔 (사용자 12-26). 창고에는 잔으로 세요
    ing_pipe_moss:      { name: "배관 이끼", price: 4, where: "배관구역" },
    ing_spore_mushroom: { name: "포자 버섯", price: 6, where: "배관구역" },
    ing_rust_snail:     { name: "녹슨 달팽이", price: 7, where: "배관구역" },
    ing_pipe_rat_meat:  { name: "배관쥐 고기", price: 9, where: "배관구역" },
    ing_gravel_potato:  { name: "자갈 감자", price: 4, where: "소행성대" },
    ing_mineral_salt:   { name: "광물 소금", price: 5, where: "소행성대" },
    ing_lava_pepper:    { name: "용암 고추", price: 6, where: "소행성대" },
    ing_meteor_crab:    { name: "운석 갑각 살", price: 12, where: "소행성대" },
    ing_king_crab:      { name: "철갑 대왕게 살", price: 40, where: "소행성대 보스" },
    // 2장 재료 (기획서 '2장 몬스터' 표). 값은 우리가 정함
    ing_ice_fish:       { name: "얼음 물고기", price: 10, where: "얼음 위성 바다", ch: 2 },
    ing_deep_kelp:      { name: "심해 해초", price: 7, where: "얼음 위성 바다", ch: 2 },
    ing_glow_shrimp:    { name: "발광 새우", price: 9, where: "얼음 위성 바다", ch: 2 },
    ing_frost_whale:    { name: "서리 고래 살", price: 45, where: "얼음 위성 바다 우두머리", ch: 2 },
    ing_acid_fruit:     { name: "산성 열매", price: 7, where: "벌집 하층", ch: 2 },
    ing_pollen:         { name: "꽃가루 덩이", price: 8, where: "벌집 하층", ch: 2 },
    ing_queen_honey:    { name: "여왕벌 꿀", price: 45, where: "벌집 하층 우두머리", ch: 2 },
    ing_shine_shell:    { name: "반짝 등껍질", price: 20, where: "벌집 하층", ch: 2, gearOnly: true },
  };

  /* 요리 21가지
     need: 재료 {id: 개수}, st: 조리대(burner 화구 / oven 화덕 / cold 냉각대), cook: 누가(any / krag / lumina)
     taste: 종족별 입맛 0 안 맞음 · 1 보통 · 2 딱 맞음 (기획서 종족 입맛에서 정한 1단계 기준값)
     unlock: { day } 그날부터 / { ing } 그 재료를 처음 얻으면 / { cook } 그 종족 요리사가 있으면 / { cold } 냉각대가 있으면 (큰 가게) */
  var D = function (id, name, tier, need, st, cook, cost, price, taste, unlock, time) {
    return { id: id, name: name, tier: tier, need: need, st: st, cook: cook, cost: cost, price: price, taste: taste, unlock: unlock, time: time };
  };
  var DISHES = [
    D("dish_star_riceball", "별쌀 주먹밥", 1, { ing_star_rice: 2 }, "burner", "any", 8, 24, { terran: 1, krag: 0, lumina: 0 }, { day: 1 }, 9),
    D("dish_float_friedrice", "둥실 달걀 볶음밥", 1, { ing_star_rice: 1, ing_float_egg: 1, ing_oil: 1 }, "burner", "any", 10, 34, { terran: 2, krag: 1, lumina: 0 }, { day: 1 }, 11),
    D("dish_tube_soup", "튜브 우유 수프", 1, { ing_tube_milk: 2, ing_star_rice: 1 }, "burner", "any", 12, 32, { terran: 2, krag: 0, lumina: 1 }, { day: 1 }, 11),
    D("dish_zero_g_omelet", "무중력 오믈렛", 1, { ing_float_egg: 2, ing_tube_milk: 1 }, "burner", "any", 10, 38, { terran: 1, krag: 0, lumina: 1 }, { day: 2 }, 12),
    D("dish_nebula_toast", "성운꿀 토스트", 1, { ing_star_rice: 1, ing_nebula_honey: 1 }, "burner", "any", 16, 42, { terran: 1, krag: 0, lumina: 2 }, { day: 3 }, 12),
    D("dish_station_set", "정거장 정식", 1, { ing_star_rice: 1, ing_meat: 1, ing_oil: 1 }, "burner", "any", 15, 40, { terran: 2, krag: 1, lumina: 0 }, { day: 4 }, 13),

    D("dish_gravity_noodle", "무중력 국수", 2, { ing_star_rice: 1, ing_pipe_moss: 1, ing_meat: 1 }, "burner", "any", 16, 45, { terran: 2, krag: 1, lumina: 0 }, { ing: "ing_pipe_moss" }, 14),
    D("dish_moss_bibimbap", "매운 이끼 비빔밥", 2, { ing_star_rice: 1, ing_pipe_moss: 1, ing_lava_pepper: 1 }, "burner", "any", 14, 42, { terran: 1, krag: 1, lumina: 0 }, { ing: "ing_lava_pepper" }, 13),
    D("dish_pebble_croquette", "자갈 감자 크로켓", 2, { ing_gravel_potato: 2, ing_float_egg: 1, ing_oil: 1 }, "burner", "any", 14, 44, { terran: 1, krag: 2, lumina: 0 }, { ing: "ing_gravel_potato" }, 14),
    D("dish_comet_dumpling", "별똥별 만두", 2, { ing_star_rice: 1, ing_meat: 1, ing_spore_mushroom: 1 }, "burner", "any", 18, 50, { terran: 2, krag: 1, lumina: 1 }, { ing: "ing_spore_mushroom" }, 15),
    D("dish_snail_butter", "녹슨 달팽이 버터구이", 2, { ing_rust_snail: 2, ing_tube_milk: 1 }, "burner", "any", 18, 52, { terran: 1, krag: 1, lumina: 0 }, { ing: "ing_rust_snail" }, 15),
    D("dish_pipe_skewer", "배관쥐 나선 꼬치", 2, { ing_pipe_rat_meat: 2, ing_oil: 1 }, "oven", "any", 21, 55, { terran: 1, krag: 2, lumina: 0 }, { ing: "ing_pipe_rat_meat" }, 16),

    D("dish_pebble_fry", "자갈 튀김", 3, { ing_gravel_potato: 2, ing_oil: 1 }, "burner", "krag", 11, 40, { terran: 1, krag: 2, lumina: 0 }, { cook: "krag" }, 12),
    D("dish_geode_bread", "정동석 빵", 3, { ing_star_rice: 2, ing_mineral_salt: 1, ing_oil: 1 }, "oven", "krag", 16, 50, { terran: 1, krag: 2, lumina: 0 }, { cook: "krag" }, 15),
    D("dish_lava_stew", "용암 스튜", 3, { ing_gravel_potato: 1, ing_lava_pepper: 1, ing_meat: 1 }, "oven", "krag", 18, 60, { terran: 1, krag: 2, lumina: 0 }, { cook: "krag" }, 16),
    D("dish_salt_crab", "운석 갑각 소금구이", 3, { ing_meteor_crab: 2, ing_mineral_salt: 1 }, "oven", "krag", 29, 90, { terran: 1, krag: 2, lumina: 0 }, { cook: "krag" }, 18),
    D("dish_moon_jelly", "달빛 젤리 푸딩", 3, { ing_nebula_honey: 1, ing_ice_crystal: 1 }, "cold", "lumina", 17, 55, { terran: 1, krag: 0, lumina: 2 }, { cook: "lumina", cold: true }, 13),
    D("dish_cloud_candy", "구름 솜사탕", 3, { ing_ice_crystal: 1, ing_nebula_honey: 1, ing_spore_mushroom: 1 }, "cold", "lumina", 23, 60, { terran: 1, krag: 0, lumina: 2 }, { cook: "lumina", cold: true }, 14),
    D("dish_crystal_tart", "결정 과일 타르트", 3, { ing_crystal_fruit: 1, ing_star_rice: 1, ing_oil: 1 }, "oven", "lumina", 21, 65, { terran: 1, krag: 0, lumina: 2 }, { cook: "lumina" }, 15),
    D("dish_nebula_ice", "성운꿀 결정 빙수", 3, { ing_ice_crystal: 1, ing_nebula_honey: 1, ing_crystal_fruit: 1 }, "cold", "lumina", 31, 85, { terran: 1, krag: 0, lumina: 2 }, { cook: "lumina", cold: true }, 15),

    D("dish_king_crab_steam", "철갑 대왕게 통찜", 4, { ing_king_crab: 2, ing_mineral_salt: 1, ing_lava_pepper: 1 }, "oven", "krag", 91, 220, { terran: 2, krag: 2, lumina: 1 }, { ing: "ing_king_crab", cook: "krag" }, 22),
    // ── 2장 요리 열 가지 (기획서 '2장: 광장 입점 심사'). 마렌 넷·베스파 넷·특선 둘. 값·입맛·시간은 우리가 정함
    //    book: 레시피북으로도 배워요(js/chapter/ch2.js). 책으로 배운 요리는 그 종족 요리사가 없어도 다른 요리사가 ★ 하나 낮게 만들어요
    D("dish_icefish_ferment", "얼음 물고기 발효회", 3, { ing_ice_fish: 2, ing_deep_kelp: 1 }, "cold", "maren", 27, 78, { terran: 1, krag: 0, lumina: 1, maren: 2, vespa: 0 }, { ing: "ing_ice_fish", cook: "maren" }, 16),
    D("dish_kelp_roll", "심해 해초 말이", 3, { ing_deep_kelp: 2, ing_star_rice: 1 }, "burner", "maren", 18, 58, { terran: 2, krag: 0, lumina: 1, maren: 2, vespa: 1 }, { ing: "ing_deep_kelp", cook: "maren", book: "sea" }, 14),
    D("dish_shrimp_tempura", "발광 새우 튀김", 3, { ing_glow_shrimp: 2, ing_oil: 1 }, "burner", "maren", 21, 64, { terran: 2, krag: 2, lumina: 0, maren: 2, vespa: 1 }, { ing: "ing_glow_shrimp", cook: "maren", book: "sea" }, 13),
    D("dish_whale_aged", "서리 고래 숙성회", 3, { ing_frost_whale: 1, ing_deep_kelp: 1 }, "cold", "maren", 52, 140, { terran: 1, krag: 1, lumina: 1, maren: 2, vespa: 0 }, { ing: "ing_frost_whale", cook: "maren" }, 18),
    D("dish_spore_sour", "포자버섯 새콤 볶음", 3, { ing_spore_mushroom: 2, ing_acid_fruit: 1, ing_oil: 1 }, "burner", "vespa", 22, 62, { terran: 1, krag: 1, lumina: 0, maren: 0, vespa: 2 }, { ing: "ing_acid_fruit", cook: "vespa" }, 13),
    D("dish_acid_sweet_meat", "산성 열매 탕수 고기", 3, { ing_meat: 1, ing_acid_fruit: 1, ing_oil: 1 }, "burner", "vespa", 18, 60, { terran: 2, krag: 1, lumina: 1, maren: 0, vespa: 2 }, { ing: "ing_acid_fruit", cook: "vespa", book: "hive" }, 15),
    D("dish_pollen_dumpling", "꽃가루 경단", 3, { ing_pollen: 1, ing_star_rice: 1, ing_nebula_honey: 1 }, "cold", "vespa", 23, 62, { terran: 1, krag: 0, lumina: 2, maren: 0, vespa: 2 }, { ing: "ing_pollen", cook: "vespa", book: "hive" }, 12),
    D("dish_queen_pickle", "여왕벌 꿀 산미 절임", 3, { ing_queen_honey: 1, ing_acid_fruit: 1 }, "cold", "vespa", 52, 140, { terran: 1, krag: 0, lumina: 2, maren: 1, vespa: 2 }, { ing: "ing_queen_honey", cook: "vespa" }, 16),
    D("dish_whale_roast", "서리 고래 통구이", 4, { ing_frost_whale: 2, ing_mineral_salt: 1 }, "oven", "any", 95, 230, { terran: 2, krag: 2, lumina: 1, maren: 2, vespa: 1 }, { ing: "ing_frost_whale" }, 22),
    D("dish_queen_cake", "여왕벌 꿀 벌집 케이크", 4, { ing_queen_honey: 1, ing_star_rice: 1, ing_tube_milk: 1 }, "oven", "any", 70, 210, { terran: 2, krag: 0, lumina: 2, maren: 1, vespa: 2 }, { ing: "ing_queen_honey" }, 20),
  ];
  // 1장 요리의 마렌·베스파 입맛 [마렌, 베스파] (우리가 정함. 다른 데서 더한 요리는 js/chapter/ch2.js 가 채워요)
  var TASTE2 = { dish_star_riceball: [1, 0], dish_float_friedrice: [0, 1], dish_tube_soup: [1, 0], dish_zero_g_omelet: [0, 0], dish_nebula_toast: [0, 1], dish_station_set: [1, 1],
    dish_gravity_noodle: [1, 1], dish_moss_bibimbap: [1, 2], dish_pebble_croquette: [0, 1], dish_comet_dumpling: [1, 1], dish_snail_butter: [1, 0], dish_pipe_skewer: [0, 1],
    dish_pebble_fry: [0, 1], dish_geode_bread: [0, 0], dish_lava_stew: [0, 1], dish_salt_crab: [2, 0], dish_moon_jelly: [1, 0], dish_cloud_candy: [0, 1], dish_crystal_tart: [0, 2], dish_nebula_ice: [1, 1],
    dish_king_crab_steam: [2, 1], dish_honey_mushroom: [0, 1], dish_salt_sherbet: [1, 2] };
  function taste2(d) { if (d.taste.maren == null) { var t = TASTE2[d.id] || [0, 0]; d.taste.maren = t[0]; d.taste.vespa = t[1]; } }
  DISHES.forEach(taste2);
  var DISH = {}; DISHES.forEach(function (d) { DISH[d.id] = d; });
  var STATION = { burner: "화구", oven: "화덕", cold: "냉각대" };

  /* 직원과 지원자 여섯. need = 고용 게시판에 나오는 조건 (평판이 되거나 그날이 되면)
     fight: 원정에 같이 갈 수 있는 사람. 나머지 셋은 가게 일만 해요 */
  var STAFF = {
    owner: { name: "지점장", race: "terran", cookId: "chr_owner_cook", walkId: "chr_owner_tray", speed: 1.0, skill: 0.5, wage: 0 },
    nari:  { name: "나리", race: "terran", cookId: "chr_nari_tray", walkId: "chr_nari_tray", speed: 1.35, skill: 0.35, wage: 320, role: "서빙", fight: true, like: "dish_float_friedrice",
             need: { day: 2 }, hello: "손이 빨라요! 원정도 계속 같이 갈래요.", perk: "접시를 빨리 날라요 · 원정에서 응원", note: ["원정은 함께,", "가게 일은 고용 후"] },
    dodam: { name: "도담", race: "terran", cookId: "chr_dodam_cook", walkId: "chr_dodam_stand", speed: 1.15, skill: 0.5, wage: 380, role: "요리사", like: "dish_station_set",
             need: { day: 4 }, hello: "볶음은 자신 있어요. 원정은 무서워서 가게만 볼게요.", perk: "화구 요리가 빨라요 · 가게 일만" },
    rock:  { name: "바위돌", race: "krag", cookId: "chr_rock_cook", walkId: "chr_rock_stand", speed: 0.8, skill: 0.75, wage: 450, role: "요리사", batch: 2, fight: true, like: "dish_pebble_fry",
             need: { day: 8, rep: ["krag", 56] }, hello: "…화덕, 맡겨 주시오.", perk: "화덕 요리를 두 접시씩 · 원정에서 앞을 막아요" },
    pebble:{ name: "조약돌", race: "krag", cookId: "chr_pebble_stand", walkId: "chr_pebble_stand", speed: 0.95, skill: 0.3, wage: 270, role: "서빙", like: "dish_geode_bread",
             need: { day: 11, rep: ["krag", 64] }, hello: "느려도 접시는 안 깨뜨려!", perk: "크라그 손님이 15% 더 기다려 줘요 · 가게 일만", calm: "krag" },
    ciel:  { name: "시엘", race: "lumina", cookId: "chr_ciel_cook", walkId: "chr_ciel_stand", speed: 1.0, skill: 0.7, wage: 450, role: "요리사", fight: true, like: "dish_nebula_toast",
             need: { day: 15, rep: ["lumina", 60] }, hello: "디저트라면 저예요! 앗, 접시…", perk: "달콤한 요리 솜씨 · 원정에서 치유" },
    // 2장 요리사 둘 (사용자 12-26 이름 "좋아, 그대로"). 오는 날·주급·솜씨는 우리가 정함. need.ch = 그 장부터
    haerang: { name: "해랑", race: "maren", cookId: "chr_haerang_cook", walkId: "chr_haerang_stand", speed: 0.95, skill: 0.75, wage: 480, role: "요리사", fight: true, like: "dish_icefish_ferment",      /* 0.9.4 원정도 가요 */
             need: { day: 30, ch: 2 }, hello: "회는 칼끝이 반이에요. 얼음 바다 생선은 저한테 맡기세요.", perk: "회·발효 요리 솜씨 · 마렌 손님 단골 만들기 · 원정(물 마법, 얕은 물을 평지처럼)" },
    wingka:  { name: "윙카", race: "vespa", cookId: "chr_wingka_cook", walkId: "chr_wingka_stand", speed: 1.3, skill: 0.6, wage: 480, role: "요리사", fight: true, like: "dish_acid_sweet_meat", dual: true,
             need: { day: 37, ch: 2, seen: "ing_pollen" }, hello: "윙! 두 손으로 두 접시! 바쁜 저녁은 저한테 맡겨요.", perk: "화구 요리 두 개를 한꺼번에 · 원정(바람 마법, 오르막을 평지처럼)" },
    bandi: { name: "반디", race: "lumina", cookId: "chr_bandi_stand", walkId: "chr_bandi_stand", speed: 1.5, skill: 0.3, wage: 340, role: "서빙", like: "dish_nebula_toast",
             need: { day: 18, rep: ["lumina", 66] }, hello: "제 머리칼 빛나죠? 손님도 금방 모여요.", perk: "제일 빨라요 · 들어오는 손님 +1%p · 가게 일만", lure: 0.01 },
  };

  // 손님 한 줄 리뷰 (만족도 구간별)
  var REVIEW = {
    terran: { good: ["국물이 몸을 녹여 주네요. 또 올게요!", "고향 식당 생각나는 맛이에요.", "지점장님 손이 빠르네요, 좋아요."],
              ok: ["무난하게 잘 먹었어요.", "배는 든든해요."],
              bad: ["너무 오래 기다렸어요…", "제 입엔 좀 별로였어요."] },
    krag:   { good: ["바삭함이 딱이야!", "소금 간 제대로다. 크하하!"],
              ok: ["먹을 만은 하군.", "조금 더 짰으면 좋겠어."],
              bad: ["싱거워서 혀가 잠들었다.", "크라그는 이렇게 오래 안 기다린다."] },
    lumina: { good: ["달콤해서 머리칼이 반짝여요 ✨", "차갑고 고와요. 행복해요."],
              ok: ["예쁘게 나왔네요.", "조금만 더 달면 좋겠어요."],
              bad: ["뜨겁고 짜서 힘들었어요…", "기다리다 빛이 꺼질 뻔했어요."] },
    maren:  { good: ["바다 냄새가 나요. 아가미가 웃어요.", "숙성이 딱 좋네요. 고향 생각나요."],
              ok: ["깔끔하게 먹었어요.", "조금 더 날것이었으면 해요."],
              bad: ["너무 익어서 바다가 안 느껴져요.", "물 밖에서 너무 오래 기다렸어요."] },
    vespa:  { good: ["톡 쏘는 게 날개까지 찌릿해요!", "새콤해서 겹눈이 다 반짝여요!"],
              ok: ["먹을 만해요. 윙.", "조금만 더 시큼했으면!"],
              bad: ["밍밍해요… 윙윙.", "너무 느려요! 벌써 세 바퀴는 날았어요."] },
  };

  return { RACES: RACES, SHARE2: SHARE2, share: share, taste2: taste2, PERSONA: PERSONA, ING: ING, DISHES: DISHES, DISH: DISH, STATION: STATION, STAFF: STAFF, REVIEW: REVIEW };
})();
