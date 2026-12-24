// 여러 날을 진짜 영업 코드로 돌려서 재료가 언제 떨어지나, 배달을 시키면 이어지나 (브라우저 없이 노드만)
// 쓰기: node tests/cargo/days.js <방법> [판수] [날수] [가게 1~3]
//   방법: none 시장 안 감 · trip 날마다 원정만 · boss 날마다 '지점장 말대로 사기' · mix 하루 시장 하루 원정
//         뒤에 +배달 을 붙이면 문 열기 전과 영업 중 모자랄 때 '지점장 말대로 담기'로 배달 (예: none+배달)
const path = require("path"), root = process.env.ROOT || path.join(__dirname, "..", "..");
function run(how, seed, days, stage) {
  const w = require("../chapter/node-env")(root, seed), GB = w.GB, D = GB.data, st = GB.state, [mode, dl] = how.split("+"); st.reset(); let s = st.get(); const out = [];
  if (stage > 1) { s.day = stage > 2 ? 18 : 10; s.shopStage = stage; s.cash = stage > 2 ? 1500 : 800; s.repaid = 400; GB.crew.hire("nari"); if (stage > 2) { s.cold = 1; GB.crew.hire("rock"); } Object.keys(s.stock).forEach(k => s.stock[k] *= 2); Object.keys(s.rep).forEach(k => s.rep[k] = 65); }
  for (let i = 0; i < days; i++) {
    s = st.get(); st.newlyKnown(); const f = GB.forecast();
    if (mode === "trip" || mode === "mix" && i % 2) { const ids = ["ing_pipe_moss", "ing_spore_mushroom", "ing_rust_snail", "ing_pipe_rat_meat"]; for (let j = 0; j < 11; j++) st.addStock(ids[Math.floor(w.Math.random() * 4)], 1, 2); }
    if (mode === "boss" || mode === "mix" && !(i % 2)) { const q = st.shopping(f.expect); if (s.cash >= q.cost) { q.items.forEach(x => st.addStock(x.id, x.n)); st.addCash(-q.cost); s.today.ingredient += q.cost; } }
    GB.scenes.shop.enter({}); let orders = 0, paid = 0;
    const call = () => { const a = GB.pantry.advice().shop, c = Object.assign({}, a.buy); while (GB.cargo.price(c).total > s.cash) { const k = Object.keys(c)[0]; if (!k) return; if (--c[k] <= 0) delete c[k]; } const p = GB.cargo.order(c); if (p) { orders++; paid += p.total; } };
    if (dl) { call(); for (let k = 0; k < 40; k++) GB.scenes.shop.update(0.1); }      // 주문하고 4초쯤 뒤에 문을 열어요 (트럭은 아직 오는 중)
    const have = st.plates(); GB.scenes.shop._debug.open(); const rt = GB.scenes.shop._debug.rt(); let n = 0, dry = 0, wait = 0;
    const can = () => st.menu().some(m => !D.DISH[m.dish].kit && st.servings(D.DISH[m.dish]) > 0);
    while (rt.phase === "open" && n++ < 9000) { GB.shopApi.tick(0.1); if (rt.t < 175 && !can()) dry++; wait = Math.max(wait, rt.guests.filter(g => g.truck && g.state === "reading").length); if (dl && n % 20 === 0 && rt.t < 165 && !GB.cargo.busy() && (!can() || Object.keys(rt.soldOutSeen).length > 1)) call(); }
    const T = s.today; GB.scenes.settle.enter(); out.push({ day: s.day, exp: f.expect, have, dry: dry / 10, ent: T.entered, served: T.served, noFood: T.noFood, angry: T.angry, orders, paid, wait, late: T.shipLate ? 1 : 0, cash: Math.round(s.cash) }); if (s.failed) { s.failed = false; } if (s.ship) throw new Error("남은 배달"); st.newDay();
  }
  return out;
}
const [how = "none+배달", N = "6", days = "6", stage = "1"] = process.argv.slice(2), all = []; for (let i = 0; i < +N; i++) all.push(run(how, 100 + i * 13, +days, +stage));
const av = (d, k) => Math.round(all.reduce((a, r) => a + r[d][k], 0) / all.length * 10) / 10, NM = { exp: "손님 어림", have: "문 열 때 접시", ent: "들어온 손님", served: "먹고 간", noFood: "먹을 게 없어 감", angry: "화나서 감", dry: "재료 0인 초", orders: "배달 횟수", paid: "배달 값", wait: "트럭 기다린 손님(최대)", late: "문 닫고 온 배달", cash: "남은 돈" };
console.log("== " + how + ", 가게 " + stage + ", " + N + "판 평균"); for (let d = 0; d < +days; d++) console.log(all[0][d].day + "일", Object.keys(NM).map(k => NM[k] + " " + av(d, k)).join(" · "));
