/* 0.9.4 새 몹 일곱 (사용자 12-31 시안 "오 다 좋아"). 모습은 블렌더로 빚은 3D (galaxy-bowl-assets/more-mon3d/), 표는 js/chapter/art3.js
   1장: 배관 문어(배관구역) · 구름 메추리(자갈 들판) · 소금 대합(소금 바다) · 모래 두더지(붉은 모래 사막) · 결정 산양(결정 산)
   2장: 서리 성게(얼음 위성 바다) · 꿀단지 개미(벌집 하층)
   특수기술은 시안대로(사용자가 고름). 능력치·전리품·경험치·어느 무리에 섞이는지는 우리가 정한 것
   새 규칙 넷은 js/battle2/rules.js: burrow 땅속 숨기 · high 높은 데서 들이받기 · thorn 가시 되받기 · goo 꿀 웅덩이. 먹물은 증기(fog)와 같은 규칙에 색만 달라요(ink) */
(function () {
  var B = GB.bdata, X = GB.b2dex, M = GB.b2data, NX = GB.b2next, o = function () { return Object.assign.apply(null, [{}].concat([].slice.call(arguments))); };
  var MON = {
    octo:   { name: "배관 문어", id: "mon_pipe_octo", hp: 34, atk: 6, def: 1, spd: 5, mv: 2, rng: 1, shape: "man", xp: 16, fog: true, ink: true,
              loot: [{ id: "ing_pipe_octo", min: 1, max: 2 }], tip: "치고 나면 앞쪽 3칸에 먹물을 뿜어요. 먹물 속은 명중 −20%. 옆이나 뒤로 가세요." },
    quail:  { name: "구름 메추리", id: "mon_cloud_quail", hp: 24, atk: 5, def: 0, spd: 9, mv: 4, rng: 1, shape: "man", xp: 12, shy: true,
              loot: [{ id: "ing_quail_egg", min: 2, max: 2 }, { id: "ing_nebula_honey", min: 1, max: 1, p: 0.2 }], tip: "겁이 많아서 두 차례 안에 못 잡으면 날아서 달아나요. 풀숲에 숨어서 다가가세요." },
    clam:   { name: "소금 대합", id: "mon_salt_clam", hp: 40, atk: 6, def: 3, spd: 2, mv: 1, rng: 2, shape: "line", xp: 20, shell: true,
              loot: [{ id: "ing_salt_clam", min: 1, max: 2 }, { id: "ing_mineral_salt", min: 1, max: 1, p: 0.3 }], tip: "껍데기를 닫으면 앞과 옆은 무기가 잘 안 들어요. 앞쪽 2칸에 물총을 쏴요. 뒤로 가거나 마법을 쓰세요." },
    mole:   { name: "모래 두더지", id: "mon_sand_mole", hp: 34, atk: 7, def: 1, spd: 6, mv: 3, rng: 1, shape: "man", xp: 18, burrow: true,
              loot: [{ id: "ing_ember_potato", min: 2, max: 2 }], tip: "두 차례에 한 번 땅속으로 숨었다가 누군가의 바로 옆에서 튀어나와 쳐요. 혼자 떨어져 있지 마세요." },
    goat:   { name: "결정 산양", id: "mon_crystal_goat", hp: 46, atk: 9, def: 2, spd: 5, mv: 3, rng: 1, shape: "man", xp: 22, high: 1.5, hike: true,
              loot: [{ id: "ing_goat_milk", min: 1, max: 2 }, { id: "ing_crystal_fruit", min: 1, max: 1, p: 0.3 }], tip: "비탈을 잘 타요. 높은 데서 들이받으면 1.5배로 아파요. 같은 높이나 더 높은 데에 서세요." },
    urchin: { name: "서리 성게", id: "mon_frost_urchin", hp: 50, atk: 10, def: 3, spd: 3, mv: 2, rng: 1, shape: "man", xp: 26, thorn: 0.3,
              loot: [{ id: "ing_frost_roe", min: 1, max: 1 }, { id: "ing_ice_crystal", min: 1, max: 1, p: 0.4 }], tip: "바로 옆에서 무기로 치면 가시에 찔려 준 피해의 30%를 돌려받아요. 총이나 마법으로 떨어져서 치세요." },
    ant:    { name: "꿀단지 개미", id: "mon_honey_ant", hp: 50, atk: 9, def: 2, spd: 4, mv: 2, rng: 1, shape: "man", xp: 26, goo: true,
              loot: [{ id: "ing_honey_drop", min: 2, max: 2 }, { id: "ing_nebula_honey", min: 1, max: 1, p: 0.3 }], tip: "맞으면 꿀단지가 터져 둘레 칸이 끈적해져요. 끈적한 칸은 걸음이 1 더 들어요(3차례)." },
  };
  var MX = { octo: { elm: "water", mag: 0, res: 2, luk: 5 }, quail: { elm: "wind", mag: 0, res: 3, luk: 9 }, clam: { elm: "earth", mag: 0, res: 3, luk: 3 }, mole: { elm: "fire", mag: 0, res: 2, luk: 6 },
             goat: { elm: "water", mag: 0, res: 3, luk: 5 }, urchin: { elm: "water", mag: 0, res: 4, luk: 4 }, ant: { elm: "earth", mag: 0, res: 3, luk: 4 } };
  var SP = {
    octo:   [["먹물 뿜기", "치고 나면 앞쪽 3칸이 먹물로 덮여요. 먹물 속은 명중 −20%.", "옆이나 뒤에 서세요. 바람 마법은 먹물을 걷어요."]],
    quail:  [["날아 달아나기", "알아챈 다음 두 차례 안에 못 잡으면 날아가 사라져요.", "풀숲에 숨어서 다가가 먼저 치세요."]],
    clam:   [["껍데기 닫기", "앞과 옆에서 무기로 치면 피해가 절반도 안 돼요.", "뒤로 돌아가거나 마법, 광선 너클을 쓰세요."], ["물총", "앞쪽 일자로 2칸까지 물을 쏴요.", "비스듬한 칸에 서세요."]],
    mole:   [["땅속 숨기", "두 차례에 한 번 땅속으로 숨었다가 누군가의 바로 옆에서 튀어나와요.", "서로 붙어 서면 튀어나올 자리가 줄어요."]],
    goat:   [["벼랑 들이받기", "자기보다 낮은 데 선 사람을 들이받으면 1.5배로 아파요.", "같은 높이나 더 높은 데에 서세요."], ["비탈 타기", "높은 데로 올라가도 걸음이 안 줄어요.", "높은 데를 먼저 차지하세요."]],
    urchin: [["가시 되받기", "바로 옆에서 무기로 치면 준 피해의 30%를 돌려받아요.", "총·활·마법으로 떨어져서 치세요."]],
    ant:    [["꿀단지 터짐", "맞을 때마다 자기 칸과 둘레 네 칸이 3차례 동안 끈적해져요. 그 칸은 걸음이 1 더 들어요.", "먼저 둘레를 비우고 떨어져서 치세요."]],
  };
  Object.keys(MON).forEach(function (k) { B.MON[k] = MON[k]; X.MON[k] = o(MON[k], MX[k], { sp: SP[k] }); });
  NX.MV.clam = NX.MV.urchin = 1;
  Object.assign(NX.XP, { octo: 20, quail: 14, clam: 26, mole: 24, goat: 28, urchin: 34, ant: 34 });
  // 무리 섞기: 필드마다 원래 무리 몇 자리를 새 몹으로 (주차 1~4)
  var MIX = {
    pipes:  [[["rat", "octo"], ["toad", "shroom"]], [["rat", "rat", "shroom"], ["snail", "octo"]], [["rat", "octo", "toad"], ["snail", "rat", "shroom"]], [["rat", "octo", "toad"], ["snail", "toad", "octo", "rat"]]],
    field:  [[["quail", "dillo"], ["dillo", "dillo"]], [["dillo", "quail", "rabbit"], ["dillo", "dillo"]], [["dillo", "quail", "dillo"], ["dillo", "crab", "rabbit"]], [["dillo", "dillo", "quail"], ["dillo", "dillo", "crab", "quail"]]],
    sea:    [[["crab", "rabbit"], ["clam", "toad"]], [["crab", "toad"], ["crab", "clam", "rabbit"]], [["crab", "toad", "clam"], ["crab", "crab", "toad"]], [["crab", "crab", "toad"], ["crab", "crab", "clam", "toad"]]],
    desert: [[["pepper", "mole"], ["dillo", "pepper"]], [["pepper", "dillo"], ["mole", "dillo", "rabbit"]], [["pepper", "mole", "rabbit"], ["dillo", "dillo", "pepper"]], [["pepper", "mole", "dillo"], ["pepper", "pepper", "mole", "dillo"]]],
    peak:   [[["goat", "crab"], ["crab", "pepper"]], [["crab", "goat"], ["crab", "pepper"]], [["crab", "pepper"], ["goat", "rabbit", "pepper"]], [["crab", "goat", "rabbit"], ["crab", "goat", "pepper"]]],
    ice:    [[["fish", "urchin"], ["seal", "fish"]], [["fish", "fish", "jelly"], ["seal", "urchin"]], [["seal", "jelly", "urchin"], ["seal", "fish", "fish"]], [["whale", "fish"], ["seal", "urchin", "jelly"]]],
    hive:   [[["bee", "vine"], ["ant", "bee"]], [["bee", "bee", "vine"], ["beetle", "ant"]], [["beetle", "bee", "ant"], ["beetle", "bee", "bee"]], [["queen", "bee", "bee"], ["ant", "vine", "bee"]]],
  };
  Object.keys(MIX).forEach(function (t) { if (M.THEME[t]) M.THEME[t].mons = MIX[t]; });
  // 메뉴 설명
  if (GB.dishTell && GB.dishTell.TEXT) Object.assign(GB.dishTell.TEXT, {
    dish_octo_stirfry: "배관 문어 다리를 먹기 좋게 썰어 센 불에 휘리릭 볶았어요. 쫄깃쫄깃 씹을수록 고소해요.",
    dish_quail_skewer: "구름 메추리알을 꼬치에 꿰어 노릇하게 튀겼어요. 겉은 바삭, 속은 몽글몽글해요.",
    dish_clam_noodle: "반죽을 얇게 밀어 썬 면을 소금 대합 국물에 끓였어요. 바다 냄새가 시원해요.",
    dish_ember_potato: "불씨 고구마를 화덕 숯불에 데굴데굴 굴려 구웠어요. 껍질을 까면 김이 모락모락 나요.",
    dish_potato_candy: "불씨 고구마를 튀겨 성운꿀에 버무린 맛탕이에요. 꿀이 실처럼 쭉 늘어나요.",
    dish_goat_icecream: "결정 산양유와 얼음 결정을 차갑게 휘저어 만든 아이스크림이에요. 산꼭대기처럼 하얗고 고와요.",
    dish_roe_bowl: "별쌀밥 위에 다시마를 깔고 서리 성게알을 듬뿍 올린 덮밥이에요. 마렌 손님이 눈을 반짝여요.",
    dish_roe_risotto: "튜브 우유로 별쌀을 천천히 저어 익히고 서리 성게알을 녹여 낸 크림 리조또예요.",
    dish_drop_jelly: "톡톡 꿀방울과 산성 열매즙을 굳힌 젤리예요. 씹으면 꿀방울이 입안에서 톡 터져요.",
    dish_drop_gangjeong: "바삭하게 튀긴 고기를 톡톡 꿀방울 소스에 버무린 강정이에요. 달콤하고 살짝 새콤해요.",
  });
})();

/* 0.9.4 단골 미라의 선물: 미라의 특별 요리를 배우면(st 5) 얼음 위성 바다 연료비가 ₵0 (기획서 2장 단골 표 "얼음 위성 연료비 무료") */
(function () {
  var A = GB.b2plan && GB.b2plan.AREA && GB.b2plan.AREA.ice; if (!A) return; var base = A.fuel;
  Object.defineProperty(A, "fuel", { configurable: true, enumerable: true, get: function () { var s = GB.state && GB.state.get && GB.state.get(), r = s && s.reg && s.reg.mira; return r && r.st >= 5 ? 0 : base; } });
  A.mira = true;
})();

/* 0.9.4 2장 새 장비 셋: 2장에서만 공방에 나와요. mat = 돈과 함께 드는 재료(사면 가방에서 빠져요, 팔 때는 돈만 65%)
   반짝 등껍질(벌집 하층 딱정벌레)이 처음으로 쓰임새가 생겨요. 이름·값·효과 숫자는 우리가 정함. 그림은 assets/<id>.webp (more-mon3d/gear3.py) */
(function () {
  var L = {
    gear_shell_guard: { name: "반짝 등껍질 갑옷", slot: "a", cost: 420, def: 4, res: 3, ch: 2, mat: { ing_shine_shell: 2 }, text: "방어 +4 · 정신력 +3" },
    gear_frost_spine: { name: "서리 가시 목걸이", slot: "x", cost: 380, hp: 12, crit: 0.04, ch: 2, mat: { ing_shine_shell: 1 }, text: "체력 +12 · 치명타 +4%" },
    gear_honey_glove: { name: "꿀방울 채집 장갑", slot: "x", cost: 360, pick: 1, luk: 4, ch: 2, mat: { ing_honey_drop: 2 }, text: "채집할 때 재료 1개 더 · 행운 +4" },
  };
  Object.keys(L).forEach(function (k) { GB.bdata.GEAR[k] = L[k]; if (GB.b2dex && GB.b2dex.GEAR) GB.b2dex.GEAR[k] = L[k]; });
  GB.gear094 = Object.keys(L);
})();

/* 0.9.4 해랑·윙카 원정: 2장 직원 둘도 지점장과 같이 원정을 가요 (고용한 뒤, 동료는 여전히 둘까지)
   능력치·마법·기술 고르기는 우리가 정함. 마법과 기술은 있던 것을 나눠 써요. 해랑 물(얕은 물을 평지처럼), 윙카 바람(오르막을 평지처럼) — js/battle2/rules.js hero() */
(function () {
  var B = GB.bdata, X = GB.b2dex, L = function (lv, id) { return { lv: lv, id: id }; };
  B.HERO.haerang = { name: "해랑", race: "maren", id: "chr_haerang_attack", hp: 76, atk: 9, def: 3, spd: 6, mv: 3, rng: 1, el: "slash", weapon: "파도 식칼",
    skills: [L(1, "bite"), L(1, "cleanse"), L(3, "tray")], extra: "slash" };
  B.HERO.wingka = { name: "윙카", race: "vespa", id: "chr_wingka_attack", hp: 66, atk: 9, def: 2, spd: 9, mv: 4, rng: 1, el: "slash", weapon: "꿀침 단검",
    skills: [L(1, "cheer"), L(1, "tray"), L(3, "bite")], extra: "slash" };
  function hero(k, elm, b, g, kind, magic) { return Object.assign({}, B.HERO[k], b, { elm: elm, el: "none", kind: kind, grow: g, magic: magic, skills: B.HERO[k].skills, w: "blade" }); }
  X.HERO.haerang = hero("haerang", "water", { atk: 9, def: 3, mag: 10, res: 6, spd: 6, luk: 5 }, { hp: 7, atk: 0.9, def: 0.7, mag: 1.1, res: 0.9, spd: 0.3, luk: 0.3 }, "slash",
    [L(1, "drop"), L(1, "rain"), L(4, "frost"), L(7, "m2")]);
  X.HERO.wingka = hero("wingka", "wind", { atk: 9, def: 2, mag: 9, res: 4, spd: 10, luk: 8 }, { hp: 6, atk: 1, def: 0.6, mag: 0.9, res: 0.7, spd: 0.5, luk: 0.6 }, "slash",
    [L(1, "gust"), L(1, "tail"), L(4, "twister"), L(7, "m2")]);
  X.TRAIT_RACE.maren = B.TRAIT_RACE.maren = { name: "물살 걸음", text: "얕은 물을 평지처럼 걸어요." };
  X.TRAIT_RACE.vespa = B.TRAIT_RACE.vespa = { name: "날갯짓", text: "오르막을 평지처럼 올라요." };
})();

