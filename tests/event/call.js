// 요리 중 사건 (0.9.3): 직접 조리하는 동안 사건이 생기면 "사장님! 사장님!" 창이 뜨고 가게가 멈추는지, 대답·맡기기가 되는지. NODE_PATH=jsdom·@napi-rs/canvas 있는 곳 node tests/event/call.js <group|power|kid|dash> <yes|no|hand>
const root=process.env.ROOT||require("path").join(__dirname,"../.."), env = require(root+"/tests/auto/env.js"), kind = process.argv[2] || "group", pick = process.argv[3] || "yes", shot = process.argv[4];
(async () => {
  const T = await env(root, { w: 951, h: 669, fake: !shot, ms: 1000/60, q:"?sg=0&xmas=0" }), G = T.GB, d = T.d; await T.load(20);
  const st = G.state; st.startAt(12); const s = st.get(); s.shopStage = 2; s.cash = 3000; Object.keys(G.data.ING).forEach(k => { if (G.data.ING[k].market) st.addStock(k, 20); });
  G.crew.hire("nari"); G.crew.hire("rock"); s.today.news = true; delete s.today.ev; const ev = G.evt.today(); Object.assign(ev, { am: null, pm: kind === "group" || kind === "power" || kind === "kid" || kind === "dash" ? kind : null, pop: null, duri: false, insp: false, calm: false });
  G.go("shop"); T.step(400); G.scenes.shop._debug.open(); T.step(300); const rt = G.scenes.shop._debug.rt();
  let n = 0; while (!G.shopApi.tickets().some(t => t.st === "queue") && n++ < 4000) G.shopApi.tick(0.1);
  const tk = G.shopApi.tickets().find(t => t.st === "queue"); G.shopApi.take(tk.id); G.go("cook", { uid: tk.id, dish: tk.dish, name: tk.name }); T.step(600);
  console.log("cook", G.currentName, tk.name);
  // 사건이 생길 때까지 시간을 흘려요 (조리 화면은 가게 시간을 느리게 돌려요)
  const want = { group: () => rt.ev.group && rt.ev.group.st === "ask", power: () => rt.ev.power && rt.ev.power.st === "on", kid: () => rt.walkers.some(w => w.evt === "kid" && w.called), dash: () => rt.guests.some(g => g.state === "dash") };
  if (kind === "dash") { G.evt.RULE.dash.chance = 1; }
  n = 0; while (!want[kind]() && n++ < 20000) { G.shopApi.tick(0.1); }
  console.log("event", kind, want[kind](), "pending", G.cookCall.pending());
  T.step(300); const b = d.querySelector(".balloon.ev-call"); console.log("balloon", !!b, b && b.textContent.replace(/\s+/g, " ").slice(0, 300));
  if (shot) { T.step(400); T.shot(shot); }
  const btns = b ? [...b.querySelectorAll(".b-buttons button")] : []; console.log("buttons", btns.map(x => x.textContent));
  const t0 = rt.t; T.step(1000); console.log("paused (shop time)", (rt.t - t0).toFixed(2));
  const bt = pick === "yes" ? btns[0] : pick === "no" ? btns[1] : btns[btns.length - 1]; if (bt) T.tap(bt); T.step(600);
  const t = G.shopApi.ticket(tk.id); console.log("after", pick, "scene", G.currentName, "ticket", t && t.st, t && t.by && t.by.info.name, "t", t && t.t && t.t.toFixed(2), "log", JSON.stringify(rt.ev.log), "group", rt.ev.group && rt.ev.group.st);
  console.log("errs", T.errs.slice(0, 2), G.stage.errs.slice(0, 2)); process.exit(0);
})().catch(e => { console.log("fail", e.stack); process.exit(1); });
