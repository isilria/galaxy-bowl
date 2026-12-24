/* 진짜 같은 효과음 (0.8.23, 인계서 0-44): 고기 굽기, 대파 썰기, 우주선 출발, 계란 깨기, 우유 따르기, 튜브 짜기, 광선검 휘두르기(0.8.32)
   사용자 맥에서 Stable Audio 3 Small SFX 로 뽑고 사용자가 고른 견본 18개예요. tools/snd-pack.py 가 한 파일(assets/snd/real.mp3)로 묶었어요
   - 화면이 뜬 뒤 한 번 받아서 숫자 줄로 풀고, 같은 이름의 빚은 소리(js/cook/snd.js, js/snd/ui.js, shop.js)를 바꿔 끼워요. 부르는 쪽과 내보내는 네 길은 그대로예요
   - 다 받기 전이나 못 받았을 때는 빚은 소리가 나요
   - mp3 는 풀 때마다 앞에 빈 데가 조금 붙어서, 맨 앞의 삐 소리를 찾아 자리를 맞춰요. 이어지는 소리는 2.6초로 딱 잘라 겹쳐요 */
GB.sndReal = (function () {
  var MAP = { pan: [[3087,116864],[122597,116864],[242107,116864]], chop: [[361617,7497],[371760,7497],[381903,7497],[392046,7497],[402189,7497],[412332,7497],[422475,7497],[432618,7497],[442761,7497]], ship: [[452904,121275],[576825,121275],[700746,121275]], egg: [[824667,22050],[849363,22050],[874059,22050]], milk: [[898755,116865],[1018266,116865],[1137777,116865]], tube: [[1257288,13671],[1273605,13229],[1289480,13230],[1305356,11907],[1319909,14112],[1336667,13230]], saber: [[1352543,62622]] };
  var K = GB.sndKit, R = K.R, S = K.S, pcm = null, zero = 0, state = "아직";
  function clip(k, v, t, len, rate) {      // k 의 v 번째에서 t 초부터 len 초. rate(0~1 자리) 는 빠르기
    var q = MAP[k][v % MAP[k].length], d = K.buf(len || q[1] / R), p = (t || 0) * R, i, j, f, o = zero + q[0];
    for (i = 0; i < d.length; i++) { j = Math.floor(p); if (j + 1 >= q[1]) break; f = p - j; d[i] = pcm[o + j] * (1 - f) + pcm[o + j + 1] * f; p += rate ? (rate.call ? rate(i / d.length) : rate) : 1; }
    return d;
  }
  function norm(d, a) { var g = a / (K.rms(d) || 1); for (var i = 0; i < d.length; i++) d[i] *= g; return d; }
  function shape(d, fn) { for (var i = 0; i < d.length; i++) d[i] *= fn(i / R); return d; }
  function mix(d, e, g) { for (var i = 0; i < d.length && i < e.length; i++) d[i] += e[i] * g; return d; }
  function out(t, len, z) { return Math.max(0, Math.min(1, (len - t) / z)); }
  var N = {}, old = {};
  function set(name, o, fn) { N[name] = { o: o, fn: fn }; }

  // 고기 굽기 ─ 세기마다 높은 데를 다르게 덜고, 센 불부터는 큰 기름방울을 조금 보태요. 셋을 번갈아 이어요
  var PAN = [0, { lp: 3600, db: -31.5 }, { lp: 5200, db: -27.5 }, { lp: 8200, db: -24, p: 5, pa: 0.3 }, { lp: 7600, db: -21.5, p: 13, pa: 0.5 }, { lp: 3800, db: -23, p: 21, pa: 1, dry: 1, g: 0.05 }];
  [1, 2, 3, 4, 5].forEach(function (l) { set("bed_pan" + l, { n: 3 }, function (v) { var o = PAN[l], d = norm(K.filt(clip("pan", v, 0, K.SEG), "lp", o.lp, 0.6), o.g || 0.12); if (o.p) K.oil(d, { h: 0, n: 1, f: [2000, 7000], p: o.p, pf: [850, 3000], pa: o.pa, dry: o.dry }); return K.bed(d, o.db); }); });
  set("sear", { n: 3 }, function (v) { var d = norm(clip("pan", v, 0.3, 1.15), 0.3); shape(d, function (t) { return Math.min(1, t / 0.012) * (Math.exp(-t * 4.2) + 0.13) * out(t, 1.15, 0.3); }); K.ring(d, 0.004, 420, 0.02, 0.4); K.filt(d, "lp", 9000, 0.6); return K.fin(d, -14.5); });
  set("turn", { n: 3 }, function (v) { var d = norm(clip("pan", v, 0.9, 0.85), 0.26), t0 = 0.12 + v * 0.012; shape(d, function (t) { return t < t0 ? 0 : Math.min(1, (t - t0) / 0.012) * (Math.exp(-(t - t0) * 5) + 0.05) * out(t, 0.85, 0.2); }); K.hiss(d, 0, 0.13, "bp", [650, 2300], 1.3, function (k) { return 0.4 * Math.sin(k * Math.PI); }); K.ring(d, t0, 380 + v * 40, 0.018, 0.5); K.ring(d, t0, 900 + v * 70, 0.012, 0.35); K.tick(d, t0, 0.004, 0.4); K.filt(d, "lp", 9000, 0.6); return K.fin(d, -15); });
  set("end_pan", { n: 3 }, function (v) { var d = K.filt(clip("pan", v, 0.5, 0.95), "lp", 5000, 0.6); shape(d, function (t) { return Math.min(1, t * 18) * Math.exp(-t * 3.6) * out(t, 0.95, 0.17); }); return K.fin(d, -28, 0.34); });
  [1, 2].forEach(function (l) { set("bed_grill" + l, { n: 3 }, function (v) { var d = norm(K.buf(K.SEG), 1); K.coal(d, l); norm(d, 0.1); mix(d, norm(K.filt(clip("pan", v, 0, K.SEG), "lp", 6000, 0.6), 0.1), l === 1 ? 0.3 : 0.55); return K.bed(d, l === 1 ? -28.5 : -24); }); });      // 꼬치: 숯 소리 위에 고기 굽는 소리

  // 도마 ─ 대파·고추는 그대로, 감자는 조금 낮고 묵직하게
  set("cut_leaf", { n: 9 }, function (v) { return K.fin(clip("chop", v), -16.5); });
  set("cut_hard", { n: 9 }, function (v) { var d = clip("chop", v, 0, 0.2, 0.84); K.filt(d, "lp", 5200, 0.7); K.ring(d, 0.004, 560, 0.018, 0.25); return K.fin(d, -17.5); });
  set("egg", { n: 3 }, function (v) { return K.fin(clip("egg", v), -16.5); });

  // 따르기 ─ 냄비에 붓기, 심야 바의 따르기
  set("pour", { n: 3, gap: 0.22 }, function (v) { var d = shape(clip("milk", v, 0.1, 0.8), function (t) { return Math.min(1, t * 40) * out(t, 0.8, 0.35); }); return K.fin(d, -19); });
  set("glug", { n: 3 }, function (v) { var d = shape(clip("milk", v, 1, 0.6), function (t) { return Math.min(1, t * 40) * out(t, 0.6, 0.25); }); return K.fin(d, -20); });
  set("bed_pour", { n: 3 }, function (v) { return K.bed(clip("milk", v, 0, K.SEG), -27); });
  // 튜브 ─ 짤 때마다 다른 뿌직
  set("squirt", { n: 6 }, function (v) { return K.fin(clip("tube", v), -20.5); });

  // 우주선 ─ 화면의 배와 같은 때에: 0.8초까지 떠오르고, 0.8~1.5초에 확 빨라져 멀어지고, 그 뒤는 꼬리 (js/room.js FLY)
  function near(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  set("ship_go", { n: 3 }, function (v) {
    var L = 2.7, d = norm(clip("ship", v, 0, L, function (k) { var t = k * L; return 0.84 + 0.36 * near(0.5, 1.4, t) - 0.25 * near(1.5, 2.6, t); }), 0.2);
    shape(d, function (t) { return near(0, 0.22, t) * (t < 1.35 ? 0.42 + 0.58 * near(0.2, 1.3, t) : Math.exp(-(t - 1.35) * 2)) * out(t, L, 0.5); });
    K.metal(d, 0, [920, 1730, 2900], 0.02, 0.12); K.ring(d, 0, 330, 0.03, 0.2, 0.8); return K.fin(d, -16.5);      // 앞에 철컥
  });
  // 원정 출발: 0.45초에 가장 세고, 1.55초에 쿵 치익 내려앉아요
  set("ship_fly", { n: 3 }, function (v) {
    var L = 2.3, d = norm(clip("ship", v, 0.3, L, function (k) { var t = k * L; return 1.15 - 0.4 * near(0.4, 1.5, t); }), 0.2);
    shape(d, function (t) { return t > 1.6 ? 0 : (t < 0.45 ? Math.pow(t / 0.45, 1.3) : 0.32 + 0.68 / (1 + Math.pow((t - 0.45) * 3, 2))) * out(t, 1.6, 0.08); });
    K.ring(d, 1.55, 340, 0.045, 0.5, 0.85); K.metal(d, 1.55, [760, 1310, 2240], 0.03, 0.27); K.ring(d, 1.68, 420, 0.025, 0.2, 0.85); K.hiss(d, 1.62, 0.6, "hp", [3000, 4500], 0.6, function (k) { return 0.16 * Math.pow(1 - k, 1.6); });
    return K.fin(d, -16.5);
  });

  // 광선검 ─ 하나뿐이라 높낮이를 조금씩 달리해요. 부르고 0.3초에 가장 세요. 칼이 맞는 때가 0.33초예요 (js/battle2/strike.js, scene.js 의 SWING)
  set("saber", { n: 3, len: 1.2 }, function (v) { var q = [1, 0.94, 1.06][v], d = clip("saber", 0, 0.37 - 0.29 * q, 1.2, q); shape(d, function (t) { return Math.min(1, t / 0.03) * out(t, 1.2, 0.4); }); return K.fin(d, -19.5); });

  function mark(d) { var i, m = Math.min(d.length, 13000); for (i = 0; i < m; i++) if (Math.abs(d[i]) > 0.5) return i - 4; return -1; }      // 맨 앞의 삐 가 시작하는 자리
  function use(d) {
    var z = mark(d); if (z < 0) { state = "자리를 못 찾음"; return false; }
    zero = z; pcm = d; var add = {}, reg = GB.sfx._debug().reg, id = 900;      // 삐는 0에서 시작해 네 칸 뒤에 0.5 를 넘어요
    Object.keys(N).forEach(function (k) { var q = reg[k], w = N[k], n = {}, me = id += 7; if (!q) return; old[k] = q; for (var p in q) n[p] = q[p]; for (p in w.o) n[p] = w.o[p]; n.gen = function (v) { K.seed(me, v); return w.fn(v); }; add[k] = n; });
    GB.sfx.swap(add); state = "바꿈"; return true;
  }
  // 견본 파일 하나를 받아서 숫자 줄로 풀기 (js/snd/cry.js 도 써요). 풀 길이 없는 폰이면 false
  function get(url, ok, fail) {
    var O = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!O) return false;
    try {
      fetch(url + "?v=" + GB.config.version).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(function (b) {
        return new Promise(function (ok, no) { var p = new O(1, 1, R).decodeAudioData(b, ok, no); if (p && p.then) p.then(ok, no); });
      }).then(function (b) { ok(new Float32Array(b.getChannelData(0))); }).catch(fail);
    } catch (e) { fail(e); } return true;
  }
  function load() {
    if (state !== "아직" || !GB.sfx.level("fx")) return; state = "받는 중";
    if (!get("assets/snd/real.mp3", use, function (e) { state = "못 받음 " + (e && (e.name || e.message) || ""); })) state = "아직";
  }
  // 소리가 꺼져 있으면 안 받아요. 켜면 그때 받아요
  function soon() { setTimeout(load, GB.scenes ? 1200 : 0); }
  if (document.readyState === "complete") soon(); else window.addEventListener("load", soon);
  document.addEventListener("click", function () { if (state === "아직") setTimeout(load, 300); }, true);
  return { load: load, use: use, get: get, mark: mark, state: function () { return state; }, names: Object.keys(N) };
})();
