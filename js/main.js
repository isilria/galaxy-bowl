/* 화면 이동과 시작 */
GB.scenes = GB.scenes || {};

/* 뒤로 가기: 낮에 들어가는 곳과 장부에서는 왼쪽 위 같은 자리(정보줄 맨 앞)에 늘 보여요 (0.8.20)
   가게와 준비 화면은 정거장으로, 이어 하는 원정은 시작 화면으로(원정은 저장된 그대로), 장부는 영업 끝 화면으로 */
GB.back = (function () {
  function day(at) { return function () { var s = GB.state.get(); if (at === "market") s.today.dayAction = null; GB.go("day", { at: at }); }; }
  var TO = { market: day("market"), tools: day("tools"), potion: day("potion"), gear: day("gear"), hire: day("hire"),
    hunt: function () { if (!GB.state.get().exp) { day("dock")(); return; } GB.state.save(); GB.go("title"); setTimeout(function () { if (GB.currentName === "title") GB.ui.toast("원정은 그대로 두었어요. '이어 하기'를 누르면 이어서 해요", 2600); }, 700); },
    settle: function () { GB.go("shop"); } };
  function go() { if (document.getElementById("app").classList.contains("fading") || !TO[GB.currentName]) return; TO[GB.currentName](); }
  window.addEventListener("DOMContentLoaded", function () { var b = document.getElementById("btn-back"); b.insertBefore(GB.icon("left", 24), b.firstChild); b.addEventListener("click", go); });
  return { hud: function (name) { document.getElementById("btn-back").style.display = TO[name] ? "" : "none"; }, go: go };
})();

GB.go = function (name, params) {
  var app = document.getElementById("app");
  var next = GB.scenes[name];
  if (!next) { console.warn("없는 화면:", name); return; }
  if (GB.regUI) GB.regUI.leaving(name);
  GB.sfx.soft("whoosh", 4); GB.sndAuto.warm(name);
  GB.ui.closeAll(); GB.music.scene(name); GB.voice.stop();
  app.classList.add("fading");
  setTimeout(function () {
    if (GB.current && GB.current.leave) GB.current.leave();
    GB.current = next;
    GB.currentName = name;
    app.classList.toggle("at-title", name === "title"); app.classList.toggle("at-hunt", name === "hunt"); app.classList.toggle("at-day", name === "day"); ["hire", "gear", "tools", "potion", "settle", "market", "shop", "cook", "chapter"].forEach(function (k) { app.classList.toggle("at-" + k, name === k); });
    GB.ui.setOverlay([]); GB.ui.setPanel([]);
    if (GB.guide) GB.guide.hud(name);
    GB.back.hud(name);
    GB.assets.preload(next.assetGroup);
    document.getElementById("stage-title").textContent = next.title || "";
    next.enter && next.enter(params || {});
    GB.stage.setScene(next);
    GB.layout.refreshHud();
    app.classList.remove("fading");
  }, 200);
};

// 공용 그리기: 무대 배경에 별 몇 개
GB.drawStars = function (ctx, w, h, t, seed) {
  ctx.save();
  for (var i = 0; i < 40; i++) {
    var x = (Math.sin(i * 91.7 + (seed || 0)) * 0.5 + 0.5) * w;
    var y = (Math.sin(i * 47.3 + 3 + (seed || 0)) * 0.5 + 0.5) * h;
    var a = 0.35 + 0.35 * Math.sin(t * 1.5 + i);
    ctx.fillStyle = "rgba(255,255,255," + a.toFixed(2) + ")";
    ctx.fillRect(x, y, i % 5 === 0 ? 2 : 1.3, i % 5 === 0 ? 2 : 1.3);
  }
  ctx.restore();
};

window.addEventListener("DOMContentLoaded", function () {
  GB.state.load();
  GB.stage.init();
  GB.layout.init();
  GB.layout.onChange(function () {
    // 접거나 펴거나 돌리면 지금 화면의 단추를 새 크기에 맞게 다시 그림
    if (GB.current && GB.current.panel) GB.current.panel();
    GB.stage.requestDraw();
  });
  if (GB.config.tryDay && !GB.state.hasSave()) GB.state.reset();
  if (GB.config.lab) {      // 조작 시험판은 그 주소로 왔을 때만 불러와요
    var sc = document.createElement("script"); sc.src = "js/lab.js?v=" + GB.config.version; sc.onload = function () { GB.go("lab"); }; sc.onerror = function () { GB.go("title"); }; document.head.appendChild(sc); return;
  }
  if (GB.config.labBattle) {      // 전투 시험판 파일도 그 주소로 왔을 때만 차례로 불러와요
    var lb = document.createElement("script"); lb.src = "js/lab-battle.js?v=" + GB.config.version; lb.onload = function () { GB.go("labBattle"); }; lb.onerror = function () { GB.go("title"); }; document.head.appendChild(lb); return;
  }
  if (GB.config.labNight) { GB.go("labNight"); return; }      // 심야 메뉴 연습판
  if (GB.config.labMarket) { GB.state.reset(); var ms = GB.state.get(); ms.ch = 2; ms.day = 40; ms.cash = 28404; ms.shopStage = 3; ms.ch2 = { books: { sea: 30 }, inter: null, rival: null, sold: {} }; GB.state.save(); GB.go("market"); if (/lab=market-book/.test(location.search)) GB.current.setSide("book"); return; }      // 장보기 시험판 (?lab=market-book 은 조리법 탭)
  GB.go("title");
});
