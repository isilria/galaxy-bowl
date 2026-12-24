/* 전투 시험판 규칙 (?lab=battle) — 본편 js/battle/rules.js 를 베껴 넓은 맵·높낮이·지형·맵 위 채집·무리를 더한 것
   본편에 넣기로 하면 이 파일이 js/battle/rules.js 를 대신해요. 그 전에는 본편과 따로 놀아요
   - 판은 가로 12 × 세로 9 (우리 편이 왼쪽). 맵은 js/battle2/data.js
   - 몬스터 행동에는 운이 안 들어가서, 화면의 예고가 실제 행동과 같아요 (맞고 안 맞고만 운)
   - S.noise 는 채집한 횟수. 아직 아무 일도 안 해요 ('소란' 규칙을 고르면 여기에 붙일 자리) */
GB.rules2 = (function () {
  var W = 12, H = 9, DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  var B = GB.bdata, M2 = GB.b2data;
  var RULE = {
    side: { hit: 0.10, dmg: 1.10, crit: 0.15 }, back: { hit: 0.20, dmg: 1.25, crit: 0.30 }, front: { hit: 0, dmg: 1, crit: 0 },
    hitMelee: 0.90, hitGun: 0.80, hitMon: 0.75, hitMax: 0.95, half: 0.25, full: 0.50, graze: 0.3, crit: 0.10, critMul: 1.5,
    fog: 0.20, streak: 0.10, overwatch: 0.15, defPer: 0.04, defMax: 0.6, finishAt: 0.30, guard: 0.6, brace: 0.5, crateHp: 30, ap: 4, kiMax: 3,
    up: 0.10, upDmg: 0.10, fall: 10, sight: 4, sightGrass: 2, blast: 20, blastEar: 5, geyser: 12, beat: 3, rest: 0.15,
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
  function worn(rec) {
    var o = { atk: 0, def: 0, hp: 0, mv: 0, crit: 0, pick: 0, up: {}, weapon: null, chill: 0, cover1: false }, g = rec.gear || {};
    ["w", "a", "x"].forEach(function (sl) {
      var it = g[sl], d = it && B.GEAR[it.id]; if (!d) return;
      o.atk += d.atk || 0; o.def += d.def || 0; o.mv += d.mv || 0; o.crit += d.crit || 0; o.pick += d.pick || 0;
      if (sl === "w") { o.weapon = d; o.atk += it.lv || 0; o.chill = d.chill || 0; o.up = d.up || {}; } else if (sl === "a") { o.def += it.lv || 0; o.cover1 = !!d.cover1; } else o.hp += 6 * (it.lv || 0);
    });
    return o;
  }
  function heroStats(k, rec) {
    var h = B.HERO[k], lv = rec.lv || 1, tr = rec.traits || {}, g = worn(rec);
    var war = [6, 10].filter(function (l) { return tr[l] === "war"; }).length;
    return { max: h.hp + 8 * (lv - 1) + war * 15 + g.hp, atk: h.atk + (lv - 1) + war * 2 + g.atk, def: h.def + (lv - 1) + g.def, mv: h.mv + g.mv, gear: g, apMax: RULE.ap + (lv >= 4 ? 1 : 0) + (lv >= 8 ? 1 : 0),
             skills: h.skills.filter(function (s) { return s.lv <= lv; }).map(function (s) { return s.id; }).concat(tr[3] === "war" ? [h.extra] : []) };
  }
  function base(o) {
    return Object.assign({ x: 0, y: 0, fx: 0, fy: -1, ap: 0, ki: 0, moved: 0, acted: false, sleep: 0, veil: 0, guard: 1, still: false, over: false, streak: 0, face: false,
                           protect: null, taunt: null, buff: 0, pot: {}, slow: 0, slowT: 0, bait: null, roll: null, dizzy: 0, improv: false, clock: 0, elite: false }, o);
  }
  function hero(k, rec, hp) {
    var h = B.HERO[k], st = heroStats(k, rec), G = st.gear, wp = G.weapon || h;
    return base({ uid: k, key: k, side: 0, id: h.id, name: h.name, race: h.race, lv: rec.lv || 1, hp: Math.min(st.max, hp == null ? st.max : hp), max: st.max, atk: st.atk, def: st.def, spd: h.spd, mv: st.mv,
                  rng: wp.rng, shape: "man", el: wp.el, gun: wp.rng > 1, critUp: G.crit, elUp: G.up, chill: G.chill, pick: G.pick, cover1: G.cover1, apMax: st.apMax, skills: st.skills, improv: h.race === "terran" });
  }
  function monster(kind, i, week, elite) {
    var m = B.MON[kind], a = m.atk * B.WEEK_ATK[Math.max(0, Math.min(3, week - 1))] * (elite ? 1.5 : 1), hp = Math.round(m.hp * (elite ? 1.5 : 1));
    return base({ uid: "m" + i, key: kind, side: 1, id: m.id, name: (elite ? "강한 " : "") + m.name, hp: hp, max: hp, atk: a, def: m.def, spd: m.spd, mv: m.mv,
                  rng: m.rng, shape: m.shape, el: "mon", weak: m.weak, gun: m.rng > 1, elite: !!elite, fy: 1 });
  }

  /* 맵 만들기: o = { map: 맵, party:[{key, rec, hp}], week, seed, items } */
  function create(o) {
    var r = seeded(o.seed || 1), MP = o.map, TH = M2.THEME[MP.theme], flip = !!o.flip, wk = Math.max(1, Math.min(4, o.week || 1));
    W = MP.h[0].length; H = MP.h.length;
    var S = { map: MP.id, theme: MP.theme, W: W, H: H, h: {}, ter: {}, gath: {}, vents: [], noise: 0, picked: 0, turn: 1, week: wk, cover: {}, fog: {}, units: [], loot: [], xp: 0, over: null, ko: 0, lost: 0, auto: false, usedAuto: false, items: (o.items || []).slice() };
    var st = [], gr = { 1: [], 2: [] }, nF = 0, nO = 0, x, y;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      var yy = flip ? H - 1 - y : y, k = key(x, y), c = MP.f[yy][x], h = +MP.h[yy][x], g = null;
      if (h) S.h[k] = h;
      if (c === "#") S.cover[k] = { kind: "full", id: TH.full[nF++ % TH.full.length] };
      else if (c === "o") S.cover[k] = { kind: "half", id: TH.half[nO++ % TH.half.length], hp: RULE.crateHp };
      else if (c === "g") S.cover[k] = { kind: "half", id: "cover_gas", hp: 1, gas: true };
      else if (c === '"') S.ter[k] = "grass"; else if (c === "~") S.ter[k] = "water"; else if (c === "w") S.ter[k] = "deep";
      else if (c === "f" || c === "v") { S.ter[k] = c === "f" ? "fire" : "steam"; S.vents.push({ x: x, y: y, kind: S.ter[k], off: S.vents.length % RULE.beat }); }
      else if (c === "T" || c === "B" || c === "P") g = TH[c];
      else if (c === "s") st.push([x, y]); else if (c === "1" || c === "2") gr[c].push([x, y]);
      if (g) { var G = M2.GATH[g]; S.gath[k] = { id: g, ing: G.ing, n: G.n, max: G.n }; if (c !== "P") S.cover[k] = { kind: c === "T" ? "full" : "half", id: g, g: true }; }
    }
    shuffle(st, r); shuffle(gr[1], r); shuffle(gr[2], r);
    o.party.forEach(function (p, i) { var u = hero(p.key, p.rec, p.hp), c = st[i % st.length]; u.x = c[0]; u.y = c[1]; u.fx = 1; u.fy = 0; S.units.push(u); });
    var n = 0;
    (o.mons || TH.mons[wk - 1]).forEach(function (list, gi) {
      var d = [[0, -1], [1, 0], [0, 1]][Math.floor(r() * 3)];          // 무리는 한쪽을 같이 보고 있어요 (우리 쪽은 안 봄)
      list.forEach(function (kk, i) { var m = monster(kk, n++, wk), c = gr[gi + 1][i % gr[gi + 1].length]; m.x = c[0]; m.y = c[1]; m.fx = d[0]; m.fy = d[1]; m.grp = gi + 1; m.awake = false; S.units.push(m); });
    });
    startParty(S);
    return S;
  }

  // ── 땅 ───────────────────────────
  function ht(S, p) { return S.h[key(p.x, p.y)] || 0; }
  function ter(S, p) { return S.ter[key(p.x, p.y)] || null; }
  var SWIM = { crab: 1, toad: 1 };          // 물에서 안 느려지는 몬스터
  function stepCost(S, a, b, u) {           // 옆 칸으로 한 걸음 값 (못 가면 Infinity)
    var dh = ht(S, b) - ht(S, a), t = ter(S, b);
    if (Math.abs(dh) >= 2 || t === "deep") return Infinity;
    return 1 + (dh > 0 ? 1 : 0) + (t === "water" && !(u && u.side && SWIM[u.key]) ? 1 : 0);
  }
  // ── 무리: 4칸 안(풀숲이면 2칸)에 들어가거나 치면 그 무리가 모두 알아채요 ──
  function sightOf(S, p) { return ter(S, p) === "grass" ? RULE.sightGrass : RULE.sight; }
  function seenAt(S, p) { return alive(S, 1).filter(function (m) { return !m.awake && dist(m, p) <= sightOf(S, p); }); }
  function wakeGroup(S, g, ev) {
    var l = alive(S, 1).filter(function (m) { return m.grp === g && !m.awake; }); if (!l.length) return;
    l.forEach(function (m) { m.awake = true; m.clock = 0; }); ev.push({ t: "aware", uids: l.map(function (m) { return m.uid; }) });
  }
  function notice(S, ev) { if (S.over) return; alive(S, 0).forEach(function (u) { seenAt(S, u).forEach(function (m) { if (!m.awake) wakeGroup(S, m.grp, ev); }); }); }
  function quiet(S) { return !alive(S, 1).some(function (m) { return m.awake; }); }

  // ── 불샘·증기 구멍 ──
  function hot(S, v) { return (S.turn + v.off) % RULE.beat === 0; }                  // 이번 차례 끝에 솟나
  function ventCells(S, v) {
    var out = [], i, j;
    if (v.kind === "fire") [[0, 0]].concat(DIRS).forEach(function (d) { var c = { x: v.x + d[0], y: v.y + d[1] }; if (inside(c.x, c.y) && Math.abs(ht(S, c) - ht(S, v)) <= 1) out.push(c); });
    else for (i = -1; i <= 1; i++) for (j = -1; j <= 1; j++) if (inside(v.x + i, v.y + j)) out.push({ x: v.x + i, y: v.y + j });
    return out;
  }
  function hotCells(S) { var o = {}; S.vents.forEach(function (v) { if (hot(S, v)) ventCells(S, v).forEach(function (c) { var k = key(c.x, c.y); if (o[k] !== "fire") o[k] = v.kind; }); }); return o; }
  function hurt(S, u, n, el, ev) {          // 지형 피해 (방어와 상관없이)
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
    });
  }
  function boom(S, x, y, ev) {              // 가스통이 터지면 둘레 여덟 칸 모두 피해, 반 엄폐물도 부서져요
    delete S.cover[key(x, y)]; ev.push({ t: "boom", x: x, y: y });
    var next = [], i, j;
    for (i = -1; i <= 1; i++) for (j = -1; j <= 1; j++) {
      var k = key(x + i, y + j), c = S.cover[k], u = at(S, x + i, y + j);
      if (u) hurt(S, u, RULE.blast, "fire", ev);
      if (c && c.gas) next.push([x + i, y + j]); else if (c && c.kind === "half" && !c.g) { delete S.cover[k]; ev.push({ t: "unwall", k: k }); }
    }
    next.forEach(function (q) { if (S.cover[key(q[0], q[1])]) boom(S, q[0], q[1], ev); });
    alive(S, 1).forEach(function (m) { if (!m.awake && dist(m, { x: x, y: y }) <= RULE.blastEar) wakeGroup(S, m.grp, ev); });
  }

  // ── 찾기 ─────────────────────────
  function at(S, x, y) { for (var i = 0; i < S.units.length; i++) { var u = S.units[i]; if (u.hp > 0 && u.x === x && u.y === y) return u; } return null; }
  function get(S, uid) { for (var i = 0; i < S.units.length; i++) if (S.units[i].uid === uid) return S.units[i]; return null; }
  function alive(S, side) { return S.units.filter(function (u) { return u.hp > 0 && u.side === side; }); }
  function clone(S) { return JSON.parse(JSON.stringify(S)); }

  /* 갈 수 있는 칸. 오르막과 얕은 물은 한 걸음에 2. 우리 편 칸은 지나갈 수만 있고, 적 칸과 막힌 칸은 못 지나가요.
     몬스터는 깨어 있는 크라그 바로 옆 칸에 들어가면 거기서 멈춰요(바위벽). 걸음이 1인 몬스터도 첫걸음은 오르막을 갈 수 있어요 */
  function reach(S, u, steps) {
    var res = {}, stop = {}, q = [], i, n = 0;
    for (i = 0; i <= steps; i++) q.push([]);
    if (u.side) alive(S, 0).forEach(function (v) { if (v.race === "krag" && !v.sleep) DIRS.forEach(function (d) { stop[key(v.x + d[0], v.y + d[1])] = 1; }); });
    res[key(u.x, u.y)] = { d: 0, prev: null }; q[0].push({ x: u.x, y: u.y });
    for (n = 0; n <= steps; n++) for (i = 0; i < q[n].length; i++) {
      var c = q[n][i], ck = key(c.x, c.y);
      if (res[ck].d !== n || (stop[ck] && n > 0)) continue;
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
  function pathTo(rch, k) { var p = []; while (k && rch[k] && rch[k].prev) { p.unshift(un(k)); k = rch[k].prev; } return p; }
  function stepsLeft(u) { return u.still || u.sleep ? 0 : Math.max(0, Math.min(u.ap, u.mv - u.moved)); }
  function field(S, list, u) {       // 목표까지 걸음 값 (사람은 무시, 오르막·물 셈)
    var D = {}, q = [], i, n;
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
    if (!dx && !dy) return false;
    var hp = ht(S, p), hq = ht(S, t);
    if (spec.rng === 1 && Math.abs(hp - hq) > 1) return false;                 // 바로 옆 공격은 한 단 차이까지
    if (spec.shape === "box") return Math.max(dx, dy) <= spec.rng;
    if (spec.shape === "line") {
      if (dx && dy || dx + dy > spec.rng) return false;
      var sx = Math.sign(t.x - p.x), sy = Math.sign(t.y - p.y), x = p.x + sx, y = p.y + sy;
      while (x !== t.x || y !== t.y) { var c = S.cover[key(x, y)]; if (c && c.kind === "full" || ht(S, { x: x, y: y }) > Math.max(hp, hq)) return false; x += sx; y += sy; }   // 큰 배관은 증기·숨결을 막아요
      return true;
    }
    return dx + dy <= spec.rng;
  }
  function weaponSpec(u) { return { rng: u.rng, shape: u.shape, mult: 1, el: u.el, name: "공격", weapon: true }; }
  function skillSpec(id) { var k = B.SKILL[id]; return { rng: k.rng, shape: k.shape || "man", mult: k.mult || 1, el: k.el, name: k.name, skill: id, hits: k.hits || 1, push: k.push, sweep: k.sweep }; }

  // 한 번 치면 어떻게 되나 (p = 치는 자리)
  function calc(S, a, t, p, spec, opt) {
    opt = opt || {};
    var D = dist(p, t), cv = coverOf(S, p, t), dir = cv ? "front" : sideOf(p, t), R = RULE[dir];
    var hit = a.side ? RULE.hitMon : (spec.weapon && a.gun && D > 1 ? RULE.hitGun : RULE.hitMelee);
    if (spec.weapon && a.rng > 1 && D === a.rng) hit -= 0.10;
    hit += R.hit + a.streak * RULE.streak + (a.pot.hit || 0);
    var claw = t.side && B.MON[t.key].claw && dir === "front" && !cv && !t.sleep;      // 바위게 집게 = 스스로 반 엄폐
    if (cv) hit -= cv.kind === "full" ? RULE.full : RULE.half; else if (claw) hit -= RULE.half;
    if (S.fog[key(p.x, p.y)] || S.fog[key(t.x, t.y)]) hit -= RULE.fog;
    if (opt.over) hit -= RULE.overwatch;
    var dh = ht(S, p) - ht(S, t);                                                // 높은 데서 칠수록 잘 맞고 세요
    hit += RULE.up * dh;
    hit -= Math.min(0.10, Math.max(0, t.spd - 6) * 0.01);
    hit = Math.max(0.10, Math.min(RULE.hitMax, hit));
    var crit = RULE.crit + R.crit + (a.critUp || 0), m = spec.mult * R.dmg * (1 + RULE.upDmg * Math.max(0, dh));
    if (!spec.weapon && a.elUp && a.elUp[spec.el]) m *= 1 + a.elUp[spec.el];
    if (spec.weapon && a.gun && D === 1 && !a.side) m *= 0.7;                 // 총은 바로 옆에서 약해요
    if (a.buff > 0) m *= 1.2;
    if (a.pot.atkT > 0) m *= 1 + a.pot.atk;
    var weak = t.weak && t.weak === spec.el;
    if (weak) m *= 1.5;
    var shell = t.side && B.MON[t.key].shell && dir !== "back";
    if (shell && spec.el === "slash") m *= 0.5;
    var df = t.def + (shell ? 3 : 0) + (t.pot.defT > 0 ? t.pot.def : 0) + (t.roll ? 3 : 0), v = a.atk * m * (1 - Math.min(RULE.defMax, RULE.defPer * df));
    if (t.race === "krag" && dir === "front") v *= 0.7;
    v *= t.guard;
    var lo = Math.max(1, Math.round(v * 0.9)), hi = Math.max(1, Math.round(v * 1.1));
    var ev = hit * v * (1 + crit * (RULE.critMul - 1)) + (1 - hit) * v * RULE.graze;
    if (t.side && B.MON[t.key].fireproof && spec.el === "fire") return { hit: hit, crit: 0, base: v, lo: lo, hi: hi, ev: 0.01, dir: dir, cover: cv ? cv.kind : null, soak: true, dh: dh, hits: spec.hits || 1 };   // 불을 먹고 나아요
    return { claw: !!claw, dh: dh, hit: hit, crit: crit, base: v, lo: lo, hi: hi, ev: t.veil ? 0.01 : ev * (spec.hits || 1), dir: dir, cover: cv ? cv.kind : null, coverId: cv ? cv.id : null, weak: !!weak, shell: !!shell, veil: !!t.veil, hits: spec.hits || 1 };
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
    faceTo(a, t);
    var hits = spec.hits || 1;
    for (var i = 0; i < hits && t.hp > 0; i++) {
      var c = calc(S, a, t, a, spec, opt), roll = rnd(), kind, dmg, mult = opt.mult || 1, isCrit = false;
      var e = { t: "hit", a: a.uid, u: t.uid, dir: c.dir, el: spec.el, skill: spec.skill || null, gun: dist(a, t) > 1, fx: a.fx, fy: a.fy, over: !!opt.over };
      if (c.soak) { var sk = Math.min(t.max - t.hp, Math.round(c.base * 0.5)); t.hp += sk; ev.push({ t: "text", uid: t.uid, text: "불을 먹었어요!", c: "#ffb86b" }, { t: "heal", u: t.uid, n: sk, hp: t.hp }); a.pot.hit = 0; continue; }
      if (t.veil) { t.veil = 0; e.kind = "veil"; e.dmg = 0; e.hp = t.hp; ev.push(e); continue; }
      if (opt.sure || roll < c.hit) {
        isCrit = !opt.sure && rnd() < c.crit; a.streak = 0;
        dmg = c.base * (isCrit ? RULE.critMul : 1) * (0.9 + rnd() * 0.2) * mult; kind = isCrit ? "crit" : "hit";
      } else { dmg = c.base * RULE.graze * mult; a.streak++; kind = "graze"; }
      dmg = Math.max(1, Math.round(dmg));
      if (opt.sure) dmg = Math.max(dmg, t.hp);
      var real = Math.min(dmg, t.hp);
      t.hp -= real; if (!t.side) S.lost += real;
      if (a.chill && !spec.skill && kind !== "graze" && t.hp > 0) { t.slow = Math.max(t.slowT > 0 ? t.slow : 0, a.chill); t.slowT = Math.max(t.slowT, 1); e.chill = true; }
      if (t.sleep && t.hp > 0) { t.sleep = 0; e.woke = true; }
      e.kind = kind; e.dmg = dmg; e.hp = t.hp; e.weak = c.weak;
      ev.push(e);
      if (t.hp <= 0) down(S, a, t, { el: opt.el || spec.el, dir: c.dir, crit: isCrit }, ev);
    }
    a.pot.hit = 0;
    if (t.side && !t.awake) wakeGroup(S, t.grp, ev);
    if (spec.push && t.hp > 0) push(S, a, t, ev);
    return t;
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
    var star = how.el === "fire" ? 1 : how.el === "slash" && (how.dir === "back" || how.crit) ? 3 : 2;
    if (t.elite) star = 3;
    if (S.auto) star = Math.max(1, star - 1);
    return star;
  }
  function down(S, a, t, how, ev) {
    if (!t.side) { S.ko++; ev.push({ t: "ko", u: t.uid }); return; }
    var m = B.MON[t.key], star = lootStar(S, t, how), got = [];
    m.loot.forEach(function (l) {
      if (l.p && rnd() > l.p) return;
      var n = l.min + Math.floor(rnd() * (l.max - l.min + 1));
      for (var i = 0; i < n; i++) { S.loot.push({ id: l.id, star: star }); }
      got.push({ id: l.id, n: n });
    });
    S.xp += m.xp * (t.elite ? 2 : 1);
    ev.push({ t: "ko", u: t.uid, loot: got, star: star, clean: how.el === "slash" && star === 3 && !t.elite, cooked: how.el === "fire" });
  }

  // ── 우리 편 행동 (모두 '일어난 일' 목록을 돌려줌) ────────
  function move(S, u, x, y) {
    var r = reach(S, u, stepsLeft(u)), k = key(x, y), c = r[k];
    if (!c || !c.d || c.noStop) return null;
    var p = pathTo(r, k), from = { x: u.x, y: u.y }, last = p.length > 1 ? p[p.length - 2] : from;
    u.x = x; u.y = y; u.ap -= c.d; u.moved += c.d; u.fx = x - last.x; u.fy = y - last.y; u.face = false;
    var ev = [{ t: "move", u: u.uid, path: p, fx: u.fx, fy: u.fy }]; notice(S, ev); return ev;
  }
  function kiCost(u, id) { var k = B.SKILL[id].ki; return u.improv && u.ki === k - 1 ? k - 1 : k; }     // 임기응변
  function apCost(u, id) { return id === "cover" && u.cover1 ? 1 : 2; }
  function canSkill(u, id) { return !u.acted && !u.sleep && u.ap >= apCost(u, id) && u.ki >= kiCost(u, id); }
  function pay(u, id) { var c = kiCost(u, id); if (c < B.SKILL[id].ki) u.improv = false; u.ki -= c; act(u, apCost(u, id)); }
  function act(u, n) { u.ap -= n || 2; u.acted = true; u.face = false; }

  function attack(S, u, t, skill, mult) {
    var spec = skill ? skillSpec(skill) : weaponSpec(u), ev = [];
    if (skill ? !canSkill(u, skill) : (u.acted || u.ap < 2 || u.sleep)) return null;
    if (!inRange(S, u, t, spec)) return null;
    if (skill) { pay(u, skill); ev.push({ t: "skill", u: u.uid, id: skill }); } else act(u);
    if (spec.sweep) {
      faceTo(u, t);
      lineCells(S, u, u.fx, u.fy, spec.rng).forEach(function (c) { var v = at(S, c.x, c.y); if (v && v.side !== u.side) strike(S, u, v, spec, ev, { mult: mult }); });
    } else strike(S, u, t, spec, ev, { mult: mult });
    check(S, ev);
    return ev;
  }
  function lineCells(S, p, fx, fy, n) {
    var out = [];
    for (var i = 1; i <= n; i++) { var x = p.x + fx * i, y = p.y + fy * i, c = S.cover[key(x, y)]; if (!inside(x, y) || (c && c.kind === "full") || ht(S, { x: x, y: y }) > ht(S, p) + 1) break; out.push({ x: x, y: y }); }
    return out;
  }
  // 마무리: 체력 30% 아래 적을 불로 확실하게 (익은 재료 ★1)
  function canFinish(S, u, t, p) { return t.side === 1 && !B.MON[t.key].fireproof && t.hp > 0 && t.hp / t.max <= RULE.finishAt && !u.acted && inRange(S, p || u, t, weaponSpec(u)); }
  function finish(S, u, t) {
    if (!canFinish(S, u, t) || u.ap < 2 || u.sleep) return null;
    var ev = [], sp = weaponSpec(u); act(u); sp.el = "fire";
    strike(S, u, t, sp, ev, { sure: true, el: "fire" }); check(S, ev); return ev;
  }
  function breakable(c) { return !!c && c.kind === "half" && !c.g && !c.turns; }
  function crate(S, u, x, y) {        // 상자·바위 부수기, 가스통 터뜨리기
    var c = S.cover[key(x, y)];
    if (!breakable(c) || u.acted || u.ap < 2 || u.sleep || !inRange(S, u, { x: x, y: y }, weaponSpec(u))) return null;
    act(u); faceTo(u, { x: x, y: y }); c.hp -= u.atk;
    var ev = [{ t: "crate", u: u.uid, x: x, y: y, fx: u.fx, fy: u.fy, broke: c.hp <= 0, hp: Math.max(0, c.hp), max: RULE.crateHp, id: c.id, gun: dist(u, { x: x, y: y }) > 1 }];
    if (c.hp <= 0) { if (c.gas) boom(S, x, y, ev); else delete S.cover[key(x, y)]; }
    check(S, ev); return ev;
  }
  function allyOk(S, u, id, v, p) {
    var k = B.SKILL[id]; p = p || u;
    if (!v || v.side || v.hp <= 0 || (k.notSelf && v === u)) return false;
    if (v !== u && Math.abs(p.x - v.x) + Math.abs(p.y - v.y) > k.rng) return false;
    if (k.needActed && (v.sleep || !(v.acted || v.ap < 2))) return false;
    if (k.heal && !k.cure && v.hp >= v.max) return false;
    if (k.cure && v.hp >= v.max && !v.sleep && !v.dozing) return false;
    if (id === "veil" && v.veil) return false;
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
    if (v && v !== u) faceTo(u, v);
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
    var k = B.SKILL[id], ev = [{ t: "skill", u: u.uid, id: id }];
    pay(u, id);
    if (v !== u) faceTo(u, v);
    if (k.cure && (v.sleep || v.dozing)) { wake(v); ev.push({ t: "text", uid: v.uid, text: "잠이 깼어요", c: "#c4f5d3" }); }
    if (k.heal) { var n = Math.min(k.heal, v.max - v.hp); v.hp += n; ev.push({ t: "heal", u: v.uid, n: n, hp: v.hp }); }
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
  function guard(S, u) { if (u.acted || u.ap < 1 || u.sleep) return null; u.ap = 0; u.acted = true; u.guard = RULE.guard; u.face = false; return [{ t: "text", uid: u.uid, text: "지키기", c: "#8fdcff" }]; }
  function watch(S, u) { if (u.acted || u.ap < 2 || u.sleep) return null; u.ap = 0; u.acted = true; u.over = true; u.face = false; return [{ t: "text", uid: u.uid, text: "경계", c: "#ffe08a" }]; }
  function turn(S, u, fx, fy) { u.fx = fx; u.fy = fy; u.face = true; return [{ t: "face", u: u.uid, fx: fx, fy: fy }]; }
  /* 맵 위 채집: 바로 옆(또는 선 칸)에서 한 번에 행동력 1, 재료 1개. 공격과 따로라 때리고 남은 행동력으로도 돼요 */
  function pickOk(S, u, k, p) { var G = S.gath[k], q = un(k); p = p || u; return !!G && G.n > 0 && !u.sleep && dist(p, q) <= 1 && Math.abs(ht(S, p) - ht(S, q)) <= 1; }
  function near(S, u, p) { p = p || u; return [[0, 0]].concat(DIRS).map(function (d) { return key(p.x + d[0], p.y + d[1]); }).filter(function (k) { return pickOk(S, u, k, p); }); }
  function gather(S, u, k) {
    k = k || near(S, u)[0];
    if (!k || u.ap < 1 || !pickOk(S, u, k) || S.over) return null;
    var G = S.gath[k], q = un(k), n = 1 + (G.n === G.max ? u.pick || 0 : 0);        // 수확 장갑: 처음 딸 때 하나 더
    u.ap -= 1; G.n--; S.noise++; S.picked += n; faceTo(u, q);
    for (var i = 0; i < n; i++) S.loot.push({ id: G.ing, star: 2, pick: true });
    return [{ t: "gather", u: u.uid, id: G.ing, n: n, k: k, x: q.x, y: q.y, left: G.n, fx: u.fx, fy: u.fy }];
  }
  function check(S, ev) {
    if (S.over) return;
    if (!alive(S, 1).length) S.over = "win"; else if (!alive(S, 0).length) S.over = "lose";
    if (S.over) { ev.push({ t: "over", how: S.over }); return; }
    // 무리 하나를 다 잡으면 숨 고르기: 잃은 체력을 조금 되찾아요
    [1, 2].forEach(function (g) {
      if ((S.beat = S.beat || {})[g] || !S.units.some(function (m) { return m.side && m.grp === g; }) || alive(S, 1).some(function (m) { return m.grp === g; })) return;
      S.beat[g] = 1; ev.push({ t: "clear", grp: g });
      alive(S, 0).forEach(function (u) { var n = Math.round((u.max - u.hp) * RULE.rest); if (n > 0) { u.hp += n; ev.push({ t: "heal", u: u.uid, n: n, hp: u.hp }); } });
    });
  }

  // ── 몬스터 차례 ─────────────────────
  // 몬스터마다 조금씩 다른 취향 (운이 아니라 정해진 값)
  function quirk(m, u) { var s = m.uid + u.uid, h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 997; return h / 997 * 1.4; }
  function monSpec(m) { return weaponSpec(m); }
  function sporeNext(m) { return m.key === "shroom" && (m.clock + 1) % 3 === 2; }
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
    var S = clone(S0);
    return order(S).map(function (m) { var p = plan(S, m); m.x = p.to.x; m.y = p.to.y; if (p.act === "flee") m.hp = 0; if (p.act === "atk" && B.MON[m.key].fog) steam(S, m, get(S, p.target)); return p; });
  }
  /* 방향을 따로 안 정한 사람은 저절로 돌아서요: 가까운 적 쪽을 먼저 보고, 예고된 피해가 더 작아지는 쪽이 있으면 그쪽.
     자리만 보고 정해서 몇 번을 다시 계산해도 같아요 → 화면에 보이는 방향·예고가 실제와 같음 */
  function autoFaces(S0) {
    var S = clone(S0), out = {}, foes = order(S), us = alive(S, 0).filter(function (u) { return !u.face && !u.sleep; });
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
  function intents(S0) { var S = clone(S0); applyFaces(S); return planAll(S); }     // 화면에 보여 줄 예고
  function danger(S) {                 // 몬스터가 다음 차례에 닿을 수 있는 칸
    var out = {};
    alive(S, 1).forEach(function (m) {
      if (!m.awake || m.sleep || m.dizzy || m.bait) return;
      if (B.MON[m.key].roll) { if (m.roll) rollLine(S, m, m, [m.roll.x, m.roll.y], B.MON[m.key].roll).cells.concat(alive(S, 0).filter(function (u) { return rollLine(S, m, m, [m.roll.x, m.roll.y], 5).hit === u; })).forEach(function (c) { out[key(c.x, c.y)] = true; }); return; }
      if (B.MON[m.key].shy && m.clock >= 1) return;
      var r = reach(S, m, mvOf(m)), sp = monSpec(m);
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
    cells.forEach(function (c) { S.fog[key(c.x, c.y)] = 2; });
    return cells;
  }
  function monsterAct(S, m, ev) {
    if (!m.awake) return;
    if (m.sleep) { m.sleep--; return; }
    var p = plan(S, m), i, hold = B.MON[m.key].claw ? { x: m.fx, y: m.fy } : null;
    m.clock++; m.bait = null;
    if (p.act === "dizzy") { m.dizzy = 0; ev.push({ t: "text", uid: m.uid, text: "빙글빙글…", c: "#ffe08a" }); return; }
    if (p.rolling) { m.fx = p.rdir[0]; m.fy = p.rdir[1]; m.roll = null; ev.push({ t: "face", u: m.uid, fx: m.fx, fy: m.fy }, { t: "text", uid: m.uid, text: "데굴데굴!", c: "#ffb86b" }); }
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
      t.sleep = 1; ev.push({ t: "sleep", u: t.uid });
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
      if (B.MON[m.key].fog && m.hp > 0) ev.push({ t: "fog", u: m.uid, cells: steam(S, m, t) });
    } else {
      var near = alive(S, 0).sort(function (a, b) { return dist(a, m) - dist(b, m); })[0];
      if (near) { faceTo(m, near); ev.push({ t: "face", u: m.uid, fx: m.fx, fy: m.fy }); }
    }
    check(S, ev);
  }
  function at2(S, m) { return S.units.some(function (u) { return u !== m && u.hp > 0 && u.x === m.x && u.y === m.y; }); }

  function startParty(S) {
    alive(S, 0).forEach(function (u) {
      u.ap = u.apMax; u.moved = 0; u.acted = false; u.ki = Math.min(RULE.kiMax, u.ki + 1); u.guard = 1; u.still = false; u.over = false; u.protect = null; u.face = false;
      if (u.sleep) { u.sleep--; u.ap = 0; u.acted = true; u.dozing = true; } else u.dozing = false;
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
    alive(S, 1).forEach(function (m) { m.taunt = null; if (m.slowT > 0) m.slowT--; });
    alive(S, 0).forEach(function (u) { if (u.pot.defT > 0) u.pot.defT--; });
    Object.keys(S.cover).forEach(function (k) { var c = S.cover[k]; if (c.turns && --c.turns <= 0) { delete S.cover[k]; ev.push({ t: "unwall", k: k }); } });
    Object.keys(S.fog).forEach(function (k) { if (--S.fog[k] <= 0) delete S.fog[k]; });
    if (!S.over) { erupt(S, ev); check(S, ev); }
    if (!S.over) { S.turn++; startParty(S); ev.push({ t: "phase", side: 0, turn: S.turn, calm: calm }); }
    return ev;
  }
  function doneAll(S) { return alive(S, 0).every(function (u) { return u.ap <= 0 || u.sleep; }); }

  // ── 자동 전투 (한 사람의 다음 행동 하나를 골라 줌) ─────────
  function aiScore(S, u, apCap) {
    var foes = alive(S, 1), out = [], steps = Math.max(0, Math.min(apCap == null ? u.ap : apCap, u.mv - (apCap == null ? u.moved : 0))), ap = apCap == null ? u.ap : apCap;
    if (u.still || !foes.length) steps = 0;
    var r = reach(S, u, steps), F = field(S, foes, u), hc = hotCells(S), free = apCap != null || !u.acted;
    Object.keys(r).forEach(function (k) {
      if (r[k].noStop && r[k].d) return;
      var p = un(k), left = ap - r[k].d, risk = 0;
      foes.forEach(function (m) {
        if (!m.awake) return;
        if (dist(m, p) <= mvOf(m) + m.rng) risk += m.atk * 0.12 * (1.5 - u.hp / u.max) * (1 - Math.min(0.5, 0.04 * u.def));
        if (dist(m, p) > 1 && coverOf(S, m, p)) risk -= m.atk * 0.1;
      });
      DIRS.forEach(function (d) { if (!inside(p.x + d[0], p.y + d[1]) || S.cover[key(p.x + d[0], p.y + d[1])]) risk -= 0.25; });
      if (S.fog[k]) risk += 1; if (hc[k] === "fire") risk += 12;
      out.push({ s: -risk - (k in F ? F[k] : 9) * 1.2 - 6, k: k, act: null });
      if (left >= 1) near(S, u, p).forEach(function (gk) { out.push({ s: 2 - risk - r[k].d * 0.3, k: k, act: "gather", g: gk }); });
      if (!free || left < 2) return;
      foes.forEach(function (m) {
        [null].concat(u.skills.filter(function (id) { return B.SKILL[id].to === "foe" && u.ki >= kiCost(u, id); })).forEach(function (id) {
          var sp = id ? skillSpec(id) : weaponSpec(u);
          if (!inRange(S, p, m, sp)) return;
          var ev = calc(S, u, m, p, sp).ev, tot = Math.min(m.hp, ev), kill = ev >= m.hp;
          out.push({ s: tot * (1 + 0.4 * m.atk / 8) + (kill ? 12 : 0) - (id ? kiCost(u, id) * 2.5 : 0) - risk * (kill ? 0.6 : 1), k: k, act: "foe", id: id, t: m.uid });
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
  function aiStep(S) {                 // { u, act, ... } 하나 또는 null(차례 끝)
    var left = alive(S, 0).filter(function (u) { return !u.sleep && !u.acted && u.ap > 0; });
    if (S.over) return null;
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
    return { u: u, act: p.act, id: p.id, g: p.g, t: p.t && get(S, p.t), to: un(p.k) };
  }
  function aiRun(S, st) {              // 고른 행동을 실제로
    var ev = [], u = st.u;
    if (st.to && (st.to.x !== u.x || st.to.y !== u.y)) ev = ev.concat(move(S, u, st.to.x, st.to.y) || []);
    var e = st.act === "foe" ? attack(S, u, st.t, st.id) : st.act === "ally" ? help(S, u, st.t, st.id) : st.act === "self" ? area(S, u, st.id) : st.act === "gather" ? gather(S, u, st.g) : null;
    if (e) ev = ev.concat(e);
    if (!u.acted && st.act !== "gather") { u.acted = true; if (u.ap > 0) { u.guard = RULE.guard; } u.ap = 0; }     // 할 일이 없으면 지키기
    return ev;
  }

  return { get W() { return W; }, get H() { return H; }, ht: ht, ter: ter, stepCost: stepCost, seenAt: seenAt, quiet: quiet, hot: hot, hotCells: hotCells, ventCells: ventCells, near: near, pickOk: pickOk, breakable: breakable, field: field, DIRS: DIRS, RULE: RULE, key: key, un: un, dist: dist, create: create, clone: clone, heroStats: heroStats, seeded: seeded, shuffle: shuffle,
           at: at, get: get, alive: alive, reach: reach, pathTo: pathTo, stepsLeft: stepsLeft, sideOf: sideOf, coverOf: coverOf, inRange: inRange, calc: calc,
           weaponSpec: weaponSpec, skillSpec: skillSpec, lineCells: lineCells, move: move, attack: attack, finish: finish, canFinish: canFinish, crate: crate, allyOk: allyOk, help: help, area: area,
           guard: guard, watch: watch, turn: turn, gather: gather, canSkill: canSkill, kiCost: kiCost, apCost: apCost, itemOk: itemOk, useItem: useItem, mvOf: mvOf, worn: worn, intents: intents, danger: danger, order: order, sporeNext: sporeNext, lootStar: lootStar,
           endTurn: endTurn, doneAll: doneAll, aiStep: aiStep, aiRun: aiRun, faceTo: faceTo, applyFaces: applyFaces,
           _rng: function (f) { rnd = f || Math.random; } };
})();
