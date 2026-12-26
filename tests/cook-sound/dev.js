// 가짜 폰 소리 장치: 진짜 게임을 노드에서 돌리면서, 나가는 소리를 시간 줄 위에 섞어 숫자로 돌려줘요 (귀로는 못 들으니 파형으로 봄)
// jsdom 과 @napi-rs/canvas 필요. 틀은 tests/evening/env.js
const make = require("../evening/env.js"), R = 44100;
module.exports = async function (root, o) {
  const JS = require("jsdom").JSDOM; let W = null; const rec = [], urls = {}; let T = null, uid = 0; const now = () => T ? T.now : 0;
  // 화면이 뜨기 전에 끼워 넣기
  const D0 = Object.getOwnPropertyDescriptor(JS.prototype, "window"); Object.defineProperty(JS.prototype, "window", { configurable: true, get() { const w = D0.get.call(this); if (W !== w) { W = w; hook(w); } return w; } });
  function hook(w) {
    let clock = 0, iv = []; const P = { now: () => now() }; Object.defineProperty(w, "performance", { value: P, configurable: true });
    w.setInterval = (f, ms) => { const q = { on: true }; (function go() { w.setTimeout(() => { if (!q.on) return; f(); go(); }, ms); })(); iv.push(q); return iv.length; }; w.clearInterval = i => { if (iv[i - 1]) iv[i - 1].on = false; };
    if (o.ios) Object.defineProperty(w.navigator, "userAgent", { value: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 Version/27.2 Mobile/15E148 Safari/604.1" });
    w.localStorage.setItem("galaxyBowl.settings.v0", JSON.stringify(Object.assign({ sound: true, volume: o.vol || 0.6 }, o.way ? { sndWay: o.way } : {})));
    w.__hid = false; Object.defineProperty(w.document, "hidden", { get: () => w.__hid, configurable: true });
    w.Blob = class { constructor(p) { this.b = p[0]; } }; w.URL.createObjectURL = b => { const u = "blob:" + ++uid, v = new Int16Array(b.b, 44), f = new Float32Array(v.length); for (let i = 0; i < f.length; i++) f[i] = v[i] / 32768; urls[u] = f; return u; }; w.URL.revokeObjectURL = u => { delete urls[u]; };
    // <audio>: 새 파일이면 45ms(LAT 로 바꿈), 아니면 15ms 늦게. 들쭉날쭉도 조금. volume 은 안 먹음(아이폰처럼)
    const M = w.HTMLMediaElement.prototype, st = new WeakMap(), g = e => { let s = st.get(e); if (!s) st.set(e, s = { src: "", r: null, fresh: true }); return s; };
    const playing = s => s.r && s.r.t1 == null && now() < s.r.t0 + s.r.d.length / R * 1000;
    Object.defineProperty(M, "src", { get() { return g(this).src; }, set(u) { const s = g(this); if (s.r && s.r.t1 == null) s.r.t1 = now(); s.src = u; s.fresh = true; s.r = null; } });
    Object.defineProperty(M, "paused", { get() { const s = g(this); return !s.r || s.r.t1 != null || !playing(s); } }); Object.defineProperty(M, "ended", { get() { const s = g(this); return !!s.r && s.r.t1 == null && !playing(s); } });
    Object.defineProperty(M, "currentTime", { get() { const s = g(this); return s.r ? Math.max(0, now() - s.r.t0) / 1000 : 0; }, set() { const s = g(this); if (s.r && s.r.t1 == null) s.r.t1 = now(); s.r = null; } });
    M.play = function () { const s = g(this), d = urls[s.src]; if (!d) return Promise.reject(Object.assign(new Error("no src " + s.src), { name: "NotSupportedError" })); if (playing(s)) return Promise.resolve(); s.r = { fresh: s.fresh, call: now(), t0: now() + (s.fresh ? +process.env.LAT || 45 : 15) + Math.random() * 20, t1: null, d, g: 1, bed: d.length > R * 2.5 }; s.fresh = false; if (d.length > 2300) rec.push(s.r); return Promise.resolve(); };
    M.pause = function () { const s = g(this); if (s.r && s.r.t1 == null) s.r.t1 = now(); };
    // 웹 오디오: 버퍼 소리만 섞어요 (떨림판 소리는 셈에서 빠짐)
    class Param { constructor(v) { this.v = v; this.ev = []; } get value() { return this.at(now()); } set value(x) { this.v = x; } at(t) { let v = this.v, p = 0; for (const e of this.ev) { if (e.k === "s") { if (t < e.t) break; v = e.v; p = e.t; } else if (t >= e.t) v = e.v; else if (t > p) { v = v + (e.v - v) * (t - p) / (e.t - p); break; } } return v; } setValueAtTime(v, t) { this.ev.push({ k: "s", v, t: t * 1000 + base }); } linearRampToValueAtTime(v, t) { this.ev.push({ k: "r", v, t: t * 1000 + base }); } exponentialRampToValueAtTime() {} setTargetAtTime() {} cancelScheduledValues() { this.ev = []; } }
    let base = 0; const node = x => Object.assign({ connect(t) { this.to = t; }, start() {}, stop() {}, disconnect() {} }, x);
    w.AudioContext = class { constructor() { base = now(); this.state = "running"; this.sampleRate = 48000; this.destination = {}; } get currentTime() { return (now() - base) / 1000; } resume() { this.state = "running"; return Promise.resolve(); } suspend() { this.state = "suspended"; rec.forEach(r => { if (r.web && r.t1 == null && r.t0 + r.d.length / R * 1000 > now()) r.t1 = now(); }); return Promise.resolve(); } close() { this.state = "closed"; return Promise.resolve(); }
      createBuffer(c, n) { const d = new Float32Array(n); return { d, getChannelData: () => d }; } createGain() { return node({ gain: new Param(1) }); } createOscillator() { return node({ frequency: new Param(1) }); } createBiquadFilter() { return node({ frequency: new Param(1), Q: new Param(1) }); } createDynamicsCompressor() { return node({ threshold: {}, knee: {}, ratio: {}, attack: {}, release: {} }); }
      createMediaStreamDestination() { return node({ stream: {} }); }
      createBufferSource() { return node({ start() { const b = this.buffer; if (b.d.length < 2300 || !this.to || !this.to.gain) return; this.r = { t0: now(), t1: null, d: b.d, g: 2, env: this.to.gain, web: true, bed: b.d.length > R * 2.5 }; rec.push(this.r); }, stop(t) { if (this.r && t) this.r.t1 = t * 1000 + base; } }); } };
    if (o.way === "stream") Object.defineProperty(M, "srcObject", { set() {}, get() { return null; } });
    w.OfflineAudioContext = undefined; w.webkitOfflineAudioContext = undefined; w.fetch = () => Promise.reject(new Error("no net"));
  }
  T = await make(root, Object.assign({ w: 844, h: 390 }, o)); Object.defineProperty(JS.prototype, "window", D0);
  T.rec = rec; T.R = R;
  // 맥 견본 소리(js/snd/real.js)까지 끼운 채로 시험해요. OLD=1 이면 못 받았을 때처럼 빚은 소리로
  if (!process.env.OLD) { const b = require("child_process").execFileSync("ffmpeg", ["-v", "error", "-i", root + "/assets/snd/real.mp3", "-ar", "44100", "-ac", "1", "-f", "f32le", "-"], { maxBuffer: 1e8 }); T.real = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); if (!o.noReal && !T.GB.sndReal.use(T.real)) throw new Error("견본 자리를 못 찾음");
    if (T.GB.sndCry && !o.noReal) { const c = require("child_process").execFileSync("ffmpeg", ["-v", "error", "-i", root + "/assets/snd/cry.mp3", "-ar", "44100", "-ac", "1", "-f", "f32le", "-"], { maxBuffer: 1e8 }); T.cry = new Float32Array(c.buffer.slice(c.byteOffset, c.byteOffset + c.length)); if (!T.GB.sndCry.use(T.cry)) throw new Error("기합 자리를 못 찾음"); } }
  // a~b(ms) 사이에 나간 소리를 섞어요. only: "bed" 면 이어지는 소리만
  T.mix = (a, b, only) => { const n = Math.round((b - a) / 1000 * R), out = new Float32Array(n); rec.forEach(r => { if (only === "bed" && !r.bed) return; const s = Math.round((r.t0 - a) / 1000 * R), e = r.t1 == null ? 1e12 : Math.round((r.t1 - a) / 1000 * R); let k = r.g; for (let i = Math.max(0, -s); i < r.d.length; i++) { const j = s + i; if (j >= n || j >= e) break; if (r.env && (i & 63) === 0 || i === Math.max(0, -s)) k = r.env ? r.g * r.env.at(a + j / R * 1000) : r.g; out[j] += r.d[i] * k; } }); return out; };
  T.db = (a, b, only) => { const d = T.mix(a, b, only); let s = 0; for (const x of d) s += x * x; return 10 * Math.log10(s / d.length + 1e-12); };
  T.env = (a, b, st, only) => { const d = T.mix(a, b, only), n = Math.round(st / 1000 * R), r = []; for (let i = 0; i + n <= d.length; i += n) { let s = 0; for (let j = i; j < i + n; j++) s += d[j] * d[j]; r.push(Math.round(10 * Math.log10(s / n + 1e-12))); } return r; };
  T.peak = (a, b) => { let m = 0; for (const x of T.mix(a, b)) m = Math.max(m, Math.abs(x)); return m; };
  T.wav = (f, a, b) => { const d = T.mix(a, b), B = Buffer.alloc(44 + d.length * 2); B.write("RIFF", 0); B.writeUInt32LE(36 + d.length * 2, 4); B.write("WAVEfmt ", 8); B.writeUInt32LE(16, 16); B.writeUInt16LE(1, 20); B.writeUInt16LE(1, 22); B.writeUInt32LE(R, 24); B.writeUInt32LE(R * 2, 28); B.writeUInt16LE(2, 32); B.writeUInt16LE(16, 34); B.write("data", 36); B.writeUInt32LE(d.length * 2, 40); for (let i = 0; i < d.length; i++) B.writeInt16LE(Math.round(Math.max(-1, Math.min(1, d[i])) * 32767), 44 + i * 2); require("fs").writeFileSync(f, B); };
  T.first = () => { const e = new T.w.MouseEvent("click", { bubbles: true }); T.d.body.dispatchEvent(e); };      // 첫 터치
  // 요리의 한 동작으로 바로 가기. kind 는 그릇, put 은 그릇에 담을 것
  T.cook = (dish, step, kind, put) => { const G = T.GB; G.go("cook", { dish }); T.step(400); const st = G.scenes.cook._st(), i = st.steps.findIndex(s => s.kind === step); if (kind) { const v = st.X.b.vessel = G.cookBench.vessel(kind); (put || []).forEach(q => G.cookBench.add(v, q[0], q[1])); } st.X.lit = 1; st.results = st.steps.slice(0, i).map(() => "좋음"); st.i = i; G.cookEngine.start(st.X, st.steps[i]); return st; };
  return T;
};
