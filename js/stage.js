/* 무대(캔버스) — 장면이 그림을 그리고, 탭을 받음 */
GB.stage = (function () {
  var canvas, ctx, w = 0, h = 0, dpr = 1, scene = null, dirty = true, last = 0;

  function init() {
    canvas = document.getElementById("stage");
    ctx = canvas.getContext("2d");
    if (window.ResizeObserver) new ResizeObserver(resize).observe(document.getElementById("stage-wrap"));
    canvas.addEventListener("pointerup", function (e) {
      var r = canvas.getBoundingClientRect();
      if (scene && scene.tap) scene.tap(e.clientX - r.left, e.clientY - r.top);
    });
    canvas.addEventListener("pointermove", function (e) {
      var r = canvas.getBoundingClientRect();
      if (scene && scene.hover) scene.hover(e.clientX - r.left, e.clientY - r.top);
    });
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
