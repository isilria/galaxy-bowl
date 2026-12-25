/* 영업 시계와 조리 화면의 주문 줄
   - GB.dayClock.draw(c, x, y, r, p, t): 문 열 때 0, 영업 종료(오후 10시)에 1. 12시 자리에서 시계방향으로 차요. 마지막 1/6은 빨강, 다 차면 "끝"
     영업 화면은 왼쪽 위 정보표 안(shop.js overlay), 조리 화면은 맨 위 줄 왼쪽(cook.js drawStrip)
   - GB.orderRail: 조리 중 들어온 주문이 오른쪽 위 주문 기계에서 나와 왼쪽으로 미끄러져 쌓여요. 순서는 만들던 것 → 들어온 차례
     자리가 모자라면 조금 좁아지고, 그래도 넘치면 좌우로 밀어서 봐요(js/slide.js). 위 막대의 주황 손잡이가 지금 자리, 양 끝의 화살표에 안 보이는 주문 수.
     기계에는 밀린 주문 수(아직 아무도 안 만드는 것) */
GB.dayClock = (function () {
  function draw(c, x, y, r, p, t) {
    p = Math.max(0, Math.min(1, p || 0)); var late = p >= 5 / 6, end = p >= 1, a0 = -Math.PI / 2, a1 = a0 + Math.PI * 2 * p, q = r * 0.8; c.save(); c.lineCap = "round"; c.lineJoin = "round";
    if (late && !end && t != null) { var k = 1 + 0.03 * Math.sin(t * 5); c.translate(x, y); c.scale(k, k); c.translate(-x, -y); }
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = "#43281a"; c.fill(); c.beginPath(); c.arc(x, y, r * 0.87, 0, 7); c.fillStyle = "#fffaf0"; c.fill();
    if (p > 0.002) { c.beginPath(); c.moveTo(x, y); c.arc(x, y, q, a0, a1); c.closePath(); c.fillStyle = late ? "#d9583f" : "#f0953f"; c.fill(); }
    for (var i = 0; i < 4; i++) { var a = a0 + i * Math.PI / 2; c.beginPath(); c.moveTo(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62); c.lineTo(x + Math.cos(a) * r * 0.74, y + Math.sin(a) * r * 0.74); c.lineWidth = Math.max(1.6, r * 0.1); c.strokeStyle = "#43281a"; c.stroke(); }      // 네 눈금 = 한 시간씩
    if (end) { c.font = GB.font(r * 0.95, 700); c.textAlign = "center"; c.textBaseline = "middle"; c.lineWidth = r * 0.22; c.strokeStyle = "#7c2416"; c.strokeText("끝", x, y + r * 0.04); c.fillStyle = "#fff"; c.fillText("끝", x, y + r * 0.04); }
    else { c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a1) * r * 0.66, y + Math.sin(a1) * r * 0.66); c.lineWidth = Math.max(2.2, r * 0.15); c.strokeStyle = "#43281a"; c.stroke(); c.beginPath(); c.arc(x, y, r * 0.14, 0, 7); c.fillStyle = "#43281a"; c.fill(); }
    c.restore();
  }
  // 화면 위 단추 층에 넣는 시계 그림 (크기가 바뀌거나 눈에 띄게 움직였을 때만 다시 그림)
  function el() { var n = document.createElement("canvas"); n.className = "dayclock"; n.setAttribute("role", "img"); return n; }
  function paint(n, p) {
    var px = Math.round(40 * GB.layout.u()), key = px + ":" + Math.round(p * 360); if (n._k === key) return; n._k = key; var d = Math.max(2, window.devicePixelRatio || 1);
    if (n.width !== px * d) { n.width = n.height = px * d; n.style.width = n.style.height = px + "px"; } var c = n.getContext("2d"); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, px, px); draw(c, px / 2, px / 2, px / 2 - 0.5, p); n.setAttribute("aria-label", left(p));
  }
  function left(p) { var m = Math.max(0, Math.ceil(240 * (1 - p))), h = Math.floor(m / 60); m = m % 60; return p >= 1 ? "영업 끝, 남은 손님만 받아요" : "영업 종료까지 " + (h ? h + "시간" + (m ? " " : "") : "") + (m ? m + "분" : "") + " 남았어요"; }
  return { draw: draw, el: el, paint: paint, left: left };
})();

GB.orderRail = (function () {
  var R = {}, ghosts = [], last = null, ready = false, bump = 0, chips = [], GAP = 6, MINW = 118, PW = 50, S = GB.slide.make(), box = null, held = null, cur = null;
  function reset() { R = {}; ghosts = []; last = null; ready = false; bump = 0; chips = []; S = GB.slide.make(); box = held = cur = null; }
  // 자리 잡기: 다 넓게 → 글씨가 읽힐 만큼까지 좁게 → 그래도 넘치면 그 너비로 옆으로 이어지고 좌우로 밀어서 봐요
  function place(list, x0, x1, full) {
    var n = list.length, room = x1 - x0, w = full, x = x0, out; if (n > 1) w = Math.max(MINW, Math.min(full, (room - full - GAP) / (n - 1) - GAP));
    out = list.map(function (o, i) { var ww = i ? w : full, r = { x: x, w: ww }; x += ww + GAP; return r; }); return { at: out, max: Math.max(0, x - GAP - x1) };
  }
  function status(o) { return o.gift ? o.gift + "의 부탁" : o.req ? GB.cookAmt.label(o.req) : o.cur ? "만드는 중" : o.parked ? "만들다 둠" : o.st === "cook" ? (o.by ? o.by + " 조리 중" : "조리 중") : "기다려요"; }
  function fitText(c, s, x, y, w) { c.fillText(s, x, y, w); }
  function ticket(c, o, x, y, w, h, t, z) {
    var a = GB.assets, slim = w < 104, warn = o.ratio <= 0.25 && !o.cur, ink = "#43281a", big = h > 58, ic = Math.min(slim ? w - 12 : w < 136 ? 34 : h * 0.72, h * 0.66), by = y + h - (big ? 14 : 12), bh = big ? 8 : 7; c.save(); c.translate(x + w / 2, y); c.rotate(z || 0); c.translate(-x - w / 2, -y);
    c.beginPath(); c.moveTo(x + 3, y); c.lineTo(x + w - 3, y); c.quadraticCurveTo(x + w, y, x + w, y + 3); c.lineTo(x + w, y + h - 11); c.quadraticCurveTo(x + w, y + h, x + w - 11, y + h); c.lineTo(x + 11, y + h); c.quadraticCurveTo(x, y + h, x, y + h - 11); c.lineTo(x, y + 3); c.quadraticCurveTo(x, y, x + 3, y); c.closePath();
    c.save(); c.translate(0, 3); c.fillStyle = "rgba(35,18,20,.45)"; c.fill(); c.restore(); c.fillStyle = o.cur ? "#ffe3b0" : o.st === "cook" ? "#e2f3d6" : "#fff8ea"; c.fill(); c.lineWidth = 2.6; c.strokeStyle = o.cur || warn && Math.sin(t * 9) > 0 ? "#d9583f" : ink; c.stroke();
    a.draw(c, o.dish, slim ? x + w / 2 : x + 5 + ic / 2, y + 5 + (by - y - 5) / 2, ic, ic * 0.9, { shape: "round", fit: true, showId: false });
    if (!slim) {
      var tx = x + ic + 10, tw = x + w - 7 - tx, y1 = y + 6 + (by - y - 6) * 0.3, y2 = y + 6 + (by - y - 6) * 0.76; c.textAlign = "left"; c.textBaseline = "middle"; c.fillStyle = "#3a2010"; c.font = GB.font(big ? 16 : 14.5, 700); fitText(c, o.name, tx, y1, tw);
      var s = status(o); c.font = GB.font(big ? 15 : 14, 700); if (o.req || o.gift) { var rw = Math.min(tw, c.measureText(s).width + 10), rh = big ? 19 : 17; c.fillStyle = o.gift ? "#5a3796" : "#c9452f"; a.roundRect(c, tx - 2, y2 - rh / 2, rw + 2, rh, 7); c.fill(); c.fillStyle = "#fff"; fitText(c, s, tx + 4, y2 + 0.5, rw - 8); } else { c.fillStyle = "#5b3620"; fitText(c, s, tx, y2, tw); }
    } else if (o.req || o.gift) { c.beginPath(); c.arc(x + w - 9, y + 11, 8.5, 0, 7); c.fillStyle = o.gift ? "#5a3796" : "#c9452f"; c.fill(); c.lineWidth = 1.6; c.strokeStyle = "#fff"; c.stroke(); c.fillStyle = "#fff"; c.font = GB.font(14, 700); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("!", x + w - 9, y + 11.5); }
    c.fillStyle = "#dcc49b"; a.roundRect(c, x + 7, by, w - 14, bh, bh / 2); c.fill(); c.fillStyle = o.ratio > 0.5 ? "#4fa85c" : o.ratio > 0.25 ? "#ee8f2c" : "#dd4438"; a.roundRect(c, x + 7, by, Math.max(bh, (w - 14) * Math.min(1, o.ratio)), bh, bh / 2); c.fill(); c.restore();
  }
  // 주문이 나오는 기계. 밀린 주문 수가 적혀 있어요
  function machine(c, x, y, h, n, t) {
    var a = GB.assets, k = 1 + 0.16 * bump; c.save(); c.translate(x + PW / 2, y + h / 2); c.scale(k, k); c.translate(-PW / 2, -h / 2); c.fillStyle = "#33254a"; a.roundRect(c, 0, 0, PW, h, 10); c.fill(); c.lineWidth = 2.6; c.strokeStyle = "#fff"; c.stroke();
    c.fillStyle = "#17101f"; a.roundRect(c, 3, 7, 6, h - 14, 3); c.fill(); c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#fff"; c.font = GB.font(14, 700); c.fillText("대기", PW / 2 + 4, h * 0.28); c.font = GB.font(h > 58 ? 27 : 23, 400, true); c.fillStyle = n >= 6 ? "#ff9d8a" : n >= 3 ? "#ffd95a" : "#fff"; c.fillText(String(n), PW / 2 + 4, h * 0.67); c.restore();
  }
  /* list: 만들던 것이 맨 앞, 나머지는 들어온 차례 [{id,dish,name,st,req,ratio,cur,parked,by}]
     x0~x1: 줄이 쓸 수 있는 자리 (x1 쪽에 기계) */
  function draw(c, list, x0, x1, y, h, t) {
    var dt = last == null ? 0 : Math.max(0, Math.min(0.05, t - last)); last = t; bump = Math.max(0, bump - dt * 3); var mx = x1 - PW, end = mx - 6, full = Math.min(h > 58 ? 156 : 138, end - x0), P = place(list, x0, end, full), seen = {}, order = [], c0 = list[0] && list[0].cur ? list[0].id : null; chips = []; box = { x0: x0, x1: x1 };
    list.forEach(function (o) { seen[o.id] = 1; });
    for (var id in R) if (!seen[id]) { var q = R[id], sx = q.x - S.x; if (sx + q.w > x0 && sx < end) ghosts.push({ o: q.o, x: sx, w: q.w, t: 0.35 }); if (sx + q.w / 2 <= x0) { S.shift(-q.w - GAP); for (var k in R) R[k].x -= q.w + GAP; } delete R[id]; }      // 안 보이는 왼쪽 표가 빠지면 보던 자리를 그대로 둬요
    S.limit(P.max); if (c0 !== cur) { if (cur != null && !S.on) S.go(-S.x); cur = c0; } S.tick(dt);      // 다른 주문을 만들기 시작하면 맨 앞(만드는 중)으로
    list.forEach(function (o, i) {
      var r = R[o.id], to = P.at[i]; if (!r) { r = R[o.id] = { hold: ready ? 0.55 : 0, x: ready ? mx + 4 + S.x : to.x, w: full, fresh: ready }; if (ready) { bump = 1; GB.sfx.play("order", 0.9); } }
      r.o = o; var gx = to.x, gw = to.w, x = r.x;
      if (r.hold > 0) { r.hold -= dt; gx = mx - full - 4 + S.x; gw = full; }      // 먼저 다 나와서 무슨 주문인지 보여 준 다음 제자리로 (넘칠 때는 오른쪽 끝으로 들어가요)
      var d = gx - r.x, v = Math.min(Math.abs(d) * 9, 760) * dt; r.x = Math.abs(d) < 0.6 ? gx : r.x + Math.sign(d) * Math.min(Math.abs(d), Math.max(v, 12 * dt)); r.w += (gw - r.w) * Math.min(1, dt * 9); if (Math.abs(gw - r.w) < 0.5) r.w = gw;
      r.z = (r.z || 0) + (Math.max(-0.05, Math.min(0.05, dt ? (r.x - x) / dt / 9000 : 0)) - (r.z || 0)) * Math.min(1, dt * 12); if (r.fresh && r.hold <= 0 && (Math.abs(gx - r.x) < 1 || r.x - S.x > mx)) { r.fresh = false; if (r.x - S.x < end) GB.sfx.play("tap"); } order.push(r);
    });
    ready = true;
    c.save(); var g = c.createLinearGradient(0, y - 3, 0, y + 5); g.addColorStop(0, "#e6eaf0"); g.addColorStop(1, "#98a3b5"); c.beginPath(); c.rect(x0 - 8, y - 12, mx + 10 - x0 + 8, h + 60); c.clip();      // 기계 뒤에서 나오는 것처럼
    ghosts = ghosts.filter(function (q) { q.t -= dt; if (q.t <= 0) return false; c.save(); c.globalAlpha = q.t / 0.35; ticket(c, q.o, q.x, y + 2 - (0.35 - q.t) * 110, q.w, h, t); c.restore(); return true; });
    var hidL = 0, hidR = 0; order.slice().reverse().sort(function (a, b) { return (a.fresh ? 1 : 0) - (b.fresh ? 1 : 0); }).forEach(function (r) {      // 막 나온 표가 맨 위
      var sx = r.x - S.x; if (sx + r.w / 2 < x0) hidL++; else if (sx + r.w / 2 > end && !r.fresh) hidR++; if (sx + r.w < x0 - 10 || sx > mx + 10) return; ticket(c, r.o, sx, y + 2, r.w, h, t, r.z); chips.unshift({ id: r.o.id, x: sx, w: r.w }); });
    if (P.max > 0) { if (hidL) arrow(c, x0 - 5, y + h * 0.5, hidL, -1); if (hidR) arrow(c, end - 39, y + h * 0.5, hidR, 1); }
    c.restore(); c.save(); c.fillStyle = g; c.strokeStyle = "#3b3348"; c.lineWidth = 1.6; GB.assets.roundRect(c, x0 - 7, y - 3, mx + 10 - x0 + 7, 7, 3.5); c.fill(); c.stroke();
    if (P.max > 0) { var tr = end - x0 + 5, tw = Math.max(34, tr * (end - x0) / (end - x0 + P.max)); c.fillStyle = "#f0953f"; GB.assets.roundRect(c, x0 - 5 + (tr - tw) * Math.max(0, Math.min(1, S.x / P.max)), y - 4, tw, 9, 4.5); c.fill(); c.strokeStyle = "#43281a"; c.stroke(); } c.restore();      // 지금 보는 자리
    machine(c, mx, y - 2, h + 4, list.filter(function (o) { return !o.cur && o.st !== "cook"; }).length, t); chips.unshift({ id: null, x: mx, w: PW });
  }
  // 안 보이는 주문이 그쪽에 몇 장. 누르면 그만큼 넘어가요
  function arrow(c, x, cy, n, d) {
    var a = GB.assets; c.save(); c.fillStyle = "#43281a"; a.roundRect(c, x, cy - 16, 44, 32, 12); c.fill(); c.lineWidth = 2; c.strokeStyle = "#fff"; c.stroke(); c.fillStyle = "#fff"; c.font = GB.font(17, 700); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(String(n), x + 22 - d * 7, cy + 1);
    var ax = x + 22 + d * 11; c.beginPath(); c.moveTo(ax - d * 3, cy - 6); c.lineTo(ax + d * 3, cy); c.lineTo(ax - d * 3, cy + 6); c.lineWidth = 3; c.lineCap = c.lineJoin = "round"; c.stroke(); c.restore(); chips.unshift({ go: d, x: x, w: 44 });
  }
  function hit(x) { return chips.filter(function (q) { return x >= q.x - 2 && x <= q.x + q.w + 2; })[0] || null; }
  /* 손가락. in1: 주문 줄 높이 안에서 눌렀나. 돌려주는 값: 0 우리 것 아님, 1 우리가 처리함(밀기, 화살표), 표 {id} 톡 눌렀음(기계는 id 가 null)
     누른 표는 뗄 때 골라요. 밀었으면 안 골라요 */
  function ptr(ty, x, in1) {
    if (ty === "down") { S.cancel(); held = null; if (!in1 || !box || x < box.x0 - 8 || x > box.x1 + 2) return 0; held = { q: hit(x) }; if (!held.q && !S.max) { held = null; return 0; } S.down(x); return 1; }
    if (!held) return 0; if (ty === "move") { S.move(x); return 1; }
    var q = held.q; held = null; if (!S.up(x) || !q) return 1; if (q.go) { S.go(q.go * (box.x1 - box.x0 - PW) * 0.75); GB.sfx.play("tap"); return 1; } return q;
  }
  return { draw: draw, ptr: ptr, reset: reset, place: place, _S: function () { return S; }, _chips: function () { return chips; }, _R: function () { return R; } };
})();
