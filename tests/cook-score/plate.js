// 한 번 보인 접시가 나중에 다른 그릇으로 바뀌거나(솜사탕은 기계에서 접시로 옮기는 게 맞아요), 나왔다가 내려간 뒤 다시 나오지 않는지. 넣어 두는 오븐에 부채질 안내가 안 뜨는지
// node tests/cook-score/plate.js [시작-끝]   ROOT=예전 소스, PARK=1 이면 동작마다 다른 화면에 다녀와요. 요리마다 봇이 끝까지 만들어요
const path = require("path"), env = require("../evening/env.js"), bot = require("./bot.js");
(async () => {
  const T = await env(process.env.ROOT || path.join(__dirname, "..", ".."), { w: 932, h: 430 }), GB = T.GB, [a, b] = (process.argv[2] || "0-99").split("-").map(Number); T.step(400); await T.load(4);
  const P = bot(T, null, "perfect"), step0 = T.step; let last = null, log = [], top = 0, low = null;
  T.step = ms => { for (let t = 0; t < ms; t += 50) { step0(Math.min(50, ms - t)); const st = GB.current === GB.scenes.cook && GB.scenes.cook._st(); if (!st || st.finished) { last = null; top = 0; low = null; continue; }
    const X = st.X, p = X.b.plate.type, pk = X.b.pk, see = pk > 0.05, nm = st.steps[st.i].name; if (see && last && last !== p) log.push(nm + ": " + last + " > " + p); if (see) last = p;
    if (pk > 0.6) { if (low) log.push("접시가 " + low + "에서 내려갔다가 " + nm + "에서 다시 나옴"); top = 1; low = null; } else if (top && pk < 0.4 && !low) low = nm;
    if (X.m.kind === "oven" && X.m.o && X.m.o.later && X.m.st !== "in" && /부채질/.test(X.m.hint()) && !log.includes("부채질 안내")) log.push("부채질 안내"); } };
  for (const d of Object.keys(GB.cookRecipes.dishes).slice(a, b)) { log = []; last = null; top = 0; low = null; GB.ui.closeAll(); GB.go("cook", { dish: d }); T.step(600); const st = await P.play(); console.log(log.length ? "  바뀜" : "  ok  ", d.slice(5).padEnd(18), "별", st && st.sc || GB.scenes.cook._st().sc, log.join(" / ")); }
  if (T.errs.length) console.log("오류", String(T.errs[0]).slice(0, 300)); process.exit(T.errs.length ? 1 : 0);
})();
