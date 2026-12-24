// 코드가 부르는 소리 이름이 모두 있는지, 아무도 안 부르는 소리는 무엇인지. 쓰기: node tests/snd/names.js
var fs = require("fs"), path = require("path"), root = path.join(__dirname, "../.."), M = require("./measure.js"), REG = M.REG, used = {}, bad = [];
function walk(d) { fs.readdirSync(d).forEach(function (f) { var p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (/\.js$/.test(f)) look(p); }); }
function look(p) {
  var s = fs.readFileSync(p, "utf8"), rel = path.relative(root, p); if (/^js\/(snd\/(kit|ui|shop|battle|cry)|cook\/snd)\.js$/.test(rel)) return;
  if (rel === "js/sound.js") return;
  var lab = /snd-lab/.test(rel), re = lab ? /\b(?:hit|hold|four|bed)\(/g : /(?:\bsfx(?:\.(?:play|bed|soft))?|\bsnd|\bsnd)\(/g, m;
  while ((m = re.exec(s))) { var i = m.index + m[0].length, d = 1, a = i; while (d && a < s.length) { if (s[a] === "(") d++; else if (s[a] === ")") d--; a++; }
    var arg = s.slice(i, a - 1).replace(/=== "[a-z_0-9]+"|!== "[a-z_0-9]+"|\.k === "[^"]*"/g, ""); (arg.match(/"[a-z][a-z_0-9]*"/g) || []).forEach(function (q) { q = q.slice(1, -1); used[q] = 1; if (!REG[q] && !/^test\d/.test(q)) { if (!Object.keys(REG).some(function (k) { return k.indexOf(q) === 0 && /_$|^star$|^bed_/.test(q); })) bad.push(rel + ": " + q); } }); }
  (s.match(/"[a-z][a-z_0-9]*"/g) || []).forEach(function (q) { q = q.slice(1, -1); if (REG[q]) used[q] = 1; });
}
walk(path.join(root, "js"));
if (bad.length) console.log("없는 이름:\n  " + bad.join("\n  ")); else console.log("부르는 이름은 모두 있어요");
console.log("바로 안 보이는 이름:", Object.keys(REG).filter(function (k) { return !used[k]; }).join(" "));
process.exitCode = bad.length ? 1 : 0;
