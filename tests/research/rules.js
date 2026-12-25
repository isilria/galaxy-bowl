// 밤 실험 규칙: 기획서 예시, 모든 조합의 힌트, 절반 돌려주기, 세 번 실패, 특별 요리 잠금, 예전 저장. NODE_PATH=<jsdom·@napi-rs/canvas> node tests/research/rules.js
const root = require("path").join(__dirname, "../.."), env = require(root + "/tests/auto/env.js"), A = require("assert");
(async () => {
  const T = await env(root, { w: 951, h: 669, fake: true, ms: 40 }), G = T.GB, X = G.research, I = n => "ing_" + n; await T.load(10); G.state.startAt(16);
  const s = G.state.get(), ids = Object.keys(G.data.ING).filter(k => !G.data.ING[k].late); s.lab = null; s.reg = {}; s.cold = 1;
  const J = (l, m) => X.judge(l.map(I), m), say = [];
  // 기획서 표
  A(J(["spore_mushroom", "nebula_honey"], "pan").id === "dish_honey_mushroom"); A(/물이 많아요. 팬에 구워/.test(J(["spore_mushroom", "nebula_honey"], "pot").say));
  A(J(["ice_crystal", "mineral_salt", "crystal_fruit"], "cold").id === "dish_salt_sherbet"); const e = J(["ice_crystal", "mineral_salt", "nebula_honey"], "cold").say; A(e === "짭짤한 맛은 좋은데, 성운꿀 대신 상큼한 걸 넣으면 좋겠어요.", e);
  A(J(["ice_crystal", "nebula_honey", "crystal_fruit"], "cold").id === "dish_nebula_ice"); A(J(["meteor_crab", "mineral_salt"], "oven").id === "dish_salt_crab"); A(/겉만 탔어요/.test(J(["meteor_crab", "mineral_salt"], "pan").say));
  // 모든 조합: 맞는 것은 넷뿐이고, 틀리면 꼭 한 줄 힌트
  let n = 0, ok = [], sets = []; for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) { sets.push([ids[a], ids[b]]); for (let c = b + 1; c < ids.length; c++) sets.push([ids[a], ids[b], ids[c]]); }
  for (const q of sets) for (const m of Object.keys(X.METHOD)) { const r = X.judge(q, m); n++; if (r.ok) ok.push(r.id); A(r.say && !/undefined|null|NaN/.test(r.say), q + m + r.say); say.push(r.say); const st = X.steps(q, m); A(st.length >= 2 && st.length <= 6, q + m + st.length); }
  A(ok.length === 4, ok.join()); console.log("조합", n, "맞는 것", ok.length, "서로 다른 힌트", new Set(say).size, "제일 긴 힌트", Math.max(...say.map(q => q.length)));
  // 재료 쓰고 절반 돌려주기 (별 그대로), 하룻밤 한 번, 심야와 하나만
  ids.forEach(i => { s.stock[i] = 0; delete s.starStock[i]; }); G.state.addStock(I("spore_mushroom"), 2, 3); G.state.addStock(I("nebula_honey"), 2, 2); G.state.addStock(I("mineral_salt"), 3, 2); s.today.eveDone = true;
  A(X.why() === "" && G.late.why() === ""); const fat = G.crew.cond("owner").fat; A(X.begin([I("spore_mushroom"), I("nebula_honey")], "pot")); A(s.stock[I("spore_mushroom")] === 1 && !X.begin([I("spore_mushroom"), I("nebula_honey")], "pan")); A(G.late.why() === null);
  X.cooked(2, null); let r = X.taste(); A(!r.ok && Object.keys(r.back).join() === I("nebula_honey")); A(s.stock[I("nebula_honey")] === 2 && s.stock[I("spore_mushroom")] === 1); A(X.taste() === r && X.why() === null);
  G.crew.night(); A(G.crew.cond("owner").fat >= fat, "실험한 지점장은 안 풀려요"); 
  // 세 번 실패하면 재료 하나
  for (let i = 0; i < 2; i++) { s.today.lab = null; s.day = 17 + i; A(X.begin([I("spore_mushroom"), I("mineral_salt")], "pan"), "시작 " + i); X.cooked(1); r = X.taste(); s.stock[I("spore_mushroom")] = 1; } A(r.name === I("nebula_honey"), r.name);
  // 찾기 → 메뉴
  s.today.lab = null; s.day = 19; A(!G.state.unlocked(G.data.DISH.dish_honey_mushroom) && G.state.lockReason(G.data.DISH.dish_honey_mushroom) === "밤 실험으로 찾으면"); X.begin([I("spore_mushroom"), I("nebula_honey")], "pan"); X.cooked(3); r = X.taste(); A(r.ok && G.state.unlocked(G.data.DISH.dish_honey_mushroom) && s.mastery.dish_honey_mushroom === 1); A(/찾았어요/.test(X.report(s.today)));
  // 특별 요리: 먼저 찾으면 잠금이 풀리고, 요리사가 있어야 팔아요. 단골 부탁은 그대로
  s.today.lab = null; s.day = 20; s.stock[I("meteor_crab")] = 1; A(G.reg.locks("dish_salt_crab")); X.begin([I("meteor_crab"), I("mineral_salt")], "oven"); X.cooked(2); r = X.taste(); A(r.ok && !G.reg.locks("dish_salt_crab")); s.staff.rock.hired = false; A(!G.state.unlocked(G.data.DISH.dish_salt_crab)); s.staff.rock.hired = true; A(G.state.unlocked(G.data.DISH.dish_salt_crab)); A(G.reg.of("dok").st < 4);
  // 정산하는 날과 첫 이틀은 쉼, 다 찾으면 안 물어봄, 저장 왕복, 예전 저장
  s.today.lab = null; s.day = 21; A(X.why() === null); s.shopStage = 1; A(/정산하는 날/.test(X.why())); s.day = 2; A(X.why() === null); s.day = 22; G.state.save(); G.state.load(); A(G.research.found("dish_salt_crab")); const raw = JSON.parse(T.w.localStorage.getItem(G.config.saveKey)); delete raw.lab; T.w.localStorage.setItem(G.config.saveKey, JSON.stringify(raw)); G.state.load(); A(!G.research.found("dish_salt_crab") && G.research.left().length >= 2 && G.research.why() !== undefined);
  A(!T.errs.length, T.errs[0]); console.log("모두 통과"); process.exit(0);
})().catch(e => { console.log("실패", e.stack.split("\n").slice(0, 4).join("\n")); process.exit(1); });
