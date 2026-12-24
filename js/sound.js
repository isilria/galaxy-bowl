/* 소리: 파일 없이 웹 오디오로 바로 만드는 짧은 효과음
   GB.sfx.play("chop") 처럼 부르고, 설정의 소리 켜기·끄기와 크기를 따라요.
   아이폰에서 지킬 것 (0.8.13, 인계서 0-35)
   - 그냥 두면 웹 오디오는 '주변 소리'로 쳐서 무음 모드에서 안 들려요. 소리가 켜져 있는 동안은 '재생'(audioSession.type = "playback")으로 둬요.
     대신 다른 앱에서 듣던 음악은 멈춰요. 설정에서 소리를 끄면 "auto"로 돌려놓고 소리 장치도 재워서 음악을 안 건드려요
   - 손을 뗄 때 켜지고, 켜지는 데 조금 걸려요. 그 사이에 부른 소리는 잠깐 적어 뒀다가 켜지면 바로 내요
   - 전화·다른 앱·잠금 뒤에는 상태가 "interrupted"이거나, "running"인데 시계가 멈춰 있기도 해요. 누를 때마다 살펴서 다시 켜고, 그래도 안 되면 새로 만들어요 */
GB.sfx = (function () {
  var ac = null, master = null, out = null, noiseBuf = null, last = {}, wait = [], mark = null, want = false, stuck = 0, kicked = 0;
  var LATE = 500;        // 켜지기를 기다린 소리는 이만큼(ms)까지만 늦게 내요
  // 같은 소리가 너무 자주 겹치지 않게 (초)
  var GAP = { chop: 0.05, sizzle: 0.3, bubble: 0.12, swish: 0.12, scrub: 0.1, pour: 0.08, stretch: 0.15, squish: 0.1,
              pop: 0.05, crack: 0.08, flip: 0.1, place: 0.08, click: 0.05, coin: 0.06, ding: 0.4, happy: 0.3, angry: 0.3,
              perfect: 0.1, good: 0.1, miss: 0.1, combo5: 0.5, combo10: 0.5, shake: 0.08, tap: 0.05 };

  // 폰 스피커로 들리게 키우는 배율. 뒤에 한계 장치(limiter)가 있어서 겹쳐도 찢어지지 않아요. 여린 소리는 조금 더
  var LOUD = 2, LIFT = { tap: 2, step: 2, whiff: 1.7, swish: 1.6, squish: 1.6, place: 1.6, scrub: 1.5, stretch: 1.5, flip: 1.5, foe: 1.4, click: 1.4, pour: 1.2, shake: 1.2, ding: 0.8 };

  function cfg() { return GB.layout && GB.layout.settings ? GB.layout.settings() : {}; }
  function vol() {
    var s = cfg();
    if (s.sound === false) return 0;
    return s.volume == null ? 0.6 : s.volume;
  }
  function session(on) { try { var a = navigator.audioSession, t = on ? "playback" : "auto"; if (a && a.type !== t) a.type = t; } catch (e) {} }
  function ctx() {
    if (ac) return ac;
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    session(true);      // 만들기 전에 정해 둬야 처음부터 그렇게 켜져요
    try { ac = new C(); } catch (e) { return null; }
    var lim = ac.createDynamicsCompressor(); lim.threshold.value = -8; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = 0.002; lim.release.value = 0.12;
    master = ac.createGain(); master.gain.value = LOUD; master.connect(lim); lim.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.6, ac.sampleRate);
    var d = noiseBuf.getChannelData(0), mine = ac;
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    ac.onstatechange = function () {
      if (mine !== ac) return; if (mine.state === "running") flush();
      else if (mine.state === "suspended" && want && !document.hidden) resume();      // 재우는 사이에 돌아온 경우
    };
    mark = null;
    return ac;
  }
  function hush(p) { if (p && p.catch) p.catch(function () {}); return p; }
  function resume() { want = true; if (ac) try { var a = ac, p = hush(a.resume()); if (p && p.then) p.then(function () { if (a === ac && a.state === "running") flush(); }, function () {}); } catch (e) {} }
  function sleep() { want = false; wait = []; mark = null; stuck = 0; if (ac && ac.state === "running") try { hush(ac.suspend()); } catch (e) {} }
  function drop() { var a = ac; ac = master = out = hm = mark = null; last = {}; stuck = 0; kicked = 0; if (a) { a.onstatechange = null; try { hush(a.close()); } catch (e) {} } }
  // "running"이라면서 시계가 안 가나: 1 멈춤, 0 잘 감, -1 아직 모름
  function frozen(now) {
    var m = mark, t = ac.currentTime; if (m && now - m.w < 250) return -1;
    mark = { w: now, t: t }; return !m ? -1 : t - m.t < (now - m.w) / 1000 * 0.05 ? 1 : 0;
  }
  // 폰 브라우저는 손가락이 닿아야 소리를 켤 수 있어요
  function unlock(e) {
    if (!vol()) return;
    var a = ctx(), now = performance.now(); if (!a) return;
    if (a.state === "running") {
      var f = frozen(now); stuck = 0; if (f === 0) kicked = 0; if (f !== 1) return;
      if (kicked) { drop(); ctx(); resume(); return; }
      kicked = 1; mark = null; want = true; try { a.suspend().then(function () { if (a === ac && want) resume(); }, function () {}); } catch (x) {} return;      // 재웠다 깨우면 대개 살아나요
    }
    // 누르는데도 1.5초 넘게 안 켜지면 새로 만들어요 (손을 뗄 때만: 그때 만든 것이라야 켜져요)
    if (!stuck) stuck = now; else if (now - stuck > 1500 && (!e || e.type !== "pointerdown")) { drop(); ctx(); }
    resume();
  }
  function away() { if (document.hidden) sleep(); else back(); }
  function back() { mark = null; stuck = 0; if (!ac || !vol() || document.hidden) return; want = true; if (ac.state !== "running") resume(); }      // 안 켜지면 다음에 누를 때 켜져요
  if (typeof document !== "undefined") {
    ["pointerdown", "pointerup", "touchend", "click"].forEach(function (k) { document.addEventListener(k, unlock, true); });      // 아이폰은 손을 뗄 때 켜 줘요
    document.addEventListener("keydown", unlock, true);
    document.addEventListener("visibilitychange", away);
    window.addEventListener("pagehide", sleep); window.addEventListener("pageshow", back); window.addEventListener("focus", back);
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
    o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function noise(kind, f0, f1, q, dur, peak, delay) {
    var t0 = ac.currentTime + (delay || 0), src = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = noiseBuf; fl.type = kind; fl.Q.value = q || 1;
    fl.frequency.setValueAtTime(f0, t0);
    if (f1 && f1 !== f0) fl.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    env(g, t0, Math.min(0.012, dur / 5), peak, dur);
    src.connect(fl); fl.connect(g); g.connect(out);
    src.start(t0, Math.random() * 0.3); src.stop(t0 + dur + 0.02);
  }

  var SOUNDS = {
    // 전투
    slash: function () { noise("bandpass", 1800, 5200, 1.4, 0.13, 0.35); tone("sawtooth", 900, 300, 0.1, 0.07); },
    thud: function () { tone("sine", 170, 55, 0.16, 0.5); noise("lowpass", 900, 200, 1, 0.1, 0.25); },
    bighit: function () { tone("sine", 200, 45, 0.28, 0.6); noise("bandpass", 2200, 500, 0.8, 0.18, 0.4); },
    whiff: function () { noise("bandpass", 900, 2600, 1.6, 0.14, 0.14); },
    snipe: function () { tone("sawtooth", 2600, 180, 0.3, 0.2); tone("sine", 160, 40, 0.35, 0.5); noise("highpass", 2500, 700, 0.8, 0.3, 0.35); },
    charge: function () { tone("sine", 320, 1500, 0.5, 0.1); tone("triangle", 640, 2400, 0.5, 0.05); },
    punch: function () { tone("sine", 230, 60, 0.13, 0.6); noise("lowpass", 1600, 300, 1, 0.09, 0.4); },
    shot: function () { tone("square", 1500, 380, 0.12, 0.12); noise("highpass", 3000, 5000, 1, 0.08, 0.12); },
    fire: function () { noise("lowpass", 1600, 500, 0.8, 0.35, 0.4); tone("sawtooth", 160, 70, 0.25, 0.12); },
    ice: function () { [2093, 2637, 3136].forEach(function (f, i) { tone("sine", f, f * 0.98, 0.16, 0.1, i * 0.04); }); },
    steam: function () { noise("highpass", 3500, 6500, 0.6, 0.5, 0.2); },
    spore: function () { tone("sine", 520, 260, 0.3, 0.12); noise("bandpass", 1400, 700, 2, 0.3, 0.12); },
    step: function () { tone("triangle", 210, 140, 0.05, 0.14); },
    ko: function () { [660, 494, 330].forEach(function (f, i) { tone("triangle", f, f * 0.9, 0.12, 0.2, i * 0.07); }); },
    cheer: function () { [659, 784, 988].forEach(function (f, i) { tone("triangle", f, f, 0.1, 0.18, i * 0.06); }); },
    shout: function () { tone("sawtooth", 150, 230, 0.25, 0.22); },
    heal: function () { [880, 1109, 1319].forEach(function (f, i) { tone("sine", f, f, 0.2, 0.14, i * 0.07); }); },
    foe: function () { tone("triangle", 260, 200, 0.2, 0.2); tone("triangle", 196, 160, 0.25, 0.2, 0.14); },
    win: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone("triangle", f, f, i === 3 ? 0.4 : 0.14, 0.22, i * 0.12); }); },
    lose: function () { [392, 349, 294].forEach(function (f, i) { tone("triangle", f, f, 0.3, 0.2, i * 0.2); }); },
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

  // 이어지는 소리 (꾹 누르는 힘, 늘어나는 반죽): hum(높이, 크기), 끝낼 때 hum(0)
  var hm = null;
  function hum(fq, g) {
    var v = vol(), a = ac; if (!a || a.state !== "running" || (!hm && !(fq && v))) return;
    if (!hm) { hm = { o: a.createOscillator(), g: a.createGain() }; hm.o.type = "triangle"; hm.g.gain.value = 0.0001; hm.o.connect(hm.g); hm.g.connect(master); hm.o.start(); }
    if (fq) hm.o.frequency.setTargetAtTime(fq, a.currentTime, 0.03);
    hm.g.gain.setTargetAtTime(fq ? Math.max(0.0001, (g || 0.1) * v) : 0.0001, a.currentTime, 0.04);
  }

  // 한 소리마다 크기 조절을 따로 둬요 (하나로 쓰면 여린 소리가 앞에 울리던 소리까지 줄여요)
  function sound(name, gain) {
    var now = ac.currentTime, v = vol(); if (!v) return;
    if (last[name] != null && now - last[name] < (GAP[name] || 0.05)) return;
    last[name] = now;
    out = ac.createGain(); out.gain.value = v * (gain == null ? 1 : gain) * (LIFT[name] || 1); out.connect(master);
    try { SOUNDS[name](); } catch (e) {}
  }
  function flush() { var q = wait, now = performance.now(); wait = []; q.forEach(function (w) { if (now - w.at < LATE) sound(w.name, w.gain); }); }

  return {
    hum: hum,
    play: function (name, gain) {
      if (!vol() || !SOUNDS[name] || document.hidden) return;
      var a = ctx(); if (!a) return;
      if (a.state === "running") { sound(name, gain); return; }
      if (wait.length > 5) wait.shift(); wait.push({ name: name, gain: gain, at: performance.now() });
    },
    // 설정에서 켜고 끌 때
    set: function (on) { if (on) { session(true); unlock(); } else { sleep(); session(false); } },
    // 들어 보기: 소리를 내 보고, 정말 켜졌는지 잠시 뒤에 알려 줘요. "on" 켜짐 · "off" 설정에서 꺼 둠 · "none" 못 켬
    test: function (fn) {
      if (!vol()) { fn("off"); return; }
      unlock(); last.win = null; this.play("win");
      setTimeout(function () { var t = ac ? ac.currentTime : 0; setTimeout(function () { fn(ac && ac.state === "running" && ac.currentTime > t ? "on" : "none"); }, 200); }, 350);
    },
    names: function () { return Object.keys(SOUNDS); },
    _debug: function () { return { ac: ac, wait: wait.length, mark: mark }; },
  };
})();
