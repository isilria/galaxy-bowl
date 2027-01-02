/* 전투 시험판 규칙 (?lab=battle) — 본편 js/battle/rules.js 를 베껴 넓은 맵·높낮이·지형·맵 위 채집·무리를 더한 것
   본편에 넣기로 하면 이 파일이 js/battle/rules.js 를 대신해요. 그 전에는 본편과 따로 놀아요
   - 판은 가로 24 × 세로 18 (우리 편이 왼쪽). 맵은 js/battle2/data.js. 몬스터 무리 넷은 떨어져 있고 다 잡을 필요는 없어요
   - 조용할 때(쫓는 몬스터가 없을 때)는 모두 한 차례에 8칸까지 행동력 없이 걷고, 일행이 함께 움직여요. 들키면 그때부터 칸마다 행동력
   - 몬스터 행동에는 운이 안 들어가서, 화면의 예고가 실제 행동과 같아요 (맞고 안 맞고만 운)
   - 소란(S.noise): 차례가 끝날 때 +1, 딸 때 +1, 통이 터지면 +2. 다 차면 몬스터가 더 와요. 어디로 누가 오는지 한 차례 먼저 보여요
   - 다 잡아도 저절로 안 끝나요. 조용하면 그 자리에서, 쫓기는 중이면 왼쪽 우주선 칸에 모두 서서 돌아가요
   - 지형 반응 셋: 불은 풀숲을 태우고 얼음을 녹여요 · 얼음은 물을 얼려 길을 내요 · 번개는 이어진 물에 선 모두에게 퍼져요 */
GB.rules2 = (function () {
  var W = 24, H = 18, DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  var B = GB.b2dex, M2 = GB.b2data, NX = GB.b2next;      // S.nx = 새 규칙(js/battle2/next.js)을 쓰는 판
  var RULE = {
    side: { hit: 0.10, dmg: 1.10, crit: 0.15 }, back: { hit: 0.20, dmg: 1.25, crit: 0.30 }, front: { hit: 0, dmg: 1, crit: 0 },
    hitMelee: 0.90, hitGun: 0.84, scar: 2, hitMon: 0.75, hitMax: 0.95, half: 0.25, full: 0.50, graze: 0.3, crit: 0.04, luk: 0.01, critMul: 1.5, hitMagic: 0.95, foeAff: 0.5, wise: 1.2, shell: 0.5,
    fog: 0.20, streak: 0.10, overwatch: 0.15, defPer: 0.04, defMax: 0.6, finishAt: 0.30, guard: 0.6, brace: 0.5, crateHp: 30, ap: 4, kiMax: 3,
    up: 0.10, upDmg: 0.10, fall: 10, sight: 4, sightGrass: 2, blastEar: 5, geyser: 12, beat: 3, rest: 0.15,
    tank: { gas: { dmg: 20, el: "fire" }, frost: { dmg: 8, el: "ice" }, volt: { dmg: 14, el: "volt" } }, tankRng: 3, burn: 10, iceT: 3, iceSlow: 2,
    noise: { turn: 1, pick: 1, boom: 2 }, need: [16, 11, 9, 8], lose: 0.5, march: 8, lost: 8,
  };
  var rnd = Math.random;

  function key(x, y) { return x + "," + y; }
  function un(k) { var a = k.split(","); return { x: +a[0], y: +a[1] }; }
  function inside(x, y) { return x >= 0 && y >= 0 && x < W && y < H; }
  function dist(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
  function seeded(seed) {              // 방 모양은 씨앗 숫자로 정해서, 껐다 켜도 같은 방
    var a = seed >>> 0;
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function shuffle(a, r) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // ── 사람·몬스터 만들기 ─────────────────
  // 입은 장비 더하기: rec.gear = { w:{id,lv}, a:{id,lv}, x:{id,lv} }
  function worn(rec, nx) {
    var o = { atk: 0, def: 0, hp: 0, mag: 0, res: 0, luk: 0, mv: 0, crit: 0, pick: 0, up: {}, weapon: null, chill: 0, cover1: false, sap: 0, spd: 0 }, g = rec.gear || {};
    (nx ? ["w", "a", "x", "s"] : ["w", "a", "x"]).forEach(function (sl) {
      var it = g[sl], d = it && (nx ? NX.gear(it.id) : B.GEAR[it.id]); if (!d) return; o.sap += d.sap || 0; o.spd += d.spd || 0; if (d.slot === "s") { o.hike = d.hike; o.swim = d.swim; o.sneak = d.sneak; }
      o.atk += d.atk || 0; o.def += d.def || 0; o.mv += d.mv || 0; o.crit += d.crit || 0; o.pick += d.pick || 0; o.hp += d.hp || 0; o.mag += d.mag || 0; o.res += d.res || 0; o.luk += d.luk || 0;
      if (sl === "w") { o.weapon = d; o.atk += it.lv || 0; o.chill = d.chill || 0; o.up = d.up || {}; } else if (sl === "a") { o.def += it.lv || 0; o.cover1 = !!d.cover1; } else if (sl === "x") o.hp += 6 * (it.lv || 0); else o.spd += it.lv || 0;
    });
    return o;
  }
  function heroStats(k, rec, nx) {
    var h = B.HERO[k], lv = rec.lv || 1, tr = rec.traits || {}, g = worn(rec, nx);
    var war = [6, 10].filter(function (l) { return tr[l] === "war"; }).length;
    function up(s) { return Math.round(h[s] + (h.grow[s] || 0) * (lv - 1)); }
    return { max: up("hp") + war * 15 + g.hp, atk: up("atk") + war * 2 + g.atk, def: up("def") + g.def, mag: up("mag") + war * 2 + g.mag, res: up("res") + g.res, spd: up("spd") + g.spd, luk: up("luk") + g.luk, mv: h.mv + g.mv, gear: g, apMax: nx ? NX.apOf(k, lv, g.sap) : RULE.ap + (lv >= 4 ? 1 : 0) + (lv >= 8 ? 1 : 0),
             kiMax: RULE.kiMax + (lv >= 4 ? 1 : 0) + (lv >= 8 ? 1 : 0), magics: h.magic.filter(function (s) { return s.lv <= lv; }).map(function (s) { return s.id; }),
             skills: h.skills.filter(function (s) { return s.lv <= lv; }).map(function (s) { return s.id; }).concat(tr[3] === "war" ? [h.extra] : []) };
  }
  function base(o) {
    return Object.assign({ x: 0, y: 0, fx: 0, fy: -1, ap: 0, ki: 0, moved: 0, acted: false, sleep: 0, veil: 0, guard: 1, still: false, over: false, streak: 0, face: false,
                           protect: null, taunt: null, dim: 0, free: 0, buff: 0, pot: {}, slow: 0, slowT: 0, bait: null, roll: null, dizzy: 0, improv: false, clock: 0, elite: false }, o);
  }
  function hero(k, rec, hp, nx) {
    var h = B.HERO[k], st = heroStats(k, rec, nx), G = st.gear, wp = G.weapon || (nx && NX.HERO[k] ? Object.assign({}, h, NX.HERO[k]) : h);
    return Object.assign(base({ uid: k, key: k, side: 0, id: h.id, name: h.name, race: h.race, lv: rec.lv || 1, hp: Math.min(st.max, hp == null ? st.max : hp), max: st.max, atk: st.atk, def: st.def, mag: st.mag, res: st.res, luk: st.luk, spd: st.spd, mv: st.mv, elm: h.elm, kind: wp.kind || h.kind, re: wp.re || null, kiMax: st.kiMax, ki: 1, wise: st.magics.indexOf("m2") >= 0 ? RULE.wise : 1, magics: st.magics.filter(function (m) { return m !== "m2"; }),
                  wpn: rec.gear && rec.gear.w && G.weapon ? rec.gear.w.id : null, out: rec.gear && rec.gear.a ? GB.wear.outOf(rec.gear.a.id) : null, w: wp.w, min: wp.min || 0, over1: !!wp.over, crack: !!wp.crack, hits: wp.hits || 1, part: wp.part || 1, scar: wp.scar || null, multi: wp.multi || null, lob: !!wp.lob, tame: !!wp.tame, parry: wp.parry || 0, acc: wp.acc || 0, stab: wp.stab || 0, drain: wp.drain || 0, close: !!wp.close, din: wp.din || 0,
                  rng: wp.rng, shape: wp.shape || "man", el: wp.el, gun: !!wp.gun, critUp: G.crit, elUp: G.up, chill: G.chill, pick: G.pick, cover1: G.cover1, apMax: st.apMax, skills: st.skills, improv: h.race === "terran" }), nx ? { wap: G.weapon && G.weapon.ap || 2, hike: G.hike || (h.race === "vespa" ? 1 : 0), swim: G.swim || (h.race === "maren" ? 1 : 0), sneak: G.sneak || 0, shoe: rec.gear && rec.gear.s ? rec.gear.s.id : null } : {});
  }
  // T(S.tune): 본편 원정에서만 쓰는 조절값 { hp, atk 배수, def, res 더하기, one 한 마리에 재료 하나, node { T, B, P } 한 그루에 달린 수(최대), calm 소란 여유 }. 시험판은 비어 있어요
  function monster(kind, i, week, elite, T, nx) {
    T = T || {}; var m = B.MON[kind], a = (T.atk || 1) * m.atk * B.WEEK_ATK[Math.max(0, Math.min(3, week - 1))] * (elite ? 1.5 : 1), hp = Math.round((T.hp || 1) * m.hp * B.WEEK_HP[Math.max(0, Math.min(3, week - 1))] * (elite ? 1.5 : 1));
    return base({ uid: "m" + i, key: kind, side: 1, id: m.id, name: (elite ? "강한 " : "") + m.name, hp: hp, max: hp, atk: a, def: m.def + (T.def || 0), mag: m.mg ? a : m.mag, res: m.res + (T.res || 0), luk: m.luk, spd: m.spd, mv: m.mv + (nx && NX.MV[kind] || 0), elm: m.elm, mg: !!m.mg, kind: "blunt",
                  rng: m.rng, shape: m.shape, el: m.elm, gun: m.rng > 1, elite: !!elite, fy: 1, hike: !!m.hike });
  }

  // 무리 넷: 가까운 1은 쉽고, 먼 4는 다음 주차만큼 세요
  function squads(TH, wk) { var m = TH.mons; return [m[Math.max(0, wk - 2)][0], m[wk - 1][0], m[wk - 1][1], m[Math.min(3, wk)][1]]; }
  /* 맵 만들기: o = { map: 맵, party:[{key, rec, hp}], week, seed, items } */
  function create(o) {
    var r = seeded(o.seed || 1), MP = o.map, TH = M2.THEME[MP.theme], flip = !!o.flip, wk = Math.max(1, Math.min(4, o.week || 1));
    W = MP.h[0].length; H = MP.h.length;
    var S = { map: MP.id, theme: MP.theme, W: W, H: H, h: {}, ter: {}, gath: {}, vents: [], ice: {}, burn: {}, ash: {}, pads: [], noise: 0, stage: 0, wave: null, seed: o.seed || 1, picked: 0, turn: 1, week: wk, cover: {}, fog: {}, units: [], loot: [], xp: 0, over: null, ko: 0, lost: 0, auto: false, usedAuto: false, items: (o.items || []).slice() }; if (o.tune) S.tune = o.tune; if (o.nx) S.nx = true;
    var st = [], gr = { 1: [], 2: [], 3: [], 4: [] }, nF = 0, nO = 0, x, y;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      var yy = flip ? H - 1 - y : y, k = key(x, y), c = MP.f[yy][x], h = +MP.h[yy][x], g = null;
      if (h) S.h[k] = h;
      if (c === "#") S.cover[k] = { kind: "full", id: TH.full[nF++ % TH.full.length] };
      else if (c === "o") S.cover[k] = { kind: "half", id: TH.half[nO++ % TH.half.length], hp: RULE.crateHp };
      else if (c === "L") S.cover[k] = { kind: "full", id: "lm_" + MP.theme, lm: 1 };            // 2×2칸 큰 볼거리 (못 지나가는 완전 엄폐)
      else if (c === "g") S.cover[k] = { kind: "half", id: "cover_gas", hp: 1, gas: "gas" };
      else if (c === "c") S.cover[k] = { kind: "half", id: "cover_frost", hp: 1, gas: "frost" };
      else if (c === "e") S.cover[k] = { kind: "half", id: "cover_volt", hp: 1, gas: "volt" };
      else if (c === '"') S.ter[k] = "grass"; else if (c === "~") S.ter[k] = "water"; else if (c === "w") S.ter[k] = "deep";
      else if (c === "f" || c === "v") { S.ter[k] = c === "f" ? "fire" : "steam"; S.vents.push({ x: x, y: y, kind: S.ter[k], off: S.vents.length % RULE.beat }); }
      else if (c === "T" || c === "B" || c === "P") g = TH[c];
      else if (c === "s") { st.push([x, y]); S.pads.push(k); } else if (c === "p") S.pads.push(k); else if (gr[c]) gr[c].push([x, y]);
      if (g) { var G = M2.GATH[g]; var gn = Math.min(G.n, o.tune && o.tune.node ? o.tune.node[c] : 9); S.gath[k] = { id: g, ing: G.ing, n: gn, max: gn }; if (c !== "P") S.cover[k] = { kind: c === "T" ? "full" : "half", id: g, g: true }; }
    }
    shuffle(st, r); [1, 2, 3, 4].forEach(function (g) { shuffle(gr[g], r); });
    o.party.forEach(function (p, i) { var u = hero(p.key, p.rec, p.hp, S.nx), c = st[i % st.length]; u.x = c[0]; u.y = c[1]; u.fx = 1; u.fy = 0; S.units.push(u); });
    var n = 0;
    (o.mons || squads(TH, wk)).forEach(function (list, gi) {
      var d = [[0, -1], [1, 0], [0, 1]][Math.floor(r() * 3)];          // 무리는 한쪽을 같이 보고 있어요 (우리 쪽은 안 봄)
      list.forEach(function (kk, i) { var m = monster(kk, n++, wk, gi >= 2 && o.party.length > 2 && i < Math.floor((wk + gi - 2) / 2), S.tune, S.nx), c = gr[gi + 1][i % gr[gi + 1].length]; m.x = c[0]; m.y = c[1]; m.fx = d[0]; m.fy = d[1]; m.grp = gi + 1; m.awake = false; S.units.push(m); });
    });
    startParty(S); if (o.meal) eat(S, o.meal);
    return S;
  }
  /* 원정 전 캠핑 스탭밀(js/camp/): 같이 먹은 일행에게 그날 원정 내내 붙는 효과. f = GB.camp.fx() 가 만든 값
     hp 체력·최대 체력 / atkP 공격 % / def 방어 / ki 기력 / mv 걸음 / mvT 처음 몇 차례만 걸음 +1 / ap1 첫 차례 행동력 / regen 차례마다 회복 / noSleep 졸림 안 걸림
     hit 명중 / dodge 회피(몬스터가 덜 맞힘) / cover 엄폐 뒤에서 덜 맞음 / watch 경계 사격 감점 없음 / crit 치명타 / water 물(얼음) 기술 % */
  function eat(S, f) {
    alive(S, 0).forEach(function (u) {
      var m = u.meal = { regen: f.regen || 0, noSleep: !!f.noSleep, hit: f.hit || 0, dodge: f.dodge || 0, cover: f.cover || 0, watch: !!f.watch, mvT: f.mvT || 0 };
      if (f.hp) { u.max += f.hp; u.hp += f.hp; } if (f.atkP) u.atk = Math.round(u.atk * (1 + f.atkP) * 10) / 10; if (f.def) u.def += f.def; if (f.ki) u.ki = Math.min(u.kiMax, u.ki + f.ki);
      if (f.mv) u.mv += f.mv; if (m.mvT) u.mv += 1; if (f.ap1) u.ap += f.ap1; if (f.crit) u.critUp = (u.critUp || 0) + f.crit; if (f.water) { u.elUp = Object.assign({}, u.elUp || {}); u.elUp.water = (u.elUp.water || 0) + f.water; }
    });
  }

  // ── 땅 ───────────────────────────
  function ht(S, p) { return S.h[key(p.x, p.y)] || 0; }
  function ter(S, p) { var k = key(p.x, p.y); return S.ice[k] ? "ice" : S.burn[k] ? "burn" : S.ter[k] || null; }      // 지금 모습 (언 물, 불붙은 풀숲)
  var SWIM = { crab: 1, toad: 1, jelly: 1, fish: 1, seal: 1, whale: 1, octo: 1, clam: 1, urchin: 1 };          // 물에서 안 느려지는 몬스터
  function stepCost(S, a, b, u) {           // 옆 칸으로 한 걸음 값 (못 가면 Infinity)
    var dh = ht(S, b) - ht(S, a), t = ter(S, b);
    if (Math.abs(dh) >= 2 || t === "deep") return Infinity;
    return 1 + (dh > 0 && !(u && u.hike) ? 1 : 0) + (t === "water" && !(u && (u.side && SWIM[u.key] || u.swim)) ? 1 : 0) + (S.goo && S.goo[key(b.x, b.y)] && !(u && u.side) ? 1 : 0);      // 꿀 웅덩이(0.9.4 꿀단지 개미)
  }
  // ── 무리: 4칸 안(풀숲이면 2칸)에 들어가거나 치면 그 무리가 모두 알아채요 ──
  function sightOf(S, p) { return ter(S, p) === "grass" ? RULE.sightGrass : RULE.sight; }
  function seenAt(S, p, u) { var n = sightOf(S, p) - ((u || p).sneak || 0); return alive(S, 1).filter(function (m) { return !m.awake && dist(m, p) <= n; }); }
  function wakeGroup(S, g, ev) {
    var l = alive(S, 1).filter(function (m) { return m.grp === g && !m.awake; }); if (!l.length) return;
    if (quiet(S)) alive(S, 0).forEach(function (u) { u.moved = 0; });          // 들키는 순간 싸움 시작: 걸음이 새로 차요
    l.forEach(function (m) { m.awake = true; m.clock = 0; }); ev.push({ t: "aware", uids: l.map(function (m) { return m.uid; }) });
  }
  function notice(S, ev, who) { if (S.over) return; (who ? [who] : alive(S, 0)).forEach(function (u) { seenAt(S, u).forEach(function (m) { if (!m.awake) wakeGroup(S, m.grp, ev); }); }); }
  function quiet(S) { return !alive(S, 1).some(function (m) { return m.awake; }); }

  // ── 불샘·증기 구멍 ──
  function hot(S, v) { return (S.turn + v.off) % RULE.beat === 0; }                  // 이번 차례 끝에 솟나
  function ventCells(S, v) {
    var out = [], i, j;
    if (v.kind === "fire") [[0, 0]].concat(DIRS).forEach(function (d) { var c = { x: v.x + d[0], y: v.y + d[1] }; if (inside(c.x, c.y) && Math.abs(ht(S, c) - ht(S, v)) <= 1) out.push(c); });
    else for (i = -1; i <= 1; i++) for (j = -1; j <= 1; j++) if (inside(v.x + i, v.y + j)) out.push({ x: v.x + i, y: v.y + j });
    return out;
  }
  function hotCells(S) { var o = {}; S.vents.forEach(function (v) { if (hot(S, v)) ventCells(S, v).forEach(function (c) { var k = key(c.x, c.y); if (o[k] !== "fire") o[k] = v.kind; }); }); Object.keys(S.burn).forEach(function (k) { if (o[k] !== "fire") o[k] = "burn"; }); return o; }
  function hurt(S, u, n, el, ev) {          // 지형 피해 (방어와 상관없이)
    if (u.hp <= 0) return;
    if (u.side && B.MON[u.key].fireproof && el === "fire") { ev.push({ t: "text", uid: u.uid, text: "뜨끈뜨끈~", c: "#ffb86b" }); return; }
    n = Math.min(u.hp, n); u.hp -= n; if (!u.side) S.lost += n;
    if (u.sleep) u.sleep = 0;
    ev.push({ t: "burn", u: u.uid, dmg: n, hp: u.hp, el: el });
    if (u.hp <= 0) down(S, null, u, { el: el, dir: "front" }, ev); else if (u.side && !u.awake) wakeGroup(S, u.grp, ev);
  }
  function erupt(S, ev) {
    S.vents.forEach(function (v) {
      if (!hot(S, v)) return;
      var cs = ventCells(S, v);
      if (v.kind === "steam") { cs.forEach(function (c) { S.fog[key(c.x, c.y)] = 2; }); ev.push({ t: "fog", cells: cs, x: v.x, y: v.y }); return; }
      ev.push({ t: "geyser", x: v.x, y: v.y, cells: cs });
      cs.forEach(function (c) { var u = at(S, c.x, c.y); if (u) hurt(S, u, RULE.geyser, "fire", ev); });
      react(S, cs, "fire", ev);
    });
  }
  // ── 지형 반응 ──
  function wet(S, k) { return (S.ter[k] === "water" || S.ter[k] === "deep") && !S.ice[k]; }
  function pool(S, ks) {                   // 이어진 물 칸 모두 (언 데서 끊겨요)
    var seen = {}, q = ks.filter(function (k) { return wet(S, k); }); q.forEach(function (k) { seen[k] = 1; });
    for (var i = 0; i < q.length; i++) { var c = un(q[i]); DIRS.forEach(function (d) { var k = key(c.x + d[0], c.y + d[1]); if (!seen[k] && wet(S, k)) { seen[k] = 1; q.push(k); } }); }
    return q;
  }
  function reacts(S, k, el) { return el === "fire" ? S.ter[k] === "grass" && !S.burn[k] || !!S.ice[k] : el === "ice" ? wet(S, k) || !!S.burn[k] : el === "volt" ? wet(S, k) : el === "water" ? !!S.burn[k] : el === "wind" ? !!S.burn[k] || !!S.fog[k] : false; }
  function react(S, cs, el, ev) {          // 불·얼음이 닿은 칸이 바뀌어요
    var ks = cs.map(function (c) { return key(c.x, c.y); }).filter(function (k) { return reacts(S, k, el); }); if (!ks.length) return;
    if (el === "wind") {                   // 바람: 증기를 걷고, 타는 불을 옆 풀숲으로 바로 번지게
      var fg = ks.filter(function (k) { return S.fog[k]; }), nx = {}; fg.forEach(function (k) { delete S.fog[k]; }); if (fg.length) ev.push({ t: "clearfog", ks: fg });
      ks.forEach(function (k) { if (S.burn[k]) { var c = un(k); around(c.x, c.y).forEach(function (q) { nx[key(q.x, q.y)] = 1; }); } }); react(S, Object.keys(nx).map(un).filter(function (c) { return S.ter[key(c.x, c.y)] === "grass"; }), "fire", ev); return;
    }
    var a = [], z = [];
    ks.forEach(function (k) {
      var c = un(k);
      if (el === "fire") { if (S.ice[k]) { if (S.ter[k] === "deep" && at(S, c.x, c.y)) return; delete S.ice[k]; z.push(k); } else { S.burn[k] = 1; a.push(k); } }
      else if (S.burn[k]) { delete S.burn[k]; delete S.ter[k]; S.ash[k] = 1; z.push(k); } else { S.ice[k] = RULE.iceT; a.push(k); }
    });
    if (a.length) ev.push({ t: el === "fire" ? "ignite" : "freeze", ks: a }); if (z.length) ev.push({ t: el === "fire" ? "melt" : "douse", ks: z });
  }
  function around(x, y) { var o = []; for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) if (inside(x + i, y + j)) o.push({ x: x + i, y: y + j }); return o; }
  function tankCells(S, x, y, kind) {      // 통이 터지면 닿는 칸 (둘레 여덟 칸, 전기통은 이어진 물까지)
    var ks = around(x, y).map(function (c) { return key(c.x, c.y); });
    if (kind === "volt") pool(S, ks).forEach(function (k) { if (ks.indexOf(k) < 0) ks.push(k); }); return ks;
  }
  function chill(u, n) { u.slow = Math.max(u.slowT > 0 ? u.slow : 0, n || RULE.iceSlow); u.slowT = Math.max(u.slowT, u.side ? 1 : 2); }
  function boom(S, x, y, ev) {              // 통 터짐: 가스(불) · 얼음 · 전기(번개). 옆의 통도 이어서 터져요
    var kind = S.cover[key(x, y)].gas, T = RULE.tank[kind], ks = tankCells(S, x, y, kind), next = [];
    delete S.cover[key(x, y)]; ev.push({ t: "boom", x: x, y: y, kind: kind, ks: ks });
    ks.forEach(function (k) { var c = un(k), u = at(S, c.x, c.y); if (!u) return; hurt(S, u, T.dmg, T.el, ev); if (kind === "frost" && u.hp > 0) { chill(u); ev.push({ t: "text", uid: u.uid, text: "꽁꽁! 걸음 −" + RULE.iceSlow, c: "#bfeaff" }); } });
    around(x, y).forEach(function (q) { var k = key(q.x, q.y), c = S.cover[k]; if (c && c.gas) next.push(q); else if (kind === "gas" && c && c.kind === "half" && !c.g) { delete S.cover[k]; ev.push({ t: "unwall", k: k }); } });
    if (kind !== "volt") react(S, around(x, y), T.el, ev);
    noisy(S, RULE.noise.boom, ev);
    next.forEach(function (q) { if (S.cover[key(q.x, q.y)]) boom(S, q.x, q.y, ev); });
    alive(S, 1).forEach(function (m) { if (!m.awake && dist(m, { x: x, y: y }) <= RULE.blastEar) wakeGroup(S, m.grp, ev); });
  }
  function boomTest(S0, x, y, mv) {         // 터뜨리면 누가 얼마나 다치나 (미리보기). mv = {uid, x, y} 옮겨 선 자리
    var S = clone(S0), ev = [], sum = {}; if (mv) { var u = get(S, mv.uid); u.x = mv.x; u.y = mv.y; } boom(S, x, y, ev);
    ev.forEach(function (e) { if (e.t === "burn") { sum[e.u] = sum[e.u] || { dmg: 0 }; sum[e.u].dmg += e.dmg; sum[e.u].ko = e.hp <= 0; } });
    return { hits: Object.keys(sum).map(function (k) { return { u: get(S0, k), dmg: sum[k].dmg, ko: sum[k].ko }; }), ev: ev };
  }
  function burnStep(S, ev) {                // 차례 끝: 불붙은 풀숲 위는 뎀 → 옆 풀숲으로 번짐 → 재
    var ks = Object.keys(S.burn), nx = {}; if (!ks.length) return;
    ks.forEach(function (k) { var c = un(k), u = at(S, c.x, c.y); if (u) hurt(S, u, RULE.burn, "fire", ev); });
    ks.forEach(function (k) { var c = un(k); delete S.burn[k]; delete S.ter[k]; S.ash[k] = 1; DIRS.forEach(function (d) { var q = key(c.x + d[0], c.y + d[1]); if (S.ter[q] === "grass" && ks.indexOf(q) < 0) nx[q] = 1; }); });
    ev.push({ t: "ash", ks: ks }); react(S, Object.keys(nx).map(un), "fire", ev);
  }
  function iceStep(S, ev) { var z = []; Object.keys(S.ice).forEach(function (k) { var c = un(k); if (--S.ice[k] > 0) return; if (S.ter[k] === "deep" && at(S, c.x, c.y)) { S.ice[k] = 1; return; } delete S.ice[k]; z.push(k); }); if (z.length) ev.push({ t: "melt", ks: z }); }

  // ── 소란: 다 차면 발자국이 뜨고, 다음 차례가 끝날 때 그 자리로 몬스터가 와요 ──
  function need(S) { return RULE.need[Math.min(S.stage, RULE.need.length - 1)] + (S.tune && S.tune.calm || 0); }
  function nextWave(S) {                    // 다음에 올 몬스터 (미리 정해져 있어서 언제든 볼 수 있어요)
    var r = seeded(S.seed * 31 + S.stage * 977 + 5), pl = []; M2.THEME[S.theme].mons[S.week - 1].forEach(function (l) { l.forEach(function (k) { if (!B.MON[k].shy && pl.indexOf(k) < 0) pl.push(k); }); });
    var n = Math.min(4, (S.week > 1 ? 2 : 1) + Math.floor((S.stage + 1) / 2)), el = Math.max(0, S.stage - (S.week > 1 ? 1 : 2)), out = []; for (var i = 0; i < n; i++) out.push({ k: pl[Math.floor(r() * pl.length)], elite: i < el }); return out;
  }
  function waveCells(S, n) {                // 우리 편에서 6칸쯤 떨어진 데
    var us = alive(S, 0), F = field(S, us, null), r = seeded(S.seed * 53 + S.stage * 131 + 9), c = [], x, y;
    for (x = 0; x < W; x++) for (y = 0; y < H; y++) { var k = key(x, y); if (S.cover[k] || ter(S, { x: x, y: y }) === "deep" || at(S, x, y) || S.pads.indexOf(k) >= 0 || !(k in F)) continue; var d = Math.min.apply(null, us.map(function (u) { return dist(u, { x: x, y: y }); })); if (d >= 3) c.push({ x: x, y: y, d: d, j: r() }); }
    if (!c.length) return [];
    var a = c.slice().sort(function (p, q) { return (Math.abs(p.d - 6) - Math.abs(q.d - 6)) + (p.j - q.j) * 2; })[0];
    return c.sort(function (p, q) { return dist(p, a) - dist(q, a) || p.j - q.j; }).slice(0, n).map(function (q) { return { x: q.x, y: q.y }; });
  }
  function noisy(S, n, ev) {
    if (S.over || !n) return; S.noise += n; ev.push({ t: "noise", n: n, noise: Math.min(S.noise, need(S)), need: need(S), stage: S.stage });
    if (S.wave || S.noise < need(S)) return;
    var l = nextWave(S), cs = waveCells(S, l.length); if (!cs.length) return;
    S.noise -= need(S); S.stage++; S.wave = { at: S.turn + (S.ending ? 0 : 1), list: l.slice(0, cs.length), cells: cs }; ev.push({ t: "steps", cells: cs, list: S.wave.list, noise: S.noise, need: need(S), stage: S.stage });
  }
  function arrive(S, ev) {
    var w = S.wave; if (!w || S.turn < w.at || S.over) return; S.wave = null; var us = [];
    w.list.forEach(function (q, i) {
      var c = w.cells[i], F = field(S, [c], null), k = Object.keys(F).filter(function (k) { var p = un(k); return !S.cover[k] && !at(S, p.x, p.y); }).sort(function (a, b) { return F[a] - F[b] || (a < b ? -1 : 1); })[0]; if (!k) return; c = un(k);
      var m = monster(q.k, S.units.filter(function (u) { return u.side; }).length, S.week, q.elite, S.tune, S.nx); m.x = c.x; m.y = c.y; m.grp = 2 + S.stage; m.awake = true; m.extra = true; S.units.push(m);
      faceTo(m, alive(S, 0).sort(function (a, b) { return dist(a, m) - dist(b, m); })[0]); us.push(m.uid);
    });
    ev.push({ t: "arrive", uids: us });
  }
  // ── 돌아가기 ──
  function onPad(S, u) { return S.pads.indexOf(key(u.x, u.y)) >= 0; }
  function canLeave(S) { return !S.over && (quiet(S) && !S.wave ? "quiet" : alive(S, 0).every(function (u) { return onPad(S, u) && dist(u, alive(S, 0)[0]) <= 5; }) ? "pad" : null); }
  function leave(S) { if (!canLeave(S)) return null; S.over = "win"; S.left = true; return [{ t: "over", how: "win" }]; }
  function runHome(S) {                     // 모두 우주선 쪽으로 (이번 차례 걸음만큼)
    var ev = [], half = [0, 1].map(function (s) { return S.pads.map(un).filter(function (p) { return (p.x > W / 2) === !!s; }); }), us = alive(S, 0);      // 두 곳 중 모두에게 가까운 데로
    var pads = half.map(function (l) { var F = field(S, l, null); return { l: l, F: F, v: us.reduce(function (s, u) { var k = key(u.x, u.y); return s + (k in F ? F[k] : 99); }, 0) }; }).sort(function (a, b) { return a.v - b.v; })[0], F0 = pads.F; pads = pads.l;
    alive(S, 0).sort(function (a, b) { return (F0[key(a.x, a.y)] || 0) - (F0[key(b.x, b.y)] || 0); }).forEach(function (u) {
      if (pads.some(function (p) { return p.x === u.x && p.y === u.y; }) || S.over) return; var r = reach(S, u, stepsLeft(S, u)), F = field(S, pads.filter(function (p) { var o = at(S, p.x, p.y); return !o || o === u; }), u), bk = null;
      Object.keys(r).forEach(function (k) { if (r[k].noStop && r[k].d) return; var v = (k in F ? F[k] : 99) + r[k].d * 0.01; if (!bk || v < bk.v) bk = { k: k, v: v }; });
      if (bk && r[bk.k].d) { var p = un(bk.k); ev = ev.concat(move(S, u, p.x, p.y) || []); }
    });
    return ev;
  }

  // ── 찾기 ─────────────────────────
  function at(S, x, y) { for (var i = 0; i < S.units.length; i++) { var u = S.units[i]; if (u.hp > 0 && u.x === x && u.y === y) return u; } return null; }
  function get(S, uid) { for (var i = 0; i < S.units.length; i++) if (S.units[i].uid === uid) return S.units[i]; return null; }
  function alive(S, side) { return S.units.filter(function (u) { return u.hp > 0 && u.side === side; }); }
  function clone(S) { return JSON.parse(JSON.stringify(S)); }

  // 예고 계산용 가벼운 복사: 사람과 안개만 새로 (땅은 안 바뀌어요)
  function lite(S) { return Object.assign({}, S, { units: S.units.filter(function (u) { return u.hp > 0; }).map(function (u) { return Object.assign({}, u); }), fog: Object.assign({}, S.fog), fc: S.fc || {} }); }      // fc: 걸음 값 판을 한 번만 셈 (땅과 목표가 같으면 같으니까)

  /* 갈 수 있는 칸. 오르막과 얕은 물은 한 걸음에 2. 우리 편 칸은 지나갈 수만 있고, 적 칸과 막힌 칸은 못 지나가요.
     몬스터는 깨어 있는 크라그 바로 옆 칸에 들어가면 거기서 멈춰요(바위벽). 걸음이 1인 몬스터도 첫걸음은 오르막을 갈 수 있어요 */
  function reach(S, u, steps) {
    var res = {}, stop = {}, q = [], i, n = 0, calm = !u.side && quiet(S); if (calm && S.nx) return sneak(S, u);
    for (i = 0; i <= steps; i++) q.push([]);
    if (u.side) alive(S, 0).forEach(function (v) { if (v.race === "krag" && !v.sleep) DIRS.forEach(function (d) { stop[key(v.x + d[0], v.y + d[1])] = 1; }); });
    res[key(u.x, u.y)] = { d: 0, prev: null }; q[0].push({ x: u.x, y: u.y });
    for (n = 0; n <= steps; n++) for (i = 0; i < q[n].length; i++) {
      var c = q[n][i], ck = key(c.x, c.y);
      if (res[ck].d !== n || (stop[ck] && n > 0) || calm && n > 0 && seenAt(S, c).length) continue;           // 들키는 칸에 들어서면 거기서 멈춰요
      DIRS.forEach(function (v) {
        var x = c.x + v[0], y = c.y + v[1], k = key(x, y);
        if (!inside(x, y) || S.cover[k]) return;
        var w = stepCost(S, c, { x: x, y: y }, u); if (w === Infinity) return;
        if (u.side && n === 0) w = Math.min(w, Math.max(1, steps));
        var d = n + w; if (d > steps || (res[k] && res[k].d <= d)) return;
        var o = at(S, x, y);
        if (o && o !== u && o.side !== u.side) return;
        res[k] = { d: d, prev: ck, pass: !!o && o !== u }; q[d].push({ x: x, y: y });
      });
    }
    Object.keys(res).forEach(function (k) { if (res[k].pass) res[k].noStop = true; });
    return res;
  }
  /* 새 규칙, 조용할 때: 안 보이는 칸은 8칸까지 공짜, 몬스터가 보는 칸은 한 칸에 0.5 행동력. 어디서도 안 멈춰요
     r[k] = { d: 걸음, a: 그중 행동력을 쓴 걸음, path }. 행동력을 덜 쓰는 길 먼저 */
  function sneak(S, u) {
    var F = stepsLeft(S, u), A = u.still || u.sleep ? 0 : Math.floor(u.ap / NX.step + 1e-6), res = {}, me = key(u.x, u.y), a, i, best = {}, lay = [], seen = {};
    function sees(c, k) { return k in seen ? seen[k] : (seen[k] = seenAt(S, c, u).length > 0); }
    for (a = 0; a <= A + 2; a++) lay.push([]);
    lay[0].push({ x: u.x, y: u.y, f: 0, prev: null }); best[me] = 0; res[me] = { d: 0, a: 0, path: [] };
    for (a = 0; a <= A; a++) {
      var q = lay[a].sort(function (p, z) { return p.f - z.f; });
      for (i = 0; i < q.length; i++) {
        var c = q[i], ck = key(c.x, c.y); if (c.prev && best[ck] <= c.f) continue; best[ck] = c.f;
        if (!res[ck]) { var o = at(S, c.x, c.y), pa = [], z; for (z = c; z.prev; z = z.prev) pa.unshift({ x: z.x, y: z.y }); res[ck] = { d: c.f + a, a: a, path: pa }; if (o && o !== u) res[ck].pass = res[ck].noStop = true; }
        DIRS.forEach(function (v) {
          var x = c.x + v[0], y = c.y + v[1], k = key(x, y), t = { x: x, y: y }; if (!inside(x, y) || S.cover[k]) return;
          var w = stepCost(S, c, t, u); if (w === Infinity) return; var oo = at(S, x, y); if (oo && oo.side) return;
          var pay = sees(t, k), nf = c.f + (pay ? 0 : w), na = a + (pay ? w : 0); if (nf > F || na > A || k in best && best[k] <= nf) return;
          var e = { x: x, y: y, f: nf, prev: c }; if (pay) lay[na].push(e); else { var j = q.length; while (j > i + 1 && q[j - 1].f > nf) j--; q.splice(j, 0, e); }
        });
      }
    }
    return res;
  }
  function pathTo(rch, k) { if (rch[k] && rch[k].path) return rch[k].path; var p = []; while (k && rch[k] && rch[k].prev) { p.unshift(un(k)); k = rch[k].prev; } return p; }
  function stepsLeft(S, u) { if (u.still || u.sleep) return 0; if (!u.side && quiet(S)) return Math.max(0, RULE.march - u.moved); if (S.nx && !u.side) return (u.free || 0) + Math.max(0, Math.floor(u.ap / unit(u) + 1e-6) - (u.slowT > 0 ? u.slow : 0)); return (u.free || 0) + Math.max(0, Math.min(u.ap, u.mv - (u.slowT > 0 ? u.slow : 0) - u.moved)); }
  function unit(u) { return u.acted ? NX.after : NX.step; }           // 새 규칙의 한 걸음 값
  function atkCost(u) { return u.wap || 2; }                             // 무기 공격 한 번의 행동력
  function apLeft(S, u, d) { var c = typeof d === "object" ? d : { d: d }; d = c.d; if (S.nx) return Math.round((u.ap - (quiet(S) ? (c.a || 0) * NX.step : Math.max(0, d - (u.free || 0)) * unit(u))) * 2) / 2; return quiet(S) ? u.ap : u.ap - Math.max(0, d - (u.free || 0)); }          // 그만큼 걷고 남는 행동력 (조용할 때는 걷기가 공짜)
  function field(S, list, u) {       // 목표까지 걸음 값 (사람은 무시, 오르막·물 셈)
    var D = {}, q = [], i, n, fk = S.fc && (u && u.side && SWIM[u.key] ? "w" : "") + list.map(function (t) { return t.x + "," + t.y; }).join(";"); if (fk && S.fc[fk]) return S.fc[fk]; if (fk) S.fc[fk] = D;
    function put(d, c) { (q[d] = q[d] || []).push(c); }
    list.forEach(function (t) { D[key(t.x, t.y)] = 0; put(0, { x: t.x, y: t.y }); });
    for (n = 0; n < q.length; n++) for (i = 0; q[n] && i < q[n].length; i++) {
      var c = q[n][i]; if (D[key(c.x, c.y)] !== n) continue;
      DIRS.forEach(function (v) { var p = { x: c.x + v[0], y: c.y + v[1] }, k = key(p.x, p.y); if (!inside(p.x, p.y) || S.cover[k]) return; var w = stepCost(S, p, c, u), d = n + w; if (w === Infinity || ter(S, p) === "deep" || (k in D && D[k] <= d)) return; D[k] = d; put(d, p); });
    }
    return D;
  }

  function mvOf(m) { return Math.max(0, m.mv - (m.slowT > 0 ? m.slow : 0)); }

  // ── 방향·엄폐·명중 ──────────────────
  function sideOf(p, t) {            // 상대가 바라보는 쪽을 기준으로 어디서 치나
    var dx = p.x - t.x, dy = p.y - t.y, dot = dx * t.fx + dy * t.fy, per = Math.abs(dx * t.fy - dy * t.fx);
    return dot > per ? "front" : -dot > per ? "back" : "side";
  }
  /* 떨어져서 칠 때 막아 주는 것: 엄폐물 → 언덕 턱 → 풀숲. 위에서 쏘면 완전은 반으로, 반은 없는 것으로 쳐요 */
  function coverOf(S, p, t) {
    if (dist(p, t) <= 1) return null;
    var dx = p.x - t.x, dy = p.y - t.y, best = null, up = ht(S, p) - ht(S, t), h0 = ht(S, t);
    function look(ox, oy) {
      var q = { x: t.x + ox, y: t.y + oy }, c = S.cover[key(q.x, q.y)], hh = inside(q.x, q.y) ? ht(S, q) - h0 : 0;
      if (c && hh < 0) c = c.kind === "full" && hh === -1 ? { kind: "half", id: c.id } : null;                // 아래 칸에 있는 엄폐물은 그만큼 낮아요
      if ((!c || c.kind === "half") && hh > 0) c = hh >= 2 ? { kind: "full", id: "ledge" } : c && hh > 0 ? { kind: "full", id: c.id } : { kind: "half", id: "ledge" };
      if (c && (!best || c.kind === "full")) best = c;
    }
    if (Math.abs(dx) >= Math.abs(dy) && dx) look(Math.sign(dx), 0);
    if (Math.abs(dy) >= Math.abs(dx) && dy) look(0, Math.sign(dy));
    if (!best && ter(S, t) === "grass") best = { kind: "half", id: "grass" };
    if (best && up > 0) best = best.kind === "full" ? { kind: "half", id: best.id } : null;
    return best;
  }
  function inRange(S, p, t, spec) {
    var dx = Math.abs(p.x - t.x), dy = Math.abs(p.y - t.y);
    if (!dx && !dy || spec.min && dx + dy < spec.min) return false;             // 저격총은 가까우면 못 쏴요
    var hp = ht(S, p), hq = ht(S, t);
    if (spec.rng === 1 && Math.abs(hp - hq) > 1) return false;                 // 바로 옆 공격은 한 단 차이까지
    if (spec.shape === "box") return Math.max(dx, dy) <= spec.rng;
    if (spec.shape === "line") {
      if (dx && dy || dx + dy > spec.rng) return false;
      var sx = Math.sign(t.x - p.x), sy = Math.sign(t.y - p.y), x = p.x + sx, y = p.y + sy;
      while (x !== t.x || y !== t.y) { var c = S.cover[key(x, y)]; if (c && c.kind === "full" || ht(S, { x: x, y: y }) > Math.max(hp, hq)) return false; x += sx; y += sy; }   // 큰 배관은 증기·숨결을 막아요
      return true;
    }
    return dx + dy <= spec.rng && !(S.nx && spec.gun && !(spec.near >= dx + dy) && blocked(S, p, t, spec.lob));
  }
  /* 새 규칙: 총알 길을 막는 것 (바위, 큰 나무, 벽, 높은 언덕). 상자처럼 낮은 것은 안 막고 명중만 깎아요. 높은 데서는 바위 너머로도 보여요 */
  // lob = 포물선 (바람 활, 유탄포): 가운데가 볼록하게 떠서 바위와 큰 나무를 넘고, 두 단 넘게 솟은 벼랑만 막아요
  function blocked(S, p, t, lob) { var z = null, H = lob ? 0.6 + 0.25 * dist(p, t) : 0; trace(S, p, t, function (q, c, h, z0, f) { z0 += 4 * H * f * (1 - f); if (!z && (h > z0 || c && c.kind === "full" && h + 1.3 > z0)) z = q; }); return z; }
  // 날아가는 길에 걸리적거리는 낮은 것 (상자, 통, 낮은 바위). 쏘는 사람 바로 앞의 것은 넘겨 쏘고, 맞는 이 바로 앞의 것은 엄폐로 쳐요
  function inWay(S, p, t) { var l = []; trace(S, p, t, function (q, c, h, z0) { if (c && c.kind === "half" && h + 0.9 > z0 && dist(q, p) > 1 && dist(q, t) > 1) l.push({ x: q.x, y: q.y, k: key(q.x, q.y), gas: c.gas || null, id: c.id }); }); return l; }
  function shoots(S, a, spec, D) { return !!S.nx && D > 1 && !spec.over && !spec.lob && !spec.sweep && (a.side ? true : !spec.magic && (!spec.weapon || !!a.gun)); }      // 총, 쟁반 던지기, 몬스터의 불씨와 증기. 마법과 채찍은 아니에요
  function trace(S, p, t, fn) {
    var dx = t.x - p.x, dy = t.y - p.y, n = Math.max(Math.abs(dx), Math.abs(dy)) * 8, hp = ht(S, p), hq = ht(S, t), i, last = "";
    for (i = 1; i < n; i++) {
      var f = i / n, X = p.x + dx * f, Y = p.y + dy * f, x = Math.round(X), y = Math.round(Y); if (Math.max(Math.abs(X - x), Math.abs(Y - y)) > 0.36) continue;      // 모서리를 스치는 칸은 안 쳐요
      var k = key(x, y); if (k === last || x === p.x && y === p.y || x === t.x && y === t.y || !inside(x, y)) continue; last = k;
      fn({ x: x, y: y }, S.cover[k], S.h[k] || 0, hp + (hq - hp) * f + 0.7, f);
    }
  }
  function weaponSpec(u) { return { rng: u.rng, min: u.min || 0, hits: u.hits || 1, shape: u.shape, mult: u.part || 1, over: !!u.over1, crack: !!u.crack, el: u.el, kind: u.kind, re: u.re, name: "공격", weapon: true, gun: !!u.gun, magic: !!u.mg, multi: u.multi || null, lob: !!u.lob, drain: u.drain || 0 }; }
  /* 한꺼번에 맞는 칸 (t = 겨눈 칸, p = 치는 자리). 첫 칸은 언제나 t. 우리 편은 안 맞아요 */
  function splashCells(S, u, t, spec, p) {
    p = p || u; var out = [{ x: t.x, y: t.y }], f = { x: p.x, y: p.y, fx: 0, fy: 0 }, l = []; if (!spec.multi) return out; faceTo(f, t);
    if (spec.multi === "burst") l = DIRS.map(function (d) { return { x: t.x + d[0], y: t.y + d[1] }; }); else if (spec.multi === "pierce") l = [1, 2].map(function (n) { return { x: p.x + f.fx * n, y: p.y + f.fy * n }; }); else l = [-1, 1].map(function (n) { return { x: t.x + f.fy * n, y: t.y + f.fx * n }; });
    l.forEach(function (c) { if (c.x === t.x && c.y === t.y || c.x === p.x && c.y === p.y || !inside(c.x, c.y) || Math.abs(ht(S, c) - ht(S, t)) > 1) return; var q = S.cover[key(c.x, c.y)]; if (q && q.kind === "full" || spec.multi === "pierce" && !inRange(S, p, c, spec)) return; out.push(c); });
    return out;
  }
  function splash(S, u, t, spec, p) { return splashCells(S, u, t, spec, p).slice(1).map(function (c) { return at(S, c.x, c.y); }).filter(function (v) { return v && v.side !== u.side && v.hp > 0 && v !== t; }); }
  function skillSpec(id) { var k = B.SKILL[id]; return { rng: k.rng, shape: k.shape || "man", mult: k.mult || 1, el: k.el, kind: k.kind, re: k.re, magic: !!k.magic, drain: k.drain, slow: k.slow, name: k.name, skill: id, hits: k.hits || 1, push: k.push, sweep: k.sweep }; }

  // 한 번 치면 어떻게 되나 (p = 치는 자리)
  function calc(S, a, t, p, spec, opt) {
    opt = opt || {};
    var D = dist(p, t), spell = spec.magic && !a.side, cv = spell ? null : coverOf(S, p, t); if (cv && (spec.over || spec.lob) && cv.kind === "half") cv = null; else if (cv && spec.lob) cv = Object.assign({}, cv, { kind: "half" }); var dir = cv || spell ? "front" : sideOf(p, t), R = RULE[dir];      // 마법은 방향과 엄폐를 안 타요. 포물선은 낮은 엄폐는 안 타고 바위 엄폐는 반만
    var hit = a.side ? RULE.hitMon : (spec.weapon && a.gun && D > 1 ? RULE.hitGun : RULE.hitMelee);
    if (S.nx && !a.side) { if (spec.weapon && a.gun) hit -= NX.far * Math.max(0, D - Math.max(a.min ? a.min + 1 : 0, NX.farFrom)); } else if (spec.weapon && a.gun && !a.min && D === a.rng) hit -= 0.10;
    hit += R.hit + a.streak * RULE.streak + (a.pot.hit || 0) + (a.meal ? a.meal.hit : 0); if (spec.weapon && a.acc) hit += a.acc; if (a.side && t.parry && D === 1 && !t.sleep) hit -= t.parry; if (a.side && t.meal && t.meal.dodge && !t.sleep) hit -= t.meal.dodge;      // 커피: 몬스터가 덜 맞혀요(회피)      // 낫은 덜 맞고, 장검은 바로 옆 공격을 쳐내요
    var claw = t.side && !spec.crack && B.MON[t.key].claw && dir === "front" && !cv && !t.sleep;      // 바위게 집게 = 스스로 반 엄폐
    if (cv) hit -= (cv.kind === "full" ? RULE.full : RULE.half) + (t.meal ? t.meal.cover : 0); else if (claw) hit -= RULE.half;
    if (S.fog[key(p.x, p.y)] || S.fog[key(t.x, t.y)]) hit -= RULE.fog;
    if (opt.over && !(a.meal && a.meal.watch)) hit -= RULE.overwatch;
    var dh = ht(S, p) - ht(S, t);                                                // 높은 데서 칠수록 잘 맞고 세요
    hit += RULE.up * dh;
    hit += Math.max(-0.10, Math.min(0.10, (a.spd - t.spd) * 0.01)); if (t.dim) hit -= t.dim;       // 민첩
    if (spell) hit = RULE.hitMagic;
    hit = Math.max(0.10, Math.min(RULE.hitMax, hit));
    var crit = RULE.crit + a.luk * RULE.luk + R.crit + (a.critUp || 0) + (spec.weapon && a.stab && dir !== "front" ? a.stab : 0), m = spec.mult * R.dmg * (1 + RULE.upDmg * Math.max(0, dh));
    var up = !spec.weapon && a.elUp && (a.elUp[spec.el] || a.elUp[spec.kind]); if (up) m *= 1 + up; if (spell) m *= a.wise || 1;
    if (spec.weapon && a.gun && D === 1 && !a.side && !a.close) m *= 0.7;                 // 총은 바로 옆에서 약해요
    if (a.buff > 0) m *= 1.2;
    if (a.side && B.MON[a.key] && B.MON[a.key].high && dh > 0) m *= B.MON[a.key].high;      // 결정 산양: 낮은 데 선 사람을 들이받으면 (0.9.4)
    if (a.pot.atkT > 0) m *= 1 + a.pot.atk;
    var af = B.aff(spec.el, t.elm); if (a.side) af = 1 + (af - 1) * RULE.foeAff; m *= af;                                   // 상성
    var shell = t.side && !spec.crack && B.MON[t.key].shell && dir !== "back";
    if (shell && !spec.magic) m *= RULE.shell;
    var df = (spec.magic ? t.res : t.def + (shell ? 2 : 0)) + (t.pot.defT > 0 ? t.pot.def : 0) + (t.roll ? 3 : 0), v = (spell ? a.mag : a.atk) * m * (1 - Math.min(RULE.defMax, RULE.defPer * df));
    if (t.race === "krag" && dir === "front") v *= 0.7;
    v *= t.guard;
    var lo = Math.max(1, Math.round(v * 0.9)), hi = Math.max(1, Math.round(v * 1.1));
    var ev = hit * v * (1 + crit * (RULE.critMul - 1)) + (1 - hit) * v * (spec.weapon && a.gun && !a.side || S.nx && a.side && !t.sleep ? 0 : RULE.graze);
    var way = shoots(S, a, spec, D) ? inWay(S, p, t) : [], pass = 1 - Math.min(NX.stopMax, 1 - Math.pow(1 - NX.stop, way.length)); ev *= pass; hit *= pass;      // 길에 있는 것에 막힐 확률까지 넣은 명중
    if (t.side && B.MON[t.key].fireproof && spec.el === "fire") return { hit: hit, pass: pass, way: way, crit: 0, base: v, lo: lo, hi: hi, ev: 0.01, dir: dir, cover: cv ? cv.kind : null, soak: true, magic: spell, af: af, dh: dh, hits: spec.hits || 1 };   // 불을 먹고 나아요
    return { claw: !!claw, dh: dh, hit: hit, pass: pass, way: way, crit: crit, base: v, lo: lo, hi: hi, ev: t.veil ? 0.01 : ev * (spec.hits || 1), dir: dir, cover: cv ? cv.kind : null, coverId: cv ? cv.id : null, af: af, magic: spell, weak: af > 1, soft: af < 1, shell: !!shell && !spec.magic, veil: !!t.veil, hits: spec.hits || 1 };
  }

  function faceTo(u, p) {
    var dx = p.x - u.x, dy = p.y - u.y;
    if (!dx && !dy) return;
    if (Math.abs(dx) > Math.abs(dy)) { u.fx = Math.sign(dx); u.fy = 0; } else { u.fx = 0; u.fy = Math.sign(dy); }
  }

  // ── 치기 ─────────────────────────
  function strike(S, a, t0, spec, ev, opt) {
    opt = opt || {};
    var t = t0;
    // 방패 서기: 바로 옆 동료 대신 맞기
    if (!t.side) {
      var g = alive(S, 0).filter(function (v) { return v.protect === t.uid && v !== t && !v.sleep && dist(v, t) === 1; })[0];
      if (g) { ev.push({ t: "text", uid: g.uid, text: "대신 막기!", c: "#8fdcff" }); t = g; }
    }
    if (!opt.ex) faceTo(a, t);
    var hits = spec.hits || 1, landed = false;
    for (var i = 0; i < hits && t.hp > 0; i++) {
      var c = calc(S, a, t, a, spec, opt), roll = rnd(), kind, dmg, mult = opt.mult || 1, isCrit = false;
      var e = { t: "hit", i: i, a: a.uid, u: t.uid, dir: c.dir, el: spec.el, kind0: spec.kind, mg: !!c.magic, soft: c.soft, skill: spec.skill || null, gun: dist(a, t) > 1, fx: a.fx, fy: a.fy, over: !!opt.over }; if (opt.ex) e.ex = true;      // ex = 한꺼번에 맞는 둘째부터
      if (c.soak) { var sk = Math.min(t.max - t.hp, Math.round(c.base * 0.5)); t.hp += sk; ev.push({ t: "text", uid: t.uid, text: "불을 먹었어요!", c: "#ffb86b" }, { t: "heal", u: t.uid, n: sk, hp: t.hp }); a.pot.hit = 0; continue; }
      if (t.veil) { t.veil = 0; e.kind = "veil"; e.dmg = 0; e.hp = t.hp; ev.push(e); continue; }
      if (!opt.sure && roll >= c.pass) { stopped(S, a, t, e, ev, c.way[Math.min(c.way.length - 1, Math.floor((roll - c.pass) / (1 - c.pass) * c.way.length))]); a.streak++; continue; }      // 날아가다 막힘
      landed = true;
      if (opt.sure || roll < c.hit) {
        isCrit = !opt.sure && rnd() < c.crit; a.streak = 0;
        dmg = c.base * (isCrit ? RULE.critMul : 1) * (0.9 + rnd() * 0.2) * mult; kind = isCrit ? "crit" : "hit";
      } else { dmg = c.base * RULE.graze * mult; a.streak++; kind = "graze"; }
      if (kind === "graze" && spec.weapon && a.gun && !a.side && opt.ex) { e.kind = "miss"; e.dmg = 0; e.hp = t.hp; ev.push(e); continue; }
      if (kind === "graze" && spec.weapon && a.gun && !a.side) { miss(S, a, t, e, ev); continue; }                 // 총알이 빗나감: 피해 없이 뒤로 날아가요
      if (kind === "graze" && S.nx && a.side && !t.sleep) {                 // 새 규칙: 몬스터의 공격은 완전히 피해요 (자는 사람은 못 피해요)
        var bx = t.x - a.x, by = t.y - a.y, bn = Math.sqrt(bx * bx + by * by) || 1; e.kind = "miss"; e.dodge = true; e.dmg = 0; e.hp = t.hp; e.sx = t.x + bx / bn * 2; e.sy = t.y + by / bn * 2;
        var bt = shoots(S, a, spec, dist(a, t)) && strayTank(S, a, t); if (bt) { e.sx = bt.x; e.sy = bt.y; } ev.push(e); if (bt) struck(S, a, bt, ev); continue;
      }
      dmg = Math.max(1, Math.round(dmg));
      if (opt.sure) dmg = Math.max(dmg, t.hp);
      var real = Math.min(dmg, t.hp);
      t.hp -= real; if (!t.side) S.lost += real;
      if (a.chill && !spec.skill && kind !== "graze" && t.hp > 0) { t.slow = Math.max(t.slowT > 0 ? t.slow : 0, a.chill); t.slowT = Math.max(t.slowT, 1); e.chill = true; }
      if (t.sleep && t.hp > 0) { t.sleep = 0; e.woke = true; }
      e.kind = kind; e.dmg = dmg; e.hp = t.hp; e.weak = c.weak;
      ev.push(e);
      if (t.side && B.MON[t.key].goo && real > 0) goo(S, t, ev);                                  // 꿀단지 개미 (0.9.4)
      if (t.side && B.MON[t.key].thorn && !a.side && !spec.magic && dist(a, t) <= 1 && real > 0 && a.hp > 0) { ev.push({ t: "text", uid: a.uid, text: "따끔!", c: "#bfeaff" }); hurt(S, a, Math.max(1, Math.round(real * B.MON[t.key].thorn)), "thorn", ev); }      // 서리 성게
      if (spec.drain && a.hp < a.max) { var dn = Math.min(a.max - a.hp, Math.round(real * spec.drain)); if (dn > 0) { a.hp += dn; ev.push({ t: "heal", u: a.uid, n: dn, hp: a.hp }); } }
      if (spec.slow && spec.magic && kind !== "graze" && t.hp > 0) { chill(t, spec.slow); ev.push({ t: "text", uid: t.uid, text: spec.slow > 5 ? "꼼짝 못 해요!" : "걸음 −" + spec.slow, c: B.EL[spec.el].lite }); }
      if (t.hp <= 0) down(S, a, t, { el: opt.el || spec.el, kind: spec.kind, dir: c.dir, crit: isCrit }, ev);
    }
    a.pot.hit = 0;
    if (t.side && !t.awake) wakeGroup(S, t.grp, ev);
    var c0 = { x: t.x, y: t.y }; if (c && !landed && !c.soak && e.kind !== "veil") return t;      // 다 막혔으면 밀거나 얼리지 않아요
    if (spec.push && t.hp > 0) push(S, a, t, ev);
    if (spec.re === "ice" && ter(S, c0) === "water" && t.hp > 0) { chill(t); ev.push({ t: "text", uid: t.uid, text: "발이 얼었어요! 걸음 −" + RULE.iceSlow, c: "#bfeaff" }); }
    if (spec.re && !opt.area) react(S, [c0], spec.re, ev);
    return t;
  }
  /* 빗나간 총알이 갈 곳. 늘 같은 데로 가서 쏘기 전에 보여 줄 수 있어요
     맞은 이의 둘레나 바로 뒤에 있는 열매나무 중 총알 길에 제일 가까운 것. 없으면 뒤쪽 빈 데로 */
  function strayOf(S, a, t) {
    var dx = t.x - a.x, dy = t.y - a.y, n = Math.sqrt(dx * dx + dy * dy) || 1, best = null; dx /= n; dy /= n;
    if (a.scar) Object.keys(S.gath).forEach(function (k) {
      if (S.gath[k].n <= 0) return; var q = un(k), rx = q.x - t.x, ry = q.y - t.y, al = rx * dx + ry * dy, pr = Math.abs(rx * dy - ry * dx); if (al < -1.05 || al > 4.05 || pr > 1.6 || dist(q, a) < 1) return;
      var s = pr * 1.5 + Math.abs(al) + (al < 0 ? 0.4 : 0); if (!best || s < best.s - 1e-6) best = { s: s, k: k, x: q.x, y: q.y };
    });
    return best ? { k: best.k, x: best.x, y: best.y } : { k: null, x: t.x + dx * 2.6 + dy * 0.35, y: t.y + dy * 2.6 - dx * 0.35 };
  }
  // 날아가던 것이 q 칸의 물건에 맞음
  function stopped(S, a, t, e, ev, q) { e.kind = "miss"; e.stop = q.id; e.dmg = 0; e.hp = t.hp; e.sx = q.x; e.sy = q.y; ev.push(e); struck(S, a, q, ev); }
  function struck(S, a, q, ev) {
    var k = key(q.x, q.y), c = S.cover[k]; if (!c) return;
    if (!c.gas) { ev.push({ t: "tink", x: q.x, y: q.y, id: c.id }); return; }
    if (rnd() < NX.burst) boom(S, q.x, q.y, ev); else ev.push({ t: "tink", x: q.x, y: q.y, gas: c.gas });
  }
  function strayTank(S, a, t) { if (a.tame) return null;          // 빗나가면 맞을 수 있는 통: 맞는 이 뒤 4칸까지, 총알 길 바로 옆
    var dx = t.x - a.x, dy = t.y - a.y, n = Math.sqrt(dx * dx + dy * dy) || 1, best = null; dx /= n; dy /= n;
    for (var x = t.x - 4; x <= t.x + 4; x++) for (var y = t.y - 4; y <= t.y + 4; y++) {
      var c = S.cover[key(x, y)]; if (!c || !c.gas) continue; var rx = x - t.x, ry = y - t.y, al = rx * dx + ry * dy, pr = Math.abs(rx * dy - ry * dx); if (al < 0.5 || al > 4.05 || pr > 1.05) continue;
      if (!best || al + pr < best.s) best = { s: al + pr, x: x, y: y, k: key(x, y), gas: c.gas, id: c.id };
    }
    return best;
  }
  function edgeOf(S, a, t) { if (a.lob) return null;             // 맞는 이 바로 앞의 낮은 엄폐물
    var dx = a.x - t.x, dy = a.y - t.y, l = []; if (Math.abs(dx) >= Math.abs(dy) && dx) l.push([Math.sign(dx), 0]); if (Math.abs(dy) >= Math.abs(dx) && dy) l.push([0, Math.sign(dy)]);
    return l.map(function (d) { var k = key(t.x + d[0], t.y + d[1]), c = S.cover[k]; return c && c.kind === "half" ? { x: t.x + d[0], y: t.y + d[1], k: k, gas: c.gas || null, id: c.id } : null; }).filter(Boolean)[0] || null;
  }
  function miss(S, a, t, e, ev) {
    if (S.nx) { var eg = edgeOf(S, a, t); if (eg && rnd() < NX.edge) { stopped(S, a, t, e, ev, eg); return; } }
    var q = strayOf(S, a, t), bt = S.nx && strayTank(S, a, t); if (bt && (!q.k || dist(bt, t) <= dist(q, t))) { e.kind = "miss"; e.dmg = 0; e.hp = t.hp; e.sx = bt.x; e.sy = bt.y; ev.push(e); struck(S, a, bt, ev); return; }
    var G = q.k && S.gath[q.k]; e.kind = "miss"; e.dmg = 0; e.hp = t.hp; e.sx = q.x; e.sy = q.y; ev.push(e); if (!G) return;
    G.scar = (G.scar || 0) + 1; G.how = a.scar; var dead = G.scar >= RULE.scar; if (dead) { G.was = G.n; G.n = 0; G.dead = a.scar; }
    ev.push({ t: "scar", k: q.k, x: q.x, y: q.y, how: a.scar, scar: G.scar, dead: dead, left: G.n, was: G.was || 0 });
  }
  function push(S, a, t, ev) {          // 한 칸 밀기. 낮은 데로 밀리면 떨어져서 다치고 등을 보여요
    var x = t.x + a.fx, y = t.y + a.fy, q = { x: x, y: y };
    if (!inside(x, y) || S.cover[key(x, y)] || at(S, x, y) || ter(S, q) === "deep") return;
    var dh = ht(S, t) - ht(S, q); if (dh < 0) return;
    t.x = x; t.y = y; t.roll = null; ev.push({ t: "push", u: t.uid, x: x, y: y });
    if (dh > 0) { t.fx = a.fx; t.fy = a.fy; ev.push({ t: "text", uid: t.uid, text: "굴러떨어짐!", c: "#ffe08a" }); hurt(S, t, RULE.fall * dh, "blunt", ev); }
  }
  // 쓰러뜨린 방법으로 재료 ★이 정해져요
  function lootStar(S, t, how) {
    var star = how.el === "fire" ? 1 : how.kind === "slash" && (how.dir === "back" || how.crit) ? 3 : 2;
    if (t.elite) star = 3;
    if (S.auto) star = Math.max(1, star - 1);
    return star;
  }
  function down(S, a, t, how, ev) {
    if (!t.side) { S.ko++; ev.push({ t: "ko", u: t.uid }); return; }
    var m = B.MON[t.key], star = lootStar(S, t, how), got = [];
    m.loot.forEach(function (l) {
      if (l.p && rnd() > l.p) return;
      var n = S.tune && S.tune.one ? 1 : l.min + Math.floor(rnd() * (l.max - l.min + 1));
      for (var i = 0; i < n; i++) { S.loot.push({ id: l.id, star: star }); }
      got.push({ id: l.id, n: n });
    });
    S.xp += S.nx ? NX.xpOf(t.key, t.elite) : m.xp * (t.elite ? 2 : 1);
    ev.push({ t: "ko", u: t.uid, loot: got, star: star, clean: how.kind === "slash" && star === 3 && !t.elite, cooked: how.el === "fire" });
  }

  // ── 우리 편 행동 (모두 '일어난 일' 목록을 돌려줌) ────────
  // dir = 가서 바라볼 쪽 [fx, fy]. 고른 방향은 다시 움직이거나 공격할 때까지 그대로예요
  function move(S, u, x, y, dir) {
    var r = reach(S, u, stepsLeft(S, u)), k = key(x, y), c = r[k];
    if (!c || !c.d || c.noStop) return null;
    var p = pathTo(r, k), from = { x: u.x, y: u.y }, last = p.length > 1 ? p[p.length - 2] : from;
    u.x = x; u.y = y; u.ap = apLeft(S, u, c); var fr = quiet(S) ? 0 : Math.min(u.free || 0, c.d); u.free -= fr; u.moved += c.d - fr - (c.a || 0); u.fx = dir ? dir[0] : x - last.x; u.fy = dir ? dir[1] : y - last.y; u.face = !!dir;
    var ev = [{ t: "move", u: u.uid, path: p, fx: u.fx, fy: u.fy }]; if (!S.nx) notice(S, ev); return ev;      // 새 규칙: 걷는 동안은 안 들켜요. 공격하거나 차례를 마칠 때 들켜요
  }
  // 함께 걷기: 앞사람이 간 곳 둘레로 나머지도 (들키는 칸에는 안 들어가요)
  function march(S, u, x, y, dir) {
    if (!quiet(S)) return move(S, u, x, y, dir);
    var r = reach(S, u, stepsLeft(S, u)), c = r[key(x, y)]; if (!c || !c.d || c.noStop) return null;
    var list = [], ev = [{ t: "moves", list: list }];
    function go(v, rr, k, d) { var p = pathTo(rr, k), q = un(k), last = p.length > 1 ? p[p.length - 2] : { x: v.x, y: v.y }; if (S.nx) v.ap = apLeft(S, v, rr[k]); v.x = q.x; v.y = q.y; v.moved += rr[k].d - (rr[k].a || 0); v.fx = d ? d[0] : q.x - last.x; v.fy = d ? d[1] : q.y - last.y; v.face = !!d; list.push({ u: v.uid, path: p, fx: v.fx, fy: v.fy }); }
    go(u, r, key(x, y), dir);
    alive(S, 0).filter(function (v) { return v !== u && !v.sleep; }).sort(function (a, b) { return dist(a, u) - dist(b, u); }).forEach(function (v) {
      var rr = reach(S, v, stepsLeft(S, v)), F = field(S, [u], v), me = key(v.x, v.y), bk = { k: me, v: (me in F ? F[me] : 99) }; if (bk.v <= 1) return;
      Object.keys(rr).forEach(function (k) { if (!rr[k].d || rr[k].noStop || !(k in F)) return; var s = F[k] + rr[k].d * 0.01; if (s < bk.v - 0.5 && !seenAt(S, un(k), v).length) bk = { k: k, v: s }; });
      if (bk.k !== me) go(v, rr, bk.k, dir);
    });
    if (!S.nx) notice(S, ev); return ev;
  }
  function kiCost(u, id) { var k = B.SKILL[id].ki; return u.improv && u.ki === k - 1 ? k - 1 : k; }     // 임기응변
  function apCost(u, id) { return id === "cover" && u.cover1 ? 1 : 2; }
  function canSkill(u, id) { return !u.acted && !u.sleep && u.ap >= apCost(u, id) && u.ki >= kiCost(u, id); }
  function pay(u, id) { var c = kiCost(u, id); if (c < B.SKILL[id].ki) u.improv = false; u.ki -= c; act(u, apCost(u, id)); }
  function cry(u, id, cells, x, y) { return B.SKILL[id].magic ? { t: "magic", u: u.uid, id: id, el: B.SKILL[id].el, cells: cells || [], x: x, y: y } : { t: "skill", u: u.uid, id: id }; }
  function act(u, n) { u.ap -= n || 2; u.acted = true; }

  function attack(S, u, t, skill, mult) {
    var spec = skill ? skillSpec(skill) : weaponSpec(u), ev = [];
    if (skill ? !canSkill(u, skill) : (u.acted || u.ap < atkCost(u) || u.sleep)) return null;
    if (!inRange(S, u, t, spec)) return null;
    if (skill) { pay(u, skill); faceTo(u, t); ev.push(cry(u, skill, spec.sweep ? lineCells(S, u, u.fx, u.fy, spec.rng) : [{ x: t.x, y: t.y }], t.x, t.y)); } else act(u, atkCost(u));
    if (spec.sweep) {
      faceTo(u, t);
      lineCells(S, u, u.fx, u.fy, spec.rng).forEach(function (c) { var v = at(S, c.x, c.y); if (v && v.side !== u.side) strike(S, u, v, spec, ev, { mult: mult }); });
      react(S, lineCells(S, u, u.fx, u.fy, spec.rng), spec.re, ev);
    } else { var ex = splash(S, u, t, spec); strike(S, u, t, spec, ev, { mult: mult }); ex.forEach(function (v) { if (v.hp > 0) strike(S, u, v, spec, ev, { mult: mult, ex: true }); }); if (spec.weapon && u.din) noisy(S, u.din, ev); }
    u.face = true; check(S, ev, u);          // 공격하면 공격한 쪽을 봐요
    return ev;
  }
  // 불·얼음 기술을 풀숲이나 물 칸에 바로 쓰기
  function castOk(S, u, id, q, p) { var sp = skillSpec(id), k = key(q.x, q.y); return !S.cover[k] && !at(S, q.x, q.y) && reacts(S, k, sp.re) && inRange(S, p || u, q, sp); }
  function cast(S, u, id, q) {
    if (!canSkill(u, id) || !castOk(S, u, id, q)) return null;
    var sp = skillSpec(id), ev = []; pay(u, id); faceTo(u, q); ev.push(cry(u, id, sp.sweep ? lineCells(S, u, u.fx, u.fy, sp.rng) : [q], q.x, q.y)); u.face = true; ev.push({ t: "face", u: u.uid, fx: u.fx, fy: u.fy });
    var cs = sp.sweep ? lineCells(S, u, u.fx, u.fy, sp.rng) : [q];
    if (sp.sweep) cs.forEach(function (c) { var v = at(S, c.x, c.y); if (v && v.side) strike(S, u, v, sp, ev); });
    react(S, cs, sp.re, ev); check(S, ev, u); return ev;
  }
  /* 칸을 골라 쓰는 마법과 내 둘레 마법. 우리 편은 안 다쳐요 (불붙은 풀숲과 터진 통에는 다쳐요) */
  function areaCells(S, id, q, p) {        // q = 고른 칸, p = 쓰는 자리
    var K = B.SKILL[id], out = [], x, y;
    if (K.area === "cross") out = [[0, 0]].concat(DIRS).map(function (d) { return { x: q.x + d[0], y: q.y + d[1] }; });
    else if (K.area === "box") out = around(q.x, q.y);
    else if (K.area === "wide") { for (x = p.x - K.rng; x <= p.x + K.rng; x++) for (y = p.y - K.rng; y <= p.y + K.rng; y++) if (dist(p, { x: x, y: y }) <= K.rng) out.push({ x: x, y: y }); }
    else if (K.area === "row") { var f = { x: p.x, y: p.y, fx: 0, fy: 0 }; faceTo(f, q); out = [-1, 0, 1].map(function (i) { return { x: q.x + (f.fy ? i : 0), y: q.y + (f.fx ? i : 0) }; }); }
    else out = [q];
    return out.filter(function (c) { return inside(c.x, c.y); });
  }
  function wallOk(S, c) { var k = key(c.x, c.y); return !S.cover[k] && !at(S, c.x, c.y) && !S.gath[k] && ter(S, c) !== "deep" && S.pads.indexOf(k) < 0 && !S.vents.some(function (v) { return v.x === c.x && v.y === c.y; }) && !(S.wave && S.wave.cells.some(function (w) { return w.x === c.x && w.y === c.y; })); }
  function spellTo(S, u, id, q, p) {       // 거기에 쓰면 닿는 이들
    var K = B.SKILL[id]; return areaCells(S, id, q, p || u).map(function (c) { var v = at(S, c.x, c.y); return v === u && p ? null : v; }).concat(p && areaCells(S, id, q, p).some(function (c) { return c.x === p.x && c.y === p.y; }) ? [u] : []).filter(function (v) { return v && (K.heal || K.dim ? !v.side : v.side); });
  }
  function spellOk(S, u, id, q, p) {
    var K = B.SKILL[id]; p = p || u; if (!K || !K.area) return false; if (K.at === "self") return K.dim ? true : spellTo(S, u, id, q || p, p).length > 0;
    if (!q || K.at !== "cell" || !inside(q.x, q.y) || dist(p, q) > K.rng) return false;
    if (K.wall) return dist(p, q) > 0 && wallOk(S, q);
    var l = spellTo(S, u, id, q, p); if (K.heal && l.some(function (v) { return v.hp < v.max; }) || !K.heal && l.length) return true;
    return !!K.re && areaCells(S, id, q, p).some(function (c) { return reacts(S, key(c.x, c.y), K.re); }) || !K.heal && areaCells(S, id, q, p).some(function (c) { return (S.cover[key(c.x, c.y)] || {}).gas; });
  }
  function healOf(u, K) { return Math.round(u.mag * K.heal * (u.wise || 1)); }
  function spell(S, u, id, q) {
    if (!canSkill(u, id)) return null; q = q || { x: u.x, y: u.y }; if (!spellOk(S, u, id, q)) return null;
    var K = B.SKILL[id], cs = areaCells(S, id, q, u), to = spellTo(S, u, id, q), sp = skillSpec(id), ev = []; pay(u, id);
    if (K.at !== "self" && (q.x !== u.x || q.y !== u.y)) { faceTo(u, q); u.face = true; }
    if (K.wall) cs = cs.filter(function (c) { return wallOk(S, c); });
    var m = cry(u, id, cs, q.x, q.y); m.fx = u.fx; m.fy = u.fy; ev.push(m);
    if (K.wall) cs.forEach(function (c) { S.cover[key(c.x, c.y)] = { kind: "full", id: "cover_wall", turns: K.wall }; ev.push({ t: "wall", x: c.x, y: c.y, id: "cover_wall", full: true }); });
    if (K.heal) to.forEach(function (v) { var n = Math.min(healOf(u, K), v.max - v.hp); if (n > 0) { v.hp += n; ev.push({ t: "heal", u: v.uid, n: n, hp: v.hp, mg: true }); } });
    if (K.dim) { to.forEach(function (v) { v.dim = K.dim; ev.push({ t: "text", uid: v.uid, text: "가려졌어요", c: "#e6ccff" }); }); var h = Math.min(S.noise, K.hush); if (h) { S.noise -= h; ev.push({ t: "noise", n: -h, noise: S.noise, need: need(S), stage: S.stage }); } }
    if (K.mult) { var f = { fx: u.fx, fy: u.fy }; to.forEach(function (v) { if (v.hp > 0) strike(S, u, v, sp, ev, { area: true }); }); u.fx = f.fx; u.fy = f.fy; }
    if (K.re) react(S, cs, K.re, ev);
    if (K.mult) cs.forEach(function (c) { var o = S.cover[key(c.x, c.y)]; if (o && o.gas) boom(S, c.x, c.y, ev); });       // 휩쓸린 통은 터져요
    if (K.noise) noisy(S, K.noise, ev);
    check(S, ev, u); return ev;
  }
  function spellTest(S0, uid, id, q, p) {  // 쓰면 누가 얼마나 다치고 낫나 (미리보기: 빗나감·치명타 없이). 규칙을 그대로 돌려서 통이 터지는 것까지
    var S = clone(S0), u = get(S, uid), old = rnd, ev, sum = {}; if (p) { u.x = p.x; u.y = p.y; } rnd = function () { return 0.5; };
    try { ev = spell(S, u, id, q) || []; } finally { rnd = old; }
    ev.forEach(function (e) { var k = e.u; if (e.t !== "hit" && e.t !== "burn" && e.t !== "heal") return; var r = sum[k] = sum[k] || { dmg: 0, heal: 0 }; if (e.t === "heal") r.heal += e.n; else { r.dmg += e.dmg; r.ko = e.hp <= 0; if (e.t === "hit") { r.weak = e.weak; r.soft = e.soft; } } });
    return { hits: Object.keys(sum).map(function (k) { return Object.assign({ u: get(S0, k) }, sum[k]); }), ev: ev };
  }
  function lineCells(S, p, fx, fy, n) {
    var out = [];
    for (var i = 1; i <= n; i++) { var x = p.x + fx * i, y = p.y + fy * i, c = S.cover[key(x, y)]; if (!inside(x, y) || (c && c.kind === "full") || ht(S, { x: x, y: y }) > ht(S, p) + 1) break; out.push({ x: x, y: y }); }
    return out;
  }
  // 마무리: 체력 30% 아래 적을 불로 확실하게 (익은 재료 ★1)
  function canFinish(S, u, t, p) { return t.side === 1 && !B.MON[t.key].fireproof && t.hp > 0 && t.hp / t.max <= RULE.finishAt && !u.acted && inRange(S, p || u, t, weaponSpec(u)); }
  function finish(S, u, t) {
    if (!canFinish(S, u, t) || u.ap < atkCost(u) || u.sleep) return null;
    var ev = [], sp = weaponSpec(u); act(u, atkCost(u)); sp.el = "fire"; sp.re = "fire";
    strike(S, u, t, sp, ev, { sure: true, el: "fire" }); u.face = true; check(S, ev, u); return ev;
  }
  function breakable(c) { return !!c && c.kind === "half" && !c.g && !c.turns; }
  function crateSpec(S, u, k) { var c = S.cover[k]; return c && c.gas ? { rng: Math.max(RULE.tankRng, u.rng), shape: "man", near: RULE.tankRng, gun: S.nx && !!u.gun, lob: !!u.lob } : weaponSpec(u); }      // 통은 누구나 3칸 안에서 돌을 던져 터뜨려요. 더 먼 통은 총으로 (새 규칙: 길이 트여야)
  function crate(S, u, x, y) {        // 상자·바위 부수기, 통 터뜨리기
    var c = S.cover[key(x, y)];
    if (!breakable(c) || u.acted || u.ap < 2 || u.sleep || !inRange(S, u, { x: x, y: y }, crateSpec(S, u, key(x, y)))) return null;
    act(u); faceTo(u, { x: x, y: y }); u.face = true; c.hp -= u.atk;
    var ev = [{ t: "crate", u: u.uid, x: x, y: y, fx: u.fx, fy: u.fy, broke: c.hp <= 0, hp: Math.max(0, c.hp), max: RULE.crateHp, id: c.id, gun: dist(u, { x: x, y: y }) > 1 }];
    if (c.hp <= 0) { if (c.gas) boom(S, x, y, ev); else delete S.cover[key(x, y)]; }
    check(S, ev, u); return ev;
  }
  function allyOk(S, u, id, v, p) {
    var k = B.SKILL[id]; p = p || u;
    if (!v || v.side || v.hp <= 0 || (k.notSelf && v === u)) return false;
    if (v !== u && Math.abs(p.x - v.x) + Math.abs(p.y - v.y) > k.rng) return false;
    if (k.needActed && (v.sleep || !(v.acted || v.ap < 2))) return false;
    if (k.heal && !k.cure && v.hp >= v.max) return false;
    if (k.cure && v.hp >= v.max && !v.sleep && !v.dozing) return false;
    if (id === "veil" && v.veil) return false;
    if (id === "tail" && (v.free || v.sleep || v.still || quiet(S))) return false;
    return true;
  }
  function wake(v) { v.sleep = 0; if (v.dozing) { v.dozing = false; v.acted = false; v.moved = 0; } v.ap = v.apMax; }
  /* 물약·도구 쓰기 (행동력 1, 공격과 따로). g = 쓸 사람 {uid} 또는 칸 {x, y} */
  function itemOk(S, u, i, g) {
    var it = S.items[i], d = it && B.ITEM[it.id];
    if (!d || u.ap < 1 || u.sleep || S.over) return false;
    if (d.to === "self") return !d.slow || alive(S, 1).some(function (m) { return dist(m, u) <= d.rng; });
    if (!g) return false;
    if (d.to === "ally") {
      var v = g.uid ? get(S, g.uid) : null;
      if (!v || v.side || v.hp <= 0 || dist(u, v) > 1) return false;
      if (d.cure) return !!(v.sleep || v.dozing) || v.hp < v.max;
      if (d.heal) return v.hp < v.max;
      return !(v.sleep || v.dozing);
    }
    var D = Math.abs(u.x - g.x) + Math.abs(u.y - g.y);
    return D >= 1 && D <= d.rng && inside(g.x, g.y) && !S.cover[key(g.x, g.y)] && !at(S, g.x, g.y) && ter(S, g) !== "deep" && (!d.wall || !S.gath[key(g.x, g.y)]);
  }
  function useItem(S, u, i, g) {
    if (!itemOk(S, u, i, g)) return null;
    var it = S.items[i], d = B.ITEM[it.id], q = B.QUAL[it.star || 2], ev = [{ t: "item", u: u.uid, id: it.id }], v = d.to === "ally" ? get(S, g.uid) : null;
    S.items.splice(i, 1); u.ap -= 1;
    if (d.cure && (v.sleep || v.dozing)) { wake(v); ev.push({ t: "text", uid: v.uid, text: "잠이 깼어요", c: "#c4f5d3" }); }
    if (d.heal && v.hp < v.max) { var n = Math.min(Math.round(d.heal * q), v.max - v.hp); v.hp += n; ev.push({ t: "heal", u: v.uid, n: n, hp: v.hp }); }
    if (d.ap) { var ap = d.ap + (it.star === 3 ? 1 : 0); v.ap += ap; v.moved = Math.max(0, v.moved - ap); ev.push({ t: "text", uid: v.uid, text: "행동력 +" + ap, c: "#ffe08a" }); }
    if (d.atk) { v.pot.atk = d.atk * q; v.pot.atkT = d.turns; ev.push({ t: "text", uid: v.uid, text: "공격 +" + Math.round(d.atk * q * 100) + "%", c: "#ffb86b" }); }
    if (d.def) { v.pot.def = Math.round(d.def * q); v.pot.defT = d.turns; ev.push({ t: "text", uid: v.uid, text: "방어 +" + v.pot.def, c: "#8fdcff" }); }
    if (d.hit) { v.pot.hit = d.hit * q; ev.push({ t: "text", uid: v.uid, text: "명중 +" + Math.round(d.hit * q * 100) + "%", c: "#e6c8ff" }); }
    if (d.slow) alive(S, 1).forEach(function (m) { if (dist(m, u) <= d.rng) { m.slow = d.slow; m.slowT = d.turns + (it.star === 3 ? 1 : 0); ev.push({ t: "text", uid: m.uid, text: "끈끈! 걸음 −2", c: "#ffcf9a" }); } });
    if (d.wall) { S.cover[key(g.x, g.y)] = { kind: "half", id: it.id, hp: RULE.crateHp, turns: d.wall }; ev.push({ t: "wall", x: g.x, y: g.y, id: it.id }); }
    if (d.bait) {
      var m = alive(S, 1).filter(function (x) { return x.awake && !x.sleep && !x.roll && !x.dizzy; }).sort(function (a, b) { return dist(a, g) - dist(b, g) || (a.uid < b.uid ? -1 : 1); })[0];
      ev.push({ t: "bait", x: g.x, y: g.y });
      if (m) { m.bait = { x: g.x, y: g.y }; ev.push({ t: "text", uid: m.uid, text: "킁킁?", c: "#ffe08a" }); }
    }
    if (d.smoke) { S.over = "smoke"; ev.push({ t: "over", how: "smoke" }); }
    return ev;
  }
  function help(S, u, v, id) {        // 동료에게 쓰는 기술
    if (!canSkill(u, id) || !allyOk(S, u, id, v)) return null;
    var k = B.SKILL[id], ev = [cry(u, id, [{ x: v.x, y: v.y }], v.x, v.y)];
    pay(u, id);
    if (id === "tail") { v.free = k.steps; ev.push({ t: "text", uid: v.uid, text: "걸음 +" + k.steps, c: "#c9ffd9" }); }
    if (k.cure && (v.sleep || v.dozing)) { wake(v); ev.push({ t: "text", uid: v.uid, text: "잠이 깼어요", c: "#c4f5d3" }); }
    if (k.heal) { var n = Math.min(k.heal + (id === "heal" ? u.mag : 0), v.max - v.hp); v.hp += n; ev.push({ t: "heal", u: v.uid, n: n, hp: v.hp }); }
    if (id === "cheer") { v.ap = v.apMax; v.moved = 0; v.acted = false; v.still = false; v.guard = 1; v.over = false; ev.push({ t: "text", uid: v.uid, text: "한 번 더!", c: "#ffe08a" }); }
    if (id === "veil") { v.veil = 1; ev.push({ t: "text", uid: v.uid, text: "빛 장막", c: "#fff2b0" }); }
    if (id === "cover") { u.protect = v.uid; ev.push({ t: "text", uid: v.uid, text: "바위돌이 지켜요", c: "#8fdcff" }); }
    return ev;
  }
  function area(S, u, id) {           // 누르면 바로 쓰는 기술
    if (!canSkill(u, id)) return null;
    var k = B.SKILL[id], ev = [{ t: "skill", u: u.uid, id: id }];
    pay(u, id);
    if (id === "taunt") alive(S, 1).forEach(function (m) { if (dist(m, u) <= k.rng) { m.taunt = u.uid; faceTo(m, u); ev.push({ t: "face", u: m.uid, fx: m.fx, fy: m.fy }, { t: "text", uid: m.uid, text: "💢", c: "#ff9aa6" }); } });
    if (id === "brace") { u.guard = RULE.brace; u.still = true; ev.push({ t: "text", uid: u.uid, text: "버티기", c: "#8fdcff" }); }
    if (id === "sauce") alive(S, 0).forEach(function (v) { if (dist(v, u) <= k.rng) { v.buff = 2; ev.push({ t: "text", uid: v.uid, text: "공격 +20%", c: "#ffe08a" }); } });
    return ev;
  }
  function guard(S, u) { if (u.acted || u.ap < 1 || u.sleep) return null; u.ap = 0; u.acted = true; u.guard = RULE.guard; return [{ t: "text", uid: u.uid, text: "지키기", c: "#8fdcff" }]; }
  function watch(S, u) { if (u.acted || u.ap < 2 || u.sleep) return null; u.ap = 0; u.acted = true; u.over = true; return [{ t: "text", uid: u.uid, text: "경계", c: "#ffe08a" }]; }
  function turn(S, u, fx, fy) { u.fx = fx; u.fy = fy; u.face = true; return [{ t: "face", u: u.uid, fx: fx, fy: fy }]; }
  /* 맵 위 채집: 바로 옆(또는 선 칸)에서 한 번에 행동력 1, 재료 1개. 공격과 따로라 때리고 남은 행동력으로도 돼요 */
  function pickOk(S, u, k, p) { var G = S.gath[k], q = un(k); p = p || u; return !!G && G.n > 0 && !u.sleep && dist(p, q) <= 1 && Math.abs(ht(S, p) - ht(S, q)) <= 1; }
  function near(S, u, p) { p = p || u; return [[0, 0]].concat(DIRS).map(function (d) { return key(p.x + d[0], p.y + d[1]); }).filter(function (k) { return pickOk(S, u, k, p); }); }
  function gather(S, u, k) {
    k = k || near(S, u)[0];
    if (!k || u.ap < 1 || !pickOk(S, u, k) || S.over) return null;
    var G = S.gath[k], q = un(k), n = 1 + (G.n === G.max ? u.pick || 0 : 0);        // 수확 장갑: 처음 딸 때 하나 더
    u.ap -= 1; G.n--; S.picked += n; var f = { x: u.x, y: u.y, fx: u.fx, fy: u.fy }; faceTo(f, q);
    for (var i = 0; i < n; i++) S.loot.push({ id: G.ing, star: 2, pick: true });
    var ev = [{ t: "gather", u: u.uid, id: G.ing, n: n, k: k, x: q.x, y: q.y, left: G.n, fx: f.fx, fy: f.fy }]; noisy(S, RULE.noise.pick, ev); return ev;
  }
  function check(S, ev, who) {
    if (S.over) return; if (!S.nx) notice(S, ev); else if (who && who.hp > 0) notice(S, ev, who);
    if (!alive(S, 0).length) { S.over = "lose"; S.loot = S.loot.filter(function (l, i) { return i % 2 === 0; }); ev.push({ t: "over", how: "lose" }); return; }      // 모두 쓰러지면 절반을 흘려요
    // 무리 하나를 다 잡으면 숨 고르기: 잃은 체력을 조금 되찾아요
    [1, 2, 3, 4].forEach(function (g) {
      if ((S.beat = S.beat || {})[g] || !S.units.some(function (m) { return m.side && m.grp === g; }) || alive(S, 1).some(function (m) { return m.grp === g; })) return;
      var lum = alive(S, 0).some(function (u) { return u.race === "lumina"; });          // 빛의 몸
      S.beat[g] = 1; ev.push({ t: "clear", grp: g, all: !alive(S, 1).length });
      alive(S, 0).forEach(function (u) { var n = Math.round((u.max - u.hp) * RULE.rest * (lum ? 2 : 1)); if (n > 0) { u.hp += n; ev.push({ t: "heal", u: u.uid, n: n, hp: u.hp }); } });
    });
  }

  // ── 몬스터 차례 ─────────────────────
  // 몬스터마다 조금씩 다른 취향 (운이 아니라 정해진 값)
  function quirk(m, u) { var s = m.uid + u.uid, h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 997; return h / 997 * 1.4; }
  function monSpec(m) { return weaponSpec(m); }
  // 0.9.5 불꽃 도마뱀왕: 세 차례에 한 번 목도리를 펴고 앞쪽 부채꼴(1칸, 3칸, 3칸)로 불을 뿜어요
  function breathNext(m) { return !!(B.MON[m.key] || {}).breath && (m.clock + 1) % 3 === 2; }
  function cone(S, p, d) {
    var out = [], sx = -d[1], sy = d[0];
    for (var n = 1; n <= 3; n++) for (var w = -(n > 1 ? 1 : 0); w <= (n > 1 ? 1 : 0); w++) { var c = { x: p.x + d[0] * n + sx * w, y: p.y + d[1] * n + sy * w }; if (inside(c.x, c.y) && !(S.cover[key(c.x, c.y)] && S.cover[key(c.x, c.y)].kind === "full")) out.push(c); }
    return out;
  }
  function breathSpec(m) { var sp = weaponSpec(m); sp.magic = true; sp.el = "fire"; sp.weapon = false; sp.gun = false; sp.rng = 9; sp.min = 0; sp.mult = 0.75; sp.name = "불 뿜기"; sp.breath = true; return sp; }
  function planBreath(S, m, r, foes, out) {
    var best = null;
    Object.keys(r).forEach(function (k) {
      if (r[k].noStop && r[k].d) return;
      var p = un(k);
      DIRS.forEach(function (d) {
        var cs = cone(S, p, d), hit = foes.filter(function (u) { return cs.some(function (c) { return c.x === u.x && c.y === u.y; }); });
        if (!hit.length) return;
        var sc = hit.length * 4 - r[k].d * 0.05 + quirk(m, hit[0]);
        if (!best || sc > best.sc + 1e-9) best = { sc: sc, k: k, d: d, hit: hit, cs: cs };
      });
    });
    if (!best) return null;
    out.to = un(best.k); out.path = pathTo(r, best.k); out.act = "breath"; out.rdir = best.d; out.cells = best.cs; out.target = best.hit[0].uid; out.calc = calc(S, m, best.hit[0], out.to, breathSpec(m)); out.dir = out.calc.dir; out.hits = best.hit.map(function (u) { return u.uid; });
    return out;
  }
  function sporeNext(m) { return (m.key === "shroom" || !!(B.MON[m.key] || {}).spore) && (m.clock + 1) % 3 === 2; }
  // 꿀단지 개미가 맞으면 자기 칸과 둘레 네 칸이 3차례 끈적해요 (0.9.4)
  function goo(S, t, ev) {
    S.goo = S.goo || {}; var cs = [{ x: t.x, y: t.y }].concat(DIRS.map(function (d) { return { x: t.x + d[0], y: t.y + d[1] }; })).filter(function (c) { return inside(c.x, c.y) && !S.cover[key(c.x, c.y)] && ter(S, c) !== "deep"; });
    cs.forEach(function (c) { S.goo[key(c.x, c.y)] = 3; }); ev.push({ t: "goo", cells: cs, u: t.uid });
  }
  // 모래 두더지: 두 차례에 한 번 땅속으로 숨어 누군가의 바로 옆에서 튀어나와 쳐요 (0.9.4)
  function planDig(S, m, foes, out) {
    var spec = monSpec(m), best = null;
    foes.forEach(function (u) {
      DIRS.forEach(function (d) {
        var c = { x: u.x + d[0], y: u.y + d[1] }, k = key(c.x, c.y);
        if (!inside(c.x, c.y) || S.cover[k] || ter(S, c) === "deep" || at(S, c.x, c.y) || dist(m, c) > 8) return;
        var cc = calc(S, m, u, c, spec), sc = cc.ev + (cc.ev >= u.hp ? 8 : 0) + quirk(m, u) + (cc.dir === "back" ? 1 : 0);
        if (!best || sc > best.sc + 1e-9) best = { sc: sc, c: c, u: u, cc: cc };
      });
    });
    if (!best) return null;
    out.to = best.c; out.path = []; out.dig = true; out.act = "atk"; out.target = best.u.uid; out.dir = best.cc.dir; out.calc = best.cc; return out;
  }
  function plan(S, m) {
    var foes = alive(S, 0);
    if (m.taunt) { var tt = get(S, m.taunt); if (tt && tt.hp > 0) foes = [tt]; }
    var out = { uid: m.uid, from: { x: m.x, y: m.y }, to: { x: m.x, y: m.y }, path: [], act: null };
    if (!m.awake) { out.act = "idle"; return out; }
    if (m.sleep || !foes.length) { out.act = m.sleep ? "sleep" : null; return out; }
    if (m.dizzy) { out.act = "dizzy"; return out; }
    if (m.roll) return planRoll(S, m, out);
    var r = reach(S, m, mvOf(m));
    if (m.bait) return planTo(r, field(S, [m.bait], m), out, "bait");
    if (B.MON[m.key].shy && m.clock >= 1) return planFlee(S, m, r, foes, out);
    if (B.MON[m.key].roll) return planCurl(S, m, r, foes, out);
    if (B.MON[m.key].burrow && m.clock % 2 === 1) { var dg = planDig(S, m, foes, out); if (dg) return dg; }
    if (breathNext(m)) { var br = planBreath(S, m, r, foes, out); if (br) return br; }
    var spec = monSpec(m), best = null, spore = sporeNext(m);
    Object.keys(r).forEach(function (k) {
      if (r[k].noStop && r[k].d) return;
      var p = un(k);
      foes.forEach(function (u) {
        if (!inRange(S, p, u, spec)) return;
        var c = calc(S, m, u, p, spec), sc = c.ev + (c.ev >= u.hp ? 8 : 0) + quirk(m, u) - 0.05 * r[k].d;
        if (u.guard < 1) sc -= 0.5;
        if (spore) sc = 6 + quirk(m, u) - (u.sleep ? 5 : 0) - 0.05 * r[k].d;
        if (!best || sc > best.sc + 1e-9) best = { sc: sc, k: k, u: u, c: c };
      });
    });
    if (best) {
      out.to = un(best.k); out.path = pathTo(r, best.k); out.act = spore ? "spore" : "atk"; out.target = best.u.uid; out.dir = best.c.dir; out.calc = best.c;
      return out;
    }
    return planTo(r, field(S, foes, m), out, "move");
  }
  function planTo(r, F, out, act) {     // F 값이 제일 작은 칸으로 걷기만
    var bk = null;
    Object.keys(r).forEach(function (k) { if (r[k].noStop && r[k].d) return; var v = (k in F ? F[k] : 99) + r[k].d * 0.01; if (bk === null || v < bk.v) bk = { k: k, v: v }; });
    if (bk) { out.to = un(bk.k); out.path = pathTo(r, bk.k); }
    out.act = act === "bait" ? "bait" : out.path.length ? "move" : "wait";
    return out;
  }
  // 먼지 토끼: 우리 편에게서 제일 먼 칸으로 달려가 사라져요
  function planFlee(S, m, r, foes, out) {
    var bk = null;
    Object.keys(r).forEach(function (k) { if (r[k].noStop && r[k].d) return; var p = un(k), v = Math.min.apply(null, foes.map(function (u) { return dist(u, p); })) - r[k].d * 0.01; if (bk === null || v > bk.v) bk = { k: k, v: v }; });
    out.to = un(bk.k); out.path = pathTo(r, bk.k); out.act = "flee"; return out;
  }
  // 자갈 아르마딜로: 한 줄에 우리 편이 보이는 칸에서 몸을 말고(curl), 다음 차례에 그 줄로 굴러요(roll)
  function rollLine(S, m, p, d, n) {
    var cells = [], x = p.x, y = p.y;
    for (var i = 0; i < n; i++) {
      var was = { x: x, y: y }; x += d[0]; y += d[1];
      if (!inside(x, y) || S.cover[key(x, y)] || ter(S, { x: x, y: y }) === "deep" || ht(S, { x: x, y: y }) > ht(S, was)) return { cells: cells };
      var o = at(S, x, y);
      if (o && o !== m) return o.side ? { cells: cells } : { cells: cells, hit: o };
      cells.push({ x: x, y: y });
    }
    return { cells: cells };
  }
  function planCurl(S, m, r, foes, out) {
    var best = null, n = B.MON[m.key].roll;
    Object.keys(r).forEach(function (k) {
      if (r[k].noStop && r[k].d) return;
      var p = un(k);
      DIRS.forEach(function (d) {
        var L = rollLine(S, m, p, d, n);
        if (!L.hit || foes.indexOf(L.hit) < 0) return;
        var sc = 5 - r[k].d * 0.3 - L.cells.length * 0.2 + quirk(m, L.hit);
        if (!best || sc > best.sc + 1e-9) best = { sc: sc, k: k, d: d, u: L.hit };
      });
    });
    if (!best) return planTo(r, field(S, foes, m), out, "move");
    out.to = un(best.k); out.path = pathTo(r, best.k); out.act = "curl"; out.rdir = best.d; out.look = best.u.uid;
    return out;
  }
  function planRoll(S, m, out) {
    var d = [m.roll.x, m.roll.y], L = rollLine(S, m, m, d, mvOf(m) < m.mv ? 3 : B.MON[m.key].roll);
    out.path = L.cells; out.rolling = true; out.rdir = d;
    if (L.cells.length) out.to = L.cells[L.cells.length - 1];
    if (L.hit) { var sp = weaponSpec(m); sp.mult = B.MON[m.key].rollMult; out.act = "atk"; out.target = L.hit.uid; out.calc = calc(S, m, L.hit, out.to, sp); out.dir = out.calc.dir; } else out.act = "crash";
    return out;
  }
  function order(S) { return alive(S, 1).filter(function (m) { return m.awake; }).sort(function (a, b) { return b.spd - a.spd || (a.uid < b.uid ? -1 : 1); }); }
  // 지금 차례를 끝내면 몬스터가 할 일 (차례로 움직여 보며)
  function planAll(S0) {
    var S = lite(S0);
    return order(S).map(function (m) { var p = plan(S, m); m.x = p.to.x; m.y = p.to.y; if (p.act === "flee") m.hp = 0; if (p.act === "spore" && !(get(S, p.target).meal || {}).noSleep) get(S, p.target).sleep = 1; if (p.act === "atk") get(S, p.target).veil = 0; if (p.act === "atk" && B.MON[m.key].fog) steam(S, m, get(S, p.target)); return p; });
  }
  /* 방향을 따로 안 정한 사람은 저절로 돌아서요: 가까운 적 쪽을 먼저 보고, 예고된 피해가 더 작아지는 쪽이 있으면 그쪽.
     자리만 보고 정해서 몇 번을 다시 계산해도 같아요 → 화면에 보이는 방향·예고가 실제와 같음 */
  function autoFaces(S0) {
    var S = lite(S0), out = {}, foes = order(S), us = alive(S, 0).filter(function (u) { return !u.face && !u.sleep; });
    if (!foes.length) return out;
    us.forEach(function (u) { faceTo(u, foes.slice().sort(function (a, b) { return dist(a, u) - dist(b, u) || (a.uid < b.uid ? -1 : 1); })[0]); });
    function pain() { return planAll(S).reduce(function (s, p) { return s + (p.act === "atk" ? p.calc.ev : 0); }, 0); }
    us.forEach(function (u) {
      var near = { fx: u.fx, fy: u.fy }, best = { v: pain(), fx: u.fx, fy: u.fy };
      DIRS.forEach(function (d) { if (d[0] === near.fx && d[1] === near.fy) return; u.fx = d[0]; u.fy = d[1]; var v = pain(); if (v < best.v - 0.3) best = { v: v, fx: d[0], fy: d[1] }; });
      u.fx = best.fx; u.fy = best.fy; out[u.uid] = { fx: u.fx, fy: u.fy };
    });
    return out;
  }
  function applyFaces(S, ev) {
    var f = autoFaces(S);
    Object.keys(f).forEach(function (k) { var u = get(S, k); if (u.fx !== f[k].fx || u.fy !== f[k].fy) { u.fx = f[k].fx; u.fy = f[k].fy; ev && ev.push({ t: "face", u: k, fx: u.fx, fy: u.fy }); } });
  }
  function intents(S0) { var S = lite(S0); applyFaces(S); return planAll(S); }     // 화면에 보여 줄 예고
  function danger(S) {                 // 몬스터가 다음 차례에 닿을 수 있는 칸
    var out = {};
    alive(S, 1).forEach(function (m) {
      if (!m.awake || m.sleep || m.dizzy || m.bait) return;
      if (B.MON[m.key].roll) { if (m.roll) rollLine(S, m, m, [m.roll.x, m.roll.y], B.MON[m.key].roll).cells.concat(alive(S, 0).filter(function (u) { return rollLine(S, m, m, [m.roll.x, m.roll.y], 5).hit === u; })).forEach(function (c) { out[key(c.x, c.y)] = true; }); return; }
      if (B.MON[m.key].shy && m.clock >= 1) return;
      var r = reach(S, m, mvOf(m)), sp = monSpec(m);
      if (breathNext(m)) Object.keys(r).forEach(function (k) { if (r[k].noStop && r[k].d) return; var p = un(k); DIRS.forEach(function (d) { cone(S, p, d).forEach(function (c) { out[key(c.x, c.y)] = true; }); }); });
      Object.keys(r).forEach(function (k) {
        if (r[k].noStop && r[k].d) return;
        var p = un(k);
        for (var x = 0; x < W; x++) for (var y = 0; y < H; y++) if (!S.cover[key(x, y)] && inRange(S, p, { x: x, y: y }, sp)) out[key(x, y)] = true;
      });
    });
    return out;
  }

  function steam(S, m, t) {            // 두꺼비가 때리면 앞쪽 3칸이 증기로 덮여요
    faceTo(m, t); var cells = lineCells(S, m, m.fx, m.fy, 3);
    cells.forEach(function (c) { S.fog[key(c.x, c.y)] = 2; if (B.MON[m.key] && B.MON[m.key].ink) (S.ink = S.ink || {})[key(c.x, c.y)] = 1; else if (S.ink) delete S.ink[key(c.x, c.y)]; });
    return cells;
  }
  function monsterAct(S, m, ev) {
    if (!m.awake) return;
    if (m.sleep) { m.sleep--; return; }
    var p = plan(S, m), i, hold = B.MON[m.key].claw ? { x: m.fx, y: m.fy } : null;
    m.clock++; m.bait = null;
    if (p.act === "dizzy") { m.dizzy = 0; ev.push({ t: "text", uid: m.uid, text: "빙글빙글…", c: "#ffe08a" }); return; }
    if (p.rolling) { m.fx = p.rdir[0]; m.fy = p.rdir[1]; m.roll = null; ev.push({ t: "face", u: m.uid, fx: m.fx, fy: m.fy }, { t: "text", uid: m.uid, text: "데굴데굴!", c: "#ffb86b" }); }
    if (p.dig) { m.x = p.to.x; m.y = p.to.y; faceTo(m, get(S, p.target)); ev.push({ t: "dig", u: m.uid, x: m.x, y: m.y, fx: m.fx, fy: m.fy }); }
    // 걸어가기 (경계하던 사람이 보면 쏴요)
    if (p.path.length) {
      var e = { t: "move", u: m.uid, path: [], fx: m.fx, fy: m.fy }; ev.push(e);
      for (i = 0; i < p.path.length; i++) {
        var c = p.path[i];
        if (!hold) { m.fx = c.x - m.x; m.fy = c.y - m.y; }          // 바위게는 옆걸음: 집게는 보던 쪽 그대로
        m.x = c.x; m.y = c.y; e.hold = !!hold; e.roll = !!p.rolling;
        e.path.push({ x: c.x, y: c.y }); e.fx = m.fx; e.fy = m.fy;
        if (at2(S, m)) continue;                 // 동료 칸을 지나는 중
        var w = alive(S, 0).filter(function (u) { return u.over && !u.sleep && inRange(S, u, m, weaponSpec(u)); })[0];
        if (w) {
          w.over = false; ev.push({ t: "text", uid: w.uid, text: "경계 사격!", c: "#ffe08a" });
          strike(S, w, m, weaponSpec(w), ev, { over: true });
          if (m.hp <= 0) { check(S, ev); return; }
          if (i < p.path.length - 1) { e = { t: "move", u: m.uid, path: [], fx: m.fx, fy: m.fy }; ev.push(e); }
        }
      }
    }
    var t = p.target && get(S, p.target);
    if (p.act === "spore" && t && t.hp > 0) {
      faceTo(m, t); ev.push({ t: "spore", u: m.uid, x: m.x, y: m.y });
      if (t.meal && t.meal.noSleep) ev.push({ t: "text", uid: t.uid, text: "졸지 않아요", c: "#ffe08a" }); else { t.sleep = 1; ev.push({ t: "sleep", u: t.uid }); }
    } else if (p.act === "breath") {
      m.fx = p.rdir[0]; m.fy = p.rdir[1]; var cs = cone(S, m, p.rdir); ev.push({ t: "face", u: m.uid, fx: m.fx, fy: m.fy }, { t: "breath", u: m.uid, cells: cs });
      alive(S, 0).filter(function (u) { return cs.some(function (c) { return c.x === u.x && c.y === u.y; }); }).forEach(function (u) { if (m.hp > 0 && u.hp > 0) strike(S, m, u, breathSpec(m), ev); });
      react(S, cs, "fire", ev);
    } else if (p.act === "flee") {
      m.hp = 0; m.gone = true; ev.push({ t: "flee", u: m.uid });
    } else if (p.act === "curl") {
      m.fx = p.rdir[0]; m.fy = p.rdir[1]; m.roll = { x: m.fx, y: m.fy }; ev.push({ t: "face", u: m.uid, fx: m.fx, fy: m.fy }, { t: "curl", u: m.uid });
    } else if (p.act === "crash") {
      m.dizzy = 1; ev.push({ t: "crash", u: m.uid });
    } else if (p.act === "bait") {
      ev.push({ t: "text", uid: m.uid, text: "냠냠", c: "#ffe08a" });
    } else if (p.act === "atk" && t && t.hp > 0) {
      var ms = monSpec(m); if (p.rolling) ms.mult = B.MON[m.key].rollMult;
      strike(S, m, t, ms, ev);
      if (B.MON[m.key].grab && m.hp > 0 && t.hp > 0 && dist(m, t) === 1 && m.clock % 2 === 1 && !t.pin) { t.pin = 1; ev.push({ t: "grab", u: m.uid, v: t.uid }); }      // 0.9.5 철갑 대왕게: 두 번에 한 번 큰 집게로 꽉
      if (B.MON[m.key].fog && m.hp > 0) ev.push({ t: "fog", u: m.uid, cells: steam(S, m, t), ink: !!B.MON[m.key].ink });
    } else {
      var near = alive(S, 0).sort(function (a, b) { return dist(a, m) - dist(b, m); })[0];
      if (near) { faceTo(m, near); ev.push({ t: "face", u: m.uid, fx: m.fx, fy: m.fy }); }
    }
    check(S, ev);
  }
  function at2(S, m) { return S.units.some(function (u) { return u !== m && u.hp > 0 && u.x === m.x && u.y === m.y; }); }

  function startParty(S) {
    S.ran = false;
    alive(S, 0).forEach(function (u) {
      u.ap = u.apMax; u.moved = 0; u.acted = false; u.free = 0; u.ki = Math.min(u.kiMax, u.ki + 1); u.guard = 1; u.still = false; u.over = false; u.protect = null;
      if (u.slowT > 0) u.slowT--;
      if (u.pin) { u.pin = 0; u.still = true; u.pinned = true; } else u.pinned = false;      // 집게에 잡힌 사람은 이번 차례에 못 걸어요 (치기·마법은 돼요)
      if (u.sleep) { u.sleep--; u.ap = 0; u.acted = true; u.dozing = true; } else u.dozing = false;
      var ml = u.meal; if (ml && S.turn > 1) { if (ml.regen && u.hp < u.max) u.hp = Math.min(u.max, u.hp + ml.regen); if (ml.mvT && S.turn > ml.mvT) { u.mv -= 1; ml.mvT = 0; } }      // 스탭밀: 차례마다 회복, 처음 몇 차례만 걸음 +1
    });
  }
  // 우리 차례 끝내기 → 몬스터 차례 → 다음 우리 차례
  function endTurn(S) {
    var ev = [];
    applyFaces(S, ev);
    alive(S, 0).forEach(function (u) { if (u.buff > 0) u.buff--; if (u.pot.atkT > 0) u.pot.atkT--; });
    notice(S, ev);
    var calm = quiet(S); if (!calm) ev.push({ t: "phase", side: 1 });
    order(S).forEach(function (m) { if (!S.over && m.hp > 0) monsterAct(S, m, ev); });
    [1, 2, 3, 4].forEach(function (g) {      // 모두 8칸 넘게 벌어지면 놓쳐요 (발자국으로 온 몬스터는 안 놓쳐요)
      var l = alive(S, 1).filter(function (m) { return m.grp === g && m.awake; }); if (!l.length || l.some(function (m) { return m.roll || alive(S, 0).some(function (u) { return dist(u, m) <= RULE.lost; }); })) return;
      l.forEach(function (m) { m.awake = false; }); ev.push({ t: "lost", uids: l.map(function (m) { return m.uid; }) });
    });
    alive(S, 1).forEach(function (m) { m.taunt = null; if (m.slowT > 0) m.slowT--; });
    alive(S, 0).forEach(function (u) { u.dim = 0; if (u.pot.defT > 0) u.pot.defT--; });
    Object.keys(S.cover).forEach(function (k) { var c = S.cover[k]; if (c.turns && --c.turns <= 0) { delete S.cover[k]; ev.push({ t: "unwall", k: k }); } });
    Object.keys(S.fog).forEach(function (k) { if (--S.fog[k] <= 0) { delete S.fog[k]; if (S.ink) delete S.ink[k]; } });
    if (S.goo) Object.keys(S.goo).forEach(function (k) { if (--S.goo[k] <= 0) delete S.goo[k]; });
    if (!S.over) { burnStep(S, ev); erupt(S, ev); check(S, ev); iceStep(S, ev); arrive(S, ev); notice(S, ev); }
    if (!S.over) { S.turn++; S.ending = true; noisy(S, RULE.noise.turn, ev); S.ending = false; startParty(S); ev.push({ t: "phase", side: 0, turn: S.turn, calm: calm }); alive(S, 0).forEach(function (u) { if (u.pinned) ev.push({ t: "text", uid: u.uid, text: "집게에 잡혀 못 걸어요", c: "#ffb86b" }); }); }
    return ev;
  }
  function doneAll(S) { return alive(S, 0).every(function (u) { return (u.ap <= 0 || S.nx && u.acted && u.ap < unit(u)) && !(quiet(S) && stepsLeft(S, u) > 0) || u.sleep; }); }

  // ── 자동 전투 (한 사람의 다음 행동 하나를 골라 줌) ─────────
  /* 자동이 기력을 얼마나 아끼나 (0.8.53, 사용자 12-26 "평타공격도 적절히 쓰게"): 기력 한 칸의 값. 남는 기력이 적을수록 비싸고, 가득 차서 다음 차례에 넘칠 때는 싸요.
     예전에는 한 칸에 2.5로 싸서, 기력이 차례마다 1씩 차는 동안 거의 늘 스킬을 썼어요. 숫자는 우리가 정함 */
  var KI = { base: 6, scarce: 4, full: 2.5 };
  function kiVal(u, c) { if (!c) return 0; var left = Math.max(0, u.ki - c), w = KI.base + KI.scarce * (1 - left / Math.max(1, u.kiMax)); if (u.ki >= u.kiMax) w -= KI.full; return c * w; }
  function aiScore(S, u, apCap, prey) {
    var foes = prey || alive(S, 1).filter(function (m) { return m.awake; }), out = [], steps = Math.max(0, Math.min(apCap == null ? u.ap : apCap, u.mv - (apCap == null ? u.moved : 0))), ap = apCap == null ? u.ap : apCap;
    if (S.nx) steps = apCap == null ? stepsLeft(S, u) : Math.floor(apCap / NX.step); if (u.still || !foes.length) steps = 0;
    var r = reach(S, u, steps), F = field(S, foes, u), hc = hotCells(S), free = apCap != null || !u.acted;
    var tanks = !free ? [] : Object.keys(S.cover).filter(function (k) { return S.cover[k].gas; }).map(function (k) { var q = un(k), T = RULE.tank[S.cover[k].gas], cs = tankCells(S, q.x, q.y, S.cover[k].gas), v = 0; cs.forEach(function (c) { var p = un(c), m = at(S, p.x, p.y); if (!m || m === u) return; v += m.side ? Math.min(m.hp, T.dmg) + (m.hp <= T.dmg ? 12 : 0) : -T.dmg * 1.6; }); return { q: q, k: k, cs: cs, v: v - 4, d: T.dmg }; }).filter(function (t) { return t.v > 6; });
    Object.keys(r).forEach(function (k) {
      if (r[k].noStop && r[k].d) return;
      var p = un(k), left = S.nx ? apCap == null ? apLeft(S, u, r[k]) : ap - r[k].d * NX.step : ap - r[k].d, risk = 0;
      foes.forEach(function (m) {
        if (!m.awake && !prey) return;
        if (dist(m, p) <= mvOf(m) + m.rng) risk += m.atk * 0.12 * (1.5 - u.hp / u.max) * (1 - Math.min(0.5, 0.04 * u.def));
        if (dist(m, p) > 1 && coverOf(S, m, p)) risk -= m.atk * 0.1;
      });
      DIRS.forEach(function (d) { if (!inside(p.x + d[0], p.y + d[1]) || S.cover[key(p.x + d[0], p.y + d[1])]) risk -= 0.25; });
      if (S.fog[k]) risk += 1; if (hc[k] === "fire" || hc[k] === "burn") risk += 12;
      out.push({ s: -risk - (k in F ? F[k] : 9) * 1.2 - 6, k: k, act: null });
      if (left >= 1) near(S, u, p).forEach(function (gk) { out.push({ s: (S.wave || S.noise + 1 >= need(S) ? -4 : 2) - risk - r[k].d * 0.3, k: k, act: "gather", g: gk }); });
      if (!free || left < 2) return;
      tanks.forEach(function (t) { if (inRange(S, p, t.q, crateSpec(S, u, t.k))) out.push({ s: t.v - (t.cs.indexOf(k) >= 0 ? t.d * 1.6 : 0) - risk, k: k, act: "tank", q: t.q }); });
      foes.forEach(function (m) {
        [null].concat(u.skills.concat(u.magics).filter(function (id) { return B.SKILL[id].to === "foe" && u.ki >= kiCost(u, id); })).forEach(function (id) {
          var sp = id ? skillSpec(id) : weaponSpec(u); if (left < (id ? apCost(u, id) : atkCost(u))) return;      // 스킬도 행동력이 모자라면 못 써요 (예전에는 안 셈 → 걷고 나서 못 쓸 스킬을 골라 차례를 버리기도)
          if (!inRange(S, p, m, sp)) return;
          var ev = calc(S, u, m, p, sp).ev, tot = Math.min(m.hp, ev), kill = ev >= m.hp; if (sp.multi) splash(S, u, m, sp, p).forEach(function (v) { var e2 = calc(S, u, v, p, sp).ev; tot += Math.min(v.hp, e2) + (e2 >= v.hp ? 8 : 0); }); if (!id && u.din) tot -= u.din * 1.5;
          out.push({ s: tot * (1 + 0.4 * m.atk / 8) + (kill ? 12 : 0) - (id ? kiVal(u, kiCost(u, id)) : 0) - risk * (kill ? 0.6 : 1), k: k, act: "foe", id: id, t: m.uid });
        });
      });
      u.magics.forEach(function (id) {            // 넓은 마법: 적이나 동료 자리를 가운데로
        var K = B.SKILL[id]; if (K.at !== "cell" && K.at !== "self" || K.wall || u.ki < kiCost(u, id)) return; var cost = kiVal(u, kiCost(u, id)) + (K.noise || 0) * 1.5, sp = skillSpec(id);
        if (K.dim) { var nf = foes.filter(function (m) { return dist(m, p) <= 4; }).length; if (nf >= 3) out.push({ s: nf * 2.5 - cost - risk * 0.6, k: k, act: "spell", id: id, q: p }); return; }
        (K.at === "self" ? [p] : K.heal ? alive(S, 0).map(function (v) { return v === u ? p : v; }) : foes).forEach(function (c) {
          if (!spellOk(S, u, id, c, p)) return; var s = 0;
          spellTo(S, u, id, c, p).forEach(function (m) { if (K.heal) { s += Math.min(m.max - m.hp, healOf(u, K)) * (m.hp < 0.5 * m.max ? 1.05 : 0.55); return; } var ev = calc(S, u, m, p, sp).ev; s += Math.min(m.hp, ev) * (1 + 0.4 * m.atk / 8) + (ev >= m.hp ? 12 : 0); });
          if (K.re === "fire") areaCells(S, id, c, p).forEach(function (q) { var v = at(S, q.x, q.y); if (S.ter[key(q.x, q.y)] === "grass" && (v && !v.side || q.x === p.x && q.y === p.y)) s -= 14; });
          out.push({ s: s - cost - risk * 0.8, k: k, act: "spell", id: id, q: { x: c.x, y: c.y } });
        });
      });
      u.skills.forEach(function (id) {
        var K = B.SKILL[id];
        if (K.to !== "ally" || id === "cheer" || id === "cover" || u.ki < kiCost(u, id)) return;
        alive(S, 0).forEach(function (v) {
          if (!allyOk(S, u, id, v, v === u ? null : p)) return;
          var sc = K.heal ? Math.min(v.max - v.hp, K.heal) * (v.hp < 0.5 * v.max ? 1.05 : 0.55) + (K.cure && v.sleep ? 6 : 0) : v.hp < 0.6 * v.max ? Math.max.apply(null, foes.map(function (m) { return m.atk; })) * 0.9 : -9;
          out.push({ s: sc - 3 - risk, k: k, act: "ally", id: id, t: v.uid });
        });
      });
    });
    out.sort(function (a, b) { return b.s - a.s; });
    return out[0];
  }
  /* 자동은 스스로 귀환하지 않아요 (사용자 12-25). 화면이 S.stay = {} 를 넣어 주면, 돌아갈 만한 때에 leave·home 대신 { act: "ask", why } 를 돌려줘요.
     why: hurt 많이 다침 · noise 곧 발소리 · chase 쫓기는데 위험 · none 할 일 없음. "계속"을 고르면 화면이 S.stay[why] 를 적어 두고 같은 까닭으로는 다시 안 물어요. S.stay 가 없으면(난이도 셈) 예전 그대로 */
  function homeward(S, why, hp) { var k = why, was = S.stay && S.stay[k]; return !S.stay ? { act: "leave" } : was && (hp == null || hp > was - 0.12) ? null : { act: "ask", why: why, k: k, hp: hp == null ? 1 : hp }; }      // 더 다치면 한 번 더 물어요
  /* 조용할 때 자동으로 할 일: 가까운 열매 → 가까운 무리 → 소란이 차 가면 돌아가기. S.greed = 발자국을 몇 번까지 견디나 (자동 단추는 1) */
  function aiQuiet(S) {
    var a = aiQuiet0(S); if (!S.nx || !/^(march|end)$/.test(a.act) || a.act === "march" && !a.grp) return a;
    // 새 규칙의 기습: 보이는 칸 바로 밖까지 모두 간 다음, 한 사람씩 다가가서 먼저 쳐요
    var hp = alive(S, 0).reduce(function (s, u) { return s + u.hp; }, 0) / S.units.reduce(function (s, u) { return s + (u.side ? 0 : u.max); }, 0); if (hp <= 0.6) return a;
    var us = alive(S, 0).filter(function (u) { return !u.sleep && !u.acted; }), n = 0, best = null; [1, 2, 3, 4].forEach(function (g) {
      var prey = alive(S, 1).filter(function (m) { return m.grp === g; }), c = 0, b = null; if (!prey.length || Math.min.apply(null, us.map(function (u) { return dist(u, prey[0]); })) > 14) return;
      us.forEach(function (u) { var p = aiScore(S, u, null, prey); if (p && /^(foe|spell|tank)$/.test(p.act) && p.s > -6) { c++; if (!b || p.s > b.p.s) b = { u: u, p: p }; } }); if (c > n) { n = c; best = b; }
    });
    if (best && (n >= Math.min(us.length, 2) || a.act === "end")) { var p = best.p; return { u: best.u, act: p.act, id: p.id, q: p.q, t: p.t && get(S, p.t), to: un(p.k) }; }
    return a;
  }
  function aiQuiet0(S) {
    var us = alive(S, 0), hp = us.reduce(function (s, u) { return s + u.hp; }, 0) / S.units.reduce(function (s, u) { return s + (u.side ? 0 : u.max); }, 0), can = canLeave(S), greed = S.greed == null ? 1 : S.greed, more = S.stage < greed, left = need(S) - S.noise;
    var hw = can && (hp < 0.45 ? homeward(S, "hurt", hp) : null) || can && (!more && left <= 2 || !S.stay && S.turn > 40) && homeward(S, "noise"); if (hw) return hw;
    if (S.wave && S.stay && hp < 0.6) return { act: "end" };      // 오는 몬스터를 기다리며 기력을 모아요
    if (S.wave && !S.stay && (hp < 0.6 || !more)) return us.some(function (u) { return !onPad(S, u) && stepsLeft(S, u) > 0; }) && !S.ran ? { act: "home" } : { act: "end" };
    var i, w = us.filter(function (u) { return !u.sleep; }); if (!w.length) return { act: "end" };
    for (i = 0; i < w.length; i++) { var g = w[i].ap >= 1 && near(S, w[i])[0]; if (g) return { u: w[i], act: "gather", g: g, post: true }; }
    var u = w.slice().sort(function (a, b) { return stepsLeft(S, b) - stepsLeft(S, a); })[0]; if (!stepsLeft(S, u)) return { act: "end" };
    var F = field(S, [u], null), T = [];
    Object.keys(S.gath).forEach(function (k) { if (!S.gath[k].n) return; var q = un(k), b = null; [[0, 0]].concat(DIRS).forEach(function (d) { var p = { x: q.x + d[0], y: q.y + d[1] }, pk = key(p.x, p.y); if (pk in F && !S.cover[pk] && Math.abs(ht(S, p) - ht(S, q)) <= 1 && !seenAt(S, p).length && (!b || F[pk] < b.v)) b = { v: F[pk], p: p }; }); if (b) T.push(b); });
    if (hp > 0.6) [1, 2, 3, 4].forEach(function (g) { var l = alive(S, 1).filter(function (m) { return m.grp === g; }); if (!l.length) return; var v = Math.min.apply(null, l.map(function (m) { var k = key(m.x, m.y); return k in F ? F[k] : 99; })); T.push({ v: v + g, p: { x: l[0].x, y: l[0].y }, grp: g }); });
    if (!T.length) return can ? homeward(S, "none") || { act: "end" } : S.stay ? { act: "end" } : { act: "home" };
    T.sort(function (a, b) { return a.v - b.v; });
    var G = field(S, [T[0].p], u), r = reach(S, u, stepsLeft(S, u)), bk = null; Object.keys(r).forEach(function (k) { if (r[k].noStop && r[k].d || !(k in G) || S.nx && r[k].a) return; var v = G[k] + r[k].d * 0.01; if (!bk || v < bk.v) bk = { k: k, v: v }; });
    return bk && r[bk.k].d ? { u: u, act: "march", to: un(bk.k), post: true, grp: T[0].grp } : { act: "end" };
  }
  function aiHome(S) {
    if (quiet(S)) return aiQuiet(S);
    var us = alive(S, 0), hp = us.reduce(function (s, u) { return s + u.hp; }, 0) / S.units.reduce(function (s, u) { return s + (u.side ? 0 : u.max); }, 0); if (S.stay) return hp < 0.35 ? homeward(S, "chase", hp) : null; if (canLeave(S) && (hp < 0.4 || S.turn > 40)) return { act: "leave" };
    var F = field(S, S.pads.map(un), null); if ((hp < 0.3 || S.turn > 45) && !S.ran && us.every(function (u) { return F[key(u.x, u.y)] <= 7; })) return { act: "home" };
    return null;
  }
  function aiStep(S) {                 // { u, act, ... } 하나 또는 null(차례 끝)
    var left = alive(S, 0).filter(function (u) { return !u.sleep && !u.acted && u.ap > 0; });
    if (S.over) return null;
    var hm = aiHome(S); if (hm) return hm.act === "end" ? null : hm;
    if (!left.length || !alive(S, 1).length) return null;
    var best = null;
    left.forEach(function (u) { var p = aiScore(S, u); if (p && (!best || p.s > best.p.s)) best = { u: u, p: p }; });
    var u = best.u, p = best.p;
    // 응원: 내 공격보다 이미 움직인 센 동료가 한 번 더 치는 게 나으면
    if (u.skills.indexOf("cheer") >= 0 && canSkill(u, "cheer")) {
      var c = null;
      alive(S, 0).forEach(function (v) { if (allyOk(S, u, "cheer", v)) { var q = aiScore(S, v, v.apMax); if (q && q.s > p.s + 4 && (!c || q.s > c.s)) c = { s: q.s, v: v }; } });
      if (c) return { u: u, act: "ally", id: "cheer", t: c.v, to: null };
    }
    if (u.skills.indexOf("taunt") >= 0 && canSkill(u, "taunt")) {
      var near = alive(S, 1).filter(function (m) { return dist(m, u) <= 2; });
      if (near.length >= 2 && alive(S, 0).some(function (v) { return v !== u && v.hp < 0.6 * v.max; })) return { u: u, act: "self", id: "taunt" };
    }
    return { u: u, act: p.act, id: p.id, g: p.g, q: p.q, t: p.t && get(S, p.t), to: un(p.k) };
  }
  function aiRun(S, st) {              // 고른 행동을 실제로
    var ev = [], u = st.u; if (u) u.face = false; if (st.act === "leave") return leave(S) || []; if (st.act === "march") return march(S, u, st.to.x, st.to.y) || []; if (st.act === "home") { S.ran = true; return runHome(S); }
    if (st.to && (st.to.x !== u.x || st.to.y !== u.y)) ev = ev.concat(move(S, u, st.to.x, st.to.y) || []);
    var e = st.act === "foe" ? attack(S, u, st.t, st.id) : st.act === "ally" ? help(S, u, st.t, st.id) : st.act === "self" ? area(S, u, st.id) : st.act === "gather" ? gather(S, u, st.g) : st.act === "spell" ? spell(S, u, st.id, st.q) : st.act === "tank" ? crate(S, u, st.q.x, st.q.y) : null;
    if (e) ev = ev.concat(e);
    if (!u.acted && st.act !== "gather" && !st.post) { u.acted = true; if (u.ap > 0) { u.guard = RULE.guard; } u.ap = 0; }     // 할 일이 없으면 지키기
    return ev;
  }

  return { hero: hero, blocked: blocked, inWay: inWay, strayTank: strayTank, edgeOf: edgeOf, shoots: shoots, atkCost: atkCost, unit: unit, apLeft: apLeft, march: march, need: need, nextWave: nextWave, canLeave: canLeave, leave: leave, runHome: runHome, onPad: onPad, reacts: reacts, castOk: castOk, cast: cast, crateSpec: crateSpec, tankCells: tankCells, boomTest: boomTest, pool: pool, get W() { return W; }, get H() { return H; }, ht: ht, ter: ter, stepCost: stepCost, seenAt: seenAt, quiet: quiet, hot: hot, hotCells: hotCells, ventCells: ventCells, near: near, pickOk: pickOk, breakable: breakable, field: field, DIRS: DIRS, RULE: RULE, key: key, un: un, dist: dist, create: create, clone: clone, heroStats: heroStats, seeded: seeded, shuffle: shuffle,
           at: at, get: get, alive: alive, reach: reach, pathTo: pathTo, stepsLeft: stepsLeft, sideOf: sideOf, coverOf: coverOf, inRange: inRange, calc: calc,
           strayOf: strayOf, splash: splash, splashCells: splashCells, weaponSpec: weaponSpec, skillSpec: skillSpec, lineCells: lineCells, move: move, attack: attack, finish: finish, canFinish: canFinish, crate: crate, allyOk: allyOk, help: help, area: area,
           guard: guard, watch: watch, turn: turn, gather: gather, canSkill: canSkill, areaCells: areaCells, spellOk: spellOk, spellTo: spellTo, spell: spell, spellTest: spellTest, healOf: healOf, kiCost: kiCost, apCost: apCost, itemOk: itemOk, useItem: useItem, mvOf: mvOf, worn: worn, intents: intents, danger: danger, order: order, sporeNext: sporeNext, lootStar: lootStar,
           endTurn: endTurn, doneAll: doneAll, aiStep: aiStep, aiRun: aiRun, faceTo: faceTo, applyFaces: applyFaces,
           _rng: function (f) { rnd = f || Math.random; } };
})();
