// 시장 장바구니 (0.8.53): 상자 누르면 담기만, +/−, 지점장 추천은 담기만, [구매하기]로 한 번에. 원두는 한 봉지 ₵6 = 12잔. 가방 넓히기 2칸씩 24칸. node tests/market/cart.js
const path = require("path"), root = process.env.ROOT || path.join(__dirname, "..", ".."), w = require("../chapter/node-env")(root, 3), GB = w.GB;
let bad = 0; const ok = (n, v, x) => { console.log((v ? "✓ " : "✗ ") + n, x === undefined ? "" : JSON.stringify(x)); if (!v) bad++; };
GB.state.reset(); const s = GB.state.get(), M = GB.scenes.market; s.cash = 500; s.day = 3; M.enter();
const rice0 = s.stock.ing_star_rice || 0;
M.tap.call(Object.assign(M, { cellAt: () => ({ g: { id: "ing_star_rice" } }) }), 0, 0); M.put("ing_star_rice", 1);
ok("상자 누르면 담기만 (돈·재고 그대로)", s.cash === 500 && (s.stock.ing_star_rice || 0) === rice0 && M.cart.ing_star_rice === 2, M.cart);
M.put("ing_star_rice", -1); ok("− 로 빼기", M.cart.ing_star_rice === 1); M.put("ing_star_rice", -1); ok("0 이면 장바구니에서 사라짐", !("ing_star_rice" in M.cart));
M.put("ing_star_bean", 1); M.put("ing_meat", 2); ok("합계", M.cartCost() === 6 + 16, M.cartCost());
M.checkout(); ok("구매: 원두 한 봉지에 12잔, 고기 2개, 돈 −22", (s.stock.ing_star_bean || 0) === 12 && s.cash === 478 && !Object.keys(M.cart).length, { bean: s.stock.ing_star_bean, cash: s.cash });
s.cash = 5; M.put("ing_meat", 1); M.checkout(); ok("돈이 모자라면 안 사요", s.cash === 5 && M.cart.ing_meat === 1); M.cart = {};
s.cash = 999; s.stock = {}; M.panel(); const sh = GB.state.shopping(GB.forecast ? GB.forecast().expect : 8); sh.items.forEach(i => { M.cart[i.id] = Math.max(M.cart[i.id] || 0, i.n); });
ok("추천 재료가 장바구니에 (사지는 않음)", s.cash === 999 && sh.items.every(i => M.cart[i.id] >= i.n) && !Object.keys(s.stock).filter(k => s.stock[k]).length, sh.items.map(i => i.id + i.n));
M.tab = "stock"; let e = null; try { M.panel(); } catch (x) { e = String(x); } ok("재고 탭 그리기", !e, e); M.tab = "cart"; try { M.panel(); } catch (x) { e = String(x); } ok("장바구니 탭 그리기", !e, e);
s.day = 4; M.enter(); ok("다음 날엔 장바구니 비움", !Object.keys(M.cart).length);
// 캠핑 커피: 12잔으로 한 원정 셋이면 네 번
ok("커피 셋 몫", GB.camp && (s.stock.ing_star_bean = 12, GB.camp.beans() === 12));
// 가방
GB.state.reset(); const g = GB.state.get(); const L = []; for (let i = 0; i < 8; i++) { L.push([GB.state.bagSize(), GB.state.bagCost()]); if (!GB.state.bagCost()) break; g.bag = (g.bag || 0) + GB.state.RULES.bagPlus; }
ok("가방 12→24, 2칸씩, 값 오름", JSON.stringify(L) === JSON.stringify([[12, 80], [14, 100], [16, 130], [18, 160], [20, 200], [22, 250], [24, 0]]), L);
g.bag = 4; ok("예전에 16칸 산 저장은 16칸, 다음 값 ₵130", GB.state.bagSize() === 16 && GB.state.bagCost() === 130);
console.log(bad ? "실패 " + bad : "모두 통과"); process.exit(bad ? 1 : 0);
