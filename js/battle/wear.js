/* 입는 옷 열 벌: 방어구 칸(slot a)에 끼면 원정에서 모습이 달라져요 (공방·원정 준비·전투)
   - 이름, 값, 효과 숫자는 모두 우리가 정한 것. 여기 L 한 곳만 고치면 돼요. 효과를 더하는 곳은 js/battle2/rules.js `worn`
   - 그림: assets/spr/out/<누구>_<옷>_d·w·p.webp 와 칸 표 <누구>_<옷>.json. 누가 입었을 때 그 사람 것만 받아요 (js/sprites.js `dressed`)
   - 빚은 곳: 공유 폴더 galaxy-bowl-assets/outfits3d (pack_out.py 가 묶어요). 그림을 바꾸면 V 를 올려 주세요 */
GB.wear = (function () {
  var G = GB.bdata.GEAR, V = "1", L = {
    space:  { name: "우주 탐험복", cost: 220, def: 2, hp: 15, text: "방어 +2 · 체력 +15" },
    qipao:  { name: "모란 치파오", cost: 260, def: 1, mv: 1, crit: 0.05, text: "방어 +1 · 걸음 +1칸 · 치명타 +5%" },
    hanbok: { name: "달빛 한복", cost: 260, def: 2, res: 4, luk: 3, text: "방어 +2 · 정신력 +4 · 행운 +3" },
    chef:   { name: "황금 셰프 제복", cost: 280, def: 2, pick: 1, text: "방어 +2 · 채집할 때 재료 1개 더" },
    fairy:  { name: "꽃잎 요정 옷", cost: 280, def: 1, mv: 1, hp: 10, text: "방어 +1 · 걸음 +1칸 · 체력 +10" },
    pirate: { name: "우주 해적 코트", cost: 300, def: 2, crit: 0.08, luk: 2, text: "방어 +2 · 치명타 +8% · 행운 +2" },
    mage:   { name: "성운 마법사 로브", cost: 320, def: 1, mag: 5, text: "방어 +1 · 마력 +5" },
    gown:   { name: "별빛 드레스", cost: 340, def: 2, mag: 3, res: 3, text: "방어 +2 · 마력 +3 · 정신력 +3" },
    knight: { name: "별기사 갑옷", cost: 340, def: 4, hp: 10, text: "방어 +4 · 체력 +10" },
    dragon: { name: "용암 용기사 갑옷", cost: 380, def: 3, atk: 2, text: "방어 +3 · 공격 +2" },
  };
  if (typeof location !== "undefined" && !/[?&]wear=1/.test(location.search)) L = {};      // 확인하는 동안만: 주소에 ?wear=1 이 있을 때만 보여요
  Object.keys(L).forEach(function (k) { G["gear_out_" + k] = Object.assign({ slot: "a", out: k }, L[k]); });
  function outOf(id) { var g = id && G[id]; return g && g.out || null; }                                // 장비 번호 → 옷
  function on(k) { var g = GB.crew && GB.state && GB.state.get && GB.state.get() && GB.crew.gearOf(k).a; return g ? outOf(g.id) : null; }     // 지금 입은 옷
  function unit(u) { return u.side ? null : u.out !== undefined ? u.out : on(u.key); }                  // 싸우는 중이면 들어올 때 입은 옷
  return { V: V, LIST: Object.keys(L), outOf: outOf, on: on, unit: unit };
})();
