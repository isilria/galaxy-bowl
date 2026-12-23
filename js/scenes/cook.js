/* 직접 조리 — 2단계: 손가락(마우스)으로 하는 조리 동작 11가지
   썰기 · 다지기 · 다듬기 · 섞기 · 굽기 · 튀기기 · 화덕 · 끓이기/찌기 · 식히기/얼리기 · 뿌리기 · 담기
   - 동작 하나 2~6초, 요리 하나 2~5동작 (기획서 '조리 방식'과 '1장 요리 21가지 조리 과정')
   - 불 쓰는 동작은 먼저 도마 위 재료를 화구·냄비·냉각대로 끌어다 옮겨야 시작돼요
   - 화구 수는 가게에 산 화구 레인지를 따라감 (처음 2구 → 4구 → 6구)
   - 평가: 동작마다 완벽 · 좋음 · 아쉬움, 완벽이 절반 이상이면 ★3, 아쉬움 2개 이상이면 ★1 */
GB.scenes.cook = (function () {
  var A = function () { return GB.assets; };

  // ── 재료 색 (재료 그림이 생기기 전까지 코드로 그리는 덩어리 색)
  var ICOL = {
    ing_star_rice: "#f4efe2", ing_meat: "#cf6b5c", ing_oil: "#f2d36b", ing_ice_crystal: "#bfe9ff",
    ing_nebula_honey: "#c98bf0", ing_crystal_fruit: "#7fe0c9", ing_float_egg: "#fff0a8", ing_tube_milk: "#f2f4ff",
    ing_pipe_moss: "#6fae5a", ing_spore_mushroom: "#b9a2d6", ing_rust_snail: "#b8733e", ing_pipe_rat_meat: "#b5776a",
    ing_gravel_potato: "#c2a978", ing_mineral_salt: "#ece6f5", ing_lava_pepper: "#ff5a3a", ing_meteor_crab: "#ff8a6a",
    ing_king_crab: "#e0563c",
  };
  // 소스·가루 색
  var SAUCE = { cream: "#fff8ec", ketchup: "#e8443a", honey: "#b06ee8", red: "#ff6a3d", herb: "#7cc46a", salt: "#ffffff",
                gold: "#ffd36b", moon: "#fff4b0", sugar: "#ffffff", galaxy: "#9a7bff", comet: "#ffb15c" };

  // ── 요리 21가지 조리 과정
  //  공통 동작(썰기·섞기·굽기…)을 조합하고, 요리마다 그 요리에만 있는 '시그니처 동작'(sig) 하나를 둬요.
  //  쉬운 요리 2~3단계 → 어려운 요리 5~6단계. 어려운 요리는 냄비·찜통·화덕을 올려 둔 채(bgstart)
  //  다른 손질을 하다가, 다 되면 아이콘을 눌러 꺼내는(bgcollect) 동시 처리가 붙어요.
  //  [동작, 이름, 옵션]
  var R = {
    // 1단계 기본 요리
    dish_star_riceball:   [["stir", "별쌀 버무리기", { ing: "ing_star_rice", b: "ing_mineral_salt", laps: 2 }],
                           ["press", "꾹꾹 쥐어 삼각형 만들기", { ing: "ing_star_rice", sig: true }]],
    dish_float_friedrice: [["stir", "둥실 달걀 풀기", { ing: "ing_float_egg", b: "ing_float_egg", laps: 2, float: true }],
                           ["grill", "웍 흔들어 공중 볶기", { ing: "ing_star_rice", flips: 3, toss: true, sig: true }],
                           ["plate", "담기", { ing: "ing_star_rice" }]],
    dish_tube_soup:       [["squeeze", "튜브 우유 쭉 짜기", { ing: "ing_tube_milk", sig: true }],
                           ["boil", "보글보글 끓이기", { ing: "ing_tube_milk" }],
                           ["sprinkle", "크림 나선 그리기", { pat: "spiral", col: "cream" }]],
    dish_zero_g_omelet:   [["catch", "떠다니는 달걀 잡기", { ing: "ing_float_egg", sig: true }],
                           ["grill", "한 번 뒤집기", { ing: "ing_float_egg", flips: 1 }],
                           ["sprinkle", "케첩 고리 그리기", { pat: "ring", col: "ketchup" }]],
    dish_nebula_toast:    [["slice", "별쌀 빵 썰기", { ing: "ing_star_rice", cuts: 2 }],
                           ["grill", "노릇하게 굽기", { ing: "ing_star_rice", flips: 1 }],
                           ["sprinkle", "성운꿀 늘어뜨리기", { pat: "swirl", col: "honey", pour: true, sig: true }]],
    dish_station_set:     [["bgstart", "국 올려 두기", { ing: "ing_tube_milk", station: "pot", dur: 7 }],
                           ["slice", "고기 썰기", { ing: "ing_meat", cuts: 2 }],
                           ["grill", "고기 굽기", { ing: "ing_meat", flips: 1 }],
                           ["bgcollect", "국 내리기", {}],
                           ["plate", "칸마다 맞춰 담기", { match: true, sig: true }]],
    // 2단계 사냥 재료 요리
    dish_gravity_noodle:  [["stir", "무중력 반죽 띄우기", { ing: "ing_star_rice", b: "ing_pipe_moss", laps: 2, float: true }],
                           ["pull", "면 쭉쭉 뽑기", { ing: "ing_star_rice", sig: true }],
                           ["boil", "면 삶기", { ing: "ing_star_rice" }],
                           ["plate", "담기", { ing: "ing_pipe_moss" }]],
    dish_moss_bibimbap:   [["scrub", "배관 이끼 다듬기", { ing: "ing_pipe_moss" }],
                           ["slice", "용암 고추 썰기", { ing: "ing_lava_pepper", cuts: 2 }],
                           ["stir", "이쪽저쪽 비비기", { ing: "ing_star_rice", b: "ing_lava_pepper", laps: 4, alt: true, sig: true }],
                           ["sprinkle", "매운 소스 고리", { pat: "ring", col: "red" }]],
    dish_pebble_croquette:[["scrub", "자갈 감자 닦기", { ing: "ing_gravel_potato" }],
                           ["mince", "으깨기", { ing: "ing_gravel_potato" }],
                           ["roll", "빵가루에 데굴데굴 굴리기", { ing: "ing_gravel_potato", sig: true }],
                           ["fry", "튀기기", { ing: "ing_gravel_potato" }]],
    dish_comet_dumpling:  [["mince", "소 다지기", { ing: "ing_meat" }],
                           ["pinch", "별 모양으로 다섯 번 집기", { ing: "ing_star_rice", sig: true }],
                           ["bgstart", "찜통에 올려 두기", { ing: "ing_star_rice", station: "steam", dur: 7 }],
                           ["sprinkle", "접시에 혜성 꼬리 그리기", { pat: "comet", col: "comet" }],
                           ["bgcollect", "찜통 내리기", {}]],
    dish_snail_butter:    [["twist", "달팽이 살살 비틀어 꺼내기", { ing: "ing_rust_snail", sig: true }],
                           ["scrub", "녹슨 껍데기 닦기", { ing: "ing_rust_snail" }],
                           ["grill", "버터에 굽기", { ing: "ing_rust_snail", flips: 1 }],
                           ["sprinkle", "허브 가루 뿌리기", { pat: "zigzag", col: "herb" }]],
    dish_pipe_skewer:     [["slice", "배관쥐 고기 썰기", { ing: "ing_pipe_rat_meat", cuts: 2 }],
                           ["plate", "꼬치에 꿰기", { ing: "ing_pipe_rat_meat", items: 3, skewer: true }],
                           ["sprinkle", "나선 양념 감기", { pat: "helix", col: "red", skewer: true, sig: true }],
                           ["oven", "화덕에 굽기", { ing: "ing_pipe_rat_meat" }]],
    // 3단계 종족 요리 (크라그·루미나 요리사)
    dish_pebble_fry:      [["scrub", "자갈 감자 닦기", { ing: "ing_gravel_potato" }],
                           ["slice", "썰기", { ing: "ing_gravel_potato", cuts: 2 }],
                           ["fry", "두 번 튀겨 아주 바삭하게", { ing: "ing_gravel_potato", narrow: true, twice: true, sig: true }],
                           ["sprinkle", "광물 소금 뿌리기", { pat: "zigzag", col: "salt" }]],
    dish_geode_bread:     [["stir", "광물 반죽", { ing: "ing_star_rice", b: "ing_mineral_salt", laps: 3 }],
                           ["oven", "화덕에 굽기", { ing: "ing_star_rice" }],
                           ["split", "쩍 갈라 결정 보이기", { ing: "ing_star_rice", sig: true }],
                           ["sprinkle", "결정 가루 뿌리기", { pat: "zigzag", col: "galaxy" }]],
    dish_lava_stew:       [["slice", "감자·고기 썰기", { ing: "ing_gravel_potato", cuts: 2 }],
                           ["bgstart", "센불에 올려 두기", { ing: "ing_lava_pepper", station: "pot", dur: 8 }],
                           ["pop", "넘치는 용암 거품 터뜨리기", { sig: true }],
                           ["bgcollect", "스튜 내리기", {}],
                           ["sprinkle", "고추 가루 뿌리기", { pat: "zigzag", col: "red" }]],
    dish_salt_crab:       [["scrub", "갑각 손질", { ing: "ing_meteor_crab" }],
                           ["paint", "소금 껍질로 덮기", { ing: "ing_meteor_crab", sig: true }],
                           ["oven", "화덕에 굽기", { ing: "ing_meteor_crab" }],
                           ["plate", "담기", { ing: "ing_meteor_crab" }]],
    dish_moon_jelly:      [["stir", "꿀 젤리 섞기", { ing: "ing_nebula_honey", b: "ing_ice_crystal", laps: 2 }],
                           ["freeze", "흔들어 굳히기", { ing: "ing_nebula_honey" }],
                           ["flick", "틀 뒤집어 톡 빼기", { ing: "ing_nebula_honey", sig: true }],
                           ["sprinkle", "초승달 무늬", { pat: "crescent", col: "moon" }]],
    dish_cloud_candy:     [["boil", "꿀 녹이기", { ing: "ing_nebula_honey" }],
                           ["stir", "막대에 구름 감기", { ing: "ing_ice_crystal", b: "ing_nebula_honey", laps: 4, fast: true, cloud: true, sig: true }],
                           ["freeze", "살짝 식히기", { ing: "ing_ice_crystal" }],
                           ["sprinkle", "설탕 비 뿌리기", { pat: "zigzag", col: "sugar" }]],
    dish_crystal_tart:    [["stir", "타르트 반죽", { ing: "ing_star_rice", b: "ing_oil", laps: 2 }],
                           ["bgstart", "화덕에 넣어 두기", { ing: "ing_star_rice", station: "oven", dur: 8 }],
                           ["slice", "결정 과일 비스듬히 각 썰기", { ing: "ing_crystal_fruit", cuts: 3, angle: 0.5, sig: true }],
                           ["bgcollect", "타르트 꺼내기", {}],
                           ["plate", "보석처럼 담기", { ing: "ing_crystal_fruit", items: 3 }]],
    dish_nebula_ice:      [["freeze", "흔들어 얼리기", { ing: "ing_ice_crystal" }],
                           ["stir", "빙수기 손잡이 돌리기", { ing: "ing_ice_crystal", b: "ing_ice_crystal", laps: 3, crank: true, sig: true }],
                           ["sprinkle", "은하 소용돌이", { pat: "spiral", col: "galaxy" }],
                           ["plate", "결정 과일 올리기", { ing: "ing_crystal_fruit" }]],
    // 4단계 특선
    dish_king_crab_steam: [["crack", "껍데기 약한 곳 두드리기", { ing: "ing_king_crab", sig: true }],
                           ["slice", "다리 썰기", { ing: "ing_king_crab", cuts: 2 }],
                           ["bgstart", "통째로 찜통에 올려 두기", { ing: "ing_king_crab", station: "steam", dur: 9 }],
                           ["stir", "소금 고추 양념 섞기", { ing: "ing_mineral_salt", b: "ing_lava_pepper", laps: 2 }],
                           ["sprinkle", "접시에 양념 고리", { pat: "ring", col: "red" }],
                           ["bgcollect", "찜통 내리기", {}],
                           ["plate", "담기", { ing: "ing_king_crab" }]],
  };
  var HINT = {
    slice: "점선을 따라 쭉 그어요",
    mince: "빠르게 톡톡 눌러 노란 칸까지 채우고 멈춰요",
    scrub: "재료 위를 문질러 얼룩을 다 벗겨요",
    stir: "그릇 안에서 같은 빠르기로 빙글빙글 원을 그려요",
    grill: "재료를 팬으로 끌어다 놓고, 초록일 때 눌러 뒤집어요",
    fry: "재료를 기름으로 끌어다 놓고, 꾹 누르고 있다가 황금색일 때 떼요",
    oven: "다이얼을 돌려 초록에 맞추고 재료를 화덕으로 끌어다 넣어요. 종이 울리면 눌러 꺼내요",
    boil: "재료를 냄비나 찜통으로 끌어다 놓고, 불이 약해지면 톡톡 눌러 초록 칸을 지켜요",
    freeze: "재료를 냉각대로 끌어다 놓고, 좌우로 빠르게 흔들어 서리를 채워요",
    sprinkle: "점선 무늬를 따라 그려요. 그린 길 그대로 소스가 올라가요",
    plate: "재료를 접시 위 그림자 자리로 끌어다 놓아요",
    press: "꾹 누르고 있다가 초록 칸에서 떼요. 세 번 쥐면 삼각형이 돼요",
    squeeze: "튜브를 아래에서 위로 쭉 훑어 짜요. 노란 줄까지 채우고 멈춰요",
    catch: "둥실 떠다니는 달걀을 눌러 잡아요. 위로 날아가기 전에!",
    pull: "가운데 반죽을 바깥으로 쭉 끌어 면을 뽑아요. 네 번",
    roll: "감자 덩어리를 빵가루 위로 끌고 다니며 골고루 묻혀요",
    pinch: "빛나는 귀퉁이를 고리가 작아졌을 때 눌러 집어요",
    twist: "달팽이를 잡고 천천히 빙글 돌려 꺼내요. 너무 빨리 돌리면 끊어져요",
    split: "빵 가운데를 옆으로 끌어 쩍 갈라요. 초록 칸에서 손을 떼요",
    pop: "솟아오르는 용암 거품을 커지기 전에 눌러 터뜨려요",
    paint: "손가락으로 문질러 소금을 게 위에 빈틈없이 덮어요",
    flick: "틀을 아래로 휙 쓸어내려 젤리를 빼요. 너무 세게 하면 찌그러져요",
    bgstart: "재료를 냄비·찜통·화덕으로 끌어다 올려 두세요. 익는 동안 다음 손질을 해요",
    bgcollect: "오른쪽 위 아이콘이 반짝이면 눌러 꺼내요",
    crack: "빛나는 금을 반짝일 때 눌러 톡 두드려요",
  };
  var SIG_HINT = {   // 시그니처 동작의 변형
    toss: "웍을 위로 휙 쓸어 올려 밥을 공중에 띄워요. 초록일 때",
    pour: "꿀을 무늬 따라 늘어뜨려요. 꿀 양은 노란 칸까지",
    match: "모양이 같은 칸에 끌어다 놓아요",
    alt: "화살표 방향대로 한 바퀴씩 번갈아 비벼요",
    cloud: "막대 둘레를 빠르게 빙글빙글 돌려 구름을 감아요",
    crank: "손잡이를 빙글빙글 돌려 얼음을 갈고, 노란 줄에서 멈춰요",
    angle: "비스듬한 점선을 따라 그어요",
    twice: "한 번 튀기고, 잠깐 쉬었다가 한 번 더 튀겨요",
    helix: "꼬치를 감싸는 물결 무늬를 따라 그려요",
  };
  function hintOf(sp) {
    var o = sp.opt || {};
    for (var k in SIG_HINT) if (o[k]) return SIG_HINT[k];
    return HINT[sp.kind];
  }
  var STATION_OF = { grill: "pan", fry: "fryer", boil: "pot", freeze: "cold", bgstart: "bg" };

  // 물약: 조리 동작 두 개씩 (물약 공방에서 '직접 만들기')
  var BREW = {
    item_honey_potion:    [["stir", "꿀과 얼음 가루 섞기", { ing: "ing_nebula_honey", b: "ing_ice_crystal", laps: 3 }], ["boil", "약한 불에 달이기", { ing: "ing_nebula_honey" }]],
    item_rice_potion:     [["mince", "별쌀 곱게 빻기", { ing: "ing_star_rice" }], ["stir", "꿀물에 풀기", { ing: "ing_star_rice", b: "ing_nebula_honey", laps: 3 }]],
    item_lava_potion:     [["slice", "용암 고추 썰기", { ing: "ing_lava_pepper", cuts: 3 }], ["boil", "부글부글 끓이기", { ing: "ing_lava_pepper" }]],
    item_crystal_potion:  [["mince", "결정 과일 으깨기", { ing: "ing_crystal_fruit" }], ["freeze", "흔들어 차갑게", { ing: "ing_crystal_fruit" }]],
    item_moss_potion:     [["scrub", "이끼 깨끗이 씻기", { ing: "ing_pipe_moss" }], ["stir", "우유에 섞기", { ing: "ing_pipe_moss", b: "ing_tube_milk", laps: 3 }]],
    item_mushroom_potion: [["mince", "버섯 잘게 다지기", { ing: "ing_spore_mushroom" }], ["boil", "진하게 달이기", { ing: "ing_spore_mushroom" }]],
    item_snail_potion:    [["twist", "달팽이 살살 꺼내기", { ing: "ing_rust_snail" }], ["stir", "기름에 끈끈하게 젓기", { ing: "ing_rust_snail", b: "ing_oil", laps: 3 }]],
  };

  function stepsFor(dishId) {
    var r = R[dishId] || BREW[dishId];
    if (!r) {   // 혹시 빠진 요리: 섞기 → 굽기 → 담기
      var d = GB.data.DISH[dishId], ing = d ? Object.keys(d.need)[0] : "ing_star_rice";
      r = [["stir", "섞기", { ing: ing, laps: 2 }], ["grill", "굽기", { ing: ing, flips: 1 }], ["plate", "담기", { ing: ing }]];
    }
    return r.map(function (x) { return { kind: x[0], name: x[1], opt: x[2] || {} }; });
  }

  // ── 도우미
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function hex(c) { c = c.replace("#", ""); return [parseInt(c.substr(0, 2), 16), parseInt(c.substr(2, 2), 16), parseInt(c.substr(4, 2), 16)]; }
  function mix(c1, c2, t) { var a = hex(c1), b = hex(c2); return "rgb(" + [0, 1, 2].map(function (i) { return Math.round(lerp(a[i], b[i], clamp(t, 0, 1))); }).join(",") + ")"; }
  // 익음 정도 0→1 : 원래색 → 노릇 → 탄 갈색
  function cookCol(base, d) { return d < 0.7 ? mix(base, "#e0a64a", d / 0.7) : mix("#e0a64a", "#4a2a14", (d - 0.7) / 0.3); }
  function grade(q) { return q >= 0.8 ? "완벽" : q >= 0.5 ? "좋음" : "아쉬움"; }
  function relaxed() { return !!(GB.state.get().relaxedCook); }
  function dist(a, b, c, d) { return Math.hypot(a - c, b - d); }
  function avg(a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : 0; }

  function blob(ctx, x, y, rx, ry, col, seed) {
    ctx.save();
    ctx.fillStyle = col; ctx.strokeStyle = "rgba(40,20,10,.35)"; ctx.lineWidth = Math.max(1.5, rx * 0.05);
    ctx.beginPath(); ctx.ellipse(x, y, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.35)";
    ctx.beginPath(); ctx.ellipse(x - rx * 0.35, y - ry * 0.35, Math.max(1, rx * 0.28), Math.max(1, ry * 0.18), -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(60,30,10,.18)";
    for (var i = 0; i < 4; i++) {
      var a = (seed || 1) * 2.3 + i * 1.7;
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * rx * 0.5, y + Math.sin(a) * ry * 0.45, Math.max(1.5, rx * 0.06), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  function dashed(ctx, pts, col, w) {
    ctx.save(); ctx.strokeStyle = col || "rgba(255,255,255,.8)"; ctx.lineWidth = w || 3; ctx.setLineDash([8, 8]); ctx.lineCap = "round";
    ctx.beginPath(); pts.forEach(function (p, i) { if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }); ctx.stroke(); ctx.restore();
  }
  function stroke(ctx, pts, col, w) {
    if (pts.length < 2) return;
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); pts.forEach(function (p, i) { if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }); ctx.stroke(); ctx.restore();
  }
  function vgauge(ctx, x, y, w, h, v, zones) {
    var a = A();
    ctx.save();
    ctx.fillStyle = "rgba(10,12,30,.55)"; a.roundRect(ctx, x, y, w, h, w / 2); ctx.fill();
    zones.forEach(function (z) { ctx.fillStyle = z.col; ctx.fillRect(x + 3, y + h * (1 - z.b), w - 6, h * (z.b - z.a)); });
    ctx.fillStyle = "#fff"; ctx.fillRect(x - 4, y + h * (1 - clamp(v, 0, 1)) - 2, w + 8, 4);
    ctx.restore();
  }
  function hgauge(ctx, x, y, w, h, v, zones) {
    var a = A();
    ctx.save();
    ctx.fillStyle = "rgba(10,12,30,.55)"; a.roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
    zones.forEach(function (z) { ctx.fillStyle = z.col; ctx.fillRect(x + w * z.a, y + 3, w * (z.b - z.a), h - 6); });
    ctx.fillStyle = "#fff"; a.roundRect(ctx, x + w * clamp(v, 0, 1) - 3, y - 4, 6, h + 8, 3); ctx.fill();
    ctx.restore();
  }
  var GREEN = "rgba(139,232,168,.75)", YEL = "rgba(255,213,120,.9)", RED = "rgba(255,122,138,.55)";

  // ── 조리대 그리기
  function board(ctx, L) {
    var a = A();
    ctx.save();
    ctx.fillStyle = "#b98a58"; a.roundRect(ctx, L.cx - L.s * 0.42, L.cy - L.s * 0.28, L.s * 0.84, L.s * 0.56, L.s * 0.05); ctx.fill();
    ctx.strokeStyle = "rgba(90,55,25,.35)"; ctx.lineWidth = 2;
    for (var i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(L.cx - L.s * 0.4, L.cy - L.s * 0.28 + i * L.s * 0.11); ctx.lineTo(L.cx + L.s * 0.4, L.cy - L.s * 0.26 + i * L.s * 0.11); ctx.stroke(); }
    ctx.restore();
  }
  function bowl(ctx, x, y, r) {
    ctx.save();
    ctx.fillStyle = "#e9eef8"; ctx.beginPath(); ctx.arc(x, y, r * 1.08, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#c8d2e6"; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function plateDraw(ctx, x, y, r) {
    ctx.save();
    ctx.fillStyle = "#f7f7fb"; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.72, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#cfd5e6"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y, r * 0.72, r * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  // 화구 레인지 (산 만큼 구멍). 쓰는 화구 하나에 불꽃
  function range(ctx, L, t, active, heat) {
    var a = A();
    ctx.save();
    ctx.fillStyle = "#3b4058"; a.roundRect(ctx, L.rx, L.ry, L.rw, L.rh, 14); ctx.fill();
    ctx.fillStyle = "#2a2e42"; a.roundRect(ctx, L.rx + 6, L.ry + L.rh - 18, L.rw - 12, 12, 6); ctx.fill();
    L.slots.forEach(function (sl, i) {
      ctx.strokeStyle = "#9aa3c4"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(sl.x, sl.y, sl.r, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(sl.x, sl.y, sl.r * 0.55, 0, Math.PI * 2); ctx.stroke();
      if (i === active && heat > 0) {   // 불꽃
        for (var k = 0; k < 10; k++) {
          var an = k / 10 * Math.PI * 2, fl = sl.r * (0.25 + 0.18 * heat * (0.7 + 0.3 * Math.sin(t * 18 + k * 2)));
          ctx.fillStyle = k % 2 ? "rgba(90,170,255,.9)" : "rgba(255,170,80,.9)";
          ctx.beginPath(); ctx.ellipse(sl.x + Math.cos(an) * sl.r * 0.62, sl.y + Math.sin(an) * sl.r * 0.62, 3, Math.max(1, fl * 0.5), an + Math.PI / 2, 0, Math.PI * 2); ctx.fill();
        }
      }
    });
    ctx.restore();
    a.label(ctx, L.burners + "구 화구", L.rx + L.rw / 2, L.ry - 12, 12);
  }

  // ── 동작 만들기
  function makeMotion(step, L) {
    var o = step.opt, slow = (relaxed() ? 1.5 : 1) * (GB.crew.tired("owner") ? 0.85 : 1);     // 지점장이 많이 지치면 시간이 조금 짧아져요
    var m = { kind: step.kind, t: 0, done: false, res: null, need: STATION_OF[step.kind] || null };
    m.placed = !m.need;
    m.ing = o.ing || "ing_star_rice"; m.col = ICOL[m.ing] || "#e0c48a";
    m.finish = function (q) { if (m.done) return; m.done = true; m.res = q === null ? null : typeof q === "string" ? q : grade(q); };
    m.limit = 6 * slow;
    // 불 쓰는 동작: 먼저 도마에서 조리대로 끌어 옮기기 (이 동안은 시간이 안 흘러요)
    m.carry = { x: L.boardX, y: L.boardY, held: false };
    m.ptrCarry = function (ty, x, y) {
      var c = m.carry, tgt = targetOf(m, L);
      if (ty === "down" && dist(x, y, c.x, c.y) < L.s * 0.14) c.held = true;
      else if (ty === "move" && c.held) { c.x = x; c.y = y; }
      else if (ty === "up" && c.held) {
        c.held = false;
        if (dist(c.x, c.y, tgt.x, tgt.y) < tgt.r * 1.4) { m.placed = true; m.dropT = 0.35; GB.sfx.play("place"); }
        else m.back = 0.3;
      }
    };
    var K = KINDS[step.kind];
    K.init(m, o, L, slow);
    m.cnt = 0; m.mv = 0; m.lp = null; m.sndT = 0;
    m.update = function (dt) {
      if (!m.placed) { if (m.back) { m.back = Math.max(0, m.back - dt); var c = m.carry; c.x = lerp(c.x, L.boardX, 0.3); c.y = lerp(c.y, L.boardY, 0.3); } return; }
      if (m.dropT) m.dropT = Math.max(0, m.dropT - dt);
      m.t += dt; K.update(m, dt, L);
      if (!m.done && m.t > m.limit) K.timeout(m, L);
      motionSound(m, dt);
    };
    m.ptr = function (ty, x, y) {
      if (m.done) return; if (!m.placed) return m.ptrCarry(ty, x, y);
      if (ty === "down") { m.lp = { x: x, y: y }; if (DOWN_SND[m.kind]) GB.sfx.play(DOWN_SND[m.kind]); }
      else if (ty === "move" && m.lp) {   // 문지르고 젓는 동작은 손이 움직인 만큼 소리
        m.mv += dist(x, y, m.lp.x, m.lp.y); m.lp = { x: x, y: y };
        if (m.mv > L.s * 0.2) { m.mv = 0; if (MOVE_SND[m.kind]) GB.sfx.play(MOVE_SND[m.kind]); }
      } else if (ty === "up") m.lp = null;
      K.ptr(m, ty, x, y, L);
    };
    m.draw = function (ctx, t) { K.draw(m, ctx, L, t); if (!m.placed) drawCarry(m, ctx, L, t); };
    return m;
  }
  // ── 소리: 동작이 한 번 맞을 때, 손이 움직일 때, 불 위에 있는 동안
  var EVT_SND = { slice: "chop", mince: "chop", grill: "flip", press: "squish", squeeze: "squish", catch: "pop", pinch: "pop", flick: "pop",
                  pop: "pop", crack: "crack", split: "crack", pull: "stretch", plate: "place", oven: "click", fry: "bubble", sprinkle: "pour", stir: "swish" };
  var MOVE_SND = { stir: "swish", scrub: "scrub", paint: "swish", sprinkle: "pour", roll: "swish", twist: "swish", freeze: "shake", pull: "stretch" };
  var DOWN_SND = { oven: "click", plate: "tap", catch: "tap" };
  function motionSound(m, dt) {
    var c = (m.qs ? m.qs.length : 0) + (m.k || 0) + (m.n || 0) + (m.f || 0) + (m.laps || 0);
    if (c > m.cnt) { m.cnt = c; if (EVT_SND[m.kind]) GB.sfx.play(EVT_SND[m.kind]); }
    if (m.done) return;
    m.sndT -= dt;
    if (m.sndT > 0) return;
    if (m.kind === "grill" && !m.air) { GB.sfx.play("sizzle"); m.sndT = 0.35; }
    else if (m.kind === "fry" && m.hold) { GB.sfx.play("bubble"); m.sndT = 0.13; }
    else if (m.kind === "boil") { GB.sfx.play("bubble"); m.sndT = 0.45; }
  }
  function targetOf(m, L) {
    if (m.need === "cold") return { x: L.cx + L.s * 0.12, y: L.cy, r: L.s * 0.2 };
    if (m.need === "bg") return { x: L.bgX, y: L.bgY, r: L.bgR };
    var sl = L.slots[L.useSlot]; return { x: sl.x, y: sl.y, r: Math.max(sl.r, L.s * 0.08) };
  }
  function drawCarry(m, ctx, L, t) {
    var a = A(), tgt = targetOf(m, L), c = m.carry;
    ctx.save();
    ctx.setLineDash([6, 6]); ctx.strokeStyle = "rgba(255,213,120,.95)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(tgt.x, tgt.y, tgt.r * (1.1 + 0.08 * Math.sin(t * 6)), 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    ctx.save(); ctx.fillStyle = "#b98a58"; a.roundRect(ctx, L.boardX - L.s * 0.14, L.boardY - L.s * 0.09, L.s * 0.28, L.s * 0.18, 10); ctx.fill(); ctx.restore();
    blob(ctx, c.x, c.y - (c.held ? 8 : 0), L.s * 0.08, L.s * 0.06, m.col, 3);
    if (!c.held) {   // 손가락 안내: 도마 → 조리대
      var k = (t * 0.7) % 1, hx = lerp(L.boardX, tgt.x, k), hy = lerp(L.boardY, tgt.y, k);
      ctx.save(); ctx.globalAlpha = 0.9 * (1 - k); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(hx, hy, 11, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    a.label(ctx, "재료를 끌어다 옮겨요", L.boardX, L.boardY + L.s * 0.13, 13);
    if (m.need === "bg") a.label(ctx, BG_NAME[m.station] + " 자리", tgt.x, tgt.y + tgt.r * 1.5, 12);
  }

  var KINDS = {};

  // 1) 썰기
  KINDS.slice = {
    init: function (m, o, L, slow) {
      m.cuts = o.cuts || 2; m.k = 0; m.qs = []; m.limit = (2.4 * m.cuts + 2) * slow; m.sep = 0; m.geode = o.geode;
      m.bw = L.s * 0.5; m.bh = L.s * 0.24; m.stroke = [];
      m.lineX = function (i) { return L.cx - m.bw / 2 + m.bw * (i + 1) / (m.cuts + 1); };
      m.tol = L.s * (relaxed() ? 0.06 : 0.045); m.ang = o.angle || 0;
      // 비스듬한 칼질: 선 위의 점 p(t) = (lineX + t·sin a, cy + t·cos a)
      m.off = function (i, x, y) { var dx = x - m.lineX(i), dy = y - L.cy; return { along: dx * Math.sin(m.ang) + dy * Math.cos(m.ang), perp: Math.abs(dx * Math.cos(m.ang) - dy * Math.sin(m.ang)) }; };
    },
    update: function (m, dt) { m.sep = lerp(m.sep, m.ang ? 0 : m.k, 0.15); if (m.knife) m.knife = Math.max(0, m.knife - dt * 3); },
    timeout: function (m) { while (m.qs.length < m.cuts) m.qs.push(0); m.finish(avg(m.qs)); },
    ptr: function (m, ty, x, y, L) {
      if (ty === "down") m.stroke = [{ x: x, y: y }];
      else if (ty === "move" && m.stroke.length) m.stroke.push({ x: x, y: y });
      else if (ty === "up" && m.stroke.length > 2) {
        var half = m.bh / 2 / Math.cos(m.ang);
        var ps = m.stroke.map(function (p) { return m.off(m.k, p.x, p.y); });
        var as = ps.map(function (p) { return p.along; }), a0 = Math.min.apply(null, as), a1 = Math.max.apply(null, as);
        var span = clamp((Math.min(a1, half + 10) - Math.max(a0, -half - 10)) / (half * 2), 0, 1);
        var down = ps[ps.length - 1].along > ps[0].along;
        if (span < 0.45 || !down) { m.stroke = []; return; }    // 썰다 만 건 다시
        var dev = avg(ps.filter(function (p) { return Math.abs(p.along) < half; }).map(function (p) { return p.perp; }));
        var q = Math.min(1, span * 1.1) * clamp(1 - Math.max(0, dev - m.tol * 0.4) / (m.tol * 2.2), 0, 1);
        m.qs.push(q); m.k++; m.knife = 1; m.lastStroke = m.stroke; m.stroke = [];
        if (m.k >= m.cuts) m.finish(avg(m.qs));
      } else m.stroke = [];
    },
    draw: function (m, ctx, L) {
      board(ctx, L);
      var xs = [L.cx - m.bw / 2]; if (!m.ang) for (var i = 0; i < m.k; i++) xs.push(m.lineX(i)); xs.push(L.cx + m.bw / 2);
      var n = xs.length - 1;
      for (var j = 0; j < n; j++) {   // 자른 자리마다 조각이 벌어져요
        var off = (j - (n - 1) / 2) * m.sep * L.s * 0.025;
        ctx.save();
        ctx.beginPath(); ctx.rect(xs[j] + off, L.cy - m.bh, xs[j + 1] - xs[j], m.bh * 2); ctx.clip();
        ctx.translate(off, 0);
        blob(ctx, L.cx, L.cy, m.bw / 2, m.bh / 2, m.col, 2);
        if (m.geode && m.k > 0) {   // 정동석 빵: 갈라진 속에 반짝이는 결정
          ctx.fillStyle = "rgba(170,120,255,.9)";
          for (var g = 0; g < 6; g++) { var gx = L.cx + (g - 2.5) * m.bw * 0.07, gy = L.cy + Math.sin(g * 2) * m.bh * 0.15; ctx.beginPath(); ctx.moveTo(gx, gy - 8); ctx.lineTo(gx + 6, gy); ctx.lineTo(gx, gy + 8); ctx.lineTo(gx - 6, gy); ctx.fill(); }
        }
        ctx.restore();
      }
      if (m.ang) {   // 비스듬히 자른 자국
        for (var ci = 0; ci < m.k; ci++) { var hh = m.bh / 2 / Math.cos(m.ang) + 6, lx0 = m.lineX(ci);
          stroke(ctx, [{ x: lx0 - Math.sin(m.ang) * hh, y: L.cy - Math.cos(m.ang) * hh }, { x: lx0 + Math.sin(m.ang) * hh, y: L.cy + Math.cos(m.ang) * hh }], "rgba(60,30,20,.6)", 4); }
      }
      if (!m.done) {
        var lx = m.lineX(m.k), hl = m.bh / 2 / Math.cos(m.ang) + L.s * 0.08, sa = Math.sin(m.ang), ca = Math.cos(m.ang);
        var p0 = { x: lx - sa * hl, y: L.cy - ca * hl }, p1 = { x: lx + sa * hl, y: L.cy + ca * hl };
        dashed(ctx, [p0, p1], "rgba(255,255,255,.95)", 4);
        ctx.save(); ctx.fillStyle = "#fff"; ctx.translate(p1.x, p1.y); ctx.rotate(-m.ang); ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(9, 0); ctx.lineTo(0, 14); ctx.fill(); ctx.restore();
      }
      stroke(ctx, m.stroke, "rgba(220,240,255,.9)", 5);
      if (m.knife && m.lastStroke) { ctx.save(); ctx.globalAlpha = m.knife; stroke(ctx, m.lastStroke, "rgba(255,255,255,.9)", 7); ctx.restore(); }
      A().label(ctx, "썰기 " + m.k + " / " + m.cuts, L.cx, L.cy + L.s * 0.34, 14);
    },
  };

  // 2) 다지기
  KINDS.mince = {
    init: function (m, o, L, slow) { m.g = 0; m.idle = 0; m.limit = 7 * slow; m.za = relaxed() ? 0.64 : 0.68; m.zb = relaxed() ? 0.88 : 0.85; m.bob = 0; },
    update: function (m, dt) {
      m.g = Math.max(0, m.g - dt * 0.03); m.idle += dt; m.bob = Math.max(0, m.bob - dt * 6);
      if (m.g >= 1) m.finish("아쉬움");
      else if (m.g > 0.3 && m.idle > 0.9) KINDS.mince.judge(m);
    },
    judge: function (m) { var c = (m.za + m.zb) / 2, w = (m.zb - m.za) / 2; m.finish(m.g >= m.za && m.g <= m.zb ? (Math.abs(m.g - c) < w * 0.6 ? "완벽" : "좋음") : "아쉬움"); },
    timeout: function (m) { KINDS.mince.judge(m); },
    ptr: function (m, ty) { if (ty === "down") { m.g += 0.065; m.idle = 0; m.bob = 1; } },
    draw: function (m, ctx, L) {
      board(ctx, L);
      var n = Math.round(1 + m.g * 26), r = L.s * (0.18 / Math.sqrt(n));   // 다질수록 잘게
      var col = m.g > m.zb ? mix(m.col, "#bfa98a", (m.g - m.zb) / (1 - m.zb)) : m.col;
      for (var i = 0; i < n; i++) { var a = i * 2.39996, rr = Math.sqrt(i / n) * L.s * 0.2; blob(ctx, L.cx + Math.cos(a) * rr * 1.3, L.cy + Math.sin(a) * rr * 0.7, r, r * 0.8, col, i); }
      var ky = L.cy - L.s * 0.26 + m.bob * L.s * 0.12;   // 칼
      ctx.save(); ctx.fillStyle = "#dfe6f2"; ctx.beginPath(); ctx.moveTo(L.cx - L.s * 0.08, ky); ctx.lineTo(L.cx + L.s * 0.2, ky - 8); ctx.lineTo(L.cx + L.s * 0.2, ky + 10); ctx.lineTo(L.cx - L.s * 0.08, ky + 14); ctx.fill();
      ctx.fillStyle = "#5b3a24"; ctx.fillRect(L.cx - L.s * 0.18, ky, L.s * 0.1, 14); ctx.restore();
      vgauge(ctx, L.cx + L.s * 0.44, L.cy - L.s * 0.25, 22, L.s * 0.5, m.g, [{ a: m.za, b: m.zb, col: YEL }, { a: 0.95, b: 1, col: RED }]);
      A().label(ctx, m.g > m.zb ? "너무 다지면 죽이 돼요!" : "톡톡톡 눌러 다지기", L.cx, L.cy + L.s * 0.34, 14);
    },
  };

  // 3) 다듬기 (문지르기)
  KINDS.scrub = {
    init: function (m, o, L, slow) {
      m.limit = 5 * slow; m.spots = []; m.last = null; m.sparks = [];
      for (var i = 0; i < 14; i++) { var a = i * 2.4, rr = Math.sqrt((i + 0.5) / 14); m.spots.push({ x: L.cx + Math.cos(a) * rr * L.s * 0.22, y: L.cy + Math.sin(a) * rr * L.s * 0.14, d: 1 }); }
    },
    update: function (m, dt) {
      m.sparks.forEach(function (s) { s.t -= dt; s.y -= dt * 30; }); m.sparks = m.sparks.filter(function (s) { return s.t > 0; });
      if (m.spots.every(function (s) { return s.d <= 0.05; })) m.finish(m.t < m.limit * 0.75 ? "완벽" : "좋음");
    },
    timeout: function (m) { var c = m.spots.filter(function (s) { return s.d <= 0.2; }).length / m.spots.length; m.finish(c >= 0.95 ? 0.85 : c >= 0.7 ? 0.6 : 0.2); },
    ptr: function (m, ty, x, y, L) {
      if (ty === "down") m.last = { x: x, y: y };
      else if (ty === "move" && m.last) {
        var mv = dist(x, y, m.last.x, m.last.y);
        m.spots.forEach(function (s) { if (s.d > 0 && dist(x, y, s.x, s.y) < L.s * 0.075) { s.d = Math.max(0, s.d - mv / (L.s * 0.12)); if (s.d <= 0.05 && !s.popped) { s.popped = true; m.sparks.push({ x: s.x, y: s.y, t: 0.6 }); } } });
        m.last = { x: x, y: y };
      } else if (ty === "up") m.last = null;
    },
    draw: function (m, ctx, L) {
      board(ctx, L);
      blob(ctx, L.cx, L.cy, L.s * 0.27, L.s * 0.18, m.col, 5);
      m.spots.forEach(function (s) { if (s.d > 0.02) { ctx.save(); ctx.globalAlpha = s.d; ctx.fillStyle = "#5a4630"; ctx.beginPath(); ctx.ellipse(s.x, s.y, L.s * 0.04, L.s * 0.03, s.x, 0, Math.PI * 2); ctx.fill(); ctx.restore(); } });
      m.sparks.forEach(function (s) { ctx.save(); ctx.globalAlpha = s.t / 0.6; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(s.x, s.y, 6, 0, Math.PI * 2); ctx.fill(); ctx.restore(); });
      var left = m.spots.filter(function (s) { return s.d > 0.05; }).length;
      A().label(ctx, left ? "얼룩 " + left + "개 남았어요" : "깨끗해요!", L.cx, L.cy + L.s * 0.34, 14);
    },
  };

  // 4) 섞기·반죽 (원 그리기)
  KINDS.stir = {
    init: function (m, o, L, slow) {
      m.laps = o.laps || 3; m.acc = 0; m.lapT = []; m.lastLap = 0; m.lapStart = null; m.prev = null; m.limit = (o.fast ? 1.4 : 2) * m.laps * slow + 2;
      m.b = ICOL[o.b] || m.col; m.float = o.float; m.trail = []; m.alt = o.alt; m.cloud = o.cloud; m.crank = o.crank; m.sacc = 0;
      if (m.crank) { m.amt = 0; m.idle = 0; m.za = relaxed() ? 0.66 : 0.7; m.zb = relaxed() ? 0.9 : 0.86; m.limit = 8 * slow; }
    },
    update: function (m, dt) {
      m.trail.forEach(function (p) { p.t -= dt; }); m.trail = m.trail.filter(function (p) { return p.t > 0; });
      if (m.crank) { m.idle += dt; if (m.amt >= 1) m.finish("아쉬움"); else if (m.amt > 0.3 && m.idle > 0.9) KINDS.stir.judge(m); }
    },
    timeout: function (m) { KINDS.stir.judge(m); },
    judge: function (m) {
      if (m.crank) { var c = (m.za + m.zb) / 2, w = (m.zb - m.za) / 2; m.finish(m.amt >= m.za && m.amt <= m.zb ? (Math.abs(m.amt - c) < w * 0.6 ? "완벽" : "좋음") : "아쉬움"); return; }
      var done = m.lapT.length;
      if (done < m.laps) { m.finish(done >= m.laps - 1 && done > 0 ? "좋음" : "아쉬움"); return; }
      var mean = avg(m.lapT), sd = Math.sqrt(avg(m.lapT.map(function (v) { return (v - mean) * (v - mean); }))), cv = sd / (mean || 1);
      var lim = relaxed() ? 0.32 : 0.24;
      m.finish(cv < lim ? "완벽" : cv < lim * 2 ? "좋음" : "아쉬움");
    },
    ptr: function (m, ty, x, y, L) {
      var ox = m.crank ? L.cx - L.s * 0.12 : L.cx, oy = m.crank ? L.cy - L.s * 0.05 : L.cy;
      var r = dist(x, y, ox, oy);
      if (ty === "down") { m.prev = Math.atan2(y - oy, x - ox); if (m.lapStart == null) { m.lapStart = m.t; m.lastLap = m.t; } }
      else if (ty === "move" && m.prev != null) {
        var a = Math.atan2(y - oy, x - ox);
        if (r < L.s * 0.06 || r > L.s * 0.45) { m.prev = a; return; }
        var d = a - m.prev;
        if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
        m.prev = a; m.trail.push({ x: x, y: y, t: 0.5 });
        if (m.crank) { m.amt += Math.abs(d) / (Math.PI * 2) * 0.16; m.acc += Math.abs(d); m.idle = 0; return; }
        if (m.alt) {   // 이쪽저쪽: 바퀴마다 방향이 바뀌어요 (시계 → 반시계 → …)
          var want = m.lapT.length % 2 ? -1 : 1;
          if (d * want <= 0) return;
          m.sacc += Math.abs(d); m.acc = Math.PI * 2 * m.lapT.length + m.sacc;
          if (m.sacc >= Math.PI * 2) { m.sacc = 0; m.lapT.push(m.t - m.lastLap); m.lastLap = m.t; if (m.lapT.length >= m.laps) KINDS.stir.judge(m); }
          return;
        }
        m.acc += Math.abs(d);
        if (m.acc >= Math.PI * 2 * (m.lapT.length + 1)) {
          m.lapT.push(m.t - m.lastLap); m.lastLap = m.t;
          if (m.lapT.length >= m.laps) KINDS.stir.judge(m);
        }
      } else if (ty === "up") m.prev = null;
    },
    draw: function (m, ctx, L, t) {
      if (m.crank) return KINDS.stir.drawCrank(m, ctx, L, t);
      if (m.cloud) return KINDS.stir.drawCloud(m, ctx, L, t);
      var R0 = L.s * 0.3, p = clamp(m.acc / (Math.PI * 2 * m.laps), 0, 1);
      var by = L.cy + (m.float ? Math.sin(t * 2) * 6 : 0);
      bowl(ctx, L.cx, by, R0);
      ctx.save(); ctx.beginPath(); ctx.arc(L.cx, by, R0 * 0.86, 0, Math.PI * 2); ctx.clip();   // 두 재료가 섞여 가는 모습
      ctx.fillStyle = mix(m.col, m.b, 0.5 * p); ctx.fillRect(L.cx - R0, by - R0, R0 * 2, R0 * 2);
      ctx.strokeStyle = mix(m.b, m.col, 0.5 * p); ctx.lineWidth = Math.max(2, R0 * 0.12 * (1 - p * 0.8)); ctx.lineCap = "round";
      ctx.beginPath();
      for (var i = 0; i < 60; i++) { var a = i * 0.25 + m.acc, rr = R0 * 0.8 * (i / 60); var px = L.cx + Math.cos(a) * rr, py = by + Math.sin(a) * rr; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
      ctx.stroke(); ctx.restore();
      if (m.float) {   // 무중력: 방울이 둥실 떠올라요
        for (var f = 0; f < 5; f++) { var fy = by - R0 * 1.1 - ((t * 30 + f * 40) % 80); ctx.save(); ctx.globalAlpha = 0.7; ctx.fillStyle = m.b; ctx.beginPath(); ctx.arc(L.cx + Math.sin(t + f * 2) * R0 * 0.6, fy, 5 + f % 3, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      }
      m.trail.forEach(function (q) { ctx.save(); ctx.globalAlpha = Math.min(1, q.t * 1.6); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(q.x, q.y, 5, 0, Math.PI * 2); ctx.fill(); ctx.restore(); });
      if (!m.done && m.acc < 0.3) { ctx.save(); ctx.setLineDash([8, 8]); ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(L.cx, by, R0 * 0.55, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
      if (m.alt && !m.done) {   // 이번 바퀴 방향 화살표
        var cw = m.lapT.length % 2 === 0, ar = R0 * 1.18, a1 = -Math.PI * 0.35, a2 = Math.PI * 0.35;
        ctx.save(); ctx.strokeStyle = "#ffd36b"; ctx.lineWidth = 6; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(L.cx, by, ar, a1, a2); ctx.stroke();
        var ea = cw ? a2 : a1, ex = L.cx + Math.cos(ea) * ar, ey = by + Math.sin(ea) * ar, tg = ea + (cw ? Math.PI / 2 : -Math.PI / 2);
        ctx.fillStyle = "#ffd36b"; ctx.beginPath(); ctx.moveTo(ex + Math.cos(tg) * 14, ey + Math.sin(tg) * 14); ctx.lineTo(ex + Math.cos(tg + 2.4) * 12, ey + Math.sin(tg + 2.4) * 12); ctx.lineTo(ex + Math.cos(tg - 2.4) * 12, ey + Math.sin(tg - 2.4) * 12); ctx.fill(); ctx.restore();
        A().label(ctx, cw ? "시계 방향 ↻" : "반대 방향 ↺", L.cx + ar * 0.9, by - ar * 0.9, 13);
      }
      A().label(ctx, "빙글 " + Math.min(m.lapT.length, m.laps) + " / " + m.laps + "바퀴", L.cx, L.cy + L.s * 0.38, 14);
    },
    drawCloud: function (m, ctx, L, t) {   // 솜사탕 기계: 막대 둘레로 구름이 점점 커짐
      var p = clamp(m.acc / (Math.PI * 2 * m.laps), 0, 1), R0 = L.s * 0.32;
      ctx.save(); ctx.fillStyle = "#c9d2ea"; ctx.beginPath(); ctx.arc(L.cx, L.cy, R0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#9aa6c8"; ctx.beginPath(); ctx.arc(L.cx, L.cy, R0 * 0.2, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      for (var i = 0; i < 14; i++) { var a = i * 0.9 + m.acc * 0.5, rr = R0 * (0.15 + 0.5 * p) * (0.6 + 0.4 * ((i % 4) / 4));
        ctx.save(); ctx.globalAlpha = 0.85; ctx.fillStyle = mix("#ffffff", m.b, 0.25 + 0.15 * (i % 3)); ctx.beginPath(); ctx.arc(L.cx + Math.cos(a) * rr * 0.5, L.cy + Math.sin(a) * rr * 0.5, rr * 0.55 + 4, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      ctx.save(); ctx.strokeStyle = "#e9d9b8"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(L.cx, L.cy); ctx.lineTo(L.cx + L.s * 0.05, L.cy + L.s * 0.42); ctx.stroke(); ctx.restore();
      m.trail.forEach(function (q) { ctx.save(); ctx.globalAlpha = Math.min(1, q.t * 1.6); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(q.x, q.y, 5, 0, Math.PI * 2); ctx.fill(); ctx.restore(); });
      if (!m.done && m.acc < 0.3) { ctx.save(); ctx.setLineDash([8, 8]); ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(L.cx, L.cy, R0 * 0.6, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
      A().label(ctx, "구름 감기 " + Math.min(m.lapT.length, m.laps) + " / " + m.laps + "바퀴 · 빠르게!", L.cx, L.cy + L.s * 0.38, 14);
    },
    drawCrank: function (m, ctx, L, t) {   // 빙수기: 손잡이를 돌리면 눈 같은 얼음이 쌓여요
      var a = A(), R0 = L.s * 0.2, cx = L.cx - L.s * 0.12, cy = L.cy - L.s * 0.05;
      ctx.save(); ctx.fillStyle = "#8fa6c8"; a.roundRect(ctx, cx - L.s * 0.16, cy - L.s * 0.2, L.s * 0.32, L.s * 0.22, 12); ctx.fill();
      ctx.strokeStyle = "#dfe6f2"; ctx.lineWidth = 7; ctx.lineCap = "round"; var ang = m.acc;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ang) * R0, cy + Math.sin(ang) * R0); ctx.stroke();
      ctx.fillStyle = "#ff9aa6"; ctx.beginPath(); ctx.arc(cx + Math.cos(ang) * R0, cy + Math.sin(ang) * R0, 12, 0, Math.PI * 2); ctx.fill();
      ctx.setLineDash([6, 6]); ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, R0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      bowl(ctx, L.cx + L.s * 0.18, L.cy + L.s * 0.22, L.s * 0.12);
      var ph = L.s * 0.22 * clamp(m.amt, 0, 1.1);   // 쌓인 얼음
      ctx.save(); ctx.fillStyle = "#f4fbff"; ctx.beginPath(); ctx.moveTo(L.cx + L.s * 0.06, L.cy + L.s * 0.22); ctx.quadraticCurveTo(L.cx + L.s * 0.18, L.cy + L.s * 0.22 - ph * 2, L.cx + L.s * 0.3, L.cy + L.s * 0.22); ctx.fill(); ctx.restore();
      vgauge(ctx, L.cx + L.s * 0.42, L.cy - L.s * 0.25, 22, L.s * 0.5, m.amt, [{ a: m.za, b: m.zb, col: YEL }, { a: 0.95, b: 1, col: RED }]);
      A().label(ctx, m.amt > m.zb ? "너무 많이 갈았어요!" : "손잡이를 빙글빙글 · 노란 칸에서 멈춰요", L.cx, L.cy + L.s * 0.4, 14);
    },
  };

  // 5) 굽기 (팬, 초록일 때 눌러 뒤집기)
  KINDS.grill = {
    init: function (m, o, L, slow) {
      m.flips = o.flips || 1; m.f = 0; m.d = 0; m.dOther = 0; m.qs = []; m.limit = 6 * m.flips * slow + 3; m.rate = 0.22 / slow;
      m.za = relaxed() ? 0.56 : 0.6; m.zb = relaxed() ? 0.86 : 0.82; m.air = 0; m.drops = []; m.toss = o.toss; m.sy = null;
      if (m.toss) m.rate = 0.3 / slow;
    },
    update: function (m, dt) {
      m.drops.forEach(function (d) { d.t -= dt; }); m.drops = m.drops.filter(function (d) { return d.t > 0; });
      if (m.air > 0) { m.air = Math.max(0, m.air - dt * 2.2); return; }
      m.d += dt * m.rate;
      if (Math.random() < dt * 14) m.drops.push({ a: Math.random() * Math.PI * 2, t: 0.5 });   // 지글지글 기름 방울
      if (m.d >= 1) { m.qs.push(0); KINDS.grill.flip(m); GB.ui.toast("앗, 조금 탔어요", 900); }
    },
    flip: function (m) { m.f++; var tmp = m.dOther; m.dOther = m.d; m.d = tmp; m.air = 1; if (m.f >= m.flips) m.finish(avg(m.qs)); },
    timeout: function (m) { while (m.qs.length < m.flips) m.qs.push(0); m.finish(avg(m.qs)); },
    ptr: function (m, ty, x, y, L) {
      if (m.toss) {   // 웍 흔들기: 위로 휙 쓸어 올려야 뒤집혀요
        if (ty === "down") { m.sy = y; return; }
        if (ty === "move" || m.sy == null) return;
        var up = m.sy - y; m.sy = null;
        if (up < L.s * 0.1) return;
      } else if (ty !== "down") return;
      if (m.air > 0) return;
      var c = (m.za + m.zb) / 2, w = (m.zb - m.za) / 2;
      m.qs.push(m.d >= m.za && m.d <= m.zb ? (Math.abs(m.d - c) < w * 0.6 ? 1 : 0.65) : m.d < m.za ? 0.15 : 0.25);
      KINDS.grill.flip(m);
    },
    draw: function (m, ctx, L, t) {
      range(ctx, L, t, L.useSlot, m.placed ? 1 : 0);
      if (!m.placed) return;
      var sl = L.slots[L.useSlot];
      ctx.save();
      ctx.fillStyle = "#24242c"; ctx.beginPath(); ctx.arc(sl.x, sl.y, sl.r * 1.05, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#3a3a46"; ctx.fillRect(sl.x + sl.r * 0.95, sl.y - 7, sl.r * 1.1, 14);
      ctx.restore();
      m.drops.forEach(function (d) { var k = 0.5 - d.t; ctx.save(); ctx.globalAlpha = d.t * 2; ctx.fillStyle = "#ffe9a8"; ctx.beginPath(); ctx.arc(sl.x + Math.cos(d.a) * sl.r * (0.4 + k), sl.y + Math.sin(d.a) * sl.r * (0.4 + k) - k * 30, 3, 0, Math.PI * 2); ctx.fill(); ctx.restore(); });
      // 뒤집을 때 포물선으로 날아올랐다 떨어짐
      var hgt = m.air > 0 ? Math.sin(m.air * Math.PI) * sl.r * 1.6 : 0, sq = m.air > 0 ? Math.cos(m.air * Math.PI * 2) : 1;
      if (m.toss) {   // 밥알이 공중에 흩어졌다 모여요
        for (var gi = 0; gi < 22; gi++) { var ga = gi * 2.4, spread = m.air > 0 ? Math.sin(m.air * Math.PI) : 0;
          blob(ctx, sl.x + Math.cos(ga) * sl.r * (0.35 + spread * 0.5), sl.y - hgt * (0.6 + 0.4 * ((gi % 5) / 5)) + Math.sin(ga) * sl.r * (0.25 + spread * 0.3), sl.r * 0.13, sl.r * 0.1, cookCol(m.col, m.d), gi); }
      } else
      blob(ctx, sl.x, sl.y - hgt - (m.dropT || 0) * 60, sl.r * 0.62, sl.r * 0.48 * Math.max(0.1, Math.abs(sq)), cookCol(m.col, m.air > 0.5 ? m.dOther : m.d), 4);
      hgauge(ctx, sl.x - sl.r, sl.y - sl.r * 1.55, sl.r * 2, 16, m.d, [{ a: m.za, b: m.zb, col: GREEN }, { a: 0.95, b: 1, col: RED }]);
      A().label(ctx, (m.toss ? "휙! 위로 쓸어 올리기 " : "뒤집기 ") + m.f + " / " + m.flips + " · 초록일 때", sl.x, sl.y + sl.r * 1.5, 14);
      if (m.toss && m.air === 0) { ctx.save(); ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.beginPath(); ctx.moveTo(sl.x + sl.r * 1.4, sl.y - sl.r * 0.2); ctx.lineTo(sl.x + sl.r * 1.6, sl.y + sl.r * 0.1); ctx.lineTo(sl.x + sl.r * 1.2, sl.y + sl.r * 0.1); ctx.fill(); ctx.fillRect(sl.x + sl.r * 1.36, sl.y + sl.r * 0.1, sl.r * 0.08, sl.r * 0.5); ctx.restore(); }
    },
  };

  // 6) 튀기기 (꾹 누르면 기름에, 황금색일 때 떼기)
  KINDS.fry = {
    init: function (m, o, L, slow) { m.c = 0; m.hold = false; m.limit = (o.twice ? 13 : 8) * slow; m.twice = o.twice; m.round = 0; m.qs = []; m.rest = 0; m.za = o.narrow ? 0.7 : 0.62; m.zb = o.narrow ? (relaxed() ? 0.82 : 0.78) : (relaxed() ? 0.86 : 0.82); m.dip = 0; m.bub = []; },
    update: function (m, dt) {
      if (m.rest > 0) { m.rest -= dt; m.hold = false; }
      m.dip = lerp(m.dip, m.hold ? 1 : 0, 0.2);
      if (m.hold) { m.c += dt * 0.3 / (relaxed() ? 1.3 : 1); if (Math.random() < dt * 25) m.bub.push({ x: Math.random() - 0.5, t: 0.6 }); }
      m.bub.forEach(function (b) { b.t -= dt; }); m.bub = m.bub.filter(function (b) { return b.t > 0; });
      if (m.c >= 1) { m.c = 1; m.hold = false; if (m.twice && m.round === 0) KINDS.fry.judge(m); else { m.qs.push(0); m.finish(avg(m.qs)); } }
    },
    timeout: function (m) { if (m.twice && m.round === 0) m.qs.push(0); KINDS.fry.judge(m); },
    judge: function (m) {
      var c = (m.za + m.zb) / 2, w = (m.zb - m.za) / 2, q = m.c >= m.za && m.c <= m.zb ? (Math.abs(m.c - c) < w * 0.6 ? 1 : 0.65) : 0.2;
      if (m.twice && m.round === 0) {   // 두 번 튀기기: 한 번 건져서 쉬었다가 다시
        m.qs.push(q); m.round = 1; m.c = 0.35; m.rest = 1.2; m.za += 0.04; m.zb = Math.min(0.94, m.zb + 0.06); GB.ui.toast("잠깐 식혔다가 한 번 더!", 1000); return;
      }
      m.qs.push(q); m.finish(avg(m.qs));
    },
    ptr: function (m, ty) {
      if (m.rest > 0) return;
      if (ty === "down") m.hold = true;
      else if (ty === "up" && m.hold) { m.hold = false; if (m.c > (m.round ? 0.45 : 0.3)) KINDS.fry.judge(m); }
    },
    draw: function (m, ctx, L, t) {
      range(ctx, L, t, L.useSlot, m.placed ? 1 : 0);
      if (!m.placed) return;
      var sl = L.slots[L.useSlot], a = A(), w2 = sl.r * 1.25;
      ctx.save();
      ctx.fillStyle = "#30303a"; a.roundRect(ctx, sl.x - w2, sl.y - sl.r * 0.6, w2 * 2, sl.r * 1.3, 10); ctx.fill();
      ctx.fillStyle = "#e8b84a"; a.roundRect(ctx, sl.x - w2 + 6, sl.y - sl.r * 0.2, w2 * 2 - 12, sl.r * 0.82, 8); ctx.fill();
      ctx.restore();
      blob(ctx, sl.x, sl.y - sl.r * 0.9 + m.dip * sl.r * 0.75 - (m.dropT || 0) * 60, sl.r * 0.5, sl.r * 0.34, cookCol(m.col, m.c), 6);
      m.bub.forEach(function (b) { ctx.save(); ctx.globalAlpha = b.t; ctx.strokeStyle = "#fff6d0"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sl.x + b.x * w2 * 1.6, sl.y - (0.6 - b.t) * 20, 4, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); });
      hgauge(ctx, sl.x - sl.r, sl.y - sl.r * 1.6, sl.r * 2, 16, m.c, [{ a: m.za, b: m.zb, col: YEL }, { a: 0.95, b: 1, col: RED }]);
      A().label(ctx, m.rest > 0 ? "잠깐 식히는 중…" : (m.twice ? (m.round + 1) + "번째 · " : "") + (m.hold ? "황금색일 때 손을 떼요" : "꾹 눌러서 기름에 담가요"), sl.x, sl.y + sl.r * 1.3, 14);
    },
  };

  // 7) 화덕 (다이얼 맞추기 → 재료를 끌어 넣기 → 종이 울리면 꺼내기)
  KINDS.oven = {
    init: function (m, o, L, slow) { m.limit = 14 * slow; m.dial = 0.1; m.target = 0.55 + Math.random() * 0.25; m.phase = "dial"; m.bake = 0; m.bell = 0; m.dq = null; },
    update: function (m, dt) {
      if (m.phase === "bake") { m.bake += dt; if (m.bake >= 2.4) { m.phase = "bell"; m.bell = 0; } }
      else if (m.phase === "bell") { m.bell += dt; if (m.bell > 3) { m.finish("아쉬움"); GB.ui.toast("앗, 조금 탔어요", 900); } }
    },
    timeout: function (m) { m.finish(m.phase === "dial" ? "아쉬움" : 0.4); },
    ptr: function (m, ty, x, y, L) {
      var c = m.carry;
      if (m.phase === "dial") {
        if (ty === "down") { if (dist(x, y, L.dialX, L.dialY) < L.s * 0.14) m.turning = true; else if (dist(x, y, c.x, c.y) < L.s * 0.13) c.held = true; }
        else if (ty === "move") {
          if (m.turning) { var a = Math.atan2(y - L.dialY, x - L.dialX), v = a + Math.PI * 1.25; if (v > Math.PI * 2) v -= Math.PI * 2; m.dial = clamp(v / (Math.PI * 1.5), 0, 1); }
          else if (c.held) { c.x = x; c.y = y; }
        } else if (ty === "up") {
          m.turning = false;
          if (c.held) {
            c.held = false;
            if (dist(c.x, c.y, L.ovenX, L.ovenY) < L.s * 0.22) {
              var e = Math.abs(m.dial - m.target), tol = relaxed() ? 0.09 : 0.07;
              m.dq = e < tol * 0.6 ? 1 : e < tol ? 0.65 : 0.25; m.phase = "bake";
            } else { c.x = L.boardX; c.y = L.boardY; }
          }
        }
      } else if (m.phase === "bell" && ty === "down") { m.finish((m.dq + (m.bell < 1 ? 1 : m.bell < 2 ? 0.65 : 0.3)) / 2); }
      else if (m.phase === "bake" && ty === "down") { m.finish(0.2); GB.ui.toast("너무 일찍 꺼냈어요", 900); }
    },
    draw: function (m, ctx, L, t) {
      var a = A(), ow = L.s * 0.42, oh = L.s * 0.34;
      ctx.save();
      ctx.fillStyle = "#8a5a3c"; a.roundRect(ctx, L.ovenX - ow / 2, L.ovenY - oh / 2, ow, oh, 30); ctx.fill();
      ctx.fillStyle = m.phase === "dial" ? "#2a1a12" : mix("#5a2a12", "#ff9a3a", 0.5 + 0.3 * Math.sin(t * 8));
      ctx.beginPath(); ctx.ellipse(L.ovenX, L.ovenY + oh * 0.08, ow * 0.32, oh * 0.28, 0, Math.PI, 0); ctx.lineTo(L.ovenX + ow * 0.32, L.ovenY + oh * 0.2); ctx.lineTo(L.ovenX - ow * 0.32, L.ovenY + oh * 0.2); ctx.fill();
      ctx.restore();
      if (m.phase === "dial") {
        ctx.save(); ctx.setLineDash([6, 6]); ctx.strokeStyle = "rgba(255,213,120,.9)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(L.ovenX, L.ovenY, L.s * 0.2, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      } else {
        var bk = m.phase === "bake" ? m.bake / 2.4 : 1;
        blob(ctx, L.ovenX, L.ovenY + oh * 0.08, ow * 0.18, oh * 0.12, cookCol(m.col, 0.3 + bk * 0.4 + (m.phase === "bell" ? m.bell * 0.1 : 0)), 7);
        hgauge(ctx, L.ovenX - ow / 2, L.ovenY - oh / 2 - 26, ow, 14, bk, []);
      }
      if (m.phase === "bell") {   // 종
        var sw = Math.sin(t * 25) * 0.4;
        ctx.save(); ctx.translate(L.ovenX + ow * 0.42, L.ovenY - oh * 0.55); ctx.rotate(sw);
        ctx.fillStyle = "#ffd36b"; ctx.beginPath(); ctx.moveTo(-16, 14); ctx.quadraticCurveTo(-16, -18, 0, -18); ctx.quadraticCurveTo(16, -18, 16, 14); ctx.fill(); ctx.restore();
        a.label(ctx, "땡! 지금 눌러 꺼내요", L.ovenX, L.ovenY + oh * 0.72, 15);
      }
      // 다이얼
      ctx.save();
      ctx.fillStyle = "#2c3048"; ctx.beginPath(); ctx.arc(L.dialX, L.dialY, L.s * 0.11, 0, Math.PI * 2); ctx.fill();
      var a0 = -Math.PI * 1.25, span = Math.PI * 1.5, tol = relaxed() ? 0.09 : 0.07;
      ctx.lineWidth = 8; ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.beginPath(); ctx.arc(L.dialX, L.dialY, L.s * 0.13, a0, a0 + span); ctx.stroke();
      ctx.strokeStyle = GREEN; ctx.beginPath(); ctx.arc(L.dialX, L.dialY, L.s * 0.13, a0 + span * (m.target - tol), a0 + span * (m.target + tol)); ctx.stroke();
      var da = a0 + span * m.dial;
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 6; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(L.dialX, L.dialY); ctx.lineTo(L.dialX + Math.cos(da) * L.s * 0.1, L.dialY + Math.sin(da) * L.s * 0.1); ctx.stroke();
      ctx.restore();
      a.label(ctx, "온도 다이얼 (돌려요)", L.dialX, L.dialY + L.s * 0.17, 13);
      if (m.phase === "dial") {
        var c = m.carry;
        ctx.save(); ctx.fillStyle = "#b98a58"; a.roundRect(ctx, L.boardX - L.s * 0.12, L.boardY - L.s * 0.08, L.s * 0.24, L.s * 0.16, 10); ctx.fill(); ctx.restore();
        blob(ctx, c.x, c.y - (c.held ? 8 : 0), L.s * 0.08, L.s * 0.06, m.col, 7);
        a.label(ctx, "초록에 맞추고 재료를 화덕으로 끌어 넣어요", L.cx, L.top + 56, 13);
      }
    },
  };

  // 8) 끓이기·찌기 (불이 약해지면 톡톡)
  KINDS.boil = {
    init: function (m, o, L, slow) {
      m.f = 0.55; m.inZone = 0; m.dur = 4.5; m.limit = m.dur; m.hot = o.hot; m.steam = o.steam;
      m.za = o.hot ? 0.66 : 0.42; m.zb = o.hot ? 0.92 : 0.74; if (relaxed()) { m.za -= 0.04; m.zb += 0.04; } m.puffs = [];
    },
    update: function (m, dt) {
      m.f = Math.max(0, m.f - dt * (m.hot ? 0.26 : 0.18) / (relaxed() ? 1.3 : 1));
      if (m.f >= m.za && m.f <= m.zb) m.inZone += dt;
      if (Math.random() < dt * 10 * m.f) m.puffs.push({ x: Math.random() - 0.5, t: 1 });
      m.puffs.forEach(function (p) { p.t -= dt; }); m.puffs = m.puffs.filter(function (p) { return p.t > 0; });
    },
    timeout: function (m) { var q = m.inZone / m.dur; m.finish(q >= 0.82 ? "완벽" : q >= 0.55 ? "좋음" : "아쉬움"); },
    ptr: function (m, ty) { if (ty === "down") m.f = Math.min(1, m.f + 0.16); },
    draw: function (m, ctx, L, t) {
      range(ctx, L, t, L.useSlot, m.placed ? m.f : 0);
      if (!m.placed) return;
      var sl = L.slots[L.useSlot], a = A(), w2 = sl.r * 1.15;
      ctx.save();
      if (m.steam) {   // 찜통
        ctx.fillStyle = "#d7b277"; a.roundRect(ctx, sl.x - w2, sl.y - sl.r * 1.0, w2 * 2, sl.r * 1.2, 12); ctx.fill();
        ctx.strokeStyle = "#a98450"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sl.x - w2, sl.y - sl.r * 0.4); ctx.lineTo(sl.x + w2, sl.y - sl.r * 0.4); ctx.stroke();
      } else {
        ctx.fillStyle = "#9aa3b8"; a.roundRect(ctx, sl.x - w2, sl.y - sl.r * 0.8, w2 * 2, sl.r * 1.1, 12); ctx.fill();
        ctx.fillStyle = cookCol(m.col, 0.15); ctx.beginPath(); ctx.ellipse(sl.x, sl.y - sl.r * 0.8, w2 * 0.92, sl.r * 0.26, 0, 0, Math.PI * 2); ctx.fill();
        for (var i = 0; i < Math.round(m.f * 8); i++) { ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sl.x + Math.sin(t * 3 + i * 1.7) * w2 * 0.7, sl.y - sl.r * 0.8 + Math.cos(t * 4 + i) * 4, 3 + (i % 3), 0, Math.PI * 2); ctx.stroke(); }
      }
      ctx.restore();
      m.puffs.forEach(function (p) { ctx.save(); ctx.globalAlpha = p.t * 0.55; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(sl.x + p.x * w2 * 1.4, sl.y - sl.r * 1.1 - (1 - p.t) * sl.r * 1.2, 8 + (1 - p.t) * 10, 0, Math.PI * 2); ctx.fill(); ctx.restore(); });
      vgauge(ctx, sl.x + w2 + 18, sl.y - sl.r * 1.1, 20, sl.r * 1.9, m.f, [{ a: m.za, b: m.zb, col: GREEN }]);
      hgauge(ctx, sl.x - w2, sl.y + sl.r * 0.55, w2 * 2, 10, m.t / m.dur, []);
      a.label(ctx, (m.hot ? "불을 세게! " : "") + "불이 약해지면 톡톡", sl.x, sl.y + sl.r * 1.05, 14);
    },
  };

  // 9) 식히기·얼리기 (좌우로 흔들기)
  KINDS.freeze = {
    init: function (m, o, L, slow) { m.fr = 0; m.limit = 4.5 * slow; m.lastX = null; m.dir = 0; m.ext = 0; m.shake = 0; },
    update: function (m) { m.shake *= 0.85; if (m.fr >= 1) m.finish(m.t < m.limit * 0.6 ? "완벽" : "좋음"); },
    timeout: function (m) { m.finish(m.fr >= 0.75 ? "좋음" : "아쉬움"); },
    ptr: function (m, ty, x, y, L) {
      if (ty === "down") { m.lastX = x; m.ext = x; m.dir = 0; }
      else if (ty === "move" && m.lastX != null) {
        var d = x - m.lastX; m.shake = clamp(m.shake + d * 0.6, -L.s * 0.08, L.s * 0.08);
        var nd = d > 2 ? 1 : d < -2 ? -1 : 0;
        if (nd && nd !== m.dir) { if (m.dir && Math.abs(x - m.ext) > L.s * 0.06) m.fr = Math.min(1, m.fr + 0.085); m.dir = nd; m.ext = x; }
        m.lastX = x;
      } else if (ty === "up") m.lastX = null;
    },
    draw: function (m, ctx, L) {
      var a = A(), tx = L.cx + L.s * 0.12, ty2 = L.cy;
      ctx.save(); ctx.fillStyle = "#7fb6d9"; a.roundRect(ctx, tx - L.s * 0.3, ty2 - L.s * 0.18, L.s * 0.6, L.s * 0.36, 16); ctx.fill(); ctx.restore();
      a.label(ctx, "냉각대", tx, ty2 - L.s * 0.22, 12);
      if (!m.placed) return;
      var x = tx + m.shake;
      bowl(ctx, x, ty2, L.s * 0.13);
      blob(ctx, x, ty2, L.s * 0.11, L.s * 0.09, mix(m.col, "#e8f6ff", m.fr * 0.6), 8);
      ctx.save(); ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = 2;   // 서리 결정
      for (var i = 0; i < Math.round(m.fr * 14); i++) {
        var an = i * 2.4, rr = L.s * (0.12 + (i % 3) * 0.035), cx = x + Math.cos(an) * rr, cy = ty2 + Math.sin(an) * rr * 0.7;
        for (var k = 0; k < 3; k++) { var b = k * Math.PI / 3; ctx.beginPath(); ctx.moveTo(cx - Math.cos(b) * 6, cy - Math.sin(b) * 6); ctx.lineTo(cx + Math.cos(b) * 6, cy + Math.sin(b) * 6); ctx.stroke(); }
      }
      ctx.restore();
      hgauge(ctx, tx - L.s * 0.3, ty2 - L.s * 0.3, L.s * 0.6, 14, m.fr, [{ a: 0.95, b: 1, col: GREEN }]);
      a.label(ctx, "↔ 좌우로 빠르게 흔들어요", tx, ty2 + L.s * 0.27, 14);
    },
  };

  // 10) 뿌리기 (점선 무늬 따라 그리기, 그은 길대로 소스가 남음)
  function pattern(kind, L) {
    var c = { x: L.cx, y: L.cy }, r = L.s * 0.24, pts = [], i, n;
    if (kind === "spiral") for (i = 0; i <= 70; i++) { var a = i / 70 * Math.PI * 4; pts.push({ x: c.x + Math.cos(a) * r * (0.15 + 0.85 * i / 70), y: c.y + Math.sin(a) * r * 0.72 * (0.15 + 0.85 * i / 70) }); }
    else if (kind === "ring") for (i = 0; i <= 48; i++) { var b = i / 48 * Math.PI * 2; pts.push({ x: c.x + Math.cos(b) * r * 0.75, y: c.y + Math.sin(b) * r * 0.55 }); }
    else if (kind === "swirl") for (i = 0; i <= 50; i++) { var s = i / 50; pts.push({ x: c.x - r + s * r * 2, y: c.y + Math.sin(s * Math.PI * 3) * r * 0.4 }); }
    else if (kind === "comet") for (i = 0; i <= 40; i++) { var u = i / 40; pts.push({ x: c.x + r * 0.7 - u * r * 1.6, y: c.y - r * 0.4 + u * r * 0.7 + Math.sin(u * Math.PI * 2) * r * 0.12 }); }
    else if (kind === "crescent") {
      for (i = 0; i <= 30; i++) { var v = -Math.PI * 0.75 + i / 30 * Math.PI * 1.5; pts.push({ x: c.x + Math.cos(v) * r * 0.7, y: c.y + Math.sin(v) * r * 0.55 }); }
      for (i = 30; i >= 0; i--) { var w = -Math.PI * 0.6 + i / 30 * Math.PI * 1.2; pts.push({ x: c.x + r * 0.2 + Math.cos(w) * r * 0.45, y: c.y + Math.sin(w) * r * 0.42 }); }
    } else if (kind === "cover") { n = 4; for (i = 0; i < n * 12; i++) { var row = Math.floor(i / 12), k = i % 12, dir = row % 2 ? -1 : 1; pts.push({ x: c.x + dir * (-r + k / 11 * r * 2), y: c.y - r * 0.45 + row * r * 0.3 }); } }
    else if (kind === "helix") for (i = 0; i <= 60; i++) { var hz = i / 60; pts.push({ x: c.x - r * 1.1 + hz * r * 2.2, y: c.y - L.s * 0.04 + Math.sin(hz * Math.PI * 6) * r * 0.32 }); }
    else { n = 5; for (i = 0; i <= n * 8; i++) { var kk = i % 8; pts.push({ x: c.x - r + i / (n * 8) * r * 2, y: c.y + (Math.floor(i / 8) % 2 ? 1 : -1) * r * 0.3 * (kk < 4 ? kk / 4 : (8 - kk) / 4) }); } }   // 지그재그
    return pts;
  }
  KINDS.sprinkle = {
    init: function (m, o, L, slow) {
      m.pat = pattern(o.pat || "zigzag", L); m.hit = m.pat.map(function () { return false; }); m.lines = []; m.cur = null; m.good = 0; m.all = 0;
      m.limit = 7 * slow; m.sc = SAUCE[o.col] || "#fff"; m.tol = L.s * (relaxed() ? 0.065 : 0.05); m.upT = 0;
      m.dotty = (o.col === "salt" || o.col === "sugar" || o.col === "herb" || o.col === "red") && !o.skewer;
      m.pour = o.pour; m.skewer = o.skewer; m.amt = 0;
      var len = 0; for (var i = 1; i < m.pat.length; i++) len += dist(m.pat[i].x, m.pat[i].y, m.pat[i - 1].x, m.pat[i - 1].y); m.patLen = len;
    },
    update: function (m, dt) {
      var cov = m.hit.filter(Boolean).length / m.hit.length;
      if (cov >= 0.94) KINDS.sprinkle.judge(m);
      else if (!m.cur && cov >= 0.55) { m.upT += dt; if (m.upT > 0.9) KINDS.sprinkle.judge(m); }
    },
    judge: function (m) {
      var cov = m.hit.filter(Boolean).length / m.hit.length, acc = m.all ? m.good / m.all : 0;
      if (m.pour) { var amtOk = m.amt >= 0.85 && m.amt <= 1.3 ? 1 : m.amt <= 1.6 ? 0.5 : 0; m.finish(cov * 0.5 + acc * 0.2 + amtOk * 0.3); return; }
      m.finish(cov * 0.7 + acc * 0.3);
    },
    timeout: function (m) { KINDS.sprinkle.judge(m); },
    ptr: function (m, ty, x, y) {
      if (ty === "down") { m.cur = [{ x: x, y: y }]; m.lines.push(m.cur); m.upT = 0; }
      else if (ty === "move" && m.cur) {
        var lp = m.cur[m.cur.length - 1]; m.amt += dist(x, y, lp.x, lp.y) / (m.patLen || 1);
        m.cur.push({ x: x, y: y }); m.all++;
        var near = false;
        m.pat.forEach(function (p, i) { var d = dist(x, y, p.x, p.y); if (d < m.tol) m.hit[i] = true; if (d < m.tol * 1.6) near = true; });
        if (near) m.good++;
      } else if (ty === "up") m.cur = null;
    },
    draw: function (m, ctx, L) {
      plateDraw(ctx, L.cx, L.cy, L.s * 0.36);
      if (m.skewer) {   // 꼬치에 꿴 고기
        ctx.save(); ctx.strokeStyle = "#c9a26a"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(L.cx - L.s * 0.32, L.cy - L.s * 0.04); ctx.lineTo(L.cx + L.s * 0.32, L.cy - L.s * 0.04); ctx.stroke(); ctx.restore();
        for (var si = 0; si < 3; si++) blob(ctx, L.cx - L.s * 0.16 + si * L.s * 0.16, L.cy - L.s * 0.04, L.s * 0.06, L.s * 0.05, cookCol(ICOL.ing_pipe_rat_meat, 0.3), si);
      } else
      A().draw(ctx, scene._dish, L.cx, L.cy, L.s * 0.42, L.s * 0.3, { showId: false, alpha: 0.3, fit: true, shape: "round" });
      dashed(ctx, m.pat, "rgba(70,90,150,.8)", 3);
      m.lines.forEach(function (ln) {
        if (m.dotty) ln.forEach(function (p, i) { if (i % 2) return; ctx.save(); ctx.fillStyle = m.sc; ctx.strokeStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.arc(p.x + Math.sin(i * 7) * 4, p.y + Math.cos(i * 5) * 4, 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore(); });
        else { stroke(ctx, ln, "rgba(0,0,0,.18)", m.pour ? 14 : 11); stroke(ctx, ln, m.sc, m.pour ? 11 : 8); }
      });
      var cov = Math.round(m.hit.filter(Boolean).length / m.hit.length * 100);
      A().label(ctx, "무늬 따라 그리기 " + cov + "%", L.cx, L.cy + L.s * 0.36, 14);
      if (m.pour) { vgauge(ctx, L.cx + L.s * 0.42, L.cy - L.s * 0.25, 20, L.s * 0.5, m.amt / 1.6, [{ a: 0.85 / 1.6, b: 1.3 / 1.6, col: YEL }]); A().label(ctx, "꿀 양", L.cx + L.s * 0.42 + 10, L.cy + L.s * 0.3, 12); }
    },
  };

  // 11) 담기 (그림자 자리로 끌어다 놓기)
  KINDS.plate = {
    init: function (m, o, L, slow) {
      var n = o.match ? 3 : (o.items || 1); m.items = []; m.limit = (3.5 + 2 * n) * slow; m.tri = o.tri; m.skewer = o.skewer; m.drag = null; m.match = o.match; m.wrong = 0;
      if (m.match) {   // 정거장 정식: 밥·고기·국을 모양이 같은 칸에
        var kinds = [{ k: "rice", col: ICOL.ing_star_rice, name: "밥" }, { k: "meat", col: cookCol(ICOL.ing_meat, 0.5), name: "고기" }, { k: "soup", col: "#f2e2c4", name: "국" }];
        var order = [2, 0, 1];
        m.slots = kinds.map(function (kd, i) { return { k: kd.k, x: L.cx - L.s * 0.2 + i * L.s * 0.2, y: L.cy - L.s * 0.02 }; });
        kinds.forEach(function (kd, i) {
          var hx = L.cx - L.s * 0.24 + order[i] * L.s * 0.24, hy = L.cy + L.s * 0.32, sl = m.slots[i];
          m.items.push({ k: kd.k, col: kd.col, name: kd.name, x: hx, y: hy, hx: hx, hy: hy, tx: sl.x, ty: sl.y, held: false, placed: false, q: 0, b: 0, back: 0 });
        });
        return;
      }
      for (var i = 0; i < n; i++) {
        var tx = n === 1 ? L.cx : m.skewer ? L.cx - L.s * 0.16 + i * L.s * 0.16 : L.cx + Math.cos(i / n * Math.PI * 2 - 0.4) * L.s * 0.16;
        var ty = n === 1 ? L.cy - L.s * 0.02 : m.skewer ? L.cy - L.s * 0.04 : L.cy - L.s * 0.03 + Math.sin(i / n * Math.PI * 2 - 0.4) * L.s * 0.1;
        var hx = L.cx - L.s * 0.24 + i * L.s * 0.16, hy = L.cy + L.s * 0.34;
        m.items.push({ x: hx, y: hy, hx: hx, hy: hy, tx: tx, ty: ty, held: false, placed: false, q: 0, b: 0, back: 0 });
      }
    },
    update: function (m, dt) { m.items.forEach(function (it) { if (it.b) it.b = Math.max(0, it.b - dt * 3); if (it.back) { it.x = lerp(it.x, it.hx, 0.3); it.y = lerp(it.y, it.hy, 0.3); it.back = Math.max(0, it.back - dt); } }); },
    timeout: function (m) { m.finish(avg(m.items.map(function (it) { return it.placed ? it.q : 0; }))); },
    ptr: function (m, ty, x, y, L) {
      if (ty === "down") { var it = m.items.filter(function (i) { return !i.placed && dist(x, y, i.x, i.y) < L.s * 0.12; })[0]; if (it) { it.held = true; it.back = 0; m.drag = it; } }
      else if (ty === "move" && m.drag) { m.drag.x = x; m.drag.y = y; }
      else if (ty === "up" && m.drag) {
        var d = m.drag; d.held = false; m.drag = null;
        var e = dist(d.x, d.y, d.tx, d.ty) / L.s, tol = relaxed() ? 1.3 : 1;
        if (m.match) {   // 다른 칸에 놓으면 돌아가요
          var other = m.slots.filter(function (sl) { return sl.k !== d.k && dist(d.x, d.y, sl.x, sl.y) / L.s < 0.08; })[0];
          if (other) { m.wrong++; d.back = 0.4; GB.ui.toast(d.name + " 칸이 아니에요", 800); return; }
          e = e * 0.6;   // 칸이 커서 맞추기 쉬움
        }
        if (e < 0.2) { d.placed = true; d.q = e < 0.045 * tol ? 1 : e < 0.1 * tol ? 0.65 : 0.3; d.x = lerp(d.x, d.tx, 0.6); d.y = lerp(d.y, d.ty, 0.6); d.b = 1; }
        else d.back = 0.4;
        if (m.items.every(function (i) { return i.placed; })) m.finish(Math.max(0, avg(m.items.map(function (i) { return i.q; })) - m.wrong * 0.2));
      }
    },
    draw: function (m, ctx, L) {
      if (m.match) return KINDS.plate.drawTray(m, ctx, L);
      plateDraw(ctx, L.cx, L.cy, L.s * 0.32);
      if (m.skewer) { ctx.save(); ctx.strokeStyle = "#c9a26a"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(L.cx - L.s * 0.28, L.cy - L.s * 0.04); ctx.lineTo(L.cx + L.s * 0.28, L.cy - L.s * 0.04); ctx.stroke(); ctx.restore(); }
      var r = L.s * (m.items.length > 1 ? 0.06 : 0.1);
      m.items.forEach(function (it) { if (!it.placed) { ctx.save(); ctx.fillStyle = "rgba(20,20,40,.3)"; ctx.beginPath(); ctx.ellipse(it.tx, it.ty, r, r * 0.75, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); } });
      m.items.forEach(function (it, i) {
        var bob = it.b ? Math.sin(it.b * Math.PI) * 10 : 0, sq = it.b ? 1 - Math.sin(it.b * Math.PI) * 0.18 : 1, y = it.y - bob - (it.held ? 6 : 0);
        if (m.tri) {   // 꾹 눌러 삼각형 주먹밥
          ctx.save(); ctx.translate(it.x, y); ctx.scale(1 / sq, sq);
          ctx.fillStyle = m.col; ctx.strokeStyle = "rgba(40,20,10,.35)"; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r * 0.95, r * 0.7); ctx.lineTo(-r * 0.95, r * 0.7); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#2c3a2a"; ctx.fillRect(-r * 0.4, r * 0.25, r * 0.8, r * 0.45); ctx.restore();
        } else blob(ctx, it.x, y, r, r * 0.75 * sq, cookCol(m.col, 0.35), i + 9);
      });
      var left = m.items.filter(function (i) { return !i.placed; }).length;
      A().label(ctx, left ? "그림자 자리에 끌어다 놓아요 (" + left + ")" : "딱 맞았어요!", L.cx, L.cy + L.s * 0.45, 14);
    },
    shape: function (ctx, k, x, y, r, fill, stroke) {
      ctx.beginPath();
      if (k === "rice") ctx.arc(x, y, r, 0, Math.PI * 2);
      else if (k === "meat") A().roundRect(ctx, x - r * 1.1, y - r * 0.7, r * 2.2, r * 1.4, 6);
      else { ctx.moveTo(x - r, y - r * 0.4); ctx.quadraticCurveTo(x, y + r * 1.3, x + r, y - r * 0.4); ctx.closePath(); }
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
    },
    drawTray: function (m, ctx, L) {
      var a = A(), r = L.s * 0.065;
      ctx.save(); ctx.fillStyle = "#c9cfe0"; a.roundRect(ctx, L.cx - L.s * 0.34, L.cy - L.s * 0.16, L.s * 0.68, L.s * 0.28, 16); ctx.fill();
      m.slots.forEach(function (sl) { ctx.fillStyle = "#e9edf6"; a.roundRect(ctx, sl.x - L.s * 0.09, sl.y - L.s * 0.11, L.s * 0.18, L.s * 0.2, 10); ctx.fill();
        ctx.setLineDash([5, 5]); ctx.lineWidth = 3; KINDS.plate.shape(ctx, sl.k, sl.x, sl.y, r, null, "rgba(70,80,120,.7)"); ctx.setLineDash([]); });
      ctx.restore();
      m.items.forEach(function (it) {
        var bob = it.b ? Math.sin(it.b * Math.PI) * 10 : 0;
        ctx.save(); ctx.lineWidth = 2; KINDS.plate.shape(ctx, it.k, it.x, it.y - bob - (it.held ? 6 : 0), r * 0.95, it.col, "rgba(40,20,10,.4)"); ctx.restore();
      });
      var left = m.items.filter(function (i) { return !i.placed; }).length;
      a.label(ctx, left ? "모양이 같은 칸에 끌어다 놓아요 (" + left + ")" : "정식 완성!", L.cx, L.cy + L.s * 0.45, 14);
    },
  };

  // ── 시그니처 동작들 (요리마다 하나씩)

  // 꾹꾹 쥐기 (별쌀 주먹밥): 누르고 있으면 힘이 차오르고, 초록에서 떼기 × 3번 → 삼각형
  KINDS.press = {
    init: function (m, o, L, slow) { m.n = 0; m.p = 0; m.hold = false; m.qs = []; m.limit = 9 * slow; m.za = relaxed() ? 0.52 : 0.58; m.zb = relaxed() ? 0.86 : 0.8; m.squish = 0; },
    update: function (m, dt) { if (m.hold) { m.p += dt * 0.75; if (m.p >= 1) { m.hold = false; KINDS.press.rel(m); } } m.squish = lerp(m.squish, m.hold ? 1 : 0, 0.25); },
    rel: function (m) {
      var c = (m.za + m.zb) / 2, w = (m.zb - m.za) / 2;
      m.qs.push(m.p >= m.za && m.p <= m.zb ? (Math.abs(m.p - c) < w * 0.6 ? 1 : 0.65) : m.p > m.zb ? 0.15 : 0.3);
      m.n++; m.p = 0; if (m.n >= 3) m.finish(avg(m.qs));
    },
    timeout: function (m) { while (m.qs.length < 3) m.qs.push(0); m.finish(avg(m.qs)); },
    ptr: function (m, ty) { if (ty === "down") { m.hold = true; m.p = 0; } else if (ty === "up" && m.hold) { m.hold = false; if (m.p > 0.1) KINDS.press.rel(m); } },
    draw: function (m, ctx, L) {
      board(ctx, L);
      var k = m.n / 3, r = L.s * 0.16, sq = 1 - m.squish * 0.12;
      ctx.save(); ctx.translate(L.cx, L.cy); ctx.scale(1 + m.squish * 0.08, sq);   // 동그란 밥 → 삼각형
      ctx.fillStyle = m.col; ctx.strokeStyle = "rgba(40,20,10,.35)"; ctx.lineWidth = 3; ctx.beginPath();
      for (var i = 0; i <= 60; i++) { var a = -Math.PI / 2 + i / 60 * Math.PI * 2, tri = triR(a) * r, rr = lerp(r, tri, k); if (i) ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      ctx.fill(); ctx.stroke(); if (m.n >= 3) { ctx.fillStyle = "#2c3a2a"; ctx.fillRect(-r * 0.45, r * 0.2, r * 0.9, r * 0.5); } ctx.restore();
      // 손바닥 두 개
      ctx.save(); ctx.globalAlpha = 0.85; ctx.fillStyle = "#f3c9a8";
      [-1, 1].forEach(function (sd) { ctx.beginPath(); ctx.ellipse(L.cx + sd * (r * 1.5 - m.squish * r * 0.35), L.cy, r * 0.42, r * 0.7, 0, 0, Math.PI * 2); ctx.fill(); });
      ctx.restore();
      hgauge(ctx, L.cx - L.s * 0.25, L.cy - L.s * 0.3, L.s * 0.5, 16, m.p, [{ a: m.za, b: m.zb, col: GREEN }, { a: 0.95, b: 1, col: RED }]);
      A().label(ctx, "꾹! " + m.n + " / 3 · 초록에서 떼요", L.cx, L.cy + L.s * 0.34, 14);
    },
  };
  function triR(a) { var s3 = Math.PI * 2 / 3, b = ((a + Math.PI / 2) % s3 + s3) % s3 - s3 / 2; return 0.62 / Math.cos(b) > 1.25 ? 1.25 : 0.62 / Math.cos(b); }

  // 튜브 짜기 (튜브 우유 수프): 튜브를 아래→위로 훑으면 우유가 냄비에, 노란 줄에서 멈추기
  KINDS.squeeze = {
    init: function (m, o, L, slow) { m.amt = 0; m.idle = 0; m.last = null; m.limit = 8 * slow; m.za = relaxed() ? 0.62 : 0.66; m.zb = relaxed() ? 0.88 : 0.84; m.tx = L.cx - L.s * 0.24; m.tt = L.cy - L.s * 0.28; m.tb = L.cy + L.s * 0.22; m.flow = 0; m.squeezeY = null; },
    update: function (m, dt) { m.idle += dt; m.flow = Math.max(0, m.flow - dt * 2); if (m.amt >= 1) m.finish("아쉬움"); else if (m.amt > 0.3 && m.idle > 1) KINDS.squeeze.judge(m); },
    judge: function (m) { var c = (m.za + m.zb) / 2, w = (m.zb - m.za) / 2; m.finish(m.amt >= m.za && m.amt <= m.zb ? (Math.abs(m.amt - c) < w * 0.6 ? "완벽" : "좋음") : "아쉬움"); },
    timeout: function (m) { KINDS.squeeze.judge(m); },
    ptr: function (m, ty, x, y, L) {
      if (ty === "down") { m.last = Math.abs(x - m.tx) < L.s * 0.12 ? y : null; return; }
      if (ty === "up") { m.last = null; m.squeezeY = null; return; }
      if (m.last == null) return;
      var up = m.last - y;
      if (up > 0 && Math.abs(x - m.tx) < L.s * 0.14) { m.amt += up / (m.tb - m.tt) * 0.28; m.flow = 1; m.idle = 0; m.squeezeY = y; }
      m.last = y;
    },
    draw: function (m, ctx, L, t) {
      var a = A(), px = L.cx + L.s * 0.14, py = L.cy + L.s * 0.08, pw = L.s * 0.22;
      // 냄비 + 차오르는 우유
      ctx.save(); ctx.fillStyle = "#9aa3b8"; a.roundRect(ctx, px - pw, py - L.s * 0.16, pw * 2, L.s * 0.3, 14); ctx.fill();
      var lv = clamp(m.amt, 0, 1.05); ctx.fillStyle = "#f6f7ff"; a.roundRect(ctx, px - pw + 8, py + L.s * 0.12 - lv * L.s * 0.26, pw * 2 - 16, lv * L.s * 0.26, 8); ctx.fill();
      ctx.strokeStyle = YEL; ctx.lineWidth = 3; [m.za, m.zb].forEach(function (z) { var yy = py + L.s * 0.12 - z * L.s * 0.26; ctx.beginPath(); ctx.moveTo(px - pw + 4, yy); ctx.lineTo(px + pw - 4, yy); ctx.stroke(); });
      ctx.restore();
      // 튜브 (짠 자리는 납작)
      var sq = m.squeezeY;
      ctx.save(); ctx.fillStyle = "#e8eefc"; ctx.strokeStyle = "#8a93b6"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(m.tx - 20, m.tb); ctx.lineTo(m.tx - (sq ? 8 : 20), sq || m.tt); ctx.lineTo(m.tx - 20, m.tt); ctx.lineTo(m.tx - 8, m.tt - 18); ctx.lineTo(m.tx + 8, m.tt - 18); ctx.lineTo(m.tx + 20, m.tt); ctx.lineTo(m.tx + (sq ? 8 : 20), sq || m.tt); ctx.lineTo(m.tx + 20, m.tb); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      if (m.flow > 0) stroke(ctx, [{ x: m.tx, y: m.tt - 18 }, { x: (m.tx + px) / 2, y: m.tt - 50 }, { x: px, y: py - L.s * 0.1 }], "rgba(255,255,255," + m.flow + ")", 7);
      if (!m.done && m.amt < 0.05) { var k = (t * 0.8) % 1; ctx.save(); ctx.globalAlpha = 1 - k; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(m.tx, lerp(m.tb, m.tt, k), 10, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      A().label(ctx, m.amt > m.zb ? "넘치겠어요!" : "튜브를 아래에서 위로 쭉", L.cx, L.cy + L.s * 0.36, 14);
    },
  };

  // 떠다니는 달걀 잡기 (무중력 오믈렛)
  KINDS.catch = {
    init: function (m, o, L, slow) { m.got = 0; m.miss = 0; m.need = null; m.eggs = []; m.spawn = 0; m.limit = 9 * slow; m.speed = L.s * 0.18 / slow; m.pops = []; },
    update: function (m, dt, L) {
      m.spawn -= dt;
      if (m.spawn <= 0 && m.eggs.length < 2) { m.eggs.push({ x: L.cx + (Math.random() - 0.5) * L.s * 0.5, y: L.cy + L.s * 0.36, ph: Math.random() * 6 }); m.spawn = 0.9; }
      m.eggs.forEach(function (e) { e.y -= m.speed * dt; e.ph += dt * 3; e.x += Math.sin(e.ph) * L.s * 0.15 * dt; });
      var esc = m.eggs.filter(function (e) { return e.y < L.top + 30; }); if (esc.length) { m.miss += esc.length; m.eggs = m.eggs.filter(function (e) { return e.y >= L.top + 30; }); }
      m.pops.forEach(function (p) { p.t -= dt; }); m.pops = m.pops.filter(function (p) { return p.t > 0; });
      if (m.got >= 3) m.finish(m.miss === 0 ? "완벽" : m.miss <= 1 ? "좋음" : "아쉬움");
    },
    timeout: function (m) { m.finish(m.got >= 3 ? "좋음" : "아쉬움"); },
    ptr: function (m, ty, x, y, L) {
      if (ty !== "down") return;
      var e = m.eggs.filter(function (e) { return dist(x, y, e.x, e.y) < L.s * 0.09; })[0];
      if (e) { m.got++; m.pops.push({ x: e.x, y: e.y, t: 0.5 }); m.eggs.splice(m.eggs.indexOf(e), 1); }
    },
    draw: function (m, ctx, L) {
      bowl(ctx, L.cx, L.cy + L.s * 0.3, L.s * 0.16);
      for (var i = 0; i < m.got; i++) blob(ctx, L.cx - L.s * 0.06 + i * L.s * 0.06, L.cy + L.s * 0.28, L.s * 0.05, L.s * 0.035, m.col, i);
      m.eggs.forEach(function (e) {
        ctx.save(); ctx.fillStyle = "#fff8e6"; ctx.strokeStyle = "rgba(60,40,20,.4)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(e.x, e.y, L.s * 0.05, L.s * 0.065, Math.sin(e.ph) * 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.globalAlpha = 0.5; ctx.strokeStyle = "#bfe9ff"; ctx.beginPath(); ctx.arc(e.x, e.y, L.s * 0.085, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      });
      m.pops.forEach(function (p) { ctx.save(); ctx.globalAlpha = p.t * 2; ctx.fillStyle = "#ffd36b"; ctx.font = GB.font(18); ctx.textAlign = "center"; ctx.fillText("잡았다!", p.x, p.y - (0.5 - p.t) * 40); ctx.restore(); });
      A().label(ctx, "달걀 " + m.got + " / 3" + (m.miss ? " · 놓침 " + m.miss : ""), L.cx, L.cy + L.s * 0.46, 14);
    },
  };

  // 면 뽑기 (무중력 국수): 반죽에서 바깥으로 쭉 끌기 × 4
  KINDS.pull = {
    init: function (m, o, L, slow) { m.n = 0; m.strands = []; m.cur = null; m.limit = 8 * slow; m.short = 0; },
    update: function () {},
    timeout: function (m) { m.finish(m.n >= 4 ? 0.6 : m.n >= 2 ? 0.4 : 0.1); },
    ptr: function (m, ty, x, y, L) {
      if (ty === "down") { if (dist(x, y, L.cx, L.cy) < L.s * 0.14) m.cur = { x: x, y: y }; }
      else if (ty === "move" && m.cur) { m.cur.x = x; m.cur.y = y; }
      else if (ty === "up" && m.cur) {
        var d = dist(m.cur.x, m.cur.y, L.cx, L.cy);
        if (d > L.s * 0.32) { m.n++; m.strands.push(Math.atan2(m.cur.y - L.cy, m.cur.x - L.cx)); }
        else if (d > L.s * 0.15) { m.short++; GB.ui.toast("조금 더 길게!", 700); }
        m.cur = null;
        if (m.n >= 4) m.finish(m.short === 0 && m.t < m.limit * 0.7 ? "완벽" : m.short <= 1 ? "좋음" : "아쉬움");
      }
    },
    draw: function (m, ctx, L, t) {
      board(ctx, L);
      m.strands.forEach(function (a, i) { for (var k = 0; k < 3; k++) { var aa = a + (k - 1) * 0.05; stroke(ctx, [{ x: L.cx, y: L.cy }, { x: L.cx + Math.cos(aa) * L.s * 0.36, y: L.cy + Math.sin(aa) * L.s * 0.24 + Math.sin(t * 2 + i + k) * 6 }], m.col, 5); } });
      if (m.cur) stroke(ctx, [{ x: L.cx, y: L.cy }, m.cur], m.col, 12);
      blob(ctx, L.cx, L.cy, L.s * 0.12 * (1 - m.n * 0.12), L.s * 0.09 * (1 - m.n * 0.12), m.col, 3);
      if (!m.cur && !m.done) { var k2 = (t * 0.8) % 1, a2 = m.n * 1.4 + 0.4; ctx.save(); ctx.globalAlpha = 1 - k2; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(L.cx + Math.cos(a2) * L.s * 0.36 * k2, L.cy + Math.sin(a2) * L.s * 0.24 * k2, 10, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      A().label(ctx, "쭉! 면 " + m.n + " / 4가닥", L.cx, L.cy + L.s * 0.36, 14);
    },
  };

  // 빵가루 굴리기 (자갈 감자 크로켓): 덩어리를 빵가루 위로 끌고 다니기
  KINDS.roll = {
    init: function (m, o, L, slow) { m.coat = 0; m.bx = L.cx - L.s * 0.25; m.by = L.cy; m.held = false; m.limit = 6 * slow; m.rot = 0; m.dots = []; },
    update: function (m) { if (m.coat >= 1) m.finish(m.t < m.limit * 0.6 ? "완벽" : "좋음"); },
    timeout: function (m) { m.finish(m.coat >= 0.75 ? "좋음" : "아쉬움"); },
    ptr: function (m, ty, x, y, L) {
      if (ty === "down") m.held = dist(x, y, m.bx, m.by) < L.s * 0.12;
      else if (ty === "move" && m.held) {
        var d = dist(x, y, m.bx, m.by), inTray = Math.abs(x - L.cx) < L.s * 0.36 && Math.abs(y - L.cy) < L.s * 0.2;
        if (inTray) { m.coat = Math.min(1, m.coat + d / (L.s * 3)); m.rot += d / (L.s * 0.08); if (Math.random() < 0.4) m.dots.push({ a: Math.random() * 6.28, r: Math.random() }); }
        m.bx = x; m.by = y;
      } else if (ty === "up") m.held = false;
    },
    draw: function (m, ctx, L) {
      var a = A();
      ctx.save(); ctx.fillStyle = "#c89a5a"; a.roundRect(ctx, L.cx - L.s * 0.38, L.cy - L.s * 0.22, L.s * 0.76, L.s * 0.44, 18); ctx.fill();
      ctx.fillStyle = "#e7c27e"; for (var i = 0; i < 70; i++) { ctx.fillRect(L.cx - L.s * 0.36 + (i * 37 % 100) / 100 * L.s * 0.72, L.cy - L.s * 0.2 + (i * 53 % 100) / 100 * L.s * 0.4, 3, 3); }
      ctx.restore();
      var r = L.s * 0.09;
      blob(ctx, m.bx, m.by - (m.held ? 6 : 0), r, r * 0.9, mix(m.col, "#e7c27e", m.coat), 2);
      ctx.save(); ctx.fillStyle = "#b9863e"; m.dots.slice(-40).forEach(function (d) { var aa = d.a + m.rot; ctx.fillRect(m.bx + Math.cos(aa) * r * 0.7 * d.r - 1.5, m.by - (m.held ? 6 : 0) + Math.sin(aa) * r * 0.6 * d.r - 1.5, 3, 3); }); ctx.restore();
      hgauge(ctx, L.cx - L.s * 0.25, L.cy - L.s * 0.32, L.s * 0.5, 14, m.coat, [{ a: 0.95, b: 1, col: GREEN }]);
      A().label(ctx, "빵가루 위로 데굴데굴", L.cx, L.cy + L.s * 0.32, 14);
    },
  };

  // 별 모양 집기 (별똥별 만두): 다섯 귀퉁이를 고리가 작아졌을 때 톡
  KINDS.pinch = {
    init: function (m, o, L, slow) { m.k = 0; m.qs = []; m.ph = 0; m.period = 1.4 * slow; m.limit = 10 * slow; },
    update: function (m, dt) { m.ph += dt / m.period; if (m.ph > 1.25) { m.qs.push(0.2); m.k++; m.ph = 0; if (m.k >= 5) m.finish(avg(m.qs)); } },
    timeout: function (m) { while (m.qs.length < 5) m.qs.push(0); m.finish(avg(m.qs)); },
    pt: function (m, i, L) { var a = -Math.PI / 2 + i * Math.PI * 2 / 5; return { x: L.cx + Math.cos(a) * L.s * 0.2, y: L.cy + Math.sin(a) * L.s * 0.2 }; },
    ptr: function (m, ty, x, y, L) {
      if (ty !== "down") return;
      var p = KINDS.pinch.pt(m, m.k, L);
      if (dist(x, y, p.x, p.y) > L.s * 0.12) return;
      var e = Math.abs(m.ph - 1);   // 고리가 딱 맞았을 때 = ph 1
      m.qs.push(e < 0.1 ? 1 : e < 0.22 ? 0.65 : 0.25); m.k++; m.ph = 0;
      if (m.k >= 5) m.finish(avg(m.qs));
    },
    draw: function (m, ctx, L) {
      plateDraw(ctx, L.cx, L.cy + L.s * 0.05, L.s * 0.36);
      // 만두피: 집은 귀퉁이만큼 별 모양
      ctx.save(); ctx.fillStyle = "#fbf6ea"; ctx.strokeStyle = "rgba(60,40,20,.35)"; ctx.lineWidth = 3; ctx.beginPath();
      for (var i = 0; i <= 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, done = Math.floor(i / 2) < m.k, rr = i % 2 === 0 ? (done ? L.s * 0.22 : L.s * 0.16) : L.s * 0.12; if (i) ctx.lineTo(L.cx + Math.cos(a) * rr, L.cy + Math.sin(a) * rr); else ctx.moveTo(L.cx + Math.cos(a) * rr, L.cy + Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      if (m.k < 5 && !m.done) {
        var p = KINDS.pinch.pt(m, m.k, L), target = L.s * 0.045, rr2 = target + (1 - Math.min(1, m.ph)) * L.s * 0.12;
        ctx.save(); ctx.fillStyle = "rgba(255,213,120,.5)"; ctx.beginPath(); ctx.arc(p.x, p.y, target, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = m.ph > 1 ? "#ff9aa6" : "#fff"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.x, p.y, rr2, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      }
      A().label(ctx, "별 귀퉁이 " + m.k + " / 5", L.cx, L.cy + L.s * 0.38, 14);
    },
  };

  // 달팽이 비틀어 꺼내기 (녹슨 달팽이 버터구이): 천천히 두 바퀴, 너무 빠르면 끊어짐
  KINDS.twist = {
    init: function (m, o, L, slow) { m.acc = 0; m.prev = null; m.snap = 0; m.limit = 9 * slow; m.maxV = 7 * (relaxed() ? 1.3 : 1); m.warn = 0; m.pend = 0; },
    update: function (m, dt) {
      m.warn = Math.max(0, m.warn - dt);
      if (m.pend > 0) {   // 한 프레임 동안 돌린 각도로 빠르기를 재요
        if (m.pend / Math.max(dt, 1 / 120) > m.maxV && m.pend > 0.05) { if (m.warn <= 0) { m.snap++; m.warn = 0.8; GB.ui.toast("앗, 너무 빨라요! 살살", 800); } }
        else m.acc += m.pend;
        m.pend = 0;
      } if (m.acc >= Math.PI * 4) m.finish(m.snap === 0 ? "완벽" : m.snap === 1 ? "좋음" : "아쉬움"); },
    timeout: function (m) { m.finish(m.acc >= Math.PI * 3 ? "좋음" : "아쉬움"); },
    ptr: function (m, ty, x, y, L) {
      if (ty === "down") { m.prev = { a: Math.atan2(y - L.cy, x - L.cx) }; return; }
      if (ty === "up") { m.prev = null; return; }
      if (!m.prev) return;
      var a = Math.atan2(y - L.cy, x - L.cx), d = a - m.prev.a; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
      if (dist(x, y, L.cx, L.cy) > L.s * 0.06) m.pend += Math.abs(d);
      m.prev = { a: a };
    },
    draw: function (m, ctx, L) {
      board(ctx, L);
      var p = clamp(m.acc / (Math.PI * 4), 0, 1);
      // 껍데기 (나선)
      ctx.save(); ctx.translate(L.cx - L.s * 0.05, L.cy); ctx.rotate(m.acc);
      ctx.fillStyle = "#9a5a2e"; ctx.beginPath(); ctx.arc(0, 0, L.s * 0.13, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#5e3418"; ctx.lineWidth = 4; ctx.beginPath();
      for (var i = 0; i < 40; i++) { var a = i * 0.4, rr = L.s * 0.12 * (1 - i / 40); if (i) ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.stroke(); ctx.restore();
      // 빠져나오는 달팽이 살
      blob(ctx, L.cx + L.s * (0.08 + 0.18 * p), L.cy + L.s * 0.02, L.s * (0.04 + 0.05 * p), L.s * 0.035, m.col, 1);
      if (m.warn > 0) { ctx.save(); ctx.globalAlpha = m.warn; ctx.strokeStyle = "#ff9aa6"; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(L.cx - L.s * 0.05, L.cy, L.s * 0.17, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
      hgauge(ctx, L.cx - L.s * 0.25, L.cy - L.s * 0.3, L.s * 0.5, 14, p, []);
      A().label(ctx, "살살 빙글 · " + Math.min(2, Math.floor(m.acc / (Math.PI * 2))) + " / 2바퀴" + (m.snap ? " · 끊어짐 " + m.snap : ""), L.cx, L.cy + L.s * 0.34, 14);
    },
  };

  // 쩍 가르기 (정동석 빵): 가운데를 옆으로 끌어 벌리고, 초록 칸에서 떼기
  KINDS.split = {
    init: function (m, o, L, slow) { m.gap = 0; m.held = false; m.sx = 0; m.limit = 6 * slow; m.za = 0.45; m.zb = relaxed() ? 0.8 : 0.72; m.ok = 0; },
    update: function (m) { if (!m.held && m.ok === 0) m.gap = lerp(m.gap, 0, 0.2); },
    timeout: function (m) { m.finish("아쉬움"); },
    ptr: function (m, ty, x, y, L) {
      if (ty === "down") { if (dist(x, y, L.cx, L.cy) < L.s * 0.18) { m.held = true; m.sx = x; } }
      else if (ty === "move" && m.held) m.gap = clamp(Math.abs(x - m.sx) / (L.s * 0.3), 0, 1.1);
      else if (ty === "up" && m.held) {
        m.held = false;
        if (m.gap < 0.25) return;   // 덜 벌어지면 다시
        var c = (m.za + m.zb) / 2, w = (m.zb - m.za) / 2; m.ok = 1;
        m.finish(m.gap >= m.za && m.gap <= m.zb ? (Math.abs(m.gap - c) < w * 0.6 ? "완벽" : "좋음") : "아쉬움");
        if (m.gap > m.zb) GB.ui.toast("결정이 조금 떨어졌어요", 900);
      }
    },
    draw: function (m, ctx, L) {
      board(ctx, L);
      var off = m.gap * L.s * 0.14, rx = L.s * 0.22, ry = L.s * 0.14, col = cookCol(m.col, 0.55);
      [-1, 1].forEach(function (sd) {
        ctx.save(); ctx.beginPath(); ctx.rect(sd < 0 ? L.cx - rx - 10 - off : L.cx + off, L.cy - ry - 10, rx + 10, ry * 2 + 20); ctx.clip();
        ctx.translate(sd * off, 0); blob(ctx, L.cx, L.cy, rx, ry, col, 4);
        // 속의 보라 결정
        ctx.fillStyle = "rgba(160,110,255,.95)";
        for (var g = 0; g < 7; g++) { var gy = L.cy + (g - 3) * ry * 0.22, gx = L.cx + sd * (4 + (g % 2) * 6); ctx.beginPath(); ctx.moveTo(gx, gy - 9); ctx.lineTo(gx + sd * 10, gy); ctx.lineTo(gx, gy + 9); ctx.fill(); }
        ctx.restore();
      });
      hgauge(ctx, L.cx - L.s * 0.25, L.cy - L.s * 0.3, L.s * 0.5, 14, m.gap / 1.1, [{ a: m.za / 1.1, b: m.zb / 1.1, col: GREEN }]);
      A().label(ctx, "가운데를 잡고 옆으로 쩍!", L.cx, L.cy + L.s * 0.34, 14);
    },
  };

  // 용암 거품 터뜨리기 (용암 스튜): 커지기 전에 톡
  KINDS.pop = {
    init: function (m, o, L, slow) { m.bub = []; m.spawn = 0.3; m.got = 0; m.miss = 0; m.limit = 6 * slow; m.grow = 0.55 / slow; m.fx = []; },
    update: function (m, dt, L) {
      m.spawn -= dt;
      if (m.spawn <= 0 && m.t < m.limit - 0.8) { m.bub.push({ x: L.cx + (Math.random() - 0.5) * L.s * 0.4, y: L.cy + (Math.random() - 0.5) * L.s * 0.16, r: 0 }); m.spawn = 0.55 + Math.random() * 0.35; }
      m.bub.forEach(function (b) { b.r += dt * m.grow; });
      var big = m.bub.filter(function (b) { return b.r >= 1; }); if (big.length) { m.miss += big.length; big.forEach(function (b) { m.fx.push({ x: b.x, y: b.y, t: 0.6, bad: true }); }); m.bub = m.bub.filter(function (b) { return b.r < 1; }); }
      m.fx.forEach(function (f) { f.t -= dt; }); m.fx = m.fx.filter(function (f) { return f.t > 0; });
    },
    timeout: function (m) { var tot = m.got + m.miss; m.finish(tot ? m.got / tot * (m.miss === 0 ? 1 : 0.95) : 0.5); },
    ptr: function (m, ty, x, y, L) {
      if (ty !== "down") return;
      var b = m.bub.filter(function (b) { return dist(x, y, b.x, b.y) < L.s * (0.03 + 0.07 * b.r) + 12; })[0];
      if (b) { m.got++; m.fx.push({ x: b.x, y: b.y, t: 0.4 }); m.bub.splice(m.bub.indexOf(b), 1); }
    },
    draw: function (m, ctx, L, t) {
      var a = A(), w2 = L.s * 0.3;
      ctx.save(); ctx.fillStyle = "#5a5f74"; a.roundRect(ctx, L.cx - w2, L.cy - L.s * 0.14, w2 * 2, L.s * 0.32, 18); ctx.fill();
      ctx.fillStyle = "#e2541e"; ctx.beginPath(); ctx.ellipse(L.cx, L.cy, w2 * 0.92, L.s * 0.11, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      m.bub.forEach(function (b) { var rr = L.s * (0.02 + 0.07 * b.r); ctx.save(); ctx.fillStyle = mix("#ff8a3a", "#ffd36b", b.r); ctx.strokeStyle = b.r > 0.75 ? "#fff" : "rgba(255,255,255,.5)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(b.x, b.y - rr * 0.5, rr, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore(); });
      m.fx.forEach(function (f) { ctx.save(); ctx.globalAlpha = f.t * 1.6; ctx.fillStyle = f.bad ? "#ff6a3d" : "#fff"; for (var k = 0; k < 6; k++) { var an = k * 1.05; ctx.beginPath(); ctx.arc(f.x + Math.cos(an) * (0.6 - f.t) * 60, f.y + Math.sin(an) * (0.6 - f.t) * 40, 4, 0, Math.PI * 2); ctx.fill(); } ctx.restore(); });
      A().label(ctx, "톡! " + m.got + (m.miss ? " · 넘침 " + m.miss : ""), L.cx, L.cy + L.s * 0.3, 14);
    },
  };

  // 소금 껍질 덮기 (운석 갑각 소금구이): 문질러 칠하기
  KINDS.paint = {
    init: function (m, o, L, slow) {
      m.limit = 6 * slow; m.cells = []; m.waste = 0; m.paint = 0; m.last = null; m.strokes = [];
      for (var gx = -5; gx <= 5; gx++) for (var gy = -3; gy <= 3; gy++) { var x = gx / 5, y = gy / 3; if (x * x + y * y <= 1) m.cells.push({ x: L.cx + x * L.s * 0.24, y: L.cy + y * L.s * 0.14, on: false }); }
    },
    update: function (m) { var c = m.cells.filter(function (c) { return c.on; }).length / m.cells.length; if (c >= 0.96) KINDS.paint.judge(m); },
    judge: function (m) { var c = m.cells.filter(function (c) { return c.on; }).length / m.cells.length, acc = m.paint ? 1 - m.waste / m.paint : 0; m.finish(c * 0.7 + clamp(acc, 0, 1) * 0.3); },
    timeout: function (m) { KINDS.paint.judge(m); },
    ptr: function (m, ty, x, y, L) {
      if (ty === "down") { m.last = { x: x, y: y }; m.strokes.push([m.last]); return; }
      if (ty === "up") { m.last = null; return; }
      if (!m.last) return;
      var ex = (x - L.cx) / (L.s * 0.27), ey = (y - L.cy) / (L.s * 0.17); m.paint++; if (ex * ex + ey * ey > 1.15) m.waste++;
      m.cells.forEach(function (c) { if (dist(x, y, c.x, c.y) < L.s * 0.06) c.on = true; });
      m.last = { x: x, y: y }; m.strokes[m.strokes.length - 1].push(m.last);
    },
    draw: function (m, ctx, L) {
      board(ctx, L);
      blob(ctx, L.cx, L.cy, L.s * 0.26, L.s * 0.16, m.col, 6);
      ctx.save(); ctx.fillStyle = "#ff8a6a"; [-1, 1].forEach(function (sd) { for (var k = 0; k < 3; k++) ctx.fillRect(L.cx + sd * L.s * (0.24 + k * 0.02), L.cy - L.s * 0.08 + k * L.s * 0.07, sd * L.s * 0.07, 6); }); ctx.restore();
      m.strokes.forEach(function (sk) { stroke(ctx, sk, "rgba(250,250,255,.95)", L.s * 0.11); });
      m.cells.forEach(function (c) { if (!c.on) { ctx.save(); ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.beginPath(); ctx.arc(c.x, c.y, 2.5, 0, Math.PI * 2); ctx.fill(); ctx.restore(); } });
      var cov = Math.round(m.cells.filter(function (c) { return c.on; }).length / m.cells.length * 100);
      A().label(ctx, "소금 덮기 " + cov + "%", L.cx, L.cy + L.s * 0.32, 14);
    },
  };

  // 틀 뒤집어 빼기 (달빛 젤리 푸딩): 아래로 휙, 알맞은 세기
  KINDS.flick = {
    init: function (m, o, L, slow) { m.tries = 0; m.st = null; m.limit = 7 * slow; m.out = 0; m.wob = 0; m.lo = relaxed() ? 0.9 : 1.1; m.hi = relaxed() ? 3.6 : 3.0; },
    update: function (m, dt) { m.wob = Math.max(0, m.wob - dt); if (m.out) m.out = Math.min(1, m.out + dt * 3); },
    timeout: function (m) { m.finish("아쉬움"); },
    ptr: function (m, ty, x, y, L) {
      if (m.out) return;
      if (ty === "down") { m.st = { y: y, t: m.t }; return; }
      if (ty !== "up" || !m.st) return;
      var dy = (y - m.st.y) / L.s, v = dy / Math.max(0.05, m.t - m.st.t); m.st = null;
      if (dy < 0.12) return;
      m.tries++;
      if (v < m.lo) { m.wob = 0.6; GB.ui.toast("조금 더 세게 휙!", 800); if (m.tries >= 3) { m.out = 0.01; m.finish("아쉬움"); } return; }
      m.out = 0.01; m.wob = 1.2;
      var mid = (m.lo + m.hi) / 2;
      m.finish(v > m.hi ? "아쉬움" : Math.abs(v - mid) < (m.hi - m.lo) * 0.3 && m.tries === 1 ? "완벽" : "좋음");
      if (v > m.hi) GB.ui.toast("앗, 조금 찌그러졌어요", 900);
    },
    draw: function (m, ctx, L, t) {
      plateDraw(ctx, L.cx, L.cy + L.s * 0.2, L.s * 0.3);
      var jy = L.cy - L.s * 0.12 + m.out * L.s * 0.3, wob = Math.sin(t * 20) * m.wob * 0.12;
      if (m.out) {   // 말랑 흔들리는 젤리
        ctx.save(); ctx.translate(L.cx, jy); ctx.scale(1 + wob, 1 - wob);
        ctx.fillStyle = "rgba(201,139,240,.85)"; ctx.beginPath(); ctx.moveTo(-L.s * 0.12, L.s * 0.08); ctx.lineTo(-L.s * 0.08, -L.s * 0.08); ctx.lineTo(L.s * 0.08, -L.s * 0.08); ctx.lineTo(L.s * 0.12, L.s * 0.08); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.45)"; ctx.fillRect(-L.s * 0.05, -L.s * 0.06, L.s * 0.03, L.s * 0.1); ctx.restore();
      }
      // 틀 (뒤집힌 컵)
      ctx.save(); ctx.translate(L.cx, L.cy - L.s * 0.12 + Math.sin(t * 30) * m.wob * 3 - (m.out ? m.out * L.s * 0.1 : 0)); ctx.globalAlpha = m.out ? 1 - m.out * 0.6 : 1;
      ctx.fillStyle = "#c8d2e6"; ctx.beginPath(); ctx.moveTo(-L.s * 0.14, L.s * 0.09); ctx.lineTo(-L.s * 0.1, -L.s * 0.1); ctx.lineTo(L.s * 0.1, -L.s * 0.1); ctx.lineTo(L.s * 0.14, L.s * 0.09); ctx.closePath(); ctx.fill(); ctx.restore();
      if (!m.out && !m.done) { var k = (t * 1.2) % 1; ctx.save(); ctx.globalAlpha = 1 - k; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(L.cx + L.s * 0.25, L.cy - L.s * 0.2 + k * L.s * 0.35, 10, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      A().label(ctx, m.out ? "톡! 빠졌어요" : "아래로 휙 쓸어내려요", L.cx, L.cy + L.s * 0.4, 14);
    },
  };

  // 약한 곳 두드리기 (철갑 대왕게 통찜): 반짝이는 금을 반짝일 때 톡
  KINDS.crack = {
    init: function (m, o, L, slow) { m.k = 0; m.qs = []; m.ph = 0; m.per = 1.2 * slow; m.limit = 9 * slow; m.spots = [[-0.16, -0.06], [0.12, -0.08], [-0.05, 0.08], [0.18, 0.06]]; m.fx = []; },
    update: function (m, dt) { m.ph += dt / m.per; if (m.ph >= 1.3) { m.qs.push(0.15); m.k++; m.ph = 0; if (m.k >= 4) m.finish(avg(m.qs)); } m.fx.forEach(function (f) { f.t -= dt; }); m.fx = m.fx.filter(function (f) { return f.t > 0; }); },
    timeout: function (m) { while (m.qs.length < 4) m.qs.push(0); m.finish(avg(m.qs)); },
    ptr: function (m, ty, x, y, L) {
      if (ty !== "down" || m.k >= 4) return;
      var sp = m.spots[m.k], sx = L.cx + sp[0] * L.s, sy = L.cy + sp[1] * L.s;
      if (dist(x, y, sx, sy) > L.s * 0.1) { m.qs.push(0.3); m.fx.push({ x: x, y: y, t: 0.4, bad: true }); m.k++; m.ph = 0; if (m.k >= 4) m.finish(avg(m.qs)); return; }
      var glow = Math.sin(Math.min(1, m.ph) * Math.PI);   // 반짝임이 가장 밝을 때(가운데) 누르면 완벽
      m.qs.push(glow > 0.85 ? 1 : glow > 0.5 ? 0.65 : 0.3); m.fx.push({ x: sx, y: sy, t: 0.5 }); m.k++; m.ph = 0;
      if (m.k >= 4) m.finish(avg(m.qs));
    },
    draw: function (m, ctx, L) {
      board(ctx, L);
      blob(ctx, L.cx, L.cy, L.s * 0.3, L.s * 0.18, m.col, 8);
      ctx.save(); ctx.strokeStyle = "#8a2a1a"; ctx.lineWidth = 6; [-1, 1].forEach(function (sd) { ctx.beginPath(); ctx.moveTo(L.cx + sd * L.s * 0.25, L.cy - L.s * 0.08); ctx.quadraticCurveTo(L.cx + sd * L.s * 0.4, L.cy - L.s * 0.22, L.cx + sd * L.s * 0.32, L.cy - L.s * 0.26); ctx.stroke(); }); ctx.restore();
      m.spots.forEach(function (sp, i) {
        var sx = L.cx + sp[0] * L.s, sy = L.cy + sp[1] * L.s, done = i < m.k, now = i === m.k;
        ctx.save(); ctx.strokeStyle = done ? "#3a1a10" : now ? "rgba(255,240,180," + (0.3 + 0.7 * Math.sin(Math.min(1, m.ph) * Math.PI)) + ")" : "rgba(80,30,20,.5)"; ctx.lineWidth = done ? 4 : 3;
        ctx.beginPath(); ctx.moveTo(sx - 14, sy - 6); ctx.lineTo(sx - 4, sy + 4); ctx.lineTo(sx + 4, sy - 4); ctx.lineTo(sx + 14, sy + 6); ctx.stroke();
        if (now) { ctx.globalAlpha = 0.5 * Math.sin(Math.min(1, m.ph) * Math.PI); ctx.fillStyle = "#fff4c0"; ctx.beginPath(); ctx.arc(sx, sy, 22, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
      });
      m.fx.forEach(function (f) { ctx.save(); ctx.globalAlpha = f.t * 2; ctx.fillStyle = f.bad ? "#ff9aa6" : "#fff"; ctx.font = GB.font(18); ctx.textAlign = "center"; ctx.fillText(f.bad ? "빗나감" : "톡!", f.x, f.y - 20 - (0.5 - f.t) * 30); ctx.restore(); });
      A().label(ctx, "약한 곳 " + m.k + " / 4", L.cx, L.cy + L.s * 0.34, 14);
    },
  };

  // ── 동시 처리: 냄비·찜통·화덕에 올려 두기 / 꺼내기
  var BG_NAME = { pot: "냄비", steam: "찜통", oven: "화덕" };
  KINDS.bgstart = {
    init: function (m, o, L, slow) { m.station = o.station || "pot"; m.dur = (o.dur || 7) * (relaxed() ? 1.2 : 1); m.limit = 99; },
    update: function (m) {
      if (m.done) return;
      st.bg = { station: m.station, t: 0, dur: m.dur, win: relaxed() ? 3.5 : 2.6, name: BG_NAME[m.station], col: m.col, res: null };
      m.finish(null);
    },
    timeout: function () {},
    ptr: function () {},
    draw: function (m, ctx, L) { A().label(ctx, BG_NAME[m.station] + "에 올려 두면 혼자 익어요", L.cx, L.cy + L.s * 0.05, 15); },
  };
  KINDS.bgcollect = {
    init: function (m) { m.limit = 99; },
    update: function (m) { if (!st.bg) m.finish("좋음"); else if (st.bg.res) m.finish(st.bg.res); },
    timeout: function () {},
    ptr: function () {},
    draw: function (m, ctx, L, t) {
      if (!st.bg) return;
      var ready = st.bg.t >= st.bg.dur, k = (t * 1.5) % 1;
      // 아이콘을 가리키는 화살표
      ctx.save(); ctx.strokeStyle = ready ? "#ffd36b" : "rgba(255,255,255,.6)"; ctx.lineWidth = 5; ctx.lineCap = "round";
      var ax = lerp(L.cx, L.bgX, 0.2 + 0.6 * k), ay = lerp(L.cy, L.bgY, 0.2 + 0.6 * k);
      ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.arc(ax, ay, 10, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      A().label(ctx, ready ? st.bg.name + "가 다 됐어요! 오른쪽 위를 눌러 꺼내요" : st.bg.name + "에서 익는 중… 다 되면 눌러요", L.cx, L.cy, 15);
    },
  };
  function drawBg(ctx, L, t) {
    var b = st && st.bg; if (!b || b.gone) return;
    var x = L.bgX, y = L.bgY, r = L.bgR, a = A(), p = clamp(b.t / b.dur, 0, 1), ready = b.t >= b.dur && !b.res, over = b.t > b.dur + b.win;
    ctx.save();
    ctx.fillStyle = "rgba(10,12,30,.6)"; ctx.beginPath(); ctx.arc(x, y, r * 1.15, 0, Math.PI * 2); ctx.fill();
    if (b.station === "oven") { ctx.fillStyle = "#8a5a3c"; a.roundRect(ctx, x - r * 0.7, y - r * 0.5, r * 1.4, r, r * 0.4); ctx.fill(); ctx.fillStyle = "#ff9a3a"; ctx.beginPath(); ctx.ellipse(x, y + r * 0.1, r * 0.4, r * 0.25, 0, Math.PI, 0); ctx.fill(); }
    else if (b.station === "steam") { ctx.fillStyle = "#d7b277"; a.roundRect(ctx, x - r * 0.65, y - r * 0.45, r * 1.3, r * 0.9, 8); ctx.fill(); ctx.strokeStyle = "#a98450"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - r * 0.65, y); ctx.lineTo(x + r * 0.65, y); ctx.stroke(); }
    else { ctx.fillStyle = "#9aa3b8"; a.roundRect(ctx, x - r * 0.65, y - r * 0.35, r * 1.3, r * 0.8, 8); ctx.fill(); ctx.fillStyle = mix(b.col || "#f2e2c4", "#e0a64a", p * 0.5); ctx.beginPath(); ctx.ellipse(x, y - r * 0.35, r * 0.6, r * 0.14, 0, 0, Math.PI * 2); ctx.fill(); }
    if (!b.res) { for (var i = 0; i < 3; i++) { var kk = (t * 0.6 + i / 3) % 1; ctx.globalAlpha = (1 - kk) * 0.6; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x + (i - 1) * r * 0.3, y - r * 0.6 - kk * r * 0.6, 4 + kk * 5, 0, Math.PI * 2); ctx.fill(); } ctx.globalAlpha = 1; }
    ctx.lineWidth = 6; ctx.lineCap = "round"; ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = b.res ? "#8be8a8" : over ? "#ff6a5a" : ready ? "#ffd36b" : "#8be8a8";
    ctx.beginPath(); ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p); ctx.stroke();
    if (ready) { ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 10); ctx.fillStyle = over ? "#ff6a5a" : "#ffd36b"; ctx.beginPath(); ctx.arc(x, y, r * 1.25, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    a.label(ctx, b.res ? "꺼냈어요" : ready ? (over ? "타요! 눌러요" : "다 됐어요! 눌러요") : b.name + " " + Math.ceil(b.dur - b.t) + "초", x, y + r * 1.45, 12);
  }
  function collectBg() {
    var b = st.bg; if (!b || b.res) return;
    var e = b.t - b.dur;
    b.res = b.t < b.dur * 0.8 ? "아쉬움" : e < 0 ? "좋음" : e <= b.win * 0.5 ? "완벽" : e <= b.win ? "좋음" : "아쉬움";
    st.flash = { text: b.res, t: 1 };
    GB.sfx.play(b.res === "완벽" ? "perfect" : b.res === "좋음" ? "good" : "miss");
    if (b.res === "완벽") perfectFx();
    GB.ui.toast(b.t < b.dur * 0.8 ? b.name + "에서 너무 일찍 꺼냈어요" : b.name + "에서 꺼냈어요 (" + b.res + ")", 1000);
  }
  // 올려 둔 냄비·찜통·화덕은 다른 손질을 하는 동안에도, 다른 주문을 만드는 동안에도 익어요
  function bgTick(x, dt, quiet) {
    var b = x.bg; if (!b || b.res || x.finished) return;
    b.t += dt;
    if (b.t >= b.dur && !b.dinged) { b.dinged = true; GB.sfx.play("ding"); if (quiet) GB.ui.toast(x.name + ": " + b.name + "가 다 됐어요", 1300); }
    if (b.t > b.dur + b.win + 3) { b.res = "아쉬움"; GB.ui.toast((quiet ? x.name + ": " : "") + b.name + "에 너무 오래 뒀어요", 1200); }
  }

  // ── 화면 배치 (무대 크기에 따라)
  function layout(w, h) {
    var strip = st && st.uid ? 46 : 0;   // 영업 중 직접 조리면 맨 위에 주문 줄
    var portrait = h > w * 0.9, top = (portrait ? h * 0.18 : h * 0.15) + strip;
    var L = { w: w, h: h, portrait: portrait, top: top, strip: strip };
    L.s = Math.min(w * 0.92, (h - top) * 0.92);
    L.cx = w / 2; L.cy = top + (h - top) * 0.5;
    var wide = !portrait && w > h * 1.25;
    L.boardX = wide ? L.cx - L.s * 0.66 : L.cx - L.s * 0.3; L.boardY = wide ? L.cy + L.s * 0.18 : L.cy + L.s * 0.38;
    // 화구 레인지: 산 화구 수만큼 자리
    var n = GB.state.get().burners || 2; L.burners = n;
    var cols = n <= 2 ? 2 : 3, rows = Math.ceil(n / cols);
    L.rw = L.s * (cols === 2 ? 0.62 : 0.84); L.rh = L.s * (rows === 1 ? 0.44 : 0.66);
    L.rx = L.cx - L.rw / 2; L.ry = L.cy - L.rh / 2 - L.s * 0.04;
    var cw = L.rw / cols, ch = (L.rh - 18) / rows, rr = Math.min(cw, ch) * 0.32;
    L.slots = [];
    for (var i = 0; i < n; i++) { var c = i % cols, r = Math.floor(i / cols); L.slots.push({ x: L.rx + cw * (c + 0.5), y: L.ry + ch * (r + 0.55), r: rr }); }
    L.useSlot = rows > 1 ? Math.min(n - 1, cols + 1) : 0;   // 손 닿기 쉬운 자리
    L.ovenX = L.cx + L.s * 0.14; L.ovenY = L.cy - L.s * 0.04;
    L.dialX = L.cx - L.s * 0.28; L.dialY = L.cy - L.s * 0.1;
    L.bgR = Math.max(30, Math.min(48, L.s * 0.07)); L.bgX = w - L.bgR * 1.6; L.bgY = top + L.bgR * 1.9;   // 올려 둔 냄비·찜통·화덕 자리
    if (!wide) { L.dialX = L.cx - L.s * 0.3; L.dialY = L.cy - L.s * 0.16; }
    return L;
  }

  // ── 진행
  var st = null, STEPS = [], L = null, parked = {};
  function api() { return GB.shopApi || null; }
  function newSt(uid, dishId, name) {
    var d = GB.data.DISH[dishId] || GB.bdata.ITEM[dishId];
    return { brew: !!BREW[dishId], uid: uid || null, dish: dishId, name: name || (d ? d.name : "요리"), steps: stepsFor(dishId), results: [], finished: false, flash: null, i: 0, gap: 0, sparks: [], hit: 0 };
  }
  function useSt(x, fresh) {
    st = x; STEPS = x.steps; scene._dish = x.dish;
    var sz = GB.stage.size(); L = layout(sz.w, sz.h);
    if (fresh || !x.m) startStep(x.i || 0);
    else { if (!x.finished && x.m && !x.m.done && x.m.t < 0.05 && x.m.placed !== true) x.m = makeMotion(STEPS[x.i], L); scene.panel(); }
  }
  function park() { if (st && st.uid && !st.finished && !st.dead) parked[st.uid] = st; }
  // 다음으로 만들 주문: 만들다 둔 것 먼저, 그다음 오래 기다린 손님
  function nextId() {
    var ids = Object.keys(parked).map(Number);
    if (ids.length) return ids.sort(function (a, b) { return a - b; })[0];
    var q = api() ? api().tickets().filter(function (t) { return t.st === "queue"; }).sort(function (a, b) { return a.ratio - b.ratio; }) : [];
    return q.length ? q[0].id : null;
  }
  function switchTo(id) {
    if (id == null || (st && st.uid === id && !st.finished)) return;
    GB.ui.closeAll();
    GB.sfx.play("tap");
    if (parked[id]) { park(); var x = parked[id]; delete parked[id]; useSt(x); return; }
    var t = api() && api().take(id); if (!t) return;
    park(); useSt(newSt(id, t.dish.id, t.dish.name), true);
  }
  function goNextOrShop() { var n = nextId(); if (n != null) switchTo(n); else GB.go("shop", {}); }
  function perfectFx() {
    st.hit = 0.08;   // 맞는 순간 아주 잠깐 멈춤
    for (var i = 0; i < 18; i++) { var an = Math.random() * Math.PI * 2, sp = 120 + Math.random() * 220; st.sparks.push({ x: L.cx, y: L.cy - L.s * 0.12, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp - 60, t: 0.7 + Math.random() * 0.3, r: 4 + Math.random() * 5 }); }
  }
  // 만들다 둔 요리: 냄비는 익고, 손님이 가 버리면 정리
  GB.cookPark = {
    tick: function (dt) {
      Object.keys(parked).forEach(function (k) {
        var x = parked[k], t = api() && api().ticket(x.uid);
        if (!t || t.cancel || t.st !== "player") { delete parked[k]; if (t) api().drop(x.uid); GB.ui.toast("손님이 가 버려서 만들다 둔 " + GB.ui.josa(x.name, "은/는") + " 정리했어요", 1500); return; }
        bgTick(x, dt, true);
      });
    },
    has: function (id) { return !!parked[id]; },
    count: function () { return Object.keys(parked).length; },
  };

  function stars(results) {
    var perfect = results.filter(function (r) { return r === "완벽"; }).length;
    var miss = results.filter(function (r) { return r === "아쉬움"; }).length;
    var s = 2;                                   // 기본 ★2
    results = results.filter(function (r) { return r; });
    perfect = results.filter(function (r) { return r === "완벽"; }).length;
    if (perfect >= Math.ceil(results.length / 2) && miss === 0) s += 1;   // 아쉬움 없이 완벽이 절반 이상이면 ★+1
    if (miss >= 2) s -= 1;                       // 아쉬움 2개 이상 ★-1
    return Math.max(1, Math.min(3, s));
  }

  function startStep(i) { st.i = i; st.m = makeMotion(STEPS[i], L); st.gap = 0; scene.panel(); }
  function afterStep() {
    var r = st.m.res;
    st.results.push(r);
    if (r) st.flash = { text: r, t: 1 }; else GB.ui.toast("올려 뒀어요. 익는 동안 다음 손질을 해요", 1300);
    if (r) GB.sfx.play(r === "완벽" ? "perfect" : r === "좋음" ? "good" : "miss");
    if (r === "완벽") { perfectFx(); if (navigator.vibrate) { try { navigator.vibrate(30); } catch (e) {} } }
    if (st.results.length >= STEPS.length) {
      st.finished = true; st.serve = 0; st.sc = stars(st.results);
      if (st.uid && api()) { api().deliver(st.uid, st.sc); st.delivered = true; }   // 다 되면 바로 배식구로
      GB.sfx.play("ding");
      scene.panel(); finishDish(); return;
    }
    st.gap = 0.9;   // 잠깐 평가를 보여 주고 다음 동작
    scene.panel();
  }
  // 물약이면 물약 그림, 요리면 요리 그림
  function pic(ctx, x, y, w, h, o) { if (st.brew) GB.bart.item(ctx, st.dish, x, y, Math.min(w, h)); else A().draw(ctx, st.dish, x, y, w, h, o); }
  function finishDish() {
    var sc = st.sc, me = st; if (me.brew) GB.scenes.potion.made(me.dish, sc);
    setTimeout(function () {
      if (st !== me || GB.current !== scene) return;
      var count = function (k) { return st.results.filter(function (x) { return x === k; }).length; };
      GB.ui.balloon({
        title: st.name + " 완성 " + "★".repeat(sc),
        text: "완벽 " + count("완벽") + " · 좋음 " + count("좋음") + " · 아쉬움 " + count("아쉬움") + (st.delivered ? " · 배식구에 올렸어요" : "") + (st.brew && sc === 3 ? " · 효과가 1.25배예요" : st.brew && sc === 1 ? " · 효과가 조금 약해요" : ""),
        closable: false,
        buttons: (function () {
          if (st.brew) return [{ label: "공방으로 돌아가기", cls: "primary", onClick: function () { GB.go("potion", { done: st.dish, star: sc }); } }];
          if (!st.uid) return [{ label: "가게로 가기", cls: "primary", onClick: function () { GB.go("shop", {}); } }];
          var n = nextId();
          return n != null
            ? [{ label: "다음 주문 만들기", cls: "primary", onClick: function () { switchTo(nextId()); } }, { label: "가게 보기", onClick: function () { GB.go("shop", {}); } }]
            : [{ label: "가게 보기", cls: "primary", onClick: function () { GB.go("shop", {}); } }];
        })(),
      });
    }, 1300);
  }

  function orderSig() { return api() && st && st.uid ? api().tickets().map(function (t) { return t.id + t.st; }).join(",") + "|" + Object.keys(parked).join(",") : ""; }
  // 맨 위 주문 줄: 가게 시계 · 연속 · 주문 칩(인내심 막대). 누르면 그 주문으로 바꿔 만들어요
  function holePad() { var f = GB.layout.safe(); return Math.max(0, f.tlx - GB.stage.region().x); }      // 왼쪽 위 카메라 구멍 자리
  function drawStrip(ctx, w, t) {
    var a = A(), A2 = api(); if (!A2) return;
    var cmb = A2.combo(), l1 = A2.clock(), l2 = (A2.running() ? "" : "멈춤 · ") + (cmb ? "연속 " + cmb : "가게 " + (relaxed() ? GB.state.RULES.cookFlowRelaxed : GB.state.RULES.cookFlow) + "배");
    ctx.save(); ctx.fillStyle = "#fff"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    var pad = holePad(); ctx.font = GB.font(15); ctx.fillText(l1, pad + 4, 13);
    ctx.fillStyle = cmb >= 5 ? "#ffd36b" : "#fff"; ctx.fillText(l2, pad + 4, 33);
    var lw = Math.max(ctx.measureText(l1).width, ctx.measureText(l2).width) + 16 + pad;
    ctx.restore();
    var list = A2.tickets(), cur = list.filter(function (x) { return x.id === st.uid; });
    var rest = list.filter(function (x) { return x.id !== st.uid; }).sort(function (p, q) { return (parked[q.id] ? 1 : 0) - (parked[p.id] ? 1 : 0) || p.ratio - q.ratio; });
    list = cur.concat(rest);
    var cw = w < 520 ? 100 : 124, gap = 8, x0 = lw, fit = Math.max(1, Math.floor((w - x0 - 6) / (cw + gap)));
    st._chips = [];
    list.slice(0, fit).forEach(function (c, i) {
      var over = fit > 1 && i === fit - 1 && list.length > fit, x = x0 + i * (cw + gap), y = 2, hh = 43;
      ctx.save();
      GB.sart.box(ctx, x, y, cw, hh, 11, c.id === st.uid ? "#ffe3b0" : "#fff8ea", 2.5, c.id === st.uid ? "#d9583f" : "#5b3620");
      ctx.fillStyle = "#3a2010"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.font = GB.font(14);
      var nm = over ? "+" + (list.length - fit + 1) + "개 더" : (parked[c.id] ? "⏸ " : "") + c.name;
      ctx.fillText(nm, x + 9, y + 15, cw - 16);
      if (!over) {
        ctx.fillStyle = "#e4cfa9"; a.roundRect(ctx, x + 9, y + 28, cw - 18, 8, 4); ctx.fill();
        ctx.fillStyle = c.ratio > 0.5 ? "#5fb56a" : c.ratio > 0.25 ? "#f0a03c" : "#e04f45"; a.roundRect(ctx, x + 9, y + 28, Math.max(8, (cw - 18) * c.ratio), 8, 4); ctx.fill();
        if (c.ratio <= 0.25 && Math.sin(t * 10) > 0) { ctx.strokeStyle = "#ff7a8a"; ctx.lineWidth = 2; a.roundRect(ctx, x, y, cw, hh, 9); ctx.stroke(); }
      }
      ctx.restore();
      st._chips.push({ x: x, y: y, w: cw, h: hh, id: over ? null : c.id });
    });
  }

  var scene = {
    title: "", free: true,
    assetGroup: "cook",
    enter: function (p) {
      p = p || {};
      st = null; GB.ui.setPanel([GB.ui.title("")]); GB.stage.setScene(scene);      // 옆 판을 뺀 조리대 크기부터 정하고 동작을 만들어요
      if (p.uid && parked[p.uid]) { var x = parked[p.uid]; delete parked[p.uid]; useSt(x); return; }
      useSt(newSt(p.uid, p.brew || p.dish || "dish_comet_dumpling", p.name), true);
    },
    leave: function () { park(); },
    resize: function (w, h) {
      if (!st) return;
      var moved = !L || Math.abs(L.w - w) > 1 || Math.abs(L.h - h) > 1; L = layout(w, h);
      if (!st.finished && st.m && !st.m.done && (moved || st.m.t < 0.05 && st.m.placed !== true)) st.m = makeMotion(STEPS[st.i], L);
    },
    panel: function () {
      if (!st) return;
      var ui = GB.ui, s = GB.state.get();
      var list = ui.el("div", { class: "list" });
      STEPS.forEach(function (sp, k) {
        var r = st.results[k], now = k === st.results.length && !st.finished;
        list.appendChild(ui.el("div", { class: "list-item" + (now ? " total" : "") }, [
          ui.el("span", { text: (k + 1) + ". " + sp.name + (sp.opt.sig ? " ✦" : "") }),
          ui.el("span", { class: r === "완벽" ? "pos" : r === "아쉬움" ? "neg" : "", text: r || (k < st.results.length ? "올렸어요" : now ? "지금" : "") }),
        ]));
      });
      var cur = STEPS[Math.min(st.i, STEPS.length - 1)];
      var others = st.uid && api() ? api().tickets().filter(function (t) { return t.id !== st.uid; }) : [];
      var olist = others.length ? ui.el("div", { class: "list" }, others.map(function (t) {
        return ui.el("div", { class: "list-item" }, [
          ui.el("span", { class: "grow", text: t.name + (parked[t.id] ? " · 만들다 둠" : "") }),
          ui.button(parked[t.id] ? "이어서" : "만들기", function () { switchTo(t.id); }, "small"),
        ]);
      })) : null;
      ui.setPanel([
        ui.title(st.name),
        list,
        olist ? ui.el("div", { class: "sec", text: "다른 주문 (누르면 바꿔 만들어요)" }) : null,
        olist,
        st.finished ? ui.text(st.brew ? "다 됐어요! 병에 담는 중…" : "다 됐어요! 접시에 담는 중…") : ui.el("div", { class: "boss-note" }, [ui.el("div", { class: "who", text: cur.name }), ui.el("div", { text: hintOf(cur) })]),
        ui.el("div", { class: "spacer" }),
        ui.el("div", { class: "sticky-bottom" }, [
          ui.segmented([{ label: "보통", value: false }, { label: "느긋하게", value: true }], !!s.relaxedCook, function (v) { s.relaxedCook = v; GB.state.save(); }),
          st.uid ? ui.row([
            ui.button("가게 보기", function () { GB.go("shop", {}); }, "small"),
            st.finished ? null : ui.button("지점장에게 맡기기", function () { st.dead = true; api() && api().giveBack(st.uid); goNextOrShop(); }, "small"),
          ].filter(Boolean)) : (st.finished ? null : ui.button(st.brew ? "그만두기 (재료는 못 돌려받아요)" : "가게로 돌아가기", function () { if (st.brew) GB.go("potion"); else GB.go("shop", {}); }, "small")),
        ]),
      ]);
      scene._sig = orderSig();
    },
    update: function (dt) {
      if (!st) return false;
      if (st.hit > 0) { st.hit -= dt; return true; }   // 완벽! 잠깐 멈춤
      st.sparks.forEach(function (p) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; });
      st.sparks = st.sparks.filter(function (p) { return p.t > 0; });
      // 영업 중이면 가게 시간도 느리게 흘러요 (재료를 끌어 옮기는 동안은 멈춤)
      var A2 = api();
      if (st.uid && A2 && A2.running()) {
        var carrying = !st.finished && st.gap <= 0 && st.m && !st.m.placed;
        if (!carrying) A2.tick(dt * (relaxed() ? GB.state.RULES.cookFlowRelaxed : GB.state.RULES.cookFlow));
        GB.cookPark.tick(dt);
        if (!st.finished && !st.dead) {
          var tk = A2.ticket(st.uid);
          if (!tk || tk.cancel || tk.st !== "player") {
            st.dead = true; if (tk) A2.drop(st.uid);
            GB.ui.toast("손님이 기다리다 가셔서 " + GB.ui.josa(st.name, "은/는") + " 그만 만들었어요", 1800);
            goNextOrShop(); return true;
          }
        }
        scene._sigT = (scene._sigT || 0) - dt;
        if (scene._sigT <= 0 && !GB.ui.pressing()) { scene._sigT = 0.5; if (orderSig() !== scene._sig) scene.panel(); }
      }
      if (st.flash) { st.flash.t -= dt; if (st.flash.t <= 0) st.flash = null; }
      bgTick(st, dt, false);
      if (st.finished) { st.serve = Math.min(1, (st.serve || 0) + dt * 1.6); return true; }
      if (st.gap > 0) { st.gap -= dt; if (st.gap <= 0) startStep(st.i + 1); return true; }
      if (st.m) { st.m.update(dt); if (st.m.done) afterStep(); }
      return true;
    },
    pointer: function (ty, x, y) {
      if (!st) return;
      if (ty === "down" && L && L.strip && y < L.strip) {
        var hitC = (st._chips || []).filter(function (c) { return x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h; })[0];
        if (hitC && hitC.id != null) switchTo(hitC.id);
        return;
      }
      if (st.finished) return;
      if (ty === "down" && st.bg && !st.bg.res && L && dist(x, y, L.bgX, L.bgY) < L.bgR * 1.3) { collectBg(); return; }   // 언제든 눌러 꺼내기
      if (st.gap <= 0 && st.m) st.m.ptr(ty, x, y);
    },
    bg: function (ctx, w, h) {
      var im = A().load("room_home"); ctx.fillStyle = "#3b2a33"; ctx.fillRect(0, 0, w, h);
      if (im.ok) { GB.sart.cover(ctx, im.img, 0, 0, w, h); ctx.fillStyle = "rgba(44,28,36,.8)"; ctx.fillRect(0, 0, w, h); }
    },
    draw: function (ctx, w, h, t) {
      if (!st) return;
      if (!L || L.w !== w || L.h !== h) L = layout(w, h);
      var a = A();
      // 조리대: 나무 틀 안의 어두운 상판
      GB.sart.box(ctx, 2, L.top, w - 4, h - L.top - 2, 18, "rgba(52,36,46,.72)", 3, "#c98f58");
      // 위: 목표 요리 + 단계 점
      if (L.strip) drawStrip(ctx, w, t);
      var H = L.top - L.strip, y0 = L.strip;
      var th = H * 0.8, tx = Math.max(th * 0.7, L.portrait ? w * 0.14 : w * 0.08) + (holePad() ? holePad() * 0.8 : 0);
      pic(ctx, tx, y0 + H * 0.5, th * 1.3, th, { shape: "round", fit: true, labelSize: 11 });
      ctx.save(); ctx.fillStyle = "#fff"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.font = GB.font(Math.max(16, Math.min(24, w * 0.04)));
      ctx.fillText(st.name, tx + th * 0.8, y0 + H * 0.34); ctx.restore();
      STEPS.forEach(function (sp, k) {
        var dx = tx + th * 0.8 + 9 + k * 30, dy = y0 + H * 0.7, r = st.results[k];
        ctx.save(); ctx.fillStyle = r === "완벽" ? "#ffd36b" : r === "좋음" ? "#8be8a8" : r === "아쉬움" ? "#ff9aa6" : k === st.i ? "#fff" : "rgba(255,255,255,.3)";
        ctx.beginPath(); ctx.arc(dx, dy, k === st.i && !r ? 9 : 7, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      });
      if (st.finished) {   // 완성: 접시에 툭 떨어지며 살짝 튕김
        var p = st.serve, bounce = p < 0.6 ? (1 - p / 0.6) * L.s * 0.4 : Math.abs(Math.sin((p - 0.6) * 10)) * (1 - p) * L.s * 0.06;
        if (!st.brew) plateDraw(ctx, L.cx, L.cy + L.s * 0.08, L.s * 0.38);
        pic(ctx, L.cx, L.cy - bounce, L.s * 0.6, L.s * 0.48, { shape: "round", fit: true });
        for (var k2 = 0; k2 < 8; k2++) { var an = k2 / 8 * Math.PI * 2 + t; ctx.save(); ctx.globalAlpha = 0.6 * p; ctx.fillStyle = "#ffe9a8"; ctx.beginPath(); ctx.arc(L.cx + Math.cos(an) * L.s * 0.36, L.cy + Math.sin(an) * L.s * 0.24, 5, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
        a.label(ctx, st.name + " " + "★".repeat(st.sc || 2), L.cx, L.cy + L.s * 0.42, 16);
      } else if (st.m) {
        st.m.draw(ctx, t);
        drawBg(ctx, L, t);
        if (st.m.placed && st.gap <= 0 && !st.m.done) hgauge(ctx, w * 0.2, L.top + 8, w * 0.6, 8, 1 - st.m.t / st.m.limit, []);   // 남은 시간
        a.label(ctx, (st.i + 1) + "단계 · " + STEPS[st.i].name, L.cx, L.top + 34, 15);
      }
      st.sparks.forEach(function (p) {   // 완벽 반짝임
        ctx.save(); ctx.globalAlpha = Math.min(1, p.t * 1.6); ctx.fillStyle = "#ffe08a"; ctx.translate(p.x, p.y); ctx.rotate(p.t * 6);
        ctx.beginPath(); for (var q = 0; q < 8; q++) { var rr = q % 2 ? p.r * 0.4 : p.r; ctx.lineTo(Math.cos(q * Math.PI / 4) * rr, Math.sin(q * Math.PI / 4) * rr); }
        ctx.closePath(); ctx.fill(); ctx.restore();
      });
      if (st.flash) {
        ctx.save(); ctx.globalAlpha = Math.min(1, st.flash.t * 2); ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillStyle = st.flash.text === "완벽" ? "#ffd98a" : st.flash.text === "좋음" ? "#c4f5d3" : "#ffc2ca";
        var big = st.flash.text === "완벽" ? 1.35 - 0.35 * Math.min(1, (1 - st.flash.t) * 4) : 1;   // 완벽은 크게 튀어나와요
        ctx.font = GB.font(Math.max(28, L.s * 0.1) * big);
        ctx.fillText(st.flash.text + "!", L.cx, L.cy - L.s * 0.3 - (1 - st.flash.t) * 30);
        ctx.restore();
      }
    },
  };
  scene._kinds = KINDS; scene._recipes = R; scene._brews = BREW;
  scene._parked = function () { return parked; }; scene._switchTo = switchTo;
  scene._layout = function () { return L; }; scene._st = function () { return st; }; scene._steps = function () { return STEPS; };
  return scene;
})();
