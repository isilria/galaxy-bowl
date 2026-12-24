// 진짜 게임을 돌리며 어떤 소리가 언제 나나, 한꺼번에 나도 안 찢어지나. 쓰기: node tests/snd/flow.js <tag|web|loop|stream> <shop|late|battle|day|etc|bar> [원정지 하나: 한꺼번에 돌리면 메모리를 많이 써요]
// 틀은 tests/cook-sound/dev.js (jsdom 과 @napi-rs/canvas)
const dev = require("../cook-sound/dev.js"), path = require("path"), root = path.join(__dirname, "../.."), way = process.argv[2] || "tag", part = process.argv[3] || "shop"; let bad = 0;
const ok = (n, c, x) => { if (!c) bad++; console.log(c ? "통과" : "실패", n, x === undefined ? "" : JSON.stringify(x)); };
(async () => {
  const T = await dev(root, { ios: way === "tag", way, vol: 1 }), G = T.GB, log = []; await T.load(20);
  const p0 = G.sfx.play; G.sfx.play = (n, g) => { log.push([T.now, n, g]); if (!G.sfx._debug().reg[n] && !/^test/.test(n)) ok("없는 소리를 부름 " + n, false); return p0.call(G.sfx, n, g); };
  T.first(); const cnt = a => { const o = {}; log.filter(q => q[0] >= a).forEach(q => { o[q[1]] = (o[q[1]] || 0) + 1; }); return o; }, has = (a, l) => { const c = cnt(a), no = l.filter(k => !c[k]); return no; };
  // 1초마다 가장 큰 봉우리와 동시에 나는 수
  const mixAt = (a, b) => { let pk = 0, top = 0, on = 0, at = 0; for (let t = a; t < b; t += 1000) { const p = T.peak(t, Math.min(b, t + 1000)); if (p > pk) { pk = p; at = t; } } for (let t = a; t < b; t += 50) { const n = T.rec.filter(r => !r.bed && r.t0 <= t && t < r.t0 + r.d.length / T.R * 1000 && (r.t1 == null || r.t1 > t)).length; top = Math.max(top, n); if (n) on++; } return { 봉우리: +pk.toFixed(2), 그때: log.filter(q => q[0] > at - 600 && q[0] < at + 1000).map(q => q[1]).join(" ").slice(0, 160), 동시에: top, 소리나는시간: Math.round(on * 5000 / (b - a)) + "%", 크기dB: +T.db(a, b).toFixed(1) }; };
  const click = (re, s) => { const b = [...T.d.querySelectorAll(s || "button")].filter(q => re.test(q.textContent)).pop(); if (!b) throw new Error("단추 없음 " + re); b.click(); };
  if (part === "shop" || part === "late") {
    { const a = T.now; T.step(6000); ok("시작 화면은 조용", !log.length && T.db(a, T.now) < -100); }
    G.state.startAt(16); const s = G.state.get(); Object.keys(G.data.ING).forEach(k => s.stock[k] = 40); G.go("shop"); T.step(1500); const S = G.scenes.shop, a = T.now; G.eve && 0;
    if (part === "shop") S._debug.open(); else S._debug.openLate(["owner"]); const rt = () => S._debug.rt(); let g = 0, cooked = 0;
    while (rt().phase === "open" && g++ < 2400) { T.step(100); if (g % 40 === 0 && rt().workers.some(w => w.burn && w.burn.on)) G.eve.save(rt().workers.filter(w => w.burn && w.burn.on)[0], rt()); if (g === 700 && part === "shop") { cooked = T.now; click(/직접 조리|이어서 조리/); } if (g === 800) T.wasCook = G.currentName; if (g === 1100 && cooked) { cooked = [cooked + 400, T.now]; G.go("shop"); } if (g === 1300) click(/손 흔들기/); if (g === 2300) G.shopApi && S._debug.end && S._debug.end(); }
    const b = T.now; T.step(1500); console.log("센 것", JSON.stringify(cnt(a))); const no = has(a, ["door_in", "chair", "order", "ready", "serve", "coin", "door_out", "dishes"]); ok("저녁 손님 한 바퀴 소리가 다 남", !no.length, no); ok("먹는 소리, 기쁜 소리", /eat_|slurp/.test(Object.keys(cnt(a)).join()) && /happy_/.test(Object.keys(cnt(a)).join()));
    const m = mixAt(a, a + Math.min(120000, b - a)); ok("한꺼번에 나도 안 찢어짐", m.봉우리 < 0.98, m); if (cooked) ok("조리 중엔 가게 소리가 작게만", log.filter(q => q[0] > cooked[0] && q[0] < cooked[1] && /door_in|coin|ready/.test(q[1])).every(q => q[2] < 0.5), [T.wasCook, log.filter(q => q[0] > cooked[0] && q[0] < cooked[1])]);
    console.log("1분에", Math.round(log.filter(q => q[0] >= a).length / ((b - a) / 60000)), "번 부름, 나간 것", Math.round(T.rec.filter(r => r.t0 >= a && !r.bed).length / ((b - a) / 60000)));
  }
  if (part === "battle") { G.scenes.battle2.draw = () => {};      // 그림은 메모리를 많이 써서 빼고 규칙과 소리만
    G.state.startAt(16); const s = G.state.get(); let all = {};
    for (const [i, area] of ["pipes", "field", "sea", "desert", "peak"].entries()) { if (process.argv[4] && process.argv[4] !== area) continue;
      s.roomStars = {}; const L = G.b2data.MAP.filter(m => m.theme === area)[0], a = T.now; G.go("battle2", { practice: true, map: L.id, name: "시험", week: 2, seed: 5 + i, party: [["owner", "nari", "rock"], ["owner", "ciel", "nari"], ["rock", "ciel", "owner"], ["owner", "nari", "ciel"], ["owner", "rock", "ciel"]][i].map(k => ({ key: k, rec: G.hunt.rec(k) })), items: [] }); T.step(800);
      const D = G.scenes.battle2._debug, b = () => D.b(); b().canAuto = true; b().coach = []; b().auto = b().S.auto = true; D.end && D.end(); let g = 0; while (b() && !b().ended && g++ < 900) { T.step(100); }
      const c = cnt(a); Object.keys(c).forEach(k => { all[k] = (all[k] || 0) + c[k]; }); const m = mixAt(a, Math.min(T.now, a + 40000)); ok(area + " 안 찢어짐, " + ((T.now - a) / 1000).toFixed(0) + "초", m.봉우리 < 0.98, m); ok(area + " 발소리", !!c["step_" + area]); G.ui.closeAll(); G.go("title"); T.step(400);
    }
    console.log("센 것", JSON.stringify(all)); const R = Object.keys(all).join(); ["foe", "my_turn", "hit_", "cast_", "m_", "v_", "ko"].forEach(k => ok("있음 " + k, (process.argv[4] && /cast_|m_|v_/.test(k)) || R.split(",").some(q => q.indexOf(k) === 0)));
  }
  if (part === "day") {
    G.state.startAt(16); G.go("day"); T.step(1500); let a = T.now; click(/원정 나가기|시장으로|하루 쉬기/, ".corner-r button"); T.step(600);
    if (G.currentName !== "day" || !cnt(a).ship_go) { G.go("day"); T.step(900); a = T.now; G.scenes.day.tapDock ? G.scenes.day.tapDock() : (() => { const s = G.state.get(); Object.keys(G.data.ING).forEach(k => s.stock[k] = 40); G.go("day"); T.step(900); a = T.now; click(/원정 나가기/, ".corner-r button"); })(); T.step(600); }
    ok("배가 떠날 때 소리", !!cnt(a).ship_go, cnt(a)); const t0 = log.filter(q => q[1] === "ship_go").pop()[0]; T.step(2600); ok("1.5초 뒤 원정 준비로", G.currentName === "hunt", G.currentName); console.log("0.1초마다 크기", JSON.stringify(T.env(t0, t0 + 2800, 100)));
    a = T.now; click(/원정 출발/); T.step(2600); ok("원정 출발에 머리 위로", !!cnt(a).ship_fly && G.currentName === "battle2", cnt(a)); console.log("0.1초마다", JSON.stringify(T.env(a, a + 2400, 100)));
    a = T.now; G.scenes.battle2._debug.b().params.onEnd({ smoke: false, items: [], win: true, loot: [], xp: 400, turns: 5, ko: 0, hp: { owner: 50, nari: 50 }, stars: 2, picked: 3 }); T.step(3000); ok("돌아오면 내려앉기와 레벨", !!cnt(a).ship_land && !!cnt(a).level, cnt(a));
    // 떠나는 중에 화면을 나가면 끊겨요
    G.ui.closeAll(); G.state.get().exp = null; G.go("day"); T.step(900); a = T.now; click(/원정 나가기/, ".corner-r button"); T.step(900); ok("날아가는 중", !!cnt(a).ship_go); G.go("title"); T.step(700); const c = T.now; T.step(1500); ok("먼저 나가면 끊김", T.db(c, T.now) < -80, T.env(c - 900, c + 600, 100));
    G.state.get().exp = null; G.go("day"); T.step(900); click(/원정 나가기/, ".corner-r button"); T.step(700); G.layout.settings().sound = false; G.sfx.set(false); const e = T.now; T.step(1200); ok("소리를 끄면 바로 조용", T.db(e + 60, T.now) < -80);
  }
  if (part === "etc") {
    G.state.startAt(16); const s = G.state.get();
    for (const k of ["day", "market", "hire", "gear", "tools", "potion", "settle"]) { G.go(k); T.step(700); const a = T.now; [...T.d.querySelectorAll("button")].filter(b => !b.closest(".snd-lab")).slice(0, 14).forEach(b => { if (!b.isConnected || G.currentName !== k || /저장|처음부터|지우|새로 열/.test(b.textContent)) return; const n = log.length; b.click(); T.step(420); if (log.length === n && !b.disabled) console.log("  조용한 단추", k, b.className, b.textContent.slice(0, 20)); }); ok(k + " 단추마다 소리", Object.keys(cnt(a)).length > 1, cnt(a)); G.ui.closeAll(); }
    G.config.labNight = true; const N = G.night.data, d = (N.COCK || N.DRINK || []).concat(N.DRINK || []).concat(N.SKEW || []); for (const q of d) { G.go("night", { id: q.id }); T.step(900); } ok("심야 메뉴 " + d.length + "가지 열림", !T.errs.length);
  }
  if (part === "bar") {      // 심야 메뉴를 진짜 누르기로 끝까지 (tests/night/play.mjs 와 같은 손놀림)
    G.state.startAt(16); G.config.labNight = true; const N = G.night.data, S = G.scenes.night, K = G.cookKit, ty = (t, x, y) => { const q = K.toView(x, y); S.pointer(t, q.x, q.y); }, W = ms => T.step(ms); let at = [0, 0];
    const down = (x, y) => { at = [x, y]; ty("down", x, y); W(20); }, mv = (x, y, n) => { const a = at; for (let i = 1; i <= (n || 4); i++) { ty("move", a[0] + (x - a[0]) * i / (n || 4), a[1] + (y - a[1]) * i / (n || 4)); W(17); } at = [x, y]; }, up = () => { ty("up", at[0], at[1]); W(20); }, tap = (x, y) => { down(x, y); W(50); up(); };
    for (const q of [N.DRINK[0], N.COCK.filter(c => c.soda)[0], N.COCK.filter(c => !c.soda)[0], N.SKEW[0]]) {
      G.go("night", { id: q.id }); W(1500); const a = T.now, beds = {}, st = () => S._st(); let g = 0, f0 = G.sfx.bed; G.sfx.bed = (n, h) => { if (n) beds[n] = 1; return f0(n, h); };
      while (!st().fin && T.now - a < 70000 && g++ < 900) { const s = st(), m = s.m, X = s.X, k = s.plan[s.i], w = K.W; if (m.done) { W(120); continue; }
        if (k === "mix") { const n = Object.keys(X.d.mix).filter(z => (X.mix[z] || 0) < X.d.mix[z] - 0.25)[0], R = ["rice", "moss", "lava", "", "", "ice", "juice", "milk", "honey", "chili"], sl = i => w / 2 + (i - 4.5) * Math.min(182, (w - 90) / 10); if (n) { down(sl(R.indexOf(n)), 760); for (let j = 0; j < 200 && (X.mix[n] || 0) < X.d.mix[n] - 0.09; j++) W(20); up(); W(350); } else if ((X.ice || 0) < 2) { tap(sl(5), 800); W(450); } else { tap(sl(3.55), 400); W(200); } }
        else if (k === "shake") { W(400); down(w / 2, 560); for (let j = 0; j < 60 && !m.done && m.E <= 0.76; j++) mv(w / 2 + (j % 2 ? 18 : -10), j % 2 ? 690 : 430, 3); up(); }
        else if (k === "pour" || k === "blend") { const z = k === "blend" ? 0.75 : X.d.soda ? 0.5 : 0.78; down(w / 2 + (k === "pour" ? 190 : 0), k === "pour" ? 440 : 800); for (let j = 0; j < 400 && (k === "blend" ? m.p : X.fill) < z; j++) W(16); up(); W(950); }
        else if (k === "top") { const L = ["leaf", "star", "soda", "fruit", "pepper"], pos = i => w / 2 + (i < 3 ? -1 : 1) * (i < 3 ? 570 - i * 172 : 255 + (i - 3) * 190) * Math.min(1.18, w / 1440); if (X.d.soda && (X.top || 0) < 0.2) { down(pos(2), 800); W(1700); up(); W(200); } else if (!X.g.length) { tap(pos(L.indexOf(X.d.g)), 850); W(600); } W(300); }
        else if (k === "load") { const ks = Object.keys(X.d.need), l = Math.ceil(ks.length / 2); ks.forEach((z, i) => { for (let j = 0; j < X.d.need[z]; j++) { tap(w / 2 + (i < l ? -1 : 1) * (300 + (i < l ? l - 1 - i : i - l) * 215), 840); W(1150); } }); tap(w / 2, 330); W(300); }
        else if (k === "skewer") { const i = X.st.findIndex(z => z.p.length < 3); if (i < 0) { W(200); tap(m.sx, 480); W(300); } else { const b = m.B.find(z => z.k === X.d.on[X.st[i].p.length]); tap(b.x, b.y); W(120); } }
        else if (k === "grill") { if (m.gate) { const p = G.cookLever.spot("grill"); if (!m.gate.on) tap(p.x, p.y); W(120); continue; } X.st.forEach(z => { if (z.out || z.in < 1 || z.fl) return; if (z.c[0] >= 0.62 && z.c[1] >= 0.62) { down(K.S.x, z.y); mv(K.S.x + 200, z.y, 4); mv(K.gx, 660, 4); up(); } else if (z.c[1 - z.up] >= 0.66) tap(K.S.x, z.y); }); W(90); }
        else if (k === "glaze") { if (m.ask) { tap(K.gx - 10, 330); W(200); continue; } [568, 660, 752].forEach(y => { down(K.gx - 170, y); for (let j = 0; j < 5; j++) mv(K.gx - 170 + (j % 2 ? 0 : 300), y + (j % 2 ? 14 : -10), 7); up(); }); W(400); } else W(100); }
      W(1500); ok(q.name + " 끝까지", !!st().fin, Object.assign(cnt(a), beds)); const b = T.now; W(1500); ok("다 만들면 이어지는 소리 없음", !G.sfx._debug().bed); G.sfx.bed = f0;
    }
    G.state.reset(); G.state.startAt(16); if (G.scenes.chapter) { const a = T.now; G.go("chapter"); for (let i = 0; i < 60; i++) { W(400); S.pointer && G.scenes.chapter.tap && G.scenes.chapter.tap(300, 200); } console.log("1장 장부", JSON.stringify(cnt(a))); }
  }
  ok("게임 오류 없음", !T.errs.length, T.errs.slice(0, 4).map(e => String(e.stack || e).slice(0, 300))); console.log(way, part, "실패", bad); process.exit(bad ? 1 : 0);
})().catch(e => { console.log("멈춤", e.stack); process.exit(2); });
