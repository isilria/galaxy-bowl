// 캠핑 스탭밀을 진짜 브라우저에서: 준비 화면 고르기 → 출발 → 캠핑 조리(밥) → 모카포트 커피 네 동작(봇이 끌고 들고) → 다 같이 먹기 → 맵(효과)
// node tests/camp/look.mjs <그림 폴더> [너비 높이] [포트] [원정지]
import { open } from "../title/lib.mjs"; import fs from "fs";
const dir = process.argv[2] || "/tmp/camp-shots", w = +process.argv[3] || 844, h = +process.argv[4] || 390, port = +process.argv[5] || 8151, area = process.argv[6] || "desert"; fs.mkdirSync(dir, { recursive: true });
const T = await open({ w, h, port, q: "?sg=0&try=9&xmas=0", wait: 2500 }), { p, E, W } = T, pic = n => p.screenshot({ path: `${dir}/${n}-${area}-${w}x${h}.png` });
let bad = 0; const ok = (n, v, x) => { console.log((v ? "✓ " : "✗ ") + n, x === undefined ? "" : JSON.stringify(x)); if (!v) bad++; };
p.on("pageerror", e => T.errs.push(String(e))); p.on("response", r => { if (r.status() === 404) T.miss = (T.miss || []).concat(r.url()); }); p.on("console", m => { if (m.type() === "error" && !/404/.test(m.text())) T.errs.push(m.text()); });
const btn = t => E(t => { const b = [...document.querySelectorAll("button")].reverse().find(b => b.offsetParent && b.textContent.includes(t)); if (!b) return false; b.click(); return true; }, t);
await E(area => { GB.state.startAt(16); const s = GB.state.get(); s.cash = 3000; ["ing_float_egg", "ing_star_rice", "ing_oil", "ing_tube_milk", "ing_meat", "ing_star_bean", "ing_gravel_potato", "ing_lava_pepper"].forEach(k => GB.state.addStock(k, 12)); s.exp = null; s.rest = {}; GB.state.save(); GB.go("hunt"); GB.scenes.hunt._at(area); GB.scenes.hunt.panel(); }, area);
await W(1200); await btn("밥과 커피"); await W(400);
const list = await E(() => GB.camp.menu(GB.camp.count(["owner", "nari"])).map(q => q.d.name + (q.ok ? "" : "(모자람)")));
ok("캠핑 메뉴", list.length > 0, list);
await btn("무중력 오믈렛"); await W(300);
await E(() => { const el = document.querySelector(".cm-list"); if (el) el.scrollIntoView(); }); await W(300); await pic("1준비");
const egg0 = await E(() => GB.state.get().stock.ing_float_egg); await btn("원정 출발"); await W(1800); ok("조리 화면", (await E(() => GB.currentName)) === "cook"); await pic("2캠핑조리");
// 동작을 하나씩 끝내 가며 장면 찍기 (밥은 점수만 넣고 넘겨요)
const skip = (q) => E(q => { const st = GB.scenes.cook._st(); st.X.m.finish(q); }, q);
for (let i = 0; i < 6; i++) { const k = await E(() => { const st = GB.scenes.cook._st(); return st && !st.finished ? st.X.m.kind : null; }); if (!k) break; await W(900); if (i === 1) await pic("3밥-" + k); await skip(1); await W(900); }
await W(2500); await pic("4밥완성"); ok("밥 완성 풍선", await btn("모카포트 커피 내리기")); await W(1500);
// 봇: 월드 좌표로 끌기·들기
const view = (x, y) => E(([x, y]) => GB.cookKit.toView(x, y), [x, y]);
const ptr = (ty, x, y) => E(([ty, x, y]) => GB.scenes.cook.pointer(ty, x, y), [ty, x, y]);
async function drag(from, to, hold) { const a = await view(from.x, from.y), b = await view(to.x, to.y); await ptr("down", a.x, a.y); for (let i = 1; i <= 8; i++) { await ptr("move", a.x + (b.x - a.x) * i / 8, a.y + (b.y - a.y) * i / 8); await W(30); } if (hold) await W(hold); await ptr("up", b.x, b.y); }
const st = () => E(() => { const s = GB.scenes.cook._st(); return { k: s.X.m.kind, done: s.X.m.done, res: s.results, fin: s.finished, hint: s.X.m.hint(), it: s.X.items.map(o => ({ id: o.id, x: o.x, y: o.y })), gx: GB.cookKit.gx, S: GB.cookKit.S }; });
let s = await st(); ok("물 따르기", s.k === "mokaWater", s.hint); await pic("5물따르기");
{ const b = s.it.find(o => o.id === "bottle"), B = { x: s.gx - 90, y: 640 }; await drag(b, { x: B.x + 90, y: B.y - 150 }, 0); // 들고 있기
  const a = await view(B.x + 90, B.y - 150); await ptr("down", a.x, a.y); await W(1700); await pic("5b붓는중"); await W(1700); await ptr("up", a.x, a.y); await W(1400); }
s = await st(); ok("물 결과", s.res.length >= 1, s.res); await W(800);
s = await st(); ok("커피 담기", s.k === "mokaGrind", s.hint);
{ const B = { x: s.gx - 90, y: 640 }, can = { x: s.gx + 300, y: 800 };
  for (let i = 0; i < 4; i++) { s = await st(); const sp = s.it.find(o => o.id === "spoon"); await drag(sp, can); await W(500); s = await st(); const sp2 = s.it.find(o => o.id === "spoon"); await drag(sp2, { x: B.x + 20 * (i - 1.5), y: B.y + 110 }); await W(500); if (i === 1) await pic("6커피담기"); }
  await pic("6b소복"); for (let k = 0; k < 6; k++) { await drag({ x: B.x - 90, y: B.y - 60 + k * 20 }, { x: B.x + 90, y: B.y - 40 + k * 20 }); await W(120); } await W(1200); }
s = await st(); ok("커피 결과", s.res.length >= 2, s.res); await W(1500);
s = await st(); ok("끓이기", s.k === "mokaBrew", s.hint);
{ const L = await E(() => { const K = GB.cookKit, S = K.S; return GB.cookKit.toView(S.x + 222, 922); }); await ptr("down", L.x, L.y); await W(100); await ptr("up", L.x, L.y); await W(1500); await pic("7불켜기");
  for (let i = 0; i < 40; i++) { await W(300); s = await st(); if (/지금/.test(s.hint)) break; if (i === 18) await pic("7b솟는중"); } await pic("7c푸쉬쉬");
  const pot = s.it.find(o => o.id === "moka"); await drag(pot, { x: s.gx - 80, y: 640 }); await W(1500); }
s = await st(); ok("끓이기 결과", s.res.length >= 3, s.res); await W(1200);
s = await st(); ok("나눠 담기", s.k === "mokaShare", s.hint); await pic("8나눠담기");
{ const n = await E(() => GB.cookKit.camp.n); for (let i = 0; i < n; i++) { s = await st(); const pot = s.it.find(o => o.id === "moka"), mx = s.gx - 40 + (i - (n - 1) / 2) * 230; const a = await view(pot.x, pot.y), b = await view(mx + 40, 790 - 150); await ptr("down", a.x, a.y); for (let j = 1; j <= 8; j++) { await ptr("move", a.x + (b.x - a.x) * j / 8, a.y + (b.y - a.y) * j / 8); await W(30); } const cup = await E(() => GB.scenes.cook._st().X.b.moka.cup); await W(Math.round(cup / n / 0.42 * 1000) + 120); if (i === 0) await pic("8b따르는중"); await ptr("up", b.x, b.y); await W(300); } await W(1500); }
s = await st(); ok("커피 다 됨", s.fin, s.res); await W(2600); await pic("9커피완성");
ok("다 같이 먹기", await btn("다 같이 먹기")); await W(1200); await pic("10같이먹기");
const fx = await E(() => GB.camp.fx()); ok("효과", !!fx, fx);
await btn("맵으로 들어가기"); await W(2500); ok("맵", (await E(() => GB.currentName)) === "battle2");
const u = await E(() => { const b = GB.scenes.battle2._debug.b(); return b.S.units.filter(u => !u.side).map(u => ({ k: u.key, hp: u.hp, max: u.max, ap: u.ap, apMax: u.apMax, meal: u.meal })); }); ok("전투에 효과", u.every(q => q.meal), u); await pic("11맵");
const stock = await E(() => ({ egg: GB.state.get().stock.ing_float_egg, bean: GB.state.get().stock.ing_star_bean })); ok("재료 씀 (달걀 2, 원두 2)", stock.egg === egg0 - 2 * (await E(() => GB.data.DISH.dish_zero_g_omelet.need.ing_float_egg)) && stock.bean === 10, [egg0, stock]); console.log("404:", (T.miss || []).map(u => u.replace(/.*8151/, "")).slice(0, 8));
ok("오류 없음", !T.errs.length, T.errs.slice(0, 5)); await T.close(); process.exit(bad ? 1 : 0);
