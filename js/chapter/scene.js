/* 1장 마지막 날 — 도크가 책상에 장부를 펴 놓고 한 장씩 넘기며 별 도장을 찍어 주는 장면
   그림: assets/chap/*.webp (블렌더로 빚은 것. 소스는 공유 폴더 galaxy-bowl-assets/chapter3d). 장부 글씨·그래프·도장 자국은 여기서 그려요
   자리는 '장부 단위'로 셈해요: 장부 그림 1010 × 780, 가운데 접힌 데 x = 505, 왼쪽 쪽 48~500, 오른쪽 쪽 510~962, 종이 y 62~658
   장면 = 할 일 목록(script): open 표지 열기 · say 말 · stamp 도장 · miss 못 찍음 · turn 다음 장 · shut 덮기 · end 끝 */
(function () {
  var C = GB.chap, D = GB.data, ui = GB.ui, E = ui.el, BW = 1010, BH = 780, MID = 505, INK = "#4a2c1a", RED = "#c62f2a", PEN = "#2f4a86", PENCIL = "#5f5a66";
  var RACE = { terran: ["cus_terran_01", "#f6c99a"], krag: ["cus_krag_01", "#b8c4bb"], lumina: ["cus_lumina_01", "#b5eaf2"], maren: ["cus_maren_01", "#a9e2dc"], vespa: ["cus_vespa_01", "#f4dc8a"] }, IMG = {}, st = null, say = null, L = null, stampPic = null;
  function S() { return GB.state.get(); }
  function won(n) { return ui.won(n); }
  function img(n) { var r = IMG[n]; if (!r) { r = IMG[n] = { ok: false, img: new Image() }; r.img.onload = function () { r.ok = true; if (st) st.buf = {}; GB.stage.requestDraw(); }; r.img.src = GB.config.assetDir + "chap/" + n + ".webp?v=" + GB.config.version; } return r; }
  function ease(p) { return p < 0 ? 0 : p > 1 ? 1 : p * p * (3 - 2 * p); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // ── 할 일 목록과 도크의 말 ──
  // 2장: 관리공단 입점 심사 결과를 도크가 들고 와요. 셋째 장은 정거장 신문에 실린 레노의 리뷰 (말은 우리가 지은 것)
  function lines2(c) {
    var o = [["open"]], n = C.count(c), bad = C.low(c.rep).map(function (r) { return D.RACES[r].name; }), L = c.leno || { stars: 0 };
    function me(m, t) { o.push(["say", m, t]); }
    me("normal", "스물여덟째 날일세. 관리공단 입점 심사 결과를 들고 왔네.");
    if (c.fail) {
      if (c.repaid < GB.state.RULES.debtTotal) { me("normal", "먼저 계약금일세. …흠."); o.push(["miss", 0]); me("angry", "아직 " + GB.ui.josa(won(GB.state.RULES.debtTotal - c.repaid), "이/가") + " 모자라는군. 공단은 기다려 주지 않네."); }
      else { o.push(["stamp", 0]); me("happy", "계약금은 다 들어왔네."); o.push(["turn"]); o.push(["miss", 1]); me("surprised", c.short.map(function (r) { return D.RACES[r].name; }).join("·") + " 손님들 평판이 아직일세. 심사관이 고개를 저었네."); }
      o.push(["shut"]); me("normal", "이번엔 안 됐네만, 마지막 주부터 다시 해 볼 수 있네. 장부는 두고 가겠네."); o.push(["end"]); return o;
    }
    me("normal", "이번에도 잘한 일마다 별 도장일세. 모두 셋.");
    me("normal", "먼저 계약금일세."); o.push(["stamp", 0]); me("happy", won(GB.state.RULES.debtTotal) + ", 계약금이 다 들어왔네. 별 하나일세!");
    o.push(["turn"]); me("normal", "다음은 손님들 마음일세. 이제 다섯 종족이니 더 꼼꼼히 물어봤네."); o.push([c.stars[1] ? "stamp" : "miss", 1]);
    if (c.stars[1]) me("happy", "테란, 크라그, 루미나, 마렌, 베스파. 다섯이 다 자네 가게 편일세!"); else me("surprised", bad.join(", ") + " 손님들은 아직 마음을 다 열지 않았더군.");
    o.push(["turn"]); me("normal", "마지막은… 오늘 정거장 신문을 보게. 리뷰가 하나 실렸네."); o.push([c.stars[2] ? "stamp" : "miss", 2]);
    if (c.stars[2]) me("happy", "쓴 사람이 레노일세. 구석 자리에서 국물부터 맛보던 그 손님이 평론가였다네! 별 " + L.stars + "개, 대단하군."); else me("surprised", "레노라는 평론가가 썼군. 구석 자리 그 손님일세. 별 " + L.stars + "개라… 다음엔 더 받을 걸세.");
    o.push(["turn"]);
    me(n === 1 ? "normal" : "happy", n === 3 ? "별 셋일세! 광장 한가운데 이 가게는 이제 정식으로 자네들 것일세." : n === 2 ? "별 둘. 정식 입점일세, 축하하네!" : "별 하나지만 통과는 통과일세. 정식 입점, 축하하네.");
    me("normal", "그리고 레노가 한마디 남겼네. 다음엔 별 셋짜리 가게를 찾으러 다닌다더군. 크흠, 기대하겠네.");
    o.push(["end"]); return o;
  }
  // 0.9.4 늦은 도장: 28일 뒤에 빈칸을 채우면 도크가 다시 와서 새 칸에만 찍어요 (말은 우리가 지은 것)
  function linesLate(c) {
    var o = [["open"]], had = c.late.had || [0, 0, 0], nw = c.late.idx, n = C.count(c), i;
    function me(m, t) { o.push(["say", m, t]); }
    for (i = 0; i < 3; i++) if (had[i]) o.push(["had", i]);
    me("normal", GB.ch.dt(c.late.day) + "일세. 장부를 다시 넘겨 보다가, 비워 둔 칸이 마음에 걸려서 들렀네.");
    var tx = [["happy", "빚이 다 들어왔군. 늦었어도 약속은 끝까지 지켰네. 별 하나일세!"], ["happy", "금고에 " + GB.ui.josa(won(c.cash), "이/가") + " 있군. 이제야 이 칸이 차는구먼!"], ["happy", "크라그도 테란도 루미나도 이제 다 자네 편이더군. 이 칸도 채워 주지!"]];
    for (i = 0; i < 3; i++) {
      if (i) o.push(["turn"]);
      if (nw.indexOf(i) >= 0) { o.push(["stamp", i]); me(tx[i][0], tx[i][1]); }
      else if (had[i]) me("normal", ["빚 칸은 지난번에 찍었지.", "금고 칸은 지난번에 찍었지.", "손님 칸은 지난번에 찍었지."][i]);
      else me("normal", ["빚 칸은 아직 비어 있군.", "금고 칸은 아직일세. " + GB.ui.josa(won(C.cash(c)), "이/가") + " 기준일세.", "손님 칸은 아직일세. " + C.low(c.rep).map(function (r) { return D.RACES[r].name; }).join(", ") + " 손님들이 조금 더 남았네."][i]);
    }
    o.push(["turn"]);
    me("happy", n === 3 ? "이제 빈칸이 하나도 없군. 별 셋일세! 광장 쪽 일이 궁금하면 언제든 말하게." : "아직 빈칸이 남았네만, 오늘 찍은 도장은 자네가 번 걸세. 또 채우면 또 오지.");
    o.push(["end"]); return o;
  }
  function lines(c) {
    if (c.ch === 2) return lines2(c);
    if (c.late && !c.fail) return linesLate(c);
    var pal = GB.reg && S().reg && S().reg.dok && S().reg.dok.st >= 2, o = [["open"]], n = C.count(c), bad = C.low(c.rep).map(function (r) { return D.RACES[r].name; });
    function me(m, t) { o.push(["say", m, t]); }
    me("normal", pal ? "오늘은 저녁을 먹으러 온 게 아닐세. 스물여덟째 날, 관리인으로 왔네." : "스물여덟째 날일세. 약속대로 장부를 보러 왔네.");
    if (c.fail) {
      me("normal", "먼저 빚일세. …흠."); o.push(["miss", 0]); me("angry", "아직 " + GB.ui.josa(won(GB.state.RULES.debtTotal - c.repaid), "이/가") + " 남았군. 약속은 약속일세. 이 칸에는 도장을 찍을 수 없네.");
      o.push(["shut"]); me("normal", "가게 문은 닫네만, 장부는 두고 가겠네. 다시 펴 볼 마음이 들면 언제든 펴게."); o.push(["end"]); return o;
    }
    me("normal", "잘한 일마다 별 도장을 하나씩 찍어 주겠네. 모두 셋일세.");
    me("normal", "먼저 빚일세. 어디 보자…"); if (c.stars[0]) { o.push(["stamp", 0]); me("happy", (c.lates ? "늦기는 했네만, " : "") + won(GB.state.RULES.debtTotal) + ", 한 푼도 안 빠지고 다 들어왔네. 별 하나일세!"); }
    else { o.push(["miss", 0]); me("surprised", "아직 " + GB.ui.josa(won(GB.state.RULES.debtTotal - c.repaid), "이/가") + " 남았군. 이 칸은 비워 두겠네. 가게는 계속 열게. 남은 빚과 연체 이자는 정산 때마다 받아 가겠네."); }
    o.push(["turn"]); me("normal", "다음은 금고일세."); o.push([c.stars[1] ? "stamp" : "miss", 1]);
    if (c.stars[1]) me("happy", "빚을 다 갚고도 " + GB.ui.josa(won(c.cash), "이/가") + " 남았군. 살림을 잘했네!"); else me("surprised", GB.ui.josa(won(c.cash), "이라/라") + ". " + GB.ui.josa(won(C.cash(c) - c.cash), "이/가") + " 모자라는군. 여기는 비워 두겠네.");
    o.push(["turn"]); me("normal", "마지막은 손님들 마음일세. 이건 내가 직접 물어보고 다녔네."); o.push([c.stars[2] ? "stamp" : "miss", 2]);
    if (c.stars[2]) me("happy", "테란도 크라그도 루미나도 자네 가게 이야기만 하더군. 크흠, 나도 그중 하나일세."); else me("surprised", bad.join(", ") + " 손님들이 아직 고개를 갸웃하더군. 이 칸은 다음에 채우게.");
    o.push(["turn"]);
    me(n <= 1 ? "normal" : "happy", n === 0 ? "올해는 별이 없네. 그래도 손님들 발길은 끊기지 않았지. 남은 빚만 다 갚으면 이 가게는 온전히 자네들 것일세." : n === 3 ? "별 셋일세! 이런 장부는 나도 오랜만에 보네. 이 가게는 이제 온전히 자네들 것일세." : n === 2 ? "별 둘. 훌륭하네! 이 가게는 이제 온전히 자네들 것일세." : "별 하나. 그래도 제일 무거운 별일세. 이 가게는 이제 온전히 자네들 것이네.");
    o.push(["end"]); return o;
  }

  // ── 화면 나누기: 넓은 화면은 왼쪽에 도크와 말, 그 밖에는 말이 아래로 ──
  function layout(w, h) {
    var f = GB.layout.safe(), u = f.u, wide = w / h > 1.72, g = 14 * u, q = { wide: wide, f: f }, cw;
    if (wide) {
      cw = clamp(w * 0.31, 226, 420); q.say = { x: f.l, w: cw, h: Math.max(118, h * 0.33) }; q.say.y = h - f.b - q.say.h; q.box = { x: f.l, y: f.t, w: cw, h: q.say.y - f.t - 22 }; q.book = { x: f.l + cw + g, y: f.t, w: w - f.r - f.l - cw - g, h: h - f.t - f.b };
    } else {
      q.say = { x: f.l, w: w - f.l - f.r, h: Math.max(104, 128 * u) }; q.say.y = h - f.b - q.say.h; cw = clamp(w * 0.27, 150, 330); var top = q.say.y - f.t - 26 * u;
      q.box = { x: f.l, y: f.t, w: cw, h: top }; q.book = { x: f.l + cw + g, y: f.t, w: w - f.r - f.l - cw - g, h: top }; if (f.hole) q.say.w -= f.brx - f.r;
    }
    q.k = Math.min(q.book.w / 1000, q.book.h / 668); q.bx = q.book.x + q.book.w / 2 - MID * q.k; q.by = q.book.y + q.book.h / 2 - 360 * q.k; return q;
  }

  // ── 장부 글씨 ──
  function txt(c, s, x, y, size, col, o) { o = o || {}; c.font = GB.font(size, 700, o.title !== false); c.fillStyle = col || INK; c.textAlign = o.a || "left"; c.textBaseline = "alphabetic"; if (o.max) { var w = c.measureText(s).width; if (w > o.max) c.font = GB.font(size * o.max / w, 700, o.title !== false); } c.fillText(s, x, y); }
  function star(c, x, y, r, rot) { c.beginPath(); for (var i = 0; i < 10; i++) { var a = (rot || 0) - Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.47 : r; c.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); } c.closePath(); }
  function pen(c, col, w) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = "round"; }
  function check(c, x, y, s) { pen(c, RED, s * 0.2); c.beginPath(); c.moveTo(x, y - s * 0.4); c.lineTo(x + s * 0.32, y - s * 0.05); c.quadraticCurveTo(x + s * 0.55, y - s * 0.6, x + s * 1.05, y - s * 1.0); c.stroke(); }
  function under(c, x0, x1, y, col) { pen(c, col, 4); c.beginPath(); c.moveTo(x0, y); c.quadraticCurveTo((x0 + x1) / 2, y + 7, x1, y - 2); c.stroke(); }
  // 도장 자리: 점선 동그라미와 연한 별
  var SLOT = { x: 738, y: 372, r: 146 };
  function slot(c, x, y, r, bare) { c.save(); pen(c, "#b9a27c", Math.max(3, r * 0.03)); c.setLineDash([r * 0.11, r * 0.09]); c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.setLineDash([]); if (bare) { c.restore(); return; } star(c, x, y + r * 0.04, r * 0.6); c.lineWidth = Math.max(2.4, r * 0.022); c.strokeStyle = "#d6c49f"; c.stroke(); c.restore(); }
  // 도장 자국 한 장을 미리 만들어요: 잉크가 군데군데 덜 묻은 느낌
  function mark() {
    if (stampPic) return stampPic; var v = document.createElement("canvas"), n = 420, c = v.getContext("2d"), i, m = n / 2, t = "은하 한 그릇"; v.width = v.height = n; c.strokeStyle = c.fillStyle = RED;
    c.lineWidth = 13; c.beginPath(); c.arc(m, m, 192, 0, 7); c.stroke(); c.lineWidth = 4; c.beginPath(); c.arc(m, m, 176, 0, 7); c.stroke(); c.beginPath(); c.arc(m, m, 128, 0, 7); c.stroke(); star(c, m, m + 5, 108); c.fill();
    function ring(s, from, step, flip) { c.font = GB.font(38, 400, true); c.textAlign = "center"; c.textBaseline = "middle"; s.split("").forEach(function (q, k) { c.save(); c.translate(m, m); c.rotate(from + step * k); c.translate(0, flip ? 152 : -152); c.fillText(q, 0, 0); c.restore(); }); }
    ring(t, -0.235 * (t.length - 1) / 2, 0.235); ring("관리인 도크", 0.235 * 2.5, -0.235, true); [-1, 1].forEach(function (d) { star(c, m + d * 152, m + 8, 15); c.fill(); });
    c.globalCompositeOperation = "destination-out"; var sd = 7, rnd = function () { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    for (i = 0; i < 900; i++) { c.globalAlpha = 0.25 + rnd() * 0.6; c.beginPath(); c.arc(rnd() * n, rnd() * n, 0.6 + rnd() * rnd() * 3.4, 0, 7); c.fill(); }
    for (i = 0; i < 16; i++) { c.globalAlpha = 0.10 + rnd() * 0.16; c.beginPath(); c.ellipse(rnd() * n, rnd() * n, 20 + rnd() * 46, 8 + rnd() * 18, rnd() * 3, 0, 7); c.fill(); }
    return stampPic = v;
  }
  var TILT = [-0.14, 0.10, -0.07];
  function ink(c, i, x, y, r, al) { c.save(); c.globalAlpha = al == null ? 0.93 : al; c.translate(x, y); c.rotate(TILT[i]); c.globalCompositeOperation = "multiply"; c.drawImage(mark(), -r * 1.09, -r * 1.09, r * 2.18, r * 2.18); c.restore(); }
  function head(c, race, x, y, r) {
    var q = RACE[race], ok = GB.spr.ready(q[0], "s"), m; c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = q[1]; c.fill(); c.clip();
    if (ok) { m = GB.spr.frame(q[0], "s", "i_se_" + (C.repStar(st.c.rep[race]) >= 4 ? "happy" : "normal")); var k = r * 1.8 / m[2]; c.imageSmoothingQuality = "high"; c.drawImage(GB.spr.load(q[0], "s").img, m[0], m[1], m[2], m[3], x - m[2] * k / 2, y - r * 0.93, m[2] * k, m[3] * k); }
    c.restore(); c.beginPath(); c.arc(x, y, r, 0, 7); pen(c, INK, 4); c.stroke();
  }
  // 넘길 때마다 새 장. 0 빚 · 1 남은 돈 · 2 평판 · 3 별 모음
  function left(c, n) {
    var q = st.c, two = q.ch === 2, off = two ? 28 : 0, X = 74, R = 458, h = (S().hist || []).filter(function (x) { return x.d <= q.day && x.d > off; }), T = GB.state.RULES.debtTotal, i;
    if (n < 3) txt(c, (two ? ["계약금", "손님 평판", "레노 리뷰"] : ["빚", "남은 돈", "손님 평판"])[n], X, 112, 46, PEN);
    if (two && n === 1) n = 2.5;      // 2장: 둘째 장은 평판, 셋째 장은 리뷰
    else if (two && n === 2) n = 4;
    if (n === 0) {
      var wk = [0, 0, 0, 0], sum = 0; h.forEach(function (x) { wk[Math.min(3, Math.ceil((x.d - off) / 7) - 1)] += x.debt || 0; sum += x.debt || 0; });
      if (Math.abs(sum - q.repaid) < 1 && sum) wk.forEach(function (v, k) { var y = 186 + k * 64; txt(c, k + 1 + "주차", X, y, 34); txt(c, v ? won(v) : "없음", R - 52, y, 36, v ? INK : "#8a7763", { a: "right" }); if (v) check(c, R - 40, y, 34); });
      else { txt(c, two ? "낼 계약금" : "갚을 빚", X, 196, 34); txt(c, won(T), R - 10, 196, 36, INK, { a: "right" }); }
      pen(c, INK, 3); c.beginPath(); c.moveTo(X, 424); c.lineTo(R, 424); c.moveTo(X, 431); c.lineTo(R, 431); c.stroke();
      txt(c, two ? "낸 계약금" : "갚은 빚", X, 486, 36); txt(c, won(q.repaid), R - 4, 488, 46, q.repaid < T ? RED : PEN, { a: "right" });
      GB.sart.box(c, X, 516, R - X, 34, 17, "#eadcb8", 3.5, INK); c.save(); GB.assets.roundRect(c, X, 516, R - X, 34, 17); c.clip(); c.fillStyle = q.repaid < T ? "#d9826b" : "#ee9a4a"; c.fillRect(X, 516, (R - X) * Math.min(1, q.repaid / T), 34); c.restore(); GB.assets.roundRect(c, X, 516, R - X, 34, 17); pen(c, INK, 3.5); c.stroke();
      txt(c, q.repaid < T ? (two ? "남은 계약금 " : "남은 빚 ") + won(T - q.repaid) : two ? "남은 계약금 없음" : "남은 빚 없음", (X + R) / 2, 608, 36, q.repaid < T ? RED : INK, { a: "center" });
    } else if (n === 1) {
      var x0 = X + 4, x1 = R - 6, y0 = 440, y1 = 186, goal = C.cash(q), top = Math.max(goal * (goal > 1000 ? 1.12 : 1.6), q.cash, Math.max.apply(null, [0].concat(h.map(function (x) { return x.cash; })))), px = function (d) { return x0 + (d - 1) / Math.max(27, q.day - 1) * (x1 - x0); }, py = function (v) { return y0 - Math.max(0, v) / top * (y0 - y1); };
      if (h.length > 1) { c.beginPath(); c.moveTo(px(h[0].d), y0); h.forEach(function (x) { c.lineTo(px(x.d), py(x.cash)); }); c.lineTo(px(h[h.length - 1].d), y0); c.closePath(); c.fillStyle = "rgba(111,174,99,.28)"; c.fill(); c.beginPath(); h.forEach(function (x) { c.lineTo(px(x.d), py(x.cash)); }); pen(c, "#4d8a45", 6); c.stroke(); var e = h[h.length - 1]; c.beginPath(); c.arc(px(e.d), py(e.cash), 10, 0, 7); c.fillStyle = "#4d8a45"; c.fill(); }
      pen(c, INK, 4); c.beginPath(); c.moveTo(x0, y1 - 14); c.lineTo(x0, y0); c.lineTo(x1, y0); c.stroke(); c.save(); pen(c, RED, 3.5); c.setLineDash([12, 10]); c.beginPath(); c.moveTo(x0, py(goal)); c.lineTo(x1, py(goal)); c.stroke(); c.restore(); txt(c, won(goal), x0 + 10, py(goal) - 9, 28, RED);
      [7, 14, 21, 28].forEach(function (d) { txt(c, d + "일", px(d), y0 + 34, 28, INK, { a: d === 28 ? "right" : "center" }); });
      txt(c, "빚을 갚고 남은 돈", X, 538, 34); txt(c, won(q.cash), R - 4, 612, 60, PEN, { a: "right" }); under(c, R - 250, R, 628, PEN);
    } else if (n === 2.5) GB.state.races(2).forEach(function (r, k) {      // 2장: 다섯 종족을 좁게
      var y = 184 + k * 96, v = C.repStar(q.rep[r]), a; head(c, r, X + 38, y, 38); txt(c, D.RACES[r].name, X + 92, y - 6, 32); for (a = 0; a < 5; a++) { star(c, X + 214 + a * 36, y - 14, 16); c.fillStyle = a < v ? "#f2b531" : "#efe2c2"; c.fill(); pen(c, INK, 2.6); c.stroke(); } if (v >= C.GOAL.rep) check(c, R - 24, y, 28); else if ((r === "maren" || r === "vespa") && v >= C.GOAL2.pass) txt(c, "통과", R - 6, y + 6, 24, PEN, { a: "right" }); });
    else if (n === 4) {      // 레노의 리뷰: 정거장 신문 한 귀퉁이
      var L = q.leno || { stars: 0, lines: [] }; GB.sart.box(c, X - 6, 150, R - X + 12, 470, 14, "#f6efdc", 3, INK); txt(c, "정거장 신문 · 맛집 칸", X + 14, 196, 28, PENCIL);
      for (i = 0; i < 5; i++) { star(c, X + 40 + i * 58, 254, 24); c.fillStyle = i < L.stars ? "#f2b531" : "#efe2c2"; c.fill(); pen(c, INK, 3); c.stroke(); }
      (L.lines || []).forEach(function (t, k) { txt(c, t, X + 14, 330 + k * 52, 30, INK, { max: R - X - 28 }); });
      txt(c, "— 레노", R - 16, 590, 32, PEN, { a: "right" });
    }
    else if (n === 2) Object.keys(D.RACES).filter(function (r) { return GB.state.races(1).indexOf(r) >= 0; }).forEach(function (r, k) {
      var y = 214 + k * 148, v = C.repStar(q.rep[r]), a; head(c, r, X + 50, y, 52); txt(c, D.RACES[r].name, X + 122, y - 12, 38); for (a = 0; a < 5; a++) { star(c, X + 136 + a * 43, y + 28, 21); c.fillStyle = a < v ? "#f2b531" : "#efe2c2"; c.fill(); pen(c, INK, 3); c.stroke(); } if (v >= C.GOAL.rep) check(c, R - 30, y + 38, 32); });
    else {
      txt(c, two ? "2장 입점 심사" : "1장 빚 갚기", X, 112, 46, PEN); for (i = 0; i < 3; i++) { var sx = X + 62 + i * 130; if (q.stars[i]) ink(c, i, sx, 226, 59); else slot(c, sx, 226, 58); txt(c, (two ? ["계약금", "평판", "레노"] : ["빚", "남은 돈", "평판"])[i], sx, 326, 32, INK, { a: "center" }); }
      var row = [["28일 동안 번 돈", q.inn ? won(q.inn) : "모름"], ["최고의 날", q.top ? (q.top.d - off) + "일차 " + won(q.top.v) : "모름"], ["남은 돈", won(q.cash)], ["최고 기록", C.stars((S().best || { n: C.count(q) }).n)]]; row.forEach(function (z, k) { var y = 402 + k * 64; txt(c, z[0], X, y, 32); txt(c, z[1], R - 4, y, 34, k === 3 ? "#c07a12" : PEN, { a: "right", max: 214 }); });
    }
  }
  function right(c, n) {
    var q = st.c, x = SLOT.x; if (n < 3) {
      txt(c, C.names(q)[n], x, 112, 42, PEN, { a: "center", max: 400 }); slot(c, x, SLOT.y, SLOT.r, st.done[n] === 0); if (st.done[n] === 1) ink(c, n, x, SLOT.y, SLOT.r);
      if (st.done[n] === 0) { c.save(); c.translate(x, SLOT.y); c.rotate(-0.09); var t = q.ch === 2 ? (n === 0 ? won(GB.state.RULES.debtTotal - q.repaid) + " 남음" : n === 1 ? (q.fail ? q.short : C.low(q.rep)).map(function (r) { return D.RACES[r].name + " " + C.repStar(q.rep[r]) + "개"; }).join(", ") : "별 " + (q.leno ? q.leno.stars : 0) + "개") : n === 0 ? won(GB.state.RULES.debtTotal - q.repaid) + " 남음" : n === 1 ? won(C.cash(q) - q.cash) + " 모자람" : C.low(q.rep).map(function (r) { return D.RACES[r].name + " " + C.repStar(q.rep[r]) + "개"; }).join(", "); txt(c, t, 0, 4, 40, PENCIL, { a: "center", max: 250 }); txt(c, n === 0 ? "아직일세" : "다음엔 꼭!", 0, 52, 34, PENCIL, { a: "center" }); c.restore(); }
      txt(c, st.done[n] === 1 ? "합격" : "", x, 610, 46, RED, { a: "center" }); return; }
    var m = C.count(q), t2 = m === 3 ? ["빈칸이 하나도 없군.", "잘했네!"] : m === 2 ? ["한 칸만 더 채우면", "별 셋일세."] : ["빈칸 둘은 다음에", "채우러 오게."]; txt(c, "관리인의 말", 548, 112, 46, PEN); t2.forEach(function (s, i) { txt(c, s, 552, 188 + i * 54, 38); }); txt(c, "도크", 930, 312, 42, PEN, { a: "right" }); under(c, 838, 936, 326, PEN);
  }
  // 한 장(두 쪽)을 미리 그려 두기. 글씨가 바뀌면 다시
  function sheet(n) {
    var key = n + ":" + st.done.join("") + (GB.spr.ready("cus_krag_01", "s") && GB.spr.ready("cus_terran_01", "s") && GB.spr.ready("cus_lumina_01", "s") ? 1 : 0) + (document.fonts && document.fonts.status), k = Math.min(1.6, L.k * Math.min(2.5, window.devicePixelRatio || 1)), b = st.buf[n]; if (b && b.key === key && b.k === k) return b.v;
    var v = document.createElement("canvas"), c = v.getContext("2d"); v.width = Math.ceil(BW * k); v.height = Math.ceil(BH * k); c.imageSmoothingQuality = "high"; c.scale(k, k); if (img("book").ok) c.drawImage(img("book").img, 0, 0, BW, BH); left(c, n); right(c, n); st.buf[n] = { key: key, k: k, v: v }; return v;
  }
  function part(c, v, x, y, w, h) { var k = v.width / BW; c.drawImage(v, x * k, y * k, w * k, h * k, x, y, w, h); }
  // p: 종이가 넘어간 만큼 0~1. 오른쪽 쪽이 접힌 데를 축으로 왼쪽으로
  function flip(c, a, b, p, y0, y1, x1) {
    var cs = Math.cos(p * Math.PI), sn = Math.sin(p * Math.PI), w = x1 - MID, i, N = 14; part(c, a, 0, 0, MID, BH);
    c.save(); c.beginPath(); c.rect(MID, 0, BW - MID, BH); c.clip(); part(c, b, MID, 0, BW - MID, BH); c.fillStyle = "rgba(60,30,20," + 0.26 * (1 - p) + ")"; c.fillRect(MID + 6, y0, w * (0.35 + 0.65 * (1 - p)), y1 - y0); c.restore();
    // 넘어가는 종이: 세로 띠로 나눠 끝이 살짝 들리게
    var v = cs > 0 ? a : b, k = v.width / BW, dir = cs > 0 ? 1 : -1, W = Math.abs(cs) * w; if (W < 1) return;
    for (i = 0; i < N; i++) { var u0 = i / N, u1 = (i + 1) / N, bend = function (u) { return Math.sin(u * Math.PI * 0.5) * 0.30 * sn + u * (1 - 0.30 * sn); }, X0 = MID + dir * W * bend(u0), X1 = MID + dir * W * bend(u1), s0 = MID + dir * w * u0, up = 26 * sn * u0; c.drawImage(v, Math.min(s0, s0 + dir * w / N) * k, y0 * k, w / N * k, (y1 - y0) * k, Math.min(X0, X1) - 0.6, y0 - up, Math.abs(X1 - X0) + 1.2, y1 - y0 + up * 1.5); }
    var g = c.createLinearGradient(MID, 0, MID + dir * W, 0); g.addColorStop(0, "rgba(70,36,20," + 0.34 * sn + ")"); g.addColorStop(0.45, "rgba(255,255,255," + 0.10 * sn + ")"); g.addColorStop(1, "rgba(70,36,20," + 0.20 * sn + ")"); c.fillStyle = g; c.fillRect(Math.min(MID, MID + dir * W), y0 - 12 * sn, W, y1 - y0 + 24 * sn);
    pen(c, INK, 2.5); c.beginPath(); c.moveTo(MID + dir * W, y0 - 25 * sn); c.lineTo(MID + dir * W, y1 + 12 * sn); c.stroke();
  }
  function coverPic(c) {
    var r = img("cover"); if (r.ok) c.drawImage(r.img, MID - 17, 15, 530, 690); txt(c, "우리 가게 장부", 780, 278, 40, PEN, { a: "center", max: 250 }); txt(c, st.c.ch === 2 ? "2장 · 1일 ~ 28일" : "1일 ~ 28일", 780, 326, 32, INK, { a: "center" });
  }
  // q: 0 덮임 → 1 다 펴짐
  function book(c, q) {
    var B = img("book"); if (q >= 1) { var t = st.act; if (t && t.k === "turn") flip(c, sheet(st.page), sheet(st.page + 1), ease(t.t / TURN), 60, 660, 968); else part(c, sheet(st.page), 0, 0, BW, BH); return; }
    if (!B.ok || !img("cover").ok) return; var v = sheet(st.page), cs = Math.cos(q * Math.PI);
    if (q > 0) { c.save(); c.beginPath(); c.rect(MID, 0, BW - MID, BH); c.clip(); part(c, v, MID, 0, BW - MID, BH); c.fillStyle = "rgba(50,25,20," + 0.3 * (1 - q) + ")"; c.fillRect(MID, 32, 495, 656); c.restore(); }
    c.save(); c.translate(MID, 0); if (cs > 0) { c.scale(Math.max(0.01, cs), 1); c.translate(-MID, 0); coverPic(c); } else { c.scale(Math.max(0.01, -cs), 1); c.translate(-MID, 0); c.beginPath(); c.rect(0, 0, MID, BH); c.clip(); part(c, v, 0, 0, MID, BH); } c.restore();
  }

  // ── 도장 동작 (초) ──
  var OPEN = 0.95, TURN = 0.75, A = { in: 0.5, hover: 0.85, hit: 0.95, hold: 1.25, out: 1.75 }, M = { in: 0.5, hold: 1.5, out: 2.0 };
  function arm(c, t, miss) {
    var r = img("arm"); if (!r.ok) return; var x = 0, y = 0, z = 0, p;
    if (t < A.in) { p = ease(t / A.in); x = -760 * (1 - p); y = 430 * (1 - p); z = 1; }
    else if (miss) { if (t < M.hold) { p = (t - M.in) / (M.hold - M.in); x = Math.sin(p * Math.PI * 4) * 26 * (1 - p); y = 0; z = 1 - 0.35 * Math.sin(p * Math.PI); } else { p = ease((t - M.hold) / (M.out - M.hold)); x = -800 * p; y = 450 * p; z = 1; } }
    else if (t < A.hover) { p = (t - A.in) / (A.hover - A.in); z = 1 + 0.35 * ease(p); }
    else if (t < A.hit) { p = (t - A.hover) / (A.hit - A.hover); z = 1.35 * (1 - p * p); }
    else if (t < A.hold) z = 0;
    else { p = ease((t - A.hold) / (A.out - A.hold)); z = Math.min(1, p * 3); x = -800 * p; y = 450 * p; }
    var k = 1 + 0.10 * z, W = 1040 * k, H = W * r.img.height / r.img.width, X = SLOT.x + x, Y = SLOT.y + 40 + y;
    c.save(); c.globalAlpha = 0.26 - 0.08 * z; c.fillStyle = "#2c1420"; c.beginPath(); c.ellipse(X + 22 + 46 * z, Y - 4 + 40 * z, 104, 70, 0, 0, 7); c.fill(); c.restore();
    c.drawImage(r.img, X - W * 0.87, Y - 96 * z - H * 0.5667, W, H);
  }
  function burst(c, t) {      // 쾅 찍힌 순간: 종이 먼지와 별 조각
    var p = t / 0.7, i, a, d; if (p < 0 || p > 1) return; c.save(); c.globalAlpha = 1 - p; pen(c, "#fff", 8 * (1 - p)); c.beginPath(); c.arc(SLOT.x, SLOT.y, SLOT.r * (1.05 + p * 0.55), 0, 7); c.stroke();
    for (i = 0; i < 12; i++) { a = i / 12 * 6.283 + 0.2; d = SLOT.r * (1.1 + 1.0 * (1 - Math.pow(1 - p, 3))); star(c, SLOT.x + Math.cos(a) * d, SLOT.y + Math.sin(a) * d, (i % 3 ? 13 : 20) * (1 - p * 0.5), p * 3 + i); c.fillStyle = i % 2 ? "#ffd45e" : "#f08a4a"; c.fill(); pen(c, INK, 2.5); c.stroke(); } c.restore();
  }

  // ── 책상과 도크 ──
  function prop(c, n, x, y, w, rot) { var r = img(n); if (!r.ok) return; var h = w * r.img.height / r.img.width; c.save(); c.translate(x, y); c.rotate(rot || 0); c.save(); c.globalAlpha = 0.28; c.fillStyle = "#2c1018"; if (n !== "pen") { c.beginPath(); c.ellipse(w * 0.05, h * 0.07, w * 0.47, h * 0.45, 0, 0, 7); c.fill(); } c.restore(); c.drawImage(r.img, -w / 2, -h / 2, w, h); c.restore(); }
  function desk(c, w, h) {
    var r = img("desk"), k = L.k, B = L.book, bx = L.bx, by = L.by; if (r.ok) GB.sart.cover(c, r.img, 0, 0, w, h); else { c.fillStyle = "#9a5f38"; c.fillRect(0, 0, w, h); }
    var g = c.createRadialGradient(B.x + B.w * 0.5, B.y + B.h * 0.42, 20, B.x + B.w * 0.5, B.y + B.h * 0.5, Math.max(w, h) * 0.72); g.addColorStop(0, "rgba(255,226,160,.34)"); g.addColorStop(0.5, "rgba(255,190,110,.05)"); g.addColorStop(1, "rgba(40,16,36,.62)"); c.fillStyle = g; c.fillRect(0, 0, w, h);
    prop(c, "bills", bx + 1010 * k, by + 34 * k, 250 * k, 0.28); prop(c, "cup", bx + 1022 * k, by + 640 * k, 270 * k, 0.4); prop(c, "inkpad", bx + 10 * k, by + 655 * k, 250 * k, -0.12); prop(c, "coins", bx + 30 * k, by + 60 * k, 240 * k, -0.2); prop(c, "pen", bx + 700 * k, by + 700 * k, 330 * k, -0.05);
  }
  function dok(c, t) {
    var b = L.box, hm = GB.assets.load("room_home"), nm = "reg_dok_", im = GB.assets.load(nm + st.mood), H, k, P = st.plate, i; if (!im.ok) im = GB.assets.load(nm + "normal");
    c.save(); GB.assets.roundRect(c, b.x, b.y, b.w, b.h, 22); c.save(); c.shadowColor = "rgba(20,8,16,.55)"; c.shadowBlur = 16; c.shadowOffsetY = 6; c.fillStyle = "#4a3458"; c.fill(); c.restore(); c.clip();
    if (hm.ok) GB.sart.cover(c, hm.img, b.x - b.w * 0.5, b.y - 10, b.w * 2, b.h + 20); c.fillStyle = "rgba(44,26,66,.55)"; c.fillRect(b.x, b.y, b.w, b.h);
    var g = c.createRadialGradient(b.x + b.w / 2, b.y + b.h * 0.5, 8, b.x + b.w / 2, b.y + b.h * 0.5, b.w * 0.75); g.addColorStop(0, "rgba(255,214,150,.6)"); g.addColorStop(1, "rgba(255,214,150,0)"); c.fillStyle = g; c.fillRect(b.x, b.y, b.w, b.h);
    if (im.ok) { H = Math.min(b.w * 1.18 * im.img.height / im.img.width, (b.h - P) * 1.32); k = H / im.img.height; var hop = Math.sin(Math.min(1, st.pop) * Math.PI) * H * 0.03; c.translate(b.x + b.w / 2, b.y + b.h - P + H * 0.30 - hop); if (b.h - P > H * 0.92) c.translate(0, -(b.h - P - H * 0.92) * 0.5); c.scale(1, 1 + 0.007 * Math.sin(t * 2.2)); c.imageSmoothingQuality = "high"; c.drawImage(im.img, -im.img.width * k / 2, -H, im.img.width * k, H); }
    c.restore();
    // 아래쪽 판: 받은 별 셋
    GB.sart.box(c, b.x, b.y + b.h - P, b.w, P, 16, "#fff3d6", 3, "#5b3620"); for (i = 0; i < 3; i++) { var q = st.got[i], r = P * 0.31 * (q && q.v === 1 ? 1 + 0.5 * Math.max(0, 1 - (t - q.t) / 0.35) : 1); star(c, b.x + b.w / 2 + (i - 1) * P * 0.95, b.y + b.h - P / 2 + P * 0.03, r); c.fillStyle = q && q.v === 1 ? "#f6b92f" : "#e9d9b4"; c.fill(); pen(c, INK, 2.6); c.stroke(); }
    GB.assets.roundRect(c, b.x, b.y, b.w, b.h, 22); pen(c, "#5b3620", 4); c.stroke();
  }

  // ── 진행 ──
  function next() {
    if (!st || st.over) return; var q = st.L[++st.i]; if (!q) return; st.act = null; var k = q[0];
    if (k === "say") { st.mood = q[1]; st.pop = 0; st.n = 0; st.text = q[2]; type(); GB.sfx.play("say"); }
    else if (k === "end") finish();
    else if (k === "had") { got(q[1], 1, true); next(); }
    else { st.act = { k: k, i: q[1], t: 0 }; if (k !== "stamp" && k !== "miss") GB.sfx.play("page"); else st.mood = "normal"; wait(); }
  }
  function got(i, v, now) { st.done[i] = v; st.got[i] = { v: v, t: now ? -9 : st.now }; }
  function tick(dt) {
    var a = st.act; if (!a) return; var b = a.t; a.t += dt; function at(x) { return b < x && a.t >= x; }
    if (a.k === "open") { st.open = Math.min(1, a.t / OPEN); if (a.t > OPEN + 0.1) next(); }
    else if (a.k === "shut") { st.open = Math.max(0, 1 - a.t / OPEN); if (a.t > OPEN + 0.1) { GB.sfx.play("book"); next(); } }
    else if (a.k === "turn") { if (a.t > TURN) { st.page++; next(); } }
    else if (a.k === "stamp") { if (at(0.05)) GB.sfx.play("whoosh"); if (at(A.hit)) { got(a.i, 1); GB.sfx.play("stamp"); GB.cookKit.buzz(30); st.shake = 0.28; } if (at(A.hit + 0.2)) { GB.sfx.play("star" + (a.i + 1)); GB.sfx.play("perfect", 0.6); } if (a.t > A.out) next(); }
    else if (a.k === "miss") { if (at(0.05)) GB.sfx.play("whoosh"); if (at(M.in + 0.35)) { GB.sfx.play("alert", 0.5); st.mood = "surprised"; } if (at(M.hold)) got(a.i, 0); if (a.t > M.out) { GB.sfx.play("sigh"); next(); } }
  }
  function type() { if (!say || !st) return; var s = st.text || ""; say.tx.textContent = s.slice(0, Math.floor(st.n)); say.go.style.visibility = !st.over && !st.act && st.n >= s.length ? "" : "hidden"; }
  function wait() { if (say) say.go.style.visibility = "hidden"; }
  function tap() {
    if (!st || st.over || GB.currentName !== "chapter") return; if (st.act) { st.fast = true; return; }      // 움직이는 중에 누르면 빨리
    if (st.n < st.text.length) { st.n = st.text.length; type(); return; } next();
  }
  function finish() {
    if (!st || st.over) return; if (st.c.fail) { st.over = true; GB.scenes.settle.fail(); return; }
    var c = st.c, last = st.L[st.L.length - 2]; st.over = true; st.act = null; st.open = 1; st.page = 3; for (var i = 0; i < 3; i++) if (st.got[i] == null) got(i, c.stars[i], true); st.done = c.stars.slice(); st.mood = last[1]; st.text = last[2]; st.n = 999;
    if (!c.seen) GB.sfx.play(C.count(c) === 3 ? "fanfare" : "clear"); C.seen(); GB.scenes.chapter.panel(); GB.stage.requestDraw();
  }

  // ── 다시 하기 ──
  function redo(title, go) { ui.confirm(title, "지금 가게는 지워지고 그날 아침부터 다시 해요. 최고 기록 " + GB.ui.josa(C.stars(S().best ? S().best.n : 0), "은/는") + " 그대로 남아요.", "다시 하기", go); }
  // 1장을 마치면 '2장으로' (확장 공사 ₵6,000. 모자라면 도크가 빌려줘요)
  function toCh2() {
    var s = S(), lend = Math.max(0, GB.state.CH[2].fix - s.cash);
    ui.confirm("2장으로 넘어갈까요?", "광장 식당을 넓히는 확장 공사(수조석 둘, 베스파 홰대석 둘)에 " + GB.ui.josa(won(GB.state.CH[2].fix), "이/가") + " 들어요." + (lend ? " 모자란 " + GB.ui.josa(won(lend), "은/는") + " 도크가 빌려주고 2장 14일째에 20%를 붙여 받아요." : "") + " 1장 기록과 별은 그대로 남아요.", "2장으로", function () {
      var r = GB.ch.start(); if (!r) return; GB.sfx.play("fanfare"); GB.go("day");
    });
  }
  function buttons() {
    var s = S(), two = s.ch === 2, w = GB.state.weekSnap(), wk = w && w.day <= GB.state.RULES.lastDay && !w.failed && !w.chap && (w.ch || 1) === GB.ch.n() ? w : null, go2 = GB.ch.canGo();
    return [go2 ? ui.button("2장으로", toCh2, "wood go") : null, ui.button("계속 영업하기", function () { if (s.settledDay === s.day) GB.state.newDay(); GB.go("day"); }, go2 ? "wood" : "wood go"),
      wk ? ui.button(GB.ch.dt(wk.day) + "부터", function () { redo(GB.ch.dt(wk.day) + "부터 다시 할까요?", function () { GB.state.backToWeek(); GB.go("day"); }); }, "wood", "다시 하기") : null,
      two ? ui.button("2장 1일차부터", function () { redo("2장 1일차부터 다시 할까요?", function () { GB.ch.backToChap(); GB.go("day"); }); }, "wood", "다시 하기")
        : ui.button("1일차부터", function () { redo("1일차부터 다시 할까요?", function () { GB.state.reset(); GB.go("day"); }); }, "wood", "다시 하기"), ui.button("처음 화면으로", function () { GB.go("title"); }, "wood")].filter(Boolean);
  }

  GB.scenes.chapter = {
    title: "",
    enter: function () {
      var c = C.judge(); st = { c: c, L: lines(c), i: -1, page: 0, open: 0, n: 0, text: "", mood: "normal", pop: 1, act: null, done: [null, null, null], got: [null, null, null], buf: {}, now: 0, shake: 0, over: false, plate: 40 };
      ["desk", "book", "cover", "arm", "inkpad", "cup", "pen", "coins", "bills"].forEach(img); ["normal", "happy", "surprised", "angry"].forEach(function (m) { GB.assets.load("reg_dok_" + m); }); GB.assets.load("room_home"); Object.keys(RACE).forEach(function (r) { GB.spr.load(RACE[r][0], "s"); });
      if (c.seen) finish(); else { this.panel(); st.hold = 0.35; }
    },
    leave: function () { st = null; say = null; },
    panel: function () {
      if (!st) return; ui.setPanel([]); var f = GB.layout.safe(), q = L = layout(f.W, f.H), b = q.box, px = function (o) { return "left:" + o.x + "px;top:" + o.y + "px;width:" + o.w + "px;height:" + o.h + "px"; }, kids; st.buf = {}; st.plate = clamp(b.h * 0.16, 34, 58);
      say = { tx: E("div", { class: "chap-tx" }), go: E("div", { class: "chap-go", text: "눌러서 계속" }) }; say.go.style.visibility = "hidden";
      kids = [E("button", { type: "button", class: "chap-say", style: px(q.say), onclick: tap }, [E("div", { class: "reg-nm", text: "도크" }), say.tx, say.go]),
        E("div", { class: "chap-skip", style: "left:" + Math.max(b.x + 8, f.tlx) + "px;top:" + (b.y + 8) + "px" }, [E("button", { type: "button", class: "btn small", onclick: function (e) { e.stopPropagation(); if (!st.over) finish(); else { st.c.seen = false; GB.scenes.chapter.enter(); } } }, [st.over ? "다시 보기" : "건너뛰기"])])];
      if (st.over && !st.c.fail) { var bt = buttons(); kids.push(E("div", { class: "chap-btns" + (bt.length < 4 ? " two" : bt.length > 4 ? " five" : ""), style: px({ x: q.bx + 536 * q.k, y: q.by + 340 * q.k, w: 412 * q.k, h: 306 * q.k }) }, bt)); } if (st.over && st.c.fail) kids.pop();
      ui.setOverlay(kids); type();
    },
    resize: function () {},
    update: function (dt) {
      if (!st) return false; st.now += dt; st.pop = Math.min(1, st.pop + dt * 4); st.shake = Math.max(0, st.shake - dt); if (st.hold != null) { st.hold -= dt; if (st.hold <= 0 && img("book").ok && img("cover").ok || st.hold < -4) { st.hold = null; next(); } return true; }
      if (st.act) { tick(dt * (st.fast ? 2.4 : 1)); if (st && !st.act) st.fast = false; } else if (!st.over && st.n < st.text.length) { st.n += dt * 32; type(); } return true;
    },
    draw: function (c, w, h, t) {
      if (!st || !L) return; var q = L, a = st.act, sx = 0, sy = 0; if (st.shake > 0) { sx = Math.sin(st.now * 90) * 5 * st.shake / 0.28; sy = Math.cos(st.now * 77) * 6 * st.shake / 0.28; }
      c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.save(); c.translate(sx, sy); desk(c, w, h);
      c.save(); c.translate(q.bx - 247 * q.k * (1 - ease(st.open)), q.by); c.scale(q.k, q.k);
      c.fillStyle = "rgba(38,14,20,.36)"; var x0 = st.open < 0.5 ? MID : MID - 500 * Math.max(0, -Math.cos(st.open * Math.PI)); GB.assets.roundRect(c, x0 + 8, 46, 1002 - x0, 656, 24); c.fill();
      book(c, st.open); if (a && a.k === "stamp") { burst(c, a.t - A.hit); arm(c, a.t); } else if (a && a.k === "miss") arm(c, a.t, true); c.restore(); dok(c, st.now); c.restore();
    },
    tap: function () { tap(); },
    _st: function () { return st; }, _next: next,
  };
})();
