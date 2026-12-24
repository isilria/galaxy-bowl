/* 조리 소리 — 팬의 치지직부터 완성 종까지, 파일 없이 여기서 숫자로 빚어요 (0.8.16, 인계서 0-38)
   - 0.8.23부터 팬 굽기, 촤아, 뒤집기, 꼬치, 파·감자 썰기, 달걀, 붓기, 소스는 js/snd/real.js 의 견본이 대신 나요. 여기 것은 견본을 못 받았을 때 나요
   - 지글지글은 '이어지는 잡음'이 아니라 작은 기름방울이 1초에 수백 개 터지는 소리예요. 그래서 방울(grain)을 흩뿌리고, 큰 방울(pop)을 드문드문 섞어요
   - 이어지는 소리(bed)는 2.6초 조각이고 앞뒤 0.45초가 비스듬해서, 겹쳐 이으면 끊긴 데가 안 들려요. 잇는 일은 js/sound.js 의 bed 가 해요
   - 폰 스피커는 500Hz 아래를 거의 못 내요. 그래서 끓는 소리도 500Hz 위에 두었어요
   - 한 소리에 모양이 두세 가지씩 있고, 바로 앞에 낸 것은 다시 안 골라요
   GB.sfx.add({ 이름: { n 가짓수, gap 최소 간격(초), gen(번호) → 숫자 줄 } }) */
(function () {
  var R = 44100, PI2 = Math.PI * 2, SEG = 2.6, FADE = 0.45, seed = 1;
  function rnd() { seed = Math.imul(seed, 1664525) + 1013904223 | 0; return (seed >>> 0) / 4294967296; }
  function noise() { seed = Math.imul(seed, 1664525) + 1013904223 | 0; return seed / 2147483648; }
  function rr(a, b) { return a + rnd() * (b - a); }
  function rl(a, b) { return a * Math.pow(b / a, rnd()); }      // 높이는 비율로 고르게
  function buf(s) { return new Float32Array(Math.round(R * s)); }
  // 빚는 도구 ─────────────────
  // 방울 하나: 울리다 잦아드는 소리. bend 는 끝에서 높이가 몇 배인지 (물방울은 위로 휘어요)
  function ring(d, t, f, tau, a, bend) {      // 사인을 매번 부르지 않고 두 수를 돌려서 빨라요
    var i0 = Math.round(t * R), n = Math.min(d.length - i0, Math.round(tau * R * 5)), w = PI2 * f / R, i, e = Math.exp(-1 / (tau * R)), on = Math.min(24, n >> 2) || 1, x = rnd() < 0.5 ? a : -a, y = 0, c = e * Math.cos(w), s = e * Math.sin(w), t0;
    if (i0 < 0 || n < 1) return;
    for (i = 0; i < n; i++) { if (bend && (i & 31) === 31) { t0 = w * (1 + (bend - 1) * i / n); c = e * Math.cos(t0); s = e * Math.sin(t0); } t0 = x * c - y * s; y = x * s + y * c; x = t0; d[i0 + i] += i < on ? y * i / on : y; }
  }
  function tick(d, t, dur, a) { var i0 = Math.round(t * R), n = Math.min(d.length - i0, Math.round(dur * R * 4)), e = 1, de = Math.exp(-1 / (dur * R)), p = 0, x; if (i0 < 0) return; for (var i = 0; i < n; i++) { x = noise(); d[i0 + i] += a * e * (x - p) * 0.7; p = x; e *= de; } }
  // 거른 잡음. env(0~1 자리) → 크기, f 는 [처음, 끝]
  function hiss(d, t, dur, kind, f, q, env) {
    var i0 = Math.round(t * R), n = Math.min(d.length - i0, Math.round(dur * R)), b0, b1, b2, a1, a2, x1 = 0, x2 = 0, y1 = 0, y2 = 0, g = 0, f0 = f[0], f1 = f[1] || f0;
    for (var i = 0; i < n; i++) {
      if (i % 64 === 0) { var k = i / n, w = PI2 * f0 * Math.pow(f1 / f0, k) / R, c = Math.cos(w), al = Math.sin(w) / (2 * q), n0 = 1 + al; a1 = -2 * c / n0; a2 = (1 - al) / n0; if (kind === "hp") { b0 = b2 = (1 + c) / 2 / n0; b1 = -(1 + c) / n0; } else if (kind === "lp") { b0 = b2 = (1 - c) / 2 / n0; b1 = (1 - c) / n0; } else { b0 = al / n0; b2 = -b0; b1 = 0; } g = env ? env(k) : 1; }
      var x = noise(), y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; d[i0 + i] += y * g;
    }
  }
  // 느릿느릿 일렁이는 값 (0~1)
  function sway(rate) { var p = []; for (var i = 0; i < 64; i++) p.push(rnd()); return function (t) { var x = t * rate, i = Math.floor(x), k = x - i; k = k * k * (3 - 2 * k); return p[i & 63] * (1 - k) + p[i + 1 & 63] * k; }; }
  // 흩뿌리기: 1초에 rate 개. env(t) 로 빽빽함과 크기를 함께
  function scatter(dur, rate, fn, env) { var t = 0; while (true) { t += -Math.log(1 - rnd()) / rate; if (t >= dur) return; var e = env ? env(t) : 1; if (rnd() < e) fn(t, e); } }
  function up(k, a) { return k < a ? k / a : 1; }
  function dec(at, len) { return function (k) { return up(k, at) * Math.exp(-(Math.max(0, k - at)) * len) * Math.min(1, (1 - k) * 8); }; }
  function filt(d, kind, f, q) { var w = PI2 * f / R, c = Math.cos(w), al = Math.sin(w) / (2 * q), n0 = 1 + al, a1 = -2 * c / n0, a2 = (1 - al) / n0, b0 = (kind === "hp" ? 1 + c : 1 - c) / 2 / n0, b1 = (kind === "hp" ? -2 : 2) * b0, x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (var i = 0; i < d.length; i++) { var x = d[i], y = b0 * x + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; d[i] = y; } return d; }
  function rms(d) { var s = 0; for (var i = 0; i < d.length; i++) s += d[i] * d[i]; return Math.sqrt(s / d.length); }
  // 봉우리는 둥글게 눌러요. top 을 넘지 않아요
  function soft(d, k, top) { for (var i = 0; i < d.length; i++) d[i] = top * Math.tanh(d[i] * k / top); return d; }
  // 한 번 나는 소리 마무리: 가장 센 50ms 의 크기를 db 로
  function shot(d, db, top) { filt(d, "hp", 230, 0.7); var w = 2205, s = 0, m = 0; for (var i = 0; i < d.length; i++) { s += d[i] * d[i]; if (i >= w) s -= d[i - w] * d[i - w]; if (s > m) m = s; } var o = Math.min(d.length, 200); for (i = 0; i < o; i++) d[d.length - 1 - i] *= i / o; return soft(d, Math.pow(10, db / 20) / Math.sqrt(m / w), top || 0.5); }
  // 이어지는 소리 마무리: 전체 크기를 맞추고 앞뒤를 비스듬히 (겹치면 크기가 그대로)
  function bed(d, db) { filt(d, "hp", 260, 0.7); soft(d, Math.pow(10, db / 20) / rms(d), 0.34); var n = Math.round(FADE * R); for (var i = 0; i < n; i++) { var g = Math.sin(i / n * Math.PI / 2); d[i] *= g; d[d.length - 1 - i] *= g; } return d; }

  // 팬 ─────────────────
  // 기름방울: h 잔잔한 '쉬', n 1초에 방울 몇 개, f 높이, p 큰 방울 몇 개, pf 큰 방울 높이, pa 크기, dry 면 겹쳐 튐(타닥)
  function oil(d, o, env) {
    var dur = d.length / R, a = sway(5.5), b = sway(1.6), w = function (t) { return (0.5 + 0.5 * a(t)) * (0.7 + 0.3 * b(t)) * (env ? env(t) : 1); };
    if (o.h) { hiss(d, 0, dur, "bp", [o.hf || 5200, 0], 0.55, function (k) { return o.h * w(k * dur); }); hiss(d, 0, dur, "bp", [o.hf ? o.hf * 0.45 : 2400, 0], 0.8, function (k) { return o.h * 0.45 * w(k * dur); }); }
    scatter(dur, o.n, function (t) { ring(d, t, rl(o.f[0], o.f[1]), rr(0.0003, 0.0014), 0.05 + 0.3 * Math.pow(rnd(), 4) * (o.g || 1)); }, w);
    scatter(dur, o.p, function (t) { var n = o.dry && rnd() < 0.45 ? 2 + Math.floor(rnd() * 3) : 1, u = t; while (n--) { var g = o.pa * (0.35 + 0.65 * rnd()); tick(d, u, 0.0005, g * 0.7); ring(d, u, rl(o.pf[0], o.pf[1]), rr(0.0012, 0.004), g); if (rnd() < 0.5) ring(d, u + 0.0006, rl(3500, 7500), 0.0009, g * 0.5); u += rr(0.018, 0.07); } }, env);
  }
  var PAN = [0,
    { h: 0.05, hf: 4800, n: 230, f: [2600, 7500], p: 3, pf: [1100, 3000], pa: 0.35 },                      // 1 약한 불 지글지글
    { h: 0.10, hf: 5000, n: 480, f: [2400, 8200], p: 6, pf: [1100, 3300], pa: 0.42 },                      // 2 달아오르는 중
    { h: 0.17, hf: 5400, n: 850, f: [2300, 9000], p: 10, pf: [1100, 3600], pa: 0.5, g: 1.2 },              // 3 센 불 치지지직
    { h: 0.21, hf: 4900, n: 950, f: [1900, 8600], p: 19, pf: [900, 3400], pa: 0.62, g: 1.6 },              // 4 노릇노릇, 더 거칠게
    { h: 0.05, hf: 3800, n: 170, f: [1700, 6000], p: 21, pf: [800, 2900], pa: 0.75, dry: 1 }];             // 5 타기 직전 타닥타닥
  var PDB = [0, -31.5, -27.5, -24, -21.5, -23], S = {};
  [1, 2, 3, 4, 5].forEach(function (l) { S["bed_pan" + l] = { n: 3, bed: 1, gen: function () { var d = buf(SEG); oil(d, PAN[l]); return bed(d, PDB[l]); } }; });
  // 재료가 닿는 순간 촤아
  S.sear = { n: 2, gap: 0.25, gen: function (v) { var d = buf(1.15), L = v ? 4.2 : 5; ring(d, 0.004, 420, 0.02, 0.5); hiss(d, 0, 1.15, "hp", [1500, 3800], 0.6, function (k) { return up(k, 0.02) * (0.75 * Math.exp(-k * L) + 0.14 * (1 - k)); }); oil(d, { h: 0, n: 1900, f: [1900, 9000], p: 30, pf: [900, 3200], pa: 0.6, g: 1.6 }, function (t) { return up(t, 0.02) * Math.exp(-t * 2.6) * Math.min(1, (1.15 - t) * 5); }); filt(d, "lp", 9500, 0.6); return shot(d, -13.5); } };
  // 뒤집기: 휙, 찰싹, 치이익
  S.turn = { n: 3, gap: 0.12, gen: function (v) { var d = buf(0.85), t = 0.12 + v * 0.012; hiss(d, 0, 0.13, "bp", [650, 2300], 1.3, function (k) { return 0.4 * Math.sin(k * Math.PI); }); ring(d, t, 380 + v * 40, 0.018, 0.5); ring(d, t, 900 + v * 70, 0.012, 0.35); tick(d, t, 0.004, 0.4); hiss(d, t, 0.7, "hp", [2100 + v * 150, 3600], 0.6, dec(0.03, 5)); oil(d, { h: 0, n: 1500, f: [2100, 9000], p: 22, pf: [1000, 3300], pa: 0.5, g: 1.4 }, function (u) { return u < t ? 0 : Math.exp(-(u - t) * 5) * Math.min(1, (0.85 - u) * 8); }); filt(d, "lp", 9800, 0.6); return shot(d, -14); } };
  // 꾹 누르기 치이이익
  S.press = { n: 2, gap: 0.3, gen: function (v) { var d = buf(1.1), a = sway(14); hiss(d, 0, 1.1, "bp", [4300 + v * 400, 5400], 0.7, function (k) { return Math.min(1, k * 9) * Math.pow(1 - k, 1.4) * (0.7 + 0.5 * a(k)); }); hiss(d, 0, 1.1, "bp", [2000, 2500], 1.2, function (k) { return 0.4 * Math.min(1, k * 7) * Math.pow(1 - k, 1.6); }); oil(d, { h: 0, n: 1300, f: [2000, 8500], p: 16, pf: [900, 3000], pa: 0.45 }, function (t) { return Math.min(1, t * 8) * Math.pow(1 - t / 1.1, 1.5); }); return shot(d, -14.5); } };
  // 팬 흔들기 촤르륵
  S.rattle = { n: 4, gap: 0.17, gen: function (v) { var d = buf(0.34), t = 0, dir = v % 2; hiss(d, 0, 0.32, "bp", dir ? [2200, 3600] : [3600, 2300], 0.8, function (k) { return 0.3 * Math.sin(Math.pow(k, 0.7) * Math.PI); }); while (t < 0.25) { var k = t / 0.25, g = Math.sin(Math.pow(k, 0.6) * Math.PI) * rr(0.25, 0.6); ring(d, t, rl(1300, 3900), rr(0.002, 0.006), g); ring(d, t, rl(620, 1000), 0.006, g * 0.6); t += rr(0.009, 0.026); } return shot(d, -18.5); } };
  // 팬을 뺐을 때 잦아드는 소리. 이어지는 소리를 끌 때 저절로 나요
  function fall(o, db, len) { return function () { var d = buf(len), e = function (t) { return Math.min(1, t * 18) * Math.exp(-t * 3.4 / len) * Math.min(1, (len - t) * 6); }; oil(d, o, e); return shot(d, db, 0.34); }; }
  S.end_pan = { n: 1, gap: 0.3, gen: fall(PAN[2], -27, 0.95) };

  // 튀김 ─────────────────
  function fat(d, o, env) {      // 기름 속 거품: 위로 휘는 방울이 빽빽하게
    var dur = d.length / R, a = sway(7), w = function (t) { return (0.55 + 0.45 * a(t)) * (env ? env(t) : 1); };
    hiss(d, 0, dur, "bp", [o.hf, 0], 0.6, function (k) { return o.h * w(k * dur); }); scatter(dur, o.n, function (t) { ring(d, t, rl(o.f[0], o.f[1]), rr(0.0015, 0.006), 0.06 + 0.3 * Math.pow(rnd(), 3), 1.5); }, w); scatter(dur, o.p, function (t) { ring(d, t, rl(700, 1500), rr(0.006, 0.012), 0.35 * rr(0.4, 1), 1.7); }, env);
  }
  var FRY = [0, { h: 0.16, hf: 4200, n: 520, f: [900, 4200], p: 16 }, { h: 0.11, hf: 5600, n: 420, f: [1900, 6800], p: 7 }];      // 1 물기 많은 촤르르, 2 겉이 바삭해진 높은 소리
  [1, 2].forEach(function (l) { S["bed_fry" + l] = { n: 3, bed: 1, gen: function () { var d = buf(SEG); fat(d, FRY[l]); return bed(d, l === 1 ? -23.5 : -25); } }; });
  S.dropin = { n: 2, gap: 0.2, gen: function () { var d = buf(1); hiss(d, 0, 1, "hp", [1700, 3200], 0.6, function (k) { return up(k, 0.05) * Math.exp(-k * 4) * Math.min(1, (1 - k) * 6) * 0.7; }); fat(d, { h: 0.05, hf: 4000, n: 1100, f: [800, 5200], p: 40 }, function (t) { return up(t, 0.04) * Math.exp(-t * 2.4) * Math.min(1, (1 - t) * 5); }); filt(d, "lp", 7800, 0.6); return shot(d, -14); } };
  S.end_fry = { n: 1, gap: 0.3, gen: function () { var d = buf(0.9); fat(d, FRY[2], function (t) { return Math.min(1, t * 18) * Math.exp(-t * 4) * Math.min(1, (0.9 - t) * 6); }); for (var i = 0; i < 5; i++) ring(d, 0.3 + i * rr(0.08, 0.12), rl(900, 1500), 0.012, 0.12, 1.6); return shot(d, -27, 0.34); } };
  S.basket = { n: 3, gap: 0.1, gen: function (v) { var d = buf(0.26); [0, 0.07].forEach(function (t, i) { var g = i ? 0.4 : 1, q = 1 + v * 0.04; tick(d, t, 0.002, 0.4 * g); ring(d, t, 860 * q, 0.02, 0.4 * g); ring(d, t, 2140 * q, 0.022, 0.3 * g); ring(d, t, 3420 * q, 0.016, 0.2 * g); ring(d, t, 5250 * q, 0.01, 0.1 * g); }); return shot(d, -18.5); } };      // 뜰채 탁탁, 쟁반

  // 끓이기 ─────────────────
  function boil(d, n, f, len, wash) { var dur = d.length / R, a = sway(4); if (wash) hiss(d, 0, dur, "bp", [1300, 0], 0.7, function (k) { return wash * (0.4 + 0.6 * a(k * dur)); }); scatter(dur, n, function (t) { var F = rl(f[0], f[1]); ring(d, t, F, rr(len[0], len[1]), 0.15 + 0.5 * Math.pow(rnd(), 2), rr(1.3, 1.9)); if (rnd() < 0.25) ring(d, t + 0.02, F * 2.2, 0.004, 0.12, 1.3); }, function (t) { return 0.45 + 0.55 * a(t); }); }
  var BOIL = [0, [26, [520, 1150], [0.009, 0.018], 0.05], [44, [480, 1350], [0.008, 0.017], 0.04], [105, [430, 1700], [0.006, 0.015], 0.13]];
  [1, 2, 3].forEach(function (l) { S["bed_boil" + l] = { n: 3, bed: 1, gen: function () { var d = buf(SEG), q = BOIL[l]; boil(d, q[0], q[1], q[2], q[3]); return bed(d, [0, -28, -25, -23][l]); } }; });
  S.stir = { n: 3, gap: 0.3, gen: function (v) { var d = buf(0.42); hiss(d, 0, 0.4, "bp", v % 2 ? [650, 1500] : [1400, 750], 1.1, function (k) { return 0.6 * Math.pow(Math.sin(k * Math.PI), 1.5); }); boil(d, 26, [500, 1300], [0.007, 0.014], 0); d[0] = 0; return shot(d, -21); } };
  S.blup = { n: 3, gap: 0.06, gen: function (v) { var d = buf(0.16); ring(d, 0, 520 + v * 90, 0.02, 0.8, 2.3); tick(d, 0.045, 0.002, 0.25); ring(d, 0.045, 1500 + v * 160, 0.007, 0.3, 1.5); return shot(d, -15.5); } };
  S.end_boil = { n: 1, gap: 0.3, gen: function () { var d = buf(0.9); for (var i = 0; i < 12; i++) ring(d, 0.02 + 0.8 * Math.pow(i / 12, 1.4), rl(520, 1200), 0.012, 0.6 * (1 - i / 13), 1.6); return shot(d, -26, 0.34); } };

  // 돌솥, 석쇠 ─────────────────
  var STONE = [0, { h: 0.07, hf: 3700, n: 420, f: [1300, 5200], p: 11, pf: [800, 2400], pa: 0.5 }, { h: 0.2, hf: 4600, n: 800, f: [1500, 7500], p: 17, pf: [800, 2700], pa: 0.6, g: 1.3 }];
  [1, 2].forEach(function (l) { S["bed_stone" + l] = { n: 2, bed: 1, gen: function () { var d = buf(SEG); oil(d, STONE[l]); return bed(d, l === 1 ? -26 : -23.5); } }; });
  function coal(d, l) {      // 숯: 타닥, 그리고 기름 떨어지는 짧은 치익
    oil(d, { h: l === 1 ? 0.045 : 0.13, hf: 3900, n: l === 1 ? 150 : 420, f: [1900, 7000], p: l === 1 ? 8 : 15, pf: [900, 3300], pa: 0.7, dry: 1 }); var t = rr(0.1, 0.5), dur = d.length / R; while (t < dur - 0.4) { var n = rr(0.14, 0.34), g = rr(0.18, 0.4); hiss(d, t, n, "hp", [2600, 4200], 0.6, function (k) { return g * up(k, 0.08) * Math.pow(1 - k, 1.6); }); t += n + rr(0.15, l === 1 ? 0.75 : 0.35); }
  }
  [1, 2].forEach(function (l) { S["bed_grill" + l] = { n: 3, bed: 1, gen: function () { var d = buf(SEG); coal(d, l); filt(d, "lp", 7500, 0.6); return bed(d, l === 1 ? -26 : -23.5); } }; });
  S.end_stone = { n: 1, gap: 0.3, gen: fall(STONE[1], -27, 0.95) }; S.end_grill = { n: 1, gap: 0.3, gen: fall({ h: 0.05, hf: 3900, n: 150, f: [1900, 7000], p: 12, pf: [900, 3300], pa: 0.6, dry: 1 }, -27, 0.9) };
  S.flare = { n: 2, gap: 0.3, gen: function (v) { var d = buf(0.8), a = sway(16); hiss(d, 0, 0.8, "bp", [520, 1000 + v * 200], 0.6, function (k) { return Math.min(1, k * 7) * Math.pow(1 - k, 1.3) * (0.6 + 0.7 * a(k * 0.8)); }); hiss(d, 0.02, 0.6, "hp", [3000, 4500], 0.6, dec(0.06, 5)); oil(d, { h: 0, n: 200, f: [1900, 7000], p: 26, pf: [900, 3000], pa: 0.6, dry: 1 }, function (t) { return Math.exp(-t * 3) * Math.min(1, (0.8 - t) * 6); }); filt(d, "lp", 6500, 0.6); return shot(d, -15); } };      // 기름에 불이 확
  S.ignite = { n: 1, gap: 0.3, gen: function () { var d = buf(0.75); [0, 0.075, 0.15].forEach(function (t) { tick(d, t, 0.0012, 0.5); ring(d, t, 3300, 0.003, 0.25); }); hiss(d, 0.17, 0.55, "bp", [520, 900], 0.7, function (k) { return 1.4 * up(k, 0.12) * Math.pow(1 - k, 1.8); }); hiss(d, 0.18, 0.5, "hp", [2600, 3600], 0.6, function (k) { return 0.18 * up(k, 0.15) * Math.pow(1 - k, 1.5); }); return shot(d, -16); } };      // 틱틱 화륵

  // 도마 ─────────────────
  function board(d, t, q, g, tau) { [[640, 0.55], [990, 0.5], [1620, 0.35], [2500, 0.18]].forEach(function (m) { ring(d, t, m[0] * q, tau * (1 - m[0] / 4200), m[1] * g); }); tick(d, t, 0.0012, 0.5 * g); }
  function crunch(d, t, len, n, f, g) { for (var i = 0; i < n; i++) { var u = t + len * Math.pow(i / n, 1.2) + rr(0, 0.003); tick(d, u, rr(0.0008, 0.002), g * rr(0.4, 1)); ring(d, u, rl(f[0], f[1]), rr(0.001, 0.003), g * rr(0.3, 0.8)); } }
  var CUT = {
    leaf: function (d, q) { hiss(d, 0, 0.045, "bp", [3800 * q, 5200 * q], 0.8, function (k) { return 0.8 * (1 - k); }); crunch(d, 0, 0.036, 9, [2600, 6500], 0.9); board(d, 0.038, q, 0.55, 0.013); },                       // 파·고추: 아삭
    hard: function (d, q) { hiss(d, 0, 0.04, "bp", [1500, 2700], 1, function (k) { return 0.7 * (1 - k); }); crunch(d, 0, 0.03, 4, [1200, 3200], 0.6); board(d, 0.032, q * 1.12, 1.1, 0.018); },      // 감자: 탁
    meat: function (d, q) { hiss(d, 0, 0.09, "bp", [950, 560], 0.9, function (k) { return 0.9 * Math.sin(k * Math.PI); }); hiss(d, 0.01, 0.06, "bp", [2600, 1700], 1, function (k) { return 0.25 * (1 - k); }); board(d, 0.075, q * 0.86, 0.6, 0.016); },      // 고기: 스윽 턱
    bread: function (d, q) { [0, 0.075].forEach(function (t) { hiss(d, t, 0.065, "bp", [3300 * q, 4600 * q], 0.9, function (k) { return 0.55 * Math.sin(k * Math.PI); }); crunch(d, t, 0.055, 9, [2300, 6000], 0.3); }); board(d, 0.15, q * 0.92, 0.45, 0.013); },      // 빵: 사각사각
  };
  Object.keys(CUT).forEach(function (k) { S["cut_" + k] = { n: 4, gap: 0.05, gen: function (v) { var d = buf(0.26); CUT[k](d, [1, 0.94, 1.06, 0.98][v]); return shot(d, k === "meat" ? -15 : -14.5); } }; });
  S.mash = { n: 3, gap: 0.08, gen: function (v) { var d = buf(0.24); hiss(d, 0, 0.2, "bp", v % 2 ? [560, 1150] : [1050, 620], 1.4, function (k) { return Math.pow(Math.sin(k * Math.PI), 0.8); }); for (var i = 0; i < 5; i++) ring(d, 0.02 + i * rr(0.02, 0.035), rl(600, 1500), 0.006, 0.3, 1.5); board(d, 0.015, 0.8, 0.25, 0.012); return shot(d, -16); } };
  S.put = { n: 4, gap: 0.06, gen: function (v) { var d = buf(0.2), q = [1, 0.92, 1.08, 1.02][v]; [0, 0.05 + v * 0.008].forEach(function (t, i) { var g = i ? 0.35 : 1; ring(d, t, 640 * q, 0.017, 0.7 * g, 0.85); ring(d, t, 1130 * q, 0.012, 0.5 * g); ring(d, t, 1900 * q, 0.006, 0.25 * g); tick(d, t, 0.002, 0.25 * g); }); return shot(d, -16.5); } };      // 재료 툭
  S.egg = { n: 2, gap: 0.1, gen: function (v) { var d = buf(0.36); tick(d, 0, 0.0015, 0.7); ring(d, 0, 1900 + v * 200, 0.006, 0.6); crunch(d, 0.07, 0.05, 8, [2200, 5800], 0.45); ring(d, 0.19, 620, 0.018, 0.6, 0.7); ring(d, 0.215, 900, 0.01, 0.3, 1.5); return shot(d, -15.5); } };

  // 담기 ─────────────────
  S.scrape = { n: 4, gap: 0.12, gen: function (v) { var d = buf(0.3), L = 0.2 + v * 0.02, r = 95 + v * 17, f = [2500, 3100, 2750, 2300][v]; hiss(d, 0, L, "bp", [f, f * 1.35], 1.6, function (k) { return Math.pow(Math.sin(k * Math.PI), 0.7) * (0.55 + 0.45 * Math.sin(k * L * r * PI2)); }); hiss(d, 0, L, "bp", [f * 2.1, f * 2.5], 2, function (k) { return 0.25 * Math.sin(k * Math.PI); }); ring(d, 0.004, 2960 + v * 90, 0.03, 0.1); for (var i = 0; i < 4; i++) { var t = L * 0.6 + i * rr(0.018, 0.03); ring(d, t, rl(500, 950), 0.008, rr(0.15, 0.35)); } return shot(d, -18); } };      // 긁어 담기 스윽, 투두둑
  S.pour = { n: 3, gap: 0.16, gen: function (v) { var d = buf(0.5), e = function (t) { return Math.min(1, t * 20) * Math.min(1, (0.5 - t) * 5); }; hiss(d, 0, 0.5, "bp", [2100, 2900], 0.7, function (k) { return 0.22 * e(k * 0.5); }); scatter(0.46, 130, function (t) { ring(d, t, rl(520, 1500) * (0.85 + 0.5 * t + v * 0.05), rr(0.005, 0.013), 0.1 + 0.4 * rnd() * rnd(), 1.6); }, e); return shot(d, -18.5); } };      // 붓기 졸졸
  S.squirt = { n: 3, gap: 0.12, gen: function (v) { var d = buf(0.24); hiss(d, 0, 0.22, "bp", [820 + v * 90, 1500 + v * 120], 1.7, function (k) { return Math.pow(Math.sin(k * Math.PI), 0.8) * (0.75 + 0.25 * Math.sin(k * 60)); }); for (var i = 0; i < 4; i++) ring(d, 0.03 + i * rr(0.03, 0.045), rl(700, 1500), 0.005, 0.2, 1.4); return shot(d, -20); } };      // 소스 쭈욱
  S.plate = { n: 3, gap: 0.08, gen: function (v) { var d = buf(0.42), q = [1, 1.05, 0.96][v]; [0, 0.055, 0.092].forEach(function (t, i) { var g = [1, 0.4, 0.18][i]; tick(d, t, 0.0009, 0.35 * g); [[780, 0.018, 0.4], [1480, 0.05, 0.42], [2710, 0.042, 0.34], [4230, 0.026, 0.2], [6050, 0.014, 0.1]].forEach(function (m) { ring(d, t, m[0] * q, m[1], m[2] * g); }); }); return shot(d, -16.5); } };      // 접시 달그락
  S.bell = { n: 1, gap: 0.5, gen: function () { var d = buf(1.5); tick(d, 0, 0.0008, 0.3); [[1568, 0.24, 0.3], [2093, 0.34, 0.62], [2099, 0.36, 0.4], [4215, 0.2, 0.26], [6290, 0.1, 0.1], [8450, 0.05, 0.05]].forEach(function (m) { ring(d, 0, m[0], m[1], m[2]); }); return shot(d, -15); } };      // 완성 땡

  // 가스레인지 레버: 딸깍 누르기, 점화 틱 (이어서 ignite 가 화륵)
  S.gasknob = { n: 2, gap: 0.1, gen: function (v) { var d = buf(0.16); tick(d, 0, 0.0014, 0.5); ring(d, 0, 430 + v * 25, 0.016, 0.7, 0.85); ring(d, 0.002, 1180, 0.008, 0.4); tick(d, 0.055, 0.001, 0.35); ring(d, 0.055, 760 + v * 40, 0.01, 0.45); return shot(d, -18); } };
  S.gastick = { n: 3, gap: 0.05, gen: function (v) { var d = buf(0.07); tick(d, 0, 0.0012, 0.6); ring(d, 0, 3300 + v * 120, 0.0035, 0.35); ring(d, 0.001, 1700, 0.004, 0.25); return shot(d, -17); } };
  // 다 됐어요 벨 (js/cook/bell.js): 꼭지가 딸깍, 땡! 하고 길게. 새 소리는 맨 끝에 (앞에 끼우면 다른 소리의 씨앗이 밀려요)
  S.deskbell = { n: 1, gap: 0.25, gen: function () { var d = buf(1.8); tick(d, 0, 0.0012, 0.6); ring(d, 0, 620, 0.01, 0.4, 0.85); [[2093, 0.5, 0.75], [2101, 0.55, 0.45], [4186, 0.26, 0.3], [5590, 0.2, 0.22], [7830, 0.1, 0.12], [1046, 0.14, 0.16]].forEach(function (m) { ring(d, 0.012, m[0], m[1], m[2]); }); return shot(d, -14); } };

  Object.keys(S).forEach(function (k, i) { var g = S[k].gen; S[k].gen = function (v) { seed = 7919 * (i + 1) + 104729 * (v + 1); for (var j = 0; j < 5; j++) rnd(); return g(v); }; });      // 늘 같은 소리가 나오게 (잰 값이 폰마다 같아요)
  GB.sfx.add(S); GB.sfx.seg(SEG, FADE); var MINE = Object.keys(S);
  // 가게, 전투, 단추 소리(js/snd/)도 같은 도구로 빚어요
  GB.sndKit = { R: R, S: S, SEG: SEG, buf: buf, rnd: rnd, noise: noise, rr: rr, rl: rl, ring: ring, tick: tick, hiss: hiss, sway: sway, scatter: scatter, up: up, dec: dec, filt: filt, rms: rms, soft: soft, bed: bed, oil: oil, board: board, crunch: crunch, coal: coal,
    seed: function (i, v) { seed = 7919 * i + 104729 * (v + 1); for (var j = 0; j < 5; j++) rnd(); } };

  // 조리 화면이 쓰는 묶음 ─────────────────
  var C = GB.cookSnd = {
    MAT: { leek: "leaf", pepper: "leaf", moss: "leaf", fruit: "leaf", potato: "hard", meat: "meat", rat: "meat", bread: "bread" },
    cut: function (ing) { return "cut_" + (C.MAT[ing] || "leaf"); },
    // 화면에 들어올 때 미리 빚기: 이어지는 소리와 자주 나는 소리부터
    ready: function () { if (C.warmed) return; C.warmed = true; GB.sfx.warm(MINE.sort(function (a, b) { return (S[b].bed ? 1 : 0) - (S[a].bed ? 1 : 0); })); },
    // 불 위의 팬. base 는 익은 정도에 맞는 세기(2~5), heat 는 팬이 달아오른 정도. 불에서 빼면 heat 가 식으면서 차례로 작아져요
    pan: function (heat, base, some) { GB.sfx.bed(!some || heat < 0.08 ? null : "bed_pan" + (heat < 0.3 ? 1 : heat < 0.62 ? Math.min(2, base) : base)); },
    // 달아오른 팬에 재료가 닿으면 한 번 촤아. m 은 지금 동작
    touch: function (m, heat, some, gain) { if (heat < 0.14) m.srd = false; if (!m.srd && heat > 0.34 && some) { m.srd = true; GB.sfx.play("sear", m.srN ? 0.5 : gain || 1); m.srN = 1; } },
  };
})();
