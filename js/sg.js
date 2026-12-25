/* SG: 장사를 시작할 때 가끔 기타를 메고 찾아오는 하얀 포메 악사
   - '영업 시작'을 누르면 ask 가 먼저 불려요. 오늘 오는 날이면 고용할지 풍선창으로 묻고, 어느 쪽을 골라도 바로 문을 열어요
   - 고용하면 고용비를 내고, 그날은 문 닫을 때까지(심야도) 구석에서 연주해요. 손님 만족도가 GOOD 배, 영업 곡 대신 SG의 기타 곡 (js/bgm-scene.js 가 song 을 물어봐요)
   - 저장: s.sg = { met 만난 적, last 마지막으로 온 날, n 고용한 횟수, k 다음 곡 }, s.today.sg = { come, yes, fee } (오늘 올지는 하루 한 번만 정해요. 다시 열어도 안 바뀌어요)
   - 그림은 assets/spr/sg.webp 한 장(연주 한 바퀴 여덟 박자). 표는 js/sg-art.js, 만드는 법은 채널 파일 galaxy-bowl-assets/sg3d-0.8.51/HANDOVER.md
   - 시험: 주소 끝에 ?sg=1 이면 날마다 와요, ?sg=0 이면 안 와요 */
GB.sg = (function () {
  // 우리가 정한 숫자: 처음 오는 날, 올 확률, 며칠 안 오면 꼭 오나, 가게 크기마다 고용비, 만족도 배
  var FIRST = 3, CHANCE = 0.25, LONG = 6, FEE = { 1: 40, 2: 70, 3: 110 }, GOOD = 1.15;
  // 가게마다 앉는 자리 (가게 안 칸). f = 왼쪽을 보게 뒤집기
  var AT = { 1: { x: 5.45, y: 3.55, f: 1 }, 2: { x: 0, y: 4.75 }, 3: { x: 0, y: 6.75 } };
  // 곡: bpm 은 고개와 손이 맞춰 움직이는 빠르기, off 는 첫 박이 나오는 초
  var SONGS = [{ id: "sg-waltz", name: "저녁 창가 왈츠", bpm: 94.1, off: 0.16 }, { id: "sg-dance", name: "꼬리 살랑 춤곡", bpm: 105, off: 0.03 }, { id: "sg-night", name: "별 지는 밤", bpm: 72.1, off: 0.29 }];
  var HI = ["하얀 포메가 제 키만 한 기타를 메고 문 앞에 앉아 있어요. SG씨라고 불러 달래요. 오늘 밤 구석에서 한 곡 쳐 드릴까요, 하고 꼬리를 흔들어요.",
    "SG씨가 기타를 메고 또 들렀어요. 오늘도 한 곡 어떠냐고 꼬리를 흔들어요.", "문 앞에서 딩가딩가 소리가 나요. SG씨가 줄을 맞추면서 기다리고 있어요.", "SG씨가 밥 냄새를 맡고 왔대요. 구석 자리 하나면 밤새 기타를 쳐 준대요."];
  var SAY = ["기타 소리 듣다가 한 그릇 더 시킬 뻔했어요.", "저 하얀 악사, 누구예요? 다음에도 있으면 또 올래요.", "음악이 있으니까 밥이 더 맛있네요."];
  var q = /[?&]sg=([01])/.exec(window.location.search), force = q ? +q[1] : null, A = GB.sgArt, pic = null, since = 0, TAU = Math.PI * 2;
  function S() { return GB.state.get(); }
  function mine() { var s = S(); return s.sg = s.sg || { met: 0, last: 0, n: 0, k: 0 }; }
  function fee() { return FEE[GB.shops.get().n] || FEE[1]; }
  function on() { var s = S(), g = s && s.today && s.today.sg; return !!(g && g.yes); }

  // 오늘 오나. 돈이 모자란 날은 안 와요
  function roll() {
    var s = S(), m = mine(), T = s.today, gap = s.day - (m.last || 0), yes;
    if (T.sg) return T.sg.come && T.sg.yes == null && s.cash >= fee();
    yes = !GB.crew.closed() && s.cash >= fee() && (force != null ? !!force : s.day >= FIRST && (!m.met || gap >= LONG || Math.random() < CHANCE));
    if (!yes && !m.met && force == null) return false;      // 처음 만나기 전에는 돈이 모이는 날 다시 봐요
    T.sg = { come: yes ? 1 : 0 }; if (yes) m.last = s.day; GB.state.save(); return yes;
  }
  function ask(go) {
    if (!A || !roll()) { go(); return; }
    var s = S(), m = mine(), ui = GB.ui, f = fee(), first = !m.met, done = false;
    function end(yes) {
      if (done) return; done = true; m.met = 1; s.today.sg.yes = yes ? 1 : 0;
      if (yes) { m.n++; s.today.sg.fee = f; GB.state.addCash(-f); GB.sfx.play("coin"); }
      GB.state.save(); since = 0; go();
    }
    load(); if (GB.music && GB.music.sg) GB.music.sg();      // 고르는 동안 그림과 첫 곡을 받아 둬요
    ui.balloon({ title: first ? "기타 치는 손님이 왔어요" : "SG씨가 찾아왔어요", cls: "sg-ask", closable: false,
      content: ui.el("div", { class: "sg-in" }, [ui.el("img", { class: "sg-pic", src: GB.config.assetDir + "sg_hello.webp?v=" + A.v, alt: "기타를 든 하얀 포메 SG씨" }),
        ui.el("div", {}, [ui.el("div", { class: "sg-say", text: first ? HI[0] : HI[1 + s.day % 3] }),
          ui.el("div", { class: "sg-deal" }, [ui.el("b", { text: "하루 고용비 " + ui.won(f) }), ui.el("span", { text: "오늘 손님 만족도가 " + Math.round((GOOD - 1) * 100) + "% 올라가요" })])])]),
      buttons: [{ label: "오늘은 괜찮아요", onClick: function () { end(false); } }, { label: ui.won(f) + "에 고용하기", cls: "primary", onClick: function () { end(true); } }] });
  }

  // ── 규칙 ──
  function mul() { return on() ? GOOD : 1; }
  function cost(T) { return T && T.sg && T.sg.fee || 0; }
  function review(band) { return on() && band === "good" && Math.random() < 0.14 ? SAY[Math.floor(Math.random() * SAY.length)] : null; }

  // ── 곡 고르기: 날마다 지난번 다음 곡부터, 한 곡이 끝나면 다음 곡 (한 바퀴 돌면 처음으로) ──
  function list() { return SONGS.filter(function (x) { return GB.bgm && GB.bgm.has(x.id); }); }
  function song(gone, ahead) { if (!on() && !ahead) return null; var L = list(), k = mine().k || 0, i, x; for (i = ahead ? 1 : 0; i < L.length + (ahead ? 1 : 0); i++) { x = L[(k + i) % L.length]; if (!gone || !gone[x.id]) return x.id; } return null; }
  function first() { var L = list(); return L.length ? L[(mine().k || 0) % L.length].id : null; }
  function next() { var m = mine(), n = list().length; m.k = n ? ((m.k || 0) + 1) % n : 0; }

  // ── 그림 ──
  function load() { if (pic || !A) return pic; pic = { ok: false, el: new Image() }; pic.el.onload = function () { pic.ok = true; if (GB.stage) GB.stage.requestDraw(); }; pic.el.onerror = function () { var p = pic; setTimeout(function () { if (pic === p) pic = null; }, 8000); }; pic.el.src = GB.config.assetDir + "spr/sg.webp?v=" + A.v; return pic; }
  // 지금 몇 박자째인가. 기타 곡이 나오면 그 곡의 박자에, 아니면 느긋하게
  function beat(t) { var w = GB.bgm && GB.bgm.now(), x = w && w.going && SONGS.filter(function (y) { return y.id === w.name; })[0]; return x ? Math.max(0, w.t - (x.off || 0)) * x.bpm / 60 : t * 1.5; }
  function spot(n) { return AT[n] || null; }
  // x, y = 의자 발밑 한가운데, tw = 바닥 칸 너비
  function draw(c, x, y, tw, t, f) {
    var r = load(); if (!r || !r.ok) return; if (!since) since = t || 0.001; var k = Math.min(1, Math.max(0, t - since) / 0.45), up = k < 1 ? 1 - Math.pow(1 - k, 3) * (1 - 0.35 * Math.sin(k * 9)) : 1;      // 처음에 폴짝 나타나기
    var u = tw * GB.spr.SCALE / A.u, m = A.f[Math.floor(beat(t) * A.n / 8) % A.n]; c.save(); c.translate(x, y); c.fillStyle = "rgba(20,12,30,.28)"; c.beginPath(); c.ellipse(0, 0, tw * 0.21 * up, tw * 0.105 * up, 0, 0, TAU); c.fill();
    c.globalAlpha = Math.min(1, k * 2.5); c.scale(f ? -u * up : u * up, u * up); c.imageSmoothingQuality = "high"; c.drawImage(r.el, m[0], m[1], m[2], m[3], m[4], m[5], m[2], m[3]); c.restore();
  }
  // 음표: 가끔. 5초를 한 토막으로 보고 세 토막에 두 번쯤, 기타에서 두세 개가 살랑살랑 떠올라요
  var SLOT = 5, LIFE = 2.6;
  function rnd(i) { var v = Math.sin(i * 127.1 + 31.7) * 43758.5453; return v - Math.floor(v); }
  function notes(c, x, y, tw, t, f) {
    if (!pic || !pic.ok || !since || t - since < 0.8) return []; var n0 = Math.floor(t / SLOT), out = [], j, i;
    for (j = n0 - 1; j <= n0; j++) {
      if (rnd(j) > 0.68) continue; var many = rnd(j + 0.3) < 0.45 ? 3 : 2, t0 = j * SLOT + rnd(j + 0.7) * 1.4;
      for (i = 0; i < many; i++) {
        var a = (t - t0 - i * 0.55) / LIFE; if (a <= 0 || a >= 1) continue; var d = rnd(j * 3 + i) < 0.5 ? -1 : 1, s = Math.min(1, a * 7, (1 - a) * 4), z = f ? -1 : 1;
        out.push([x + tw * (z * (0.34 + 0.13 * i) + d * 0.1 * Math.sin(a * 5 + i)), y - tw * (0.62 + a * 0.85 + 0.06 * i), tw * (0.125 + 0.03 * rnd(j + i)) * s, Math.sin(a * 6 + i * 2) * 0.24, (j + i) & 3, rnd(j * 5 + i) < 0.4]);
      }
    }
    out.forEach(function (q) { GB.yum.note(c, q[0], q[1], q[2], q[3], GB.yum.COLS[q[4]], q[5]); }); return out;
  }
  return { ask: ask, on: on, mul: mul, cost: cost, review: review, song: song, first: first, next: next, spot: spot, draw: draw, notes: notes, load: load, fee: fee, AT: AT, RULE: { FIRST: FIRST, CHANCE: CHANCE, LONG: LONG, FEE: FEE, GOOD: GOOD }, SONGS: SONGS, _roll: roll };
})();
