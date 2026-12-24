/* 저녁 시험판 (?eve=1) — 지치면 가끔 나는 실수
   - 직접 조리: 조작을 잘했어도 가끔 졸다가 삐끗해요. 주인님(플레이어) 피로가 따로 없어서 하루를 같이 보내는 지점장 피로를 같이 써요. 한 접시에 많아야 한 번, 삐끗하면 ★3은 못 받지만 그것 때문에 ★1이 되지는 않아요
   - 직원(지점장 포함)이 만드는 요리: 가끔 태워요. ★이 하나 내려가요 (손에 익은 요리는 ★2 아래로 안 내려가요)
   - 태우기 전에 연기가 먼저 나요(burn.on). 그 사이에 구하면(save) 안 타요. 지금은 주문표를 눌러 넘겨받는 것만 되고, 나중에 '톡 눌러 구하기'를 붙일 자리예요
   값은 모두 우리가 정한 것: RULE 한 곳. 본편은 이 파일을 불러오지 않아요 (모든 자리에서 GB.eve 가 있을 때만) */
GB.eve = (function () {
  var RULE = { from: 40, slip: [0.10, 0.25], burn: [0.07, 0.18], burnBase: 0.03, smokeAt: 0.68 };      // 피로 40에서 100까지 고르게 늘어요
  var FREE = { fill: 1, lid: 1, simmer: 1, dish: 1, nori: 1, serve: 1, collect: 1 };                      // 재료를 옮기기만 하는 동작에서는 안 삐끗해요
  function S() { return GB.state.get(); }
  function fat(k) { return GB.crew.cond(k).fat; }
  function ramp(f, r) { return f < RULE.from ? 0 : r[0] + (r[1] - r[0]) * Math.min(1, (f - RULE.from) / (100 - RULE.from)); }
  function slipChance() { return ramp(fat("owner"), RULE.slip); }
  function burnChance(k) { return Math.max(RULE.burnBase, ramp(fat(k), RULE.burn)); }
  function demo(k) { var d = S().eveDemo; if (!d || !d[k]) return false; d[k] = 0; return true; }           // 고른 저녁의 첫 번에는 꼭 보여 줘요
  function add(k) { var T = S().today; T[k] = (T[k] || 0) + 1; }

  // ── 직접 조리: 삐끗할 동작을 미리 정해 둬요
  function plan(steps) {
    var ok = steps.map(function (q, i) { return FREE[q.kind] ? -1 : i; }).filter(function (i) { return i >= 0; });
    if (!ok.length || fat("owner") < RULE.from) return -1; var d = demo("slip"); return d || Math.random() < slipChance() ? ok[Math.floor(Math.random() * ok.length)] : -1;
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

  // ── 맡긴 요리: 만들기 시작할 때 탈지 정해 둬요
  function cookStart(wk, list) { var d = fat(wk.key) >= RULE.from && demo("burn"), p = burnChance(wk.key), hit = list.filter(function (t, i) { return d && !i || Math.random() < p; }); wk.burn = hit.length ? { list: hit, on: false, saved: false } : null; }
  function cookTick(wk, p) { if (wk.burn && !wk.burn.on && p >= RULE.smokeAt) { wk.burn.on = true; GB.sfx.play("sizzle", 0.5); } }
  function smoking(wk) { return !!(wk.cooking && wk.burn && wk.burn.on && !wk.burn.saved); }
  function save(wk) { if (!smoking(wk)) return false; wk.burn.saved = true; add("saved"); return true; }           // 나중에 붙일 '톡 눌러 구하기'
  function cookEnd(wk, t, rt) {
    var b = wk.burn; if (!b || b.saved || b.list.indexOf(t) < 0) return; var was = t.stars; t.stars = Math.max(GB.state.familiar(t.dish.id) ? 2 : 1, t.stars - 1); t.burnt = true; add("burnt"); if (fat(wk.key) >= RULE.from) add("burntTired");
    GB.sfx.play("miss"); rt.floats.push({ gx: wk.gx, gy: wk.gy, text: "앗, 조금 탔어요!", color: "#ffd2b0", t: 2.2 });
    GB.ui.toast(GB.ui.josa(wk.info.name, "이/가") + (fat(wk.key) >= RULE.from ? " 지쳐서 " : " 깜빡해서 ") + GB.ui.josa(t.dish.name, "을/를") + " 조금 태웠어요" + (was !== t.stars ? " (★" + was + " → ★" + t.stars + ")" : ""), 1900);
  }
  function smoke(c, x, y, tw, t) { c.save(); for (var i = 0; i < 7; i++) { var k = (t * 0.55 + i / 7) % 1; c.globalAlpha = 0.85 * (1 - k); c.fillStyle = i % 2 ? "#3f363e" : "#6b5f66"; c.beginPath(); c.arc(x + Math.sin(i * 2 + t * 2) * tw * 0.14, y - k * tw * 1.3, tw * (0.1 + k * 0.2), 0, 7); c.fill(); } c.restore(); }
  function zzz(c, x, y, tw, t) { c.save(); c.textAlign = "center"; c.lineJoin = "round"; for (var i = 0; i < 2; i++) { var k = (t * 0.45 + i * 0.5) % 1; c.globalAlpha = Math.min(1, (1 - k) * 2); c.font = GB.font(Math.max(13, tw * (0.2 + k * 0.12)), 700); c.lineWidth = 3.5; c.strokeStyle = "rgba(30,20,50,.9)"; c.fillStyle = "#d9c6ff"; var X = x + k * tw * 0.35, Y = y - k * tw * 0.5; c.strokeText("z", X, Y); c.fillText("z", X, Y); } c.restore(); }
  function drawWorker(c, wk, at, tw, t) { if (smoking(wk)) smoke(c, at.x + tw * 0.42, at.y - tw * 0.55, tw, t); else if (GB.crew.tired(wk.key)) zzz(c, at.x + tw * 0.28, at.y - tw * 1.15, tw, t); }
  function review(race) { return { terran: "끝이 조금 탔어요. 맛은 괜찮았는데 아쉬워요.", krag: "탄 맛이 나는군. 다음엔 불을 좀 봐!", lumina: "그을린 향이 조금 났어요." }[race]; }

  // ── 알려 주기
  function prepNote() { var L = GB.crew.working().filter(function (k) { return fat(k) >= RULE.from; }); return L.length ? GB.ui.el("div", { class: "boss-note warn" }, [GB.ui.el("div", { class: "who", text: "지친 사람" }), GB.ui.el("div", { text: L.map(function (k) { return GB.data.STAFF[k].name + " " + fat(k); }).join(", ") + ". 가끔 요리를 태우거나 손이 삐끗할 수 있어요." })]) : null; }
  function report(T) { var a = []; if (T.burnt) a.push("태운 요리가 " + T.burnt + "접시"); if (T.slips) a.push("주인님이 졸다가 삐끗한 요리가 " + T.slips + "접시"); return a.length ? "오늘 " + a.join(", ") + " 있었어요." + (T.burntTired || T.slips ? " 다들 지쳐서 그래요. 낮에 원정을 쉬면 피로가 40 줄어요." : " 다음엔 불을 더 잘 볼게요.") : null; }

  // ── 시작 고르기
  function choose(cont) {
    var ui = GB.ui, real = null, b; try { real = JSON.parse(localStorage.getItem("galaxyBowl.save.v0")); } catch (e) {}
    function at(f) { return function () { b.close(); GB.state.startAt(9); var s = S(); GB.crew.team().forEach(function (k) { GB.crew.cond(k).fat = f; }); if (f >= RULE.from) s.eveDemo = { slip: 1, burn: 1 }; GB.state.save(); GB.state.snapWeek(); GB.go("shop"); }; }
    function copy() { b.close(); try { localStorage.setItem(GB.config.saveKey, JSON.stringify(real)); var w = localStorage.getItem("galaxyBowl.week.v0"); if (w) localStorage.setItem(GB.config.weekKey, w); else localStorage.removeItem(GB.config.weekKey); } catch (e) {} cont(); }
    b = ui.balloon({ title: "얼마나 지친 저녁을 해 볼까요?", buttons: [], content: ui.el("div", { class: "b-col" }, [ui.el("div", { class: "b-scroll" }, [
      ui.choice("🥱", "조금 지친 저녁 (피로 55)", "첫 직접 조리와 첫 맡긴 요리에서 꼭 한 번씩 보여 드려요", at(55)),
      ui.choice("😪", "아주 지친 저녁 (피로 90)", "실수가 더 자주 나요. 여기도 첫 번에는 꼭 한 번씩 나와요", at(90)),
      ui.choice("🙂", "쌩쌩한 저녁 (피로 0)", "견주어 보는 판이에요. 삐끗하지 않아요", at(0)),
      real && real.day ? ui.choice("📒", "내 게임 베껴서 (" + real.day + "일차)", "원래 저장은 그대로예요", copy) : null].filter(Boolean))]) });
  }
  return { RULE: RULE, name: "저녁 시험판", fat: fat, slipChance: slipChance, burnChance: burnChance, plan: plan, slip: slip, dozeTick: dozeTick, dozeDraw: dozeDraw, DOZE: DOZE, chipDraw: chipDraw, chipHit: chipHit,
           cookStart: cookStart, cookTick: cookTick, cookEnd: cookEnd, smoking: smoking, save: save, drawWorker: drawWorker, review: review, prepNote: prepNote, report: report, choose: choose };
})();
