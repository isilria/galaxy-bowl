/* 배경음악 틀기 (0.8.17, 인계서 '브금'). 아직 듣기 화면(music.html)에서만 써요
   - 아이폰에서 들린 길이 <audio> 라서(js/sound.js 의 tag) 음악도 <audio> 둘로 틀어요
   - 되풀이: 파일은 [한 바퀴(loop초)] + [남은 울림]. 한 바퀴가 끝나는 때에 둘째 <audio> 를 처음부터 틀고, 첫째는 울림을 마저 내요.
     곡마다 마지막 마디는 리듬이 쉬고 화음만 울려서, 폰이 조금 늦게 틀어도 끊긴 티가 안 나요
   - 크기: 아이폰은 <audio> 의 volume 을 못 바꿔요. 그래서 mp3 조각마다 적힌 크기 값(1.5dB 씩)을 고친 사본을 틀어요. 소리는 다시 줄이지 않아 그대로예요
   - 곡은 처음 부를 때 받아요. 게임 여는 속도에는 영향이 없어요
   GB.bgm.play("eve-waltz") · stop() · level(0~1) · seek(초) */
GB.bgm = (function () {
  // 이름, 한 바퀴(초). tools/music/render.py 가 알려 주는 값
  var LOOP = { "eve-waltz": 88.6957, "eve-chamber": 111.5789, "eve-serenade": 111.6279, "title": 90.0, "day": 94.2857, "market": 58.2353, "tools": 50.8475, "gear": 56.6038, "potion": 74.4828, "hire": 57.6923, "night": 116.8421, "battle": 85.0633 };
  var DIR = "assets/bgm/", els = [], open = false, raw = {}, url = "", cur = null, on = 0, timer = null, kick = null, want = null, lv = 0.5, lag = 0.06, note = "", job = 0, moved = 0;
  function tag() { var a = document.createElement("audio"); a.preload = "auto"; a.setAttribute("playsinline", ""); a.setAttribute("x-webkit-airplay", "deny"); try { a.disableRemotePlayback = true; } catch (e) {} return a; }
  function quiet() { var b = new Uint8Array(844), v = new DataView(b.buffer); [[0, 0x52494646], [8, 0x57415645], [12, 0x666d7420], [36, 0x64617461]].forEach(function (q) { v.setUint32(q[0], q[1]); }); v.setUint32(4, 836, true); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 16000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); v.setUint32(40, 800, true); return URL.createObjectURL(new Blob([b], { type: "audio/wav" })); }
  // 크기를 고친 사본. step 은 1.5dB 하나 (mp3: 머리 4바이트, 곁 정보 안 네 자리에 크기 값 8비트씩)
  function gain(buf, step) {
    var b = new Uint8Array(buf.slice(0)), i = 0, n = 0, BR = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], SR = [44100, 48000, 32000], k, p, s, v, g;
    while (i + 40 < b.length) {
      if (b[i] !== 0xff || (b[i + 1] & 0xfe) !== 0xfa) { i++; continue; }
      var len = Math.floor(144000 * BR[b[i + 2] >> 4] / SR[(b[i + 2] >> 2) & 3]) + ((b[i + 2] >> 1) & 1); if (!len) { i++; continue; }
      if (step) for (k = 0; k < 4; k++) {
        p = (i + 4 + (b[i + 1] & 1 ? 0 : 2)) * 8 + 20 + 59 * k + 21; s = p & 7; p >>= 3; v = b[p] << 8 | b[p + 1]; g = v >> (8 - s) & 255;
        if (g) { g = Math.max(1, Math.min(255, g + step)); v = v & ~(255 << (8 - s)) | g << (8 - s); b[p] = v >> 8; b[p + 1] = v & 255; }
      }
      i += len; n++;
    }
    return { b: b, n: n };
  }
  function steps() { return Math.round(20 * Math.log(Math.max(0.01, lv)) / Math.LN10 / 1.505); }
  function make(name) { var u = url; url = URL.createObjectURL(new Blob([gain(raw[name], steps()).b], { type: "audio/mpeg" })); if (u) setTimeout(function () { URL.revokeObjectURL(u); }, 4000); return url; }
  // 꼭 손을 뗄 때(click) 안에서 한 번: 둘 다 열어 둬야 나중에도 나요
  function unlock() {
    if (open) return; open = true; while (els.length < 2) els.push(tag()); var q = quiet();
    els.forEach(function (a) { a.src = q; var p = a.play(); if (p && p.catch) p.catch(function (e) { if (e && e.name === "NotAllowedError") { open = false; note = e.name; } }); });
  }
  function start(a, t, watch) {
    try { if (Math.abs(a.currentTime - t) > 0.01) a.currentTime = t; } catch (e) {}
    var at = performance.now(), p = a.play(); if (p && p.catch) p.catch(function (e) { note = e && e.name; if (note === "NotAllowedError") open = false; });
    if (watch) a.onplaying = function () { a.onplaying = null; lag = lag * 0.5 + Math.min(0.25, (performance.now() - at) / 1000) * 0.5; };      // 이 폰이 얼마나 늦게 나는지
  }
  function load(a) { a.src = url; try { a.load(); } catch (e) {} }
  function swap() { kick = null; if (!cur || document.hidden) return; var b = els[1 - on]; on = 1 - on; start(b, 0, true); moved++; var old = els[1 - on]; setTimeout(function () { if (cur && els[1 - on] === old) { old.pause(); try { old.currentTime = 0; } catch (e) {} } }, 5500); }
  function tick() { if (!cur || kick || document.hidden) return; var a = els[on], left = LOOP[cur] - a.currentTime; if (!a.paused && left < 0.6) kick = setTimeout(swap, Math.max(0, (left - lag) * 1000)); }
  function begin(name, t) { cur = name; make(name); els.forEach(function (a) { a.pause(); load(a); }); on = 0; clearTimeout(kick); kick = null; start(els[0], t || 0, true); clearInterval(timer); timer = setInterval(tick, 120); }
  function play(name, fn) {
    if (!LOOP[name]) return; unlock(); stop(true); want = name; var me = ++job;
    function go() { if (me !== job || document.hidden) return; begin(name, 0); if (fn) fn("on"); }
    if (raw[name]) { go(); return; }
    if (fn) fn("load");
    fetch(DIR + name + ".mp3?v=" + GB.config.version).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(function (b) { raw[name] = b; go(); }).catch(function (e) { note = "받기 " + e.message; if (me === job && fn) fn("fail"); });
  }
  function stop(keep) { job++; cur = null; if (!keep) want = null; clearInterval(timer); clearTimeout(kick); kick = null; els.forEach(function (a) { a.onplaying = null; if (open) a.pause(); }); }
  function level(v) { if (v === lv) return; lv = v; if (!cur) return; var t = els[on].currentTime, n = cur; begin(n, t); }
  // 다른 앱에 가면 멈추고, 돌아오면 멈춘 자리부터
  function away() {
    if (!cur) return;
    if (document.hidden) { clearTimeout(kick); kick = null; els.forEach(function (a) { a.pause(); }); } else start(els[on], els[on].currentTime);
  }
  document.addEventListener("visibilitychange", away); window.addEventListener("pagehide", function () { els.forEach(function (a) { a.pause(); }); });
  document.addEventListener("click", function () { if (cur && !document.hidden && els[on].paused && !kick) { open = true; start(els[on], els[on].currentTime); } }, true);      // 못 살아났으면 누를 때 다시
  return { play: play, stop: function () { stop(); }, level: level, names: function () { return Object.keys(LOOP); }, loop: function (n) { return LOOP[n]; },
    seek: function (t) { if (cur) { clearTimeout(kick); kick = null; els[1 - on].pause(); start(els[on], Math.max(0, t)); } },
    now: function () { return cur ? { name: cur, t: els[on].currentTime, loop: LOOP[cur], round: moved, going: !els[on].paused } : null; },
    status: function () { return { open: open, lag: +lag.toFixed(3), note: note, want: want }; }, _gain: gain, _els: function () { return els; } };
})();
