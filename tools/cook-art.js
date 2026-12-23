/* 조리 화면 그림 도우미 (게임 폴더에서 실행)
   node tools/cook-art.js            → assets/cook 의 그림을 보고 js/cook/art-list.js 를 새로 써요 (이름이 틀린 파일도 알려 줘요)
   node tools/cook-art.js spec <파일> → 3D 작업용 주문서의 이름표를 만들어요 */
var fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."); global.GB = {};
(0, eval)(fs.readFileSync(path.join(root, "js/cook/names.js"), "utf8"));
var N = GB.cookNames, all = {};
N.groups.forEach(function (g) { g.rows.forEach(function (r) { (r[5] === "cook" ? ["_raw", "_done", "_burnt"] : r[5] === "cook2" ? ["_raw", "_done"] : [""]).forEach(function (s) { all[r[0] + s] = 1; }); }); });
if (process.argv[2] === "spec") {
  var out = "", n = 0; N.groups.forEach(function (g) {
    out += "\n### " + g.t + "\n\n| 이름 | 크기(u) | 파일(px, 2배) | 차례 | 설명 |\n|---|---|---|---|---|\n";
    g.rows.forEach(function (r) { var st = r[5] === "cook" ? " + _raw / _done / _burnt" : r[5] === "cook2" ? " + _raw / _done" : ""; n += r[5] === "cook" ? 3 : r[5] === "cook2" ? 2 : 1; out += "| `" + r[0] + "`" + st + " | " + r[1] + "×" + r[2] + " | " + r[1] * 2 + "×" + r[2] * 2 + " | " + r[3] + " | " + r[4] + " |\n"; });
  }); fs.writeFileSync(process.argv[3], out); console.log("그림 " + n + "장");
} else {
  var dir = path.join(root, "assets/cook"), have = fs.readdirSync(dir).filter(function (f) { return /\.webp$/.test(f); }).map(function (f) { return f.slice(0, -5); }).sort(), odd = have.filter(function (f) { return !all[f]; });
  var head = fs.readFileSync(path.join(root, "js/cook/art-list.js"), "utf8").split("GB.cookArtHave")[0];
  fs.writeFileSync(path.join(root, "js/cook/art-list.js"), head + "GB.cookArtHave = {" + have.filter(function (f) { return all[f]; }).map(function (f) { return "\n  " + f + ": 1"; }).join(",") + (have.length ? "\n" : "") + "};\n");
  console.log("넣은 그림 " + (have.length - odd.length) + " / " + Object.keys(all).length); if (odd.length) console.log("이름이 명단에 없어요: " + odd.join(", "));
}
