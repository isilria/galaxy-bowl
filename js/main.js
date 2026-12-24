/* 화면 이동과 시작 */
GB.scenes = GB.scenes || {};

GB.go = function (name, params) {
  var app = document.getElementById("app");
  var next = GB.scenes[name];
  if (!next) { console.warn("없는 화면:", name); return; }
  GB.ui.closeAll();
  app.classList.add("fading");
  setTimeout(function () {
    if (GB.current && GB.current.leave) GB.current.leave();
    GB.current = next;
    GB.currentName = name;
    app.classList.toggle("at-title", name === "title"); app.classList.toggle("at-hunt", name === "hunt"); app.classList.toggle("at-day", name === "day"); ["hire", "gear", "tools", "potion", "settle", "market", "shop", "cook", "battle", "gather"].forEach(function (k) { app.classList.toggle("at-" + k, name === k); });
    GB.ui.setOverlay([]); GB.ui.setPanel([]);
    if (GB.guide) GB.guide.hud(name);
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
    var L = ["battle2/style", "battle2/data", "battle2/dex", "battle2/art-list", "battle2/rules", "battle2/view", "battle2/fx", "battle2/strike", "battle2/wheel", "battle2/scene", "lab-battle"];
    (function next() { var f = L.shift(); if (!f) { GB.go("labBattle"); return; } var s = document.createElement("script"); s.src = "js/" + f + ".js?v=" + GB.config.version; s.onload = next; s.onerror = function () { GB.go("title"); }; document.head.appendChild(s); })(); return;
  }
  if (GB.config.labNight) {      // 심야 이자카야 시험판도 그 주소로 왔을 때만
    var LN = ["night/art-list", "night/data", "night/art", "night/bar", "night/grill", "night/scene"];
    (function next() { var f = LN.shift(); if (!f) { GB.go("labNight"); return; } var s = document.createElement("script"); s.src = "js/" + f + ".js?v=" + GB.config.version; s.onload = next; s.onerror = function () { GB.go("title"); }; document.head.appendChild(s); })(); return;
  }
  if (GB.config.trip || GB.config.reg) {           // 새 원정 해 보기·단골 시험판: 그 파일들을 불러온 다음 시작 화면으로
    var T = GB.config.reg ? ["regular/art", "regular/data", "regular/style", "regular/regular", "regular/story"] : ["battle2/style", "battle2/data", "battle2/dex", "battle2/art-list", "battle2/rules", "battle2/view", "battle2/fx", "battle2/strike", "battle2/wheel", "battle2/scene", "battle2/plan", "battle2/trip"];
    T.forEach(function (f, i) { var s = document.createElement("script"); s.async = false; s.src = "js/" + f + ".js?v=" + GB.config.version; if (i === T.length - 1) s.onload = function () { GB.go("title"); }; s.onerror = function () { GB.ui.balloon({ title: "불러오지 못했어요", text: "인터넷이 잠깐 끊긴 것 같아요.", closable: false, buttons: [{ label: "다시 열기", cls: "primary", onClick: function () { window.location.reload(); } }] }); }; document.head.appendChild(s); });      // 한꺼번에 받고 차례대로 실행
    return;
  }
  GB.go("title");
});
