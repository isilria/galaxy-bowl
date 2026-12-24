/* 소리 빚는 도구 더하기 — 가게(js/snd/shop.js), 전투(battle.js), 단추와 결과(ui.js) 소리가 함께 써요 (0.8.17, 인계서 0-39)
   바탕 도구(방울 ring, 거른 잡음 hiss, 흩뿌리기 scatter …)는 js/cook/snd.js 에서 받아요
   K.def(이름, { n 가짓수, gap 최소 간격(초), len 길이(초), db 크기, lo 붐빌 때 먼저 빠지는 소리 }, function (d, v) { d 에 그리기 })
   크기(db)는 폰 스피커가 잘 내는 450Hz 위만 재서, 가장 센 80ms 를 맞춰요. 그래서 낮은 소리와 높은 소리가 폰에서 비슷하게 들려요 */
(function () {
  var K = GB.sndKit, R = K.R, PI2 = Math.PI * 2, N = {}, no = 200;
  // 마무리: 크기 맞추고 봉우리를 둥글게, 끝은 부드럽게
  K.loud = function (d) { var c = K.filt(new Float32Array(d), "hp", 450, 0.7), w = Math.min(3528, c.length), s = 0, m = 0, i; for (i = 0; i < c.length; i++) { s += c[i] * c[i]; if (i >= w) s -= c[i - w] * c[i - w]; if (s > m) m = s; } return Math.sqrt(m / 3528); };
  K.fin = function (d, db, top) { K.filt(d, "hp", 170, 0.7); var o = Math.min(d.length >> 2, 500), i; for (i = 0; i < o; i++) d[d.length - 1 - i] *= i / o; return K.soft(d, Math.pow(10, db / 20) / (K.loud(d) || 1), top || 0.5); };
  K.trim = 0;      // 이 묶음을 통째로 낮추거나 높일 때 (dB). 전투는 소리가 잦아서 2 낮춰요
  K.def = function (name, o, fn) { var id = ++no, trim = K.trim; N[name] = { n: o.n || 1, gap: o.gap, lo: o.lo, bed: o.bed, len: o.len, gen: function (v) { K.seed(id, v); var d = K.buf(o.bed ? K.SEG : o.len); fn(d, v); return o.bed ? K.bed(d, o.db) : K.fin(d, o.db + trim, o.top); } }; };
  K.sets = {};
  K.done = function (set) { K.sets[set] = Object.keys(N); for (var k in N) { if (K.S[k]) console.warn("같은 이름의 소리:", k); K.S[k] = N[k]; } GB.sfx.add(N); N = {}; K.trim = 0; };

  // 여러 배음을 가진 소리 줄. f(k) 높이, e(k) 크기 (k 는 0~1), H 배음 크기들
  K.osc = function (d, t, dur, f, e, H) { var i0 = Math.round(t * R), n = Math.min(d.length - i0, Math.round(dur * R)), p = K.rnd() * 6, h = H || [1], i, j, x, k; for (i = 0; i < n; i++) { k = i / n; p += PI2 * f(k) / R; x = 0; for (j = 0; j < h.length; j++) if (h[j]) x += h[j] * Math.sin(p * (j + 1)); d[i0 + i] += x * e(k); } };
  K.line = function () { var a = [].slice.call(arguments), n = a.length - 1; return function (k) { var x = k * n, i = Math.min(n - 1, Math.floor(x)); k = x - i; return a[i] * Math.pow(a[i + 1] / a[i], k); }; };      // 높이가 지나가는 자리들
  K.hump = function (a, r) { return function (k) { return Math.min(1, k / a) * Math.pow(Math.max(0, 1 - Math.max(0, k - a) / (1 - a)), r == null ? 1.5 : r); }; };      // a 에서 가장 크고 끝에서 0

  // 악기: 마림바(나무), 칼림바(엄지 피아노), 글로켄(작은 종)
  function part(L, k) { return function (d, t, f, g, m) { L.forEach(function (q) { if (f * q[0] < 14000) K.ring(d, t, f * q[0], q[1] * (m || 1) * Math.pow(880 / f, 0.35), g * q[2]); }); if (k) K.tick(d, t, 0.0012, g * k); }; }
  K.mar = part([[1, 0.085, 0.8], [3.93, 0.028, 0.3], [9.4, 0.007, 0.12]], 0.12);
  K.kal = part([[1, 0.16, 0.75], [2.01, 0.07, 0.2], [5.42, 0.022, 0.16]], 0.1);
  K.glo = part([[1, 0.22, 0.7], [2.76, 0.09, 0.28], [5.4, 0.035, 0.12]], 0.05);
  K.tune = function (d, ins, L, step, t0, g) { L.forEach(function (f, i) { if (f) ins(d, (t0 || 0) + i * step, f, g || 0.6, i === L.length - 1 ? 1.7 : 1); }); };
  K.spark = function (d, t, len, n, g) { for (var i = 0; i < n; i++) K.ring(d, t + len * (i + K.rnd()) / n, K.rl(3200, 8200), K.rr(0.012, 0.04), g * K.rr(0.3, 1)); };
  K.metal = function (d, t, L, tau, g) { L.forEach(function (f, i) { K.ring(d, t, f * (1 + (K.rnd() - 0.5) * 0.01), tau * (1 - i * 0.12), g / (1 + i * 0.5)); }); K.tick(d, t, 0.0008, g * 0.4); };

  // 목소리: 성대(높이 f, 거칠기 am) → 입 모양(F: [처음 Hz, 끝 Hz, 뾰족함, 크기] 셋). breath 는 숨소리 비율
  K.voice = function (d, t, dur, o) {
    var n = Math.round(dur * R), i0 = Math.round(t * R), src = new Float32Array(n), p = K.rnd(), i, k, x, am = o.am || 0;
    for (i = 0; i < n; i++) { k = i / n; p += o.f(k) * (1 + 0.012 * Math.sin(PI2 * 5.5 * i / R)) / R; x = p - Math.floor(p); x = Math.pow(1 - x, 3) - 0.25; src[i] = ((x * (1 - (o.breath || 0)) + K.noise() * 0.35 * (0.08 + (o.breath || 0)))) * o.e(k) * (am ? 1 - 0.75 * (0.5 + 0.5 * Math.sin(PI2 * am * i / R)) : 1); }
    o.F.forEach(function (q) { var x1 = 0, x2 = 0, y1 = 0, y2 = 0, b0, a1, a2; for (var i = 0; i < n; i++) { if (i % 64 === 0) { var w = PI2 * q[0] * Math.pow(q[1] / q[0], i / n) / R, al = Math.sin(w) / (2 * q[2]), n0 = 1 + al; b0 = al / n0; a1 = -2 * Math.cos(w) / n0; a2 = (1 - al) / n0; } var x = src[i], y = b0 * (x - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; if (i0 + i < d.length) d[i0 + i] += y * q[3]; } });
  };
})();
