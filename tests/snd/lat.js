// 아이폰 <audio> 길(tag)에서 효과음이 새 파일을 싣느라 늦는 비율 (0.9.3). LAT=200 node tests/snd/lat.js <shop|battle>  (새 파일은 LAT ms, 실어 둔 파일은 15ms 늦게 난다고 쳐요)
const dev = require("../cook-sound/dev.js"), root = process.env.ROOT || require("path").join(__dirname, "../.."), part = process.argv[2] || "shop";
(async () => {
  const T = await dev(root, { ios: true, way: "tag", vol: 1 }), G = T.GB; await T.load(20); for (let i = 0; i < 4; i++) { T.first(); T.step(200); } T.step(500);
  let calls = 0; const p0 = G.sfx.play; G.sfx.play = function (n, g) { calls++; return p0.call(G.sfx, n, g); };
  const a = T.now;
  if (part === "shop") { G.state.startAt(16); const s = G.state.get(); Object.keys(G.data.ING).forEach(k => s.stock[k] = 40); G.go("shop"); T.step(1500); G.scenes.shop._debug.open(); let g = 0; while (G.scenes.shop._debug.rt().phase === "open" && g++ < 1500) T.step(100); }
  else { G.state.startAt(16); G.sndCry.use(T.cry); const fx = G.sfx; G.go("hunt"); T.step(1500); /* 전투 */ try { G.trip && G.trip.quick ? G.trip.quick() : 0; } catch (e) {}
    const names = Object.keys(G.sfx._debug().reg).filter(k => /^(cry_|sw_|hit|gun|m_|cast_|saber|step)/.test(k)); for (let i = 0; i < 600; i++) { G.sfx.play(names[(i * 7) % names.length], 0.8 + (i % 3) * 0.1); if (i % 2) G.sfx.play("hit", 0.6); T.step(120); } }
  const R = T.rec.filter(r => r.call >= a && !r.bed && !r.web && r.call != null), fr = R.filter(r => r.fresh), lat = R.map(r => r.t0 - r.call).sort((x, y) => x - y);
  const keys = new Set(R.map(r => r.d)); const cut = R.filter(r => r.t1 != null && r.t1 < r.t0 + r.d.length / 44100 * 1000 - 50).length;
  console.log(part, "calls", calls, "audio plays", R.length, "new file", fr.length, (100 * fr.length / R.length).toFixed(0) + "%", "lat median", lat[lat.length >> 1].toFixed(0), "p90", lat[Math.floor(lat.length * 0.9)].toFixed(0), "cut short", cut, "distinct files", keys.size, "pool", G.sfx._debug().pool.length, "errs", T.errs.length);
  process.exit(0);
})().catch(e => { console.log("fail", e.stack); process.exit(1); });
