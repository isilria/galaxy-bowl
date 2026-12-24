// 본편 원정 난이도: node tests/trip-sim.js [판 수] [원정지 번호부터] [까지] [mg: 마법 1 / 무기만 0] [세기,들] [조절 JSON]
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."); global.window = global; global.GB = {};
["js/battle/data.js", "js/battle/wear.js", "js/battle2/data.js", "js/battle2/dex.js", "js/battle2/next.js", "js/battle2/rules.js"].filter(f => fs.existsSync(path.join(root, f))).forEach(f => (0, eval)(fs.readFileSync(path.join(root, f), "utf8")));
let P = null; const pf = path.join(root, "js/battle2/plan.js"); if (fs.existsSync(pf)) { (0, eval)(fs.readFileSync(pf, "utf8")); P = GB.b2plan; }
const R = GB.rules2, M = GB.b2data, N = +process.argv[2] || 20, A = +process.argv[3] || 0, Z = +process.argv[4] || 5, MG = process.argv[5] !== "0", TS = (process.argv[6] || "1,2,3,4").split(",").map(Number), LV = (process.env.LV || "1,3,5,7").split(",").map(Number), KEYS = (process.env.PARTY || "owner,nari,rock").split(","), GREED = +(process.env.GREED || 1);
const GR = Object.fromEntries((process.env.GEAR || "").split(",").filter(Boolean).map(q => q.split(":").map((v, i) => i ? "gear_" + v : v)));      // GEAR=owner:beam_whip,nari:sniper_rifle
let SC = 0, DD = 0;
const X = process.argv[7] ? JSON.parse(process.argv[7]) : {};
const AR = P ? P.LIST.slice(A, Z) : ["pipes", "field", "sea", "desert", "peak"].slice(A, Z);
for (const ar of AR) for (const t of TS) {
  let win = 0, turns = 0, ko = 0, loot = 0, pick = 0, xp = 0, lost = 0, s3 = 0, gold = 0; const PR = { ing_pipe_moss: 4, ing_spore_mushroom: 6, ing_rust_snail: 7, ing_pipe_rat_meat: 9, ing_gravel_potato: 4, ing_mineral_salt: 5, ing_lava_pepper: 6, ing_meteor_crab: 12, ing_nebula_honey: 12, ing_crystal_fruit: 14, ing_ice_crystal: 5 }, sum = {};
  for (let i = 0; i < N; i++) {
    const maps = M.MAP.filter(m => m.theme === ar), map = maps[i % maps.length], o = { map, party: KEYS.map(k => ({ key: k, rec: { gear: GR[k] ? { w: { id: GR[k], lv: 0 } } : {}, lv: LV[t - 1], traits: LV[t - 1] >= 3 ? { 3: "war", 6: "war" } : {} } })), week: t, seed: i * 91 + t, flip: i % 4 > 1 };
    o.tune = Object.assign(P ? P.tune(ar, t, KEYS.length) : { one: 1, node: 2 }, X); const S = R.create(o); S.greed = GREED; if (!MG) S.units.forEach(u => { if (!u.side) u.magics = []; }); let g = 0;
    while (!S.over && S.turn < 60 && g++ < 900) { const st = R.aiStep(S); const ev = st ? R.aiRun(S, st) : R.endTurn(S); ev.forEach(e => { if (e.t === 'scar') { SC++; if (e.dead) DD++; } }); }
    if (S.over === "win") { win++; turns += S.turn; } ko += S.ko; loot += S.loot.length; pick += S.picked; xp += S.xp; lost += S.lost / S.units.filter(u => !u.side).reduce((q, u) => q + u.max, 0); S.loot.forEach(l => sum[l.id.slice(4)] = (sum[l.id.slice(4)] || 0) + 1 / N); gold += S.loot.map(l => PR[l.id] * [0, .8, 1, 1.3][l.star]).sort((a, b) => b - a).slice(0, 12).reduce((a, b) => a + b, 0) - (P ? P.AREA[ar].fuel : 0); s3 += S.loot.filter(l => l.star === 3).length;
  }
  console.log(ar.padEnd(7), "세기", t, "레벨", LV[t - 1], MG ? "마법" : "무기만", "성공", (win / N).toFixed(2), "차례", (turns / Math.max(1, win)).toFixed(1), "KO", (ko / N).toFixed(2), "잃은체력", (lost / N * 100).toFixed(0) + "%", "재료", (loot / N).toFixed(1), "딴것", (pick / N).toFixed(1), "★3", (s3 / N).toFixed(1), "경험치", (xp / N).toFixed(0), "값", (gold / N).toFixed(0), process.env.SUM ? Object.entries(sum).map(([k, v]) => k + " " + v.toFixed(1)).join(" ") : "");
}
if (process.env.GEAR) console.log(process.env.GEAR, '빗나간 총알이 맞힌 열매', SC, '못 따게 된 것', DD);
