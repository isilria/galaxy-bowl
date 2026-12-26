/* 캠핑 모카포트 커피 (0.8.53, 가지에만) — 물 따르기 → 커피 담기 → 끓이기 → 컵에 나눠 담기
   직접 조리 화면(js/scenes/cook.js)의 동작으로 끼워요: GB.cookSteps.kinds 에 넷, GB.cookRecipes.dishes.camp_coffee 에 차례
   그림: ck_moka_base(아래 물통) ck_moka_basket(깔때기) ck_moka_top(위 주전자, 몸통 가운데가 그림 가운데) ck_coffee_can ck_enamel_mug
   점수 숫자는 모두 아래 RULE (우리가 정한 것) */
(function () {
  var K = GB.cookKit, A = GB.cookArt, E = GB.cookEngine, U = GB.sart, G = GB.cookGrade, S = GB.cookSteps.kinds, lw = K.lw, clamp = K.clamp, lerp = K.lerp, hyp = K.hyp, rnd = K.rnd, TAU = Math.PI * 2;
  var RULE = { valve: 0.82, band: 0.04, pour: 0.24, scoop: 0.27, heat: 4.5, rise: 6.5, sputter: 0.86, late: 1.6, share: 0.42 };
  var COF = "#5a3220", CREMA = "#c58a52", WATER = "rgba(150,205,230,";
  function sfx(n, v) { GB.sfx.play(n, v); }
  function good(x, y, txt, big) { K.hit(big ? 0.5 : 0.3, big ? 0.05 : 0.03); sfx(big ? "perfect" : "good"); K.word(txt, x, y, "#ffd95a", big ? 1.05 : 0.9); K.burst(x, y + 40, big ? 12 : 7, ["#fff6da", "#ffe08a"], 0.8, { star: true }); }
  function oct(c, x, y, r, fill, line) { c.beginPath(); for (var i = 0; i < 8; i++) { var a = Math.PI / 8 + i * Math.PI / 4; c[i ? "lineTo" : "moveTo"](x + r * Math.cos(a), y + r * Math.sin(a)); } c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.lineWidth = line; c.strokeStyle = K.INK; c.stroke(); } }
  function P() { return { base: { x: K.gx - 90, y: 640 }, bottle: { x: K.gx + 300, y: 560 }, can: { x: K.gx + 300, y: 800 }, spoon: { x: K.gx + 300, y: 610 } }; }
  // 둘레 눈금: 지금 물 높이와 밸브 줄 (초록 띠)
  function gauge(c, x, y, r, v, t) {
    var a0 = Math.PI * 0.75, span = Math.PI * 1.5, to = function (q) { return a0 + span * clamp(q / 1.15, 0, 1); };
    c.save(); c.lineCap = "round"; c.beginPath(); c.arc(x, y, r, a0, a0 + span); c.lineWidth = 18; c.strokeStyle = "rgba(51,37,74,.85)"; c.stroke();
    c.beginPath(); c.arc(x, y, r, to(RULE.valve - RULE.band), to(RULE.valve + RULE.band)); c.lineWidth = 14; c.strokeStyle = "#7fe08a"; c.stroke();
    if (v > 0.01) { c.beginPath(); c.arc(x, y, r, a0, to(v)); c.lineWidth = 8; c.strokeStyle = v > RULE.valve + RULE.band ? "#ff7a5a" : "#9fd8ff"; c.stroke(); }
    var m = to(RULE.valve); U.line(c, [[x + Math.cos(m) * (r - 18), y + Math.sin(m) * (r - 18)], [x + Math.cos(m) * (r + 18), y + Math.sin(m) * (r + 18)]], lw(1.4), "#fff"); c.restore();
  }
  function bottle(c, x, y, l, tilt) {      // 물병: 기울이면 주둥이가 왼쪽 아래로
    K.shadow(c, x, y, 70, 120, l); y -= l * 26; c.save(); c.translate(x, y); c.rotate(-tilt * 1.1);
    U.box(c, -58, -120, 116, 230, 40, "rgba(170,220,245,.92)", lw(1.4), K.INK); U.box(c, -50, -40, 100, 140, 30, "rgba(110,180,225,.85)"); U.box(c, -26, -160, 52, 48, 12, "#4f7fb5", lw(1.2), K.INK); U.box(c, -40, -20, 22, 90, 11, "rgba(255,255,255,.45)"); c.restore();
  }

  // ① 물 따르기: 물병을 물통 위로 끌어와 들고 있으면 졸졸. 밸브 줄까지 채우고 놓아요
  S.mokaWater = function (m, o, X) {
    var p = P(), B = p.base; m.zone = "all"; m.board = 0; m.plate = 0; m.v = 0; m.pour = 0; m.idle = 0; m.look = function () { K.look(K.gx - 20, 600, 1.08); };
    var bt = E.item(X, { id: "bottle", x: p.bottle.x, y: p.bottle.y, r: 110, box: [70, 130], draw: function (c, x, y, l) { bottle(c, x, y, l, m.pour); }, to: function () { return false; } });
    m.update = function (dt) {
      var near = X.held === bt && hyp(bt.x - B.x - 90, bt.y - B.y + 150) < 220; m.pour = lerp(m.pour, near ? 1 : 0, K.ease(0.002, dt));
      if (near && m.pour > 0.6) { m.v = Math.min(1.3, m.v + dt * RULE.pour); m.idle = 0; m.acc = (m.acc || 0) + dt; if (m.acc > 0.45) { m.acc = 0; sfx("pour", 0.5); } if (m.v > RULE.valve + RULE.band * 2.2 && !m.ow) { m.ow = 1; K.word("밸브 위로 넘쳐요!", B.x, B.y - 220, "#ffd0c8", 0.8); sfx("miss"); K.buzz(14); } }
      else if (m.v > 0.25 && !X.held) { m.idle += dt; if (m.idle > 0.6) end(); }
    };
    function end() { var d = Math.abs(m.v - RULE.valve), q = clamp(1 - Math.max(0, d - RULE.band * 0.75) * 4.5, 0.2, 1); if (q >= G.RULE.perfect) good(B.x, B.y - 200, "밸브 줄 딱!", true); m.finish(q, m.v > RULE.valve ? "밸브 줄보다 많이 부었어요" : "물이 조금 모자라요"); X.b.moka = { water: m.v }; }
    m.hint = function () { return X.held === bt ? "물통 위에서 들고 있으면 졸졸 부어져요. 초록 줄에서 놓아요" : m.v > 0.2 ? "더 부으려면 다시 끌어와요" : "물병을 끌어다 모카포트 물통에 부어요 (안전 밸브 줄까지)"; };
    m.under = function (c, t) {
      K.shadow(c, B.x, B.y, 150, 150, 0); A.put(c, "ck_moka_base", B.x, B.y);
      if (m.v > 0) { c.save(); c.globalAlpha = Math.min(0.85, 0.25 + 0.55 * m.v); oct(c, B.x, B.y, 125 * (0.94 + 0.06 * Math.min(1, m.v)), WATER + "1)"); c.restore(); c.save(); c.globalAlpha = 0.5; c.beginPath(); c.arc(B.x - 30, B.y - 30, 50 + 10 * Math.sin(t * 5), 3.6, 4.6); c.lineWidth = lw(1.4); c.strokeStyle = "#fff"; c.stroke(); c.restore(); }
      if (m.v < RULE.valve) { U.ell(c, B.x + 112, B.y, 12, 12, "rgba(255,240,170,." + (5 + Math.round(4 * Math.sin(t * 6))) + ")"); }      // 밸브가 반짝: 여기까지 부어요
      gauge(c, B.x, B.y, 196, m.v, t);
    };
    m.over = function (c, t) { if (m.pour > 0.2) { var sx = bt.x - 70, sy = bt.y - 150; c.save(); c.globalAlpha = m.pour; U.line(c, [[sx, sy], [lerp(sx, B.x, 0.6), lerp(sy, B.y, 0.4) - 20], [B.x + 10, B.y]], 18 * m.pour, "rgba(170,225,250,.9)"); c.restore(); } else if (!X.held) K.guide(c, bt.x, bt.y, B.x + 40, B.y - 60, t); };
  };

  // ② 커피 담기: 깡통에서 숟가락으로 떠 깔때기에 소복이 → 손가락으로 쓱쓱 평평하게 (꾹 누르면 안 돼요)
  S.mokaGrind = function (m, o, X) {
    var p = P(), B = p.base; m.zone = "all"; m.board = 0; m.plate = 0; m.fill = 0; m.mounds = []; m.spill = 0; m.tamp = 0; m.look = function () { K.look(K.gx - 20, 640, 1.08); };
    var sp = E.item(X, { id: "spoon", x: p.spoon.x, y: p.spoon.y, r: 90, box: [50, 150], draw: function (c, x, y, l) { K.shadow(c, x, y, 40, 120, l); y -= l * 26; c.save(); c.translate(x, y); c.rotate(0.3); A.put(c, "ck_spoon", 0, 0); if (sp.full) K.round(c, 0, -118, 36, COF, lw(0.6)); c.restore(); },
      to: function (z) { if (!sp.full) { if (hyp(z.x - p.can.x, z.y - p.can.y) < 130) { sp.full = true; sfx("scrape", 0.7); K.word("듬뿍", p.can.x, p.can.y - 140, "#fff", 0.7); } return false; }
        if (hyp(z.x - B.x, z.y - B.y) > 150) return false; sp.full = false; m.fill += RULE.scoop; m.mounds.push({ x: clamp(z.x - B.x, -60, 60), y: clamp(z.y - B.y - 110, -60, 60), h: 1 }); sfx("put"); K.hit(0.2, 0.02); K.burst(B.x, B.y, 6, ["#7a4a2c", "#a06a42"], 0.5, { g: 0 });
        if (m.fill > 1.12) { m.spill++; m.fill = 1.08; K.word("넘쳤어요", B.x, B.y - 170, "#ffd0c8", 0.7); sfx("miss"); } return false; } });
    m.press = function (p2) { if (hyp(p2.x - sp.x, p2.y - sp.y) < 150 || m.fill < 0.6 || hyp(p2.x - B.x, p2.y - B.y) > 150) return; m.lp = p2; m.hold = 0; m.moved = 0; return true; };
    m.move = function (p2) { if (!m.lp) return; var d = hyp(p2.x - m.lp.x, p2.y - m.lp.y); m.moved += d; m.mounds.forEach(function (q) { var dd = hyp(B.x + q.x - p2.x, B.y + q.y - p2.y); if (dd < 110) q.h = Math.max(0, q.h - d / 520 * (1 - dd / 140)); }); if (d > 4) { m.sw = (m.sw || 0) + d; if (m.sw > 160) { m.sw = 0; sfx("scrape", 0.5); } } m.lp = p2; };
    m.up = function () { m.lp = null; };
    m.update = function (dt) {
      if (m.lp) { m.hold += dt; if (m.hold > 0.7 && m.moved < 20 && !m.tw) { m.tw = 1; m.tamp++; K.word("꾹 누르면 커피가 안 나와요", B.x, B.y - 190, "#ffd0c8", 0.7); sfx("miss"); K.buzz(14); } }
      var bump = m.mounds.reduce(function (a, q) { return Math.max(a, q.h); }, 0);
      if (m.fill >= 0.9 && bump < 0.16 && !m.lp && !X.held) { var q = clamp(1 - Math.max(0, Math.abs(m.fill - 1.04) - 0.06) * 3 - m.spill * 0.2 - m.tamp * 0.25, 0.2, 1); if (q >= G.RULE.perfect) good(B.x, B.y - 200, "소복하고 평평하게!", true); m.finish(q, m.tamp ? "꾹 눌러 담았어요" : m.spill ? "넘치게 담았어요" : "양이 조금 어긋났어요"); X.b.moka.grind = m.fill; }
    };
    m.hint = function () { return m.fill < 0.9 ? (sp.full ? "깔때기에 쏟아요 (" + Math.round(m.fill / RULE.scoop) + " / 4숟가락)" : "숟가락으로 깡통에서 커피를 떠요 (" + Math.round(m.fill / RULE.scoop) + " / 4숟가락)") : "손가락으로 쓱쓱 평평하게 (꾹 누르지 말고)"; };
    m.under = function (c, t) {
      K.shadow(c, p.can.x, p.can.y, 110, 110, 0); A.put(c, "ck_coffee_can", p.can.x, p.can.y);
      K.shadow(c, B.x, B.y, 150, 150, 0); A.put(c, "ck_moka_base", B.x, B.y); A.put(c, "ck_moka_basket", B.x + 12, B.y);
      if (m.fill > 0) { var r = 106 * Math.min(1, 0.55 + 0.45 * m.fill); K.round(c, B.x, B.y, r, COF, lw(0.6)); for (var i = 0; i < 26; i++) { var a = i * 2.4, d = Math.sqrt((i + 0.5) / 26) * r * 0.9; U.ell(c, B.x + Math.cos(a) * d, B.y + Math.sin(a) * d, 4, 3, i % 3 ? "#3e2417" : "#7a4a2c"); }
        m.mounds.forEach(function (q) { if (q.h > 0.02) { var R0 = 26 + 34 * q.h; U.ell(c, B.x + q.x + 6, B.y + q.y + 8, R0, R0 * 0.9, "rgba(40,20,12,." + Math.round(3 * q.h) + ")"); U.ell(c, B.x + q.x, B.y + q.y, R0, R0 * 0.92, "#5e3624"); U.ell(c, B.x + q.x - R0 * 0.25, B.y + q.y - R0 * 0.3, R0 * 0.5, R0 * 0.4, "rgba(150,95,60,.55)"); } }); }
    };
    m.over = function (c, t) { if (!X.held && m.fill < 0.9) K.guide(c, sp.x, sp.y, sp.full ? B.x : p.can.x, sp.full ? B.y : p.can.y, t); else if (X.held && sp.full) K.target(c, B.x, B.y, 130, t); if (m.fill >= 0.9 && !m.lp) K.arrow(c, B.x - 60, B.y + 40, 1, 0, t); };
  };

  // ③ 끓이기: 버너에 올리고 불을 켜면 가운데 굴뚝에서 커피가 솟아요. 푸쉬쉬 끓어오를 때 끌어 내려요
  S.mokaBrew = function (m, o, X) {
    var p = P(), Sx = K.S.x, Sy = K.S.y; m.zone = "stove"; m.board = 0; m.plate = 0; m.hot = true; m.flame = 1; m.h = 0; m.c = 0; m.ts = 0; m.look = function () { K.look(K.W / 2 - 120, 620, 1.0); };
    var pot = E.item(X, { id: "moka", x: Sx, y: Sy, r: 190, box: [180, 170], draw: function (c, x, y, l, t) { draw(c, x, y, l, t); }, to: function (z) { if (hyp(z.x - Sx, z.y - Sy) < 230 || m.h < 0.2) return false; pot.hx = z.x; pot.hy = z.y; off(); return true; } });
    pot.hx = Sx; pot.hy = Sy;
    function off() {
      if (m.done) return; var q, why; if (m.c < RULE.sputter) { q = clamp(0.25 + m.c * 0.55, 0.2, 0.75); why = "너무 일찍 내려서 커피가 덜 나왔어요"; } else { q = clamp(1 - Math.max(0, m.ts - 0.5) * 0.35, 0.2, 1); why = "늦게 내려서 쓴맛이 났어요"; }
      if (q >= G.RULE.perfect) good(pot.hx, pot.hy - 230, "향이 딱 좋아요!", true); else sfx("put"); GB.sfx.bed(null); X.b.moka.cup = Math.max(0.35, Math.min(1, m.c)); m.hot = false; m.finish(q, why);
    }
    m.update = function (dt) {
      var on = hyp(pot.x - Sx, pot.y - Sy) < 60 && X.held !== pot; X.fire = on && !m.done ? Math.min(1, (X.fire || 0) + dt * 3) : Math.max(0, (X.fire || 0) - dt * 3);      // 그릇(vessel)이 없어서 불은 여기서
      if (on) { if (m.h < 1) m.h = Math.min(1, m.h + dt / RULE.heat); else if (m.c < 1) { m.c = Math.min(1, m.c + dt / RULE.rise); if (Math.random() < dt * 3) sfx("blup", 0.5); } else m.ts += dt; }
      GB.sfx.bed(on && m.h >= 1 ? (m.c < RULE.sputter ? "bed_boil1" : "bed_boil3") : null);
      if (m.c >= RULE.sputter && !m.sp) { m.sp = 1; K.word("푸쉬쉬! 지금 내려요", Sx, Sy - 250, "#ffe08a", 0.95); sfx("timer"); K.buzz(10); }
      if (m.c >= RULE.sputter && Math.random() < dt * (3 + m.ts * 3)) E.smoke(X, pot.x + rnd(-60, 60), pot.y + rnd(-60, 40));
      if (m.ts > RULE.late && !m.lw) { m.lw = 1; K.word("타는 냄새가 나요!", Sx, Sy - 210, "#ffd0c8", 0.8); sfx("miss"); }
      if (m.ts > RULE.late + 3.5) off();      // 너무 오래 두면 저절로 내려요(쓴맛)
    };
    function draw(c, x, y, l, t) {
      var Z = 1.2; K.shadow(c, x, y, 170 * Z, 160 * Z, l); y -= l * 26; A.put(c, "ck_moka_top", x, y, { s: Z });
      if (m.c > 0) { c.save(); c.globalAlpha = Math.min(0.95, 0.35 + 0.6 * m.c); oct(c, x, y, (118 + 10 * Math.min(1, m.c)) * Z, COF); c.restore(); if (m.c > 0.2) { c.save(); c.globalAlpha = 0.6; c.beginPath(); c.arc(x, y, (70 + 30 * m.c) * Z, 0, TAU); c.lineWidth = 10; c.strokeStyle = CREMA; c.stroke(); c.restore(); } }
      if (m.h >= 1 && m.c < 1 && X.held !== pot) for (var i = 0; i < 6; i++) { var a = t * 7 + i * 1.05, d = 22 + 18 * ((t * 3 + i * 0.37) % 1); U.ell(c, x + Math.cos(a) * d, y + Math.sin(a) * d, 9, 9, m.c > RULE.sputter ? "#e8c49a" : "#6a3e28"); }
      U.ell(c, x, y, 14, 14, "#2c1a12");
    }
    m.hint = function () { return m.h < 1 ? "물이 데워지기를 기다려요" : m.c < RULE.sputter ? "커피가 솟아올라요… 푸쉬쉬 소리를 기다려요" : "지금! 모카포트를 버너에서 끌어 내려요"; };
    m.dial = function (c, t) { if (X.held === pot || m.done) return; var v = m.h < 1 ? m.h * 0.3 : 0.3 + 0.7 * m.c; K.dial(c, Sx, Sy, 292, v, 0.3 + 0.7 * RULE.sputter, 1, m.c >= RULE.sputter, t); };
    m.over = function (c, t) { if (m.c >= RULE.sputter && X.held !== pot) K.guide(c, pot.x, pot.y, K.gx - 80, 640, t); };
  };

  // ④ 나눠 담기: 모카포트를 머그 위로 끌어와 들고 있으면 졸졸. 모두 똑같이
  S.mokaShare = function (m, o, X) {
    var n = (K.camp && K.camp.n) || 3, cup = (X.b.moka && X.b.moka.cup) || 1, mugs = [], i, sc = 1.15; m.zone = "all"; m.board = 0; m.plate = 0; m.left = cup; m.look = function () { K.look(K.gx - 20, 640, 1.08); };
    for (i = 0; i < n; i++) mugs.push({ x: K.gx - 40 + (i - (n - 1) / 2) * 230, y: 790, v: 0 });
    var pot = E.item(X, { id: "moka", x: K.gx - 40, y: 470, r: 190, box: [180, 170], draw: function (c, x, y, l) { K.shadow(c, x, y, 170, 160, l); y -= l * 30; c.save(); c.translate(x, y); if (m.at) c.rotate(-0.35); A.put(c, "ck_moka_top", 0, 0); if (m.left > 0.02) { c.globalAlpha = 0.9; oct(c, 0, 0, 125 * (0.55 + 0.45 * m.left / cup), COF); } c.restore(); }, to: function () { return false; } });
    m.update = function (dt) {
      m.at = null; if (X.held === pot && m.left > 0) { var q = mugs.filter(function (u) { return hyp(pot.x - u.x - 40, pot.y - u.y + 150) < 150; })[0]; if (q) { m.at = q; var d = Math.min(m.left, dt * RULE.share); q.v += d; m.left -= d; m.acc = (m.acc || 0) + dt; if (m.acc > 0.5) { m.acc = 0; sfx("pour", 0.45); } } }
      if (m.left <= 0.001 && X.held !== pot && !m.done) { var each = cup / n, hi = Math.max.apply(null, mugs.map(function (u) { return u.v; })), lo = Math.min.apply(null, mugs.map(function (u) { return u.v; })), q2 = clamp(1 - (hi - lo) / each * 1.3, 0.2, 1);
        if (q2 >= G.RULE.perfect) good(K.gx - 40, 600, "똑같이 나눴어요!", true); X.b.moka.mugs = mugs.map(function (u) { return u.v / cup; }); m.finish(q2, "잔마다 양이 달라요"); }
    };
    m.hint = function () { return m.left > 0.001 ? (X.held === pot ? "머그 위에서 들고 있으면 따라져요. " + n + "잔 똑같이" : "모카포트를 끌어 머그에 따라요 (" + n + "잔 똑같이)") : "다 따랐어요! 손을 놓아요"; };
    m.under = function (c, t) { var each = cup / n; mugs.forEach(function (u) { K.shadow(c, u.x, u.y, 90 * sc, 80 * sc, 0); A.put(c, "ck_enamel_mug", u.x, u.y, { s: sc }); var f = Math.min(1.25, u.v / each); if (f > 0.02) { K.round(c, u.x, u.y, 58 * sc * (0.7 + 0.3 * Math.min(1, f)), COF, 0); c.save(); c.globalAlpha = 0.75; c.beginPath(); c.arc(u.x, u.y, 40 * sc * Math.min(1, f), 0, TAU); c.lineWidth = 6; c.strokeStyle = CREMA; c.stroke(); c.restore(); } K.bar(c, u.x, u.y + 112, 150, Math.min(1, f / 1.25), 0.92 / 1.25, 1.08 / 1.25); }); };
    m.over = function (c, t) { if (m.at) { var sx = pot.x - 120, sy = pot.y + 20; U.line(c, [[sx, sy], [m.at.x, m.at.y]], 12, "rgba(90,50,32,.92)"); } else if (!X.held && m.left > 0.001) K.guide(c, pot.x, pot.y, mugs[0].x, mugs[0].y, t); };
  };

  // 차례는 가게 요리 목록(dishes)에 안 넣고 steps 에서만 알려 줘요 (요리를 다 도는 시험들이 커피는 건너뛰게)
  var CO = [["mokaWater", "물 따르기", {}], ["mokaGrind", "커피 담기", {}], ["mokaBrew", "끓이기", {}], ["mokaShare", "컵에 나눠 담기", {}]], R = GB.cookRecipes, old = R.steps;
  R.steps = function (id) { return id === "camp_coffee" ? CO.map(function (x) { return { kind: x[0], name: x[1], opt: x[2] }; }) : old(id); };
  // 다 만든 화면에 머그를 줄지어 그려요 (요리 그림 대신)
  GB.campMugs = function (c, b, n, t) { var L = (b.moka && b.moka.mugs) || [], k; for (k = 0; k < n; k++) { var x = (k - (n - 1) / 2) * 250; A.put(c, "ck_enamel_mug", x, 0, { s: 1.3 }); K.round(c, x, 0, 70 * Math.min(1, 0.7 + 0.3 * (L[k] == null ? 1 : L[k] * n)), COF, 0); c.save(); c.globalAlpha = 0.7; c.beginPath(); c.arc(x, 0, 44, 0, TAU); c.lineWidth = 8; c.strokeStyle = CREMA; c.stroke(); c.restore(); U.ell(c, x - 16 + Math.sin(t * 2 + k) * 6, -110 - ((t * 40 + k * 30) % 60), 14, 14, "rgba(255,255,255,.35)"); } };
  GB.mokaRule = RULE;
})();
