// 요리마다 주문이 얼마나 나오나: node tests/orders/mix.js 일차 횟수 [입간판 요리]   ROOT=예전 소스 폴더로 견줌. 저녁 영업을 통째로 돌려요
const path = require("path"), env = require("../evening/env.js");
(async () => {
  const day = +process.argv[2] || 14, N = +process.argv[3] || 40, sign = process.argv[4], T = await env(process.env.ROOT || path.join(__dirname, "..", ".."), { w: 951, h: 669 }), GB = T.GB, S = GB.scenes.shop, C = {}, M = { n: 0, taste: 0, price: 0, sales: 0, angry: 0, none: 0, served: 0 };
  const seen = new Set();
  for (let i = 0; i < N; i++) {
    if (S._debug.rt()) S._debug.rt().day = -1; GB.go("title"); GB.state.startAt(day); const s = GB.state.get(); Object.keys(GB.data.ING).forEach(k => { if (k !== "ing_king_crab") { s.stock[k] = 40; s.seen[k] = true; } }); s.signTest = 1; if (sign) s.sign = "dish_" + sign;
    GB.go("shop"); T.step(300); GB.ui.closeAll(); S._debug.open(); const rt = S._debug.rt(); let g = 0;
    while (rt.phase === "open" && g++ < 9000) { GB.shopApi.tick(.05); rt.tickets.forEach(t => { if (seen.has(t)) return; seen.add(t); if (t.dish.kit) return; C[t.dish.id] = (C[t.dish.id] || 0) + 1; M.n++; M.taste += t.taste; M.price += t.price; }); if (g % 200 === 0) { GB.ui.closeAll(); await 0; } }
    M.sales += s.today.sales + s.today.tips; M.served += s.today.served; M.none += s.today.noFood;
  }
  const early = ["star_riceball", "float_friedrice", "tube_soup", "zero_g_omelet", "nebula_toast", "station_set"], e = early.reduce((a, k) => a + (C["dish_" + k] || 0), 0);
  console.log(day + "일차 ×" + N, sign ? "입간판 " + sign : "입간판 그대로", "주문", (M.n / N).toFixed(1), "| 초반 여섯", Math.round(100 * e / M.n) + "%", "| 입맛", (M.taste / M.n).toFixed(2), "| 값", (M.price / M.n).toFixed(0), "| 매출", Math.round(M.sales / N), "| 손님", (M.served / N).toFixed(1), "| 못 고름", (M.none / N).toFixed(1));
  console.log("   " + Object.keys(GB.data.DISH).filter(k => GB.state.menu().some(m => m.dish === k) && !GB.data.DISH[k].kit).map(k => k.slice(5) + " " + (100 * (C[k] || 0) / M.n).toFixed(1)).join(" · ")); if (T.errs.length) console.log("오류", String(T.errs[0]).slice(0, 300)); process.exit();
})();
