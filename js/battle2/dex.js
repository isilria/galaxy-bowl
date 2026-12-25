/* 전투 시험판의 속성·능력치·마법 (사용자 결정: 속성 화·풍·수·지·흑·무, 몬스터에게도 속성, 속성마다 마법 두어 개에 레벨로 해금)
   본편 자료(js/battle/data.js)를 베껴 고친 GB.b2dex 를 시험판만 써요. 본편은 그대로
   숫자와 상성 고리는 우리가 정한 것이라 바꿔도 돼요
   - 무기(공격력↔방어력)는 방향·엄폐를 타고 속성은 무. 마법(마력↔정신력)은 방향·엄폐를 안 타고 상성을 타요 */
GB.b2dex = (function () {
  var D = GB.bdata, o = function () { return Object.assign.apply(null, [{}].concat([].slice.call(arguments))); };
  // 상성: beats = 이 속성이 이기는 것. 흑은 넷을 이기고 넷에게도 져요
  var EL = {
    fire:  { name: "화", full: "불", col: "#ff7a3c", dark: "#a82f12", lite: "#ffe28a", beats: ["wind", "dark"] },
    wind:  { name: "풍", full: "바람", col: "#5fd08a", dark: "#1d6b48", lite: "#e2ffe4", beats: ["earth", "dark"] },
    water: { name: "수", full: "물", col: "#4aa8f0", dark: "#1c4f9a", lite: "#d6f3ff", beats: ["fire", "dark"] },
    earth: { name: "지", full: "땅", col: "#d2a04a", dark: "#6e4718", lite: "#ffe9b8", beats: ["water", "dark"] },
    dark:  { name: "흑", full: "어둠", col: "#8a5bd6", dark: "#2c1458", lite: "#e6ccff", beats: ["fire", "wind", "water", "earth"] },
    none:  { name: "무", full: "무속성", col: "#aab0c4", dark: "#4a5068", lite: "#ffffff", beats: [] },
  };
  var STRONG = 1.5, SOFT = 0.7;
  function aff(a, t) {                    // 치는 속성 a → 맞는 쪽 속성 t 의 배수
    if (!a || !t || !EL[a] || !EL[t] || a === "none" || t === "none") return 1;
    if (EL[a].beats.indexOf(t) >= 0) return STRONG;
    return a === t || EL[t].beats.indexOf(a) >= 0 ? SOFT : 1;
  }
  function weakTo(t) { return Object.keys(EL).filter(function (a) { return aff(a, t) > 1; }); }
  function resists(t) { return Object.keys(EL).filter(function (a) { return aff(a, t) < 1; }); }

  /* 능력치 일곱. b = 레벨 1 값, g = 레벨마다 오르는 값
     hp 체력 · atk 공격력(무기 피해) · def 방어력(무기 막기) · mag 마력(마법 피해와 치유) · res 정신력(마법 막기) · spd 민첩(명중과 회피, 몬스터는 차례) · luk 행운(치명타) */
  var STAT = [
    ["hp", "체력", "다 닳으면 기절해요"], ["atk", "공격력", "무기 공격의 피해"], ["def", "방어력", "무기 공격을 덜 아프게"], ["mag", "마력", "마법 피해와 치유의 양"],
    ["res", "정신력", "마법 공격을 덜 아프게"], ["spd", "민첩", "잘 맞히고 잘 피하기"], ["luk", "행운", "치명타가 날 확률"]];
  function hero(k, elm, b, g, kind, magic, skills) { return o(D.HERO[k], b, { elm: elm, el: "none", kind: kind, grow: g, magic: magic, skills: skills || D.HERO[k].skills }); }
  var L = function (lv, id) { return { lv: lv, id: id }; };
  var HERO = {
    owner: hero("owner", "fire",  { atk: 10, def: 3, mag: 10, res: 4, spd: 6, luk: 6 }, { hp: 8, atk: 1, def: 0.8, mag: 1, res: 0.8, spd: 0.3, luk: 0.4 }, "slash",
      [L(1, "ember"), L(1, "pillar"), L(4, "meteor"), L(5, "grasp"), L(6, "shroud"), L(8, "hole")], [L(1, "cheer"), L(2, "bite"), L(5, "sauce"), L(8, "fullcourse")]),
    nari:  hero("nari", "wind",   { atk: 9, def: 3, mag: 9, res: 4, spd: 9, luk: 9 },  { hp: 7, atk: 1, def: 0.7, mag: 0.9, res: 0.7, spd: 0.5, luk: 0.6 }, "slash",
      [L(1, "gust"), L(1, "tail"), L(4, "twister"), L(7, "m2")], [L(1, "cheer"), L(1, "tray"), L(2, "bite")]),
    rock:  hero("rock", "earth",  { atk: 13, def: 6, mag: 7, res: 3, spd: 3, luk: 3 }, { hp: 10, atk: 1.1, def: 1, mag: 0.8, res: 0.6, spd: 0.2, luk: 0.2 }, "blunt",
      [L(1, "stone"), L(1, "wall"), L(4, "quake"), L(7, "m2")], [L(1, "taunt"), L(1, "cover"), L(2, "headbutt")]),
    ciel:  hero("ciel", "water",  { atk: 7, def: 2, mag: 13, res: 7, spd: 8, luk: 5 }, { hp: 6, atk: 0.7, def: 0.6, mag: 1.3, res: 1, spd: 0.3, luk: 0.3 }, "blunt",
      [L(1, "drop"), L(1, "frost"), L(3, "rain"), L(4, "blizzard"), L(7, "m2")], [L(1, "heal"), L(2, "veil")]),
  };

  /* 마법. pow × 마력 = 피해. at: foe(적 하나) · line(앞쪽 일자) · cell(칸을 골라 둘레까지) · self(내 둘레) · ally(동료)
     area: one · cross(다섯 칸) · box(아홉 칸) · row(가로 세 칸). re = 지형 반응 (fire 태우기 · ice 얼리기 · water 불 끄기 · wind 불 번지게, 증기 걷기) */
  function M(el, name, ki, at, x) { return o({ el: el, name: name, ki: ki, at: at, magic: true, to: at === "line" ? "foe" : at, area: "one", rng: 3, mult: 0 }, x); }
  var MAGIC = {
    ember:    M("fire", "불씨", 1, "foe", { mult: 1.2, re: "fire", text: "3칸 안 적 하나에게 불씨를 던져요. 풀숲에 불이 붙어요." }),
    pillar:   M("fire", "불기둥", 2, "cell", { mult: 1.3, area: "cross", re: "fire", text: "고른 칸과 위아래 옆 다섯 칸에서 불기둥이 솟아요." }),
    meteor:   M("fire", "유성", 3, "cell", { mult: 2, area: "box", rng: 4, re: "fire", noise: 2, text: "별똥별을 떨어뜨려 아홉 칸을 덮쳐요. 소란 +2." }),
    gust:     M("wind", "바람 칼", 1, "line", { mult: 1.2, shape: "line", rng: 4, sweep: true, kind: "slash", re: "wind", text: "앞쪽 일자 4칸을 베고 지나가요. 치명타로 잡으면 재료 ★★★예요." }),
    tail:     M("wind", "순풍", 1, "ally", { rng: 3, steps: 3, text: "3칸 안 동료나 내가 이번 차례에 행동력 없이 3칸 더 걸어요." }),
    twister:  M("wind", "회오리", 3, "cell", { mult: 1.7, area: "box", rng: 4, re: "wind", text: "아홉 칸을 휩쓸어요. 타는 풀숲이 있으면 불이 크게 번져요." }),
    drop:     M("water", "물방울 탄", 1, "foe", { mult: 1.2, re: "water", text: "3칸 안 적 하나를 맞혀요. 타는 불도 꺼요." }),
    frost:    M("water", "서리 숨결", 2, "line", { mult: 1.4, shape: "line", sweep: true, re: "ice", text: "앞쪽 일자 3칸의 적 모두. 물을 얼려 길을 내요." }),
    rain:     M("water", "치유의 비", 2, "cell", { heal: 1.5, area: "box", re: "water", text: "아홉 칸 안 우리 편을 모두 치유하고 불을 꺼요." }),
    blizzard: M("water", "눈보라", 3, "cell", { mult: 1.5, area: "box", rng: 4, re: "ice", slow: 2, text: "아홉 칸을 얼려요. 맞은 적은 걸음 −2칸." }),
    stone:    M("earth", "돌 던지기", 1, "foe", { mult: 1.4, kind: "blunt", text: "3칸 안 적 하나에게 바위를 던져요." }),
    wall:     M("earth", "돌벽 세우기", 1, "cell", { area: "row", wall: 3, text: "가로 세 칸에 3차례 동안 완전 엄폐 벽을 세워요. 몬스터의 길도 막아요." }),
    quake:    M("earth", "지진", 3, "self", { mult: 1.7, area: "wide", rng: 3, slow: 1, noise: 2, text: "내 둘레 3칸 안 적 모두. 맞으면 걸음 −1칸. 소란 +2." }),
    grasp:    M("dark", "그림자 손", 1, "foe", { mult: 1.1, drain: 0.5, text: "3칸 안 적 하나를 움켜쥐고, 준 피해의 절반만큼 내 체력을 채워요." }),
    shroud:   M("dark", "어둠 장막", 2, "self", { area: "wide", rng: 2, dim: 0.3, hush: 4, text: "2칸 안 우리 편을 가려요. 이번 적 차례에 맞을 확률 −30%, 소란 −4." }),
    hole:     M("dark", "작은 블랙홀", 3, "cell", { mult: 1.8, area: "box", rng: 4, slow: 9, text: "아홉 칸을 집어삼켜요. 맞은 적은 다음 차례에 못 걸어요." }),
    m2:       { passive: true, magic: true, name: "마법 다듬기", text: "모든 마법의 피해와 치유가 20% 올라요." },
  };
  var SKILL = o(D.SKILL, MAGIC);
  Object.keys(D.SKILL).forEach(function (k) { if (MAGIC[k]) return; var q = D.SKILL[k]; SKILL[k] = o(q, { el: "none", kind: q.el === "slash" ? "slash" : "blunt" }); });

  // 몬스터: 속성과 능력치. mg = 마법으로 치는 몬스터 (정신력으로 막아요)
  var MX = {
    rat:    { elm: "none",  mag: 0, res: 0, luk: 6 },
    shroom: { elm: "dark",  mag: 6, res: 3, luk: 3, mg: true },
    snail:  { elm: "earth", mag: 0, res: 1, luk: 2 },
    toad:   { elm: "water", mag: 6, res: 4, luk: 4, mg: true },
    crab:   { elm: "water", mag: 0, res: 1, luk: 4 },
    dillo:  { elm: "earth", mag: 0, res: 2, luk: 4 },
    pepper: { elm: "fire",  mag: 9, res: 5, luk: 6, mg: true },
    rabbit: { elm: "wind",  mag: 0, res: 3, luk: 9 },
  }, MON = {};
  Object.keys(D.MON).forEach(function (k) { MON[k] = o(D.MON[k], MX[k] || { elm: "none", mag: 0, res: 0, luk: 4 }); delete MON[k].weak; });
  MON.snail.tip = "앞과 옆은 껍데기가 무기를 막아요. 뒤로 돌아가거나 마법을 쓰세요.";
  MON.pepper.tip = "3칸 밖에서 불씨를 던져요. 불로 치면 오히려 체력을 채워 줘요. 물 마법에 약해요.";
  // 몬스터 창에 나오는 특수기술 [이름, 하는 일, 맞서는 법]. 규칙은 js/battle2/rules.js 에 있고 여기는 설명만
  var SP = {
    rat:    [["등 노리기", "옆이나 뒤로 돌아와서 쳐요. 뒤에서 맞으면 1.25배로 아파요.", "벽이나 엄폐물을 등지고 서세요."]],
    shroom: [["졸음 포자", "세 차례에 한 번, 옆에 온 한 명을 한 차례 재워요.", "걸음이 느려서 떨어져서 치면 잘 못 따라와요."]],
    snail:  [["단단한 껍데기", "앞과 옆에서 무기로 치면 피해가 절반도 안 돼요.", "뒤로 돌아가거나 마법, 광선 너클을 쓰세요."]],
    toad:   [["증기 뿜기", "치고 나면 앞쪽 3칸이 증기로 덮여요. 증기 속에서는 명중이 20% 낮아요.", "옆이나 뒤에 서세요. 바람 마법은 증기를 걷어요."]],
    crab:   [["집게 막기", "앞에서 치면 맞을 확률이 25% 낮아요. 옆으로 걸어서 집게는 그대로 앞을 봐요.", "옆이나 뒤에서 치거나 광선 너클을 쓰세요."]],
    dillo:  [["데굴데굴 구르기", "몸을 말면 다음 차례에 일자로 5칸까지 굴러와 2배로 쳐요.", "그 줄에서 비켜서면 부딪혀서 한 차례 어지러워해요."]],
    pepper: [["불씨 던지기", "3칸 밖에서도 불씨를 던져요.", "바위 뒤에 서면 덜 맞아요."], ["불 먹기", "불로 치면 오히려 체력을 채워요.", "물 마법이 제일 잘 통해요."]],
    rabbit: [["달아나기", "알아챈 다음 두 차례 안에 못 잡으면 달아나 사라져요.", "몰래 다가가서 먼저 치세요."]],
  };
  Object.keys(SP).forEach(function (k) { if (MON[k]) MON[k].sp = SP[k]; });
  var WEEK_HP = [1, 1.1, 1.25, 1.4];         // 주차마다 몬스터 체력 (마법이 생긴 만큼)

  /* 무기 여섯 (새 전투에만). 종류와 사거리 관계는 사용자가 정한 것(12-24): 총 셋, 근접 셋, 저격총은 가까이 못 쏨, 채찍은 광선검보다 1칸 길게, 너클은 광선검과 같게
     공격력·값·특징 숫자는 우리가 정한 것. w 모양과 동작 · gun 총(빗나가면 피해 없이 뒤로 날아가요) · min 이보다 가까우면 못 쏨 · scar 빗나간 총알에 맞은 열매나무가 타요/얼어요
     over 반 엄폐를 넘겨서 쳐요 · crack 껍데기와 집게를 뚫어요 · hits × part 여러 번 나눠 치기 */
  var ARMS = {
    gear_laser_sword:  { w: "sword", el: "none", kind: "slash", text: "바로 옆 1칸 · 공격 +3 · 베기 기술 +10%" },
    gear_beam_whip:    { name: "광선 채찍", slot: "w", cost: 200, atk: 2, rng: 2, w: "whip", el: "none", kind: "slash", over: true, text: "2칸까지 · 공격 +2 · 반 엄폐를 넘겨서 쳐요" },
    gear_beam_knuckle: { name: "광선 너클", slot: "w", cost: 190, atk: 2, rng: 1, w: "knuckle", el: "none", kind: "blunt", hits: 2, part: 0.7, crack: true, text: "바로 옆 1칸 · 공격 +2 · 두 번 쳐요 · 껍데기와 집게를 뚫어요" },
    gear_heat_pistol:  { w: "pistol", kind: "blunt", gun: true, re: "fire", scar: "burn", text: "3칸 총 · 공격 +2 · 불 기술 +20% · 불로 잡은 재료는 ★1" },
    gear_cryo_rifle:   { w: "cryo", kind: "blunt", gun: true, el: "water", re: "ice", scar: "ice", text: "4칸 총 · 공격 +2 · 맞은 적은 걸음 −1칸" },
    gear_sniper_rifle: { name: "광선 저격총", slot: "w", cost: 320, atk: 3, rng: 8, min: 5, crit: 0.1, w: "sniper", gun: true, el: "none", kind: "blunt", scar: "burn", text: "5~8칸 총 · 공격 +3 · 치명타 +10% · 4칸 안은 못 쏴요" },
    /* 새 무기 열 가지 (사용자 12-24 23:37 "갈래마다 더, 검 모양 낫 모양도", 12-25 08:34 "다 넣고 활은 화살이 포물선으로, 장애물에 방해를 덜 받게"). 이름과 숫자는 우리가 정한 것
       multi 한꺼번에 맞는 칸: arc 앞 세 칸 · fan 맞은 이와 양옆 · pierce 앞 두 칸 · burst 다섯 칸 (R.splashCells) · lob 포물선으로 날아가 바위와 상자를 넘어요 · tame 빗나가도 나무와 통을 안 건드려요
       parry 바로 옆 몬스터가 나를 맞힐 확률을 깎음 · acc 명중 · stab 옆과 뒤에서 치명타 · drain 준 피해만큼 회복 · close 바로 옆에서 쏴도 안 약해짐 · din 쏠 때마다 소란 · sap 행동력 (한 칸 0.5) */
    gear_beam_longsword: { name: "광선 장검", slot: "w", cost: 260, atk: 3, rng: 1, w: "longsword", el: "none", kind: "slash", parry: 0.15, text: "바로 옆 1칸 · 공격 +3 · 바로 옆 몬스터의 공격이 15% 덜 맞아요" },
    gear_beam_scythe:  { name: "광선 낫", slot: "w", cost: 280, atk: 2, rng: 1, w: "scythe", el: "none", kind: "slash", multi: "arc", acc: -0.1, pick: 1, text: "앞 세 칸을 한꺼번에 · 공격 +2 · 열매를 하나 더 따요 · 명중 −10%" },
    gear_beam_dagger:  { name: "광선 단검", slot: "w", cost: 210, atk: 1, rng: 1, w: "dagger", el: "none", kind: "slash", stab: 0.3, sap: 0.5, text: "바로 옆 1칸 · 공격 +1 · 옆이나 뒤에서 치면 치명타 +30% · 행동력 +0.5" },
    gear_beam_spear:   { name: "광선 창", slot: "w", cost: 250, atk: 2, rng: 2, w: "spear", el: "none", kind: "slash", shape: "line", multi: "pierce", text: "앞으로 곧게 2칸을 꿰뚫어 둘 다 맞아요 · 공격 +2 · 비스듬한 칸은 못 쳐요" },
    gear_beam_hammer:  { name: "광선 망치", slot: "w", cost: 300, atk: 5, rng: 1, w: "hammer", el: "none", kind: "blunt", crack: true, sap: -0.5, text: "바로 옆 1칸 · 공격 +5 · 껍데기와 집게를 뚫어요 · 무거워서 행동력 −0.5" },
    gear_beam_shotgun: { name: "광선 산탄총", slot: "w", cost: 280, atk: 2, rng: 3, w: "shotgun", el: "none", kind: "blunt", gun: true, scar: "burn", multi: "fan", close: true, text: "3칸 총 · 공격 +2 · 맞은 적의 양옆까지 맞아요 · 바로 옆에서 쏴도 안 약해져요" },
    gear_beam_rapid:   { name: "광선 연발총", slot: "w", cost: 300, atk: 2, rng: 5, w: "rapid", el: "none", kind: "blunt", gun: true, scar: "burn", hits: 3, part: 0.42, text: "5칸 총 · 공격 +2 · 약한 총알을 세 발 쏴요 · 빗나간 총알도 많아서 나무가 잘 타요" },
    gear_wind_bow:     { name: "바람 활", slot: "w", cost: 320, atk: 2, rng: 7, min: 2, w: "bow", el: "wind", kind: "slash", gun: true, lob: true, tame: true, text: "2~7칸 활 · 공격 +2 · 바람 속성 · 화살이 포물선으로 날아 바위와 상자를 넘어요 · 뒤에서 잡으면 ★★★" },
    gear_beam_launcher: { name: "광선 유탄포", slot: "w", cost: 380, atk: 2, rng: 6, min: 3, w: "launcher", el: "earth", kind: "blunt", gun: true, lob: true, multi: "burst", part: 0.85, ap: 3, din: 1, text: "3~6칸 포 · 공격 +2 · 땅 속성 · 다섯 칸을 한꺼번에 · 바위를 넘겨 쏴요 · 행동력 3 · 소란 +1" },
    gear_shadow_gun:   { name: "그림자총", slot: "w", cost: 340, atk: 1, rng: 5, w: "shadow", el: "dark", kind: "blunt", gun: true, scar: "burn", drain: 0.3, text: "5칸 총 · 공격 +1 · 어둠 속성 · 준 피해의 30%만큼 내 체력을 채워요" },
  }, GEAR = {};
  var ORDER = ["gear_laser_sword", "gear_beam_longsword", "gear_beam_scythe", "gear_beam_dagger", "gear_beam_spear", "gear_beam_whip", "gear_beam_knuckle", "gear_beam_hammer", "gear_heat_pistol", "gear_cryo_rifle", "gear_beam_shotgun", "gear_beam_rapid", "gear_shadow_gun", "gear_wind_bow", "gear_beam_launcher", "gear_sniper_rifle"];
  ORDER.forEach(function (k) { GEAR[k] = o(D.GEAR[k], ARMS[k]); }); Object.keys(D.GEAR).forEach(function (k) { if (!GEAR[k]) GEAR[k] = D.GEAR[k]; });
  HERO.owner.w = HERO.nari.w = "blade"; HERO.rock.w = "fist"; HERO.ciel.w = "frost"; HERO.ciel.gun = true; HERO.ciel.scar = "ice"; HERO.ciel.re = null;
  return o(D, { TRAIT_RACE: o(D.TRAIT_RACE, { lumina: { name: "빛의 몸", text: "파티에 있으면 무리를 다 잡았을 때 잃은 체력을 15% 대신 30% 되찾아요." } }), EL: EL, STAT: STAT, aff: aff, weakTo: weakTo, resists: resists, STRONG: STRONG, SOFT: SOFT, HERO: HERO, SKILL: SKILL, MON: MON, ARMS: ORDER, WEEK_HP: WEEK_HP, GEAR: GEAR });
})();
