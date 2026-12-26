// 손님 사건마다 진짜 영업 코드로 하루를 돌려 봐요 (브라우저 없이 노드만). 쓰기: node tests/event/cases.js [시드]
const path = require("path"), root = process.env.ROOT || path.join(__dirname, "..", "..");
const seed = +process.argv[2] || 7, w = require("../chapter/node-env")(root, seed), GB = w.GB, st = GB.state, E = GB.evt;
let fails = 0; const ok = (c, m) => { console.log((c ? "  ✓ " : "  ✗ ") + m); if (!c) fails++; };
function fresh(day, shop) {
  st.reset(); const s = st.get(); s.day = day || 9; s.shopStage = shop || 2; s.cash = 3000;
  ["ing_star_rice", "ing_float_egg", "ing_oil", "ing_tube_milk", "ing_meat", "ing_nebula_honey", "ing_ice_crystal", "ing_crystal_fruit"].forEach(id => st.addStock(id, 30));
  ["ing_pipe_moss", "ing_gravel_potato", "ing_spore_mushroom"].forEach(id => st.addStock(id, 12));
  if (s.shopStage > 1) { GB.crew.hire("nari"); GB.crew.hire("rock"); }
  s.today = Object.assign(s.today, {}); return s;
}
function force(o) { const s = st.get(); delete s.today.ev; const ev = E.today(); Object.assign(ev, { am: null, pm: null, pop: null, duri: false, insp: false }, o); if (o.am === "tv") ev.tv = "시험 방송인"; return ev; }
function evening(opts) {
  opts = opts || {}; GB.currentName = "shop"; GB.scenes.shop.enter({}); GB.scenes.shop._debug.open(); const rt = GB.scenes.shop._debug.rt(); let n = 0;
  while (rt.phase === "open" && n++ < 20000) { GB.shopApi.tick(0.1); if (opts.each) opts.each(rt, n); }
  return rt;
}
const errs = []; const oops = GB.stage.oops; 

console.log("1. 이동상인 물건");
fresh(9); let ev = force({}); ev.pop = E._stock(); st.get().today.ev = ev;
ok(ev.pop.items.length >= 3 && ev.pop.items.every(it => GB.data.ING[it.id].where && it.price === Math.ceil(GB.data.ING[it.id].price * 1.5)), "원정 재료 셋 이상, 값은 1.5배: " + ev.pop.items.map(i => GB.data.ING[i.id].name + " ₵" + i.price + "×" + i.n).join(", "));
const it0 = ev.pop.items[0], c0 = st.get().cash, k0 = st.starsOf(it0.id)[3];
ok(E.popBuy(it0, 2) && st.get().cash === c0 - it0.price * 2 && st.starsOf(it0.id)[3] === k0 + 2 && it0.left === it0.n - 2, "두 개 사면 돈이 빠지고 창고에 ★3으로 들어가요");
ok(!E.popBuy(it0, it0.left + 1), "남은 것보다 많이는 못 사요");
ok(!!E.pop(), "저녁 전에는 가판대가 있어요");
let L = []; st.get().today.news = false; E.news(st.get(), L); ok(L.some(x => /팝업스토어/.test(x)), "아침 소식에 팝업스토어");

console.log("2. 단체 손님 받기");
fresh(9); force({ pm: "group" }); let asked = 0;
let rt = evening({ each: (rt) => { const G = rt.ev.group; if (G && G.st === "ask" && !asked) { asked = 1; E.groupAnswer(true); } } });
const T = st.get().today;
ok(asked && T.byRace.krag >= 4, "광부 무리를 받았어요 (크라그 손님 " + T.byRace.krag + "명, 손님 " + T.served + "명, 못 앉고 간 손님 " + T.missed + ")");
ok((T.evLog || []).indexOf("group-yes") >= 0, "보고 기록에 남아요");

console.log("3. 단체 손님 돌려보내기 / 대답 없음");
fresh(9); force({ pm: "group" }); rt = evening({}); ok((st.get().today.evLog || []).indexOf("group-no") >= 0, "대답이 없으면 돌아가요");

console.log("4. 전력 흔들림");
fresh(9); force({ pm: "power" }); let froze = 0, moved = 0, last = new Map();
rt = evening({ each: (rt) => { if (GB.evt.dark() <= 0) { last.clear(); return; } rt.workers.forEach(x => { const p = x.plan[0]; if (!(x.cooking && x.cooking.length && x.cooking[0].dish.st !== "bar" && p && p.onTick)) return; const was = last.get(x); if (was && was.p === p) { if (was.el === p.el) froze++; else moved++; } last.set(x, { p: p, el: p.el }); }); } });
ok(rt.ev.power.st === "done", "정전이 끝났어요 (" + ((st.get().today.evLog || []).find(x => /power/.test(x)) || "?") + ")");
ok(moved === 0, "정전 동안 화구·화덕 일은 멈춰요 (멈춘 틱 " + froze + ", 움직인 틱 " + moved + ")");

console.log("5. 길 잃은 아이");
fresh(9); force({ pm: "kid" }); GB.scenes.shop.resize(844, 390); let tapped = 0, rep5 = 0, kr = null;
rt = evening({ each: (rt) => { const k = rt.walkers.find(x => x.evt === "kid" && x.state === "toDoor" && !x.path.length); if (k && !tapped && k.kidT > 2) { const H = E._H(), c = H.cellCenter(k.gx, k.gy); kr = k.race; rep5 = st.get().today.repDelta[kr] || 0; tapped = E.tap(c.x, c.y - H.cam.tw * 0.3, rt) ? 1 : -1; } } });
ok(tapped === 1, "문 앞에서 우는 아이를 톡 누르면 달래요 (" + (rt.ev.kidDish || "사탕") + ")");
ok((st.get().today.evLog || []).indexOf("kid-ok") >= 0, "보고 기록에 남아요");

console.log("6. 먹튀");
fresh(9); force({ pm: "dash" }); E.RULE.dash.chance = 1; let ran = 0;
rt = evening({ each: (rt) => { rt.guests.forEach(g => { if (g.state === "dash") ran = 1; }); } });
const T6 = st.get().today; ok(ran && (T6.dashLost || 0) > 0 && (T6.evLog || []).filter(x => x === "dash-lost").length <= 1, "한 명까지 달아나고 접시 값을 못 받아요 (₵" + (T6.dashLost || 0) + ")");
fresh(9); force({ pm: "dash" }); let caught = 0, cash6 = 0;
rt = evening({ each: (rt) => { const g = rt.guests.find(x => x.state === "dash"); if (g && !caught) { const H = E._H(), c = H.cellCenter(g.gx, g.gy); cash6 = st.get().cash; caught = E.tap(c.x, c.y - H.cam.tw * 0.3, rt) ? 1 : -1; if (caught === 1) cash6 = st.get().cash - cash6; } } });
E.RULE.dash.chance = 0.07;
ok(caught === 1 && cash6 > 0, "달아나는 손님을 톡 누르면 붙잡고 돈을 받아요 (+₵" + cash6 + ")");

console.log("7. 방송인");
fresh(9); force({ am: "tv" }); rt = evening({}); const q7 = st.get().ev;
ok(rt.ev.tv === "ok" || rt.ev.tv === "meh" || rt.ev.tv == null, "방송인 결과: " + (rt.ev.tv || "못 먹고 감") + (q7.tv ? ", 손님 늘어나는 날 " + q7.tv + "일째까지" : ""));
if (rt.ev.tv === "ok") { st.newDay(); delete st.get().today.ev; const before = GB.scenes.shop._debug.forecast().expect; GB.scenes.shop.enter({}); GB.scenes.shop._debug.open(); const r2 = GB.scenes.shop._debug.rt(); ok(r2.spawnList.filter(x => x.direct).length >= 3, "다음 날 문 열 때 손님 셋이 더 와요"); }

console.log("8. 위생 점검");
fresh(9); force({ insp: true }); rt = evening({});
const T8 = st.get().today; ok(T8.evIns === "ok" || T8.evIns === "fail", "점검 결과: " + T8.evIns + (T8.evFine ? " 벌금 ₵" + T8.evFine : ""));
fresh(9); force({ insp: true }); rt = evening({ each: (rt) => { Object.keys(rt.dirtySeats).forEach(k => { if (GB.eve.wipable(rt, k)) GB.eve.wiped(rt, k, GB.shopApi.seat(k)); }); } });
ok(st.get().today.evIns === "ok", "자리를 바로바로 닦으면 통과해요");

console.log("9. 고향 소포");
fresh(9); const s9 = st.get(); delete s9.today.ev; E.RULE.am = 1; let ev9; for (let i = 0; i < 40; i++) { delete s9.today.ev; ev9 = E.today(); if (ev9.am === "parcel") break; } E.RULE.am = 0.4;
ok(ev9.am === "parcel" && ev9.parcel && GB.crew.cond(ev9.parcel.k).mor > 60, "직원 사기가 오르고 재료가 생겨요 (" + (ev9.parcel ? GB.data.ING[ev9.parcel.id].name : "-") + ")");

console.log("10. 주말 행사 · 소금 축제");
fresh(7, 2); force({}); L = []; E.news(st.get(), L); ok(L.some(x => /광부의 날/.test(x)), "7일째 광부의 날");
rt = evening({}); const T10 = st.get().today; ok(T10.again >= 1 || (T10.byRace.krag || 0) === 0, "크라그 손님이 한 접시 더 (더 시킨 수 " + (T10.again || 0) + ")");
fresh(11, 2); force({}); E.prices(); ok(GB.data.ING.ing_meat.price === Math.ceil(8 * 1.5) && GB.data.ING.ing_star_rice.price === 4, "축제 날 크라그 재료만 50% 비싸요 (고기 ₵" + GB.data.ING.ing_meat.price + ")");
ok(E.boost("krag") === 2 && E.repMul("krag") === 2, "크라그 손님·평판 두 배");
st.get().day = 12; E.prices(); ok(GB.data.ING.ing_meat.price === 8, "다음 날 값이 돌아와요");
fresh(21, 2); force({}); const exp21 = GB.scenes.shop._debug; rt = evening({}); ok(E.tipMul() === 2, "점검의 날 팁 두 배");

console.log("11. 두리");
fresh(10, 2); const ev11 = force({ duri: true }); rt = evening({}); let box = null; GB.ui.balloon = o => { box = o; return { close() {} }; }; GB.currentName = "shop"; E.closed(rt);
ok(box && /배고픈 아이/.test(box.title), "문 닫은 뒤 두리가 와요");
const rep0 = st.get().rep.terran; box.buttons[1].onClick(); ok(st.get().ev.duri.fed === 1 && st.get().rep.terran > rep0 && st.get().ev.plus[st.get().day + 1] === 2, "대접하면 평판이 오르고 내일 손님 +2");

console.log("12. 하루 한 번만 정하기 / 2장");
fresh(30, 3); st.get().ch = 2; const a = E.today(), b = E.today(); ok(a === b, "같은 날에는 그대로");
st.get().day = 40; delete st.get().today.ev; E.prices(); ok(GB.data.ING.ing_star_rice.price === 6 && GB.data.ING.ing_ice_crystal.price === 8, "2장 바다 등불 축제 날 마렌 재료 50% (별쌀 ₵" + GB.data.ING.ing_star_rice.price + ")");
st.get().ev.duri.fed = 4; ok(GB.cargo.price({ ing_meat: 10 }).fee === 0, "두리를 네 번 대접했으면 2장 배달비 없음");
st.get().ch = 1; st.get().day = 9; E.prices();

console.log("13. 2장 저녁에 사건마다");
["group", "power", "kid", "dash"].concat(["tv", "insp"]).forEach(k => {
  fresh(9, 3); const s = st.get(); s.ch = 2; s.day = 44; s.rep.maren = s.rep.vespa = 40; ["ing_ice_fish", "ing_deep_kelp", "ing_acid_fruit"].forEach(id => st.addStock(id, 10));
  force(k === "tv" ? { am: "tv" } : k === "insp" ? { insp: true } : { pm: k }); let r = null, err = null;
  try { r = evening({ each: (rt) => { const G = rt.ev.group; if (G && G.st === "ask") E.groupAnswer(true); } }); } catch (e) { err = e; }
  ok(!err && r.phase === "done", "2장 " + k + ": 손님 " + s.today.served + "명" + (err ? " 오류 " + err.message : ""));
});
fresh(9, 3); st.get().ch = 2; st.get().day = 44; const p2 = E._stock(); ok(p2.items.every(i => GB.data.ING[i.id].where), "2장 이동상인: " + p2.items.map(i => GB.data.ING[i.id].name).join(", "));
st.get().ch = 1;

console.log("14. 평온한 날");
fresh(9, 2); let calm = 0, none = 0, n14 = 0; for (let d = 3; d <= 27; d++) { if (d % 7 === 0 || d === 11) continue; for (let k = 0; k < 20; k++) { const s = st.get(); s.day = d; delete s.today.ev; if (s.ev) s.ev.insp = 0; const e = E.today(); n14++; if (e.calm) { calm++; if (e.am || e.pm || e.pop) none = -999; } if (!e.am && !e.pm && !e.pop && !e.insp && !e.duri) none++; } }
ok(calm / n14 > 0.2 && calm / n14 < 0.35 && none > 0, "평온한 날 " + Math.round(calm / n14 * 100) + "%, 아무 일 없는 날 모두 " + Math.round(none / n14 * 100) + "%");
const s14 = st.get(); s14.day = 9; delete s14.today.ev; E.RULE.calm = 1; const e14 = E.today(); E.RULE.calm = 0.3; L = []; s14.today.news = false; E.news(s14, L);
s14.day = 16; delete s14.today.ev; E.RULE.calm = 1; E.today(); E.RULE.calm = 0.3; L = []; E.news(s14, L); ok(e14.calm && L.some(x => /평온|한산|특별한 소식/.test(x)), "평온한 날 아침 소식: " + L[0]);

const er = GB.stage.errs || []; ok(!er.length, "화면 틀 오류 없음" + (er.length ? ": " + er[0] : ""));
console.log(fails ? "실패 " + fails : "모두 통과"); process.exit(fails ? 1 : 0);
