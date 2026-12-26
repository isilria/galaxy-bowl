// node tests/snd/spell.js : assets/snd/spell.mp3 를 풀어 마법 소리 30개 자리를 찾고, 이름·길이·크기·당김(lead)을 보여요. jsdom 없이 돌아요 (인계서 0-72)
const fs = require("fs"), path = require("path"), cp = require("child_process"), root = path.join(__dirname, "../..");
global.window = global; global.document = { readyState: "complete", addEventListener() {} }; global.GB = { config: { version: "t" } };
const added = {}; GB.sfx = { seg() {}, set() {}, hum() {}, add(m) { Object.assign(added, m); }, warm() {}, level() { return 1; }, play() {}, _debug() { return { reg: {} }; }, swap() {} };
global.setTimeout = () => 0; window.addEventListener = () => {};
for (const f of ["js/cook/snd.js", "js/snd/kit.js", "js/snd/real.js", "js/snd/spell.js"]) (0, eval)(fs.readFileSync(path.join(root, f), "utf8"));
const b = cp.execFileSync("ffmpeg", ["-v", "error", "-i", path.join(root, "assets/snd/spell.mp3"), "-ar", "44100", "-ac", "1", "-f", "f32le", "-"], { maxBuffer: 1e8 });
const d = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
console.log("use", GB.sndSpell.use(d), GB.sndSpell.state(), Object.keys(added).length);
const S = GB.sndSpell; for (const k of S.names()) { const [id, p] = [k.slice(0, -2), k.slice(-1)]; const g = added["sp_" + k].gen(0); let pk = 0; for (const x of g) pk = Math.max(pk, Math.abs(x)); process.stdout.write(k + " lead " + S.lead(id, p).toFixed(2) + " len " + (g.length / 44100).toFixed(2) + " pk " + pk.toFixed(2) + " | "); }
console.log("\nhas tail_h", S.has("tail", "h"), "has ember_c", S.has("ember", "c"));
