/* 말소리 — 누가 말할 때 뭉개진 목소리로 솰랴솰랴 중얼거려요 (0.8.22, 인계서 0-43)
   녹음도 남의 소리도 안 써요. 대사 글자를 하나씩 풀어서(ㅅ + ㅗㅏ …) 성대 → 입 모양 차례로 숫자로 빚어요. 그래서 같은 대사는 늘 같은 소리, 다른 대사는 다른 소리가 나요
   - 글자가 나오는 빠르기(cps)는 그대로 두고, 그 시간에 맞춰 몇 글자만 골라 말해요 (1초에 rate 글자). 띄어쓰기와 쉼표에서는 잠깐 쉬고, "?"는 끝이 올라가고, "!"는 높고 세게, "…"은 처지며
   - 또박또박 들리면 안 돼요: 입 모양이 천천히 옮겨 가고(slur), 센 소리(ㄱㄷㅂ)는 부드럽게, ㅅㅈㅊ은 '쉬', ㄹㄴㅁ은 콧소리로
   - 부르는 법: GB.voice.say("dok", "흠. 그럭저럭일세.", { cps: 34, mood: "happy" }), 끊기는 GB.voice.stop(). 새 말이 나오면 앞의 말은 저절로 끊겨요
   - 지점장 쪽지(.boss-note)는 js/ui.js 의 setPanel 이 note() 를 불러요: 화면에 들어올 때 한 번만 짧게 (장을 볼 때마다 떠들지 않게)
   새 인물은 WHO 에 한 줄. f0 높이(Hz) · rate 1초에 몇 글자 · span 높낮이 폭(반음) · tract 입 크기(1 보통, 크면 작은 몸) · breath 숨소리 · rough 거칠기 · slur 뭉개짐(초) · gap 글자 사이 틈 · glass 유리 울림 · sway 끝이 흔들림 */
GB.voice = (function () {
  var K = GB.sndKit, R = 44100, PI2 = Math.PI * 2, BL = 32;
  var WHO = {
    owner:  { name: "지점장", f0: 300, rate: 11.5, span: 5, tract: 1.16, breath: 0.10, rough: 0,    slur: 0.016, gap: 0.16, glass: 0,    sway: 0.010 },      // 싹싹하고 또랑또랑
    dok:    { name: "도크",   f0: 112, rate: 8,    span: 3, tract: 0.86, breath: 0.12, rough: 0.42, slur: 0.026, gap: 0.10, glass: 0,    sway: 0.006 },      // 낮고 걸걸한 어르신
    opal:   { name: "오팔",   f0: 345, rate: 7.8,  span: 7, tract: 1.20, breath: 0.34, rough: 0,    slur: 0.034, gap: 0.04, glass: 0.10, sway: 0.022 },      // 숨결 섞어 노래하듯
    nari:   { name: "나리",   f0: 390, rate: 13.5, span: 6, tract: 1.24, breath: 0.08, rough: 0,    slur: 0.013, gap: 0.20, glass: 0,    sway: 0.008 },      // 높고 빠르게 재잘재잘
    dodam:  { name: "도담",   f0: 205, rate: 10,   span: 4, tract: 1.04, breath: 0.16, rough: 0,    slur: 0.022, gap: 0.12, glass: 0,    sway: 0.008 },      // 포근하고 조심조심
    rock:   { name: "바위돌", f0: 88,  rate: 6,    span: 2, tract: 0.78, breath: 0.10, rough: 0.55, slur: 0.040, gap: 0.14, glass: 0,    sway: 0.004 },      // 아주 낮고 느릿느릿
    pebble: { name: "조약돌", f0: 158, rate: 8.6,  span: 5, tract: 1.02, breath: 0.08, rough: 0.30, slur: 0.024, gap: 0.22, glass: 0,    sway: 0.006 },      // 동글동글 뚝뚝
    ciel:   { name: "시엘",   f0: 440, rate: 11,   span: 8, tract: 1.28, breath: 0.18, rough: 0,    slur: 0.020, gap: 0.14, glass: 0.16, sway: 0.016 },      // 통통 튀는 유리구슬
    bandi:  { name: "반디",   f0: 400, rate: 13,   span: 7, tract: 1.22, breath: 0.12, rough: 0,    slur: 0.015, gap: 0.24, glass: 0.24, sway: 0.012 },      // 반짝반짝 빠르게
    terran: { name: "테란 손님",   f0: 240, rate: 10.5, span: 5, tract: 1.08, breath: 0.12, rough: 0.05, slur: 0.022, gap: 0.12, glass: 0,    sway: 0.010 },
    krag:   { name: "크라그 손님", f0: 120, rate: 7.5,  span: 4, tract: 0.88, breath: 0.12, rough: 0.48, slur: 0.028, gap: 0.12, glass: 0,    sway: 0.006 },
    lumina: { name: "루미나 손님", f0: 370, rate: 9.5,  span: 7, tract: 1.22, breath: 0.24, rough: 0,    slur: 0.026, gap: 0.08, glass: 0.18, sway: 0.020 }
  };
  var MOOD = { happy: [1.6, 1.25, 1.04], surprised: [3.2, 1.5, 1.08], angry: [-0.8, 0.8, 1], normal: [0, 1, 1] };      // 높이(반음), 높낮이 폭, 빠르기

  // 가운뎃소리 21가지 → 입 모양 [첫째, 둘째 울림 높이] 처음과 끝
  var A = [800, 1350], O = [440, 820], EO = [600, 1020], U = [350, 880], EU = [380, 1380], I = [300, 2300], E = [520, 1900];
  var VOW = [[A, A], [E, E], [I, A], [I, E], [EO, EO], [E, E], [I, EO], [I, E], [O, O], [U, A], [U, E], [U, E], [I, O], [U, U], [U, EO], [U, E], [U, I], [I, U], [EU, EU], [EU, I], [I, I]];
  // 첫소리 19가지: s 쉬, l 혀 굴림, n 콧소리, d 부드럽게 막음, h 숨, 없음
  var CON = ["d", "d", "n", "d", "d", "l", "n", "d", "d", "s", "s", "", "s", "s", "s", "d", "d", "d", "h"], LOC = { d: 1500, l: 1250, n: 1350, s: 1850, h: 0 };

  // 대사 → 말할 자리들. { t, d, v, c, end 받침, up 높이(반음), g 크기 }
  function plan(p, text, dur, seed, wide) {
    var step = 1 / p.rate, cps = text.length / dur, n = Math.max(1, Math.round(dur / step)), L = [], i, j, k, ch, last = 0; step = dur / n;
    function rnd() { seed = Math.imul(seed, 1664525) + 1013904223 | 0; return (seed >>> 0) / 4294967296; }
    function con(c) { return c === "d" && last && rnd() < 0.4 ? "l" : c; }      // 말 가운데의 센 소리는 자주 혀가 풀려요 (솰랴솰랴)
    for (i = 0; i < n; i++) {
      var a = Math.floor(i * step * cps), b = Math.min(text.length, Math.max(a + 1, Math.floor((i + 1) * step * cps))), code = -1, stop = "", num = 0;
      for (j = a; j < b; j++) { ch = text.charCodeAt(j); if (code < 0 && ch >= 0xac00 && ch <= 0xd7a3) code = ch - 0xac00; else if (/[0-9A-Za-z₵]/.test(text[j])) num = ch; if (/[.,!?…]/.test(text[j])) stop = text[j]; }
      if (code < 0 && num) code = (num * 7919) % 11172;      // 숫자도 아무 글자처럼
      if (code < 0) { last = 0; continue; }      // 쉼표만 있는 자리는 쉬어요
      // 이 말마디의 끝이 무엇인지 (물음표면 올라가게)
      for (k = b, ch = stop; !ch && k < Math.min(text.length, b + Math.ceil(cps * step * 1.2)); k++) if (/[.!?…]/.test(text[k])) ch = text[k];
      var up = (rnd() - 0.5) * p.span * wide * (last ? 1 : 1.3) - 1.4 * i / n + (ch === "?" ? 5 : ch === "!" ? 2.2 : ch === "…" ? -2.5 : ch === "." ? -1.6 : 0);
      L.push({ t: i * step, d: step * (1 - p.gap) * (stop ? 0.86 : 1), v: Math.floor(code % 588 / 28), c: con(CON[Math.floor(code / 588)]), end: code % 28 > 0, up: up, g: (0.8 + 0.3 * rnd()) * (ch === "!" ? 1.2 : ch === "…" ? 0.8 : 1), first: !last });
      last = 1;
    }
    return L;
  }

  // 소리 줄 하나 빚기. 1초 소리에 폰에서 10ms 안팎
  function make(who, text, o) {
    o = o || {}; var p = WHO[who] || WHO.terran, m = MOOD[o.mood] || MOOD.normal, seed = 7, i, j; for (i = 0; i < text.length; i++) seed = Math.imul(seed, 31) + text.charCodeAt(i) | 0;
    var dur = Math.max(0.42, Math.min(o.max || 6, text.length / (o.cps || 34))), q = { rate: p.rate * m[2], span: p.span, gap: p.gap }, L = plan(q, text.slice(0, Math.max(1, Math.ceil(dur * (o.cps || 34)))), dur, seed, m[1]);
    K.seed(900, seed & 1023); var d = K.buf(dur + 0.16), n = d.length, f0 = p.f0 * Math.pow(2, (m[0] + (o.shift || 0)) / 12);
    // 목표들: 높이, 목청, 숨, 쉬, 울림 둘. 32칸마다 조금씩 따라가요 (그래서 뭉개져요)
    var pit = f0, amp = 0, br = 0, sh = 0, F1 = 500, F2 = 1400, nas = 0, ph = 0, gl = 0, lp = 0, k = 0, dt = BL / R, sl = 1 - Math.exp(-dt / p.slur), fast = 1 - Math.exp(-dt / 0.006), mid = 1 - Math.exp(-dt / 0.022);
    var z = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], co = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], rg = 1;
    function set(c, f, bw) { f = Math.min(15000, f); var w = PI2 * f / R, al = Math.sin(w) * bw / (2 * f), a0 = 1 + al; c[0] = al / a0; c[1] = -2 * Math.cos(w) / a0; c[2] = (1 - al) / a0; }
    function run(zz, c, x) { var y = c[0] * (x - zz[1]) - c[1] * zz[2] - c[2] * zz[3]; zz[1] = zz[0]; zz[0] = x; zz[3] = zz[2]; zz[2] = y; return y; }
    set(co[3], 3900 * Math.sqrt(p.tract), 2100);
    for (i = 0; i < n; i += BL) {
      var t = i / R, s = null, ta = 0, tb = 0, ts = 0, tn = 0, tp = pit; while (k < L.length - 1 && t >= L[k + 1].t) k++; if (L.length && t >= L[k].t && t < L[k].t + L[k].d) s = L[k];
      if (s) {
        var u = (t - s.t) / s.d, on = s.c ? Math.min(0.42, 0.045 / s.d) : 0, V = VOW[s.v], w = Math.min(1, Math.max(0, (u - on) / 0.45)), con = u < on; w = w * w * (3 - 2 * w);
        var g1 = V[0][0] + (V[1][0] - V[0][0]) * w, g2 = V[0][1] + (V[1][1] - V[0][1]) * w; tp = f0 * Math.pow(2, (s.up + 0.9 * Math.sin(u * Math.PI)) / 12);
        if (con) { g1 = s.c === "h" ? g1 : 320; if (LOC[s.c]) g2 = (g2 + LOC[s.c] * 1.5) / 2.5; }
        ta = !con ? 1 : s.c === "l" ? 0.62 : s.c === "n" ? 0.55 : s.c === "d" ? 0.18 : s.c === "h" ? 0.25 : 0.12; ts = con && s.c === "s" ? 0.75 : con && s.c === "d" ? 0.10 : 0; tb = con && s.c === "h" ? 0.6 : 0; tn = con && s.c === "n" ? 1 : 0;
        if (s.end && u > 0.74) { ta *= 0.5; tn = 1; g1 = 330; }
        ta *= s.g * (1 - 0.35 * Math.max(0, u - 0.6) / 0.4); F1 += (g1 * p.tract - F1) * sl; F2 += (g2 * p.tract - F2) * sl;
      }
      pit += (tp - pit) * mid; amp += (ta - amp) * fast; sh += (ts - sh) * fast; br += (tb - br) * fast; nas += (tn - nas) * fast;
      set(co[0], F1, 110 + 70 * nas); set(co[1], F2, 170 + 160 * nas); set(co[2], 2650 * p.tract + 0.12 * F2, 260);
      var f = pit * (1 + p.sway * Math.sin(PI2 * 5.4 * t)) / R, tone = Math.min(0.6, 0.22 + pit * 9 / R), a2 = 1.05 * (1 - 0.6 * nas), a3 = 0.62 * (1 - 0.7 * nas), mm = Math.min(n, i + BL);
      for (j = i; j < mm; j++) {
        ph += f; if (ph >= 1) { ph -= 1; rg = p.rough ? 1 - p.rough * K.rnd() : 1; }      // 거친 목소리는 떨림마다 세기가 달라요
        var x = 2 * ph - 1; if (ph < f) { var h = ph / f; x -= h + h - h * h - 1; } else if (ph > 1 - f) { h = (ph - 1) / f; x -= h * h + h + h + 1; }      // 모서리를 깎은 톱니
        lp += (x * rg - lp) * tone; var no = K.noise(), src = lp * amp * (1 - 0.5 * p.breath) + no * 0.5 * (p.breath * amp + br);
        var y = run(z[0], co[0], src) + a2 * run(z[1], co[1], src) + a3 * run(z[2], co[2], src) + 0.16 * src * amp;
        if (sh > 0.004) y += run(z[3], co[3], no) * sh * 0.95;
        if (p.glass) { gl += f * 4; if (gl > 1) gl -= 1; y += p.glass * amp * amp * Math.sin(PI2 * gl) * 0.4; }
        d[j] = y;
      }
    }
    return K.fin(d, (o.db == null ? -23.5 : o.db) + (p.rough ? 0.5 : 0), 0.42);
  }

  // ── 말하기와 끊기
  var timer = 0;
  function stop() { clearTimeout(timer); timer = 0; GB.sfx.talk(null); }
  // o: cps 글자가 나오는 빠르기 · mood 표정 · max 가장 긴 시간(초) · db 크기 · wait 이만큼(ms) 뒤에 · typed 글자가 하나씩 나오는 화면이면 1 (wait 동안 나온 글자는 건너뛰어요) · shift 높이(반음)
  function say(who, text, o) {
    o = o || {}; stop(); text = String(text || "").replace(/["“”'‘’()·💜🙂💧]/g, ""); if (!text.trim() || !GB.sfx.level("fx")) return;
    var w = o.wait || 0; if (w && o.typed) text = text.slice(Math.floor(w / 1000 * o.cps)); if (!text) return;
    function go() { timer = 0; try { GB.sfx.talk(make(who, text, o)); } catch (e) { console.warn("말소리", e); } }
    if (w) timer = setTimeout(go, w); else go();
  }
  // 손님: 단골은 자기 목소리, 나머지는 종족 목소리에 사람마다 조금씩 다른 높이
  function guest(race, who, text, o) { var i, h = 0, me = { cus_dok: "dok", cus_opal: "opal" }[who]; for (i = 0; i < String(who || "").length; i++) h = (h * 31 + who.charCodeAt(i)) % 97; GB.voice.say(me || race, text, Object.assign({ shift: me || !who ? 0 : h % 7 - 3 }, o)); }

  // 지점장 쪽지: 화면에 들어온 뒤 처음 보일 때 한 번. 쪽지가 없는 화면(영업 중)을 거쳐 다른 말이 나오면 다시 말해요
  var told = "", away = false;
  function note(panel) {
    var q = panel.querySelector(".boss-note .who"), t; if (!q) { away = true; return; } if (q.textContent !== "지점장" || !q.nextSibling) return;
    t = q.nextSibling.textContent; if (told && (!away || t === told)) return; told = t; away = false; GB.voice.say("owner", t, { cps: 34, max: 1.5, db: -26.5, wait: 260 });
  }
  return { WHO: WHO, make: make, say: say, stop: stop, guest: guest, note: note, fresh: function () { told = ""; away = false; stop(); } };
})();
