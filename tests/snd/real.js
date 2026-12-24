// node tests/snd/real.js : 맥 견본 파일을 받아 끼우는 길. 받기 전과 못 받았을 때는 빚은 소리, 소리를 꺼 두면 안 받기, 풀 때 앞에 빈 데가 붙어도 같은 자리
const dev = require("../cook-sound/dev.js"), path = require("path"), root = path.join(__dirname, "../.."); let bad = 0;
const ok = (n, x) => { console.log((x ? "  좋음 " : "! 안 됨 ") + n); if (!x) bad++; }, wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const T = await dev(root, { way: "tag", ios: true, noReal: true }), w = T.w, G = T.GB, reg = () => G.sfx._debug().reg, first = reg().cut_leaf.gen(0), pad = n => { const d = new Float32Array(T.real.length + n); d.set(T.real, n); return d; };
  let got = 0, fail = true, old = true; const S = G.layout.settings();
  w.fetch = u => { got++; return fail ? Promise.reject(new Error("no net")) : Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)) }); };
  w.OfflineAudioContext = class { decodeAudioData(b, a, n) { const q = { getChannelData: () => pad(1105) }; if (old) { a(q); return undefined; } return Promise.resolve(q); } };
  S.sound = false; G.sndReal.load(); ok("소리를 꺼 두면 안 받아요", got === 0 && G.sndReal.state() === "아직");
  S.sound = true; T.first(); T.step(300); G.sfx.play("cut_leaf"); G.sfx.play("squirt"); T.step(200); ok("받기 전에는 빚은 소리", reg().cut_leaf.n === 4 && T.rec.length > 0);
  G.sndReal.load(); await wait(30); ok("못 받아도 빚은 소리 그대로: " + G.sndReal.state(), got === 1 && /못 받음/.test(G.sndReal.state()) && reg().cut_leaf.n === 4);
  G.sndReal.use(T.real); const a = reg().cut_leaf.gen(0); G.sndReal.use(pad(1105)); const b = reg().cut_leaf.gen(0); let df = 0, bg = 0; a.forEach((x, i) => { df = Math.max(df, Math.abs(x - b[i])); bg = Math.max(bg, Math.abs(x)); });
  ok("앞에 빈 데가 붙어도 같은 소리", df < 1e-6 && bg > 0.2); ok("빚은 소리와 달라졌어요", a.length !== first.length);
  G.sfx.play("cut_leaf"); T.step(300); G.sfx.play("cut_leaf"); T.step(300); const pc = G.sfx._debug().pcm; ok("먼저 만든 것은 버리고 새로 만들어요", Object.keys(pc).filter(k => /^cut_leaf/.test(k)).every(k => pc[k].length === a.length));
  ok("칼, 너클, 채찍은 그대로", !G.sndReal.names.some(n => /^(swing|whip)$/.test(n)));
  { const d = reg().saber.gen(0), w2 = 1102; let m = 0, at = 0; for (let i = 0; i + w2 < d.length; i += 220) { let s = 0; for (let j = i; j < i + w2; j++) s += d[j] * d[j]; if (s > m) { m = s; at = (i + w2 / 2) / 44100; } } ok("광선검이 가장 센 때 " + at.toFixed(2) + "초 (맞는 때 0.33초)", at > 0.22 && at < 0.36); }
  const T2 = await dev(root, { way: "web", noReal: true }); T2.w.fetch = w.fetch; T2.w.OfflineAudioContext = w.OfflineAudioContext; fail = false; for (old of [true, false]) { if (!old) break; T2.GB.sndReal.load(); await wait(60); } ok("받아서 끼우기(옛 방식): " + T2.GB.sndReal.state(), T2.GB.sfx._debug().reg.cut_leaf.n === 9);
  const T3 = await dev(root, { way: "web", noReal: true }); T3.w.fetch = w.fetch; T3.w.OfflineAudioContext = w.OfflineAudioContext; old = false; T3.GB.sndReal.load(); await wait(60); ok("받아서 끼우기(요즘 방식): " + T3.GB.sndReal.state(), T3.GB.sfx._debug().reg.bed_pan3.n === 3 && T3.GB.sndReal.state() === "바꿈");
  console.log(bad ? bad + "개 안 됨" : "모두 좋음"); process.exit(bad ? 1 : 0);
})();
