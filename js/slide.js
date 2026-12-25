/* 좌우로 밀어 보는 줄 (영업 화면의 주문표, 조리·심야 화면의 주문 줄이 함께 써요)
   - GB.slide.make(): 자리 계산만. down/move/up 에 손가락 x, tick 을 매 프레임. up 이 true 면 톡 누른 것, false 면 민 것
     조금 흔들린 건 누른 걸로 봐요(SLOP). 놓으면 미끄러지다 서고, 끝을 넘기면 돌아와요. 미끄러지는 걸 손가락으로 세우면 누른 걸로 안 쳐요
   - GB.slide.row(): 단추들이 든 화면 조각. 지금 자리는 위 막대의 주황 손잡이, 안 보이는 장수는 양 끝 화살표. 브라우저 스크롤을 안 써서 폰을 세로로 쥐고 눕혀 그릴 때도 같아요 */
GB.slide = (function () {
  var SLOP = 10, LOOSE = 24;      // 넘치지 않아서 밀 게 없을 때는 더 봐줘요
  function make() {
    var S = { x: 0, v: 0, max: 0, on: false, moved: false }, to = null, p0 = 0, b0 = 0, lx = 0, lt = 0;
    function lim(x) { return Math.max(0, Math.min(S.max, x)); }
    S.limit = function (m) { S.max = m > 1 ? m : 0; if (!S.max) { S.x = S.v = 0; to = null; } };
    S.down = function (p) { S.moved = Math.abs(S.v) > 60; S.on = true; S.v = 0; to = null; p0 = lx = p; b0 = S.x; lt = Date.now(); };
    S.move = function (p) {
      if (!S.on) return; if (!S.moved) { var d = p - p0; if (Math.abs(d) < (S.max ? SLOP : LOOSE)) return; S.moved = true; p0 += Math.sign(d) * SLOP; lx = p0; }
      var x = b0 - (p - p0), e = lim(x), now = Date.now(), dt = Math.max(8, now - lt) / 1000; S.x = S.max ? e + (x - e) * 0.3 : 0; if (p !== lx) { S.v = S.v * 0.35 + Math.max(-2600, Math.min(2600, (lx - p) / dt)) * 0.65; lx = p; lt = now; }
    };
    S.up = function (p) { if (!S.on) return false; if (!S.moved && Math.abs(p - p0) >= (S.max ? SLOP : LOOSE)) S.moved = true; S.on = false; if (!S.moved || Date.now() - lt > 90) S.v = 0; return !S.moved; };
    S.cancel = function () { S.on = false; S.v = 0; };
    S.go = function (d) { S.v = 0; to = lim((to == null ? S.x : to) + d); };
    S.shift = function (d) { S.x += d; b0 += d; if (to != null) to += d; };      // 앞쪽이 줄거나 늘어도 보던 것이 그대로 보이게
    S.idle = function () { return S.on ? Date.now() - lt : 1e9; };
    S.tick = function (dt) {
      if (S.on || !dt) return false; var x = S.x, k = Math.min(1, dt * 12);
      if (to != null) { to = lim(to); S.x += (to - S.x) * k; if (Math.abs(to - S.x) < 0.5) { S.x = to; to = null; } }
      else { if (S.v) { S.x += S.v * dt; S.v *= Math.exp(-dt * 3.6); if (Math.abs(S.v) < 12) S.v = 0; } var e = lim(S.x); if (e !== S.x) { S.v *= Math.exp(-dt * 20); S.x += (e - S.x) * k; if (Math.abs(e - S.x) < 0.5) { S.x = e; S.v = 0; } } }
      return S.x !== x;
    };
    return S;
  }

  function row() {
    var ui = GB.ui, S = make(), thumb = ui.el("i", { class: "sl-th" }), bar = ui.el("div", { class: "bar" }, [thumb]), track = ui.el("div", { class: "sl-t" }), room = 0, total = 0, upAt = 0, pid = null, spots = [];
    function pill(d) { var n = ui.el("b"), arr = GB.icon("left", 18), b = ui.el("button", { type: "button", class: "sl-a " + (d < 0 ? "l" : "r") }, d < 0 ? [arr, n] : [n, arr]); b.addEventListener("click", function () { GB.sfx.play("tap"); S.go(d * room * 0.75); }); b._n = n; return b; }
    var L = pill(-1), R = pill(1), el = ui.el("div", { class: "sl" }, [track, L, R]);
    function px(e) { return GB.layout.toApp(e.clientX, e.clientY).x; }
    function show(b, n, say) { b.style.display = n ? "" : "none"; if (b._k !== n) { b._k = n; b._n.textContent = n; b.setAttribute("aria-label", say + " 주문 " + n + "장 더 보기"); } }
    function paint() {
      track.style.transform = S.x ? "translateX(" + -S.x.toFixed(1) + "px)" : ""; var l = 0, r = 0; if (S.max) spots.forEach(function (q) { if (q - S.x < 0) l++; else if (q - S.x > room) r++; }); show(L, l, "왼쪽"); show(R, r, "오른쪽");
      thumb.style.display = S.max ? "" : "none"; if (S.max) { var w = Math.max(12, 100 * room / total); thumb.style.width = w + "%"; thumb.style.left = (100 - w) * Math.max(0, Math.min(1, S.x / S.max)) + "%"; }
    }
    function off() { window.removeEventListener("pointermove", move, true); window.removeEventListener("pointerup", up, true); window.removeEventListener("pointercancel", stop, true); pid = null; }
    function move(e) { if (e.pointerId !== pid) return; var m = S.moved; S.move(px(e)); if (S.moved) { if (!m) el.classList.add("go"); paint(); } }
    function up(e) { if (e.pointerId !== pid) return; if (!S.up(px(e))) upAt = Date.now(); el.classList.remove("go"); off(); }
    function stop(e) { if (e.pointerId !== pid) return; S.cancel(); upAt = Date.now(); el.classList.remove("go"); off(); }
    el.addEventListener("pointerdown", function (e) { if (e.button > 0) return; if (pid != null) off(); pid = e.pointerId; upAt = 0; S.down(px(e)); window.addEventListener("pointermove", move, true); window.addEventListener("pointerup", up, true); window.addEventListener("pointercancel", stop, true); });
    el.addEventListener("click", function (e) { if (Date.now() - upAt < 350) { e.stopPropagation(); e.preventDefault(); } }, true);      // 밀고 뗀 자리의 표는 안 눌려요
    el.addEventListener("wheel", function (e) { if (!S.max) return; e.preventDefault(); S.go((Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode ? 30 : 1)); }, { passive: false });
    return {
      el: el, bar: bar, S: S,
      fill: function (kids, w) { track.innerHTML = ""; kids.forEach(function (k) { track.appendChild(k); }); room = w; total = track.offsetWidth; el.style.width = total > w + 1 ? w + "px" : ""; el.classList.toggle("over", total > w + 1); S.limit(total - w); spots = kids.map(function (k) { return k.offsetLeft + k.offsetWidth / 2; }); paint(); },
      busy: function () { return S.idle() < 1500; },      // 손가락이 닿아 있는 동안은 표를 안 바꿔요
      tick: function (dt) { if (S.tick(dt)) paint(); },
    };
  }
  return { make: make, row: row };
})();
