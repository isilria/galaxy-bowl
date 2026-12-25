// 상태창(js/status.js): 낮, 원정 준비, 공방, 영업 전·중, 전투에서 열리는지, 사람과 탭 모두 오류 없이 나오는지, 보는 동안 가게와 전투가 멈추고 저장이 안 바뀌는지
// NODE_PATH=tests/snd/shim:<@napi-rs/canvas 자리> node tests/status.js [shop|battle] (둘을 한꺼번에 돌리면 메모리를 많이 써요)
process.env.OLD = "1"; const env = require("./cook-sound/dev"), path = require("path"), R = path.join(__dirname, ".."), part = process.argv[2] || ""; let bad = 0; const ok = (n, v, x) => { console.log(v ? "  ok " : "  X  ", n, x === undefined ? "" : JSON.stringify(x)); if (!v) bad++; };
(async () => {
  const T = await env(R, { w: 951, h: 669 }), G = T.GB, d = T.d, st = () => d.querySelector(".stw"), btn = (re, r) => [...(r || d).querySelectorAll("button")].filter(b => re.test(b.textContent)).pop();
  G.state.startAt(16); const s = G.state.get(); ["dodam", "pebble", "ciel", "bandi"].forEach(k => G.crew.hire(k)); Object.keys(G.data.ING).forEach(k => s.stock[k] = 30);
  s.party.owner = { lv: 10, xp: 0, traits: { 3: "war", 6: "shop" } }; s.party.rock.lv = 4; s.party.rock.xp = 60; s.cond.rock = { fat: 82, mor: 85, tips: 0 }; s.mastery = { dish_float_friedrice: 5, dish_tube_soup: 2, dish_star_riceball: 1 };
  Object.keys(G.bdata.GEAR).forEach((id, i) => { if (i % 4 === 0) G.crew.wear(G.crew.buyGear(id), ["owner", "nari", "rock", "ciel"][i % 3]); });
  const look = async (nm, shut) => {
    ok(nm + ": 열림", !!st() && G.status.isOpen()); if (!st()) return; const keep = JSON.stringify(s); let n = 0, bads = [];
    const faces = st().querySelectorAll(".stw-w button").length; for (let i = 0; i < faces; i++) { st().querySelectorAll(".stw-w button")[i].click(); const tabs = st().querySelectorAll(".seg button").length; for (let j = 0; j < tabs; j++) { st().querySelectorAll(".seg button")[j].click(); T.step(150); n++; const t = st().textContent; if (/undefined|NaN|null|\[object/.test(t) || st().querySelector(".stw-c").children.length < 3) bads.push([i, j, t.slice(0, 200)]); } }
    ok(nm + ": 사람 " + faces + "명, 쪽 " + n + "개", faces >= 4 && !bads.length, bads.slice(0, 2)); ok(nm + ": 저장이 안 바뀜", JSON.stringify(s) === keep); if (shut !== false) { btn(/닫기/, st()).click(); T.step(400); ok(nm + ": 닫힘", !G.status.isOpen() && !st()); }
  };
  if (part !== "battle") {
  G.go("day"); T.step(1500); G.ui.closeAll(); T.step(400); await T.load(20); btn(/^상태$/).click(); T.step(300); await look("낮");
  for (const n of ["hunt", "gear", "market", "hire", "shop"]) { G.go(n); T.step(900); ok(n + ": 정보줄 단추", d.getElementById("btn-status").style.display !== "none"); d.getElementById("btn-status").click(); T.step(300); await look(n); }
  G.go("hunt"); T.step(900); { const z = G.stage.size(); G.current.tap(z.w / 2 + 20, z.h * 0.9); T.step(300); ok("원정 준비에서 사람 누르기", !!st()); G.status.close(); T.step(400); }
  G.go("shop"); T.step(900); const D = G.scenes.shop._debug; D.open(); T.step(4000); const rt = D.rt(); btn(/^상태$/).click(); T.step(200); const t0 = rt.t; T.step(5000); ok("영업: 보는 동안 멈춤", rt.t === t0 && t0 > 0, [t0, rt.t]); ok("영업: 지금 하는 일", /지금: /.test(st().textContent)); await look("영업"); const t1 = rt.t; T.step(1000); ok("영업: 닫으면 다시 감", rt.t > t1);
  { let hit = 0; for (let y = 0; y < 660 && !hit; y += 14) for (let x = 0; x < 940 && !hit; x += 14) { G.current.tap(x, y); T.step(20); if (G.status.isOpen()) hit = 1; else if (d.querySelector(".balloon")) { G.ui.closeAll(); T.step(300); } } ok("영업: 사람을 누르면 열림", !!hit); G.status.close(); T.step(400); }
  }
  if (part !== "shop") {
  G.scenes.battle2.draw = () => {}; G.state.startAt(16); const s2 = G.state.get(); s2.party.nari.lv = 5; const l = ["owner", "nari", "rock"]; G.go("battle2", { practice: true, nx: true, map: "pipes1", name: "시험", week: 2, seed: 7, party: l.map(k => ({ key: k, rec: G.hunt.rec(k) })), items: [] }); T.step(1500); G.ui.closeAll(); T.step(400); await T.load(20);
  const B = G.scenes.battle2._debug.b(); T.step(3000); d.querySelector(".b2-st").click(); T.step(300); ok("전투: 고른 사람이 나옴", G.status._debug().who === B.sel, [B.sel]); ok("전투: 체력 막대", /체력/.test(st().querySelector(".stw-l").textContent) && !!btn(/전투 기록/, st())); { const u = B.S.units.find(q => q.key === "nari"); G.status._debug().set("nari", "stat"); ok("전투: 값이 그 판과 같음", G.status._debug().sums("nari").hp === u.max && /레벨 5/.test(st().textContent)); }
  { const f = JSON.stringify(s2); btn(/전투 기록/, st()).click(); T.step(500); ok("전투 기록으로", /전투 기록/.test(d.querySelector(".balloon .b-title").textContent) && !G.status.isOpen()); G.ui.closeAll(); T.step(400); ok("전투: 저장 그대로", JSON.stringify(s2) === f); }
  G.scenes.battle2._debug.end && G.scenes.battle2._debug.end(); T.step(120); { const busy = B.busy; G.status.open("owner", {}); const p = B.p, q = B.queue.length; T.step(3000); ok("전투: 몬스터 차례도 멈춤", busy && B.p === p && B.queue.length === q, [busy, q]); G.status.close(); T.step(3000); ok("전투: 닫으면 이어 감", B.queue.length !== q || B.p !== p); }
  }
  G.status.open("owner", {}); G.go("title"); T.step(800); ok("화면이 바뀌면 닫힘", !G.status.isOpen()); ok("오류 없음", !T.errs.length, [...new Set(T.errs.map(e => String(e && e.stack || e).slice(0, 300)))].slice(0, 4)); process.exit(bad ? 1 : 0);
})().catch(e => { console.log("실패", e.stack); process.exit(1); });
