/* 폰 브라우저가 손짓을 가로채지 않게 (아이폰 사파리의 '밀어서 뒤로·앞으로', 당겨서 새로 고침, 두 번 톡톡 확대)
   - 사파리는 touch-action 만으로는 밀어서 뒤로 가기를 안 막아 줘요. 손가락이 닿는 순간(touchstart)에 '내가 쓸게요'(preventDefault) 해야 해요.
   - 누르는 단추는 건드리지 않아요 (막으면 눌린 것까지 사라져요). 스크롤 목록은 그대로 밀려요.
   - 그래도 뒤로 넘어가면 방문 기록 한 칸이 대신 빠지고 게임은 그 자리에 그대로 있어요. 한 번 더 뒤로 가면 진짜로 나가요. */
(function () {
  var EDGE = 32, BACK = { "stage": 1, "stage-wrap": 1, "viewport": 1, "app": 1, "ui": 1, "balloon-layer": 1 }, T = null, no = { passive: false };
  function near(t, sel) { return t && t.closest ? t.closest(sel) : null; }
  function empty(t) { return !t || t === document || t === document.body || t === document.documentElement || BACK[t.id] === 1; }
  function scroller(t) { for (; t && t.nodeType === 1 && t.id !== "app"; t = t.parentNode) if ((t.scrollHeight > t.clientHeight + 1 || t.scrollWidth > t.clientWidth + 1) && /auto|scroll/.test(getComputedStyle(t).overflowY + getComputedStyle(t).overflowX)) return t; return null; }
  function stop(e) { if (e.cancelable) e.preventDefault(); }
  document.addEventListener("touchstart", function (e) {
    var p = e.changedTouches[0], t = e.target; if (!p) return;
    if (near(t, "input, textarea")) { T = null; return; }
    var tap = near(t, "button, a, label"), side = p.clientX < EDGE || p.clientX > window.innerWidth - EDGE;
    T = { x: p.clientX, y: p.clientY, roll: scroller(t) };
    if (empty(t) || (side && !tap) || (e.touches.length > 1 && !tap)) stop(e);
  }, no);
  document.addEventListener("touchmove", function (e) {
    if (!T) return; if (e.touches.length > 1) { stop(e); return; }
    if (T.roll) return;
    var p = e.changedTouches[0]; if (empty(e.target) || Math.abs(p.clientX - T.x) + Math.abs(p.clientY - T.y) > 12) stop(e);      // 단추 위에서 살짝 떨린 건 그냥 눌린 걸로
  }, no);
  ["gesturestart", "gesturechange", "dblclick"].forEach(function (k) { document.addEventListener(k, stop, no); });

  // 뒤로 넘어가도 게임이 닫히지 않게. 홈 화면 앱은 넘어갈 앞 페이지가 없어서 안 해요
  var app = window.navigator.standalone === true || (window.matchMedia && (window.matchMedia("(display-mode: standalone)").matches || window.matchMedia("(display-mode: fullscreen)").matches));
  var coarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches, armed = !!(history.state && history.state.gb), last = 0;
  function arm() { if (armed || app || !coarse || Date.now() - last < 3000) return; try { history.pushState({ gb: 1 }, ""); armed = true; } catch (e) {} }
  ["touchend", "click"].forEach(function (k) { document.addEventListener(k, arm, true); });      // 손을 댄 뒤에 넣어야 사파리가 인정해요
  window.addEventListener("popstate", function () { if (!armed) return; armed = false; last = Date.now(); if (window.GB && GB.ui) GB.ui.toast("뒤로 가기를 막았어요. 나가려면 한 번 더 뒤로 가세요", 2600); });
  window.GB = window.GB || {}; GB.standalone = !!app;
})();
