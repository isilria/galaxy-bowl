/* 소리: 파일 없이 웹 오디오로 바로 만드는 짧은 효과음
   GB.sfx.play("chop") 처럼 부르고, 설정의 소리 켜기·끄기와 크기를 따라요. */
GB.sfx = (function () {
  var ac = null, master = null, noiseBuf = null, last = {};
  // 같은 소리가 너무 자주 겹치지 않게 (초)
  var GAP = { chop: 0.05, sizzle: 0.3, bubble: 0.12, swish: 0.12, scrub: 0.1, pour: 0.08, stretch: 0.15, squish: 0.1,
              pop: 0.05, crack: 0.08, flip: 0.1, place: 0.08, click: 0.05, coin: 0.06, ding: 0.4, happy: 0.3, angry: 0.3,
              perfect: 0.1, good: 0.1, miss: 0.1, combo5: 0.5, combo10: 0.5, shake: 0.08, tap: 0.05 };

  function vol() {
    var s = GB.layout && GB.layout.settings ? GB.layout.settings() : {};
    if (s.sound === false) return 0;
    return s.volume == null ? 0.6 : s.volume;
  }
  function ctx() {
    if (ac) return ac;
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    try { ac = new C(); } catch (e) { return null; }
    master = ac.createGain(); master.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.6, ac.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ac;
  }
  // 폰 브라우저는 손가락이 닿아야 소리를 켤 수 있어요
  function unlock() { var a = ctx(); if (a && a.state === "suspended") a.resume(); }
  if (typeof document !== "undefined") {
    document.addEventListener("pointerdown", unlock, true);
    document.addEventListener("keydown", unlock, true);
  }

  function env(g, t0, a, peak, dur) {
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  }
  function tone(type, f0, f1, dur, peak, delay) {
    var t0 = ac.currentTime + (delay || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t0);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    env(g, t0, Math.min(0.01, dur / 4), peak, dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function noise(kind, f0, f1, q, dur, peak, delay) {
    var t0 = ac.currentTime + (delay || 0), src = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = noiseBuf; fl.type = kind; fl.Q.value = q || 1;
    fl.frequency.setValueAtTime(f0, t0);
    if (f1 && f1 !== f0) fl.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    env(g, t0, Math.min(0.012, dur / 5), peak, dur);
    src.connect(fl); fl.connect(g); g.connect(master);
    src.start(t0, Math.random() * 0.3); src.stop(t0 + dur + 0.02);
  }

  var SOUNDS = {
    chop: function () { noise("highpass", 2500, 2500, 0.7, 0.05, 0.5); tone("triangle", 220, 120, 0.06, 0.25); },
    sizzle: function () { noise("bandpass", 5200, 3800, 0.8, 0.4, 0.12); },
    bubble: function () { var f = 380 + Math.random() * 380; tone("sine", f, f * 1.6, 0.07, 0.18); },
    swish: function () { noise("bandpass", 700, 1500, 1.2, 0.16, 0.16); },
    scrub: function () { noise("bandpass", 2400, 1800, 2, 0.08, 0.14); },
    pour: function () { noise("highpass", 6000, 6000, 0.5, 0.05, 0.12); },
    stretch: function () { tone("triangle", 260, 420, 0.18, 0.12); noise("bandpass", 900, 1300, 2, 0.15, 0.06); },
    squish: function () { tone("sine", 180, 90, 0.12, 0.3); noise("lowpass", 600, 300, 1, 0.1, 0.12); },
    pop: function () { tone("sine", 700, 220, 0.08, 0.3); },
    crack: function () { noise("highpass", 1800, 900, 0.8, 0.09, 0.55); tone("square", 140, 80, 0.05, 0.12); },
    flip: function () { noise("bandpass", 600, 2200, 1, 0.12, 0.22); noise("bandpass", 5000, 4000, 1, 0.2, 0.08, 0.08); },
    place: function () { tone("sine", 150, 70, 0.12, 0.35); },
    click: function () { tone("square", 1400, 1400, 0.025, 0.12); },
    tap: function () { tone("triangle", 900, 900, 0.03, 0.1); },
    shake: function () { noise("highpass", 3500, 3500, 1, 0.04, 0.18); },
    ding: function () { tone("sine", 1320, 1320, 0.9, 0.25); tone("sine", 1980, 1980, 0.6, 0.1); },
    coin: function () { tone("square", 988, 988, 0.07, 0.12); tone("square", 1319, 1319, 0.16, 0.12, 0.07); },
    happy: function () { tone("triangle", 660, 660, 0.09, 0.2); tone("triangle", 880, 880, 0.14, 0.2, 0.09); },
    angry: function () { tone("sawtooth", 220, 120, 0.3, 0.14); },
    perfect: function () { [1047, 1319, 1568, 2093].forEach(function (f, i) { tone("sine", f, f, 0.18, 0.2, i * 0.05); }); },
    good: function () { tone("triangle", 880, 880, 0.12, 0.2); },
    miss: function () { tone("triangle", 330, 250, 0.18, 0.2); },
    combo5: function () { [784, 988, 1175].forEach(function (f, i) { tone("triangle", f, f, 0.15, 0.2, i * 0.07); }); },
    combo10: function () { [784, 988, 1175, 1568, 1976].forEach(function (f, i) { tone("triangle", f, f, 0.2, 0.22, i * 0.07); }); },
  };

  return {
    play: function (name, gain) {
      var v = vol(); if (!v || !SOUNDS[name]) return;
      var a = ctx(); if (!a || a.state !== "running") return;
      var now = a.currentTime;
      if (last[name] != null && now - last[name] < (GAP[name] || 0.05)) return;
      last[name] = now;
      master.gain.value = v * (gain == null ? 1 : gain);
      try { SOUNDS[name](); } catch (e) {}
    },
    names: function () { return Object.keys(SOUNDS); },
  };
})();
