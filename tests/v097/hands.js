// 0.9.7 새 요리 열 가지 세 단계 손동작을 노드에서 손가락 흉내(봇)로 끝까지 돌려 봐요. 잘하는 봇은 점수·걸린 시간, 막 누르는 봇은 안 멈추는지. 쓰기: node tests/v097/hands.js [시드]
const path = require("path"), root = process.env.ROOT || path.join(__dirname, "..", "..");
const w = require("../chapter/node-env")(root, +process.argv[2] || 3), GB = w.GB;
let fails = 0; const ok = (c, m) => { console.log((c ? "  ✓ " : "  ✗ ") + m); if (!c) fails++; };
const any = () => new Proxy(function () {}, { get: (t, k) => k === "measureText" ? () => ({ width: 10 }) : any1, set: () => true, apply: () => any1 }); const any1 = any();
const K = GB.cookKit, C = K.B, P = (x, y) => ({ x: C.x + x, y: C.y + y }), TAU = Math.PI * 2;
function run(id, mk, secs) {
  const st = GB.cookRecipes.steps(id)[0], b = { amt: {}, plate: { got: [], objs: [], soup: 0 }, drops: [] }, X = { b, items: [], t: 0, amtOn: false };
  const m = GB.cookSteps.make(st, X), bot = mk(); let t = 0, errs = 0, i = 0; const dt = 1 / 30;
  for (; i < 30 * (secs || 70) && !m.done; i++) { t += dt; m.t = t; try { m.update && m.update(dt); if (!m.done) bot(m, t, i, m.peek ? m.peek() : {}); m.under && m.under(any1, t); m.over && m.over(any1, t); m.hint && m.hint(); } catch (e) { errs++; if (errs < 2) console.log(id, e); } }
  return { m, errs, d: X.b.obj && X.b.obj.d, secs: t };
}
const tap = (m, p) => { m.press(p); m.up && m.up(p); };
// 한 동작을 여러 프레임에 나눠 하는 손가락
function finger() { let q = []; return { busy: () => q.length > 0, go: (...steps) => { q = q.concat(steps); }, step: (m) => { const s = q.shift(); if (!s) return; if (s[0] === "d") m.press(s[1]); else if (s[0] === "m") m.move && m.move(s[1]); else if (s[0] === "u") m.up && m.up(s[1]); } }; }
const line = (a, b, n) => { const o = [["d", a]]; for (let k = 1; k <= n; k++) o.push(["m", { x: a.x + (b.x - a.x) * k / n, y: a.y + (b.y - a.y) * k / n }]); o.push(["u", b]); return o; };
const GOOD = {
  dish_octo_stirfry: () => { const f = finger(); let y = 0; return (m, t, i, s) => { if (f.busy()) return f.step(m);
    if (s.st === "dip") { if (!s.L) { y = C.y - 200; m.press({ x: C.x, y }); } else { y += 6; m.move({ x: C.x, y }); } }
    else if (s.st === "cut") { if (Math.abs(Math.sin(s.ph) * 220) < 20 && i % 3 === 0) tap(m, P(0, 0)); }
    else if (!(s.air > 0)) f.go(["d", P(0, 100)], ["m", P(0, 0)], ["u", P(0, -100)]); else if (!s.sauced && Math.abs(s.airT - 0.45) < 0.05) tap(m, P(270, -150)); }; },
  dish_quail_skewer: () => { const f = finger(); let a = 0, down = false; return (m, t, i, s) => { if (f.busy()) return f.step(m);
    if (s.st === "peel") { if (s.phase === "crack") { if (!down) { m.press(P(150, 0)); down = true; a = 0; } a += 0.13; m.move(P(Math.cos(a) * 150, Math.sin(a) * 150)); } else { if (down) { m.up(P(0, 0)); down = false; } f.go(...line(P(0, -170), P(0, 200), 26)); } }
    else if (s.st === "skewer") { const ys = s.ph.map(v => Math.sin(v) * 70); if (Math.max(...ys) - Math.min(...ys) < 25) f.go(...line(P(-280, 0), P(280, 0), 2)); }
    else { const tg = s.face.indexOf(Math.min(...s.face)), cur = Math.round(s.rot) % 4; if (!down) { m.press(P(0, 0)); down = true; this.x = C.x; } if (cur !== tg) { this.x += 20; m.move({ x: this.x, y: C.y }); } } }; },
  dish_clam_noodle: () => { const f = finger(); let down = false, n = 0; return (m, t, i, s) => { if (f.busy()) return f.step(m);
    if (s.st === "clean") { if (!down) { m.press(P(0, 0)); down = true; } m.move(P(Math.sin(t * 4) * 100, 0)); }
    else if (s.st === "roll") { if (down) { m.up(P(0, 0)); down = false; } if (s.thin >= 0.7) tap(m, P(260, 230)); else f.go(...line(P(0, -150), P(0, 150), 5)); }
    else if (i % 6 === 0) { tap(m, P(-200 + n * 50, 0)); n++; } }; },
  dish_ember_potato: () => { const f = finger(); return (m, t, i, s) => { if (f.busy()) return f.step(m);
    if (s.st === "wrap") f.go(...line(P(-200, 0), P(140, 0), 28));
    else if (s.st === "roast") { const fl = s.flare, danger = [fl.x, fl.at]; for (const q of s.P) { if (danger.some(x => Math.abs(q.x - x) < 100)) { const slots = [-250, -150, -50, 50, 150, 250].map(v => C.x + v).filter(x => danger.every(d => Math.abs(x - d) > 130) && s.P.every(o => o === q || Math.abs(o.x - x) > 90)); if (slots.length) { f.go(["d", { x: q.x, y: C.y }], ["m", { x: (q.x + slots[0]) / 2, y: C.y }], ["m", { x: slots[0], y: C.y }], ["u", { x: slots[0], y: C.y }]); return; } } const bt = q.up ? 1 : 0; if (q.side[bt] >= 0.85 && q.side[1 - bt] < 0.85 && i % 4 === 0) { tap(m, { x: q.x, y: C.y }); return; } } }
    else { const q = s.P[s.pk]; if (!s.probe) m.press({ x: q.x, y: C.y }); else if (s.probe.d >= 0.7) m.up({ x: q.x, y: C.y }); } }; },
  dish_potato_candy: () => { const f = finger(); let down = false, a = 0; return (m, t, i, s) => { if (f.busy()) return f.step(m);
    if (s.st === "syrup") { if (s.col >= 0.9) { if (down) { m.up(P(0, 0)); down = false; } tap(m, s.KN); return; } if (!down) { m.press(P(200, 0)); down = true; } a += 0.22; m.move(P(Math.cos(a) * 200, Math.sin(a) * 160)); }
    else if (s.st === "pull") { if (down) { m.up(P(0, 0)); down = false; } f.go(...line(P(0, 80), P(0, 80 - s.TG[s.pulls]), 6)); }
    else if (s.dip && Math.abs(s.dip.t - s.dip.at) < 0.05) tap(m, P(0, 0)); }; },
  dish_goat_icecream: () => { const f = finger(); let k = 0, down = false; return (m, t, i, s) => { if (f.busy()) return f.step(m);
    if (s.st === "spread") { if (!down) { m.press(P(-230, -150)); down = true; } const gx = k % 8, gy = Math.floor(k / 8) % 5; m.move(P(-210 + gx * 60, -130 + gy * 64)); k++; }
    else if (s.st === "chop") { if (down) { m.up(P(0, 0)); down = false; } if (i % 5 === 0) { const L = s.F.filter(q => !q.out).sort((a, b) => Math.hypot(a.x - C.x, a.y - C.y) - Math.hypot(b.x - C.x, b.y - C.y)); if (L[0]) tap(m, { x: L[0].x, y: L[0].y }); } }
    else f.go(...line(P(0, 150), P(0, -160), 12)); }; },
  dish_roe_bowl: () => { const f = finger(); let down = false, a = 0, pl = 0, du = 0; return (m, t, i, s) => { if (f.busy()) return f.step(m);
    if (s.st === "calm") { if (!down) { m.press(P(180, 0)); down = true; } a += 0.1; m.move(P(Math.cos(a) * 180, Math.sin(a) * 180)); }
    else if (s.st === "scoop") { if (down) { m.up(P(0, 0)); down = false; } const q = s.lob.find(z => !z.got); if (q) f.go(...line({ x: q.x, y: q.y }, s.DSH, Math.ceil(Math.hypot(s.DSH.x - q.x, s.DSH.y - q.y) / 10))); }
    else if (i % 6 === 0) { if (pl < 5) { tap(m, s.spots[pl]); pl++; } else { tap(m, P(du % 2 ? 80 : -80, du > 1 ? 60 : -60)); du++; } } }; },
  dish_roe_risotto: () => { const f = finger(); let down = false, a = 0; return (m, t, i, s) => { if (f.busy()) return f.step(m);
    if (s.st === "toast" || s.st === "milk") { if (s.st === "toast" && s.tr >= 0.82) { tap(m, P(260, -150)); down = false; return; } if (s.st === "milk" && s.wet < 0.4 && i % 5 === 0) { tap(m, P(260, -150)); down = false; return; } if (!down) { m.press(P(150, 0)); down = true; } a += 0.3; m.move(P(Math.cos(a) * 150, Math.sin(a) * 110)); }
    else { if (down) { m.up(P(0, 0)); down = false; } const at = Math.sin(s.wp); if (at < -0.8 && s.lastDir !== -1) f.go(["d", P(0, 0)], ["u", P(0, -100)]); else if (at > 0.8 && s.lastDir !== 1) f.go(["d", P(0, 0)], ["u", P(0, 100)]); } }; },
  dish_drop_jelly: () => { const f = finger(); let down = false, phase = 0; return (m, t, i, s) => { if (f.busy()) return f.step(m);
    if (s.st === "fan") { const d = s.D.find(q => !q.c); if (!d) return; const cx = d.x - 70, cy = d.y; if (!down) { m.press({ x: cx, y: cy }); down = true; } m.move({ x: cx + Math.sin(t * 12) * 40, y: cy }); }
    else if (s.st === "layer") { if (down && phase === 0 && s.lay === 0 && s.lvl < 0.05 && !this.p) { m.up(P(0, 0)); down = false; } if (s.lay === 0) { if (!down) { m.press(P(0, 0)); down = true; } else if (s.lvl >= 0.45) { m.up(P(0, 0)); down = false; } } else { if (!down && s.wob < 0.4) { m.press(P(0, 0)); down = true; } else if (down && s.lvl >= 0.9) { m.up(P(0, 0)); down = false; } } }
    else { if (down) { m.up(P(0, 0)); down = false; } const q = s.PT.find(z => !z.done); if (q && i % 3 === 0) f.go(["d", q], ["u", q]); } }; },
  dish_drop_gangjeong: () => { const f = finger(); let hold = false; return (m, t, i, s) => { if (f.busy()) return f.step(m);
    if (s.st === "batter") { if (!s.held) f.go(["d", s.BW], ["m", { x: s.BW.x, y: s.BW.y - 80 }], ["m", { x: s.BW.x, y: s.BW.y - 150 }]); else if (s.held.snap >= 0.1) f.go(["m", { x: s.OIL.x, y: s.OIL.y - 80 }], ["u", s.OIL]); }
    else if (s.st === "lasso") { const q = s.P.find(z => !z.out && z.k > 0.82 && z.k < 1.0); if (q) { const o = [["d", { x: q.x + 55, y: q.y }]]; for (let k = 1; k <= 14; k++) o.push(["m", { x: q.x + Math.cos(k / 14 * TAU) * 55, y: q.y + Math.sin(k / 14 * TAU) * 55 }]); o.push(["u", { x: q.x + 55, y: q.y }]); f.go(...o); } }
    else if (!s.added) { if (s.sauce >= 0.7) tap(m, P(0, 0)); } else f.go(["d", P(0, 0)], ["m", P(0, -50)], ["u", P(0, -100)]); }; },
};
// 아무 데나 막 누르는 봇: 멈추거나 오류가 나지 않는지만
const MASH = () => { let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; let down = false; return (m, t, i) => { const p = P((rnd() - 0.5) * 560, (rnd() - 0.5) * 440); if (!down && rnd() < 0.3) { m.press(p); down = true; } else if (down && rnd() < 0.25) { m.up(p); down = false; } else if (down) m.move && m.move(p); }; };
const D = GB.data;
console.log("잘하는 봇 (점수 · 걸린 초)");
D.NEW094.forEach(id => { const r = run(id, GOOD[id]); ok(r.m.done && !r.errs && r.d && r.m.q0 >= 0.8 && r.secs < 60, D.DISH[id].name + ": " + (r.m.done ? r.m.res + " " + (r.m.q0 || 0).toFixed(2) + " · " + r.secs.toFixed(1) + "초" : "안 끝남 " + (r.m.hint && r.m.hint())) + (r.errs ? " 오류 " + r.errs : "")); });
console.log("막 누르는 봇 (오류 없이 돌아가는지)");
D.NEW094.forEach(id => { const r = run(id, MASH, 90); ok(!r.errs, D.DISH[id].name + ": 오류 없음 " + (r.m.done ? "(끝남 " + (r.m.q0 || 0).toFixed(2) + ")" : "(" + (r.m.hint && r.m.hint()) + ")")); });
console.log(fails ? "실패 " + fails : "모두 통과"); process.exit(fails ? 1 : 0);
