// 한 번 보인 접시가 나중에 다른 그릇으로 바뀌지 않는지(솜사탕은 기계에서 접시로 옮기는 게 맞아요): node tests/cook-score/plate.js [시작-끝]   ROOT=예전 소스. 요리마다 봇이 끝까지 만들어요
const path = require("path"), env = require("../evening/env.js"), bot = require("./bot.js");
(async () => {
  const T = await env(process.env.ROOT || path.join(__dirname, "..", ".."), { w: 932, h: 430 }), GB = T.GB, [a, b] = (process.argv[2] || "0-21").split("-").map(Number); T.step(400); await T.load(4);
  const P = bot(T, null, "perfect"), step0 = T.step; let last = null, log = [];
  T.step = ms => { for (let t = 0; t < ms; t += 50) { step0(Math.min(50, ms - t)); const st = GB.current === GB.scenes.cook && GB.scenes.cook._st(); if (!st || st.finished) { last = null; continue; } const p = st.X.b.plate.type, see = st.X.b.pk > 0.05; if (see && last && last !== p) log.push(st.steps[st.i].name + ": " + last + " > " + p); if (see) last = p; } };
  for (const d of Object.keys(GB.cookRecipes.dishes).slice(a, b)) { log = []; last = null; GB.ui.closeAll(); GB.go("cook", { dish: d }); T.step(600); const st = await P.play(); console.log(log.length ? "  바뀜" : "  ok  ", d.slice(5).padEnd(18), "별", st && st.sc || GB.scenes.cook._st().sc, log.join(" / ")); }
  if (T.errs.length) console.log("오류", String(T.errs[0]).slice(0, 300)); process.exit();
})();
