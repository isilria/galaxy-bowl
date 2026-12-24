/* 새 원정(넓은 맵) 계획표 (ease = 3주차부터 그곳 몬스터를 얼마나 약하게: 사막과 결정 산은 원래 몬스터가 매워요) — 원정지 다섯 곳이 열리는 날·연료·맵, 난이도, 첫 원정
   열리는 날과 연료는 원정지 기획 초안(12-24, 메인 채널 expedition/원정지_기획.md)의 값. 난이도 조절값은 우리가 정한 것
   세기(1~4) = 몇 주차인지와 일행 레벨 중 낮은 쪽. 레벨이 낮은 저장도 막히지 않게 */
GB.b2plan = (function () {
  var AREA = {
    pipes:  { name: "배관구역", day: 1, fuel: 0, ease: 1, node: { T: 1, B: 1, P: 2 }, maps: ["pipes1", "pipes2"], desc: "정거장 바깥쪽 따뜻한 배관 길. 걸어갈 만큼 가까워서 연료비가 없어요." },
    field:  { name: "자갈 들판", day: 5, fuel: 20, ease: 1, node: { T: 1, B: 1, P: 1 }, maps: ["field"], desc: "풀숲이 바다처럼 펼쳐진 작은 별. 풀숲에 숨으면 덜 들켜요." },
    sea:    { name: "소금 바다", day: 8, fuel: 40, ease: 1, node: { T: 1, B: 1, P: 1 }, maps: ["sea"], desc: "물길이 갈라진 소금 갯벌. 크라그가 좋아하는 소금과 운석 갑각이 나와요." },
    desert: { name: "붉은 모래 사막", nick: "모래 사막", day: 11, fuel: 40, ease: 0.93, node: { T: 1, B: 1, P: 1 }, maps: ["desert"], desc: "불샘이 솟는 골짜기. 매운 용암 고추가 자라요. 물 마법이 잘 통해요." },
    peak:   { name: "결정 산", day: 15, fuel: 60, ease: 0.86, node: { T: 1, B: 2, P: 1 }, maps: ["peak"], desc: "층층이 높아지는 결정 산. 결정 과일과 얼음 결정이 나요." },
  };
  var LIST = Object.keys(AREA);
  Object.keys(AREA).forEach(function (k) { AREA[k].theme = k; });
  function tune(area, t, n) {                 // n = 일행 수. 둘이나 혼자 가면 조금 약하게
    var w = t - 1, z = w > 1 ? AREA[area].ease : 1, few = n === 1 ? 0.72 : n === 2 ? 0.86 : 1;
    return { one: 1, node: AREA[area].node, hp: (1 + 0.07 * w) * few * z, atk: (1 + 0.03 * w) * few * z, def: [0, 1, 3, 4][w] - (few < 1 && w > 1 ? 1 : 0), res: 0, calm: 0 };
  }
  function power(week, lvs) { var a = lvs.reduce(function (s, v) { return s + v; }, 0) / Math.max(1, lvs.length); return Math.max(1, Math.min(4, week, 1 + Math.floor(a / 2))); }
  // 첫 원정: 몬스터가 적고 약하고, 소란도 천천히
  var FIRST = { map: "pipes1", mons: [["rat"], ["shroom"], ["rat", "rat"], ["toad"]], tune: { one: 1, node: AREA.pipes.node, hp: 0.85, atk: 0.8, calm: 6 } };
  return { AREA: AREA, LIST: LIST, tune: tune, power: power, FIRST: FIRST };
})();
