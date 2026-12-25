/* 먹는 반응 — 요리를 먹는 손님 머리 위에 작게 뜨는 만화 표시 (index.html에서 evening.js 다음, shop.js 앞)
   - 가르는 기준은 별이 아니라 만족도(입맛·별·값·기다린 시간·부탁을 다 넣은 값, shop.js satOf). 다 먹고 하는 말, 후기와 늘 같은 편이에요
     wow 아주 맛있음(1.2부터) 느낌표 + 음표 · yum 맛있음(1.0부터) 음표 둘 · 보통은 아무것도 안 떠요
     gloom 맛없음(0.75 아래, 또는 부탁한 양이 틀려 아쉬울 때) 쥐색 그늘에 세로줄 · knot 아주 맛없음(0.68 아래, 또는 맛없는데 타기까지) 흔들리는 실뭉치
   - ★ 말풍선이 사라진 다음부터 다 먹을 때까지. 누르는 표시가 아니라서 동그란 단추 모양이 없어요 (연기 느낌표·물컵은 동그란 단추)
   - 주문표, 요리 동그라미, 물컵, 연기 표시, 말풍선, 서로를 피해 자리를 골라요
   값은 모두 우리가 정한 것: RULE 한 곳 */
GB.yum = (function () {
  var RULE = { wow: 1.2, yum: 1.0, gloom: 0.75, knot: 0.68, size: [11.5, 0.25] };      // size: 반지름 = 큰 쪽(화면 점, 칸 너비 배수)
  var INK = "#43281a", TAU = Math.PI * 2;
  function of(sat, reqOk, burnt) {
    if (sat >= RULE.yum) return reqOk === false ? null : sat >= RULE.wow ? "wow" : "yum";
    if (sat < RULE.gloom) return sat < RULE.knot || burnt ? "knot" : "gloom";
    return reqOk === false ? "gloom" : null;
  }
  function sour(g) { return !!g.yum && (g.yum.k === "gloom" || g.yum.k === "knot"); }      // 웃지 않는 얼굴로 그릴 손님
  var SAY = { wow: "눈이 번쩍! 아주 맛있게 먹는 중", yum: "맛있게 먹는 중", gloom: "입에 안 맞나 봐요", knot: "표정이 많이 안 좋아요" };
  function say(g) { return SAY[g.yum && g.yum.k] || "먹는 중"; }

  // ── 그림. 가운데가 0,0 이고 반지름 1 안에 들어와요. 흰 테 → 갈색 테 → 색 순서라 어떤 바탕에서도 보여요
  function sticker(c, path, fill, w) {
    c.lineJoin = c.lineCap = "round";
    [["#fff", w + 0.26], [INK, w]].forEach(function (q) { c.beginPath(); path(); c.strokeStyle = q[0]; c.lineWidth = q[1]; c.stroke(); });
    c.beginPath(); path(); c.fillStyle = fill; c.fill();
  }
  function bang(c, x, y, s, rot) {
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
    var g = c.createLinearGradient(0, -1, 0, 0.9); g.addColorStop(0, "#ffe25e"); g.addColorStop(1, "#ff9d2e");
    sticker(c, function () { c.moveTo(-0.3, -0.92); c.quadraticCurveTo(0, -1.12, 0.3, -0.92); c.lineTo(0.13, 0.22); c.quadraticCurveTo(0, 0.34, -0.13, 0.22); c.closePath(); c.moveTo(0.23, 0.72); c.arc(0, 0.72, 0.23, 0, TAU); }, g, 0.26);
    c.beginPath(); c.moveTo(-0.13, -0.78); c.lineTo(-0.05, -0.2); c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = 0.11; c.stroke(); c.restore();
  }
  function note(c, x, y, s, rot, col, two) {
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
    var head = function (X, Y) { c.moveTo(X + 0.36 * Math.cos(-0.35), Y + 0.36 * Math.sin(-0.35)); c.ellipse(X, Y, 0.36, 0.27, -0.35, 0, TAU); };
    sticker(c, two ? function () {
      head(-0.55, 0.62); head(0.5, 0.42);
      c.moveTo(-0.36, 0.6); c.lineTo(-0.36, -0.72); c.lineTo(0.84, -0.96); c.lineTo(0.84, 0.4); c.lineTo(0.68, 0.4); c.lineTo(0.68, -0.5); c.lineTo(-0.2, -0.32); c.lineTo(-0.2, 0.6); c.closePath();
    } : function () {
      head(-0.2, 0.62);
      c.moveTo(0, 0.6); c.lineTo(0, -0.95); c.quadraticCurveTo(0.2, -0.5, 0.62, -0.38); c.quadraticCurveTo(0.74, -0.05, 0.5, 0.2); c.quadraticCurveTo(0.56, -0.12, 0.16, -0.26); c.lineTo(0.16, 0.6); c.closePath();
    }, col, 0.24);
    c.restore();
  }
  var COLS = ["#ff7fa8", "#4fc3b0", "#ffb52e", "#7aa7f5"];
  // 콧노래: 음표가 하나씩 살랑살랑 떠올라요. n 한꺼번에 떠 있는 수
  function hum(c, t, sd, n, r) {
    for (var i = 0; i < n; i++) {
      var q = t * 0.42 + i / n + sd * 0.37, k = q % 1, id = Math.floor(q) * n + i, z = Math.max(0.01, Math.min(1, k * 6, (1 - k) * 4.5));
      note(c, (i % 2 ? 0.5 : -0.5) * r + Math.sin(q * TAU + i) * 0.16, 0.5 - k * 1.05, (0.62 + 0.1 * Math.sin(k * Math.PI)) * z, Math.sin(q * TAU * 1.5 + i * 2) * 0.24, COLS[(id + Math.floor(sd)) % 4], id % 2);
    }
  }
  function wow(c, t, sd) {
    var b = Math.pow(Math.abs(Math.sin(t * 4.2)), 0.6);      // 통통 뛰는 느낌표 둘
    bang(c, -0.42, 0.02 - b * 0.14, 0.86, -0.2); bang(c, 0.18, -0.06 - (1 - b) * 0.12, 0.7, 0.08);
    note(c, 0.92 + Math.sin(t * 3) * 0.06, -0.12 + Math.cos(t * 2.4) * 0.1, 0.5, Math.sin(t * 3) * 0.25, COLS[Math.floor(sd) % 4], 0);
  }
  // 쥐색 그늘: 위는 진하고 아래로 옅어지는 구름 조각에 세로줄이 주르륵
  function gloom(c, t) {
    var y0 = -0.78, path = function () {
      c.moveTo(-1.02, y0 + 0.28); c.quadraticCurveTo(-1.02, y0, -0.7, y0); c.lineTo(0.7, y0); c.quadraticCurveTo(1.02, y0, 1.02, y0 + 0.28);
      for (var i = 0; i < 5; i++) { var x = 1.02 - i * 0.408, d = [0.42, 0.66, 0.78, 0.62, 0.38][i] + 0.05 * Math.sin(t * 2.2 + i * 1.7); c.lineTo(x, d - 0.2); c.quadraticCurveTo(x - 0.204, d + 0.24, x - 0.408, (i < 4 ? [0.66, 0.78, 0.62, 0.38][i] : 0.42) - 0.2); }
      c.closePath();
    };
    var g = c.createLinearGradient(0, y0, 0, 0.8); g.addColorStop(0, "#67626f"); g.addColorStop(0.55, "#96919c"); g.addColorStop(1, "#c3bfc8");
    sticker(c, path, g, 0.2);
    c.lineCap = "round"; c.lineWidth = 0.115; c.strokeStyle = "#2b2733";
    [0.62, 0.98, 1.16, 0.9, 0.56].forEach(function (len, i) { var x = -0.72 + i * 0.36, e = y0 + 0.16 + len * (0.86 + 0.14 * Math.sin(t * 2.6 + i * 1.3)); c.beginPath(); c.moveTo(x, y0 + 0.14); c.lineTo(x, e); c.stroke(); });
  }
  // 실뭉치: 납작한 고리가 조금씩 돌아가며 엉킨 줄. 세 벌을 번갈아 그려서 바들바들 떨려요
  var KNOT = [0, 1, 2].map(function (sd) {
    var a = [], n = 84, i; for (i = 0; i < n; i++) {
      var u = i / n * TAU * 6.4, w = u * 0.31 + 0.5, X = Math.cos(u) * (0.9 + 0.09 * Math.sin(u * 0.7 + sd)), Y = Math.sin(u) * (0.44 + 0.2 * Math.sin(u * 0.43 + 1)), j = 0.05 * Math.sin(i * 2.3 + sd * 2.1);
      a.push([X * Math.cos(w) - Y * Math.sin(w) + j, (X * Math.sin(w) + Y * Math.cos(w)) * 0.88 + j]);
    } a.push([0.75, 0.86], [1.18, 0.92], [1.2, 0.62], [1.02, 0.6]); return a;      // 끝은 삐져나온 실
  });
  function knotPath(c, a) {
    c.moveTo(a[0][0], a[0][1]); for (var i = 1; i < a.length - 1; i++) c.quadraticCurveTo(a[i][0], a[i][1], (a[i][0] + a[i + 1][0]) / 2, (a[i][1] + a[i + 1][1]) / 2);
  }
  function knot(c, t) {
    c.save(); c.translate(Math.sin(t * 31) * 0.05, Math.cos(t * 27) * 0.035); c.rotate(Math.sin(t * 9) * 0.09); c.scale(0.92, 0.92); c.lineJoin = c.lineCap = "round"; var a = KNOT[Math.floor(t * 9) % 3];
    c.beginPath(); knotPath(c, a); c.strokeStyle = "#fff"; c.lineWidth = 0.42; c.stroke(); c.beginPath(); c.ellipse(0, 0, 0.74, 0.66, 0, 0, TAU); c.fillStyle = "#c9c4cf"; c.fill();
    c.beginPath(); knotPath(c, a); c.strokeStyle = "#3a3342"; c.lineWidth = 0.13; c.stroke(); c.restore();
  }
  function paint(c, k, x, y, r, t, sd) { c.save(); c.translate(x, y); c.scale(r, r); if (k === "wow") wow(c, t, sd); else if (k === "yum") hum(c, t, sd, 2, 1); else if (k === "gloom") gloom(c, t); else knot(c, t); c.restore(); }

  // ── 자리 고르기: 머리 바로 위가 먼저, 가려지면 옆이나 더 위
  var SPOTS = [[0, -0.95], [-0.95, -0.75], [0.95, -0.75], [0, -2.1], [-1.75, 0.1], [1.75, 0.1], [-1.5, -1.9], [1.5, -1.9], [0, -3.2]];
  function headTop(g, tw) { var q = GB.sprData && GB.sprData.who[g.who || g.id], m = q && q.s && (q.s.e_se_0 || q.s.i_ne); return m ? -m[5] * tw * GB.spr.SCALE / 100 : tw * 0.86; }
  function hits(o, x, y, r) {      // 겹친 깊이. o = 동그라미 { x, y, r } 또는 네모 { x0, y0, x1, y1 }
    if (o.r != null) return Math.max(0, o.r + r - Math.hypot(o.x - x, o.y - y));
    var dx = Math.max(o.x0 - x, 0, x - o.x1), dy = Math.max(o.y0 - y, 0, y - o.y1); return Math.max(0, r - Math.hypot(dx, dy));
  }
  var last = 0, shown = [];
  /* 가게 화면이 불러요. blocks: 피할 것들(요리 동그라미, 말풍선). under(x, y, r): 위쪽 주문표에 안 가리게 내린 y */
  function draw(c, guests, cell, tw, t, blocks, under) {
    var R = Math.max(RULE.size[0], tw * RULE.size[1]), dt = Math.max(0, Math.min(0.1, t - last)), all = blocks.slice(); last = t; shown = [];
    guests.forEach(function (g) {
      var m = g.yum; if (!m || !m.k || g.state !== "eating" || g.bubble) return;
      var p = cell(g.gx, g.gy), hy = p.y - headTop(g, tw), best = null;
      SPOTS.forEach(function (s, i) {
        var x = p.x + s[0] * R, y0 = hy + s[1] * R, y = under ? under(x, y0, R) : y0, bad = i * R * 0.12 + (y - y0) * 1.1 - (m.i === i ? R * 0.3 : 0);
        all.forEach(function (o) { bad += hits(o, x, y, R) * 2; }); if (!best || bad < best.bad) best = { bad: bad, i: i, x: x, y: y };
      });
      if (m.i == null || m.t0 == null) { m.t0 = t; m.ox = best.x - p.x; m.oy = best.y - p.y; }
      m.i = best.i; var e = Math.min(1, dt * 9); m.ox += (best.x - p.x - m.ox) * e; m.oy += (best.y - p.y - m.oy) * e;
      var a = t - m.t0, pop = a < 0.16 ? a / 0.16 * 1.25 : a < 0.3 ? 1.25 - (a - 0.16) / 0.14 * 0.25 : 1, x = p.x + m.ox, y = p.y + m.oy;
      c.save(); c.globalAlpha = Math.max(0, Math.min(1, g.timer / 0.35));
      var vx = x - p.x, vy = y - hy, far = Math.hypot(vx, vy); if (far > R * 1.45) [[0.32, 0.13], [0.56, 0.19]].forEach(function (d) { var u = d[0] * (far - R * 0.6) / far; if (blocks.some(function (o) { return hits(o, p.x + vx * u, hy + vy * u, R * d[1]) > 0; })) return; c.beginPath(); c.arc(p.x + vx * u, hy + vy * u, R * d[1], 0, TAU); c.fillStyle = "#fff"; c.strokeStyle = INK; c.lineWidth = 1.4; c.fill(); c.stroke(); });      // 비켜 앉았을 때 누구 것인지 알려 주는 점 둘
      paint(c, m.k, x, y, R * Math.max(0.01, pop), t, g.uid || 0); c.restore();
      all.push({ x: x, y: y, r: R * 0.9 }); shown.push({ x: x, y: y, r: R, k: m.k, bad: best.bad, i: best.i });
    });
  }
  return { RULE: RULE, of: of, sour: sour, say: say, paint: paint, note: note, COLS: COLS, draw: draw, _shown: function () { return shown; } };
})();
