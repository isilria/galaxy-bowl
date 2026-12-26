// 캠핑에서 만들 수 있는 요리를 캠핑 그림으로 봇이 끝까지 만들어요 (원정지 다섯 곳을 돌아가며). node tests/camp/dishes.js [사진 폴더]
const path = require("path"), env = require("../evening/env.js"), bot = require("../cook-score/bot.js");
(async () => {
  const T = await env(process.env.ROOT || path.join(__dirname, "..", ".."), { w: 932, h: 430 }), GB = T.GB; T.step(400); await T.load(4);
  const P = bot(T, null, "perfect"), areas = ["pipes", "field", "sea", "desert", "peak"], list = Object.keys(GB.cookRecipes.dishes).filter(d => GB.camp.campable(d) && d !== "camp_coffee");
  console.log("캠핑 요리", list.length, list.map(d => GB.data.DISH[d].name).join(", "));
  let i = 0; for (const d of list) { GB.ui.closeAll(); GB.go("cook", { dish: d, camp: { area: areas[i++ % 5], n: 3, what: "food" } }); T.step(600); const st = await P.play(); const s2 = GB.scenes.cook._st(); console.log(s2.finished ? "  ok  " : "  못 끝냄", d.slice(5).padEnd(18), "별", s2.sc, s2.results.join(",")); if (process.argv[2]) T.shot(path.join(process.argv[2], d + ".png")); }
  const off = Object.keys(GB.cookRecipes.dishes).filter(d => !GB.camp.campable(d)); console.log("캠핑에서 빠지는 요리", off.map(d => (GB.data.DISH[d] || {}).name || d).join(", "));
  if (T.errs.length) console.log("오류", String(T.errs[0]).slice(0, 400)); process.exit(T.errs.length ? 1 : 0);
})();
