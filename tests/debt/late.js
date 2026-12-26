// 연체 이자 (0.8.53): 빚을 못 갚아도 가게를 잃지 않고, 장사 밑천만 남기고 낸 뒤 못 낸 원금에 밤마다 이자. 브라우저 없이: node tests/debt/late.js
const path = require("path"), root = process.env.ROOT || path.join(__dirname, "..", ".."), w = require("../chapter/node-env")(root, 7), GB = w.GB;
let bad = 0; const ok = (n, v, x) => { console.log((v ? "✓ " : "✗ ") + n, x === undefined ? "" : JSON.stringify(x)); if (!v) bad++; };
const S = () => GB.state.get(), R = GB.state.RULES;
function settleDay(d, cash) {      // d일차 밤 정산을 그대로 (영업 없이 돈만 맞춰서)
  const s = S(); s.day = d; s.settledDay = d - 1; s.cash = cash; s.today = GB.state.fresh().today; s.today.eveDone = true;
  GB.ui.balloon = o => { const b = (o.buttons || []).find(b => /안 빌리기|알겠어요/.test(b.label)); if (b && b.onClick) b.onClick(); return { close() {} }; };
  GB.scenes.settle.enter(); return { cash: s.cash, repaid: s.repaid, overdue: s.overdue || 0, fee: s.lateFee || 0, lates: s.lates, failed: !!s.failed, lines: (GB.scenes.settle._lines() || []).join(" ") };
}
GB.state.reset(); const s = S(); s.staff = s.staff; s.loan = { day: 99, amt: 0 };       // 급전은 이미 쓴 걸로(묻지 않게)
let r = settleDay(7, 250);
ok("7일째 ₵250: 가게 그대로, 하나도 못 냄(밑천 ₵300 아래)", !r.failed && r.repaid === 0 && r.overdue === 400 && r.lates === 1, r);
ok("보고에 연체 이자 말", /연체 이자/.test(r.lines), r.lines.slice(0, 200));
r = settleDay(8, 250); ok("8일째 밤: 이자 2.5% = ₵10", r.fee === 10 && r.overdue === 400, r);
r = settleDay(9, 250); ok("9일째 밤: 이자 쌓임 ₵20", r.fee === 20, r);
GB.crew.payDebt(100); ok("미리 갚기 ₵100: 이자 ₵20 먼저, 원금 ₵80", S().lateFee === 0 && S().repaid === 80 && S().overdue === 320, { fee: S().lateFee, repaid: S().repaid, od: S().overdue });
r = settleDay(14, 5000);
ok("14일째 넉넉: 밀린 원금 + 800 + 이자 모두 냄", r.overdue === 0 && r.fee === 0 && r.repaid === 1200, r);
r = settleDay(21, 900); ok("21일째 ₵900(임대료 먼저): 밑천 ₵300만 남기고 낼 수 있는 만큼, 나머지는 밀린 원금", r.cash === 300 && r.repaid > 1200 && r.repaid + r.overdue === 2000 && !r.failed, r);
r = settleDay(28, 2000); ok("28일째 모자람: 가게 안 잃음", !r.failed && r.overdue > 0, r);
const c = GB.chap.judge(); ok("1장 평가: 빚 별만 비고 이어서", !c.fail && c.stars[0] === 0 && !!S().chap, c.stars);
r = settleDay(29, 40000); ok("29일째 넉넉: 남은 빚과 이자 다 받아 감", S().repaid >= R.debtTotal && r.fee === 0 && r.overdue === 0, r);
// 예전 저장: 연체료 200이 붙어 있던 것
GB.state.reset(); S().loan = { day: 99, amt: 0 }; S().lates = 1; S().lateFee = 200; r = settleDay(14, 5000); ok("예전 연체료 ₵200도 같이 받음", r.repaid === 800 && r.fee === 0, r);
console.log(bad ? "실패 " + bad : "모두 통과"); process.exit(bad ? 1 : 0);
