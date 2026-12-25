// 밤 실험 손동작: 재료 짝과 조리법마다 나오는 짧은 차례를 손가락 봇이 끝까지. NODE_PATH=… node tests/research/cook.js [몇 번째부터] [몇 개씩 건너] [그림 폴더]
const root = require("path").join(__dirname, "../.."), env = require(root + "/tests/auto/env.js"), bot = require(root + "/tests/cook-score/bot.js"), fs = require("fs"); const [, , from = 0, skip = 1, dir] = process.argv;
(async () => {
  const T = await env(root, { w: 951, h: 669, fake: !dir, ms: 1000 / 60 }), G = T.GB, X = G.research; await T.load(20); G.state.startAt(16); const s = G.state.get(); s.cold = 1; s.reg = {};
  const ids = Object.keys(G.data.ING).filter(k => !G.data.ING[k].late), seen = {}, L = []; ids.forEach(i => { s.stock[i] = 9; });
  for (const m of Object.keys(X.METHOD)) for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) for (let c = b; c < ids.length; c++) { const q = c === b ? [ids[a], ids[b]] : [ids[a], ids[b], ids[c]], k = m + X.steps(q, m).map(z => z[0] + (z[2].ing || z[2].k || "") + (z[2].add || []).map(w => w.k || w).join()).join("|"); if (!seen[k]) { seen[k] = 1; L.push([q, m]); } }
  const B = bot(T, null, "perfect"); const my = L.filter((q, i) => i % +skip === +from), bad = []; let n = 0, t0 = Date.now(), sc = {};
  for (const [q, m] of my) {
    s.day = 16; s.today.lab = null; s.today.late = null; q.forEach(i => { s.stock[i] = 9; }); if (!X.begin(q, m)) { bad.push(["시작 못 함", q, m]); continue; } T.errs.length = 0; G.stage.errs.length = 0;
    G.go("cook", { research: true }); T.step(500); if (dir) await T.load(8); await B.play(); T.step(200);

    if (s.today.lab.st !== "taste") { const st = G.scenes.cook._st(); bad.push(["못 마침 " + (st && st.X.m.kind + " " + st.i), q.join("+"), m]); } else sc[s.today.lab.sc] = (sc[s.today.lab.sc] || 0) + 1;
    if (T.errs.length || G.stage.errs.length) bad.push(["오류 " + (T.errs[0] && T.errs[0].stack || T.errs[0] || G.stage.errs[0]).slice(0, 200), q.join("+"), m]);
    if (dir) { T.step(300); T.shot(dir + "/" + m + "_" + q.map(z => z.slice(4)).join("-") + ".png"); } n++; if ((Date.now() - t0) / 1000 > 50) { console.log("시간 끝"); break; }
  }
  console.log("차례 종류", L.length, "이번에", n + "/" + my.length, "별", JSON.stringify(sc), bad.length ? "문제 " + JSON.stringify(bad.slice(0, 6), null, 0) : "모두 끝까지"); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.log("실패", e.stack.slice(0, 600)); process.exit(1); });
