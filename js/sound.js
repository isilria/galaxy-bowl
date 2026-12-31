/* 소리: 숫자로 빚은 효과음과 견본 파일(js/snd/real.js)을 내보내는 곳
   GB.sfx.play("coin") 처럼 부르고, 설정의 소리 켜기·끄기와 크기를 따라요. 소리 하나하나는 js/cook/snd.js(조리)와 js/snd/(가게, 전투, 단추)에서 빚어 REG 에 담아요.
   talk(소리 줄) 은 그 자리에서 빚은 긴 소리(말소리, js/snd/voice.js) 하나를 내요. 새로 부르면 앞의 것은 끊겨요.
   cut("ship_go") 는 나던 소리를 끊어요. soft("btn") 은 '이번에 다른 소리가 안 났으면' 나는 소리예요 (단추, 풍선창, 알림 글. js/snd/auto.js)
   한꺼번에 많이 나면(crowd) 작은 소리부터 빼고 나머지는 조금 줄여요. <audio> 길에는 한계 장치가 없어서 꼭 있어야 해요
   크기: 효과음은 설정 volume × fxVol, 배경음악은 level("music") = volume × musicVol (없으면 0.7). 음악은 js/bgm-scene.js 가 이 값을 봐요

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
  var ac = null, master = null, out = null, last = {}, wait = [], mark = null, want = false, stuck = 0, kicked = 0;
  var LATE = 500;        // 켜지기를 기다린 소리는 이만큼(ms)까지만 늦게 내요
  var IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  var WAYS = { tag: 1, loop: 1, stream: 1, web: 1 }, forced = null, loud = null, turn = true, note = "", shut = false;
  var LOUD = 2;          // 웹 오디오 길에서 한계 장치(limiter) 앞에 곱하는 배율. 숫자로 빚은 소리는 이만큼 나눠서 넣어요

  function cfg() { return GB.layout && GB.layout.settings ? GB.layout.settings() : {}; }
  function level(kind) {      // "fx" 효과음, "music" 배경음악
    if (shut) return 0; if (loud) return kind === "music" ? 0 : loud;
    var s = cfg(), k = kind === "music" ? s.musicVol : s.fxVol;
    if (s.sound === false) return 0;
    return (s.volume == null ? 0.6 : s.volume) * (k == null ? (kind === "music" ? 0.7 : 1) : k);
  }
  function vol() { return level("fx"); }
  function way() { var w = forced || cfg().sndWay; return WAYS[w] ? w : IOS ? "tag" : "web"; }
  function kind(t) { try { var a = navigator.audioSession; if (a && a.type !== t) a.type = t; } catch (e) {} }
  // 아이폰의 소리 종류를 '재생'으로. turn 이면 한 번 바꿨다가 돌려놔서 꼭 먹게 해요
  function session(on) {
    if (!on) { kind("auto"); turn = true; return; }
    if (turn) { turn = false; kind("ambient"); setTimeout(function () { if (vol() && !document.hidden) kind("playback"); }, 0); } else kind("playback");
  }
  function quiet(p) { if (p && p.catch) p.catch(function (e) { note = e && e.name || "오류"; }); return p; }

  // ── 웹 오디오 (web · loop · stream)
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
    master = chain(ac, end);
    ac.onstatechange = function () {
      if (mine !== ac) return; if (mine.state === "running") flush();
      else if (mine.state === "suspended" && want && !document.hidden) resume();      // 재우는 사이에 돌아온 경우
    };
    mark = null;
    return ac;
  }
  function resume() { want = true; if (ac) try { var a = ac, p = quiet(a.resume()); if (p && p.then) p.then(function () { if (a === ac && a.state === "running") flush(); }, function () {}); } catch (e) {} }
  function drop() {
    var a = ac; ac = master = out = hm = mark = null; bufs = {}; shots = {}; if (bd) { bd.on = []; bd.old = null; bd.key = ""; } last = {}; stuck = 0; kicked = 0;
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
  var RATE = 44100, POOL = 24, FIRST = 12, side = null, pool = [], pcm = {}, urls = {}, ready = false, blanks = {}, baking = null;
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
    var O = window.OfflineAudioContext || window.webkitOfflineAudioContext, c, keep = [ac, out], done = false;
    if (!O) { note = "오프라인 없음"; return; }
    try {
      c = new O(1, Math.round(RATE * (/^test/.test(name) ? 2.2 : 1.3)), RATE);
      ac = c; out = c.createGain(); out.connect(chain(c, c.destination));
      if (/^hum/.test(name)) tone("triangle", +name.slice(3), 0, 0.17, 0.2); else SOUNDS[name]();
    } catch (e) { note = "굽기 " + e.name; c = null; }
    ac = keep[0]; out = keep[1]; if (!c) return;
    function end(b) {
      if (done) return; done = true; var d = b.getChannelData(0), n = d.length; while (n > 900 && Math.abs(d[n - 1]) < 0.0008) n--;
      pcm[name] = new Float32Array(d.subarray(0, n)); if (fn) fn();
    }
    c.oncomplete = function (e) { end(e.renderedBuffer); };
    try { var p = c.startRendering(); if (p && p.then) p.then(end, function (e) { note = "굽기 " + (e && e.name); }); } catch (e) { note = "굽기 " + e.name; }
  }
  // 이어지는 높이 소리(hum)를 틈틈이 미리 구워 둬요
  function bakeAll() {
    if (baking) return; baking = []; for (var f = 120; f <= 510; f += 30) baking.push("hum" + f);
    (function next() { var n = baking.shift(); if (n) bake(n, function () { setTimeout(next, 12); }); })();
  }
  // 말소리: 한 번에 하나. <audio> 는 말소리만 쓰는 것 둘을 번갈아 써요 (효과음이 많아도 안 밀리게)
  var talkEls = [], talkNow = null;
  function every() { return pool.concat(bedEls, talkEls); }
  function talkOff() {
    var q = talkNow; talkNow = null; if (!q) return; if (q.p) { if (q.p.n === q.id) q.p.el.pause(); setTimeout(function () { URL.revokeObjectURL(q.u); }, 1500); return; }
    try { var t = ac.currentTime; q.g.gain.setTargetAtTime(0, t, 0.02); q.s.stop(t + 0.12); } catch (e) {}
  }
  function talk(d, gain) {
    talkOff(); if (!d) return; plays++; if (!live()) return; var k = vol() * (gain == null ? 1 : gain) * 1.25, q = {};
    if (way() === "tag") {
      var p = talkEls[0]; if (!p) return; talkEls.push(talkEls.shift()); q.p = p; q.id = ++p.n; q.u = wav(d, k); p.el.src = p.url = q.u;
      var r = p.el.play(); if (r && r.catch) r.catch(function (x) { if (x && x.name === "AbortError") return; note = x && x.name; if (x && x.name === "NotAllowedError") ready = false; });
    } else {
      if (!ac || !master) return; var b = ac.createBuffer(1, d.length, RATE); b.getChannelData(0).set(d); q.s = ac.createBufferSource(); q.g = ac.createGain(); q.s.buffer = b; q.g.gain.value = k / LOUD; q.s.connect(q.g); q.g.connect(master); q.s.start();
    }
    talkNow = q;
  }
  function lift(e) { return !e || !e.type || e.type !== "pointerdown"; }      // 손을 떼는 때인가
  // <audio> 는 손을 뗄 때 한 번씩 틀어 둬야 나중에도 나요. 처음엔 FIRST 개, 그 뒤로 누를 때마다 넷씩 늘려 POOL 개까지 (0.9.3)
  function prime(L) { L.forEach(function (p) { p.el.src = p.url = blank(0.05); var r = p.el.play(); if (r && r.catch) r.catch(function (x) { if (x && x.name === "NotAllowedError") { ready = false; note = x.name; } }); }); }
  function openTags(e) {
    bakeAll(); if (!lift(e)) return;
    if (ready) { if (pool.length < POOL) { var add = []; while (add.length < 4 && pool.length < POOL) { var q = { el: tag(), at: 0, url: "" }; pool.push(q); add.push(q); } prime(add); } return; }
    ready = true; while (pool.length < FIRST) pool.push({ el: tag(), at: 0, url: "" });
    while (bedEls.length < 3) bedEls.push({ el: tag(), at: 0, url: "", n: 0 });
    while (talkEls.length < 2) talkEls.push({ el: tag(), at: 0, url: "", n: 0 });
    prime(every()); setTimeout(preload, 400);
  }
  // 크기를 1.5dB 칸으로 맞춰서, 구워 둔 파일을 다시 쓰게 해요
  // 0.9.3: 3dB 칸. 크기마다 따로 구운 파일이라, 칸이 잘면 거의 매번 새 파일을 <audio> 에 싣느라(아이폰에서 0.1~0.3초) 늦게 났어요
  function step(x) { return x < 0.012 ? 0 : +Math.pow(10, Math.floor(Math.log(x) / Math.LN10 * 20 / 3 + 0.2) * 3 / 20).toFixed(3); }      // 칸은 아래로 (겹쳐도 안 찢어지게)
  var kept = [];
  function keepUrl(key) {      // 구운 파일은 240개까지만
    var i = kept.indexOf(key); if (i >= 0) kept.splice(i, 1); kept.push(key); if (kept.length <= 240) return;
    var o = kept.shift(), u = urls[o]; delete urls[o]; pool.forEach(function (p) { if (p.url === u) p.url = ""; }); setTimeout(function () { URL.revokeObjectURL(u); }, 6000);
  }
  function playTag(name, gain, late) {
    var k = step(vol() * (gain == null ? 1 : gain) * 1.25), key = name + "@" + k; if (!k) return;
    if (isReg(name)) make(name);
    if (!pcm[name]) { bake(name, function () { if (performance.now() - late < LATE && vol() && !document.hidden) playTag(name, gain, late); }); return; }
    var u = urls[key] || (urls[key] = wav(pcm[name], k)), b = null, i, p, r, now = performance.now(), len = pcm[name].length / RATE * 1000; keepUrl(key); if (isReg(name) && len > 600) delete pcm[name];      // 긴 것은 다시 빚으면 돼요
    used[u] = now;
    for (i = 0; i < pool.length; i++) { p = pool[i]; r = p.el.paused || p.el.ended ? 1e9 + (p.url === u ? 1e8 : 0) - (used[p.url] || 0) / 1e3 : now - (p.end || 0); if (!b || r > b.r) b = { r: r, p: p }; }      // 쉬는 것 중 같은 소리를 물고 있던 것부터, 아니면 가장 오래 안 쓴 소리를 물고 있던 것. 다 바쁘면 거의 끝난 것
    if (!b) return; p = b.p; p.at = now; p.end = now + len; p.name = name.split("#")[0];
    try { if (p.url !== u) { p.el.src = p.url = u; } else p.el.currentTime = 0; } catch (e) {}
    r = p.el.play();
    if (r && r.catch) r.catch(function (x) { note = x && x.name; if (x && x.name === "NotAllowedError") { ready = false; if (wait.length < 5) wait.push({ name: name, gain: gain, at: late }); } });
  }

  // 이 화면에서 자주 나는 짧은 소리를 쉬는 <audio> 에 미리 실어 둬요 (부를 때 새 파일을 싣지 않게). 가장 오래 안 쓴 것부터 바꿔요
  var used = {}, preQ = [];
  function preload() {
    if (way() !== "tag" || !ready || !vol()) return; var k = step(vol() * 1.25), now = performance.now();
    preQ.slice(-POOL).forEach(function (key) {
      if (!pcm[key] || pcm[key].length / RATE > 0.6) return; var uk = key + "@" + k, u = urls[uk] || (urls[uk] = wav(pcm[key], k)); keepUrl(uk);
      if (pool.some(function (p) { return p.url === u; })) return;
      var idle = pool.filter(function (p) { return (p.el.paused || p.el.ended) && now - (used[p.url] || 0) > 4000 && preQ.every(function (q) { return !urls[q + "@" + k] || urls[q + "@" + k] !== p.url; }); }).sort(function (a, b) { return (used[a.url] || 0) - (used[b.url] || 0); })[0];
      if (!idle) return; try { idle.el.src = idle.url = u; idle.el.load(); } catch (e) {} used[u] = used[u] || 1;
    });
  }

  // ── 숫자로 빚은 소리(js/cook/snd.js)와 이어지는 소리
  var REG = {}, SEG = 2600, FADE = 450, lastV = {}, bufs = {}, bedEls = [], bedUrl = {}, bd = null, warmQ = [], warming = false;
  function isReg(key) { return !!REG[key.split("#")[0]]; }
  function make(key) { var p = key.split("#"); return pcm[key] || (pcm[key] = REG[p[0]].gen(+p[1] || 0)); }
  // <audio> 길은 모양 셋까지만 (새 파일을 덜 싣게, 0.9.3)
  function vary(name) { var n = REG[name].n || 1; if (way() === "tag" && n > 3) n = 3; var v = Math.floor(Math.random() * n); if (n > 1 && v === lastV[name]) v = (v + 1) % n; lastV[name] = v; return name + "#" + v; }
  function bufOf(key) { if (!bufs[key]) { var d = make(key), b = ac.createBuffer(1, d.length, RATE); b.getChannelData(0).set(d); bufs[key] = b; delete pcm[key]; } return bufs[key]; }
  function playBuf(key, gain) { var s = ac.createBufferSource(), g = ac.createGain(); s.buffer = bufOf(key); g.gain.value = vol() * (gain == null ? 1 : gain) * 1.25 / LOUD; s.connect(g); g.connect(master); s.start(); return shots[key.split("#")[0]] = { s: s, g: g }; }
  // 나던 소리 하나 끊기 (화면을 먼저 떠날 때). <audio> 는 아이폰에서 크기를 못 줄여서 바로 멈춰요
  var shots = {};
  function cut(name) {
    wait = wait.filter(function (w) { return w.name !== name; }); pool.forEach(function (p) { if (p.name === name && p.end > performance.now()) { p.el.pause(); p.end = 0; } });
    var q = shots[name]; delete shots[name]; if (q && ac) try { var t = ac.currentTime; q.g.gain.setTargetAtTime(0, t, 0.05); q.s.stop(t + 0.3); } catch (e) {}
  }
  function bedWav(key) {      // 이어지는 소리는 커서 크기 하나만 들고 있어요
    var k = Math.round(vol() * 1.25 * 20) / 20, q = bedUrl[key]; if (q && q.k === k) return q.u;
    if (q) setTimeout(function () { URL.revokeObjectURL(q.u); }, 6000);
    bedUrl[key] = { k: k, u: wav(make(key), k) }; delete pcm[key]; return bedUrl[key].u;
  }
  function live() { return !!vol() && !document.hidden && (way() === "tag" ? ready : !!ac && ac.state === "running"); }
  // 조각 하나 틀기 → off(ms): 그만큼 뒤에 끝
  function piece(name) {
    var key = vary(name), p, u, i, id, b, r;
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
    names.forEach(function (n) { for (var v = 0; v < (REG[n].n || 1); v++) warmQ.push(n + "#" + v); }); names.forEach(function (n) { for (var v = 0; v < Math.min(3, REG[n].n || 1); v++) preQ.push(n + "#" + v); }); preQ = preQ.slice(-60); if (warming) return; warming = true;
    (function next() { var k = warmQ.shift(); if (!k) { warming = false; preload(); return; } if (vol()) { try { if (way() === "tag") { if (REG[k.split("#")[0]].bed) bedWav(k); else make(k); } else if (ac) bufOf(k); else make(k); } catch (e) {} } setTimeout(next, 25); })();
  }

  // 소리 바꿔 끼우기 (js/snd/real.js). 먼저 만들어 둔 것은 버리고, 미리 빚어 뒀던 것은 다시 빚어요
  function swap(m) {
    var again = {}; function mine(o, drop) { Object.keys(o).forEach(function (k) { var n = k.split("#")[0]; if (!m[n]) return; again[n] = 1; if (drop) drop(k); delete o[k]; }); }
    function free(u) { setTimeout(function () { URL.revokeObjectURL(u); }, 6000); }
    mine(pcm); mine(bufs); mine(bedUrl, function (k) { free(bedUrl[k].u); }); mine(urls, function (k) { var u = urls[k]; pool.forEach(function (p) { if (p.url === u) p.url = ""; }); free(u); kept.splice(kept.indexOf(k) >>> 0, 1); });
    bedEls.forEach(function (p) { p.url = ""; }); for (var k in m) REG[k] = m[k]; warm(Object.keys(again));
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
    if (side) side.pause(); bedOff(false); talkOff(); every().forEach(function (p) { p.el.pause(); });
  }
  function away() { if (document.hidden) sleep(); else back(); }
  function back() {
    mark = null; stuck = 0; if (!vol() || document.hidden || !(ac || ready)) return;
    session(true); if (!ac) return; want = true; if (side && side.paused) quiet(side.play()); if (ac.state !== "running") resume();      // 안 켜지면 다음에 누를 때 켜져요
  }
  // 길을 바꾸거나 처음부터 다시
  function clear() {
    sleep(); drop(); if (side) { side.pause(); side = null; }
    every().forEach(function (p) { p.el.pause(); p.el.removeAttribute("src"); }); pool = []; bedEls = []; talkEls = []; ready = false; wait = []; note = "";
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
  function bells(n) { for (var i = 0; i < n; i++) { tone("triangle", 880, 880, n === 1 ? 1.2 : 0.42, 0.4, i * 0.45); tone("sine", 1760, 1760, n === 1 ? 0.9 : 0.3, 0.2, i * 0.45); } }
  // 소리 시험용: 번호만큼 또렷하게 울려요 (1번은 한 번, 2번은 두 번). 다른 소리는 모두 REG 에 있어요
  var SOUNDS = { test1: function () { bells(1); }, test2: function () { bells(2); }, test3: function () { bells(3); }, test4: function () { bells(4); } };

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

  // 붐빌 때: 지금 나는 소리(act)를 세어, 작은 소리(lo)는 빼고 나머지는 줄여요. 0 이면 안 내요
  var act = [];
  function crowd(q) {
    var now = performance.now(), n, f; act = act.filter(function (a) { return a.end > now; }); n = act.length; f = act.filter(function (a) { return now - a.at < 140; }).length;
    if (q && q.lo && (n >= 6 || f >= 3)) return 0;
    if (q && q.cry) return f < 2 ? 1 : f < 4 ? 0.85 : 0.7;      // 기합과 신음(js/snd/cry.js)은 무기 소리에 안 묻히게
    return f < 1 ? 1 : f < 2 ? 0.8 : f < 4 ? 0.64 : 0.5;
  }
  // 한 소리마다 크기 조절을 따로 둬요 (하나로 쓰면 여린 소리가 앞에 울리던 소리까지 줄여요)
  function sound(name, gain, late) {
    var tg = way() === "tag", now = tg ? performance.now() / 1000 : ac.currentTime, v = vol(); if (!v) return;
    if (last[name] != null && now - last[name] < (REG[name] && REG[name].gap || 0.05)) return;
    last[name] = now;
    var Q = REG[name], c = Q ? crowd(Q) : 1; if (!c) return; if (tg) c = c >= 0.95 ? 1 : c >= 0.7 ? 0.7 : 0.5;      // <audio> 길은 크기를 3dB 칸 셋으로만 (파일 종류를 줄여요)
    gain = (gain == null ? 1 : gain) * c; act.push({ at: performance.now(), end: performance.now() + 380 });
    if (REG[name]) { name = vary(name); if (!tg) { try { playBuf(name, gain); } catch (e) {} return; } }
    if (tg) { playTag(name, gain, late || performance.now()); return; }
    out = ac.createGain(); out.gain.value = v * gain; out.connect(master);
    try { SOUNDS[name](); } catch (e) {}
  }
  function flush() { var q = wait, now = performance.now(); wait = []; q.forEach(function (w) { if (now - w.at < LATE) sound(w.name, w.gain, w.at); }); }

  // 이번 차례에 다른 소리가 안 났을 때만 나는 소리. 여럿이면 pr 이 높은 것 하나
  var plays = 0, softQ = null;
  function soft(name, pr, gain) {
    if (!vol()) return; if (softQ) { if (pr > softQ.pr) { softQ.name = name; softQ.pr = pr; softQ.gain = gain; } return; }
    softQ = { n: plays, name: name, pr: pr, gain: gain }; setTimeout(function () { var q = softQ; softQ = null; if (q && q.n === plays) GB.sfx.play(q.name, q.gain); }, 0);
  }

  return {
    level: level, soft: soft, cut: cut, talk: talk,
    hum: hum, bed: bed, warm: warm,
    add: function (m) { for (var k in m) REG[k] = m[k]; }, swap: swap, seg: function (len, fade) { SEG = len * 1000; FADE = fade * 1000; },
    play: function (name, gain) {
      if (name && /_(maren|vespa)$/.test(name) && !(SOUNDS[name] || REG[name])) name = name.replace(/_maren$/, "_lumina").replace(/_vespa$/, "_terran");      // 0.9.4부터 마렌·베스파 목소리가 따로 있어요. 없는 소리만 빌려요
      plays++; if (!vol() || !(SOUNDS[name] || REG[name]) || document.hidden) return;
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
    names: function () { return Object.keys(REG); },
    _debug: function () { return { ac: ac, wait: wait.length, mark: mark, pool: pool, beds: bedEls, talk: talkNow, talkEls: talkEls, bed: bd, ready: ready, pcm: pcm, reg: REG }; },
  };
})();
