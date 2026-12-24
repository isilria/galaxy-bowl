/* 어느 화면에서 어떤 곡을 트나 (인계서 '브금'). 트는 일은 js/bgm.js
   GB.go 가 화면을 넘길 때 scene(이름)을 불러요. SONG 에 없는 화면은 조용해요. 같은 곡이면 끊지 않고 이어져요
   - 폰은 첫 손길이 있어야 소리를 내 줘요. 그래서 시작 화면에서는 어디든 처음 누를 때 음악이 켜져요
   - 크기: 설정의 소리 크기 × 배경음악 × 화면마다의 크기(DIM). 말소리와 효과음이 앞에 오게 보고 화면은 더 작게
   - 소리 끄기, 배경음악 끄기, 소리 시험·효과음 듣기 화면이 떠 있는 동안에는 멈춰요 */
GB.music = (function () {
  var SONG = { title: "title-waltz", settle: "report-strings" }, DIM = { settle: 0.75 }, AHEAD = { shop: "settle", cook: "settle", night: "settle" };      // AHEAD: 다음에 갈 화면의 곡을 미리 받아 둬요
  var OUT = 700, at = "", bad = {}, touched = false;
  function vol() { return GB.sfx.level("music") * (DIM[at] || 1); }
  function lab() { return !!(GB.sndLab && GB.sndLab.on()); }
  function song() { var n = SONG[at]; return n && GB.bgm.has(n) && !bad[n] ? n : null; }
  function sync() {
    var B = GB.bgm, now = B.now(), v = vol(), n = song(); if (document.hidden || B.fading()) return;
    if (!v || lab()) { if (now || B.want()) B.stop(); return; }
    if (now && now.name !== n) { B.fade(OUT, sync); return; }
    if (!n) { if (B.want()) B.stop(); return; }
    B.level(v); if (now || B.want() === n || !(touched || B.open())) return;
    B.play(n, function (s) { if (s === "fail") { bad[n] = 1; setTimeout(function () { delete bad[n]; }, 20000); } });
  }
  function ahead(name) { var n = SONG[name]; if (n && GB.sfx.level("music")) GB.bgm.fetch(n); }
  function scene(name) { at = name; if (name === "title") setTimeout(function () { ahead(name); }, 1200); else ahead(name); if (AHEAD[name]) setTimeout(function () { if (at === name) ahead(AHEAD[name]); }, 4000); sync(); }
  // 손을 뗄 때. 화면을 넘기는 단추였으면 그 화면의 곡으로 켜지게 누른 일이 끝난 뒤에 봐요
  function touch() { if (!vol() || lab()) return; GB.bgm.unlock(); touched = true; setTimeout(sync, 0); }
  ["touchend", "click", "keydown"].forEach(function (k) { document.addEventListener(k, touch, true); });
  setInterval(sync, 400);
  return { scene: scene, sync: sync, songs: SONG, _at: function () { return at; } };
})();
