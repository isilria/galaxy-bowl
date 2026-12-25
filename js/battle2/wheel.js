/* 행동 고르기 원판 (사용자 결정 12-24: 사람을 누르면 오른쪽 아래에 리볼버 탄창처럼 촤르륵 펼쳐지고,
   스킬·마법을 누르면 가운데로 모였다가 다시 펼쳐지며 목록이 나와요. 가운데는 뒤로 가기)
   칸을 꾹 누르면 그 칸의 tell (스킬·마법 설명창, js/battle2/tell.js). 꾹 누른 다음 손을 떼는 것은 고르기로 안 쳐요
   show({ key, items:[{ id, name, art, sub, badge, why, lock, col, on, fn, tell }], center:{ art, label, fn } }) · hide() */
GB.b2wheel = (function () {
  function make() {
    var el = GB.ui.el, root = el("div", { class: "rv off" }), plate = el("div", { class: "rv-p" }), ring = null, key = null, spin = 0, D = 0, C = 0, page = {};
    root.appendChild(plate); var slots = [], tells = [], mid = null;
    // 누른 자리의 방향으로 칸을 찾아요. 칸이 날아다니는 중에 눌러도 멈출 자리 기준이라 엉뚱한 게 안 눌려요
    function slotAt(e) {                    // 누른 자리의 칸: -1 가운데, null 바깥
      var r = root.getBoundingClientRect(), dx = e.clientX - (r.left + r.right) / 2, dy = e.clientY - (r.top + r.bottom) / 2, d = Math.hypot(dx, dy); if (GB.layout.safe().rot) { var q = dx; dx = dy; dy = -q; }
      if (d < C * 0.62) return -1; if (d > D / 2 + 8 || !slots.length) return null; var n = slots.length; return Math.round(((Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 360) / (360 / n)) % n;
    }
    root.addEventListener("click", function (e) {
      if (e.detail === 0 && e.target !== root) return; if (ate) { ate = false; return; } var i = slotAt(e); if (i === -1) { if (mid) mid(); } else if (i != null && slots[i]) slots[i]();
    });
    // 꾹 누르기: 시장의 재료, 전투의 몬스터와 같은 0.42초. 12점 넘게 밀면 취소
    var held = null, ate = false;
    function letGo() { if (!held) return; clearTimeout(held.t); if (held.el) held.el.classList.remove("hd"); held = null; }
    root.addEventListener("pointerdown", function (e) {
      letGo(); ate = false; if (e.button > 0 || e.isPrimary === false) return; var i = slotAt(e), q = i != null && i >= 0 && tells[i]; if (!q) return; q.el.classList.add("hd");
      held = { x: e.clientX, y: e.clientY, el: q.el, t: setTimeout(function () { letGo(); ate = true; q.fn(); }, GB.HOLD) };
    });
    root.addEventListener("pointermove", function (e) { if (held && Math.hypot(e.clientX - held.x, e.clientY - held.y) > 12) letGo(); });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (k) { root.addEventListener(k, letGo); });
    root.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    function calm() { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; }
    function size() {                       // 화면 높이와 너비에 맞춘 크기 (한 칸 50~74px)
      var f = GB.layout.safe(), free = Math.min(f.H - f.t - f.b - 62 * f.u, (f.W - f.l - f.r) * 0.62); C = Math.round(Math.max(50, Math.min(74, 72 * f.u, free / 3.82))); D = Math.round(C * 3.72); root.style.width = root.style.height = D + "px"; root.style.setProperty("--c", C + "px");
    }
    function pose(a, r, k) { return "translate(-50%,-50%) rotate(" + a + "deg) translateY(" + -r + "px) rotate(" + -a + "deg) scale(" + k + ")"; }
    function holes(n) { plate.innerHTML = ""; var m = Math.max(6, n), i; for (i = 0; i < m; i++) { var h = el("i", { class: "rv-h" }); h.style.transform = pose(i * 360 / m, C * 1.36, 1); plate.appendChild(h); var g = el("i", { class: "rv-g" }); g.style.transform = pose((i + 0.5) * 360 / m, D * 0.5 + 1, 1); plate.appendChild(g); } }
    function fold(r) {                      // 가운데로 모이기
      if (!r) return; r.style.pointerEvents = "none"; if (calm() || !r.animate) { r.remove(); return; }
      [].forEach.call(r.children, function (c) { if (c._a == null) { c.style.opacity = 0; return; } c.animate([{ transform: pose(c._a, C * 1.36, 1), opacity: 1 }, { transform: pose(c._a + 80, 4, 0.35), opacity: 0.2 }], { duration: 110, easing: "ease-in", fill: "forwards" }); });
      setTimeout(function () { r.remove(); }, 115);
    }
    function turnPlate(d, ms) { spin += d; if (calm() || !plate.animate) return; plate.animate([{ transform: "rotate(" + -d + "deg)" }, { transform: "rotate(0deg)" }], { duration: ms, easing: "cubic-bezier(.2,.9,.3,1.12)" }); }
    function clicks(n) { for (var i = 0; i < n; i++) setTimeout(function () { GB.sfx.play("ratchet"); }, i * 55); }
    function chamber(q, i, m) {
      var a = i * 360 / m, b = el("button", { type: "button", class: "rv-c" + (q.why ? " no" : "") + (q.lock ? " lock" : "") + (q.on ? " on" : "") + (q.col ? " mg" : ""), "aria-label": q.name + (q.lock ? ", 레벨 " + q.lock + "에 배워요" : q.why ? ", " + q.why : ""), "data-id": q.id });
      if (q.col) b.style.setProperty("--mc", q.col); b._a = a; b.style.transform = pose(a, C * 1.36, 1);
      b.appendChild(el("span", { class: "rv-i" }, [q.art])); b.appendChild(el("span", { class: "rv-n" + (q.name.length > 5 ? " s" : ""), text: q.name }));
      if (q.lock) b.appendChild(el("em", { class: "lk", text: "Lv" + q.lock })); else if (q.ki) { b.appendChild(el("em", { class: "ki" }, Array.apply(null, Array(q.ki)).map(function () { return el("i"); }))); } else if (q.badge) b.appendChild(el("em", { class: "bd", text: String(q.badge) }));
      b._go = function () { if (!q.why && !q.lock && b.animate && !calm()) b.animate([{ filter: "brightness(1.7)" }, { filter: "brightness(1)" }], { duration: 160 }); q.fn(); }; b.addEventListener("click", function (e) { if (e.detail === 0) { e.stopPropagation(); b._go(); } }); return b;
    }
    function show(o) {
      var fresh = o.key !== key, list = o.items; size();
      if (list.length > 6) { var pg = page[o.key] || 0, per = 5, all = Math.ceil(list.length / per); pg = pg % all; list = list.slice(pg * per, pg * per + per); while (list.length < 5) list.push(null); list.push({ id: "more", name: "다음 묶음", art: GB.icon("turn", Math.round(C * 0.4)), badge: pg + 1 + "/" + all, fn: function () { page[o.key] = pg + 1; key = null; show(o); } }); }
      var m = Math.max(6, list.length), nr = el("div", { class: "rv-r" }), old = ring; letGo(); slots = []; tells = []; for (var z = 0; z < m; z++) slots.push(null); list.forEach(function (q, i) { if (!q) return; var cb = chamber(q, i, m); slots[i] = cb._go; if (q.tell) tells[i] = { el: cb, fn: q.tell }; nr.appendChild(cb); });
      var c = el("button", { type: "button", class: "rv-m", "aria-label": o.center.label }, [o.center.art, el("span", { text: o.center.label })]); mid = o.center.fn; c.addEventListener("click", function (e) { if (e.detail === 0) { e.stopPropagation(); mid(); } }); nr.appendChild(c); holes(m); root.classList.remove("off");
      if (fresh) {
        var from = key ? 105 : 0; if (key) fold(old); else if (old) old.remove(); root.appendChild(nr);
        if (!calm() && nr.animate) {
          [].forEach.call(nr.children, function (b, i) { if (b._a == null) { b.animate([{ transform: "translate(-50%,-50%) scale(.4)" }, { transform: "translate(-50%,-50%) scale(1)" }], { duration: 150, delay: from, fill: "backwards", easing: "ease-out" }); return; } b.animate([{ transform: pose(b._a - 150, 4, 0.3), opacity: 0 }, { transform: pose(b._a - 40, C * 1.2, 0.9), opacity: 1, offset: 0.6 }, { transform: pose(b._a + 5, C * 1.4, 1.05), opacity: 1, offset: 0.85 }, { transform: pose(b._a, C * 1.36, 1), opacity: 1 }], { duration: 200, delay: from + i * 20, fill: "backwards", easing: "ease-out" }); });
          if (!key) root.animate([{ transform: "scale(.3)", opacity: 0 }, { transform: "scale(1)", opacity: 1 }], { duration: 150, easing: "cubic-bezier(.2,.9,.3,1.15)" }); turnPlate(120, 300);
        }
        clicks(3);
      } else { if (old) old.remove(); root.appendChild(nr); }
      ring = nr; key = o.key;
    }
    function hide() { if (!key) return; key = null; letGo(); var r = ring; ring = null; if (calm() || !root.animate) { if (r) r.remove(); root.classList.add("off"); return; } fold(r); var an = root.animate([{ transform: "scale(1)", opacity: 1 }, { transform: "scale(.25)", opacity: 0 }], { duration: 130, easing: "ease-in" }); root.classList.add("off"); an.onfinish = null; }
    return { el: root, show: show, hide: hide, get key() { return key; }, get D() { size(); return D; } };
  }
  return { make: make };
})();
