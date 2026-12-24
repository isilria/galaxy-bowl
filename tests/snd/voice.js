// 말소리 재 보기: node tests/snd/voice.js [wav 를 둘 곳]. 인물마다 길이, 크기, 봉우리, 높이, 폰이 못 내는 낮은 소리 비율, 빚는 시간 (귀로 못 들으니 숫자로)
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "../.."), M = require("./measure.js"), out = process.argv[2]; let bad = 0;
(0, eval)(fs.readFileSync(path.join(root, "js/snd/voice.js"), "utf8")); const V = GB.voice, K = GB.sndKit, R = K.R, db = x => 20 * Math.log10(x + 1e-9);
const SAY = { owner: ["주인님, 12일차 보고드려요. 손님 23명이 드시고 가셨고, ₵640 벌었어요. 오늘 최고 연속은 4번이에요.", 38], dok: ["나는 소금 바다에서 자랐네. 일이 끝나면 다 같이 운석 갑각을 소금에 묻어 구워 먹었지.", 34], opal: ["어릴 적 빛의 밤에는 얼음을 곱게 갈아 꿀을 뿌려 먹었어요. 입안에서 색이 바뀌었죠.", 34], nari: ["손이 빨라요! 원정도 계속 같이 갈래요.", 17], dodam: ["볶음은 자신 있어요. 원정은 무서워서 가게만 볼게요.", 17], rock: ["…화덕, 맡겨 주시오.", 17], pebble: ["느려도 접시는 안 깨뜨려!", 17], ciel: ["디저트라면 저예요! 앗, 접시…", 17], bandi: ["제 머리칼 빛나죠? 손님도 금방 모여요.", 17], terran: ["캬, 하루 피로가 싹 가시네요!", 17], krag: ["크하하! 이 맛이지!", 17], lumina: ["반짝반짝, 마음까지 녹아요.", 17] };
// 높이: 자기 상관 (40ms 창)
function pitch(d, at) { const n = 1764; let best = 0, lag = 0, e = 0; for (let i = 0; i < n; i++) e += d[at + i] * d[at + i]; if (e < 1e-3) return 0; for (let L = Math.floor(R / 900); L < R / 65; L++) { let s = 0; for (let i = 0; i < n; i++) s += d[at + i] * (d[at + i + L] || 0); s /= e; if (s > best * 1.08) { best = s; lag = L; } } return best > 0.45 ? R / lag : 0; }
function wav(f, d) { const B = Buffer.alloc(44 + d.length * 2); B.write("RIFF", 0); B.writeUInt32LE(36 + d.length * 2, 4); B.write("WAVEfmt ", 8); B.writeUInt32LE(16, 16); B.writeUInt16LE(1, 20); B.writeUInt16LE(1, 22); B.writeUInt32LE(R, 24); B.writeUInt32LE(R * 2, 28); B.writeUInt16LE(2, 32); B.writeUInt16LE(16, 34); B.write("data", 36); B.writeUInt32LE(d.length * 2, 40); for (let i = 0; i < d.length; i++) B.writeInt16LE(Math.round(d[i] * 32767), 44 + i * 2); fs.writeFileSync(f, B); }
for (const k in SAY) V.make(k, SAY[k][0], { cps: SAY[k][1] });      // 한 번 데우기
console.log("누구     길이  글자길이 크기   봉우리 높이Hz 낮은% 말하는% 빚기ms");
for (const k in SAY) {
  const [t, cps] = SAY[k], t0 = process.hrtime.bigint(), d = V.make(k, t, { cps }), ms = Number(process.hrtime.bigint() - t0) / 1e6; let pk = 0, nan = 0; d.forEach(x => { pk = Math.max(pk, Math.abs(x)); if (!isFinite(x)) nan++; });
  const P = []; for (let i = 0; i + 2600 < d.length; i += 882) { const f = pitch(d, i); if (f) P.push(f); } P.sort((a, b) => a - b); const hi = K.rms(K.filt(new Float32Array(d), "hp", 450, 0.7)), all = K.rms(d);
  let on = 0, n = 0; for (let i = 0; i + 441 < d.length; i += 441) { let s = 0; for (let j = 0; j < 441; j++) s += d[i + j] * d[i + j]; n++; if (Math.sqrt(s / 441) > 0.006) on++; }
  const low = Math.round((1 - hi * hi / all / all) * 100), same = V.make(k, t, { cps }).every((x, i) => x === d[i]), no = nan || pk > 0.45 || low > 75 || !same || Math.abs(d.length / R - 0.16 - Math.max(0.42, t.length / cps)) > 0.05; if (no) bad++;
  console.log((no ? "!" : " ") + k.padEnd(8), (d.length / R).toFixed(2), (t.length / cps).toFixed(2).padStart(6), db(K.loud(d)).toFixed(1).padStart(7), pk.toFixed(2).padStart(6), String(Math.round(P[P.length >> 1] || 0)).padStart(6), String(low).padStart(5), String(Math.round(on / n * 100)).padStart(5), ms.toFixed(1).padStart(7)); if (out) wav(path.join(out, k + ".wav"), d);
}
["", " ", "…", "?!", "a", "12", "🙂"].forEach(t => { const d = V.make("dok", t, { cps: 34 }); if (![...d].every(isFinite)) { bad++; console.log("! 이상한 글", JSON.stringify(t)); } });
console.log("살펴볼 것", bad); process.exitCode = bad ? 1 : 0;
