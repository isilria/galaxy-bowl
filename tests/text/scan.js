// 글자 오류 찾기 (0.9.3): 진짜 영업 코드로 며칠씩 돌리며 아침 소식·토스트·풍선창·조사 붙인 글에 undefined, NaN, 빈 괄호, 두 칸 띄움이 있나 봐요. 쓰기: node tests/text/scan.js [시드] [첫날] [끝날] (RUNS=판수)
const path = require("path"), fs = require("fs"), root = process.env.ROOT || path.join(__dirname, "../..");
const seed = +process.argv[2] || 3, from = +process.argv[3] || 1, to = +process.argv[4] || 28;
const w = require(root + "/tests/chapter/node-env")(root, seed), GB = w.GB;
const BAD = /undefined|NaN|\[object|null(?![a-z가-힣])|Infinity|\(\s*\)|  +[가-힣]|^\s*[을를이가은는과와]\s/;
const found = new Map(); let where = "";
let seen = 0; function see(t, src) { if (typeof t !== "string") return; seen++; if (BAD.test(t)) { const k = t.replace(/\d+/g, "#"); if (!found.has(k)) found.set(k, { t, src, where }); } }
const el0 = GB.ui.el; GB.ui.el = function (tag, p, kids) { if (p && typeof p === "object") { see(p.text, "el"); see(p["aria-label"], "aria"); see(p.title, "title"); } if (Array.isArray(kids)) kids.forEach(k => see(k, "kid")); else see(kids, "kid"); return el0.apply(this, arguments); };
["text", "title"].forEach(f => { const o = GB.ui[f]; if (o) GB.ui[f] = function (t) { see(t, f); return o.apply(this, arguments); }; });
GB.ui.toast = t => see(t, "toast");
const bl = GB.ui.balloon; GB.ui.balloon = o => { see(o.title, "balloon"); (o.buttons || []).forEach(b => see(b.label, "btn")); return bl(o); };
const ctn = w.document.createTextNode; w.document.createTextNode = t => { see(t, "textnode"); return ctn(t); };
const jo = GB.ui.josa; GB.ui.josa = function (a, b) { const r = jo(a, b); see(r, "josa(" + b + ")"); return r; };
const src = fs.readFileSync(root + "/tests/chapter/weeks.mjs", "utf8"), body = src.match(/p\.evaluate\((P=>\{[\s\S]*?\n \}),Object\.assign/)[1].replace("for(let d=1; d<=28; d++){", "for(let d=__F; d<=__T; d++){ __W(d);").replace("st.reset();", "__S();").replace("if(d<28) st.newDay();", "__N(d);").replace("if(s.failed){ failed=d; break; }", "");
w.__W = d => { where = "d" + d; const s = GB.state.get(), L = []; ["trip", "reg", "ch2", "evt"].forEach(k => { try { GB[k] && GB[k].news && GB[k].news(s, L); } catch (e) { see("ERR news " + k + " " + e.message, "err"); } }); L.forEach(t => see(t, "news")); };
w.__S = () => { GB.state.reset(); if (from > 1) GB.state.startAt(from); };
w.__N = d => { if (d < to) GB.state.newDay(); };
const P = w.run("(" + body.replace("__F", from).replace("__T", to) + ")");
for (let r = 0; r < (+process.env.RUNS || 2); r++) { try { P({ trips: 3, some: .5, care: 1, wipe: .4, gear: 250, s3: .6, hand: 5, late: 1, smart: 1 }); } catch (e) { console.log("run err", e.stack.slice(0, 300)); } }
for (const [k, v] of found) console.log(v.where, v.src, "|", v.t.slice(0, 200));
console.log("done", found.size, "seen", seen, "day", GB.state.get().day, "cash", Math.round(GB.state.get().cash), "hired", GB.state.hiredList().join(","));
