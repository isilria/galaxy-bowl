// 0.9.4 새 손동작 열 가지를 노드에서 손가락 흉내로 끝까지 돌려 봐요 (그리기는 가짜 붓). 쓰기: node tests/v094/hands.js [시드]
const path = require("path"), root = process.env.ROOT || path.join(__dirname, "..", "..");
const w = require("../chapter/node-env")(root, +process.argv[2] || 3), GB = w.GB;
let fails = 0; const ok = (c, m) => { console.log((c ? "  ✓ " : "  ✗ ") + m); if (!c) fails++; };
const any = () => new Proxy(function () {}, { get: (t, k) => k === "measureText" ? () => ({ width: 10 }) : any1, set: () => true, apply: () => any1 }); const any1 = any();
const K = GB.cookKit, C = K.B;
function run(id, bot) {
  const st = GB.cookRecipes.steps(id)[0], b = { amt: {}, plate: { got: [], objs: [], soup: 0 }, drops: [] }, X = { b, items: [], t: 0, amtOn: false };
  const m = GB.cookSteps.make(st, X); let t = 0, errs = 0;
  const dt = 1 / 30; const draw = () => { try { m.under && m.under(any1, t); m.over && m.over(any1, t); m.hint && m.hint(); } catch (e) { errs++; if (errs < 2) console.log(e); } };
  for (let i = 0; i < 30 * 40 && !m.done; i++) { t += dt; m.t = t; try { m.update && m.update(dt); bot(m, t, i); } catch (e) { errs++; if (errs < 2) console.log(id, e); } draw(); }
  return { m, errs, d: X.b.obj && X.b.obj.d };
}
const P = (x, y) => ({ x: C.x + x, y: C.y + y });
const tapper = (pts, every) => (m, t, i) => { if (i % (every || 9) === 0) { const p = pts(t, i); m.press && m.press(p); m.up && m.up(p); } };
const swipe = (a, b, n) => (m, t, i) => { const k = i % (n + 4); if (k === 0) m.press(a(i)); else if (k <= n) m.move && m.move({ x: a(i).x + (b(i).x - a(i).x) * k / n, y: a(i).y + (b(i).y - a(i).y) * k / n }); else if (k === n + 1) m.up(b(i)); };
const circle = (m, t, i) => { if (i % 300 === 0) m.press(P(150, 0)); const a = t * 6; m.move && m.move(P(Math.cos(a) * 150, Math.sin(a) * 110)); };
const BOT = {
  dish_octo_stirfry: tapper(() => P(0, 0), 11),
  dish_quail_skewer: (m, t, i) => (m.st ? 0 : 0, i < 400 ? swipe(() => P(-280, 0), () => P(280, 0), 6)(m, t, i) : swipe((i) => P(-220, -70 + (i % 3) * 70), (i) => P(220, -70 + (i % 3) * 70), 14)(m, t, i)),
  dish_clam_noodle: (m, t, i) => { if (i < 300) swipe(() => P(0, -150), () => P(0, 150), 5)(m, t, i); else if (i === 300) { m.press(P(260, 230)); m.up(P(260, 230)); } else tapper((t, i) => P(-200 + ((i - 300) / 9) * 50, 0), 9)(m, t, i); },
  dish_ember_potato: tapper((t, i) => P(-170 + (i / 7 % 3 | 0) * 170, 0), 7),
  dish_potato_candy: (m, t, i) => { if (t < 10) circle(m, t, i); else swipe(() => P(0, 80), () => P(0, -220), 6)(m, t, i); },
  dish_goat_icecream: (m, t, i) => { if (i < 400) { if (i === 0) m.press(P(-230, -150)); const k = i % 80, r = (i / 80 | 0); m.move(P(-230 + k * 6, -150 + (i % 5) * 64 + (r % 2) * 10)); } else swipe(() => P(0, 150), () => P(0, -160), 12)(m, t, i); },
  dish_roe_bowl: tapper((t, i) => P(Math.cos((i / 9) % 6 * 1.047) * 110, Math.sin((i / 9) % 6 * 1.047) * 80), 9),
  dish_roe_risotto: (m, t, i) => { circle(m, t, i); if (i % 60 === 30) { m.press(P(260, -150)); m.up(P(260, -150)); } },
  dish_drop_jelly: (m, t, i) => { if (i === 0) m.press(P(0, 0)); m.move(P(Math.sin(t) * 200, 0)); if (t > 20 && i % 200 === 0) { m.press(P(0, 0)); } if (t > 20 && i % 200 === 70) m.up(P(0, 0)); },
  dish_drop_gangjeong: (m, t, i) => { if (t < 9) tapper((t, i) => P(-180 + ((i / 13) % 3 | 0) * 180, -40 + ((i / 39) % 2 | 0) * 110), 13)(m, t, i); else swipe(() => P(-150, 0), () => P(150, 0), 3)(m, t, i); },
};
console.log("자료");
const D = GB.data; ok(D.NEW094 && D.NEW094.length === 10, "새 요리 열 가지가 들어갔어요");
D.NEW094.forEach(id => { const d = D.DISH[id]; ok(Object.keys(d.need).every(k => D.ING[k]) && d.taste.maren != null && GB.cookRecipes.dishes[id] && GB.dishTell.TEXT[id], d.name + ": 재료·입맛·조리 차례·설명"); });
console.log("손동작: 0.9.7에서 세 단계로 바뀌어 tests/v097/hands.js 에서 봐요"); if (0)
Object.keys(BOT).forEach(id => { const r = run(id, BOT[id]); ok(r.m.done && !r.errs && r.d, D.DISH[id].name + ": 끝남 " + (r.m.done ? "(" + r.m.res + ", " + (r.m.q0 || 0).toFixed(2) + ")" : "안 끝남 " + (r.m.hint && r.m.hint())) + (r.errs ? " 오류 " + r.errs : "")); });
Object.keys(BOT).forEach(id => { const r = run(id, (m) => { if (!m.done) m.win(); }); ok(r.m.done && r.m.q0 > 0.95, D.DISH[id].name + ": 바로 끝내기(시험 단추)"); });
console.log(fails ? "실패 " + fails : "모두 통과"); process.exit(fails ? 1 : 0);
