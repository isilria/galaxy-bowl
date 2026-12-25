/* 배경음악 틀기 (인계서 '브금'). 게임에서는 js/bgm-scene.js 가, 듣기 화면(music.html)에서는 js/bgm-lab.js 가 불러요
   - 아이폰에서 들린 길이 <audio> 라서(js/sound.js 의 tag) 음악도 <audio> 둘로 틀어요
   - 되풀이: 파일은 [한 바퀴(loop초)] + [남은 울림]. 한 바퀴가 끝나는 때에 둘째 <audio> 를 처음부터 틀고, 첫째는 울림을 마저 내요.
     곡마다 마지막 마디는 리듬이 쉬고 화음만 울려서, 폰이 조금 늦게 틀어도 끊긴 티가 안 나요
   - 크기: 아이폰은 <audio> 의 volume 을 못 바꿔요. 그래서 mp3 조각마다 적힌 크기 값(1.5dB 씩)을 고친 사본을 틀어요. 소리는 다시 줄이지 않아 그대로예요
   - 곡은 처음 부를 때 받아요. 게임 여는 속도에는 영향이 없어요
   - 잦아들기(fade): volume 이 먹는 곳은 volume 으로, 아이폰은 '지금 자리부터 점점 작아지는 짧은 조각'을 만들어 갈아타요
   GB.bgm.play("eve-waltz") · stop() · fade(ms, 끝나면) · fetch(이름) 미리 받기 · level(0~1) · seek(초) */
GB.bgm = (function () {
  // 이름, 한 바퀴(초). tools/music/render.py 가 알려 주는 값
  var LOOP = { "title": 146.765, "day": 67.197, "market": 83.570, "tools": 62.220, "gear": 73.040, "potion": 89.800, "hire": 73.870, "battle": 87.270, "report": 83.175, "evening": 71.955, "late": 66.660, "evening-xmas": 64.105, "title-xmas": 130.754, "sg-waltz": 84.371, "sg-dance": 82.300, "sg-night": 79.928 };
  var ONCE = /^sg-/, api;      // 되풀이하지 않고 끝까지 한 번만 트는 곡. 다 끝나면 GB.bgm.over(이름) 을 불러요 (js/bgm-scene.js 가 다음 곡으로)
  var DIR = "assets/bgm/", els = [], open = false, raw = {}, url = "", cur = null, on = 0, timer = null, kick = null, want = null, lv = 0.5, lag = 0.06, note = "", job = 0, moved = 0, got = {}, fading = 0, soft = null, tu = "", hu = "", pos = {}, used = [];
  function tag() { var a = document.createElement("audio"); a.preload = "auto"; a.setAttribute("playsinline", ""); a.setAttribute("x-webkit-airplay", "deny"); try { a.disableRemotePlayback = true; } catch (e) {} return a; }
  function quiet() { var b = new Uint8Array(844), v = new DataView(b.buffer); [[0, 0x52494646], [8, 0x57415645], [12, 0x666d7420], [36, 0x64617461]].forEach(function (q) { v.setUint32(q[0], q[1]); }); v.setUint32(4, 836, true); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 16000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); v.setUint32(40, 800, true); return URL.createObjectURL(new Blob([b], { type: "audio/wav" })); }
  // mp3 조각들의 자리. 조각 하나는 1152 표본
  function frames(b) {
    var at = [], i = 0, BR = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], SR = [44100, 48000, 32000], len;
    while (i + 40 < b.length) {
      if (b[i] !== 0xff || (b[i + 1] & 0xfe) !== 0xfa) { i++; continue; }
      len = Math.floor(144000 * BR[b[i + 2] >> 4] / SR[(b[i + 2] >> 2) & 3]) + ((b[i + 2] >> 1) & 1); if (!len) { i++; continue; }
      at.sr = SR[(b[i + 2] >> 2) & 3]; at.push(i); i += len;
    }
    at.end = Math.min(i, b.length); return at;
  }
  // 조각 하나의 크기 고치기. step 은 1.5dB 하나 (머리 4바이트, 곁 정보 안 크기 값 8비트씩. 한 줄 소리면 두 자리, 두 줄이면 네 자리)
  function turn(b, i, step) {
    var one = b[i + 3] >> 6 === 3, k, p, s, v, g;
    for (k = 0; k < (one ? 2 : 4); k++) {
      p = (i + 4 + (b[i + 1] & 1 ? 0 : 2)) * 8 + (one ? 18 : 20) + 59 * k + 21; s = p & 7; p >>= 3; v = b[p] << 8 | b[p + 1]; g = v >> (8 - s) & 255;
      if (g) { g = Math.max(1, Math.min(255, g + step)); v = v & ~(255 << (8 - s)) | g << (8 - s); b[p] = v >> 8; b[p + 1] = v & 255; }
    }
  }
  function gain(buf, step) { var b = new Uint8Array(buf.slice(0)), at = frames(b), k; if (step) for (k = 0; k < at.length; k++) turn(b, at[k], step); return { b: b, n: at.length }; }
  // 도중(t초)부터 틀 때: 그 자리에서 len초 동안 차츰 커지게 고친 사본. 한 바퀴 뒤에는 안 고친 사본으로 이어져요
  function head(buf, step, t, len) { var b = new Uint8Array(buf.slice(0)), at = frames(b), f = 1152 / at.sr, a = Math.floor(t / f), n = Math.ceil(len / f), k; for (k = 0; k < at.length; k++) turn(b, at[k], step - (k >= a - 2 && k < a + n ? Math.round(22 * Math.pow(1 - Math.max(0, k - a) / n, 1.4)) : 0)); return b; }
  // t초부터 len초 동안 점점 작아지는 조각. 앞의 셋은 앞 조각에 기대는 mp3 라 버리는 셈으로 소리 없이
  var PRE = 3;
  function tail(buf, step, t, len) {
    var a = new Uint8Array(buf), at = frames(a), f = 1152 / at.sr, k0 = Math.max(0, Math.round(t / f) - PRE), n = Math.ceil(len / f), k1 = Math.min(at.length, k0 + PRE + n), b = a.slice(at[k0], k1 < at.length ? at[k1] : at.end), k;
    for (k = k0; k < k1; k++) turn(b, at[k] - at[k0], k < k0 + PRE ? -200 : step - Math.round(26 * Math.pow((k - k0 - PRE) / n, 1.3)));
    return { b: b, pre: PRE * f };
  }
  function steps() { return Math.round(20 * Math.log(Math.max(0.01, lv)) / Math.LN10 / 1.505); }
  function make(name) { var u = url; url = URL.createObjectURL(new Blob([gain(raw[name], steps()).b], { type: "audio/mpeg" })); if (u) setTimeout(function () { URL.revokeObjectURL(u); }, 4000); return url; }
  // 꼭 손을 뗄 때(click) 안에서 한 번: 둘 다 열어 둬야 나중에도 나요
  function unlock() {
    if (open) return; open = true; while (els.length < 2) els.push(tag()); var q = quiet();
    els.forEach(function (a) {
      if (cur && a === els[on]) { start(a, a.currentTime); return; }      // 막혀 있던 곡은 그 자리부터
      a.src = q; var p = a.play(), again = function () { if (cur && a !== els[on] && a.src === q) load(a); }; if (p && p.then) p.then(again, function (e) { if (e && e.name === "NotAllowedError") { open = false; note = e.name; } again(); });
    });
  }
  function start(a, t, watch) {
    try { if (Math.abs(a.currentTime - t) > 0.01) a.currentTime = t; } catch (e) {}
    var at = performance.now(), p = a.play(); if (p && p.catch) p.catch(function (e) { note = e && e.name; if (note === "NotAllowedError") open = false; });
    if (watch) a.onplaying = function () { a.onplaying = null; lag = lag * 0.5 + Math.min(0.25, (performance.now() - at) / 1000) * 0.5; };      // 이 폰이 얼마나 늦게 나는지
  }
  function load(a) { a.src = url; try { a.load(); } catch (e) {} }
  function swap() { kick = null; if (!cur || document.hidden) return; var b = els[1 - on]; on = 1 - on; start(b, 0, true); moved++; var old = els[1 - on]; setTimeout(function () { if (cur && els[1 - on] === old) { old.pause(); if (old.src !== url) load(old); try { old.currentTime = 0; } catch (e) {} } }, 5500); }
  function tick() { if (!cur || kick || document.hidden) return; var a = els[on], left = LOOP[cur] - a.currentTime, n = cur; if (ONCE.test(n)) { if (a.ended) { stop(); delete pos[n]; if (api.over) api.over(n); } return; } if (!a.paused && left < 0.6) kick = setTimeout(swap, Math.max(0, (left - lag) * 1000)); }
  function begin(name, t, soft) {
    cur = name; make(name); els.forEach(function (a) { a.pause(); }); load(els[1]);
    if (soft) { if (hu) URL.revokeObjectURL(hu); hu = URL.createObjectURL(new Blob([head(raw[name], steps(), t, 0.9)], { type: "audio/mpeg" })); els[0].src = hu; try { els[0].load(); } catch (e) {} } else load(els[0]);
    on = 0; clearTimeout(kick); kick = null; start(els[0], t || 0, true); clearInterval(timer); timer = setInterval(tick, 120);
  }
  // 받아 둔 곡은 넷까지만 들고 있어요 (다시 부르면 폰이 저장해 둔 것을 꺼내요)
  function trim(name) { used = used.filter(function (n) { return n !== name; }); used.push(name); var k = 0; while (used.length > 4 && k < used.length) { if (used[k] === cur || used[k] === want) k++; else delete raw[used.splice(k, 1)[0]]; } }
  function keep() { if (cur) pos[cur] = { t: els[on].currentTime, at: performance.now() }; }
  function get(name) {
    return raw[name] ? Promise.resolve(raw[name]) : got[name] || (got[name] = fetch(DIR + name + ".mp3?l=" + LOOP[name]).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(function (b) { delete got[name]; raw[name] = b; trim(name); return b; }, function (e) { delete got[name]; note = "받기 " + e.message; throw e; }));
  }
  // again(ms): 그 안에 다시 부르면 멈췄던 자리부터 차츰 커지며
  function play(name, fn, again) {
    if (!LOOP[name]) return; unlock(); stop(true); want = name; var me = ++job;
    function go() { if (me !== job) return; if (document.hidden) { want = null; return; } trim(name); var p = pos[name], t = again && p && performance.now() - p.at < again && p.t > 3 && p.t < LOOP[name] - 6 ? p.t : 0; begin(name, t, t > 0); if (fn) fn("on"); }
    if (raw[name]) { go(); return; }
    if (fn) fn("load");
    get(name).then(go, function () { if (me === job) { want = null; if (fn) fn("fail"); } });
  }
  // volume 이 먹나 (아이폰은 늘 1 로 읽혀요)
  function hasVol() { if (soft == null) { var a = tag(); a.volume = 0.5; soft = a.volume === 0.5; } return soft; }
  function fade(ms, done) {
    keep(); var a = els[on], b = els[1 - on], n = cur, me, t0, tl, end = function () { if (me === job) { fading = 0; stop(); els.forEach(function (x) { if (soft) x.volume = 1; }); if (done) done(); } };
    if (!n || document.hidden || a.paused) { stop(); if (done) done(); return; }
    clearInterval(timer); clearTimeout(kick); kick = null; cur = null; want = null; me = ++job; fading = 1; a.onplaying = null;
    if (hasVol()) { t0 = performance.now(); (function down() { if (me !== job) return; var k = Math.min(1, (performance.now() - t0) / ms), v = Math.pow(1 - k, 1.6); els.forEach(function (x) { x.volume = v; }); if (k < 1) setTimeout(down, 30); else end(); })(); return; }
    b.pause(); tl = tail(raw[n], steps(), a.currentTime + lag + PRE * 1152 / 44100, ms / 1000); if (tu) URL.revokeObjectURL(tu); b.src = tu = URL.createObjectURL(new Blob([tl.b], { type: "audio/mpeg" }));
    b.onplaying = function () { b.onplaying = null; setTimeout(function () { if (me === job) a.pause(); }, tl.pre * 1000); }; var p = b.play(); if (p && p.catch) p.catch(function () { if (me === job) a.pause(); }); setTimeout(function () { if (me === job) a.pause(); }, 400); setTimeout(end, ms + 250);
  }
  function stop(keep) { job++; fading = 0; cur = null; if (!keep) want = null; clearInterval(timer); clearTimeout(kick); kick = null; els.forEach(function (a) { a.onplaying = null; if (open) a.pause(); if (soft) a.volume = 1; }); }
  function level(v) { if (v === lv) return; lv = v; if (!cur) return; var t = els[on].currentTime, n = cur; begin(n, t); }
  // 다른 앱에 가면 멈추고, 돌아오면 멈춘 자리부터
  function away() {
    if (!cur) return;
    if (document.hidden) { clearTimeout(kick); kick = null; els.forEach(function (a) { a.pause(); }); } else if (!els[on].ended) start(els[on], els[on].currentTime);
  }
  document.addEventListener("visibilitychange", away); window.addEventListener("pagehide", function () { els.forEach(function (a) { a.pause(); }); });
  document.addEventListener("click", function () { if (cur && !document.hidden && els[on].paused && !els[on].ended && !kick) { open = true; start(els[on], els[on].currentTime); } }, true);      // 못 살아났으면 누를 때 다시
  return api = { play: play, over: null, stop: function () { keep(); stop(); }, level: level, fade: fade, unlock: unlock, fetch: function (n, no) { if (LOOP[n]) get(n).catch(no || function () {}); }, has: function (n) { return !!LOOP[n]; }, ready: function (n) { return !!raw[n]; }, open: function () { return open; }, want: function () { return want; }, fading: function () { return !!fading; }, names: function () { return Object.keys(LOOP); }, loop: function (n) { return LOOP[n]; },
    seek: function (t) { if (cur) { clearTimeout(kick); kick = null; els[1 - on].pause(); start(els[on], Math.max(0, t)); } },
    now: function () { return cur ? { name: cur, t: els[on].currentTime, loop: LOOP[cur], round: moved, going: !els[on].paused } : null; },
    status: function () { return { open: open, lag: +lag.toFixed(3), note: note, want: want }; }, _gain: gain, _tail: tail, _head: head, _raw: function () { return Object.keys(raw); }, _els: function () { return els; } };
})();
