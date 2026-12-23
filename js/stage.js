/* 무대(캔버스) — 장면이 그림을 그리고, 탭을 받음 */
GB.stage = (function () {
  var canvas, ctx, w = 0, h = 0, dpr = 1, scene = null, dirty = true, last = 0;

  function init() {
    canvas = document.getElementById("stage");
    ctx = canvas.getContext("2d");
    if (window.ResizeObserver) new ResizeObserver(resize).observe(document.getElementById("stage-wrap"));
    // 탭 / 끌기(화면 옮기기) / 두 손가락·휠(확대) 을 나눠서 장면에 넘김
    var pts = {}, down = null, pinch0 = 0;
    function local(e) { var r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    // 장면이 pointer(종류, x, y)를 가지면 (조리 화면) 손가락 움직임을 그대로 넘김
    canvas.addEventListener("pointerdown", function (e) {
      try { canvas.setPointerCapture(e.pointerId); } catch (er) {}
      var p = local(e);
      if (scene && scene.pointer) { e.preventDefault(); scene.pointer("down", p.x, p.y); dirty = true; return; }
      pts[e.pointerId] = p;
      var ids = Object.keys(pts);
      if (ids.length === 1) down = { x: p.x, y: p.y, lx: p.x, ly: p.y, moved: false };
      else if (ids.length === 2) { var a = pts[ids[0]], b = pts[ids[1]]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); if (down) down.moved = true; }
    });
    canvas.addEventListener("pointermove", function (e) {
      var p = local(e);
      if (scene && scene.pointer) { if (e.buttons || e.pointerType === "touch") scene.pointer("move", p.x, p.y); return; }
      if (pts[e.pointerId]) {
        var ids = Object.keys(pts);
        pts[e.pointerId] = p;
        if (ids.length === 2 && scene && scene.zoom) {
          var a = pts[ids[0]], b = pts[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y);
          var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
          if (down && down.mx != null && scene.drag) scene.drag(mx - down.mx, my - down.my);   // 두 손가락으로 벌리면서 밀기
          if (down) { down.mx = mx; down.my = my; }
          if (pinch0 > 0 && d > 0) { scene.zoom(d / pinch0, (a.x + b.x) / 2, (a.y + b.y) / 2); pinch0 = d; dirty = true; }
        } else if (down) {
          if (Math.hypot(p.x - down.x, p.y - down.y) > 8) down.moved = true;
          if (down.moved && scene && scene.drag) { scene.drag(p.x - down.lx, p.y - down.ly); dirty = true; }
          down.lx = p.x; down.ly = p.y;
        }
      }
      if (scene && scene.hover) scene.hover(p.x, p.y);
    });
    function end(e) {
      var p = local(e), was = pts[e.pointerId];
      if (scene && scene.pointer) { scene.pointer("up", p.x, p.y); return; }
      delete pts[e.pointerId];
      if (was && down && !down.moved && !Object.keys(pts).length && scene && scene.tap) scene.tap(p.x, p.y);
      var rest = Object.keys(pts);
      if (!rest.length) down = null; else down = { x: pts[rest[0]].x, y: pts[rest[0]].y, lx: pts[rest[0]].x, ly: pts[rest[0]].y, moved: true };   // 두 손가락 중 하나를 떼면 남은 손가락부터 이어서 밀기
    }
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", function (e) { delete pts[e.pointerId]; down = null; if (scene && scene.release) scene.release(); if (scene && scene.pointer) scene.pointer("up", -999, -999); });
    canvas.addEventListener("wheel", function (e) {
      if (!scene || !scene.zoom) return;
      e.preventDefault();
      var p = local(e); scene.zoom(e.deltaY < 0 ? 1.1 : 1 / 1.1, p.x, p.y); dirty = true;
    }, { passive: false });
    resize();
    requestAnimationFrame(loop);
  }

  function resize() {
    if (!canvas) return;
    var r = canvas.parentElement.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    w = Math.max(1, r.width); h = Math.max(1, r.height);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    scene && scene.resize && scene.resize(w, h);
    dirty = true;
  }

  function loop(t) {
    var dt = Math.min(0.05, (t - last) / 1000 || 0);
    last = t;
    if (scene) {
      var animating = scene.update ? scene.update(dt, t / 1000) : false;
      if (animating || dirty) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        scene.draw && scene.draw(ctx, w, h, t / 1000);
        dirty = false;
      }
    }
    requestAnimationFrame(loop);
  }

  return {
    init: init, resize: resize,
    setScene: function (s) { scene = s; resize(); dirty = true; },
    requestDraw: function () { dirty = true; },
    size: function () { return { w: w, h: h }; },
    ctx: function () { return ctx; },
  };
})();
