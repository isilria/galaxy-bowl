// SG 이벤트 시험 (진짜 게임을 노드에서): node tests/sg/flow.js   jsdom 과 @napi-rs/canvas 가 있어야 해요
const path = require("path"), R = path.join(__dirname, "..", ".."), env = require("../evening/env"); let bad = 0; const ok = (n, v, x) => { if (!v) bad++; console.log(v ? "  ok " : "  X  ", n, x === undefined ? "" : JSON.stringify(x)); };
const open = async (q, o) => { const T = await env(R, Object.assign({ w: 844, h: 390, q: "?xmas=0" + (q || "") }, o)); const M = T.w.HTMLMediaElement.prototype; M.play = () => Promise.resolve(); M.pause = M.load = () => {}; T.w.fetch = () => Promise.reject(new Error("x")); T.w.URL.createObjectURL = () => "blob:x"; T.w.URL.revokeObjectURL = () => {}; return T; };
const btn = (T, t) => [...T.d.querySelectorAll("button")].filter(b => b.textContent.includes(t)).pop();
const day = async (T, n, cash) => { const G = T.GB; G.state.startAt(n); const s = G.state.get(); s.cash = cash == null ? 1500 : cash; Object.keys(G.data.ING).forEach(k => s.stock[k] = 40); G.go("shop"); T.step(500); await T.load(8); return s; };
(async () => {
  ok("모양 파일(css)이 비어 있지 않음", /\.balloon/.test(require("fs").readFileSync(R + "/css/style.css", "utf8")) && /sg-in/.test(require("fs").readFileSync(R + "/css/style.css", "utf8")));
  let T = await open(), G = T.GB, s = await day(T, 9), c = s.cash, F = G.sg.fee();
  T.tap(btn(T, "영업 시작")); T.step(300); ok("처음 장사할 때 꼭 와서 물음", !!btn(T, "고용하기") && G.scenes.shop._debug.rt().phase === "prep", s.today.sg);
  const yes = btn(T, "고용하기"); T.tap(yes); yes.click(); T.step(500); ok("고용하면 문이 열리고 돈은 한 번만", s.cash === c - F && s.today.sg.yes === 1 && s.sg.n === 1 && G.scenes.shop._debug.rt().phase === "open", [c, s.cash]);
  ok("만족도 배", G.sg.mul() === G.sg.RULE.GOOD && G.sg.on()); for (let i = 0; i < 20 && !G.sg.load().ok; i++) await T.load(10); T.step(1500); ok("그림 준비", G.sg.load().ok);
  let seen = 0, most = 0, t; const cc = { save() {}, restore() {}, translate() {}, rotate() {}, scale() {} }; for (t = 0; t < 120; t += 0.1) { const n = G.sg.notes(new Proxy({}, { get: () => () => {}, set: () => true }), 0, 0, 80, t + 1e4, 0).length; if (n) seen++; most = Math.max(most, n); } ok("음표는 가끔(절반쯤 쉼), 한 번에 넷까지", seen > 300 && seen < 900 && most <= 4, [Math.round(seen / 12) + "%", most]);
  const rt = G.scenes.shop._debug.rt(); let g = 0; while (rt.phase === "open" && g++ < 9000) { G.shopApi.tick(0.05); if (g % 400 === 0) T.step(20); } ok("하루 끝까지", rt.phase === "done", s.today.served + "명"); T.step(200); G.go("settle"); T.step(600); await T.load(5);
  const book = T.d.body.textContent; ok("장부에 연주비", book.includes("SG씨 기타 연주")); s = G.state.get(); ok("한 주 기록에도", s.hist.slice(-1)[0].etc === G.sg.cost(s.today) + s.today.ads + s.today.facility, s.hist.slice(-1)[0]);
  // 거절
  s = await day(T, 10); s.sg = null; delete s.sg; c = s.cash; T.tap(btn(T, "영업 시작")); T.step(300); T.tap(btn(T, "오늘은 괜찮아요")); T.step(500); ok("거절해도 문은 열리고 돈은 그대로", G.scenes.shop._debug.rt().phase === "open" && s.cash === c && !G.sg.on() && G.sg.mul() === 1);
  // 물어보는 중에 앱이 꺼짐 → 다시 열면 다시 물음 / 고용한 뒤 꺼짐 → 다시 안 묻고 돈도 안 받음
  s = await day(T, 11); delete s.sg; T.tap(btn(T, "영업 시작")); T.step(300); const save = JSON.parse(T.w.localStorage.getItem("galaxyBowl.save.v0")); G.ui.closeAll();
  let U = await open("", { save }); U.GB.go("shop"); U.step(500); await U.load(8); U.tap(btn(U, "영업 시작")); U.step(300); ok("묻는 중에 꺼졌다 켜면 다시 물음", !!btn(U, "고용하기")); U.tap(btn(U, "고용하기")); U.step(300); const save2 = JSON.parse(U.w.localStorage.getItem("galaxyBowl.save.v0")), c2 = save2.cash;
  U = await open("", { save: save2 }); U.GB.go("shop"); U.step(500); await U.load(8); ok("준비 화면에 알림", U.d.body.textContent.includes("SG씨가 구석에서")); U.tap(btn(U, "영업 시작")); U.step(400); ok("고용한 뒤 꺼졌다 켜면 안 묻고 또 안 받음", U.GB.scenes.shop._debug.rt().phase === "open" && U.GB.state.get().cash === c2 && U.GB.sg.on());
  // 언제 오나
  const roll = (n, cash, sg) => { G.state.startAt(n); const s = G.state.get(); s.cash = cash; if (sg) s.sg = sg; else delete s.sg; delete s.today.sg; return !!G.sg._roll(); };
  ok("이틀째까지는 안 옴", !roll(2, 1500)); ok("돈이 모자라면 안 옴", !roll(9, 20)); ok("처음은 꼭", [1, 2, 3, 4, 5].every(() => roll(9, 1500))); ok("엿새 안 왔으면 꼭", [1, 2, 3, 4, 5].every(() => roll(9, 1500, { met: 1, last: 3, n: 0, k: 0 })));
  let n = 0; for (let i = 0; i < 2000; i++) if (roll(9, 1500, { met: 1, last: 8, n: 0, k: 0 })) n++; ok("보통 날은 네 번에 한 번", Math.abs(n / 2000 - G.sg.RULE.CHANCE) < 0.04, n / 2000);
  let days = 0, came = 0; for (let k = 0; k < 60; k++) { const m = { met: 0, last: 0, n: 0, k: 0 }; for (let d = 3; d <= 28; d++) { G.state.get().day = d; G.state.get().cash = 1500; G.state.get().sg = m; delete G.state.get().today.sg; days++; if (G.sg._roll()) { came++; m.met = 1; } } } console.log("     한 달에", (came / 60).toFixed(1) + "번 옴 (26일 가운데)");
  T = await open("&sg=0"); s = await day(T, 9); T.tap(btn(T, "영업 시작")); T.step(400); ok("?sg=0 이면 안 옴", T.GB.scenes.shop._debug.rt().phase === "open" && !T.GB.sg.on());
  ok("오류 없음", !T.errs.length && !U.errs.length, T.errs.concat(U.errs).slice(0, 2)); console.log(bad ? bad + "가지 실패" : "모두 통과"); process.exit(bad ? 1 : 0);
})();
