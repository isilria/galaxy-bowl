// node tests/cook-sound/run.js [web|loop|stream|tag] : 이어지나, 커지나, 멈추나, 찢어지나
const dev = require("./dev.js"), path = require("path"), root = path.join(__dirname, "../.."); let bad = 0; const way = process.argv[2] || "tag";
const ok = (n, c, x) => { if (!c) bad++; console.log(c ? "통과" : "실패", n, x === undefined ? "" : JSON.stringify(x)); };
(async () => {
  const T = await dev(root, { ios: way === "tag", way, q: "?lab=1", vol: 0.6 }), G = T.GB; await T.load(20); T.first(); T.step(3000);
  ok("길", G.sfx.way() === way, G.sfx.status());
  // 팬: 가만히 두고 12초
  let st = T.cook("dish_float_friedrice", "toss", "pan", [["leek", 8], ["rice", 14], ["egg", 6]]), t0 = T.now; T.step(9000);
  let e = T.env(t0 + 700, t0 + 9000, 60, "bed"); ok("팬: 60ms 마다 봐도 끊긴 데 없음", Math.min(...e) > -46, { 가장작은: Math.min(...e), 줄: T.env(t0, t0 + 9000, 500) });
  ok("익을수록 커짐", T.db(t0 + 7000, t0 + 9000, "bed") > T.db(t0 + 700, t0 + 1500, "bed") + 2, [T.db(t0 + 700, t0 + 1500, "bed").toFixed(1), T.db(t0 + 7000, t0 + 9000, "bed").toFixed(1), st.X.m.avg.toFixed(2)]);
  st.X.m.avg = 0; st.X.b.vessel.P.forEach(q => { q.c = 0.97; }); T.step(1500); ok("타기 직전 타닥타닥", G.sfx._debug().bed.key === "bed_pan5", st.X.m.avg);
  // 팬을 불에서 빼기
  const v = st.X.b.vessel, K = G.cookKit; let t1 = T.now; v.held = true; const p = K.toView(700, 640); st.X.pos = { x: p.x, y: p.y, x0: p.x, y0: p.y, t: 0 }; v.gx = v.gy = 0; T.step(2500); ok("불에서 빼면 잦아듦", !v.on && !G.sfx._debug().bed, T.env(t1, t1 + 2500, 200)); v.held = false; st.X.pos = null;
  t1 = T.now; T.step(1800); ok("다시 올리면 촤아 하고 이어짐", v.on && !!G.sfx._debug().bed && T.db(t1 + 1200, t1 + 1800) > -38, T.env(t1, t1 + 1800, 200));
  // 멈추는 자리들: 0.5초 뒤부터 조용해야
  const quiet = (n, fn, back, wait) => { const a = T.now; fn(); T.step(wait || 1700); ok("멈춤: " + n, T.db(a + (wait ? 600 : 1300), T.now) < -90 && !G.sfx._debug().bed, [T.db(a - 500, a).toFixed(0), T.env(a, a + 1500, 150)]); if (back) { const b = T.now; back(); T.step(1500); ok("  돌아오면 다시", T.db(b + 900, b + 1500) > -45, T.db(b + 900, b + 1500).toFixed(1)); } };
  const cool = () => { st.X.b.vessel.P.forEach(q => { q.c = 0.2; }); }; cool();
  quiet("차례 보기(잠깐 멈춤)", () => { T.d.querySelector(".cook-m").click(); }, () => { G.ui.closeAll(); }); cool();
  quiet("다른 앱으로", () => { T.w.__hid = true; T.d.dispatchEvent(new T.w.Event("visibilitychange")); }, () => { T.w.__hid = false; T.d.dispatchEvent(new T.w.Event("visibilitychange")); T.first(); }, 1200); cool();
  quiet("소리 끄기", () => { G.layout.settings().sound = false; G.sfx.set(false); }, () => { G.layout.settings().sound = true; G.sfx.set(true); T.first(); }, 1200); cool();
  quiet("소리 시험 화면이 덮음", () => { G.sndLab.open(T.d.getElementById("app"), () => {}); }, () => { T.d.querySelector(".snd-lab .sl-x").click(); T.first(); }, 1200); cool();
  { const u = G.scenes.cook.update; quiet("화면이 갑자기 안 불러 줘도", () => { G.scenes.cook.update = () => true; }, () => { G.scenes.cook.update = u; }); } cool();
  quiet("화면 나가기", () => { G.go("title"); }, null, 1200);
  // 다른 동작들
  const go = (n, dish, step, kind, put, act, key) => { const s = T.cook(dish, step, kind, put), a = T.now; if (act) act(s); T.step(3500); const b = G.sfx._debug().bed, q = T.env(a + 700, a + 3500, 60, "bed"); ok(n, b && b.key.indexOf(key) === 0 && Math.min(...q) > (/boil1/.test(key) ? -66 : -50), [b && b.key, Math.min(...q), T.db(a + 700, a + 3500, "bed").toFixed(1)]); return s; };
  go("오믈렛", "dish_zero_g_omelet", "omelet", "pan", [["egg", 9]], null, "bed_pan");
  st = go("끓이기", "dish_tube_soup", "boil", "pot", [["soup", 16]], null, "bed_boil1"); st.X.m.c = 0.9; T.step(600); ok("펄펄", G.sfx._debug().bed.key === "bed_boil3");
  st = go("튀기기", "dish_pebble_fry", "fry", "basket", [["fry", 11]], s => { s.X.m.press({ x: 0, y: 0 }); }, "bed_fry"); { const a = T.now; st.X.m.up(); T.step(1600); ok("건지면 멈춤", T.db(a + 1200, a + 1600) < -90 && !G.sfx._debug().bed); }
  go("돌솥", "dish_moss_bibimbap", "crust", "stonepot", [["rice", 14], ["moss", 7]], null, "bed_stone1");
  G.go("title"); { const a = T.now; T.step(9000); ok("시작 화면의 구경 가게는 조용", T.db(a + 800, T.now) < -90); }
  // 석쇠
  G.config.labNight = true; G.go("night", { id: G.night.data.SKEW[0].id }); T.step(500); { const s = G.scenes.night._st(), need = s.d.on; s.X.st.forEach(q => { q.p = need.slice(); }); s.X.st.forEach(q => { q.sc = q.sc || [0, 0, 0]; }); s.X.lit = 1; s.m.finish(1); let k = 0; while (s.i !== 1 && k++ < 40) T.step(100); const a = T.now; T.step(4000); const b = G.sfx._debug().bed, q = T.env(a + 1500, a + 4000, 60, "bed"); ok("석쇠", b && /grill/.test(b.key) && Math.min(...q) > -48, [b && b.key, Math.min(...q)]); const c = T.now; G.go("labNight"); T.step(1200); ok("  나가면 멈춤", T.db(c + 700, c + 1200) < -90); }
  // 목록 24가지를 다 눌러 보기, 가장 큰 소리에서 봉우리
  G.layout.settings().volume = 1; G.cookLab.open(T.d.getElementById("app"), () => {}); const rows = [...T.d.querySelectorAll(".cl-n")]; let pk = 0; rows.forEach((b, i) => { const a = T.now; b.click(); T.step(13500); const m = T.peak(a, T.now); pk = Math.max(pk, m); const loud = Math.max(...T.env(a, T.now, 50)); if (loud < -34 || m > 1) ok((i + 1) + "번 " + b.textContent, false, [loud, m]); else console.log("   ", b.textContent.padEnd(24), "50ms 최대", loud, "봉우리", m.toFixed(2)); });
  ok("목록 " + rows.length + "가지, 크게에서도 안 찢어짐", pk < 1, pk.toFixed(2)); rows[1].click(); T.step(1500); rows[1].click(); { const a = T.now; T.step(500); ok("한 번 더 누르면 멈춤", T.db(a + 100, a + 500) < -90); } T.d.querySelector(".cook-lab .sl-x").click();
  ok("게임 오류 없음", !T.errs.length, T.errs.slice(0, 3).map(String)); console.log(way, "실패", bad); process.exit(bad ? 1 : 0);
})();
