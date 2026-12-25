// 직원 일곱이 나오는 화면마다 자리 그림(네모·사람 모양 자리)이 안 남았는지: node tests/crew/look.mjs <그림 폴더> [너비 높이] [포트] [xmas 0|1]
import { open } from "../title/lib.mjs"; import fs from "fs";
const dir = process.argv[2], w = +process.argv[3] || 844, h = +process.argv[4] || 390, port = +process.argv[5] || 8131, xm = process.argv[6] || "0"; fs.mkdirSync(dir, { recursive: true }); let bad = 0; const ok = (n, v, x) => { if (!v) bad++; console.log(v ? "  ok " : "  X  ", n, x === undefined ? "" : JSON.stringify(x)); };
const T = await open({ w, h, port, q: "?sg=0&try=9&xmas=" + xm, wait: 2000 }), { p, E, W } = T, pic = n => p.screenshot({ path: `${dir}/${n}-${w}x${h}${xm === "1" ? "-산타" : ""}.png` });
// 자리 그림이 그려지면 적어 둬요 (사람 모양 자리, 얼굴이 없어 코드로 그린 상반신)
await E(() => { window.PH = {}; const d = GB.assets.draw; GB.assets.draw = function (c, id, x, y, ww, hh, o) { if (o && o.shape === "char" && !GB.assets.load(id).ok) PH[id] = 1; return d.apply(this, arguments); }; });
await E(() => { GB.state.startAt(19); const s = GB.state.get(); s.party.owner = s.party.owner || { lv: 1, xp: 0 }; ["nari", "dodam", "pebble", "bandi", "rock", "ciel"].forEach(k => { if (!s.staff[k].hired) GB.crew.hire(k); }); Object.keys(GB.data.ING).forEach(k => { s.stock[k] = 40; s.seen[k] = true; }); s.today.news = true; });
const role = r => E(r => { const s = GB.state.get(); Object.keys(r).forEach(k => { s.staff[k].role = r[k]; }); }, r);
for (const n of [2, 3]) {
  await E(n => { const s = GB.state.get(); s.shopStage = n; s.cold = n > 2; s.burners = n > 2 ? 6 : 4; s.ownerRole = "서빙"; }, n); await role({ nari: "호객", dodam: "화구", pebble: "서빙", bandi: "서빙", rock: "화덕", ciel: n > 2 ? "냉각대" : "쉬기" });
  await E(() => GB.go("shop")); await W(900); await E(() => { GB.ui.closeAll(); GB.scenes.shop._debug.open(); }); await W(400);
  await E(() => { let g = 0; while (g++ < 900) GB.shopApi.tick(.05); }); await W(1200); await E(() => { let g = 0; const rt = GB.scenes.shop._debug.rt(); while (g++ < 600 && !(rt.workers.some(q => q.key === "dodam" && q.cooking) && rt.workers.some(q => (q.key === "bandi" || q.key === "pebble") && q.carry))) GB.shopApi.tick(.05); rt.speed = 0; }); await W(700); await pic("가게" + n);
  ok("가게 " + n + ": 모두 3D 그림", !(await E(() => Object.keys(PH).length)), await E(() => Object.keys(PH)));
  await E(() => { GB.scenes.shop._debug.rt().speed = 1; }); await role({ nari: "서빙", dodam: "화덕", pebble: "호객", bandi: "화구", rock: "서빙" });
}
await E(() => GB.go("hire", { tab: "team" })); await W(900); await pic("우리직원"); await E(() => { ["dodam", "pebble", "bandi"].forEach(k => { GB.state.get().staff[k].hired = false; }); GB.go("hire", { tab: "board" }); }); await W(900); await pic("지원자");
for (const k of ["dodam", "pebble", "bandi"]) { await E(k => { GB.scenes.hire.panel(); const c = GB.scenes.hire._cards().find(q => q.k === k); GB.scenes.hire.tap(c.x + 9, c.y + 9); }, k); await W(500); await pic("지원자-" + k); }
await E(() => { ["dodam", "pebble", "bandi"].forEach(k => GB.crew.hire(k)); GB.go("day"); }); await W(700); for (const k of ["dodam", "pebble", "bandi"]) { await E(k => { GB.ui.closeAll(); GB.status.open(k); }, k); await W(700); await pic("상태-" + k); }
ok("고용·상태 화면: 자리 그림 없음", !(await E(() => Object.keys(PH).length)), await E(() => Object.keys(PH)));
ok("오류 없음", !T.errs.length, T.errs.slice(0, 3)); const miss = T.net.filter(q => q[0] >= 400 && /^(?!.*dish_).*(dodam|pebble|bandi)_/.test(q[1])); ok("못 찾은 그림 없음", !miss.length, miss.slice(0, 5)); await T.close(); process.exit(bad ? 1 : 0);
