// 새 직원 셋과 장비: 고를 수 있는 곳에 안 나오는지, 저장에 억지로 끼워도 가게와 상태창이 멀쩡한지. 원정에 가는 넷은 옷 열 벌과 무기를 모두 껴 보고 상태창과 공방 그림 확인
// NODE_PATH=<jsdom·@napi-rs/canvas 자리> node tests/crew/gear.js
const root = require("path").join(__dirname, "../.."), env = require(root + "/tests/auto/env.js");
(async () => {
  const T = await env(root, { w: 951, h: 669, fake: true, ms: 40 }), G = T.GB; await T.load(20); G.state.startAt(16); const s = G.state.get(), out = [];
  const bad = w => { const e = T.errs.concat(G.stage.errs); if (e.length) { out.push(w + ": " + String(e[0].stack || e[0]).split("\n").slice(0, 3).join(" | ")); T.errs.length = 0; G.stage.errs.length = 0; } };
  const all = Object.keys(G.bdata.GEAR); all.forEach(id => { try { G.crew.buyGear(id); } catch (e) { out.push("사기 " + id + " " + e.message); } }); s.cash = 99999;
  ["nari", "rock", "ciel", "dodam", "pebble", "bandi"].forEach(k => { if (!s.staff[k].hired) G.crew.hire(k); }); s.shopStage = 3;
  G.go("gear"); T.step(600); const names = [...T.d.querySelectorAll(".g-who button")].map(b => b.getAttribute("aria-label")); if (names.join() !== "지점장,나리,바위돌,시엘") out.push("공방에 나온 사람 " + names); bad("공방");
  let n = 0;
  for (const k of ["owner", "nari", "rock", "ciel", "dodam", "pebble", "bandi"]) for (const g of s.gear.slice()) {
    G.crew.wear(g, k); n++; const cv = T.d.createElement("canvas"); cv.width = cv.height = 200; const c = cv.getContext("2d");
    for (const p of [0, .3, .7]) for (const a of ["p", "a", "m", null]) try { if (G.bdata.HERO[k]) G.bart.unit(c, { id: G.bdata.HERO[k].id, key: k, side: 0, uid: k }, 100, 180, 150, 1 + p, { vx: 1, vy: 0, iso: true, act: a && { k: a, p, pose: "sword" } }); else G.spr.stand && G.spr.stand(c, k, 100, 180, 1); } catch (e) { out.push(k + " " + g.id + " " + e.message); }
    if (n % 5 === 0 || !G.bdata.HERO[k]) { G.status.open(k, {}); T.step(120); G.ui.closeAll(); T.step(300); bad(k + " " + g.id + " 상태창"); }
    if (n % 30 === 0) await new Promise(r => setTimeout(r, 20));
  }
  G.state.save(); G.state.load(); G.go("shop"); T.step(900); await T.load(20); try { G.scenes.shop._debug.open(); } catch (e) { out.push("영업 " + e.message); } for (let i = 0; i < 20; i++) T.step(1000); bad("영업");
  console.log(out.length ? "문제 " + out.length + "\n" + out.slice(0, 8).join("\n") : "모두 괜찮음", "장비", all.length, "끼워 본 수", n); process.exit(out.length ? 1 : 0);
})().catch(e => { console.log("FAIL", e.stack); process.exit(1); });
