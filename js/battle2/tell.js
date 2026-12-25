/* 스킬·마법 설명창: 전투의 원판과 상태창에서 스킬이나 마법을 꾹 누르면 떠요 (사용자 부탁 12-25 21:33)
   왼쪽은 그 기술을 쓰는 모습(적 하나, 넓은 기술이면 여럿), 오른쪽은 설명, 공격력, 범위, 기력과 행동력
   - 숫자는 여기 적지 않아요. 피해는 전투와 같은 R.calc 로, 치유와 기력, 행동력, 맞는 칸도 규칙(js/battle2/rules.js)의 함수에서 바로 가져와요
   - 쓰는 모습은 전투에 있는 그림과 효과(GB.bart.unit, js/battle2/strike.js, fx.js)를 작은 판에서 다시 틀어요. 새 그림은 없어요
   GB.b2tell.open(기술, { u: 쓰는 사람, mates: 우리 편, foe: 세워 둘 몬스터, theme: 땅, live: 전투 중인가, lock: 배우는 레벨, why: 지금 못 쓰는 까닭 }) */
GB.b2tell = (function () {
  var B = GB.b2dex, R = GB.rules2, FX = GB.b2fx, HT = GB.b2hit, cur = null;
  function E() { return GB.ui.el.apply(null, arguments); }
  function half(n) { return String(Math.round(n * 10) / 10); }

  // ── 값: 모두 전투 규칙에서 ──
  var FIN = { name: "불 마무리", icon: "🔥", ki: 0, to: "foe", rng: 1, finish: true, text: "체력이 " + Math.round(R.RULE.finishAt * 100) + "% 아래로 남은 적을 불로 꼭 쓰러뜨려요. 재료는 익어서 ★1로 나와요." };
  function skill(id) { return id === "finish" ? FIN : B.SKILL[id]; }
  var FLAT = { h: {}, ter: {}, ice: {}, burn: {}, ash: {}, fog: {}, cover: {}, gath: {}, vents: [], pads: [], units: [], nx: true };      // 아무것도 없는 평지
  /* 방어력과 정신력이 0인, 속성 없는 적을 앞에서 쳤을 때의 피해 (장비와 효과로 오른 만큼 들어가요) */
  function power(id, u) {
    var K = skill(id); if (K.finish || K.passive || !K.mult) return null;
    var a = Object.assign({}, u, { x: 10, y: 8, side: 0, pot: u.pot || {}, streak: 0 }), t = { key: "rat", side: 1, x: 10, y: 9, fx: 0, fy: -1, def: 0, res: 0, spd: u.spd, elm: "none", pot: {}, guard: 1, hp: 99, max: 99, sleep: 0 };
    var c = R.calc(FLAT, a, t, a, R.skillSpec(id), {}), st = K.magic ? Math.round(u.mag) : Math.round(u.atk);
    return { lo: c.lo, hi: c.hi, mid: Math.max(1, Math.round(c.base)), hits: K.hits || 1, stat: K.magic ? "마력" : "공격력", val: st, mult: K.mult, more: Math.abs(c.base - st * K.mult) > 0.6, by: K.magic ? "정신력" : "방어력" };
  }
  function heals(id, u) { var K = skill(id); return !K.heal ? 0 : K.magic ? R.healOf(u, K) : K.heal + (id === "heal" ? Math.round(u.mag) : 0); }
  var TEXT = { heal: "2칸 안 동료의 체력을 채워요. 마력이 높을수록 많이 나아요." };      // 마력만큼 더 낫는데 원래 글에는 숫자가 하나로 적혀 있어서
  function words(id) { return TEXT[id] || skill(id).text; }

  // ── 범위: 글과 작은 그림 ──
  var SHAPE = { cross: "고른 칸과 위아래 옆, 다섯 칸", box: "고른 칸과 둘레, 아홉 칸", row: "나란히 세 칸" };
  function reachOf(id, u) {
    var K = skill(id); if (K.finish) return (u.min ? u.min + "~" : "") + u.rng + "칸 안의 적 하나";
    if (K.at === "cell") return K.rng + "칸 안에서 골라요. " + (K.heal ? "거기 " : "") + SHAPE[K.area] + (K.heal ? "의 우리 편" : K.wall ? "" : "의 적 모두");
    if (K.at === "line") return "앞쪽 일자 " + K.rng + "칸의 적 모두";
    if (K.area === "wide") return "내 둘레 " + K.rng + "칸 안, " + (K.dim ? "우리 편 모두" : "적 모두");
    if (K.to === "ally") return (K.rng > 1 ? K.rng + "칸 안" : "바로 옆") + " 동료 하나" + (K.notSelf ? "" : " (나도 돼요)");
    if (K.to === "self") return id === "taunt" ? K.rng + "칸 안 적 모두" : K.rng ? "나와 바로 옆 동료" : "나";
    return (K.rng > 1 ? K.rng + "칸 안" : "바로 옆") + " 적 하나";
  }
  /* 칸: { "x,y": y 고를 수 있음 | r 맞음 | g 도움받음 }. 쓰는 사람이 (0,0). 맞는 칸은 규칙의 areaCells, lineCells 로 */
  function cellsOf(id, u) {
    var K = skill(id), sp = K.finish ? R.weaponSpec(u) : R.skillSpec(id), O = { x: 10, y: 8 }, m = {}, good = K.heal || K.dim || K.to === "ally" || id === "sauce" || id === "brace", n = Math.max(1, sp.rng || 0), x, y, D = stage(id, u);
    function put(l, v) { l.forEach(function (q) { m[(q.x - O.x) + "," + (q.y - O.y)] = v; }); }
    if (K.to !== "self") for (x = -n; x <= n; x++) for (y = -n; y <= n; y++) { var q = { x: O.x + x, y: O.y + y }; if (K.at === "cell" || K.to === "ally" ? Math.abs(x) + Math.abs(y) <= n : R.inRange(FLAT, O, q, sp)) m[x + "," + y] = "y"; }
    if (K.area && K.at !== "line") put(R.areaCells(FLAT, id, { x: O.x + D.at[0], y: O.y + D.at[1] }, O), good ? "g" : "r");
    else if (sp.sweep) put(R.lineCells(FLAT, O, 0, 1, sp.rng), "r");
    else if (K.to === "self") { for (x = -n; x <= n; x++) for (y = -n; y <= n; y++) if (Math.abs(x) + Math.abs(y) <= (K.rng || 0)) m[x + "," + y] = good ? "g" : "r"; }
    else m[D.at[0] + "," + D.at[1]] = good ? "g" : "r";
    return m;
  }
  function grid(id, u) {
    var m = cellsOf(id, u), n = 1, px = 92, cv = E("canvas", { width: px * 2, height: px * 2, class: "tl-grid", "aria-hidden": "true" }), c = cv.getContext("2d"), x, y; Object.keys(m).forEach(function (k) { k.split(",").forEach(function (v) { n = Math.max(n, Math.abs(+v)); }); });
    var s = px * 2 / (n * 2 + 1), g = Math.max(1.5, s * 0.07), COL = { y: "#ffcf3f", r: "#ff4a5e", g: "#3fbf74" };
    for (x = -n; x <= n; x++) for (y = -n; y <= n; y++) { var v = m[x + "," + y]; GB.assets.roundRect(c, (x + n) * s + g, (y + n) * s + g, s - g * 2, s - g * 2, s * 0.18); c.fillStyle = COL[v] || "rgba(120,84,44,.16)"; c.fill(); }
    var r = s * 0.36, q = (n + 0.5) * s; c.beginPath(); c.arc(q, q, r, 0, 7); c.fillStyle = "#2b2140"; c.fill(); c.lineWidth = Math.max(2, s * 0.09); c.strokeStyle = "#fff"; c.stroke(); return { cv: cv, has: Object.keys(m).reduce(function (a, k) { a[m[k]] = 1; return a; }, {}) };
  }

  // ── 쓰는 모습: 누가 어디 서 있나. at = 겨누는 칸, f 적, a 우리 편 (쓰는 사람은 0,0 에서 오른쪽 아래를 봐요) ──
  function stage(id, u) {
    var K = skill(id);
    if (id === "gust") return { at: [0, 4], f: [[0, 1], [0, 2], [0, 4]] }; if (K.at === "line") return { at: [0, 3], f: [[0, 1], [0, 2], [0, 3]] };
    if (K.wall) return { at: [0, 2], f: [[0, 3], [1, 3]] };
    if (id === "rain") return { at: [1, 1], a: [[1, 1], [0, 2]] };
    if (K.area === "cross") return { at: [1, 2], f: [[1, 2], [2, 2], [1, 3], [0, 2]] };
    if (K.area === "box") return { at: [2, 2], f: [[1, 2], [2, 1], [3, 2], [2, 3]] };
    if (id === "shroud") return { at: [0, 0], a: [[1, 0], [0, 2]] };
    if (K.area === "wide") return { at: [0, 0], f: [[2, 0], [0, 2], [-2, 1], [0, -2]] };
    if (id === "taunt") return { at: [0, 0], f: [[2, 0], [1, -1], [0, -2]] };
    if (id === "sauce") return { at: [0, 0], a: [[1, 0], [0, 1]] };
    if (id === "brace") return { at: [0, 0], f: [[0, 1]] };
    if (id === "cover") return { at: [1, 0], a: [[1, 0]], f: [[1, 1]] };
    if (id === "veil") return { at: [0, 2], a: [[0, 2]], f: [[1, 2]] };
    if (id === "tail") return { at: [0, 1], a: [[0, 1]] };
    if (K.to === "ally") return K.rng > 1 ? { at: [1, 1], a: [[1, 1]] } : { at: [0, 1], a: [[0, 1]] };
    var far = K.finish ? u.rng : K.rng; return { at: far > 2 ? [1, 2] : far > 1 ? [0, 2] : [0, 1], f: [far > 2 ? [1, 2] : far > 1 ? [0, 2] : [0, 1]] };
  }
  function caption(id, D) { var K = skill(id), n = (D.f || []).length, N = ["", "하나", "둘", "셋", "넷"][n]; return K.passive ? "" : K.wall ? "벽이 길을 막아요" : D.a && n ? "적이 칠 때" : D.a ? (D.a.length > 1 ? "우리 편과 함께" : "동료에게") : id === "brace" ? "적이 칠 때" : n > 1 ? "적 " + N + "에게 한꺼번에" : "적 하나에게"; }

  function text(c, s, x, y, size, col, a) { c.save(); c.globalAlpha = a == null ? 1 : a; c.font = GB.font(size); c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = Math.max(3, size * 0.26); c.strokeStyle = "rgba(14,12,34,.92)"; c.strokeText(s, x, y); c.fillStyle = col || "#fff"; c.fillText(s, x, y); c.restore(); }
  function sign(v) { return v > 0 ? 1 : v < 0 ? -1 : 0; }
  function clamp(v) { return Math.max(0, Math.min(1, v)); }

  function movie(id, X, W, H) {
    var K = skill(id), U = X.u, D = stage(id, U), dpr = 2, cv = E("canvas", { width: W * dpr, height: H * dpr, class: "tl-mv", role: "img", "aria-label": K.name + ": " + caption(id, D) }), c = cv.getContext("2d"), dmg = power(id, U), heal = heals(id, U), acts, steps, k, st, floats, wall, magic, pose, hitE, fade, T0 = 0;
    var foe = X.foe && !(K.el === "fire" && B.MON[X.foe].fireproof || K.finish && B.MON[X.foe].fireproof) ? X.foe : "rat", mates = X.mates.filter(function (m) { return m.key !== U.key; });
    // 작은 판: 마름모 칸 좌표 (js/battle2/view.js 와 같은 각도). FX 는 이 판에 그려요
    var pts = [[0, 0], D.at].concat(D.f || [], D.a || []); if (id === "tail") pts.push([1, 3]); var fx = pts.map(function (p) { return (p[0] + p[1]) / 2; }), fy = pts.map(function (p) { return (p[1] - p[0]) / 4; }), x0 = Math.min.apply(null, fx), x1 = Math.max.apply(null, fx), y0 = Math.min.apply(null, fy), y1 = Math.max.apply(null, fy);
    var w = Math.min(104, W / (x1 - x0 + 1.25), H / (y1 - y0 + 1.42)), s = w * 0.76, ox = W / 2 - (x0 + x1) / 2 * w, oy = H / 2 - ((y0 + y1) / 2 - 0.36) * w, ART = GB.b2art || {};
    var V = { g: { w: w, s: s }, xy: function (x, y) { return { x: ox + (x + y) * 0.5 * w, y: oy + (y - x) * 0.25 * w }; }, depth: function (x, y) { return y - x; }, art: GB.b2view.art,
      path: function (c, x, y, i) { var q = V.xy(x, y), a = w / 2 - (i || 0) * 1.6, b = w / 4 - (i || 0) * 0.8; c.beginPath(); c.moveTo(q.x - a, q.y); c.lineTo(q.x, q.y - b); c.lineTo(q.x + a, q.y); c.lineTo(q.x, q.y + b); c.closePath(); },
      put: function (c, n, x, y) { var r = V.art(n), a = ART[n], z = w / 200; if (!r) return false; c.drawImage(r.img, x - a[2] * z, y - a[3] * z, a[0] * z, a[1] * z); return true; } };
    var TH = GB.b2data.THEME[X.theme] || GB.b2data.THEME.field, tn = "gr_" + (GB.b2data.THEME[X.theme] ? X.theme : "field") + "_h0_";
    function actor(u, p, i, fx, fy) { return { u: Object.assign({}, u, { uid: "tl" + i }), x: p[0], y: p[1], fx: fx, fy: fy, act: null, lx: 0, ly: 0, flash: 0, shake: 0, hop: 0, hp: 1, sleep: false, alpha: 1 }; }
    function reset() {
      acts = [actor(U, [0, 0], 0, D.at[1] || !D.at[0] ? 0 : 1, D.at[1] || !D.at[0] ? 1 : 0)]; floats = []; wall = null; magic = pose = hitE = null; k = -1; st = 0; fade = 0;
      (D.a || []).forEach(function (p, i) { var m = mates[i % Math.max(1, mates.length)] || U; acts.push(actor(m, p, i + 1, 0, 1)); });
      (D.f || []).forEach(function (p, i) { var M = B.MON[foe], a = actor({ key: foe, id: M.id, side: 1, elm: M.elm, max: 30, hp: 30 }, p, i + 5, -1, 0); if (id === "taunt") { a.fx = p[0] ? 1 : 0; a.fy = p[0] ? 0 : -1; } if (K.finish) a.hp = 0.25; acts.push(a); });
      if (id === "cleanse") acts[1].sleep = true; steps = script();
    }
    function foes() { return acts.filter(function (a) { return a.u.side; }); }
    function pals() { return acts.filter(function (a) { return !a.u.side; }); }
    function pop(a, s, col, big) { floats.push({ a: a, s: s, c: col, t: 0, big: big, up: a.mark ? 0.34 : 0, y: floats.filter(function (f) { return f.a === a && f.t < 0.4; }).length }); }
    function hurt(a, n) { a.flash = a.shake = 1; a.hurt = 0.0001; pop(a, "−" + n, "#ffe08a", true); }
    // 한 번 치기 (전투의 stepAnim 과 같은 차례): A 치는 이, T 맞는 이
    function strike(A, T, e, done) {
      var P, ran = false; e = Object.assign({ t: "hit", kind: "hit", i: 0, dir: "front" }, e);
      return { go: function () { P = HT.plan(e, A.u); this.d = P.d; hitE = { e: e, P: P, A: A, T: T, p: 0 }; }, d: 1, run: function (p) {
        var a = V.xy(A.x, A.y), z = V.xy(T.x, T.y), ux = T.x - A.x, uy = T.y - A.y, l = Math.hypot(ux, uy) || 1, q = HT.body(P, e, p, 0.42); ux /= l; uy /= l; A.lx = ux * q.a; A.ly = uy * q.a; if (!e.still) { T.lx = ux * q.h; T.ly = uy * q.h; }
        hitE.p = p; A.act = { k: "a", p: p, c: P.c, f: P.f, st: P.st, aim: HT.aim(P, e, p, Math.atan2(z.y - a.y, z.x - a.x)), up: e.i % 2 ? -1 : 1, gun: A.u.side || HT.GUNS.test(P.st) }; if (p >= P.c && !ran) { ran = true; done(); }
      }, end: function () { A.act = null; A.lx = A.ly = T.lx = T.ly = 0; hitE = null; } };
    }
    function wait(d, go) { return { d: d, go: go }; }
    function posing(e) { var P = HT.poseOf(e, U, B.SKILL), A = acts[0]; if (!P) return wait(0.1); if (P.el) P.col = [B.EL[P.el].col, B.EL[P.el].lite]; if (GB.spr) GB.spr.need(A.u, "p"); return { d: P.d, go: function () { pose = { P: P, p: 0 }; }, run: function (p) { var a = V.xy(0, 0), z = V.xy(D.at[0], D.at[1]); pose.p = p; A.act = { k: "p", p: p, pose: P.k, bare: P.k === "magic", aim: P.k === "snipe" ? Math.atan2(z.y - a.y, z.x - a.x) : null }; }, end: function () { pose = null; A.act = null; } }; }
    function script() {
      var me = acts[0], l = [wait(0.5)], F = foes(), P = pals(), pal = acts[1], cells = null;
      if (K.magic) {
        if (K.at !== "line") cells = R.areaCells(FLAT, id, { x: 10 + D.at[0], y: 8 + D.at[1] }, { x: 10, y: 8 }).map(function (q) { return { x: q.x - 10, y: q.y - 8 }; }); else cells = R.lineCells(FLAT, { x: 10, y: 8 }, 0, 1, K.rng).map(function (q) { return { x: q.x - 10, y: q.y - 8 }; });
        var e = { t: "magic", id: id, el: K.el, cells: cells, x: D.at[0], y: D.at[1] }; l.push(posing(e), { d: 0.72 + 0.14 * K.ki, go: function () { magic = { e: e, p: 0 }; }, run: function (p) { magic.p = p; me.act = p < 0.28 ? { k: "p", pose: "magic", p: 0.7, bare: true } : { k: "t", p: Math.min(1, p * 1.3), bare: true }; }, end: function () { magic = null; me.act = null; if (K.wall) wall = cells; } });
        l.push(wait(1.25, function () {
          if (dmg) F.forEach(function (a, i) { hurt(a, dmg.mid); if (K.slow && i === F.length - 1) pop(a, K.slow > 5 ? "꼼짝 못 해요!" : "걸음 −" + K.slow, B.EL[K.el].lite); });
          if (K.drain) pop(me, "+" + Math.round(dmg.mid * K.drain), "#9df5b5", true); if (heal) P.forEach(function (a) { a.glow = "#7fe0a0"; a.lit = 1; pop(a, "+" + heal, "#9df5b5", true); }); if (K.dim) P.forEach(function (a) { a.mark = "🌙"; a.glow = "#8a5bd6"; }); if (K.steps) { pop(pal, "걸음 +" + K.steps, "#c9ffd9", true); }
        }));
        if (K.steps) l.push({ d: 0.9, run: function (p) { var way = [[0, 1], [0, 2], [0, 3], [1, 3]], q = Math.min(2.999, p * 3), i = Math.floor(q), f = q - i; pal.x = way[i][0] + (way[i + 1][0] - way[i][0]) * f; pal.y = way[i][1] + (way[i + 1][1] - way[i][1]) * f; pal.fx = way[i + 1][0] - way[i][0]; pal.fy = way[i + 1][1] - way[i][1]; pal.act = { k: "m", p: (q * 0.55) % 1 }; pal.hop = Math.abs(Math.sin(q * Math.PI)) * 0.08; }, end: function () { pal.x = 1; pal.y = 3; pal.act = null; pal.hop = 0; pal.fx = 0; pal.fy = 1; } }, wait(0.6));
      } else if (K.to === "foe") {
        var T = F[0], n = K.hits || 1, h = { skill: K.finish ? null : id, kind0: K.kind, gun: Math.abs(T.x) + Math.abs(T.y) > 1, kind: K.finish ? "crit" : "hit" }; l.push(posing(Object.assign({ t: "hit", i: 0 }, h)));
        for (var i = 0; i < n; i++) l.push(strike(me, T, Object.assign({ i: i }, h), function () { if (K.finish) { hurt(T, "끝!"); floats.pop(); pop(T, "마무리!", "#ffb04a", true); T.out = true; } else hurt(T, dmg.mid); }));
        if (K.push) l.push({ d: 0.16, run: function (p) { T.x = D.at[0] + sign(D.at[0]) * p; T.y = D.at[1] + sign(D.at[1]) * p; }, end: function () {} }, wait(0.5), wait(0.1, function () { pop(T, K.push + "칸 밀림", "#ffe2b0"); })); l.push(wait(1.2));
      } else {
        l.push({ d: 0.6, run: function (p) { me.act = { k: "t", p: p }; }, end: function () { me.act = null; } });
        l.push(wait(1.1, function () {
          (P.length > 1 && id !== "sauce" ? [pal] : P).forEach(function (a) { a.glow = { cheer: "#ffd36b", veil: "#fff2b0", cover: "#8fdcff", brace: "#8fdcff", sauce: "#ffb547", taunt: "#ff6f80" }[id] || "#7fe0a0"; a.lit = 1; });
          if (heal) pop(pal, "+" + heal, "#9df5b5", true); if (id === "cleanse") { pal.sleep = false; pop(pal, "잠이 깼어요", "#c4f5d3"); } if (id === "cheer") { pal.act = { k: "j" }; pop(pal, "한 번 더!", "#ffe08a", true); }
          if (id === "taunt") F.forEach(function (a) { if (Math.abs(a.x) > Math.abs(a.y)) { a.fx = -sign(a.x); a.fy = 0; } else { a.fx = 0; a.fy = -sign(a.y); } a.mark = "💢"; }); if (id === "sauce") { P.forEach(function (a) { a.mark = "⬆"; }); pop(me, "공격 +20%", "#ffe08a", true); }
          if (id === "veil") { pal.mark = "🔆"; pop(pal, "빛 장막", "#fff2b0", true); } if (id === "cover") { pop(pal, GB.ui.josa(U.name, "이/가") + " 지켜요", "#8fdcff", true); } if (id === "brace") { me.mark = "🛡"; pop(me, "버티기", "#8fdcff", true); }
        }));
        if (id === "veil") l.push(strike(F[0], pal, { still: true }, function () { pal.mark = null; pop(pal, "막았어요!", "#fff2b0", true); }), wait(1)); if (id === "brace") l.push(strike(F[0], me, {}, function () { me.flash = me.shake = 0.5; me.hurt = 0.0001; pop(me, "피해 절반", "#8fdcff", true); }), wait(1));
        if (id === "cover") l.push(strike(F[0], me, {}, function () { me.flash = me.shake = 1; me.hurt = 0.0001; pop(me, "대신 막기!", "#8fdcff", true); }), wait(1));
      }
      l.push({ d: 0.3, run: function (p) { fade = p; } }); return l;
    }
    function tick(dt) {
      var z = steps[k]; if (!z || (st += dt) >= z.d) { if (z) { if (z.run) z.run(1); if (z.end) z.end(); } k++; st = 0; if (k >= steps.length) { reset(); k = 0; } z = steps[k]; if (z.go) z.go(); } if (z.run) z.run(Math.min(1, st / z.d));
      acts.forEach(function (a) { a.flash = Math.max(0, a.flash - dt * 5); a.shake = Math.max(0, a.shake - dt * 5); a.lit = Math.max(0, (a.lit || 0) - dt * 0.9); if (a.hurt) { a.hurt += dt; if (a.hurt > 0.5) a.hurt = 0; } if (a.out && a.alpha > 0 && !hitE) a.alpha = Math.max(0, a.alpha - dt * 2); }); floats.forEach(function (f) { f.t += dt; }); floats = floats.filter(function (f) { return f.t < 1.25; });
    }
    function paint(t) {
      var x, y, n = Math.ceil(W / w) + 3, q; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); c.fillStyle = TH.side[0]; c.fillRect(0, 0, W, H); c.imageSmoothingQuality = "high";
      for (var d = -n * 2; d <= n * 2; d++) for (x = -n; x <= n; x++) { y = x + d; if (y > n + 2 || y < -n) continue; q = V.xy(x, y); if (q.x < -w || q.x > W + w || q.y < -w || q.y > H + w) continue; var r = Math.abs(Math.sin(x * 127.1 + y * 311.7) * 43758.5) % 1; if (V.put(c, tn + (r < 0.6 ? 1 : r < 0.85 ? 2 : 3), q.x, q.y)) continue; V.path(c, x, y, 0); c.fillStyle = TH.top[(x + y) & 1]; c.fill(); }
      var now = magic && magic.e; if (now && K.magic && (K.mult || K.wall)) now.cells.forEach(function (z) { V.path(c, z.x, z.y, 1); c.fillStyle = "rgba(255,60,76,.20)"; c.fill(); c.lineWidth = 1.5; c.strokeStyle = "rgba(255,255,255,.55)"; c.stroke(); });
      FX.on(V, function () {
        if (magic) FX.under(c, magic.e, magic.p, t, acts[0]); if (pose) HT.poseUnder(c, pose.P, pose.p, t, V.xy(0, 0), s);
        var l = acts.map(function (a) { return { d: V.depth(a.x, a.y), f: function () { body(a, t); } }; }); if (wall) wall.forEach(function (z) { l.push({ d: V.depth(z.x, z.y), f: function () { var o = V.xy(z.x, z.y); FX.wallAt(c, o.x, o.y, w, 1); } }); }); l.sort(function (a, b) { return a.d - b.d; }).forEach(function (o) { o.f(); });
        if (magic) { FX.shade(c, magic.e, magic.p, W, H); FX.over(c, magic.e, magic.p, t, acts[0]); }
        if (pose) { var ph = GB.spr.hand[acts[0].u.uid], o0 = V.xy(0, 0); HT.poseOver(c, pose.P, pose.p, t, o0, ph && ph.t === t ? ph : { x: o0.x - s * 0.3, y: o0.y - s * 0.55 }, s); }
        if (hitE) { var A = hitE.A, T = hitE.T, a = V.xy(A.x + A.lx * 0.6, A.y + A.ly * 0.6), z = V.xy(T.x, T.y), up = s * 0.42, an = Math.atan2(z.y - a.y, z.x - a.x), hd = GB.spr.hand[A.u.uid]; HT.draw(c, hitE.P, hitE.e, hitE.p, t, { x: a.x, y: a.y - up }, { x: z.x, y: z.y - up }, hd && hd.t === t && !A.u.side ? { x: hd.x, y: hd.y, ex: hd.ex, ey: hd.ey } : { x: a.x + Math.cos(an) * s * 0.3, y: a.y - up + Math.sin(an) * s * 0.3 }, null, s); }
      });
      acts.forEach(function (a) { if (!a.mark) return; var o = V.xy(a.x, a.y); text(c, a.mark, o.x, o.y - s * 1.12, Math.max(15, s * 0.28)); });
      floats.forEach(function (f) { var o = V.xy(f.a.x, f.a.y), k1 = Math.min(1, f.t * 7), z = Math.max(f.big ? 18 : 15, s * (f.big ? 0.36 : 0.25)) * (1.3 - 0.3 * k1); c.font = GB.font(z); var hw = c.measureText(f.s).width / 2 + 5; text(c, f.s, Math.max(hw, Math.min(W - hw, o.x)), Math.max(z * 0.7, o.y - s * (0.75 + f.up + f.t * 0.35) + f.y * Math.max(20, s * 0.38)), z, f.c, Math.min(1, (1.25 - f.t) * 4)); });
      if (fade > 0) { c.fillStyle = "rgba(20,14,40," + (0.55 * Math.sin(fade * Math.PI / 2)).toFixed(2) + ")"; c.fillRect(0, 0, W, H); }
    }
    function body(a, t) {
      if (a.alpha <= 0) return; var o = V.xy(a.x + a.lx, a.y + a.ly), act = a.act || (a.hurt ? { k: "h", p: Math.min(1, a.hurt / 0.5) } : null);
      if (a.u.side && a.u.elm !== "none") { c.save(); c.beginPath(); c.ellipse(o.x, o.y + s * 0.02, s * 0.37, s * 0.18, 0, 0, 7); c.lineWidth = Math.max(2, s * 0.045); c.strokeStyle = B.EL[a.u.elm].col; c.stroke(); c.restore(); }
      if (a.lit > 0) { var gr = c.createRadialGradient(o.x, o.y - s * 0.3, 0, o.x, o.y - s * 0.3, s * 0.95), n = parseInt(a.glow.slice(1), 16), rgb = (n >> 16) + "," + (n >> 8 & 255) + "," + (n & 255); gr.addColorStop(0, "rgba(" + rgb + "," + (0.85 * a.lit).toFixed(2) + ")"); gr.addColorStop(1, "rgba(" + rgb + ",0)"); c.fillStyle = gr; c.fillRect(o.x - s, o.y - s * 1.3, s * 2, s * 2); c.beginPath(); c.ellipse(o.x, o.y, s * (0.3 + 0.5 * (1 - a.lit)), s * (0.15 + 0.25 * (1 - a.lit)), 0, 0, 7); c.lineWidth = Math.max(2, s * 0.07 * a.lit); c.strokeStyle = "rgba(255,255,255," + a.lit.toFixed(2) + ")"; c.stroke(); }      // 도와주는 기술을 받은 사람 둘레의 빛
      GB.bart.unit(c, a.u, o.x + Math.sin(t * 60) * a.shake * s * 0.05, o.y + s * 0.1 - a.hop * s, s, t, { vx: a.fx, vy: a.fy, tired: a.hp <= 0.35, sleep: a.sleep, act: act, flash: a.flash, alpha: a.alpha, iso: true });
    }
    // 창이 열려 있는 동안만. 움직임 줄이기를 켠 기기에서는 쓰는 순간 한 장으로 멈춰 있어요
    var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches, last = 0, seen = 0, dead = false; reset();
    function to(sec) { reset(); for (var i = 0; i < sec * 30; i++) { T0 += 1 / 30; tick(1 / 30); } paint(T0); }
    function total() { var n = 0; steps.forEach(function (z) { n += z.d; }); return n; }
    function loop(now) {
      if (dead) return; if (cv.isConnected) seen = 1; else if (seen) return; requestAnimationFrame(loop); if (now - last < 30) return; var dt = Math.min(0.06, last ? (now - last) / 1000 : 0.033); last = now;
      if (calm) { to(1.6); return; } T0 += dt; tick(dt); paint(T0);
    }
    requestAnimationFrame(loop); return { cv: cv, cap: caption(id, D), to: function (sec) { dead = true; to(sec); }, total: total, at: function () { return { k: k, n: steps.length, foes: foes().length, w: w }; } };
  }

  // ── 창 ──
  function row(label, kids) { return E("div", { class: "tl-r" }, [E("span", { text: label }), E("div", {}, kids.filter(Boolean))]); }
  function small(s) { return E("em", { text: s }); }
  function pips(n) { var l = []; for (var i = 0; i < n; i++) l.push(E("i")); return E("span", { class: "tl-ki" }, l); }
  function open(id, X) {
    var K = skill(id), u = X.u; if (!K || cur) return null; X = Object.assign({ mates: [], theme: "field" }, X);
    var p = power(id, u), h = heals(id, u), ki = K.finish ? 0 : X.live ? R.kiCost(u, id) : K.ki, ap = K.finish ? R.atkCost(u) : K.passive ? 0 : R.apCost(u, id), kids = [], side = Math.min(1, GB.layout.u ? GB.layout.u() : 1), f = GB.layout.safe(), wide = Math.min(690, f.W - f.l - f.r - 16) - 36, W = Math.round(Math.max(190, wide * 0.47)), H = Math.round(Math.max(150, Math.min(250, W * 0.8, f.H - f.t - f.b - 132)));
    kids.push(E("div", { class: "tl-t", text: words(id) }));
    if (p) kids.push(row("공격력", [E("b", { text: "피해 " + (p.lo === p.hi ? p.lo : p.lo + "~" + p.hi) + (p.hits > 1 ? " × " + p.hits + "번" : "") }), small(p.stat + " " + p.val + " × " + half(p.mult) + "배" + (p.more ? " + 장비·효과" : "") + ". 적의 " + p.by + "만큼 줄어요")]));
    if (K.finish) kids.push(row("공격력", [E("b", { text: "남은 체력 전부" })]));
    if (h) kids.push(row("치유", [E("b", { text: "체력 +" + h }), K.magic || id === "heal" ? small("마력이 높을수록 많이 나아요") : null]));
    if (!K.passive) {
      var g = grid(id, u), leg = []; if (g.has.y) leg.push(E("span", { class: "lg y", text: K.at === "line" || K.finish || K.to === "foe" ? "닿는 칸" : "고를 수 있는 칸" })); if (g.has.r) leg.push(E("span", { class: "lg r", text: K.wall ? "벽이 서는 칸" : id === "taunt" ? "노리게 되는 칸" : "맞는 칸" })); if (g.has.g) leg.push(E("span", { class: "lg g", text: "도와주는 칸" }));
      kids.push(row("범위", [E("div", { class: "tl-rg" }, [g.cv, E("div", {}, [E("b", { text: reachOf(id, u) })].concat(leg))])]));
      kids.push(row("드는 힘", [E("div", { class: "tl-c" }, [E("span", {}, [ki ? pips(ki) : null, E("b", { text: "기력 " + ki })].filter(Boolean)), E("span", {}, [E("b", { text: "행동력 " + half(ap) })])]), X.live ? small("지금 기력 " + u.ki + "/" + u.kiMax + ", 행동력 " + half(u.ap) + "/" + half(u.apMax)) : null]));
    } else kids.push(row("드는 힘", [E("b", { text: "없어요. 배우면 늘 켜져 있어요" })]));
    if (K.magic && K.mult) { var up = B.EL[K.el].beats, dn = Object.keys(B.EL).filter(function (e) { return B.aff(K.el, e) < 1; }), chips = function (l) { return l.map(function (e) { return E("span", { class: "el-t", style: "background:" + B.EL[e].dark }, [FX.chip(e, 20), E("b", { text: B.EL[e].name })]); }); }; kids.push(row("상성", [E("div", { class: "tl-el" }, [E("span", { text: "▲ " + B.STRONG + "배" })].concat(chips(up))), E("div", { class: "tl-el" }, [E("span", { text: "▼ " + B.SOFT + "배" })].concat(chips(dn)))])); }
    if (X.lock) kids.unshift(E("div", { class: "tl-n", text: "🔒 레벨 " + X.lock + "에 배워요" })); else if (X.why) kids.unshift(E("div", { class: "tl-n", text: X.why }));
    var mv = K.passive ? null : movie(id, X, W, H), art = K.passive ? FX.chip(u.elm, 34) : K.magic ? FX.spellArt(id, 34) : E("span", { class: "tl-i", text: K.icon });
    var head = E("div", { class: "tl-h" }, [art, E("div", { class: "b-title", text: K.name }), K.magic ? E("span", { class: "tag fam", text: K.passive ? "마법" : B.EL[K.el].name + "속성 마법" }) : E("span", { class: "tag fam", text: "기술" })]);
    cur = GB.ui.balloon({ cls: "cream tl-box" + (mv ? "" : " solo"), hold: 350, content: E("div", { class: "tl-in" }, [head, E("div", { class: "tl-m" }, [mv ? E("div", { class: "tl-p", style: "width:" + W + "px" }, [mv.cv, E("div", { class: "tl-cap", text: mv.cap })]) : null, E("div", { class: "b-scroll tl-x" }, kids)].filter(Boolean))]), buttons: [{ label: "닫기", cls: "primary" }], onClose: function () { cur = null; } });
    cur.movie = mv; if (GB.cookKit) GB.cookKit.buzz(12); return cur;
  }
  return { open: open, isOpen: function () { return !!cur; }, power: power, heals: heals, words: words, skill: skill, reachOf: reachOf, cellsOf: cellsOf, stage: stage, _cur: function () { return cur; } };
})();
