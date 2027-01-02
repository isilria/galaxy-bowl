/* 바 그림: 앞에서 본 물건 놓기, 잔 속 액체, 따르는 줄기, 손님. 자리는 조리대와 같은 단위(높이 1000u, 너비 1440u 이상)
   그림은 바닥 가운데가 기준이에요: put("glass_tall", x, 바닥 y). 액체는 잔 옆모습(PROF)을 따라 코드로 그려요 */
GB.night.art = (function () {
  var K = GB.cookKit, U = GB.sart, lw = K.lw, L = GB.nightArt, img = {}, PAD = 36, CZ = 0.974, SY = 0.225;
  function load(src) { var q = img[src]; if (!q) { q = img[src] = { im: new Image(), ok: false }; q.im.onload = function () { q.ok = true; GB.stage.requestDraw(); }; q.im.src = GB.config.assetDir + src + "?v=" + GB.config.version; } return q.ok ? q.im : null; }
  function pic(n) { return load("night/" + n + ".webp"); }
  // o: rot 기울기, py 도는 축 높이(바닥에서 위로 u), s 크기, a 진하기, mid 이면 (x, y)가 한가운데
  function put(c, n, x, y, o) { o = o || {}; var im = pic(n), q = L[n]; if (!im || !q) return; var s = o.s || 1; c.save(); c.translate(x, y); if (o.a != null) c.globalAlpha *= o.a; if (o.py) c.translate(0, -o.py * s); if (o.rot) c.rotate(o.rot); c.scale(o.flip ? -s : s, s); if (o.py) c.translate(0, o.py); c.drawImage(im, -q[0] / 2, o.mid ? -q[1] / 2 : PAD - q[1], q[0], q[1]); c.restore(); }
  // 위에서 본 것 (꼬치 조각은 조리대 그림과 바꿔 쓸 수 있어요)
  function food(c, id, v, x, y, o) { if (id === "sk_octo") { GB.night.octoBit(c, v, x, y, o); return; } if (id.indexOf("ck_") === 0) { GB.cookArt.food(c, id, v, x, y, o); return; } o = o || {}; var d = K.clamp(v / 0.8, 0, 1), b = K.clamp((v - 0.98) / 0.37, 0, 1), a = o.a == null ? 1 : o.a, p = function (n, al) { if (al > 0) put(c, id + "_" + n, x, y, { rot: o.rot, s: o.s, a: a * al, mid: true }); }; if (d < 1) p("raw", 1); p("done", d); p("burnt", b); }

  // 옆모습 [반지름, 높이] (night.py 와 같은 값). z0 = 속 바닥
  var PROF = { glass_tall: [[0.42, 0.16], [0.45, 0.25], [0.545, 2.04]], glass_coupe: [[0.1, 1.06], [0.24, 1.11], [0.60, 1.37], [0.82, 1.75], [0.89, 2.0]], glass_mug: [[0.55, 0.17], [0.585, 0.3], [0.605, 1.66]], glass_rock: [[0.59, 0.21], [0.625, 0.3], [0.68, 1.24]], mixglass: [[0.60, 0.2], [0.62, 0.3], [0.78, 2.54]], bl_jar: [[0.66, 0.25], [0.71, 0.4], [0.955, 2.92]] };
  function rad(P, z) { var i; if (z <= P[0][1]) return P[0][0]; for (i = 1; i < P.length; i++) if (z <= P[i][1]) return K.lerp(P[i - 1][0], P[i][0], (z - P[i - 1][1]) / (P[i][1] - P[i - 1][1])); return P[P.length - 1][0]; }
  function zAt(n, f) { var P = PROF[n]; return P[0][1] + (P[P.length - 1][1] - P[0][1]) * f; }      // 채운 정도 0~1 → 높이
  function surf(n, y, f, s) { return y - zAt(n, f) * 100 * CZ * (s || 1); }
  function shape(c, P) { var i, n = P.length, r = P[0][0] * 100; c.beginPath(); c.moveTo(-r, -P[0][1] * 100 * CZ); c.ellipse(0, -P[0][1] * 100 * CZ, r, r * SY, 0, Math.PI, 0, true); for (i = 1; i < n; i++) c.lineTo(P[i][0] * 100, -P[i][1] * 100 * CZ); for (i = n - 1; i >= 0; i--) c.lineTo(-P[i][0] * 100, -P[i][1] * 100 * CZ); c.closePath(); }
  // 잔 속: lay = [{ col, f 양 }] 아래부터. o.rot 기울면 윗면은 늘 수평. o.slosh 출렁임, o.inside(c, 윗면 y, 바닥 y, 반지름) 속에 든 것
  function liquid(c, n, x, y, lay, o) {
    o = o || {}; var P = PROF[n], s = o.s || 1, tot = lay.reduce(function (a, q) { return a + q.f; }, 0), rot = o.rot || 0; if (tot <= 0.004 && !o.inside) return;
    c.save(); c.translate(x, y); if (o.py) c.translate(0, -o.py * s); c.rotate(rot); c.scale(s, s); if (o.py) c.translate(0, o.py); c.save(); shape(c, P); c.clip(); var z0 = P[0][1], z1 = P[P.length - 1][1], yb = -z0 * 100 * CZ + 14, h = (z1 - z0) * 100 * CZ, i, acc = 0, ya, yt = yb - 14 - h * tot, R = rad(P, z0 + (z1 - z0) * tot) * 100;
    if (Math.abs(rot) > 0.02) {      // 기울었을 때: 가운데를 축으로 수평을 되돌려 그 아래를 채워요
      var cy = -(z0 + z1) / 2 * 100 * CZ, ex = Math.abs(Math.cos(rot)) * h / 2 + Math.abs(Math.sin(rot)) * P[P.length - 1][0] * 100, lv = ex - 2 * ex * Math.min(1, tot * 0.94 + 0.02); c.translate(0, cy); c.rotate(-rot); c.fillStyle = lay[lay.length - 1].col; c.fillRect(-300, lv, 600, 700); c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(-300, lv, 600, 7); c.restore(); c.restore(); return;
    }
    for (i = 0; i < lay.length; i++) { ya = yb - (i ? 14 : 0) - h * acc; acc += lay[i].f; var yc = yb - 14 - h * acc; c.fillStyle = lay[i].col; c.beginPath(); var rr = rad(P, z0 + (z1 - z0) * (acc - lay[i].f)) * 100, up = SY * rr; c.moveTo(-200, yc); c.lineTo(200, yc); c.lineTo(200, ya); if (i) c.ellipse(0, ya, rr, up, 0, 0, Math.PI); else c.lineTo(200, ya + 60); c.lineTo(-200, i ? ya : ya + 60); c.closePath(); c.fill(); if (i) { c.beginPath(); c.ellipse(0, ya, rr, up, 0, 0, Math.PI); c.lineWidth = 3; c.strokeStyle = "rgba(255,255,255,.35)"; c.stroke(); } }
    if (o.fizz) for (i = 0; i < 16; i++) { var k = ((o.t || 0) * (0.5 + (i % 5) * 0.12) + i * 0.37) % 1, bx = Math.sin(i * 5.1) * R * 0.75; c.beginPath(); c.arc(bx + Math.sin(k * 9 + i) * 3, yb - 20 - (yb - 20 - yt) * k, 2.5 + i % 3 * 1.4, 0, 7); c.lineWidth = 2; c.strokeStyle = "rgba(255,255,255,.8)"; c.stroke(); }
    if (o.inside) o.inside(c, yt, yb, R); c.restore();
    if (tot > 0.004) { var w = o.slosh || 0; c.save(); c.translate(0, yt); c.rotate(w * 0.10); c.beginPath(); c.ellipse(0, 0, R, R * SY, 0, 0, 7); c.fillStyle = K.mix(lay[lay.length - 1].col, "#ffffff", 0.28); c.fill(); c.lineWidth = 3; c.strokeStyle = "rgba(67,40,26,.35)"; c.stroke(); if (o.foam) { c.beginPath(); c.ellipse(0, -4, R * 0.96, R * SY * 0.96 + 4, 0, 0, 7); c.fillStyle = "rgba(255,255,255,.75)"; c.fill(); } c.restore(); }
    c.restore();
  }
  // 따르는 줄기: 병 입에서 윗면까지
  function stream(c, x0, y0, x1, y1, col, t, w) { w = w || 16; var a = [], i; for (i = 0; i <= 12; i++) { var u = i / 12; a.push([K.lerp(x0, x1, Math.min(1, u * 2.4)) + Math.sin(t * 26 + u * 9) * 2.5 * u, K.lerp(y0, y1, u * u * 0.55 + u * 0.45)]); } U.line(c, a, w + 9, K.INK); U.line(c, a, w, col); U.line(c, a.map(function (p) { return [p[0] - w * 0.2, p[1]]; }), w * 0.22, "rgba(255,255,255,.6)"); }
  function splash(c, x, y, r, t, col) { for (var i = 0; i < 5; i++) { var k = (t * 3.2 + i * 0.2) % 1; c.save(); c.globalAlpha = 1 - k; K.round(c, x + (i - 2) * r * 0.35 * (0.6 + k), y - Math.sin(k * Math.PI) * 26, 5.5 - k * 2, col, 2); c.restore(); } }
  function shadow(c, x, y, a) { K.shade(c, x + 10, y + 4, a, a * 0.24, 0.26); }

  // 바: 안쪽 벽과 카운터. HZ = 카운터가 시작하는 높이
  var HZ = 604;
  function bar(c, t, g) {
    var W = K.W, b = pic("back"), k = pic("counter"), cx = W / 2, q = Math.max(1, (W / 2 + 90) / 1200), i; c.fillStyle = "#3a2440"; c.fillRect(-80, -K.top - 80, W + 160, HZ + K.top + 90); if (b) { c.drawImage(b, cx - 1200 * q, HZ - 672, 2400 * q, 680); }
    var gr = c.createLinearGradient(0, -K.top - 60, 0, HZ); gr.addColorStop(0, "rgba(24,12,44,.42)"); gr.addColorStop(0.55, "rgba(24,12,44,.10)"); gr.addColorStop(1, "rgba(24,12,44,.30)"); c.fillStyle = gr; c.fillRect(-80, -K.top - 80, W + 160, HZ + K.top + 80);
    [-1020, -500, 500, 1020].forEach(function (d, j) { U.glow(c, cx + d, HZ - 490, 230, "255,190,110", 0.5 + 0.05 * Math.sin(t * 2.3 + j * 2)); }); for (i = 0; i < 12; i++) { var a = 0.5 + 0.5 * Math.sin(t * 1.7 + i * 2.2), sx = cx + [-762, 0, 762][i % 3] + Math.sin(i * 7.7) * 110, sy = HZ - 408 + Math.cos(i * 4.3) * 105; if (a > 0.75) K.star(c, sx, sy, 7 * a, "rgba(255,248,214," + (a - 0.4) + ")"); }
    if (g) g();
    if (k) { c.drawImage(k, 0, 0, k.width, k.height * 0.627, cx - 1200 * q, HZ, 2400 * q, 330); c.drawImage(k, 0, k.height * 0.525, k.width, k.height * 0.1, cx - 1200 * q, HZ + 326, 2400 * q, 48); } c.fillStyle = "#7d4a30"; c.fillRect(-80, HZ + 370, W + 160, 140 + K.top); U.line(c, [[-80, HZ + 370], [W + 80, HZ + 370]], lw(1), K.INK); U.line(c, [[-80, HZ], [W + 80, HZ]], lw(1.2), K.INK); c.fillStyle = "rgba(30,14,40,.18)"; c.fillRect(-80, HZ, W + 160, 26); U.glow(c, cx + 60, HZ + 170, 620, "255,205,130", 0.28);
  }
  // 가게 손님: 영업 화면에 앉아 있던 바로 그 사람 (움직임 그림을 크게)
  function patron(c, who, mood, x, y, h, t) { var S = GB.spr; if (!who || !S.has(who, "s")) return false; if (!S.ready(who, "s")) return true; var u = h / 1.24; c.save(); c.beginPath(); c.rect(x - h, y - h * 2, h * 2, h * 2); c.clip(); S.draw(c, who, "s", "i_se_" + mood, x, y + u * 0.62 + Math.sin(t * 2.1) * 4, u, {}); c.restore(); return true; }
  function guest(c, race, mood, x, y, h, t, who) { if (patron(c, who, mood, x, y, h, t)) return; var G = GB.night.data.GUEST[race], im = load(G.pic + mood + ".webp"); if (!im) return; var full = G.h > 300, H = full ? h * 1.5 : h, w = H * G.q / G.h, b = Math.sin(t * 2.1) * 4; c.save(); c.translate(x, y + b); c.drawImage(im, -w / 2, full ? -h : -h + 6, w, H); c.restore(); }
  return { put: put, food: food, pic: pic, load: load, liquid: liquid, zAt: zAt, surf: surf, PROF: PROF, stream: stream, splash: splash, shadow: shadow, bar: bar, guest: guest, HZ: HZ, SY: SY, rad: rad };
})();
