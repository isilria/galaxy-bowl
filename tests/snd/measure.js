// node tests/snd/measure.js [찾을 이름] : 효과음을 모두 빚어서 크기, 길이, 높이를 재요 (귀로 못 들으니 숫자로)
// 크기는 폰 스피커가 내는 450Hz 위만, 가장 센 80ms. 봉우리는 0.5 아래, 시작은 25ms 안, 무거운 것은 빚는 데 걸리는 시간도
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "../.."), REG = {};
global.window = global; global.document = { readyState: "loading", addEventListener() {} }; global.addEventListener = () => {};
global.GB = { config: {}, sfx: { add: m => Object.assign(REG, m), swap: m => Object.assign(REG, m), _debug: () => ({ reg: REG }), seg() {}, play() {}, bed() {}, warm() {}, level: () => 0 } };
["js/cook/snd.js", "js/snd/kit.js", "js/snd/ui.js", "js/snd/shop.js", "js/snd/battle.js", "js/snd/real.js", "js/snd/cry.js"].forEach(f => (0, eval)(fs.readFileSync(path.join(root, f), "utf8")));
// 견본 파일은 ffmpeg 로 풀어요. OLD=1 이면 바꾸기 전의 빚은 소리
const real = (f) => { const b = require("child_process").execFileSync("ffmpeg", ["-v", "error", "-i", path.join(root, f || "assets/snd/real.mp3"), "-ar", "44100", "-ac", "1", "-f", "f32le", "-"], { maxBuffer: 1e8 }); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
if (!process.env.OLD && !GB.sndReal.use(real())) console.log("! 견본 자리를 못 찾음");
if (!GB.sndCry.use(real("assets/snd/cry.mp3"))) console.log("! 기합 자리를 못 찾음");
const K = GB.sndKit, R = K.R, db = x => 20 * Math.log10(x + 1e-9);
function look(name, v) {
  const t0 = process.hrtime.bigint(), d = REG[name].gen(v), ms = Number(process.hrtime.bigint() - t0) / 1e6; let pk = 0, bad = 0; d.forEach(x => { pk = Math.max(pk, Math.abs(x)); if (!isFinite(x)) bad++; });
  let on = 0; while (on < d.length && Math.abs(d[on]) < pk * 0.3) on++; let end = d.length; while (end > 1 && Math.abs(d[end - 1]) < pk * 0.01) end--;
  // 대역별 힘: 폰이 못 내는 450Hz 아래 비율, 가운데 높이(영교차)
  const all = K.rms(d), hi = K.rms(K.filt(new Float32Array(d), "hp", 450, 0.7)), top = K.rms(K.filt(new Float32Array(d), "hp", 6000, 0.7)); let z = 0; for (let i = 1; i < end; i++) if (d[i] * d[i - 1] < 0) z++;
  const w = 3528, e = K.filt(new Float32Array(d), "hp", 450, 0.7); let s = 0, m = 0; for (let i = 0; i < e.length; i++) { s += e[i] * e[i]; if (i >= w) s -= e[i - w] * e[i - w]; m = Math.max(m, s); }
  return { d, ms, pk, bad, on: on / R * 1000, len: end / R, loud: db(Math.sqrt(m / w)), low: Math.round((1 - hi * hi / (all * all)) * 100), air: Math.round(top * top / (all * all) * 100), zc: Math.round(z / 2 / (end / R)) };
}
module.exports = { REG, look, K, real };
if (require.main === module) {
  const q = process.argv[2]; let bad = 0, n = 0, sec = 0; console.log("이름          모양 크기   봉우리 시작ms 길이   낮은% 높은% 높이Hz 빚기ms");
  Object.keys(REG).filter(k => !q || new RegExp(q).test(k)).forEach(k => { for (let v = 0; v < (REG[k].n || 1); v++) { const r = look(k, v); n++; sec += r.d.length / R; const no = r.bad || r.pk > 0.6 || (r.on > 60 && !REG[k].bed) || r.low > 60; if (no) bad++; if (v === 0 || no || process.env.ALL) console.log((no ? "!" : " ") + k.padEnd(14), String(v).padEnd(3), r.loud.toFixed(1).padStart(6), r.pk.toFixed(2).padStart(6), r.on.toFixed(0).padStart(6), r.len.toFixed(2).padStart(6), String(r.low).padStart(5), String(r.air).padStart(5), String(r.zc).padStart(6), r.ms.toFixed(1).padStart(7)); } });
  console.log("소리", Object.keys(REG).length, "모양", n, "모두", sec.toFixed(0) + "초", "살펴볼 것", bad);
}
