/* 심야 메뉴 자료: 음료 넷, 칵테일 여덟, 꼬치 넷. 본편 요리표에 넣는 값(가격, 드는 재료, 여는 날)은 js/night/menu.js 에 있어요. 여기는 만드는 법. ?lab=night 는 연습판
   메뉴 이름, 재료, 비율, 입맛은 모두 우리가 정한 초안이에요 (사용자가 고른 것 아님) */
GB.night = { steps: {} };
GB.night.data = (function () {
  // 병 여덟: 색, 맛 (단맛 · 상큼 · 부드러움 · 매움 · 독함)
  var BOT = {
    rice: { n: "별쌀술", col: "#f3f0d2", base: 1, v: { strong: 3 } }, moss: { n: "이끼술", col: "#8fd08a", base: 1, v: { strong: 3, fresh: 0.6 } }, lava: { n: "용암술", col: "#ff7a45", base: 1, v: { strong: 4, hot: 0.6 } },
    juice: { n: "과일즙", col: "#7fe6cf", v: { fresh: 4 } }, milk: { n: "튜브 우유", s: "우유", col: "#fbfaff", v: { soft: 4 } }, honey: { n: "성운꿀", s: "꿀", col: "#a565e6", v: { sweet: 5 } }, chili: { n: "고추 시럽", s: "고추", col: "#d8321f", v: { hot: 5, sweet: 0.6 } },
    soda: { n: "톡톡수", col: "#bfe9ff", v: { fresh: 1 } },
  };
  var FLV = { sweet: "달콤", fresh: "상큼", soft: "부드러움", hot: "매콤", strong: "독함" }, FA = { sweet: "달콤한", fresh: "상큼한", soft: "부드러운", hot: "매콤한", strong: "독한" };
  var TASTE = { terran: { fresh: 1.2, soft: 0.7, sweet: 0.5, hot: 0.1, strong: 0.2 }, krag: { hot: 1.2, strong: 1, fresh: 0.2, sweet: -0.4, soft: -0.3 }, lumina: { sweet: 1.2, soft: 1, fresh: 0.8, hot: -0.8, strong: -0.3 }, maren: { fresh: 1.2, strong: 0.8, soft: 0.4, sweet: -0.2, hot: -0.4 }, vespa: { sweet: 1.0, fresh: 1.0, hot: 0.4, soft: -0.2, strong: -0.5 } };
  // mix = 셰이커에 넣는 칸 수 (한 칸 = 유리 셰이커 눈금 하나, 모두 네 칸까지). soda 는 흔들지 않고 마지막에
  var C = function (id, name, mix, top, glass, g, like, price, col) { return { id: id, kind: "cocktail", name: name, mix: mix, soda: top, glass: glass, g: g, like: like, price: price, col: col }; };
  var COCK = [
    C("ck_galaxy", "은하수 사워", { rice: 2, milk: 1, honey: 1 }, 0, "coupe", "star", "lumina", 52, "#b9a0f2"), C("ck_highball", "결정 하이볼", { rice: 1, juice: 1 }, 1, "tall", "fruit", "terran", 44, "#9deedd"),
    C("ck_tonic", "이끼 토닉", { moss: 2 }, 1, "tall", "leaf", "terran", 42, "#a8e79c"), C("ck_comet", "초록 혜성", { moss: 2, juice: 1, honey: 1 }, 0, "coupe", "fruit", "lumina", 54, "#5fd293"),
    C("ck_punch", "용암 펀치", { lava: 2, chili: 1, juice: 1 }, 0, "rock", "pepper", "krag", 52, "#ee5236"), C("ck_desert", "붉은 사막", { lava: 3, honey: 1 }, 0, "rock", "star", "krag", 50, "#e07f3c"),
    C("ck_moonmilk", "달빛 밀크펀치", { lava: 1, milk: 2, honey: 1 }, 0, "mug", "star", "lumina", 50, "#f6cfe0"), C("ck_blackhole", "블랙홀", { rice: 1, moss: 1, lava: 1, chili: 1 }, 0, "rock", "leaf", "krag", 60, "#54406e")];
  // 음료: need = 재료마다 알맞은 개수. 하나 더 넣으면 진해지고 덜 넣으면 연해져요
  var ING = { fruit: { n: "결정 과일", pic: "in_fruit", bit: "p_fruit", col: "#6fe0c6" }, moss: { n: "배관 이끼", pic: "in_moss", bit: "p_moss", col: "#74bf5e" }, rice: { n: "별쌀", pic: "in_rice", bit: "p_rice", col: "#f2e3b8" }, ice: { n: "얼음", pic: "in_ice", bit: "ice", col: "#e6f6ff" }, milk: { n: "튜브 우유", pic: "b_milk", pour: 1, col: "#fbfaff" }, honey: { n: "성운꿀", pic: "b_honey", pour: 1, col: "#a565e6" } };
  var D = function (id, name, need, glass, g, like, price, say) { return { id: id, kind: "drink", name: name, need: need, glass: glass, g: g, like: like, price: price, say: say }; };
  var DRINK = [D("dr_fruit", "결정 과일 주스", { fruit: 2, ice: 2 }, "tall", "fruit", "lumina", 40), D("dr_honey", "성운꿀 셰이크", { milk: 2, honey: 1, ice: 2 }, "mug", "star", "lumina", 42), D("dr_moss", "이끼 스무디", { moss: 2, milk: 1, ice: 1 }, "tall", "leaf", "terran", 32), D("dr_rice", "별쌀 미숫가루", { rice: 2, milk: 1, ice: 1 }, "mug", "star", "terran", 26)];
  // 꼬치: 세 개씩 한 접시. pic 은 조리대 그림 그대로
  var PIECE = { meat: { n: "고기", id: "ck_bit_meat", w: 104, s: 1.06 }, leek: { n: "대파", id: "sk_leek", w: 82, s: 1, rot: 1.5708 }, mushroom: { n: "버섯", id: "ck_bit_mushroom", w: 92, s: 1.02 }, pepper: { n: "고추", id: "ck_bit_pepper", w: 74, s: 1.35 }, snail: { n: "달팽이", id: "ck_bit_snail", w: 100, s: 1.06 }, potato: { n: "감자", id: "ck_bit_potato", w: 88, s: 1.15 }, fruit: { n: "과일", id: "ck_bit_fruit", w: 100, s: 0.94 } };
  var S = function (id, name, on, sauce, like, price) { return { id: id, kind: "skewer", name: name, on: on, sauce: sauce, like: like, price: price }; };
  var SKEW = [S("sk_meat", "파고기 꼬치", ["meat", "leek", "meat"], "tare", "terran", 54), S("sk_mush", "버섯 고추 꼬치", ["mushroom", "pepper", "mushroom"], "salt", "krag", 46), S("sk_snail", "달팽이 꼬치", ["snail", "leek", "snail"], "tare", "krag", 52), S("sk_fruit", "꿀과일 꼬치", ["fruit", "potato", "fruit"], "honey", "lumina", 50)];
  var ALL = {}; [DRINK, COCK, SKEW].forEach(function (L) { L.forEach(function (q) { ALL[q.id] = q; }); });
  var GUEST = { terran: { n: "나리", pic: "face_nari_", q: 288, h: 288 }, krag: { n: "도크", pic: "reg_dok_", q: 620, h: 685 }, lumina: { n: "오팔", pic: "reg_opal_", q: 620, h: 685 }, maren: { n: "소라 할머니", pic: "reg_sora_", q: 620, h: 685 }, vespa: { n: "레노", pic: "reg_leno_", q: 620, h: 685 } };
  var GLASS = { tall: "glass_tall", coupe: "glass_coupe", mug: "glass_mug", rock: "glass_rock" }, GAR = { fruit: "결정 조각", star: "별사탕", leaf: "이끼 잎", pepper: "용암 고추" };

  // 섞은 것(칸 수)의 맛. 독한 술만 있으면 독하고, 두 가지 넘게 어울리면 좋아져요
  function flavor(mix, soda) { var v = { sweet: 0, fresh: 0, soft: 0, hot: 0, strong: 0 }, tot = 0; Object.keys(mix).forEach(function (k) { tot += mix[k]; Object.keys(BOT[k].v).forEach(function (f) { v[f] += BOT[k].v[f] * mix[k]; }); }); if (soda) { v.fresh += 2; tot += 1; } Object.keys(v).forEach(function (f) { v[f] /= Math.max(1, tot); }); return v; }
  function top(v) { return Object.keys(v).sort(function (a, b) { return (v[b] - (b === "strong" ? 1.2 : 0)) - (v[a] - (a === "strong" ? 1.2 : 0)); }); }
  function color(mix) { var c = [0, 0, 0], t = 0; Object.keys(mix).forEach(function (k) { var q = parseInt(BOT[k].col.slice(1), 16), w = mix[k] * (k === "chili" || k === "honey" ? 1.5 : 1); c[0] += (q >> 16) * w; c[1] += (q >> 8 & 255) * w; c[2] += (q & 255) * w; t += w; }); return t ? "#" + c.map(function (x) { return ("0" + Math.round(x / t).toString(16)).slice(-2); }).join("") : "#ffffff"; }
  // 아는 칵테일인지: 들어간 것이 같고 비율이 비슷하면
  function match(mix, soda) { var ks = Object.keys(mix).filter(function (k) { return mix[k] > 0.2; }).sort(), sum = ks.reduce(function (a, k) { return a + mix[k]; }, 0); return COCK.filter(function (q) { var w = Object.keys(q.mix).sort(), s = w.reduce(function (a, k) { return a + q.mix[k]; }, 0); return !!q.soda === !!soda && w.join() === ks.join() && w.every(function (k) { return Math.abs(q.mix[k] / s - mix[k] / sum) < 0.14; }); })[0] || null; }
  function invent(mix, soda) { var v = flavor(mix, soda), t = top(v), b = Object.keys(mix).filter(function (k) { return BOT[k].base; }).sort(function (a, c) { return mix[c] - mix[a]; })[0], nm = b ? BOT[b].n.replace("술", "") : "맨정신"; return FA[t[0]] + " " + nm + " " + (soda ? "하이볼" : v.soft > 1 ? "밀크" : "칵테일"); }
  function judge(race, mix, soda) { var v = flavor(mix, soda), w = TASTE[race], s = 0, k, n = Object.keys(mix).length; for (k in v) s += w[k] * v[k]; s = 0.42 + s * 0.16 + (n > 1 ? 0.12 : 0) - (v.strong > 2.9 ? 0.25 : 0) - (v.sweet > 3 || v.hot > 3 ? 0.2 : 0); return Math.max(0.1, Math.min(1, s)); }
  return { BOT: BOT, FLV: FLV, COCK: COCK, DRINK: DRINK, SKEW: SKEW, ING: ING, PIECE: PIECE, ALL: ALL, GUEST: GUEST, GLASS: GLASS, GAR: GAR, flavor: flavor, top: top, color: color, match: match, invent: invent, judge: judge };
})();
