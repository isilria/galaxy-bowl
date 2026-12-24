// 전투 시험판 규칙 점검: 맵이 다 이어지는지, 예고 = 실제, 자동 전투로 차례 수와 난이도. 쓰는 법: node tests/battle2-sim.js [판 수] [욕심: 발자국을 몇 번까지 견디나] [맵 번호부터] [까지]
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."); global.window = global; global.GB = {};
["js/battle/data.js", "js/battle/wear.js", "js/battle2/data.js", "js/battle2/dex.js", "js/battle2/next.js", "js/battle2/rules.js"].filter(f => fs.existsSync(path.join(root, f))).forEach(f => (0, eval)(fs.readFileSync(path.join(root, f), "utf8")));
const R = GB.rules2, M = GB.b2data, N = +process.argv[2] || 60, LV = process.env.LV ? Array(4).fill(+process.env.LV) : [1, 3, 5, 7], used = {}, KEYS = (process.env.PARTY || "owner,nari,rock").split(",");
const party = (n, w) => KEYS.slice(0, n).map(k => ({ key: k, rec: { lv: LV[w - 1], traits: w > 1 ? { 3: "war", 6: "war" } : {} } }));
// 1. 맵 이어짐
for (const m of M.MAP) for (const flip of [false, true]) {
  const S = R.create({ map: m, party: party(3, 1), week: 1, seed: 5, flip }), F = R.field(S, [S.units[0]]); let bad = [];
  for (let x = 0; x < S.W; x++) for (let y = 0; y < S.H; y++) { const k = R.key(x, y); if (!S.cover[k] && S.ter[k] !== "deep" && !(k in F)) bad.push(k); }
  const g = Object.keys(S.gath).filter(k => !R.DIRS.concat([[0, 0]]).some(d => { const p = { x: R.un(k).x + d[0], y: R.un(k).y + d[1] }; return R.key(p.x, p.y) in F && Math.abs(R.ht(S, p) - R.ht(S, R.un(k))) <= 1; }));
  if (bad.length || g.length) console.log("끊김", m.id, flip, bad, "채집 못 함", g);
}
// 2·3. 자동으로 여러 판
const out = [], T0 = Date.now(); let same = 0, diff = 0, errs = 0;
const GREED = process.argv[3] == null ? 1 : +process.argv[3], MS = M.MAP.slice(+process.argv[4] || 0, +process.argv[5] || 6);
for (const m of MS) for (let w = 1; w <= 4; w++) for (const n of [2, 3]) {
  let stg = 0, boom = 0, left0 = 0, win = 0, turns = 0, ko = 0, lost = 0, pick = 0, loot = 0, max = 0;
  for (let i = 0; i < N; i++) {
    const S = R.create({ map: m, party: party(n, w), week: w, seed: i * 77 + w, flip: i % 2 === 1, nx: process.env.NX === "1" }); S.greed = GREED; let guard = 0;
    while (!S.over && S.turn < 60 && guard++ < 900) {
      const st = R.aiStep(S); if (st) { const ev = R.aiRun(S, st); boom += ev.filter(e => e.t === "boom").length; ev.forEach(e => { if (e.t === "magic" || e.t === "skill") used[e.id] = (used[e.id] || 0) + 1; }); continue; }
      const C = R.clone(S), pre = R.intents(C), at0 = {}; S.units.forEach(u => at0[u.uid] = [u.x, u.y, u.hp]);
      const ev = R.endTurn(S); const wasAsleep = {};
      // 예고 = 실제 (예고된 몬스터가 갈 자리와 때릴 사람). 앞 몬스터가 누굴 쓰러뜨리면 뒤는 달라질 수 있어서 거기까지만
      let stop = false; for (const p of pre) { if (stop) break; const hit = ev.find(e => e.t === "hit" && e.a === p.uid), mv = ev.filter(e => e.t === "move" && e.u === p.uid).pop(); const to = mv && mv.path.length ? mv.path[mv.path.length - 1] : { x: at0[p.uid][0], y: at0[p.uid][1] };
        const shot = ev.some(e => e.t === "hit" && e.over && e.u === p.uid); if (shot) { stop = true; break; }
        const ok = to.x === p.to.x && to.y === p.to.y && (p.act !== "atk" || hit && hit.u === p.target); ok ? same++ : (diff++, errs < 5 && (errs++, console.log("다름", m.id, w, S.turn, JSON.stringify(p), JSON.stringify(to), JSON.stringify(ev.slice(0, ev.findIndex(e => e.u === p.uid) + 3))))); if (ev.some(e => e.t === "ko")) stop = true; }
    }
    if (S.over === "win") { win++; turns += S.turn; } ko += S.ko; max = Math.max(max, S.turn); lost += S.lost / S.units.filter(u => !u.side).reduce((s, u) => s + u.max, 0); pick += S.picked; loot += S.loot.length; stg += S.stage; if (S.over !== "win" && S.over !== "lose") left0++;
  }
  out.push([m.id, w + "주", n + "명", "성공 " + (win / N).toFixed(2), "차례 " + (turns / Math.max(1, win)).toFixed(1), "최대 " + max, "쓰러짐 " + (ko / N).toFixed(2), "잃은 체력 " + (lost / N * 100).toFixed(0) + "%", "캔 것 " + (pick / N).toFixed(1), "재료 " + (loot / N).toFixed(1), "발자국 " + (stg / N).toFixed(1), "통 " + (boom / N).toFixed(1), left0 ? "안 끝남 " + left0 : ""].join("  "));
}
console.log(out.join("\n")); console.log("쓴 것", JSON.stringify(used)); console.log("예고=실제", same, "다름", diff, "걸린 시간", ((Date.now() - T0) / 1000).toFixed(1) + "초");
