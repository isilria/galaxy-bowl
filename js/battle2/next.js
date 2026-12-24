/* 새 전투 규칙 (사용자 부탁 12-24 23:55). 0.8.42부터 본편 원정과 연습에서도 켜요(on). 판마다 S.nx 로 나뉘어서, 그 전에 저장한 원정은 예전 규칙으로 끝까지 가요
   사용자가 정한 것: 한 칸 0.5 행동력 · 들키는 칸에 상관없이 걷기 · 저격총 10칸, 사이에 장애물이 있으면 못 쏨 · 노란 칸 → 빨간 칸 → 한 번 더 누르면 공격 ·
     레벨 10까지, 100부터, 세기에 따라 다른 경험치, 레벨과 함께 행동력도 · 신발 네댓 켤레(살짝 비싸게, 행동력)
   나머지 숫자는 모두 우리가 정한 것이라 바꿔도 돼요. 재 보는 법은 tests/next-sim.js */
GB.b2next = (function () {
  var X = GB.b2dex, o = function () { return Object.assign.apply(null, [{}].concat([].slice.call(arguments))); };
  var N = {
    on: true,                                 // 본편 원정에서도 (사용자 12-25 06:47 "좋아"). false 면 본편이 예전 규칙으로 돌아가요
    step: 0.5, apCap: 8, far: 0.03, farFrom: 4,       // 한 칸 값 · 행동력의 끝 · 4칸부터 한 칸 멀어질 때마다 명중 −3%
    after: 0.5,                               // 공격한 다음 물러나는 한 칸 값. 1로 올려 봐도 난이도가 안 바뀌어서 똑같이 뒀어요
    // 총: 사거리와 행동력
    GEAR: {
      gear_heat_pistol:  { rng: 5, text: "5칸 총 · 공격 +2 · 불 기술 +20% · 불로 잡은 재료는 ★1" },
      gear_cryo_rifle:   { rng: 6, text: "6칸 총 · 공격 +2 · 맞은 적은 걸음 −1칸" },
      gear_sniper_rifle: { rng: 10, min: 5, ap: 3, text: "5~10칸 총 · 공격 +3 · 치명타 +10% · 행동력 3 · 4칸 안은 못 쏴요" },
      gear_boost_boots:  { slot: "s", cost: 360, mv: 0, sap: 0.5, text: "행동력 +0.5" },
    },
    HERO: { ciel: { rng: 4 } },
    // 신발: sap 행동력 · hike 오르막이 평지 값 · swim 얕은 물이 평지 값 · sneak 들키는 거리 −1칸
    SHOES: {
      gear_shoe_moss:   { name: "이끼 밑창 신", slot: "s", cost: 450, sap: 0.5, sneak: 1, text: "행동력 +0.5 · 발소리가 작아서 들키는 거리 −1칸" },
      gear_shoe_spring: { name: "용수철 운동화", slot: "s", cost: 560, sap: 1, hike: 1, text: "행동력 +1 · 오르막도 평지처럼 걸어요" },
      gear_shoe_magnet: { name: "자석 장화", slot: "s", cost: 700, sap: 1.5, def: 1, spd: -2, text: "행동력 +1.5 · 방어 +1 · 무거워서 민첩 −2" },
      gear_shoe_comet:  { name: "혜성 부츠", slot: "s", cost: 900, sap: 2, def: -2, text: "행동력 +2 · 얇아서 방어 −2" },
    },
    MV: { shroom: 1, snail: 1, toad: 1, crab: 1, dillo: 1 },      // 느린 몬스터 걸음 +1 (치고 빠지기만으로 이기지 않게)
    // 경험치: 배관쥐가 기준. 세기(체력 × 공격과 까다로운 기술)로 매겼어요
    XP: { rat: 12, rabbit: 12, shroom: 15, toad: 18, dillo: 20, snail: 24, crab: 26, pepper: 26 }, XPE: 1.5,      // XPE 강한 몬스터
    maxLv: 10,
    // 날아가는 공격 (사용자 12-25 07:30 "방해물에 막힐 수도 있고 폭발하기도, 노리고 쏘면 터지게"). 숫자는 우리가 정한 것
    stop: 0.2, stopMax: 0.5, edge: 0.5, burst: 0.5,      // 길에 있는 낮은 것 하나마다 막힐 확률 · 모두 더해 끝 · 빗나갔을 때 바로 앞 엄폐물에 맞을 확률 · 잘못 맞은 통이 터질 확률
  };
  N.need = function (lv) { return 50 + 50 * lv; };                       // 다음 레벨까지: 100, 150, 200 … 500
  // 새 규칙에서 본 장비. 걸음 +n칸(모란 치파오, 꽃잎 요정 옷)은 행동력 +0.5n 으로 읽어요. 본편의 값과 글은 그대로
  N.gear = function (id) {
    if (N.SHOES[id]) return N.SHOES[id]; var d = GB.bdata.GEAR[id] && !X.GEAR[id] ? GB.bdata.GEAR[id] : X.GEAR[id]; if (!d) return null; if (N.GEAR[id]) return o(d, N.GEAR[id]);
    return d.mv ? o(d, { mv: 0, sap: (d.sap || 0) + d.mv * N.step, text: d.text.replace(/걸음 \+(\d+)칸/, function (a, n) { return "행동력 +" + n * N.step; }) }) : d;
  };
  // 공방과 준비 화면이 읽는 표: 새 규칙에서 본 값과 글 + 신발
  N.table = function () { var t = {}; Object.keys(X.GEAR).forEach(function (id) { t[id] = N.gear(id); }); return o(t, N.SHOES); };
  N.LIST = ["gear_boost_boots"].concat(Object.keys(N.SHOES));
  N.apOf = function (k, lv, sap) { return Math.min(N.apCap, 4 + (X.HERO[k].mv - 3) * 0.5 + Math.floor((lv - 1) / 2) * 0.5 + (sap || 0)); };      // 발 빠른 사람 +0.5, 무거운 사람 −0.5. 레벨 3, 5, 7, 9에 +0.5
  N.xpOf = function (k, elite) { return Math.round((N.XP[k] || 15) * (elite ? N.XPE : 1)); };
  return N;
})();
