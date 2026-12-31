// 0.9.4 늦은 도장: 28일 뒤 빈칸을 채우면 도크가 새 칸에만 찍어요
const w = require("../chapter/node-env")(require("path").join(__dirname, "..", "..")), GB = w.GB, ok = (c, m) => { if (!c) { console.log("실패:", m); process.exitCode = 1; } else console.log("ok", m); };
GB.state.reset(); const s = GB.state.get(), R = GB.state.RULES;
s.day = 28; s.settledDay = 28; s.repaid = R.debtTotal; s.cash = 9000; s.rep = { terran: 90, krag: 50, lumina: 90 };
const c = GB.chap.judge(); ok(c.stars.join("") === "100", "28일째 별 " + c.stars.join(""));
c.seen = true; ok(GB.chap.late() === null, "같은 날은 그대로");
s.day = 29; s.settledDay = 29; ok(GB.chap.late() === null && !GB.chap.lateShow(), "아직 못 채움");
s.day = 30; s.settledDay = 30; s.cash = 16000; s.rep.krag = 82; const L = GB.chap.late();
ok(L && L.idx.join() === "1,2" && s.chap.stars.join("") === "111" && GB.chap.lateShow(), "늦은 도장 1,2 → " + s.chap.stars.join(""));
ok(s.best.n === 3, "최고 기록 3");
GB.scenes.chapter.enter(); const st = GB.scenes.chapter._st();
ok(st.L.filter(x => x[0] === "stamp").map(x => x[1]).join() === "1,2" && st.L.filter(x => x[0] === "had").length === 1, "장면: 새 칸 1,2만 찍고 0은 미리");
let guard = 0; while (!st.over && guard++ < 5000) { if (st.act) GB.scenes.chapter.update(0.05); else GB.scenes.chapter._next(); }
ok(st.over && st.done.join("") === "111" && s.chap.seen, "장면 끝, 도장 셋");
ok(!GB.chap.lateShow(), "본 뒤엔 버튼 원래대로"); s.day = 31; s.settledDay = 31; ok(GB.chap.late() === null, "다시 안 옴");
console.log("canGo", GB.ch.canGo());
