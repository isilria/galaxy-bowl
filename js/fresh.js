/* 새 버전이 올라왔나 (0.8.15). 폰은 화면을 10분쯤, 홈 화면 앱은 켜 둔 동안 내내 옛 화면을 붙잡고 있어요
   GB.newest(fn): 올라와 있는 버전을 물어봐요. GB.refresh(): 붙잡아 둔 화면을 버리고 새로 열어요
   시작 화면에 있을 때만, 새 버전이 있으면 풍선으로 한 번 물어봐요 */
(function () {
  var asked = "", last = 0;
  GB.newest = function (fn) {
    try { fetch("js/config.js?now=" + Date.now(), { cache: "no-store" }).then(function (r) { return r.ok ? r.text() : ""; }).then(function (t) { var m = /version:\s*"([\d.]+)"/.exec(t); if (m) fn(m[1]); }, function () {}); } catch (e) {}
  };
  GB.refresh = function () { var go = function () { location.reload(); }; try { fetch(location.href, { cache: "reload" }).then(go, go); } catch (e) { go(); } };
  function num(v) { return v.split(".").reduce(function (a, x) { return a * 1000 + +x; }, 0); }
  function check() {
    if (document.hidden || !GB.ui || Date.now() - last < 60000) return; last = Date.now();
    GB.newest(function (v) {
      if (num(v) <= num(GB.config.version) || asked === v || GB.currentName !== "title") return; asked = v;
      GB.ui.confirm("새 버전이 있어요", "지금은 " + GB.config.version + ", 새 버전은 " + GB.ui.josa(v, "이에요/예요") + ". 하던 저장은 그대로예요.", "새로 열기", GB.refresh, "나중에");
    });
  }
  if (GB.ui) { window.addEventListener("load", function () { setTimeout(check, 1500); }); document.addEventListener("visibilitychange", check); }
})();
