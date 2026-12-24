// 산타 모자와 트리가 한국 시간 그날만 켜지는지, 켜 둔 채 자정을 넘기면 벗는지, 모자 그림이 없으면 원래 그림으로 가는지: node tests/xmas/day.js
const env = require("../evening/env"), path = require("path"), R = path.join(__dirname, "..", "..");
let bad = 0; const ok = (n, v) => { console.log(v ? "  ok " : "  X  ", n); if (!v) bad++; };
const names = GB => ["owner", "nari", "rock", "ciel"].map(k => GB.spr.load(k, "s"));
(async () => {
  const T = await env(R, {}), GB = T.GB, D = T.w.eval("Date"), X = GB.xmas, at = async s => { const t = Date.parse(s); D.now = () => t; X.check(); await T.load(20); };
  ok("보통 날(1970)은 꺼짐", !X.on() && !X.spot(1));
  await at("2026-12-24T23:59:50+09:00"); ok("24일 23:59:50 꺼짐", !X.on());
  await at("2026-12-25T00:00:10+09:00"); ok("25일 00:00:10 켜짐", X.on() && [1, 2, 3].every(n => X.spot(n))); ok("모자 그림 표와 주소", GB.sprData.who.owner.s === GB.xmasData.who.owner && /xmas\/owner_s/.test(X.spr("owner", "s")) && !X.spr("owner", "b")); names(GB); await T.load(20); ok("네 명 모자 그림이 옴", names(GB).every(r => r.ok && r.img.src.includes("xmas/")));
  const f = GB.assets.load("face_nari_normal"); await T.load(20); ok("얼굴도 모자", f.ok && f.img.src.includes("xmas/"));
  await at("2026-12-25T23:59:50+09:00"); ok("25일 23:59:50 켜짐", X.on());
  await at("2026-12-26T00:00:10+09:00"); ok("26일 00:00:10 저절로 꺼짐", !X.on() && !X.spot(1)); names(GB); GB.assets.load("face_nari_normal"); await T.load(20); ok("원래 그림으로", names(GB).every(r => r.ok && !r.img.src.includes("xmas/")) && !GB.assets.load("face_nari_normal").img.src.includes("xmas/"));
  await at("2027-12-25T12:00:00+09:00"); ok("내년 25일은 꺼짐 (DAYS 에 더하면 켜짐)", !X.on()); X.DAYS.push("2027-12-25"); await at("2027-12-25T12:00:30+09:00"); ok("DAYS 에 더하니 켜짐", X.on());
  const same = ["owner", "nari", "rock", "ciel"].every(k => { const a = Object.keys(GB.xmasData.who[k]).sort().join(); return a === Object.keys((GB.sprData.who[k].s === GB.xmasData.who[k] ? T0 : GB.sprData).who[k].s).sort().join(); }); ok("칸 이름이 원래 표와 같음", same);
  const U = await env(R, { q: "?xmas=1" }), G2 = U.GB; G2.spr.forget(["nari"], "s"); G2.xmas.fail("nari"); G2.spr.load("nari", "s"); await U.load(20); ok("모자 그림이 안 오면 원래 그림", G2.spr.ready("nari", "s") && !G2.spr.load("nari", "s").img.src.includes("xmas/") && G2.xmas.on());
  const N = await env(R, { q: "?xmas=0" }); ok("?xmas=0 은 꺼짐", !N.GB.xmas.on()); ok("오류 없음", !T.errs.length && !U.errs.length && !N.errs.length); console.log(T.errs.slice(0, 2)); process.exit(bad ? 1 : 0);
})();
let T0; { const g = {}; new Function("GB", require("fs").readFileSync(path.join(R, "js/sprites-data.js"), "utf8"))(g); T0 = g.sprData; }
