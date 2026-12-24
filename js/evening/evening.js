/* 저녁 영업의 피로 실수와 간단한 일손 — 본편 (index.html에서 orders.js 다음에 불러요)
   - 직접 조리: 조작을 잘했어도 가끔 졸다가 삐끗해요. 주인님(플레이어) 피로가 따로 없어서 하루를 같이 보내는 지점장 피로를 같이 써요. 한 접시에 많아야 한 번, 삐끗하면 ★3은 못 받지만 그것 때문에 ★1이 되지는 않아요
   - 맡긴 요리: 가끔 연기가 나요. 그냥 두면 그중 일부가 타서 ★이 하나 내려가요 (손에 익은 요리는 ★2 아래로 안 내려가요)
   - 타기 전에 구하기: 연기의 느낌표를 톡 누르거나, 주문표를 눌러 넘겨받으면 안 타요
   - 물 채워 주기: 기다리다 지친 손님의 물컵을 톡 누르면 인내심이 조금 차요. 손님마다 한 번
   - 자리 닦기: 손님이 먹고 간 자리의 걸레를 쓱쓱 문지르면(톡톡 세 번도 돼요) 자리가 바로 비고, 반짝이는 자리에 오는 손님은 더 빨리 앉고, 조금 더 기다려 주고, 팁도 조금 더 줘요. 안 닦아도 직원이 예전처럼 치워요
   값은 모두 우리가 정한 것: RULE 한 곳 */
GB.eve = (function () {
  var RULE = { from: 40, slip: [0.10, 0.25], burn: [0.07, 0.18], burnBase: 0.03, smoke: [0.20, 0.42], smokeBase: 0.15,      // 피로 40에서 100까지 고르게 늘어요. burn = 안 구했을 때 접시마다 타는 확률
    window: 0.32, windowMin: 3.5, water: { below: 0.6, add: 0.25 },
    wipe: { rub: 4.2, taps: 3, after: 0.7, walk: 1.6, read: 0.8, hold: 5, calm: 1.15, tip: 0.06, show: 3 } };      // rub 문지를 거리(걸레 반지름 배수), after 손님이 일어난 뒤 걸레가 뜰 때까지, walk·read 반짝이는 자리 손님의 걸음 배수와 메뉴 보는 시간(원래 1.6초), hold 닦을 자리가 있으면 문 앞에서 기다려 주는 시간, calm 인내심 배수, tip 불만 없이 먹었을 때 더 주는 팁(값의 몇 배), show 연기·물컵까지 더해 한꺼번에 뜨는 수. 급한 것이 많으면 걸레는 하나만
  var FREE = { fill: 1, lid: 1, simmer: 1, dish: 1, nori: 1, serve: 1, collect: 1 };                      // 재료를 옮기기만 하는 동작에서는 안 삐끗해요
  function S() { return GB.state.get(); }
  function fat(k) { return GB.crew.cond(k).fat; }
  function ramp(f, r) { return f < RULE.from ? 0 : r[0] + (r[1] - r[0]) * Math.min(1, (f - RULE.from) / (100 - RULE.from)); }
  function slipChance() { return ramp(fat("owner"), RULE.slip); }
  function burnChance(k) { return Math.max(RULE.burnBase, ramp(fat(k), RULE.burn)); }
  function add(k) { var T = S().today; T[k] = (T[k] || 0) + 1; }

  // ── 직접 조리: 삐끗할 동작을 미리 정해 둬요
  function plan(steps) {
    var ok = steps.map(function (q, i) { return FREE[q.kind] ? -1 : i; }).filter(function (i) { return i >= 0; });
    if (!ok.length || fat("owner") < RULE.from) return -1; return Math.random() < slipChance() ? ok[Math.floor(Math.random() * ok.length)] : -1;
  }
  // 잘한 동작에서만 삐끗해요. 이미 아쉬웠으면 다음 동작으로 미뤄요
  function slip(st, r) { if (st.slipAt == null || st.slipAt < 0 || st.i < st.slipAt || !r || r === "아쉬움") return false; st.slipAt = -1; st.doze = { t: 0, was: r }; add("slips"); return true; }
  var DOZE = 2.1;
  function dozeTick(st, dt) {
    var d = st.doze, K = GB.cookKit; if (!d) return; var a = d.t; d.t += dt;
    if (a < 0.05 && d.t >= 0.05) GB.sfx.play("foe", 0.35); if (a < 0.75 && d.t >= 0.75) { K.hit(0.9, 0.05); GB.sfx.play("crack", 0.6); GB.sfx.play("miss"); var z = st.X.m && st.X.m.zone, p = z === "stove" ? K.S : z === "plate" ? K.D : K.B; K.burst(p.x, p.y - 20, 16, "#ffd9a0", 0.9, { up: true }); K.ring(p.x, p.y, 200, "#ffb0a0"); }
    if (d.t >= DOZE) st.doze = null;
  }
  // 눈꺼풀이 감겼다가 번쩍
  function dozeDraw(c, st, w, h, t) {
    var d = st.doze, K = GB.cookKit; if (!d) return; var q = d.t < 0.5 ? d.t / 0.5 : d.t < 0.68 ? 1 : Math.max(0, 1 - (d.t - 0.68) / 0.12), e = q * q * (3 - 2 * q), fs = Math.max(26, Math.min(46, h * 0.07));
    if (e > 0.01) { c.save(); c.fillStyle = "#241527"; [[-1, 0], [1, h]].forEach(function (s) { var y = s[1] - s[0] * e * h * 0.53, b = s[0] * h * 0.16 * (1 - e * 0.5); c.beginPath(); c.moveTo(-5, s[1] + s[0] * 5); c.lineTo(-5, y + b * 0.4); c.quadraticCurveTo(w / 2, y - b, w + 5, y + b * 0.4); c.lineTo(w + 5, s[1] + s[0] * 5); c.closePath(); c.fill(); }); c.restore(); if (e > 0.6) K.text(c, "하암…", w / 2, h * 0.5, fs, "#d9c6ff", (e - 0.6) / 0.4, true); }
    if (d.t > 0.72) { var u = d.t - 0.72, k = u < 0.12 ? 0.6 + u / 0.12 * 0.6 : 1.2 - Math.min(0.2, (u - 0.12) * 2), al = Math.min(1, (DOZE - d.t) * 4); K.text(c, "앗, 삐끗!", w / 2, h * 0.42, fs * 1.35 * k, "#ffb38f", al, true); K.text(c, (d.was === "완벽" ? "완벽했는데" : "잘했는데") + " 깜빡 졸았어요 (피로 " + fat("owner") + ")", w / 2, h * 0.42 + fs * 1.5, Math.max(18, fs * 0.55), "#fff", al); }
  }
  // 조리 화면 왼쪽의 피로 표시. 40부터 나와요
  var chip = null;
  function chipDraw(c, x, y, t) {
    var f = fat("owner"), hot = f > GB.state.RULES.fat.tired; chip = null; if (f < RULE.from) return; var s = "피로 " + f; c.save(); c.font = GB.font(16, 700); var w = c.measureText(s).width + 46, h = 32; GB.sart.box(c, x, y, w, h, 16, hot ? "#b8432c" : "#8a5a1e", 2.4, "#fff");
    c.save(); c.translate(x + 19, y + h / 2); c.strokeStyle = "#fff"; c.lineWidth = 2.4; c.lineCap = "round"; [-6, 6].forEach(function (dx) { c.beginPath(); c.arc(dx, -2, 3.6, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); }); c.beginPath(); c.arc(0, 6 + Math.sin(t * 2), 2.4, 0, 7); c.stroke(); c.restore();      // 감긴 눈과 하품
    c.fillStyle = "#fff"; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText(s, x + 35, y + h / 2 + 1); c.restore(); chip = { x: x, y: y, w: w, h: h };
  }
  function chipHit(x, y) { if (!chip || x < chip.x || x > chip.x + chip.w || y < chip.y || y > chip.y + chip.h) return false; GB.ui.toast("지쳐서 가끔 손이 삐끗해요(지점장 피로를 같이 써요). 낮에 원정 대신 쉬면 40 줄어요", 3000); return true; }

  // ── 맡긴 요리: 만들기 시작할 때 연기가 날지 정해 둬요. wk.burn = { list 탈 접시, near 아슬아슬, on 연기 나는 중, saved 구함 }
  function smokeChance(k) { return Math.max(RULE.smokeBase, ramp(fat(k), RULE.smoke)); }
  function cookStart(wk, list) { if (list[0].dish.st === "bar") { wk.burn = null; return; } var w = smokeChance(wk.key), b = burnChance(wk.key) / w; wk.burn = Math.random() < w ? { list: list.filter(function () { return Math.random() < b; }), on: false, saved: false } : null; }
  // 다 되기 조금 전부터 연기. 빠르기를 올려도 3.5초쯤은 볼 수 있게
  function cookTick(wk, p, dur, speed) { var b = wk.burn; if (!b || b.on || (1 - p) * dur > Math.min(dur * 0.7, Math.max(dur * RULE.window, RULE.windowMin * (speed || 1)))) return; b.on = true; GB.sfx.play("sizzle", 0.6); once("smoke", "요리에서 연기가 나요! 느낌표를 톡 누르면 안 타요"); }
  var tipAt = 0;      // 처음 알려 주는 말은 한 번에 하나씩
  function once(k, txt) { var s = S(), n = Date.now(); if (s.tips[k] || GB.currentName !== "shop" || n - tipAt < 3400) return; tipAt = n; s.tips[k] = true; GB.ui.toast(txt, 3200); }
  function smoking(wk) { return !!(wk.cooking && wk.burn && wk.burn.on && !wk.burn.saved); }
  function save(wk, rt) { if (!smoking(wk)) return false; wk.burn.saved = true; add("saved"); GB.sfx.play("perfect", 0.7); GB.cookKit.buzz(14); rt.floats.push({ gx: wk.gx, gy: wk.gy, text: "휴, 구했다!", color: "#c4f5d3", t: 1.8 }); return true; }
  function cookEnd(wk, t, rt) {
    var b = wk.burn; if (!b || b.saved) return; if (b.list.indexOf(t) < 0) { if (!b.list.length && b.on && !b.said) { b.said = true; rt.floats.push({ gx: wk.gx, gy: wk.gy, text: "휴, 아슬아슬…", color: "#ffe9c4", t: 1.6 }); } return; } var was = t.stars; t.stars = Math.max(GB.state.familiar(t.dish.id) ? 2 : 1, t.stars - 1); t.burnt = true; add("burnt"); if (fat(wk.key) >= RULE.from) add("burntTired");
    GB.sfx.play("miss"); rt.floats.push({ gx: wk.gx, gy: wk.gy, text: "앗, 조금 탔어요!", color: "#ffd2b0", t: 2.2 });
    GB.ui.toast(GB.ui.josa(wk.info.name, "이/가") + (fat(wk.key) >= RULE.from ? " 지쳐서 " : " 깜빡해서 ") + GB.ui.josa(t.dish.name, "을/를") + " 조금 태웠어요" + (was !== t.stars ? " (★" + was + " → ★" + t.stars + ")" : ""), 1900);
  }
  function smoke(c, x, y, tw, t) { c.save(); for (var i = 0; i < 7; i++) { var k = (t * 0.55 + i / 7) % 1; c.globalAlpha = 0.85 * (1 - k); c.fillStyle = i % 2 ? "#3f363e" : "#6b5f66"; c.beginPath(); c.arc(x + Math.sin(i * 2 + t * 2) * tw * 0.14, y - k * tw * 1.3, tw * (0.1 + k * 0.2), 0, 7); c.fill(); } c.restore(); }
  function zzz(c, x, y, tw, t) { c.save(); c.textAlign = "center"; c.lineJoin = "round"; for (var i = 0; i < 2; i++) { var k = (t * 0.45 + i * 0.5) % 1; c.globalAlpha = Math.min(1, (1 - k) * 2); c.font = GB.font(Math.max(13, tw * (0.2 + k * 0.12)), 700); c.lineWidth = 3.5; c.strokeStyle = "rgba(30,20,50,.9)"; c.fillStyle = "#d9c6ff"; var X = x + k * tw * 0.35, Y = y - k * tw * 0.5; c.strokeText("z", X, Y); c.fillText("z", X, Y); } c.restore(); }
  // ── 손님 물: 지친 손님 옆에 물컵
  function thirsty(g) { return g.state === "waiting" && !g.path.length && !g.watered && g.patience > 0 && g.patience < g.patienceMax * RULE.water.below && !(g.ticket && /ready|carry/.test(g.ticket.st)); }
  function pour(g) { if (!thirsty(g)) return false; g.watered = true; g.patience = Math.min(g.patienceMax, g.patience + g.patienceMax * RULE.water.add); g.bubble = { text: "💧 시원하다!", t: 1.6 }; add("water"); GB.sfx.play("bubble"); GB.sfx.play("good", 0.6); GB.cookKit.buzz(10); return true; }
  // ── 가게 화면 맨 위에 그리기와 누르기. 누를 수 있는 것은 icons 에
  var icons = [];
  function badge(c, x, y, R, col, t) { var k = 1 + 0.08 * Math.sin(t * 7); c.save(); c.translate(x, y - 2 * Math.abs(Math.sin(t * 3.5))); c.scale(k, k); c.beginPath(); c.arc(0, 0, R, 0, 7); c.fillStyle = col; c.fill(); c.lineWidth = 3; c.strokeStyle = "#fff"; c.stroke(); c.beginPath(); c.arc(0, 0, R + 2, 0, 7); c.lineWidth = 1.6; c.strokeStyle = "#43281a"; c.stroke(); }
  // 위쪽 주문표에 가려서 못 누르는 일이 없게, 주문표 아래로 내려요
  var rail = { n: 0, l: 0, r: 0, b: 0 };
  function under(x, y, R) {
    if (rail.n-- <= 0) { rail.n = 20; rail.b = 0; rail.l = 1e9; rail.r = 0; var cv = document.getElementById("stage").getBoundingClientRect(); document.querySelectorAll(".tk").forEach(function (e) { var q = e.getBoundingClientRect(); if (!q.width) return; rail.b = Math.max(rail.b, q.bottom - cv.top); rail.l = Math.min(rail.l, q.left - cv.left); rail.r = Math.max(rail.r, q.right - cv.left); }); }
    return x > rail.l - R && x < rail.r + R ? Math.max(y, rail.b + R + 5) : y;
  }
  // ── 자리 닦기. rag = 지금 문지르는 걸레 { i 자리, x, y 단추 자리, fx, fy 손가락, k 닦은 만큼 0~1 }
  var rags = [], rag = null, seen = {}, seenRt = null, foam = [];
  function wipable(rt, i) {
    var d = rt.dirtySeats[i]; if (!d || rt.phase !== "open" || rt.t > GB.shopApi.len()) return false;
    return d === true || !(d.plan[0] && d.plan[0].wait != null && !d.path.length);      // 직원이 벌써 치우는 중이면 맡겨요
  }
  function wiped(rt, i, seat) {      // 다 닦음: 자리가 바로 비고, 치우러 오던 직원은 다른 일을 하러 가요
    var d = rt.dirtySeats[i]; if (!d) return false; if (d !== true) { d.plan = []; d.path = []; }
    delete rt.dirtySeats[i]; rt.shine = rt.shine || {}; rt.shine[i] = true; rt.dirty = true; add("wiped");
    GB.sfx.play("good", 0.7); GB.sfx.play("ding", 0.3); GB.cookKit.buzz(12); rt.floats.push({ gx: seat.c.gx, gy: seat.c.gy, text: "반짝!", color: "#fff3b0", t: 1.5 }); return true;
  }
  // 문 앞에 온 손님: 자리는 없는데 치울 자리가 있으면 잠깐 기다려요
  function hold(w, rt) { if (!Object.keys(rt.dirtySeats).length) return false; if (w.holdTo == null) { w.holdTo = rt.t + RULE.wipe.hold; w.bubble = { text: "치우면 앉을게요", t: RULE.wipe.hold }; } if (rt.t < w.holdTo) return true; w.bubble = null; return false; }
  function sit(g, rt) { if (rt.shine && rt.shine[g.seat.i]) { delete rt.shine[g.seat.i]; g.quick = true; g.patience *= RULE.wipe.calm; g.patienceMax *= RULE.wipe.calm; } }
  function cleanTip(g, price, sat) { return g.quick && sat >= 0.75 ? Math.max(1, Math.round(price * RULE.wipe.tip)) : 0; }
  function quick(g) { return g.quick ? RULE.wipe : null; }
  function spark(c, x, y, r) { c.beginPath(); for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4, q = i % 2 ? r * 0.3 : r; c[i ? "lineTo" : "moveTo"](x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.lineJoin = "round"; c.lineWidth = 3; c.strokeStyle = "#8a5a1e"; c.stroke(); c.fillStyle = "#fff6b8"; c.fill(); }
  function cloth(c, R, sq) {      // 접은 노란 걸레
    c.save(); c.rotate(-0.14); c.scale(1 + sq, 1 - sq); c.lineJoin = "round"; c.beginPath(); c.moveTo(-R * 0.62, -R * 0.3); c.quadraticCurveTo(0, -R * 0.52, R * 0.6, -R * 0.34); c.quadraticCurveTo(R * 0.72, R * 0.08, R * 0.62, R * 0.42); c.quadraticCurveTo(0, R * 0.56, -R * 0.64, R * 0.4); c.quadraticCurveTo(-R * 0.74, R * 0.02, -R * 0.62, -R * 0.3); c.closePath();
    c.fillStyle = "#ffd75e"; c.fill(); c.lineWidth = Math.max(1.6, R * 0.11); c.strokeStyle = "#43281a"; c.stroke(); c.beginPath(); c.moveTo(-R * 0.62, R * 0.12); c.quadraticCurveTo(0, R * 0.26, R * 0.66, R * 0.12); c.lineWidth = Math.max(2, R * 0.16); c.strokeStyle = "#fff"; c.stroke(); c.restore();
  }
  function ragR(tw) { return Math.max(16, tw * 0.23); }
  // 걸레 단추 자리: 접시 바로 위가 먼저, 요리 동그라미나 물컵에 걸리면 옆으로 비켜요
  function layRags(rt, tw, plate, blocks) {
    if (seenRt !== rt) { seen = {}; seenRt = rt; rag = null; foam = []; } var R = ragR(tw), old = rags, lim = Math.max(1, RULE.wipe.show - icons.length); rags = [];
    Object.keys(seen).forEach(function (i) { if (!rt.dirtySeats[i]) delete seen[i]; });
    Object.keys(rt.dirtySeats).forEach(function (i) { if (seen[i] == null) seen[i] = rt.t; });
    Object.keys(rt.dirtySeats).sort(function (a, b) { return seen[a] - seen[b]; }).forEach(function (i) {
      if (rag && rag.i === i) { rags.push(rag); return; } if (rt.t - seen[i] < RULE.wipe.after || !wipable(rt, i)) return; var was = old.filter(function (q) { return q.i === i; })[0];
      if (!was && Math.max(rags.length, old.length) >= lim) return;      // 떠 있던 걸레는 그대로 두고, 새로 뜨는 것만 줄여요
      var p = plate(+i), best = null, bs = 1e9;
      [[0, -1.05], [0.9, -0.7], [-0.9, -0.7], [1.2, 0.2], [-1.2, 0.2], [0, 1.2], [0, -2.3], [1.9, -1.4], [-1.9, -1.4]].forEach(function (o, n) {
        var x = p.x + o[0] * R, y = under(x, p.y + o[1] * R, R), s = n * 2; blocks.concat(rags).forEach(function (b) { var bx = b.x != null ? b.x : Math.max(b.x0, Math.min(b.x1, x)), by = b.x != null ? b.y : Math.max(b.y0, Math.min(b.y1, y)), over = (b.r || 0) + R + 3 - Math.hypot(x - bx, y - by); if (over > 0) s += 12 + over * 2; });
        if (was && was.n === n) s -= 6; if (s < bs) { bs = s; best = { i: i, n: n, x: x, y: y, r: R, k: was ? was.k : 0, px: p.x, py: p.y }; }
      }); rags.push(best);
    });
    if (rag && !rt.dirtySeats[rag.i]) { rag = null; foam = []; }
  }
  function drawRags(c, rt, tw, t, plate) {
    var R = ragR(tw), wait = rt.walkers.some(function (w) { return w.holdTo > rt.t; });
    Object.keys(rt.shine || {}).forEach(function (i) { var p = plate(+i); [0, 1, 2].forEach(function (n) { var k = (t * 0.7 + n / 3) % 1, z = Math.sin(k * Math.PI) * Math.max(5, tw * 0.085); if (z > 1) spark(c, p.x + [-0.2, 0.2, 0.02][n] * tw, p.y - [0.02, 0.08, 0.2][n] * tw, z); }); });
    if (rags.length) once("wipe", "다 먹은 자리예요. 걸레를 쓱쓱 문지르면 다음 손님이 더 빨리 앉아요");
    rags.forEach(function (q) {
      var on = q === rag, x = on ? q.fx : q.x, y = on ? q.fy - R * 0.2 : q.y, z = wait && !on ? 1 + 0.07 * Math.sin(t * 7) : 1;
      if (on) { c.save(); foam.forEach(function (f) { f.t += 0.02; c.globalAlpha = Math.max(0, 0.9 - f.t); c.beginPath(); c.arc(f.x, f.y - f.t * 6, f.r, 0, 7); c.fillStyle = "#fff"; c.fill(); c.lineWidth = 1.4; c.strokeStyle = "#8fc9e8"; c.stroke(); }); c.restore(); foam = foam.filter(function (f) { return f.t < 0.9; }); }
      c.save(); c.translate(on ? q.x : x, on ? q.y : y); c.scale(z, z); c.globalAlpha = on ? 0.45 : 1; c.beginPath(); c.arc(0, 0, R, 0, 7); c.fillStyle = "#1d8f7d"; c.fill(); c.lineWidth = 2.6; c.strokeStyle = "#fff"; c.stroke(); c.beginPath(); c.arc(0, 0, R + 1.8, 0, 7); c.lineWidth = 1.5; c.strokeStyle = "#43281a"; c.stroke(); c.globalAlpha = 1;
      if (q.k > 0) { c.beginPath(); c.arc(0, 0, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, q.k)); c.lineWidth = 5; c.strokeStyle = "#ffe066"; c.stroke(); }
      if (!on) cloth(c, R, 0); c.restore();
      if (on) { c.save(); c.translate(x, y); cloth(c, R * 1.45, 0.06 * Math.sin(q.k * 30)); c.restore(); }
    });
  }
  function scrub(rt, dk) {      // 닦은 만큼 더하기. 다 닦으면 끝
    rag.k += dk; var n = Math.floor(rag.k * 4); if (n !== rag.n4) { rag.n4 = n; GB.sfx.play("scrub", 0.6); } if (rag.k < 1) return;
    var i = rag.i, st = GB.shopApi.seat(i); rags = rags.filter(function (q) { return q !== rag; }); rag = null; foam = []; wiped(rt, i, st);
  }
  function grab(x, y, rt) {      // 걸레를 잡았나. 연기와 물컵이 먼저예요
    if (rt.phase !== "open" || pick(x, y)) return false; var best = null, bd = 1e9;
    rags.forEach(function (q) { var d = Math.min(Math.hypot(x - q.x, y - q.y), Math.hypot(x - q.px, y - q.py) + 8); if (d < Math.max(27, q.r + 8) && d < bd) { bd = d; best = q; } });
    if (!best || !rt.dirtySeats[best.i]) return false; rag = best; rag.fx = x; rag.fy = y; rag.go = 0; return true;
  }
  function rub(x, y, rt) {
    if (!rag) return; var d = Math.hypot(x - rag.fx, y - rag.fy), far = Math.hypot(x - rag.x, y - rag.y) > Math.max(80, rag.r * 4); rag.fx = x; rag.fy = y; rag.go += d; if (far || !rt.dirtySeats[rag.i]) return;
    if (d > 2) foam.push({ x: x + (Math.random() - 0.5) * rag.r, y: y + rag.r * (0.4 + Math.random() * 0.5), r: 2 + Math.random() * 3.5, t: 0 }); if (foam.length > 26) foam.shift();
    scrub(rt, Math.min(0.3, d / (rag.r * 2 * RULE.wipe.rub)));
  }
  function drop(rt) { if (rag && rag.go < 8 && rt.dirtySeats[rag.i]) scrub(rt, 1 / RULE.wipe.taps + 0.001); rag = null; foam = []; }      // 문지르지 않고 톡 눌렀으면 한 번에 3분의 1

  function draw(c, rt, cell, tw, t, skip) {
    icons = []; var R = Math.max(16, tw * 0.25);
    rt.guests.forEach(function (g) { if (!thirsty(g)) return; var p = cell(g.gx, g.gy), x = p.x + tw * 0.46, y = under(x, p.y - tw * 1.0, R); badge(c, x, y, R, "#3f8fd0", t + g.uid); c.beginPath(); c.moveTo(-R * 0.42, -R * 0.5); c.lineTo(R * 0.42, -R * 0.5); c.lineTo(R * 0.3, R * 0.55); c.lineTo(-R * 0.3, R * 0.55); c.closePath(); c.fillStyle = "#fff"; c.fill(); c.beginPath(); c.moveTo(-R * 0.3, -R * 0.12); c.lineTo(R * 0.3, -R * 0.12); c.lineTo(R * 0.22, R * 0.45); c.lineTo(-R * 0.22, R * 0.45); c.closePath(); c.fillStyle = "#7cc8f5"; c.fill(); c.restore(); icons.push({ x: x, y: y, r: R, g: g }); once("water", "기다리다 지친 손님이에요. 물컵을 톡 누르면 물을 따라 줘요"); });
    rt.workers.forEach(function (wk) {
      if (wk === skip) return; var p = cell(wk.gx, wk.gy);
      if (smoking(wk)) { smoke(c, p.x + tw * 0.42, p.y - tw * 0.55, tw, t); var x = p.x + tw * 0.42, y = under(x, p.y - tw * 1.35, R * 1.1); badge(c, x, y, R * 1.1, "#e0572f", t); c.fillStyle = "#fff"; c.font = GB.font(R * 1.5, 400, true); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("!", 0, R * 0.08); c.restore(); icons.push({ x: x, y: y, r: R * 1.1, wk: wk }); }
      else if (GB.crew.tired(wk.key)) zzz(c, p.x + tw * 0.28, p.y - tw * 1.15, tw, t);
    });
  }
  function pick(x, y) {
    var best = null, bd = 1e9; icons.forEach(function (i) { var d = Math.hypot(x - i.x, y - i.y), lim = Math.max(27, i.r + 9), up = i.wk && x > i.x - lim && x < i.x + lim && y > i.y && y < i.y + i.r * 3.6 ? 0 : d; if (Math.min(d, up) < lim && d - (i.wk ? 6 : 0) < bd) { bd = d - (i.wk ? 6 : 0); best = i; } });
    return best;
  }
  function tap(x, y, rt) {
    var best = pick(x, y);
    return !!best && (best.wk ? save(best.wk, rt) : pour(best.g));
  }
  function review(race) { return { terran: "끝이 조금 탔어요. 맛은 괜찮았는데 아쉬워요.", krag: "탄 맛이 나는군. 다음엔 불을 좀 봐!", lumina: "그을린 향이 조금 났어요." }[race]; }

  // ── 알려 주기
  function prepNote() { var L = GB.crew.working().filter(function (k) { return fat(k) >= RULE.from; }); return L.length ? GB.ui.el("div", { class: "boss-note warn" }, [GB.ui.el("div", { class: "who", text: "지친 사람" }), GB.ui.el("div", { text: L.map(function (k) { return GB.data.STAFF[k].name + " " + fat(k); }).join(", ") + ". 가끔 요리를 태우거나 손이 삐끗할 수 있어요." })]) : null; }
  function report(T) {
    var a = [], out = []; if (T.burnt) a.push("태운 요리가 " + T.burnt + "접시"); if (T.slips) a.push("주인님이 졸다가 삐끗한 요리가 " + T.slips + "접시"); if (a.length) out.push("오늘 " + a.join(", ") + " 있었어요." + (T.burntTired || T.slips ? " 다들 지쳐서 그래요. 낮에 원정을 쉬면 피로가 40 줄어요." : " 다음엔 불을 더 잘 볼게요."));
    var h = []; if (T.saved) h.push("탈 뻔한 요리를 " + T.saved + "번 구해"); if (T.wiped) h.push("자리를 " + T.wiped + "번 닦아"); if (h.length) out.push("주인님이 " + h.join(" 주시고 ") + " 주셔서 " + (T.saved ? "다행이었어요." : "손님이 금방 앉았어요.")); return out.join(" ") || null;
  }

  return { _icons: function () { return icons; }, under: under, RULE: RULE, fat: fat, slipChance: slipChance, burnChance: burnChance, smokeChance: smokeChance, plan: plan, slip: slip, dozeTick: dozeTick, dozeDraw: dozeDraw, DOZE: DOZE, chipDraw: chipDraw, chipHit: chipHit,
           cookStart: cookStart, cookTick: cookTick, cookEnd: cookEnd, smoking: smoking, save: save, thirsty: thirsty, pour: pour, wipable: wipable, wiped: wiped, hold: hold, sit: sit, quick: quick, cleanTip: cleanTip, layRags: layRags, drawRags: drawRags, grab: grab, rub: rub, drop: drop, _rags: function () { return rags; }, draw: draw, tap: tap, review: review, prepNote: prepNote, report: report };
})();
