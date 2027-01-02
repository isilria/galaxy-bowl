// 새 규칙(js/battle2/next.js)과 예전 규칙 견주기. node tests/next-sim.js [판 수] [원정지 번호부터] [까지] [세기,들] [kite]
//   NX=0 예전 규칙 · LV=1,3,5,7 · PARTY=owner,nari,rock · GEAR=owner:beam_whip · SHOE=shoe_comet · SAME=1 씨앗을 고정해 한 줄 지문만 (예전 규칙이 그대로인지)
//   ROOT=다른 폴더 · T=조절 JSON (N 의 값을 바꿔 보기) · kite = 치고 나서 남은 행동력으로 물러나기
const fs = require("fs"), path = require("path"), root = process.env.ROOT || path.join(__dirname, "..", ".."), E = process.env; global.window = global; global.GB = {};
["js/battle/data.js", "js/battle/wear.js", "js/battle2/data.js", "js/battle2/dex.js", "js/battle2/next.js", "js/battle2/rules.js", "js/battle2/plan.js", "js/chapter/fight2.js", "js/chapter/more-fight.js", "js/chapter/boss1.js"].filter(f => fs.existsSync(path.join(root, f))).forEach(f => (0, eval)(fs.readFileSync(path.join(root, f), "utf8")));

const EVC = {}; (function () { const R0 = GB.rules2; ["endTurn", "aiStep", "aiRun", "move"].forEach(k => { const f = R0[k]; if (!f) return; R0[k] = function () { const r = f.apply(this, arguments); const L = Array.isArray(r) ? r : r && Array.isArray(r.ev) ? r.ev : []; L.forEach(e => { if (e && /^(dig|goo|fog|breath|grab)$/.test(e.t)) EVC[e.t + (e.ink ? "(먹물)" : "")] = (EVC[e.t + (e.ink ? "(먹물)" : "")] || 0) + 1; if (e && e.t === "text" && /따끔/.test(e.text)) EVC.thorn = (EVC.thorn || 0) + 1; }); return r; }; }); })();
process.on("exit", () => { if (process.env.EVC) console.log("특수 사건", JSON.stringify(EVC)); });
const R = GB.rules2, M = GB.b2data, P = GB.b2plan, A = process.argv, N = +A[2] || 20, TS = (A[5] || "1,2,3,4").split(",").map(Number), KITE = A[6] === "kite", nx = E.NX !== "0", LV = (E.LV || "1,3,5,7").split(",").map(Number), KEYS = (E.PARTY || "owner,nari,rock").split(",");
if (E.T) { const t = JSON.parse(E.T); Object.keys(t).forEach(k => { if (typeof t[k] === "object" && !Array.isArray(t[k])) Object.assign(GB.b2next[k], t[k]); else GB.b2next[k] = t[k]; }); }
const GR = Object.fromEntries((E.GEAR || "").split(",").filter(Boolean).map(q => q.split(":").map((v, i) => i ? "gear_" + v : v)));
let hash = 7; const H = s => { for (let i = 0; i < s.length; i++) hash = (hash * 31 + s.charCodeAt(i)) | 0; };
const tot = { win: 0, turns: 0, ko: 0, lost: 0, loot: 0, xp: 0, first: 0, n: 0 };
for (const ar of P.LIST.slice(+A[3] || 0, +A[4] || 5)) for (const t of TS) {
  const c = { win: 0, turns: 0, ko: 0, lost: 0, loot: 0, xp: 0, first: 0, n: 0 };
  for (let i = 0; i < N; i++) {
    const maps = M.MAP.filter(m => m.theme === ar), lv = LV[(t - 1) % LV.length], seed = i * 91 + t; if (E.SAME || E.SEED) R._rng(R.seeded(seed * 7 + 3));
    const S = R.create({ map: maps[i % maps.length], week: t, seed, flip: i % 4 > 1, nx, tune: P.tune(ar, t, KEYS.length), party: KEYS.map(k => ({ key: k, rec: { gear: Object.assign({}, GR[k] ? { w: { id: GR[k], lv: 0 } } : {}, E.SHOE ? { s: { id: "gear_" + E.SHOE, lv: 0 } } : {}), lv, traits: lv >= 3 ? { 3: "war", 6: "war" } : {} } })) });
    S.greed = 1; let g = 0;
    while (!S.over && S.turn < 60 && g++ < 900) {
      const calm = R.quiet(S), st = R.aiStep(S); let ev = [];
      if (st) { ev = R.aiRun(S, st); if (calm && ev.some(e => e.t === "hit" && !S.units.find(u => u.uid === e.a).side)) c.first++; }
      else {
        if (KITE && !R.quiet(S)) R.alive(S, 0).forEach(u => {      // 물러나기: 다가올 수 있는 몬스터가 제일 적은 칸으로
          if (u.sleep || R.stepsLeft(S, u) < 1) return; const r = R.reach(S, u, R.stepsLeft(S, u)), foes = R.alive(S, 1).filter(m => m.awake); if (!foes.length) return; let b = null;
          Object.keys(r).forEach(k => { if (r[k].noStop && r[k].d) return; const p = R.un(k), v = foes.reduce((s, m) => s + (R.dist(m, p) <= R.mvOf(m) + m.rng ? m.atk : 0) - Math.min(8, R.dist(m, p)) * 0.05, 0) + r[k].d * 0.001; if (!b || v < b.v) b = { v, k }; });
          if (b && r[b.k].d) { const q = R.un(b.k); R.move(S, u, q.x, q.y); } });
        ev = R.endTurn(S);
      }
      if (E.SAME) H(JSON.stringify(ev));
    }
    c.n++; if (S.over === "win") { c.win++; c.turns += S.turn; } c.ko += S.ko; c.loot += S.loot.length; c.xp += S.xp; c.lost += S.lost / S.units.filter(u => !u.side).reduce((q, u) => q + u.max, 0);
  }
  Object.keys(c).forEach(k => tot[k] += c[k]); if (!E.SAME && !E.BRIEF) line(ar + " 세기 " + t, c);
}
function line(name, c) { console.log(name.padEnd(12), "성공", (c.win / c.n).toFixed(2), "차례", (c.turns / Math.max(1, c.win)).toFixed(1), "쓰러짐", (c.ko / c.n).toFixed(2), "잃은 체력", (c.lost / c.n * 100).toFixed(0) + "%", "재료", (c.loot / c.n).toFixed(1), "경험치", (c.xp / c.n).toFixed(0), "기습", (c.first / c.n).toFixed(1)); }
if (E.SAME) console.log("지문", hash); else line(E.NAME || "모두", tot);
