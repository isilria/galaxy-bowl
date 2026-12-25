/* 무대(캔버스) — 장면이 그림을 그리고, 탭을 받음 */
GB.HOLD = 420;      // 꾹 누르기로 치는 시간 (밀리초)
GB.stage = (function () {
  var canvas, ctx, reg = { x: 0, y: 0, w: 1, h: 1 }, w = 0, h = 0, dpr = 1, scene = null, dirty = true, last = 0;

  function init() {
    canvas = document.getElementById("stage");
    ctx = canvas.getContext("2d");
    // 탭 / 끌기(화면 옮기기) / 두 손가락·휠(확대) 을 나눠서 장면에 넘김
    var pts = {}, down = null, pinch0 = 0, two = null, hand = null, held = null, hold = 0;      // held: 가게에서 걸레를 잡은 손가락 (그동안은 화면이 안 밀려요). hand: 조리 화면에서 지금 쓰는 손가락 (가장 나중에 댄 것 하나만)
    function local(e) { var p = GB.layout.toApp(e.clientX, e.clientY); return { x: p.x - reg.x, y: p.y - reg.y }; }
    // 장면이 pointer(종류, x, y)를 가지면 (조리 화면) 손가락 움직임을 그대로 넘김
    // 꾹 누르기: 장면이 hold(x, y)를 가지면 0.42초 동안 안 움직이고 누르고 있을 때 불러요. true 를 돌려주면 손을 떼도 tap 은 안 불러요. holding(x, y | null)은 누르는 동안의 그림용
    function noHold() { if (!hold) return; clearTimeout(hold); hold = 0; if (scene && scene.holding) scene.holding(null); dirty = true; }
    canvas.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    canvas.addEventListener("pointerdown", function (e) {
      noHold();
      try { canvas.setPointerCapture(e.pointerId); } catch (er) {}
      if (e.isPrimary && Object.keys(pts).length) { pts = {}; two = null; down = null; if (held != null) { held = null; if (scene && scene.drop) scene.drop(true); } }      // 첫 손가락인데 남은 기록이 있으면 떼는 신호를 놓친 것. 지우지 않으면 그다음 톡이 두 손가락으로 읽혀요
      var p = local(e);
      if (scene && scene.pointer) { e.preventDefault(); if (hand != null && hand !== e.pointerId) scene.pointer("up", p.x, p.y); hand = e.pointerId; scene.pointer("down", p.x, p.y); dirty = true; return; }
      pts[e.pointerId] = p;
      var ids = Object.keys(pts);
      if (held != null && ids.length > 1) { held = null; scene.drop && scene.drop(); }      // 두 번째 손가락이 닿으면 놓기
      if (ids.length === 1 && scene && scene.grab && scene.grab(p.x, p.y)) { held = e.pointerId; down = null; dirty = true; return; }
      if (ids.length === 1) { down = { x: p.x, y: p.y, lx: p.x, ly: p.y, moved: false, t: e.timeStamp }; if (scene && scene.hold && !(e.button > 0)) { if (scene.holding) scene.holding(p.x, p.y); dirty = true; hold = setTimeout(function () { noHold(); if (down && !down.moved && scene.hold && scene.hold(p.x, p.y)) { down = null; pts = {}; } }, scene.holdMs ? scene.holdMs(p.x, p.y) : GB.HOLD); } }
      else if (ids.length === 2) { var a = pts[ids[0]], b = pts[ids[1]]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); two = { d: pinch0, an: Math.atan2(b.y - a.y, b.x - a.x), sum: 0, how: scene && scene.turn ? "" : "zoom", tap: scene && scene.slop && down && !down.moved && e.timeStamp - down.t < 260 ? [{ x: down.x, y: down.y }, p] : null, t: e.timeStamp, at: [a, b] }; if (down) down.moved = true; }
    });
    canvas.addEventListener("pointermove", function (e) {
      var p = local(e);
      if (scene && scene.pointer) { if (e.pointerId === hand && (e.buttons || e.pointerType === "touch")) scene.pointer("move", p.x, p.y); return; }
      if (held === e.pointerId) { pts[held] = p; if (scene && scene.rub) scene.rub(p.x, p.y); dirty = true; return; }
      if (pts[e.pointerId]) {
        var ids = Object.keys(pts);
        pts[e.pointerId] = p;
        if (ids.length === 2 && scene && scene.zoom) {
          var a = pts[ids[0]], b = pts[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y);
          var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
          if (two && two.tap) { if (e.timeStamp - two.t < 220 && Math.hypot(a.x - two.at[0].x, a.y - two.at[0].y) < scene.slop && Math.hypot(b.x - two.at[1].x, b.y - two.at[1].y) < scene.slop) return; two.tap = null; pinch0 = d; two.d = d; two.an = Math.atan2(b.y - a.y, b.x - a.x); }      // 두 엄지가 살짝 겹친 톡인지 조금 기다려 봐요
          if (down && down.mx != null && scene.drag) scene.drag(mx - down.mx, my - down.my);   // 두 손가락으로 벌리면서 밀기
          if (down) { down.mx = mx; down.my = my; }
          // 두 손가락: 벌리면 확대, 비틀면 돌리기(장면이 turn 을 가질 때만). 먼저 확실해진 쪽 하나로만 가요
          if (two && scene.turn && d > 0) {
            var an = Math.atan2(b.y - a.y, b.x - a.x), da = an - two.an; da -= Math.round(da / 6.28318530718) * 6.28318530718; two.an = an; two.sum += da;
            if (!two.how) { if (Math.abs(two.sum) > 0.14 && Math.abs(two.sum) * d > Math.abs(d - two.d) * 1.2) { two.how = "turn"; da = 0; } else if (Math.abs(d - two.d) > 16) two.how = "zoom"; }
            else if (two.how === "zoom" && Math.abs(two.sum) > 0.45 && Math.abs(two.sum) * d > Math.abs(d - two.d) * 1.2) { two.how = "turn"; da = 0; }
            if (two.how === "turn") { if (da) scene.turn(da, mx, my); pinch0 = d; dirty = true; }
          }
          if (pinch0 > 0 && d > 0 && (!two || two.how === "zoom")) { scene.zoom(d / pinch0, (a.x + b.x) / 2, (a.y + b.y) / 2); pinch0 = d; dirty = true; }
        } else if (down) {
          var far = Math.hypot(p.x - down.x, p.y - down.y), slop = scene && scene.slop || 8; if (far > slop && !(scene && scene.slop && far < slop * 1.7 && e.timeStamp - down.t < 130)) { if (!down.moved) { down.lx = down.x + (p.x - down.x) * slop / far; down.ly = down.y + (p.y - down.y) * slop / far; } down.moved = true; noHold(); }      // 손끝은 누르면서 조금 밀려요. slop 을 가진 장면은 그만큼 봐주고, 아주 짧은 톡은 더 봐줘요
          if (down.moved && scene && scene.drag) { scene.drag(p.x - down.lx, p.y - down.ly); dirty = true; }
          if (down.moved || !(scene && scene.slop)) { down.lx = p.x; down.ly = p.y; }
        }
      }
      if (scene && scene.hover) scene.hover(p.x, p.y);
    });
    function end(e) {
      noHold();
      var p = local(e), was = pts[e.pointerId];
      if (scene && scene.pointer) { delete pts[e.pointerId]; down = null; if (e.pointerId === hand) { hand = null; scene.pointer("up", p.x, p.y); } return; }
      var twin = two && two.tap && e.timeStamp - two.t < 260 ? two.tap : null;
      delete pts[e.pointerId]; if (two && Object.keys(pts).length < 2) { if (two.how === "turn" && scene && scene.turnEnd) scene.turnEnd(); two = null; dirty = true; }
      if (held === e.pointerId) { held = null; down = null; if (scene && scene.drop) scene.drop(); dirty = true; return; }
      if (was && down && !down.moved && !Object.keys(pts).length && scene && scene.tap) { if (scene.slop) scene.tap(down.x, down.y); else scene.tap(p.x, p.y); }
      if (twin && scene && scene.tap) { twin.forEach(function (q) { scene.tap(q.x, q.y); }); dirty = true; }      // 겹친 두 톡은 차례로 하나씩
      var rest = Object.keys(pts);
      if (!rest.length) down = null; else down = { x: pts[rest[0]].x, y: pts[rest[0]].y, lx: pts[rest[0]].x, ly: pts[rest[0]].y, moved: true };   // 두 손가락 중 하나를 떼면 남은 손가락부터 이어서 밀기
    }
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", function (e) { noHold(); delete pts[e.pointerId]; if (two && two.how === "turn" && scene && scene.turnEnd) scene.turnEnd(); two = null; down = null; hand = null; if (held != null) { held = null; if (scene && scene.drop) scene.drop(true); } if (scene && scene.release) scene.release(); if (scene && scene.pointer) scene.pointer("up", -999, -999); });
    canvas.addEventListener("wheel", function (e) {
      if (!scene || !scene.zoom) return;
      e.preventDefault();
      var p = local(e); scene.zoom(e.deltaY < 0 ? 1.1 : 1 / 1.1, p.x, p.y); dirty = true;
    }, { passive: false });
    resize();
    requestAnimationFrame(loop);
  }

  // 무대는 늘 화면 전체. 옆 판이 있는 장면(free: true)은 배경(bg)만 전체에 그리고, 나머지는 판과 정보줄을 뺀 자리에 그려요
  function region() {
    var f = GB.layout.safe(), p = document.getElementById("panel");
    if (!scene || !scene.free) return { x: 0, y: 0, w: w, h: h };
    var hud = document.getElementById("hud"), top = f.t + (hud && hud.offsetHeight ? hud.offsetHeight : 0) + 8, right = p.childNodes.length ? w - f.r - p.offsetWidth - 14 : w - f.r;
    return { x: f.l, y: top, w: Math.max(1, right - f.l), h: Math.max(1, h - f.b - top) };
  }
  function resize() {
    if (!canvas) return;
    var f = GB.layout.safe();
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    var W = Math.max(1, f.W), H = Math.max(1, f.H), cw = Math.round(W * dpr), ch = Math.round(H * dpr);
    w = W; h = H;
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    var n = region(); reg = n;
    scene && scene.resize && scene.resize(n.w, n.h);
    dirty = true;
  }
  function refit() { if (!scene || !scene.free) return; var n = region(); if (n.x !== reg.x || n.y !== reg.y || n.w !== reg.w || n.h !== reg.h) resize(); }   // 판이 생기거나 없어지면

  /* 한 장면에서 오류가 나도 게임이 통째로 멈추지 않게 (0.8.52): 그 장만 건너뛰고 붓을 새로 해요. 무슨 오류였는지는 errs 에 (같은 것은 한 번만) */
  var errs = [];
  function oops(e) { var m = String(e && e.stack || e).slice(0, 400); if (errs.indexOf(m) < 0 && errs.length < 20) { errs.push(m); if (window.console) console.error(e); } }
  function loop(t) {
    requestAnimationFrame(loop);
    try { frame(t); } catch (e) { oops(e); canvas.width = canvas.width; dirty = true; }
  }
  function frame(t) {
    var dt = Math.min(0.05, (t - last) / 1000 || 0);
    last = t;
    if (scene) {
      var animating = scene.update && !(GB.sndLab && GB.sndLab.on()) ? scene.update(dt, t / 1000) : false;      // 소리 시험이 덮고 있는 동안은 영업도 멈춰요
      if (animating || dirty) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        if (scene.bg) scene.bg(ctx, w, h, t / 1000);
        ctx.translate(reg.x, reg.y);
        scene.draw && scene.draw(ctx, reg.w, reg.h, t / 1000);
        dirty = false;
      }
    }
  }

  return {
    init: init, resize: resize, oops: oops, errs: errs,
    setScene: function (s) { scene = s; resize(); dirty = true; },
    requestDraw: function () { dirty = true; },
    size: function () { return { w: reg.w, h: reg.h }; }, region: function () { return reg; }, refit: refit,
    ctx: function () { return ctx; },
  };
})();
