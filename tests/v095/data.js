// 0.9.5 자료 확인: 우두머리 재료·요리·장비와 문어 안주가 제자리에 있나. 쓰기: node tests/v095/data.js
const path = require("path"), root = process.env.ROOT || path.join(__dirname, "..", "..");
const w = require("../chapter/node-env")(root, 3), GB = w.GB; let fails = 0; const ok = (c, m) => { console.log((c ? "  ✓ " : "  ✗ ") + m); if (!c) fails++; };
const D = GB.data, B = GB.bdata;
["ing_flame_tail", "ing_iron_plate", "ing_flame_scale", "ing_king_crab"].forEach(k => ok(D.ING[k], "재료 " + k));
["dish_flame_tail", "dish_king_crab_steam", "tk_tako", "tk_wasabi", "sk_octo"].forEach(k => ok(D.DISH[k] || (D.dishes || []).find && (D.dishes || []).find(d => d.id === k), "요리 " + k));
const st = GB.cookRecipes && GB.cookRecipes.steps("dish_flame_tail"); ok(st && st.length >= 3, "불꽃 꼬리 철판구이 조리 차례 " + (st ? st.map(s => s.k || s.kind || s.type).join(",") : "없음"));
["gear_crab_hammer", "gear_scale_vest", "gear_crab_charm"].forEach(k => ok(B.GEAR[k], "장비 " + k));
ok(B.MON.kingcrab && B.MON.lizard, "우두머리 몬스터 둘");
const N = GB.night; ok(N && N.anju && N.anju("tako") && N.anju("tawa"), "안주 찾기");
console.log(fails ? "실패 " + fails : "모두 통과"); process.exit(fails ? 1 : 0);
