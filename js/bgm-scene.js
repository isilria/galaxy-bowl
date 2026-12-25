/* 어느 화면에서 어떤 곡을 트나 (인계서 '브금'). 트는 일은 js/bgm.js
   GB.go 가 화면을 넘길 때 scene(이름)을 불러요
   - 폰은 첫 손길이 있어야 소리를 내 줘요. 그래서 시작 화면에서는 어디든 처음 누를 때 음악이 켜져요
   - 곡은 필요할 때 하나씩 받아요. 새 곡이 다 올 때까지 앞 곡이 이어지고, 오면 잦아든 뒤 바뀌어요. 다음에 꼭 갈 화면의 곡만 틈날 때 미리 받아요 (AHEAD)
   - 상점은 1초쯤 머물러야 곡이 바뀌어요 (WAIT). 잠깐 들렀다 나오면 낮 곡이 그대로 이어지고, 3분 안에 돌아온 곡은 멈춘 자리부터 이어요 (AGAIN)
   - KEEP 화면(조리, 심야 메뉴, 단골 이야기)은 하던 곡 그대로. 물약을 직접 만들 때도 물약 공방 곡이 이어져요
   - 크기: 설정의 소리 크기 × 배경음악 × 화면마다의 크기(DIM). 보고 화면은 지점장 말소리가 앞에 오게, 가게는 조리 소리가 앞에 오게
   - 크리스마스(js/xmas.js 의 DAYS, 한국 시간)에는 시작 화면과 영업 곡만 캐롤 편곡(이름-xmas)으로 갈아입어요 (dress). 그날만 받고, 못 받으면 그 화면에서는 원래 곡(gone), 자정이 지나면 저절로 원래 곡.
     확인: ?xmas=1 켜기, ?xmas=0 끄기
   - 확인용: 주소 뒤에 ?bgm=1 을 붙이면 왼쪽 아래에 화면 이름, 지금 곡, 몇 초째인지, 돈 바퀴가 보여요
   - 소리 끄기, 배경음악 끄기, 소리 시험·효과음 듣기 화면이 떠 있는 동안에는 멈춰요 */
GB.music = (function () {
  var SONG = { title: "title", settle: "report", chapter: "report", day: "day", hunt: "day", market: "market", tools: "tools", gear: "gear", potion: "potion", hire: "hire", shop: "evening", battle2: "battle" };
  var KEEP = { cook: 1, night: 1, regular: 1, research: 1 }, DIM = { report: 0.55, evening: 0.85, late: 0.85, battle: 0.85, sg: 0.9 }, WAIT = { market: 1000, tools: 1000, gear: 1000, potion: 1000, hire: 1000, day: 350 }, AHEAD = { title: "day", day: "evening", hunt: "battle", shop: "report" };
  var AGAIN = { day: 1, market: 1, tools: 1, gear: 1, potion: 1, hire: 1, evening: 1, late: 1 }, OUT = 650, at = "", song = null, since = 0, bad = {}, touched = false, gone = {}, eve = null, rest = 0;
  function noel() { return !!(GB.xmas && GB.xmas.on()); }
  function plain(n) { return n && n.replace(/-xmas$/, ""); }
  function dress(n) { return n && noel() && GB.bgm.has(n + "-xmas") && !gone[n + "-xmas"] ? n + "-xmas" : n; }
  function miss(n) { if (n !== plain(n) || guitar(n)) { gone[n] = 1; return; } bad[n] = 1; setTimeout(function () { delete bad[n]; }, 20000); }      // 캐롤이 안 오면 이 화면에서는 원래 곡으로
  function ahead(n) { n = dress(n); GB.bgm.fetch(n, function () { if (n !== plain(n)) gone[n] = 1; }); }
  // SG를 고용한 날은 영업 곡 대신 기타 곡 (js/sg.js). 한 곡이 끝나면 숨을 고르고 다음 곡. 기타 곡을 못 받으면 원래 영업 곡
  function guitar(n) { return /^sg-/.test(n || ""); }
  function pick() { var g = GB.sg && GB.sg.song(gone); if (g && (at === "shop" || KEEP[at] && guitar(song))) return g; if (KEEP[at] && guitar(song)) return "evening"; if (KEEP[at]) return noel() && !gone[song] ? song : plain(song); return dress(at === "shop" && GB.late && GB.late.on() ? "late" : SONG[at] || null); }
  GB.bgm.over = function (n) { if (guitar(n) && GB.sg) GB.sg.next(); rest = performance.now() + 1600; };
  function vol() { return GB.sfx.level("music") * (DIM[plain(song)] || (guitar(song) ? DIM.sg : 1)); }
  function lab() { return !!(GB.sndLab && GB.sndLab.on()); }
  function sync() {
    var B = GB.bgm, now = B.now(), n, v, t = performance.now(); if (document.hidden || B.fading() || t < rest) return; n = pick();
    if (now && guitar(now.name) && now.t > 15) { v = GB.sg.song(gone, true); if (v && v !== now.name && !B.ready(v)) B.fetch(v, function () { gone[v] = 1; }); }      // 다음 기타 곡 미리 받기 if (eve !== noel()) { if (eve !== null) since = t; eve = noel(); n = pick(); }      // 자정
    if (n !== song) { if (now && t - since < (WAIT[at] || 0)) return; if (!now || !n || !B.has(n) || bad[n] || B.ready(n) || (t - since > 12000 && n === plain(n))) song = n; else { B.fetch(n, function () { miss(n); }); return; } }
    n = song && B.has(song) && !bad[song] ? song : null; v = vol();
    if (!v || lab()) { if (now || B.want()) B.stop(); return; }
    if (now && now.name !== n) { B.fade(OUT, sync); return; }
    if (!n) { if (B.want()) B.stop(); return; }
    B.level(v); if (now || B.want() === n || !(touched || B.open())) return;
    B.play(n, function (s) { if (s === "fail") miss(n); }, AGAIN[plain(n)] ? 180000 : 0);
  }
  function scene(name) {
    at = name; since = performance.now(); gone = {}; if (name === "title") setTimeout(function () { if (at === "title" && GB.sfx.level("music")) ahead("title"); }, 1200);
    if (AHEAD[name]) setTimeout(function () { var n = AHEAD[name]; if (at === name && n && GB.sfx.level("music")) ahead(n === "evening" && GB.late && GB.late.on() ? "late" : n); }, 9000);
    sync();
  }
  // 손을 뗄 때. 화면을 넘기는 단추였으면 그 화면의 곡으로 켜지게 누른 일이 끝난 뒤에 봐요
  function touch() { if (!GB.sfx.level("music") || lab()) return; GB.bgm.unlock(); touched = true; setTimeout(sync, 0); }
  ["touchend", "click", "keydown"].forEach(function (k) { document.addEventListener(k, touch, true); });
  setInterval(sync, 300);
  if (window.location && /[?&]bgm=1/.test(window.location.search)) setTimeout(function () {
    var n = document.createElement("div"); n.style.cssText = "position:fixed;left:8px;bottom:8px;z-index:9999;padding:4px 10px;border-radius:10px;background:rgba(0,0,0,.7);color:#fff;font-size:14px;pointer-events:none"; document.body.appendChild(n);
    setInterval(function () { var w = GB.bgm.now(); n.textContent = "화면 " + at + " · " + (w ? w.name + " " + w.t.toFixed(1) + "/" + w.loop.toFixed(0) + "초 · " + (w.round + 1) + "바퀴" + (w.going ? "" : " · 멈춤") : "조용함") + (GB.bgm.fading() ? " · 잦아드는 중" : ""); }, 200);
  }, 0);
  return { scene: scene, sync: sync, sg: function () { var n = GB.sg.first(); if (n && GB.sfx.level("music")) GB.bgm.fetch(n, function () { gone[n] = 1; }); }, songs: SONG, _now: function () { return [at, song]; } };
})();
