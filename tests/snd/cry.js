// node tests/snd/cry.js <tag|web> [원정지]: 전투의 기합과 신음이 제때, 한 번씩, 다른 소리에 안 묻히게 나는지 (인계서 0-62). NEW=1 새 규칙, FX=off|mine, SPEED=3, ARM=gear_beam_scythe 무기 하나로, OLD=1 견본을 못 받았을 때
const dev = require("../cook-sound/dev.js"), path = require("path"), root = path.join(__dirname, "../.."), way = process.argv[2] || "tag"; let bad = 0;
const ok = (n, c, x) => { if (!c) bad++; console.log(c ? "통과" : "실패", n, x === undefined ? "" : JSON.stringify(x)); };
(async () => {
  const T = await dev(root, { ios: way === "tag", way, vol: 1 }), G = T.GB, log = []; await T.load(20); T.first(); T.step(100);
  const p0 = G.sfx.play; G.sfx.play = (n, g) => { log.push([T.now, n, g]); return p0.call(G.sfx, n, g); };
  G.scenes.battle2.draw = () => {}; G.state.startAt(16); const st = G.layout.settings(); if (process.env.FX) st.btFx = process.env.FX; if (process.env.SPEED) st.btSpeed = +process.env.SPEED;
  const rec = k => { const r = JSON.parse(JSON.stringify(G.hunt.rec(k))); if (process.env.ARM) { r.lv = 5; r.gear = Object.assign({}, r.gear, { w: { id: process.env.ARM, lv: 0 } }); } return { key: k, rec: r }; };
  const all = {}, HERO = /^cry_(owner|nari|rock|ciel)_/; let lead = [], noKo = 0, kos = 0;
  for (const [i, area] of ["pipes", "field", "sea", "desert", "peak"].entries()) { if (process.argv[3] && process.argv[3] !== area) continue; for (let seed = 1; seed <= 3; seed++) {
    const L = G.b2data.MAP.filter(m => m.theme === area)[0], a = log.length, t0 = T.now; G.go("battle2", { practice: true, map: L.id, name: "시험", week: 3, seed: seed * 7 + i, party: [["owner", "nari", "rock"], ["owner", "ciel", "nari"], ["rock", "ciel", "owner"]][seed - 1].map(rec), items: [] }); T.step(800);
    const D = G.scenes.battle2._debug, b = () => D.b(); b().canAuto = true; b().coach = []; b().auto = b().S.auto = true; if (process.env.WEAK) b().S.units.forEach(u => { if (!u.side) u.hp = Math.min(u.hp, 12); }); D.end && D.end(); let g = 0; while (b() && !b().ended && g++ < 1500) T.step(60);
    const l = log.slice(a); l.forEach(q => { all[q[1]] = (all[q[1]] || 0) + 1; });
    // 기합 뒤 얼마 만에 쏘거나(gun, snipe) 맞는(hit_, crit, whiff) 소리가 나나. 같은 이름이 잇달아 불리는 것은 js/sound.js 의 gap 이 한 번으로 줄여요
    l.forEach((q, j) => { if (/^cry_(owner|nari|rock|ciel)_a$/.test(q[1])) { const z = l.slice(j).find(z => /^(gun_heat|gun_cryo|snipe|hit_|crit|boom|whiff|guard|crate)/.test(z[1])); lead.push(z ? Math.round((z[0] - q[0])) : 9999); }
      if (q[1] === "faint") { kos++; if (!l.slice(0, j).some(z => /^cry_.*_k$/.test(z[1]) && q[0] - z[0] < 2500)) noKo++; } });
    G.ui.closeAll(); G.go("title"); T.step(400); } }
  const names = Object.keys(all).filter(k => /^cry_/.test(k)); console.log("센 것", names.sort().map(k => k + " " + all[k]).join(", ")); console.log("무기", process.env.ARM || "처음 것"); console.log("그 밖", Object.keys(all).filter(k => !/^cry_|step_/.test(k)).map(k => k + " " + all[k]).join(", "));
  if (process.env.OLD) { ok("못 받았으면 빚은 울음", !names.length && Object.keys(all).some(k => /^v_/.test(k))); }
  else { lead.sort((x, y) => x - y); ok("기합 뒤 0.45초 안에 맞거나 쏨 (빠르게 볼 때는 더 짧게)", lead.length && lead[Math.floor(lead.length * 0.9)] <= (process.env.ARM === "gear_beam_launcher" ? 650 : 450), { 가운데: lead[lead.length >> 1], 모두: lead }); ok("쓰러질 때마다 쓰러지는 소리 " + kos, !noKo, noKo); ok("견본이 있으면 빚은 울음은 구르기와 말기뿐", !Object.keys(all).some(k => /^v_/.test(k) && k !== "v_dillo")); ok("맞는 소리와 공격 소리가 다 있음", ["a", "m", "h"].every(a => names.some(k => HERO.test(k) && k.endsWith("_" + a))) && names.some(k => !HERO.test(k))); }
  G.sfx.play = p0; st.sound = false; G.sfx.set(false); const n = T.rec.length; G.sndCry.play("owner", "a"); T.step(300); ok("소리를 끄면 안 남", T.rec.length === n);
  ok("게임 오류 없음", !T.errs.length, T.errs.slice(0, 3).map(e => String(e.stack || e).slice(0, 300))); console.log("실패", bad); process.exit(bad ? 1 : 0);
})().catch(e => { console.log("멈춤", e.stack); process.exit(2); });
