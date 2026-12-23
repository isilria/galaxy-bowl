/* 전투 데이터 — 기획서 '원정 파티', '종족별 전투 역할과 기술', '몬스터' 표 기준 (1장 배관구역)
   그림 ID는 에셋 주문서 이름 그대로. 그림이 없으면 battle.js가 코드로 그린 자리 그림을 써요. */
GB.bdata = (function () {
  // 속성: 약점이면 1.5배. 베기로 뒤에서·치명타로 쓰러뜨리면 깔끔한 한 방(★3), 불로 쓰러뜨리면 익은 재료(★1)
  var EL = { slash: { name: "베기", icon: "⚔" }, blunt: { name: "타격", icon: "🔨" }, fire: { name: "불", icon: "🔥" }, ice: { name: "얼음", icon: "❄" } };

  // 레벨 1 기준값. 레벨마다 체력 +8, 공격 +1, 방어 +1
  var HERO = {
    owner: { name: "지점장", race: "terran", id: "chr_owner_attack", hp: 80, atk: 10, def: 3, spd: 6, mv: 3, rng: 1, el: "slash", weapon: "광선 칼",
             skills: [{ lv: 1, id: "cheer" }, { lv: 1, id: "overheat" }, { lv: 2, id: "bite" }, { lv: 5, id: "sauce" }, { lv: 8, id: "fullcourse" }], extra: "slash" },
    nari:  { name: "나리", race: "terran", id: "chr_nari_attack", hp: 70, atk: 9, def: 3, spd: 9, mv: 4, rng: 1, el: "slash", weapon: "광선 칼",
             skills: [{ lv: 1, id: "cheer" }, { lv: 1, id: "tray" }, { lv: 2, id: "bite" }], extra: "slash" },
    rock:  { name: "바위돌", race: "krag", id: "chr_rock_attack", hp: 120, atk: 14, def: 6, spd: 3, mv: 2, rng: 1, el: "blunt", weapon: "돌주먹",
             skills: [{ lv: 1, id: "taunt" }, { lv: 1, id: "cover" }, { lv: 2, id: "headbutt" }], extra: "brace" },
    ciel:  { name: "시엘", race: "lumina", id: "chr_ciel_attack", hp: 60, atk: 7, def: 2, spd: 8, mv: 4, rng: 2, el: "ice", weapon: "소형 냉각총",
             skills: [{ lv: 1, id: "heal" }, { lv: 1, id: "frost" }, { lv: 2, id: "veil" }], extra: "cleanse" },
  };
  var TRAIT_RACE = {
    terran: { name: "임기응변", text: "전투마다 한 번, 기력이 1칸 모자라도 기술을 써요." },
    krag:   { name: "바위벽", text: "앞에서 받는 피해 30% 줄고, 바로 옆에 온 적은 거기서 멈춰요." },
    lumina: { name: "빛의 몸", text: "파티에 있으면 방이 끝날 때 잃은 체력을 30% 대신 50% 되찾아요." },
  };

  /* 기술. to: foe(적) · ally(동료) · self(누르면 바로)
     shape: man(걸음 거리) · line(일자) · box(둘레 칸) */
  var SKILL = {
    cheer:      { name: "응원", icon: "📣", ki: 2, to: "ally", rng: 2, notSelf: true, needActed: true, text: "2칸 안 동료가 이번 차례에 한 번 더 움직이고 행동해요." },
    overheat:   { name: "과열 일격", icon: "🔥", ki: 2, to: "foe", rng: 1, mult: 1.8, el: "fire", text: "바로 옆 적에게 불 1.8배. 불로 쓰러뜨리면 익은 재료(★1)예요." },
    tray:       { name: "쟁반 던지기", icon: "🍽", ki: 1, to: "foe", rng: 3, mult: 1.3, el: "blunt", text: "3칸 안 적에게 타격 1.3배." },
    bite:       { name: "한입 건네기", icon: "🍙", ki: 1, to: "ally", rng: 1, notSelf: true, heal: 12, text: "바로 옆 동료 체력을 12 채워요." },
    slash:      { name: "광선 베기", icon: "⚔", ki: 1, to: "foe", rng: 1, mult: 1.5, el: "slash", text: "바로 옆 적에게 베기 1.5배." },
    taunt:      { name: "도발 고함", icon: "💢", ki: 2, to: "self", rng: 2, text: "2칸 안 적이 나를 돌아보고, 이번 적 차례에 나만 노려요." },
    headbutt:   { name: "바위 박치기", icon: "🪨", ki: 2, to: "foe", rng: 1, mult: 2.0, el: "blunt", push: 1, text: "바로 옆 적에게 타격 2배, 1칸 밀어내요." },
    cover:      { name: "방패 서기", icon: "🛡", ki: 1, to: "ally", rng: 1, notSelf: true, text: "바로 옆 동료가 맞을 공격을 이번 적 차례 동안 대신 맞아요." },
    brace:      { name: "버티기", icon: "⛰", ki: 1, to: "self", text: "이번 차례에 더 움직이지 않고, 받는 피해가 절반이에요." },
    heal:       { name: "빛 치유", icon: "✨", ki: 1, to: "ally", rng: 2, heal: 24, text: "2칸 안 동료 체력을 24 채워요." },
    veil:       { name: "빛 장막", icon: "🔆", ki: 2, to: "ally", rng: 2, text: "2칸 안 동료가 다음 공격 한 번을 막아요." },
    frost:      { name: "서리 숨결", icon: "❄", ki: 2, to: "foe", rng: 3, shape: "line", mult: 1.6, el: "ice", sweep: true, text: "앞쪽 일자 3칸의 적 모두에게 얼음 1.6배." },
    cleanse:    { name: "정화", icon: "💧", ki: 1, to: "ally", rng: 2, heal: 12, cure: true, text: "졸림을 풀고 체력을 12 채워요." },
    sauce:      { name: "양념 포장", icon: "🧂", ki: 1, to: "self", rng: 1, text: "나와 바로 옆 동료의 공격이 2차례 동안 20% 올라요." },
    fullcourse: { name: "풀코스 난도", icon: "🍱", ki: 3, to: "foe", rng: 1, mult: 1.0, hits: 3, el: "slash", text: "바로 옆 적을 세 번 베어요." },
  };

  // 몬스터 (1주차 기준). 공격은 2주차 1.2배, 3주차 1.4배, 4주차 1.7배
  var MON = {
    rat:    { name: "배관쥐", id: "mon_pipe_rat", hp: 26, atk: 6, def: 0, spd: 7, mv: 4, rng: 1, shape: "man", weak: "fire", xp: 10,
              loot: [{ id: "ing_pipe_rat_meat", min: 1, max: 2 }], tip: "둘이 앞뒤로 끼려고 해요. 벽이나 엄폐물을 등지면 뒤를 안 내줘요." },
    shroom: { name: "포자 버섯몬", id: "mon_spore_puff", hp: 34, atk: 5, def: 0, spd: 3, mv: 1, rng: 1, shape: "box", weak: "slash", xp: 12,
              loot: [{ id: "ing_spore_mushroom", min: 2, max: 2 }], tip: "세 차례에 한 번 둘레 칸에 포자를 뿌려 한 명을 재워요. 떨어져서 치세요." },
    snail:  { name: "녹슨 달팽이", id: "mon_rust_snail", hp: 51, atk: 7, def: 3, spd: 1, mv: 1, rng: 1, shape: "man", weak: "blunt", xp: 18, shell: true,
              loot: [{ id: "ing_rust_snail", min: 1, max: 1 }], tip: "앞과 옆은 껍데기가 막아요. 껍데기가 없는 뒤로 돌아가세요." },
    toad:   { name: "증기 두꺼비", id: "mon_steam_toad", hp: 38, atk: 6, def: 1, spd: 4, mv: 2, rng: 2, shape: "line", weak: "ice", xp: 15, fog: true,
              loot: [{ id: "ing_pipe_moss", min: 2, max: 2 }, { id: "ing_nebula_honey", min: 1, max: 1, p: 0.2 }], tip: "앞쪽 3칸을 증기로 덮어요. 증기 속에서는 명중이 20% 낮아요. 옆이나 뒤로 가세요." },
  };
  var WEEK_ATK = [1, 1.2, 1.4, 1.7];

  // 배관구역 방 구성 (주차별). 작은 방은 이 중에서 셋, 큰 방은 하나
  var AREA = {
    pipes: { name: "배관구역", bg: "bg_pipes", fuel: 0, desc: "정거장 바깥쪽 따뜻한 배관 길. 꼬마 우주선으로 금방이라 연료비가 없어요.",
      small: [[["rat", "rat"], ["rat", "shroom"], ["toad", "rat"]],
              [["rat", "rat", "shroom"], ["rat", "toad"], ["snail", "rat"]],
              [["rat", "rat", "toad"], ["snail", "rat", "rat"], ["shroom", "toad", "rat"]],
              [["rat", "rat", "toad"], ["snail", "rat", "rat"], ["shroom", "toad", "rat"]]],
      big: [["snail", "rat", "shroom"], ["snail", "rat", "rat", "shroom"], ["snail", "toad", "rat", "rat"], ["snail", "toad", "rat", "rat"]],
      gather: ["ing_pipe_moss", "ing_spore_mushroom"] },
  };

  return { EL: EL, HERO: HERO, TRAIT_RACE: TRAIT_RACE, SKILL: SKILL, MON: MON, WEEK_ATK: WEEK_ATK, AREA: AREA };
})();
