/* 소리: 파일 없이 바로 만드는 짧은 효과음
   GB.sfx.play("chop") 처럼 부르고, 설정의 소리 켜기·끄기와 크기를 따라요.

   내보내는 길이 넷이에요 (0.8.15, 인계서 0-37). 아이폰은 한 길이 막혀도 "잘 나고 있다"고만 알려 줘서, 어느 길이 들리는지는 귀로 골라야 해요 (js/sound-lab.js)
   - tag    : 소리를 미리 WAV 로 구워 <audio> 여러 개로 틀어요. 웹 오디오의 출구를 안 써요. 아이폰·아이패드의 기본
   - loop   : 웹 오디오 + 소리 없는 <audio> 를 계속 틀어 둠
   - stream : 웹 오디오의 끝을 <audio> 하나로 돌려서 냄
   - web    : 웹 오디오 그대로 (0.8.14 까지의 길). 컴퓨터·안드로이드의 기본
   고른 길은 설정 sndWay 에 남아요.

   아이폰에서 지킬 것
   - 소리가 켜져 있는 동안은 '재생'(audioSession.type = "playback")으로 둬야 무음 모드에서 들려요. 대신 다른 앱 음악은 멈춰요.
     그냥 한 번 더 "playback"이라고 하면 안 먹는 일이 있어서(웹킷 버그 323104) "ambient"로 바꿨다가 돌려놔요 (flip)
   - 손을 뗄 때(touchend·click) 켜져요. <audio> 는 하나하나 그때 한 번씩 틀어 둬야 나중에도 나요
   - <audio> 의 volume 은 아이폰에서 안 먹어서 크기를 WAV 에 구워 넣어요
   - 이어지는 소리(bed: 팬의 치지직, 끓는 소리)는 2.6초 조각을 겹쳐 이어요. 네 길이 다 같은 방식이고, 조리 화면이 매 순간 다시 불러 줘야 이어져요 (안 부르면 0.4초 안에 저절로 멈춤)
   - 전화·다른 앱·잠금 뒤에는 상태가 "interrupted"이거나, "running"인데 시계가 멈춰 있기도 해요. 누를 때마다 살펴서 다시 켜고, 그래도 안 되면 새로 만들어요 */
GB.sfx = (function () {
  var ac = null, master = null, out = null, noiseBuf = null, last = {}, wait = [], mark = null, want = false, stuck = 0, kicked = 0;
  var LATE = 500;        // 켜지기를 기다린 소리는 이만큼(ms)까지만 늦게 내요
  var IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  var WAYS = { tag: 1, loop: 1, stream: 1, web: 1 }, forced = null, loud = null, turn = true, note = "", shut = false;
  // 같은 소리가 너무 자주 겹치지 않게 (초)
  var GAP = { chop: 0.05, sizzle: 0.3, bubble: 0.12, swish: 0.12, scrub: 0.1, pour: 0.08, stretch: 0.15, squish: 0.1,
              pop: 0.05, crack: 0.08, flip: 0.1, place: 0.08, click: 0.05, coin: 0.06, ding: 0.4, happy: 0.3, angry: 0.3,
              perfect: 0.1, good: 0.1, miss: 0.1, combo5: 0.5, combo10: 0.5, shake: 0.08, tap: 0.05 };

  // 폰 스피커로 들리게 키우는 배율. 뒤에 한계 장치(limiter)가 있어서 겹쳐도 찢어지지 않아요. 여린 소리는 조금 더
  var LOUD = 2, LIFT = { tap: 2, step: 2, whiff: 1.7, swish: 1.6, squish: 1.6, place: 1.6, scrub: 1.5, stretch: 1.5, flip: 1.5, foe: 1.4, click: 1.4, pour: 1.2, shake: 1.2, ding: 0.8 };

  function cfg() { return GB.layout && GB.layout.settings ? GB.layout.settings() : {}; }
  function vol() {
    if (shut) return 0; if (loud) return loud;
    var s = cfg();
    if (s.sound === false) return 0;
    return s.volume == null ? 0.6 : s.volume;
  }
  function way() { var w = forced || cfg().sndWay; return WAYS[w] ? w : IOS ? "tag" : "web"; }
  function kind(t) { try { var a = navigator.audioSession; if (a && a.type !== t) a.type = t; } catch (e) {} }
  // 아이폰의 소리 종류를 '재생'으로. turn 이면 한 번 바꿨다가 돌려놔서 꼭 먹게 해요
  function session(on) {
    if (!on) { kind("auto"); turn = true; return; }
    if (turn) { turn = false; kind("ambient"); setTimeout(function () { if (vol() && !document.hidden) kind("playback"); }, 0); } else kind("playback");
  }
  function quiet(p) { if (p && p.catch) p.catch(function (e) { note = e && e.name || "오류"; }); return p; }

  // ── 웹 오디오 (web · loop · stream)
  function noiseIn(c) {
    var b = c.createBuffer(1, Math.floor(c.sampleRate * 0.6), c.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  function chain(c, to) {
    var lim = c.createDynamicsCompressor(), m = c.createGain(); lim.threshold.value = -8; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = 0.002; lim.release.value = 0.12;
    m.gain.value = LOUD; m.connect(lim); lim.connect(to); return m;
  }
  function ctx() {
    if (ac) return ac;
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    try { ac = new C(); } catch (e) { return null; }
    var mine = ac, end = ac.destination;
    if (way() === "stream" && ac.createMediaStreamDestination) { end = ac.createMediaStreamDestination(); side = tag(); side.srcObject = end.stream; }
    master = chain(ac, end); noiseBuf = noiseIn(ac);
    ac.onstatechange = function () {
      if (mine !== ac) return; if (mine.state === "running") flush();
      else if (mine.state === "suspended" && want && !document.hidden) resume();      // 재우는 사이에 돌아온 경우
    };
    mark = null;
    return ac;
  }
  function resume() { want = true; if (ac) try { var a = ac, p = quiet(a.resume()); if (p && p.then) p.then(function () { if (a === ac && a.state === "running") flush(); }, function () {}); } catch (e) {} }
  function drop() {
    var a = ac; ac = master = out = hm = mark = null; bufs = {}; if (bd) { bd.on = []; bd.old = null; bd.key = ""; } last = {}; stuck = 0; kicked = 0;
    if (side && side.srcObject) { side.pause(); side.srcObject = null; side = null; }
    if (a) { a.onstatechange = null; try { quiet(a.close()); } catch (e) {} }
  }
  // "running"이라면서 시계가 안 가나: 1 멈춤, 0 잘 감, -1 아직 모름
  function frozen(now) {
    var m = mark, t = ac.currentTime; if (m && now - m.w < 250) return -1;
    mark = { w: now, t: t }; return !m ? -1 : t - m.t < (now - m.w) / 1000 * 0.05 ? 1 : 0;
  }
  function wake(e) {
    var a = ctx(), now = performance.now(); if (!a) return;
    if (way() === "loop" && !side) { side = tag(); side.loop = true; side.src = blank(1); }
    if (side && side.paused && lift(e)) quiet(side.play());
    if (a.state === "running") {
      var f = frozen(now); stuck = 0; if (f === 0) kicked = 0; if (f !== 1) return;
      if (kicked) { drop(); ctx(); resume(); if (side) quiet(side.play()); return; }
      kicked = 1; mark = null; want = true; try { a.suspend().then(function () { if (a === ac && want) resume(); }, function () {}); } catch (x) {} return;      // 재웠다 깨우면 대개 살아나요
    }
    // 누르는데도 1.5초 넘게 안 켜지면 새로 만들어요 (손을 뗄 때만: 그때 만든 것이라야 켜져요)
    if (!stuck) stuck = now; else if (now - stuck > 1500 && lift(e)) { drop(); ctx(); if (side) quiet(side.play()); }
    resume();
  }

  // ── <audio> 로 내는 길 (tag). 소리 하나를 오프라인으로 그려 두고, 크기를 구워 넣은 WAV 를 틀어요
  var RATE = 44100, POOL = 8, side = null, pool = [], pcm = {}, urls = {}, ready = false, blanks = {}, baking = null;
  function tag() { var a = document.createElement("audio"); a.preload = "auto"; a.setAttribute("playsinline", ""); a.setAttribute("x-webkit-airplay", "deny"); try { a.disableRemotePlayback = true; } catch (e) {} return a; }
  function wav(d, k) {
    var n = d.length, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), i, x;
    function str(o, t) { for (var j = 0; j < t.length; j++) v.setUint8(o + j, t.charCodeAt(j)); }
    str(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); str(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, RATE, true); v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, "data"); v.setUint32(40, n * 2, true);
    for (i = 0; i < n; i++) { x = d[i] * k; v.setInt16(44 + i * 2, Math.max(-0.98, Math.min(0.98, x)) * 32767, true); }
    return URL.createObjectURL(new Blob([b], { type: "audio/wav" }));
  }
  function blank(sec) { return blanks[sec] || (blanks[sec] = wav(new Float32Array(Math.round(RATE * sec)), 1)); }
  // 소리 하나 그리기. 끝나면 fn
  function bake(name, fn) {
    if (pcm[name]) { if (fn) fn(); return; }
    var O = window.OfflineAudioContext || window.webkitOfflineAudioContext, c, keep = [ac, out, noiseBuf], done = false;
    if (!O) { note = "오프라인 없음"; return; }
    try {
      c = new O(1, Math.round(RATE * (/^test/.test(name) ? 2.2 : 1.3)), RATE);
      ac = c; noiseBuf = noiseIn(c); out = c.createGain(); out.gain.value = LIFT[name] || 1; out.connect(chain(c, c.destination));
      if (/^hum/.test(name)) tone("triangle", +name.slice(3), 0, 0.17, 0.2); else SOUNDS[name]();
    } catch (e) { note = "굽기 " + e.name; c = null; }
    ac = keep[0]; out = keep[1]; noiseBuf = keep[2]; if (!c) return;
    function end(b) {
      if (done) return; done = true; var d = b.getChannelData(0), n = d.length; while (n > 900 && Math.abs(d[n - 1]) < 0.0008) n--;
      pcm[name] = new Float32Array(d.subarray(0, n)); if (fn) fn();
    }
    c.oncomplete = function (e) { end(e.renderedBuffer); };
    try { var p = c.startRendering(); if (p && p.then) p.then(end, function (e) { note = "굽기 " + (e && e.name); }); } catch (e) { note = "굽기 " + e.name; }
  }
  // 첫 소리가 안 늦게 틈틈이 미리 구워 둬요
  function bakeAll() {
    if (baking) return; baking = Object.keys(SOUNDS).filter(function (n) { return !/^test/.test(n); }); for (var f = 120; f <= 510; f += 30) baking.push("hum" + f);
    (function next() { var n = baking.shift(); if (n) bake(n, function () { setTimeout(next, 12); }); })();
  }
  function lift(e) { return !e || !e.type || e.type !== "pointerdown"; }      // 손을 떼는 때인가
  function openTags(e) {
    bakeAll(); if (ready || !lift(e)) return;
    ready = true; while (pool.length < POOL) pool.push({ el: tag(), at: 0, url: "" });
    while (bedEls.length < 3) bedEls.push({ el: tag(), at: 0, url: "", n: 0 });
    pool.concat(bedEls).forEach(function (p) {
      p.el.src = p.url = blank(0.05); var r = p.el.play();
      if (r && r.catch) r.catch(function (x) { if (x && x.name === "NotAllowedError") { ready = false; note = x.name; } });
    });
  }
  function playTag(name, gain, late) {
    var k = Math.round(vol() * (gain == null ? 1 : gain) * 1.25 * 20) / 20, key = name + "@" + k; if (!k) return;
    if (isReg(name)) make(name);
    if (!pcm[name]) { bake(name, function () { if (performance.now() - late < LATE && vol() && !document.hidden) playTag(name, gain, late); }); return; }
    var u = urls[key] || (urls[key] = wav(pcm[name], k)), b = null, i, p, r;
    for (i = 0; i < pool.length; i++) { p = pool[i]; r = (p.el.paused || p.el.ended ? 1e9 : 0) + (p.url === u ? 1e8 : 0) - p.at / 1e3; if (!b || r > b.r) b = { r: r, p: p }; }      // 쉬는 것 중 같은 소리를 물고 있던 것부터
    if (!b) return; p = b.p; p.at = performance.now();
    try { if (p.url !== u) { p.el.src = p.url = u; } else p.el.currentTime = 0; } catch (e) {}
    r = p.el.play();
    if (r && r.catch) r.catch(function (x) { note = x && x.name; if (x && x.name === "NotAllowedError") { ready = false; if (wait.length < 5) wait.push({ name: name, gain: gain, at: late }); } });
  }

  // ── 숫자로 빚은 소리(js/cook/snd.js)와 이어지는 소리
  var REG = {}, SEG = 2600, FADE = 450, lastV = {}, bufs = {}, bedEls = [], bedUrl = {}, bd = null, warmQ = [], warming = false;
  function isReg(key) { return !!REG[key.split("#")[0]]; }
  function make(key) { var p = key.split("#"); return pcm[key] || (pcm[key] = REG[p[0]].gen(+p[1] || 0)); }
  function pick(name) { var n = REG[name].n || 1, v = Math.floor(Math.random() * n); if (n > 1 && v === lastV[name]) v = (v + 1) % n; lastV[name] = v; return name + "#" + v; }
  function bufOf(key) { if (!bufs[key]) { var d = make(key), b = ac.createBuffer(1, d.length, RATE); b.getChannelData(0).set(d); bufs[key] = b; delete pcm[key]; } return bufs[key]; }
  function playBuf(key, gain) { var s = ac.createBufferSource(), g = ac.createGain(); s.buffer = bufOf(key); g.gain.value = vol() * (gain == null ? 1 : gain) * 1.25 / LOUD; s.connect(g); g.connect(master); s.start(); return { s: s, g: g }; }
  function bedWav(key) {      // 이어지는 소리는 커서 크기 하나만 들고 있어요
    var k = Math.round(vol() * 1.25 * 20) / 20, q = bedUrl[key]; if (q && q.k === k) return q.u;
    if (q) setTimeout(function () { URL.revokeObjectURL(q.u); }, 6000);
    bedUrl[key] = { k: k, u: wav(make(key), k) }; delete pcm[key]; return bedUrl[key].u;
  }
  function live() { return !!vol() && !document.hidden && (way() === "tag" ? ready : !!ac && ac.state === "running"); }
  // 조각 하나 틀기 → off(ms): 그만큼 뒤에 끝
  function piece(name) {
    var key = pick(name), p, u, i, id, b, r;
    if (way() !== "tag") { b = playBuf(key); return { end: performance.now() + SEG, off: function (ms) { try { var t = ac.currentTime, v = b.g.gain.value; b.g.gain.cancelScheduledValues(t); b.g.gain.setValueAtTime(v, t); b.g.gain.linearRampToValueAtTime(0, t + ms / 1000); b.s.stop(t + ms / 1000 + 0.01); } catch (e) {} } }; }
    u = bedWav(key); for (i = 0; i < bedEls.length; i++) { var q = bedEls[i], f = q.el.paused || q.el.ended; if (!p || (f && !p.f) || (f === p.f && q.at < p.q.at)) p = { q: q, f: f }; }
    if (!p) return null; p = p.q; p.at = performance.now(); id = ++p.n;
    try { if (p.url !== u) p.el.src = p.url = u; else p.el.currentTime = 0; } catch (e) {}
    r = p.el.play(); if (r && r.catch) r.catch(function (x) { note = x && x.name; if (x && x.name === "NotAllowedError") ready = false; });
    return { end: p.at + SEG, off: function (ms) { setTimeout(function () { if (p.n === id) p.el.pause(); }, ms); } };      // <audio> 는 크기를 못 줄여서 새 조각 밑에서 끊어요
  }
  function pump() {
    var now = performance.now(), v = vol(), diff = bd.key !== bd.want || bd.vol !== v, h; bd.on = bd.on.filter(function (q) { return q.end > now; });
    if (diff ? bd.key && now - bd.at < 280 : now < bd.next) return;
    if (diff) { bd.on.forEach(function (q) { q.off(350); }); bd.old = bd.on; bd.on = []; }
    h = piece(bd.want); if (h) bd.on.push(h); bd.key = bd.want; bd.vol = v; if (diff) bd.at = now; bd.next = now + SEG - FADE;
  }
  function bedOff(soft) {
    if (!bd) return; var b = bd; bd = null; clearInterval(b.timer); b.on.concat(b.old || []).forEach(function (q) { q.off(soft ? 90 : 0); });
    if (soft && live() && performance.now() - b.t0 > 500) { var e = "end_" + b.want.replace(/^bed_|\d+$/g, ""); if (REG[e]) sound(e); }
  }
  function bed(name, hard) {
    if (!name || !REG[name]) { bedOff(!hard); return; }
    if (!live()) { bedOff(false); return; }
    if (!bd) { bd = { on: [], key: "", at: 0, next: 0, t0: performance.now(), miss: 0 }; bd.timer = setInterval(function () { if (!bd) return; if (++bd.miss > 5 || !live()) bedOff(false); else if (bd.want) pump(); }, 60); }
    bd.miss = 0; bd.want = name; pump();
  }
  // 조리 화면에 들어올 때 틈틈이 미리 빚어 둬요
  function warm(names) {
    names.forEach(function (n) { for (var v = 0; v < (REG[n].n || 1); v++) warmQ.push(n + "#" + v); }); if (warming) return; warming = true;
    (function next() { var k = warmQ.shift(); if (!k) { warming = false; return; } if (vol()) { try { if (way() === "tag") { if (REG[k.split("#")[0]].bed) bedWav(k); else make(k); } else if (ac) bufOf(k); else make(k); } catch (e) {} } setTimeout(next, 25); })();
  }

  // ── 켜고 재우기
  function unlock(e) {
    if (!vol()) return;
    session(true);
    if (way() === "tag") { openTags(e); if (ready) flush(); } else wake(e);
  }
  function sleep() {
    want = false; wait = []; mark = null; stuck = 0; turn = true;
    if (ac && ac.state === "running") try { quiet(ac.suspend()); } catch (e) {}
    if (side) side.pause(); bedOff(false); pool.concat(bedEls).forEach(function (p) { p.el.pause(); });
  }
  function away() { if (document.hidden) sleep(); else back(); }
  function back() {
    mark = null; stuck = 0; if (!vol() || document.hidden || !(ac || ready)) return;
    session(true); if (!ac) return; want = true; if (side && side.paused) quiet(side.play()); if (ac.state !== "running") resume();      // 안 켜지면 다음에 누를 때 켜져요
  }
  // 길을 바꾸거나 처음부터 다시
  function clear() {
    sleep(); drop(); if (side) { side.pause(); side = null; }
    pool.concat(bedEls).forEach(function (p) { p.el.pause(); p.el.removeAttribute("src"); }); pool = []; bedEls = []; ready = false; wait = []; note = "";
  }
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

  function bells(n) { for (var i = 0; i < n; i++) { tone("triangle", 880, 880, n === 1 ? 1.2 : 0.42, 0.4, i * 0.45); tone("sine", 1760, 1760, n === 1 ? 0.9 : 0.3, 0.2, i * 0.45); } }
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
    // 소리 시험용: 번호만큼 또렷하게 울려요 (1번은 한 번, 2번은 두 번)
    test1: function () { bells(1); }, test2: function () { bells(2); }, test3: function () { bells(3); }, test4: function () { bells(4); },
    combo10: function () { [784, 988, 1175, 1568, 1976].forEach(function (f, i) { tone("triangle", f, f, 0.2, 0.22, i * 0.07); }); },
  };

  // 이어지는 소리 (꾹 누르는 힘, 늘어나는 반죽): hum(높이, 크기), 끝낼 때 hum(0)
  var hm = null, humAt = 0;
  function hum(fq, g) {
    var v = vol(), a = ac;
    if (way() === "tag") {      // <audio> 는 높이를 못 바꿔서, 가까운 높이의 짧은 소리를 이어 붙여요
      var t = performance.now(); if (!fq || !v || !ready || document.hidden || t - humAt < 125) return;
      humAt = t; playTag("hum" + Math.round(fq / 30) * 30, (g || 0.1) * 5, t); return;
    }
    if (!a || a.state !== "running" || (!hm && !(fq && v))) return;
    if (!hm) { hm = { o: a.createOscillator(), g: a.createGain() }; hm.o.type = "triangle"; hm.g.gain.value = 0.0001; hm.o.connect(hm.g); hm.g.connect(master); hm.o.start(); }
    if (fq) hm.o.frequency.setTargetAtTime(fq, a.currentTime, 0.03);
    hm.g.gain.setTargetAtTime(fq ? Math.max(0.0001, (g || 0.1) * v) : 0.0001, a.currentTime, 0.04);
  }

  // 한 소리마다 크기 조절을 따로 둬요 (하나로 쓰면 여린 소리가 앞에 울리던 소리까지 줄여요)
  function sound(name, gain, late) {
    var tg = way() === "tag", now = tg ? performance.now() / 1000 : ac.currentTime, v = vol(); if (!v) return;
    if (last[name] != null && now - last[name] < (GAP[name] || REG[name] && REG[name].gap || 0.05)) return;
    last[name] = now;
    if (REG[name]) { name = pick(name); if (!tg) { try { playBuf(name, gain); } catch (e) {} return; } }
    if (tg) { playTag(name, gain, late || performance.now()); return; }
    out = ac.createGain(); out.gain.value = v * (gain == null ? 1 : gain) * (LIFT[name] || 1); out.connect(master);
    try { SOUNDS[name](); } catch (e) {}
  }
  function flush() { var q = wait, now = performance.now(); wait = []; q.forEach(function (w) { if (now - w.at < LATE) sound(w.name, w.gain, w.at); }); }

  return {
    hum: hum, bed: bed, warm: warm,
    add: function (m) { for (var k in m) REG[k] = m[k]; }, seg: function (len, fade) { SEG = len * 1000; FADE = fade * 1000; },
    play: function (name, gain) {
      if (!vol() || !(SOUNDS[name] || REG[name]) || document.hidden) return;
      if (way() === "tag" ? ready : ctx() && ac.state === "running") { sound(name, gain); return; }
      if (wait.length > 5) wait.shift(); wait.push({ name: name, gain: gain, at: performance.now() });
    },
    // 설정에서 켜고 끌 때
    set: function (on) { if (on) unlock(); else { sleep(); session(false); } },
    // 들어 보기. 소리를 보낸 것까지만 알 수 있어요(정말 들렸는지는 폰이 안 알려 줘요). "sent" 보냄 · "off" 설정에서 꺼 둠 · "none" 못 켬
    test: function (fn) {
      if (!vol()) { fn("off"); return; }
      turn = true; unlock(); last.win = null; this.play("win"); var me = this;
      setTimeout(function () { fn(me.status().ok ? "sent" : "none"); }, 600);
    },
    // 소리 시험(js/sound-lab.js): 길 하나를 처음부터 새로 열어 크게 울려요. 꼭 누르는 순간에 불러요
    probe: function (w, name) { shut = false; clear(); forced = w; loud = 1; turn = true; last = {}; unlock(); this.play(name); },
    probeEnd: function (w) { clear(); forced = null; loud = null; session(false); if (w) { var s = cfg(); s.sndWay = w; s.sound = true; } if (vol()) unlock(); },
    hush: function (on) { shut = on; if (on) { clear(); session(false); } },
    way: way, ios: IOS, ready: function (name) { bake(name); },
    status: function () {
      var w = way(), S = null, n = 0; try { S = navigator.audioSession; } catch (e) {}
      pool.forEach(function (p) { if (p.el.currentTime > 0 && !p.el.error) n++; });
      return { way: w, ok: w === "tag" ? ready && n > 0 : !!ac && ac.state === "running", state: w === "tag" ? (ready ? "열림" : "닫힘") : ac ? ac.state : "없음",
               time: ac ? +ac.currentTime.toFixed(2) : null, side: side ? (side.paused ? "멈춤" : "도는 중") : null, played: n, type: S ? S.type : "없음", sess: S && S.state || "", note: note };
    },
    names: function () { return Object.keys(SOUNDS).filter(function (n) { return !/^test/.test(n); }); },
    _debug: function () { return { ac: ac, wait: wait.length, mark: mark, pool: pool, beds: bedEls, bed: bd, ready: ready, pcm: pcm, reg: REG }; },
  };
})();
