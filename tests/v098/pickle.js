// 0.9.8 여왕벌 꿀 산미 절임 세 단계(8자 춤·열매 콕콕·가스 빼기)를 봇으로. 부탁(열매 많이/조금/빼기)에 따라 양이 맞는지도. node tests/v098/pickle.js
const path = require("path"), root = process.env.ROOT || path.join(__dirname, "..", "..");
const w = require("../chapter/node-env")(root, 5), GB = w.GB;
let fails = 0; const ok = (c, m) => { console.log((c ? "  ✓ " : "  ✗ ") + m); if (!c) fails++; };
const any = () => new Proxy(function () {}, { get: (t, k) => k === "measureText" ? () => ({ width: 10 }) : any1, set: () => true, apply: () => any1 }); const any1 = any();
const K = GB.cookKit, C = K.B, T = GB.cookAmt;
function run(bot, req, secs) {
  const st = GB.cookRecipes.steps("dish_queen_pickle")[0], b = { amt: {}, plate: { got: [], objs: [], soup: 0 }, drops: [] }, X = { b, items: [], t: 0, amtOn: !!req, req };
  const m = GB.cookSteps.make(st, X); let t = 0, errs = 0; const dt = 1 / 30, q = [];
  for (let i = 0; i < 30 * (secs || 80) && !m.done; i++) { t += dt; try { m.update(dt); if (!m.done) bot(m, t, i, m.peek(), q); m.under(any1, t); m.over(any1, t); m.hint(); } catch (e) { errs++; if (errs < 2) console.log(e); } }
  return { m, errs, secs: t, b };
}
function good(want, angleOff) { return (m, t, i, s, q) => {
  if (q.length) { const a = q.shift(); if (a[0] === "d") m.press(a[1]); else if (a[0] === "m") m.move(a[1]); else m.up(a[1]); return; }
  if (s.st === "dance") { if (s.bees) return; const A = 200, f = s.flower + (angleOff || 0), pt = u => { const x = A * Math.sin(u), y = A * Math.sin(u) * Math.cos(u) * 0.9; return { x: s.HV.x + x * Math.cos(f) - y * Math.sin(f), y: s.HV.y + x * Math.sin(f) + y * Math.cos(f) }; }; q.push(["d", pt(0)]); for (let k = 1; k <= 48; k++) q.push(["m", pt(k / 48 * Math.PI * 2)]); q.push(["u", pt(0)]); }
  else if (s.st === "prick") { if (m.u >= want) { m.press({ x: C.x + 250, y: C.y + 250 }); return; } if (!s.fr || i % 4) return; const st = s.fr.star.find(z => !z.hit); if (st) m.press({ x: C.x - 60 + Math.cos(s.fr.a + st.a) * 66, y: C.y + Math.sin(s.fr.a + st.a) * 66 }); }
  else if (s.pr >= 0.78 && s.pr < 0.85) m.press({ x: C.x - 60, y: C.y - 110 }); }; }
let r = run(good(3)); ok(r.m.done && !r.errs && r.m.q0 > 0.9, "잘하는 봇: 끝남 " + (r.m.q0 || 0).toFixed(2) + " · " + r.secs.toFixed(1) + "초");
r = run(good(3, 0.6)); ok(r.m.done && r.m.q0 < 0.85, "8자 방향이 엉뚱하면 점수가 낮아요 " + (r.m.q0 || 0).toFixed(2));
const circ = (m, t, i, s, q) => { if (s.st !== "dance") return good(3)(m, t, i, s, q); if (q.length) { const a = q.shift(); m[a[0] === "d" ? "press" : a[0] === "m" ? "move" : "up"](a[1]); return; } if (i > 300) return; const pt = u => ({ x: C.x + Math.cos(u) * 180, y: C.y + Math.sin(u) * 150 }); q.push(["d", pt(0)]); for (let k = 1; k <= 40; k++) q.push(["m", pt(k / 40 * Math.PI * 2)]); q.push(["u", pt(0)]); };
r = run(circ, null, 12); ok(!r.m.done && /8자/.test(r.m.hint()), "동그라미만 그리면 춤으로 안 쳐요");
[[3, 5], [1, 1], [0, 0]].forEach(([lv, n]) => { const rr = run(good(n), { k: "acid", lv }); ok(rr.m.done && rr.b.amt.acid === T.level("acid", n), "부탁 " + T.LV[lv] + ": 열매 " + n + "개 → 양 " + T.LV[rr.b.amt.acid] + " · 점수 " + (rr.m.q0 || 0).toFixed(2)); });
r = run((m) => { if (!m.done) m.win(); }); ok(r.m.done && r.m.q0 > 0.95, "바로 끝내기(시험 단추)");
let rs = 11; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647; let dn = false;
r = run((m) => { const p = { x: C.x + (rnd() - 0.5) * 560, y: C.y + (rnd() - 0.5) * 440 }; if (!dn && rnd() < 0.3) { m.press(p); dn = true; } else if (dn && rnd() < 0.25) { m.up(p); dn = false; } else if (dn) m.move(p); }, null, 90); ok(!r.errs, "막 누르는 봇: 오류 없음");
console.log(fails ? "실패 " + fails : "모두 통과"); process.exit(fails ? 1 : 0);
