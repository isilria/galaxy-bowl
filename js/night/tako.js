/* 0.9.5 심야 문어 안주 (사용자 01-02 "문어 생겼으니 심야영업에 타코야끼랑 타코와사비", 시안 그대로)
   - 타코야끼(kind "tako"): 반죽 붓고 문어 쏙 → 노릇해진 알만 꼬챙이로 톡 굴리기 → 소스 지그재그와 가다랑어포
   - 타코와사비(kind "tawa"): 박자에 맞춰 탁탁 잘게 썰기 → 이끼 고추냉이 알맞게 짜서 빙빙 버무리기
   - 문어 꼬치는 있던 꼬치 굽기(grill.js)에 문어 조각만 더했어요 (PIECE.octo)
   그림은 조리대 위 탑뷰를 코드로 그려요(0.9.4 steps3.js 와 같은 방식). 판정 숫자(빠르기, 칸, 시간)는 모두 우리가 정한 것 */
(function () {
  var N = GB.night, S = N.steps, D = N.data, K = GB.cookKit, U = GB.sart, lw = K.lw, clamp = K.clamp, lerp = K.lerp, hyp = K.hyp, rnd = K.rnd, TAU = Math.PI * 2, INK = K.INK || "#43281a";
  function sfx(n, v) { GB.sfx.play(n, v); }
  function px(n) { return n / K.k; }
  function avg(a) { return a.length ? a.reduce(function (s, v) { return s + v; }, 0) / a.length : 0.6; }

  // ── 자료: 새 메뉴 둘과 문어 꼬치 ──
  D.PIECE.octo = { n: "문어", id: "sk_octo", w: 96, s: 1 };
  var SNACK = [
    { id: "tk_tako", kind: "tako", name: "배관 문어 타코야끼", like: "terran", price: 56, card: [["반죽 붓기", "9칸"], ["문어", "한 조각씩"], ["굴리기", "노릇하면 톡"]] },
    { id: "tk_wasabi", kind: "tawa", name: "타코와사비", like: "krag", price: 48, card: [["문어 다리", "잘게 탁탁"], ["이끼 고추냉이", "초록 칸만큼"], ["버무리기", "빙빙 세 바퀴"]] },
  ];
  D.SNACK = SNACK; SNACK.forEach(function (q) { D.ALL[q.id] = q; });
  var SK = { id: "sk_octo", kind: "skewer", name: "문어 꼬치", on: ["octo", "leek", "octo"], sauce: "salt", like: "krag", price: 56 }; D.SKEW.push(SK); D.ALL[SK.id] = SK;
  N.anju = function (k) { return k === "skewer" || k === "tako" || k === "tawa"; };      // 먹는 안주 (칵테일·음료가 아닌 것)

  // 본편 요리표 (js/night/menu.js 와 같은 모양, 심야영업에만)
  (function () {
    var DD = GB.data, I = DD.ING, S2 = 2;
    function add(kind, id, name, need, price, taste, unlock, time, st) { var cost = Object.keys(need).reduce(function (a, k) { return a + I[k].price * need[k]; }, 0), d = { id: id, name: name, tier: 2, need: need, st: st, cook: "any", cost: cost, price: price, taste: { terran: taste[0], krag: taste[1], lumina: taste[2], maren: taste[3], vespa: taste[4] }, unlock: unlock, time: time, kit: "night", kind: kind, late: true, v095: true }; if (!DD.DISH[id]) { DD.DISHES.push(d); DD.DISH[id] = d; } return d; }
    add("tako", "tk_tako", "배관 문어 타코야끼", { ing_pipe_octo: 1, ing_float_egg: 1, ing_star_rice: 1 }, 56, [2, 1, 1, 1, 1], { shop: S2, ing: "ing_pipe_octo" }, 14, "burner");
    add("tawa", "tk_wasabi", "타코와사비", { ing_pipe_octo: 1, ing_pipe_moss: 1 }, 48, [1, 2, 0, 2, 0], { shop: S2, ing: "ing_pipe_octo" }, 9, "bar");
    add("skewer", "sk_octo", "문어 꼬치", { ing_pipe_octo: 2 }, 56, [1, 2, 0, 1, 0], { shop: S2, ing: "ing_pipe_octo" }, 13, "burner");
  })();

  // ── 그림 ──
  // 문어 조각(꼬치·타코와사비): v 익은 정도 0~1.3
  function bit(c, x, y, s, v, rot) {
    c.save(); c.translate(x, y); c.rotate(rot || 0); c.scale(s, s); var col = K.mix("#f2876a", v > 1 ? "#8a3a2a" : "#d9603a", clamp(v / 1.1, 0, 1));
    c.beginPath(); c.moveTo(-40, 14); c.quadraticCurveTo(-44, -26, -4, -30); c.quadraticCurveTo(40, -30, 42, 4); c.quadraticCurveTo(30, 30, -10, 28); c.closePath(); c.lineWidth = 9; c.strokeStyle = INK; c.stroke(); c.fillStyle = col; c.fill();
    c.beginPath(); c.moveTo(-34, 14); c.quadraticCurveTo(0, 30, 36, 6); c.lineWidth = 14; c.strokeStyle = "rgba(255,225,205,.8)"; c.stroke();
    [[-20, 20], [2, 24], [22, 16]].forEach(function (q) { U.ell(c, q[0], q[1], 6, 5, "#ffe4d2", 2.5, INK); }); U.ell(c, -14, -14, 10, 6, "rgba(255,255,255,.45)"); c.restore();
  }
  N.octoBit = function (c, v, x, y, o) { o = o || {}; c.save(); if (o.a != null) c.globalAlpha *= o.a; bit(c, x, y, (o.s || 1) * 0.95, v, (o.rot || 0) + 0.2); c.restore(); };
  // 타코야끼 한 알: c 아랫면/윗면 익은 정도 [0~1.3, 0~1.3], up 0 = 처음 면(반죽)이 위, turn 굴리는 중 0~1
  function ball(c, x, y, r, b) {
    var f = b.turn || 0, shown = b.c[b.up] || 0, raw = b.fill || 0;
    if (b.n === 0 && raw < 0.02) return; var k = clamp(shown / 0.9, 0, 1), col = shown > 1.05 ? K.mix("#c8742a", "#5a2a1a", clamp((shown - 1.05) / 0.3, 0, 1)) : K.mix("#fff2c8", "#e89a3a", k);
    c.save(); c.translate(x, y); if (f) c.scale(1, 0.7 + 0.3 * Math.abs(Math.cos(f * Math.PI)));
    if (!b.n) { U.ell(c, 0, 0, r * 0.98 * clamp(raw, 0.3, 1.15), r * 0.98 * clamp(raw, 0.3, 1.15), K.mix("#fff6d8", "#f4d28a", k), lw(0.9), INK); if (raw > 1.02) { U.ell(c, r * 0.9, r * 0.5, r * 0.34, r * 0.22, "#fff2c8", lw(0.6), INK); } if (b.octo) { bit(c, 0, -2, r / 70, 0.4, b.rot); } c.restore(); return; }
    U.ell(c, 0, 0, r, r, col, lw(1.1), INK); U.ell(c, -r * 0.34, -r * 0.38, r * 0.34, r * 0.22, "rgba(255,255,255,.45)");
    if (shown < 0.5 && b.octo && !b.up && f < 0.5) bit(c, 0, 4, r / 80, 0.5, b.rot); c.restore();
  }
  function pan(c, P, lit, t) {
    K.shade(c, P.x, P.y + 20, P.w + 60, P.h + 50, 0.32); U.box(c, P.x - P.w / 2 - 30, P.y - P.h / 2 - 30, P.w + 60, P.h + 60, 40, "#4a4a56", lw(1.6), INK); U.box(c, P.x - P.w / 2 - 18, P.y - P.h / 2 - 18, P.w + 36, P.h + 36, 30, "#34343e");
    U.box(c, P.x + P.w / 2 + 24, P.y - 30, 150, 60, 24, "#6a4a3a", lw(1.2), INK); if (lit) U.glow(c, P.x, P.y, P.w, "255,120,40", 0.18 + 0.04 * Math.sin(t * 9));
    P.cells.forEach(function (q) { U.ell(c, q.x, q.y, P.r + 10, P.r + 10, "#22222a", lw(0.8), INK); U.ell(c, q.x, q.y + 4, P.r + 2, P.r, "#1a1a20"); });
  }
  function boat(c, x, y, s) { c.save(); c.translate(x, y); c.scale(s, s); U.box(c, -230, -90, 460, 180, 60, "#e8cf9a", lw(1.4), INK); U.box(c, -205, -68, 410, 136, 46, "#d8b87a"); for (var i = 0; i < 6; i++) U.line(c, [[-190 + i * 76, -64], [-200 + i * 76, 64]], lw(0.4), "rgba(120,80,40,.35)"); c.restore(); }
  function room(c, t) { K.busy = true; K.floor(c, t); c.fillStyle = "rgba(38,18,66,.34)"; c.fillRect(-80, -K.top - 80, K.W + 160, 1160 + K.top * 2); U.glow(c, K.gx, 120, 520, "255,200,120", 0.35); }
  function grid(cx, cy, gap, r) { var a = []; for (var j = 0; j < 3; j++) for (var i = 0; i < 3; i++) a.push({ x: cx + (i - 1) * gap, y: cy + (j - 1) * gap }); return { x: cx, y: cy, w: gap * 3, h: gap * 3, r: r, cells: a }; }
  // 다 만든 접시 (마무리 화면, 연습판 그림)
  function plated(c, kind, X, t) {
    if (kind === "tako") { boat(c, 0, 0, 1); (X.balls || [0, 1, 2, 3, 4, 5, 6, 7]).slice(0, 8).forEach(function (b, i) { var x = -150 + (i % 4) * 100, y = -30 + Math.floor(i / 4) * 64, q = typeof b === "object" ? b : { n: 2, c: [0.85, 0.85], up: 0 }; ball(c, x, y, 44, { n: 2, c: q.c, up: 0 }); }); sauceMarks(c, X.sauce || 1, t); flakes(c, X.flk || 1, t); return; }
    U.ell(c, 0, 20, 190, 120, "#2f3a52", lw(1.4), INK); U.ell(c, 0, 12, 160, 96, "#f4f0e8"); U.ell(c, 0, 14, 120, 66, "rgba(120,200,110," + (0.35 + 0.4 * (X.green || 0.6)) + ")");
    for (var i = 0; i < 14; i++) bit(c, -90 + (i % 5) * 45 + (i % 2) * 10, -20 + Math.floor(i / 5) * 34, 0.42, 0.2, i * 0.8);
    for (var j = 0; j < 10; j++) U.ell(c, -100 + (j * 37) % 200, -30 + (j * 23) % 70, 7, 5, "#8bd06a");
    U.ell(c, 110, -40, 26, 18, "#7cc255", lw(0.8), INK);
  }
  function sauceMarks(c, v, t) { if (v <= 0) return; c.save(); c.globalAlpha = clamp(v, 0, 1); c.beginPath(); for (var i = 0; i <= 40; i++) { var q = i / 40; c.lineTo(-200 + q * 400, -40 + (i % 2 ? 30 : -30) + Math.floor(q * 2) * 60); } c.lineWidth = 16; c.strokeStyle = "#6a2a12"; c.lineJoin = "round"; c.stroke(); c.beginPath(); for (i = 0; i <= 40; i++) { q = i / 40; c.lineTo(-200 + q * 400, -28 + (i % 2 ? 22 : -22) + Math.floor(q * 2) * 60); } c.lineWidth = 6; c.strokeStyle = "#fff6e0"; c.stroke(); c.restore(); }
  function flakes(c, v, t) { for (var i = 0; i < Math.round(18 * clamp(v, 0, 1)); i++) { c.save(); c.translate(-180 + (i * 53) % 360, -60 + (i * 29) % 120); c.rotate(Math.sin(t * 6 + i) * 0.5); U.box(c, -12, -6, 24, 12, 4, "#e8a87a", lw(0.5), INK); c.restore(); } }
  N.snackPlate = function (c, d, X, t) { plated(c, d.kind, X || {}, t || 0); };

  // ═══ 타코야끼 1. 반죽 붓기 + 문어 쏙: 구멍을 꾹 누르는 동안 반죽이 차요. 초록 칸(가득)에서 손을 떼요 → 문어 그릇에서 톡, 구멍에 톡 ═══
  S.batter = function (m, o, X) {
    var P = X.pan = grid(K.gx - 60, 620, 188, 72), hole = -1, st = "pour", LO = 0.86, HI = 1.04; X.balls = P.cells.map(function (q, i) { return { fill: 0, octo: false, c: [0, 0], up: 0, n: 0, rot: i * 0.9 }; }); m.qs = []; m.look = function () { K.look(K.W / 2, 580, 1.04); };
    var BOWL = { x: Math.min(K.W - 150, P.x + P.w / 2 + 250), y: 500 }, JUG = { x: Math.min(K.W - 150, P.x + P.w / 2 + 250), y: 800 };
    function at(p) { for (var i = 0; i < P.cells.length; i++) if (hyp(p.x - P.cells[i].x, p.y - P.cells[i].y) < P.r + 22) return i; return -1; }
    m.press = function (p) {
      var i = at(p);
      if (st === "pour") { if (i >= 0 && !X.balls[i].fill) { hole = i; sfx("pour", 0.7); K.buzz(6); } return; }
      if (hyp(p.x - BOWL.x, p.y - BOWL.y) < 110) { m.hand = true; sfx("tap"); return; }
      if (i >= 0 && !X.balls[i].octo) drop(i);
    };
    m.move = function (p) { m.hp = p; }; m.up = function (p) { if (st === "pour" && hole >= 0) { var b = X.balls[hole], f = b.fill, ok = f >= LO && f <= HI; m.qs.push(ok ? 1 : f < LO ? clamp(1 - (LO - f) * 2.5, 0.3, 1) : clamp(1 - (f - HI) * 3, 0.3, 1)); K.word(ok ? "딱 좋아요!" : f < LO ? "조금 모자라요" : "넘쳤어요", P.cells[hole].x, P.cells[hole].y - 90, ok ? "#ffd95a" : "#fff", 0.75); if (ok) sfx("good", 0.6); hole = -1; if (X.balls.every(function (b) { return b.fill > 0; })) { st = "octo"; sfx("whoosh"); } return; } if (st === "octo" && m.hand && p) { var i = at(p); if (i >= 0) drop(i); } m.hand = false; };
    function drop(i) { var b = X.balls[i]; if (b.octo) return; b.octo = true; sfx("plop", 0.8); K.hit(0.22, 0.02); K.word("쏙!", P.cells[i].x, P.cells[i].y - 80, "#fff", 0.6); if (X.balls.every(function (q) { return q.octo; })) { var q = avg(m.qs); N.good(P.x, 380, q > 0.85 ? "가지런히!" : "다 넣었어요", q > 0.85); m.finish(q); } }
    m.update = function (dt) { if (hole >= 0) { var b = X.balls[hole]; b.fill = Math.min(1.35, b.fill + dt * 0.62); if (b.fill > HI && !b.w) { b.w = 1; sfx("miss", 0.5); } } };
    m.hint = function () { if (st === "pour") return hole >= 0 ? "초록 칸에 오면 손을 떼요" : "구멍을 꾹 눌러 반죽을 부어요 (" + X.balls.filter(function (b) { return b.fill > 0; }).length + " / 9)"; return "문어를 구멍마다 톡톡 넣어요 (" + X.balls.filter(function (b) { return b.octo; }).length + " / 9)"; };
    m.draw = function (c, t) {
      room(c, t); pan(c, P, false, t); X.balls.forEach(function (b, i) { ball(c, P.cells[i].x, P.cells[i].y, P.r, b); });
      if (st === "pour") {
        K.shadow(c, JUG.x, JUG.y, 110, 80, 0); U.box(c, JUG.x - 60, JUG.y - 90, 120, 150, 30, "#fbfaff", lw(1.2), INK); U.box(c, JUG.x - 50, JUG.y - 40, 100, 90, 24, "#fff0c0");
        if (hole >= 0) { var q = P.cells[hole], b = X.balls[hole]; U.line(c, [[q.x + 40, q.y - 200], [q.x + 4, q.y - 10]], 16, "#fff0c0"); var bx = q.x, by = q.y - P.r - 60; U.box(c, bx - 90, by - 16, 180, 32, 14, "rgba(255,255,255,.22)", lw(0.9), INK); U.box(c, bx - 90 + 180 * LO / 1.35, by - 16, 180 * (HI - LO) / 1.35, 32, 10, "rgba(155,224,168,.85)"); U.box(c, bx - 90 + 180 * clamp(b.fill / 1.35, 0, 1) - 6, by - 26, 12, 52, 6, "#ffd95a", lw(0.8), INK); }
        else if (m.t > 1.2 && !X.balls[0].fill) K.target(c, P.cells[0].x, P.cells[0].y, P.r + 14, t);
      } else {
        K.shadow(c, BOWL.x, BOWL.y, 120, 110, 0); U.ell(c, BOWL.x, BOWL.y, 110, 90, "#3f5f9c", lw(1.3), INK); U.ell(c, BOWL.x, BOWL.y - 6, 90, 70, "#f4e6d8"); for (var j = 0; j < 7; j++) bit(c, BOWL.x - 50 + (j % 4) * 34, BOWL.y - 20 + Math.floor(j / 4) * 34, 0.5, 0.35, j);
        var left = X.balls.filter(function (b) { return !b.octo; }).length; if (left) K.text(c, "문어 " + left, BOWL.x, BOWL.y + 120, Math.max(30, px(16)), "#fff", 1);
        if (m.hand && m.hp) bit(c, m.hp.x, m.hp.y - 20, 0.6, 0.35, 0.3);
      }
    };
  };

  // ═══ 타코야끼 2. 굴리기: 아랫면이 노릇해지면(둘레 고리가 초록) 꼬챙이로 톡 → 반 바퀴. 두 면 다 노릇하면 끝. 타면 감점 ═══
  S.roll = function (m, o, X) {
    var P = X.pan, ZA = 0.62, ZB = 1.05, q0 = []; m.look = function () { K.look(K.W / 2, 580, 1.04); }; X.heat = 0.5;
    X.balls.forEach(function (b, i) { b.n = 1; b.up = 0; b.c = [0, 0]; b.turn = 0; b.delay = (i % 3) * 0.6 + Math.floor(i / 3) * 0.35; b.done = false; });
    function at(p) { for (var i = 0; i < P.cells.length; i++) if (hyp(p.x - P.cells[i].x, p.y - P.cells[i].y) < P.r + 24) return i; return -1; }
    m.press = function (p) { var i = at(p); if (i < 0) return; var b = X.balls[i]; if (b.done || b.turn) return; var dn = 1 - b.up, v = b.c[dn]; m.pick = { x: P.cells[i].x, y: P.cells[i].y, t: 0.25 };
      if (v < 0.25) { K.word("아직 하얘요", P.cells[i].x, P.cells[i].y - 80, "#fff", 0.7); sfx("tap"); return; }
      b.turn = 0.001; b.up = dn; b.n++; sfx("turn"); K.hit(0.2, 0.02); var ok = v >= ZA && v <= ZB; K.word(ok ? "데굴!" : v > ZB ? "앗, 탔어요" : "조금 일러요", P.cells[i].x, P.cells[i].y - 80, ok ? "#ffd95a" : "#fff", 0.75);
      if (b.n >= 3) { b.done = true; var s = function (z) { return z >= ZA - 0.03 && z <= ZB + 0.02 ? 1 : z < ZA ? clamp(1 - (ZA - z) * 2.2, 0.2, 1) : clamp(1 - (z - ZB) * 2.2, 0.2, 1); }; q0.push(s(b.c[0]) * 0.5 + s(b.c[1]) * 0.5); sfx("pop", 0.6); if (q0.length >= 9) { m.endAt = m.t + 0.6; } } };
    m.update = function (dt) {
      X.heat = lerp(X.heat, 1, K.ease(0.2, dt)); var on = 0;
      X.balls.forEach(function (b) { if (b.delay > 0) { b.delay -= dt; return; } if (b.turn) { b.turn += dt * 3.4; if (b.turn >= 1) b.turn = 0; return; } if (b.done) return; on++; var dn = 1 - b.up; b.c[dn] += dt * 0.16 * (b.c[dn] > ZA ? 0.75 : 1); if (b.c[dn] > ZB && !b["w" + dn]) { b["w" + dn] = 1; sfx("miss", 0.6); } });
      GB.sfx.bed(on ? "bed_grill1" : null); if (m.pick) { m.pick.t -= dt; if (m.pick.t <= 0) m.pick = null; }
      if (m.endAt && m.t > m.endAt) { var v = avg(q0); X.rollQ = v; N.good(P.x, 380, v > 0.85 ? "동글동글 노릇노릇!" : "다 구웠어요", v > 0.85); m.finish(v); }
    };
    m.hint = function () { var n = X.balls.filter(function (b) { return b.done; }).length; if (X.balls.some(function (b) { return !b.done && !b.turn && b.c[1 - b.up] >= ZA; })) return "고리가 초록이 된 알을 톡! 반 바퀴 굴려요 (" + n + " / 9)"; return "지글지글… 둘레 고리가 초록이 되면 톡 (" + n + " / 9)"; };
    m.draw = function (c, t) {
      room(c, t); pan(c, P, true, t);
      X.balls.forEach(function (b, i) { var q = P.cells[i]; ball(c, q.x, q.y, P.r, b); if (b.done || b.delay > 0) return; var v = b.c[1 - b.up], R = P.r + 14, ok = v >= ZA && v <= ZB; c.beginPath(); c.arc(q.x, q.y, R, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(v / 1.25, 0, 1)); c.lineWidth = 10; c.strokeStyle = ok ? "#7fe08a" : v > ZB ? "#ff6a4a" : "rgba(255,243,220,.7)"; c.lineCap = "round"; c.stroke(); if (ok) K.star(c, q.x + R, q.y - R, 14 + 3 * Math.sin(t * 9), "#ffd95a", 2); if (Math.random() < 0.02) X.smoke.push({ x: q.x + rnd(-30, 30), y: q.y, t: 1, d: v > ZB }); });
      if (m.pick) { U.line(c, [[m.pick.x + 30, m.pick.y - 10], [m.pick.x + 160, m.pick.y - 190]], lw(1.6), "#e8d2a0"); }
      N.smoke(c, X);
    };
  };

  // ═══ 타코야끼 3. 마무리: 배 접시 위로 소스를 지그재그로 쓱쓱 → 가다랑어포를 톡톡 (춤추듯 살랑) ═══
  S.topping = function (m, o, X) {
    var B = { x: K.gx - 20, y: 640 }, st = "sauce", cov = [], n = 0; X.sauce = 0; X.flk = 0; for (var i = 0; i < 8; i++) cov.push(0); m.look = function () { K.look(K.W / 2, 580, 1.04); };
    function spot(i) { return { x: B.x - 225 + (i % 4) * 150, y: B.y - 62 + Math.floor(i / 4) * 124 }; }
    m.press = function (p) { if (st === "sauce") { m.hold = true; m.lp = p; rub(p, 20); } else { if (Math.abs(p.x - B.x) < 380 && Math.abs(p.y - B.y) < 180) { n++; X.flk = Math.min(1, n / 6); sfx("sprinkle"); K.burst(p.x, p.y - 20, 5, ["#e8a87a", "#f8d0a8"], 0.5, { g: 0.3 }); if (n >= 6) { var q = clamp(avg(cov) * 0.9 + 0.12 - Math.max(0, m.t - 16) * 0.02, 0.4, 1); N.good(B.x, 380, q > 0.85 ? "가다랑어포가 춤춰요!" : "완성!", q > 0.85); m.finish(q); } } } };
    m.move = function (p) { if (!m.hold || st !== "sauce") return; var d = hyp(p.x - m.lp.x, p.y - m.lp.y); rub(p, d); m.lp = p; m.f = p; };
    m.up = function () { m.hold = false; };
    function rub(p, d) { for (var i = 0; i < 8; i++) { var q = spot(i); if (hyp(p.x - q.x, p.y - q.y) < 84 && cov[i] < 1) { var b = cov[i]; cov[i] = Math.min(1, b + d / 110); if (b < 1 && cov[i] >= 1) { sfx("pop", 0.5); K.burst(q.x, q.y, 3, "#a84a1a", 0.35, { g: 0 }); } } } m.mv = (m.mv || 0) + d; if (m.mv > 90) { m.mv = 0; sfx("brush"); K.buzz(4); } X.sauce = avg(cov); if (X.sauce > 0.97) { st = "flake"; sfx("whoosh"); } }
    m.update = function (dt) { if (st === "sauce") { m.idle = m.hold ? 0 : (m.idle || 0) + dt; if (X.sauce > 0.82 && m.idle > 1) { st = "flake"; sfx("whoosh"); } } };
    m.hint = function () { return st === "sauce" ? "소스 병을 알 위로 쓱쓱 지그재그 (" + Math.round(X.sauce * 100) + "%)" : "가다랑어포를 톡톡 뿌려요 (" + n + " / 6)"; };
    m.draw = function (c, t) {
      room(c, t); K.shade(c, B.x, B.y + 40, 720, 300, 0.3); c.save(); c.translate(B.x, B.y); boat(c, 0, 0, 1.5); X.balls.slice(0, 8).forEach(function (b, i) { var q = spot(i); ball(c, q.x - B.x, q.y - B.y, 58, { n: 2, c: b.c, up: 0 }); if (cov[i] > 0) { c.save(); c.globalAlpha = cov[i]; U.ell(c, q.x - B.x, q.y - B.y - 8, 50, 32, "#6a2a12"); U.line(c, [[q.x - B.x - 34, q.y - B.y - 10], [q.x - B.x + 34, q.y - B.y - 20]], 7, "#fff6e0"); c.restore(); } }); c.scale(1.5, 1.5); flakes(c, X.flk, t); c.restore();
      if (st === "sauce") { var p = m.hold ? m.f || m.lp : { x: B.x + Math.sin(t * 2.2) * 180, y: B.y - 60 + Math.cos(t * 2.2) * 30 }; U.box(c, p.x - 22, p.y - 170, 44, 120, 14, "#6a2a12", lw(1.1), INK); U.box(c, p.x - 10, p.y - 56, 20, 40, 8, "#fff6e0", lw(0.8), INK); }
      else if (m.t % 2 < 1.4) K.target(c, B.x, B.y, 120, t);
    };
  };

  // ═══ 타코와사비 1. 썰기: 박자 고리가 작아져 테두리에 닿을 때 톡. 열 번 탁탁 ═══
  S.dice = function (m, o, X) {
    var C = { x: K.gx - 20, y: 640 }, beat = 0.62, ph = 0, n = 0, qs = [], cuts = []; m.look = function () { K.look(K.W / 2, 580, 1.04); };
    m.press = function () { var e = Math.min(ph, beat - ph), ok = e < 0.09, q = ok ? 1 : e < 0.17 ? 0.7 : 0.4; qs.push(q); n++; cuts.push(q); sfx("chop"); K.hit(0.22, 0.02); K.word(ok ? "탁!" : e < 0.17 ? "탁" : "삐끗", C.x + 60, C.y - 190, ok ? "#ffd95a" : "#fff", 0.6); if (n >= 10) { var v = avg(qs); N.good(C.x, 380, v > 0.85 ? "고르게 잘게!" : "다 썰었어요", v > 0.85); m.finish(v); } };
    m.update = function (dt) { ph += dt; if (ph >= beat) { ph -= beat; sfx("tick", 0.35); } };
    m.hint = function () { return "고리가 테두리에 닿을 때 톡! 탁탁 잘게 썰어요 (" + n + " / 10)"; };
    m.draw = function (c, t) {
      room(c, t); K.shadow(c, C.x, C.y + 20, 420, 260, 0); U.box(c, C.x - 380, C.y - 200, 760, 400, 40, "#e3b98a", lw(1.6), INK); U.box(c, C.x - 360, C.y - 180, 720, 360, 30, "#edc79a");
      var left = 10 - n, L = 60 + left * 30; c.save(); c.translate(C.x - 180, C.y); c.beginPath(); c.moveTo(0, -36); c.quadraticCurveTo(L * 0.5, -46, L, -12); c.quadraticCurveTo(L + 20, 10, L, 24); c.quadraticCurveTo(L * 0.5, 40, 0, 36); c.closePath(); c.lineWidth = 9; c.strokeStyle = INK; c.stroke(); c.fillStyle = "#f2876a"; c.fill(); for (var k = 0; k < Math.floor(L / 40); k++) U.ell(c, 24 + k * 40, 26, 8, 6, "#ffe4d2", 2.5, INK); c.restore();
      cuts.forEach(function (q, i) { bit(c, C.x - 120 - (i % 5) * 46, C.y + 110 + Math.floor(i / 5) * 40, 0.42, 0.2, i); });
      var kx = C.x - 180 + L, k2 = clamp(1 - ph / beat, 0, 1); U.box(c, kx - 8, C.y - 220, 16, 170, 6, "#dfe8f5", lw(1), INK); U.box(c, kx - 18, C.y - 290, 36, 76, 12, "#6a4a3a", lw(1), INK);
      c.beginPath(); c.arc(C.x + 240, C.y - 60, 60, 0, TAU); c.lineWidth = 10; c.strokeStyle = "rgba(255,255,255,.8)"; c.stroke(); c.beginPath(); c.arc(C.x + 240, C.y - 60, 60 + 90 * k2, 0, TAU); c.lineWidth = 7; c.strokeStyle = "#ffd95a"; c.stroke();
    };
  };

  // ═══ 타코와사비 2. 버무리기: 이끼 고추냉이 튜브를 꾹 눌러 초록 칸만큼 짜요 → 그릇 둘레를 빙빙 세 바퀴 ═══
  S.wmix = function (m, o, X) {
    var C = { x: K.gx - 20, y: 660 }, st = "squeeze", amt = 0, LO = 0.42, HI = 0.62, lap = 0, last = null, acc = 0, q1 = 1; X.green = 0; m.look = function () { K.look(K.W / 2, 600, 1.04); };
    m.press = function (p) { if (st === "squeeze") { m.hold = true; sfx("squeeze", 0.7); return; } m.hold = true; last = Math.atan2(p.y - C.y, p.x - C.x); };
    m.move = function (p) { if (st !== "stir" || !m.hold) return; var a = Math.atan2(p.y - C.y, p.x - C.x), r = hyp(p.x - C.x, p.y - C.y); if (r < 60 || r > 320) return; var d = a - last; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; acc += Math.abs(d); last = a; m.mv = (m.mv || 0) + Math.abs(d); if (m.mv > 1.2) { m.mv = 0; sfx("stir", 0.7); K.buzz(4); } if (acc >= TAU) { acc -= TAU; lap++; K.word(["한 바퀴!", "두 바퀴!", "다 섞였어요!"][Math.min(2, lap - 1)], C.x, C.y - 220, "#ffd95a", 0.7); if (lap >= 3) { var v = clamp(q1 * 0.6 + 0.4 - Math.max(0, m.t - 14) * 0.02, 0.3, 1); N.good(C.x, 380, v > 0.85 ? "톡 쏘고 고소해요!" : "버무렸어요", v > 0.85); m.finish(v); } } };
    m.up = function () { if (st === "squeeze" && m.hold) { m.hold = false; var ok = amt >= LO && amt <= HI; q1 = ok ? 1 : amt < LO ? clamp(1 - (LO - amt) * 2.5, 0.3, 1) : clamp(1 - (amt - HI) * 2.2, 0.3, 1); X.green = amt; K.word(ok ? "딱 알맞아요!" : amt < LO ? "좀 심심해요" : "코가 찡해요!", C.x, C.y - 220, ok ? "#ffd95a" : "#fff", 0.8); if (amt > 0.05) { st = "stir"; sfx("whoosh"); } return; } m.hold = false; };
    m.update = function (dt) { if (st === "squeeze" && m.hold) amt = Math.min(1, amt + dt * 0.45); };
    m.hint = function () { return st === "squeeze" ? (m.hold ? "초록 칸에 오면 손을 떼요" : "튜브를 꾹 눌러 이끼 고추냉이를 짜요") : "그릇 둘레를 빙빙 돌려 버무려요 (" + lap + " / 3)"; };
    m.draw = function (c, t) {
      room(c, t); K.shadow(c, C.x, C.y + 20, 320, 200, 0); U.ell(c, C.x, C.y, 300, 190, "#2f3a52", lw(1.6), INK); U.ell(c, C.x, C.y - 8, 260, 160, "#f4f0e8");
      var g = st === "stir" ? Math.min(1, lap / 3 + acc / TAU / 3) : 0; U.ell(c, C.x + (1 - g) * 80, C.y - (1 - g) * 40, 60 + g * 170, 40 + g * 100, "rgba(120,200,110," + (X.green * (0.35 + 0.5 * g)) + ")");
      for (var i = 0; i < 14; i++) { var a = i * 0.9 + (st === "stir" ? (lap * TAU + acc) * 0.6 : 0), r = 40 + (i % 4) * 40; bit(c, C.x + Math.cos(a) * r * 1.3, C.y + Math.sin(a) * r * 0.75, 0.42, 0.2, i + a); }
      if (st === "squeeze") { var tx = C.x + 360, ty = 480; c.save(); c.translate(tx, ty); c.rotate(-0.5 + (m.hold ? Math.sin(t * 30) * 0.03 : 0)); U.box(c, -40, -150, 80, 220, 20, "#7cc255", lw(1.3), INK); U.box(c, -22, 70, 44, 50, 10, "#fbfaff", lw(1), INK); c.restore(); if (m.hold) U.line(c, [[tx - 40, ty + 80], [C.x + 60, C.y - 20]], 14, "#8bd06a");
        var bx = C.x, by = C.y + 230; U.box(c, bx - 160, by - 16, 320, 32, 14, "rgba(255,255,255,.22)", lw(0.9), INK); U.box(c, bx - 160 + 320 * LO, by - 16, 320 * (HI - LO), 32, 10, "rgba(155,224,168,.85)"); U.box(c, bx - 160 + 320 * amt - 6, by - 26, 12, 52, 6, "#ffd95a", lw(0.8), INK); }
      else { var sp = m.hold && m.lp ? m.lp : { x: C.x + Math.cos(t * 3) * 180, y: C.y + Math.sin(t * 3) * 110 }; U.line(c, [[sp.x, sp.y], [sp.x + 60, sp.y - 200]], lw(2.2), "#c8a070"); if (!m.hold && m.t > 1) K.target(c, C.x + 200, C.y, 40, t); }
    };
    var mv0 = m.move; m.move = function (p) { m.lp = p; mv0(p); };
  };
})();
