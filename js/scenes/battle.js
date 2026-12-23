/* 칸 위 전투 화면 — 규칙 계산은 js/battle/rules.js, 여기는 보여 주기와 누르기만
   - 세로 화면 6×8, 가로 화면 8×6 (같은 판을 눕혀 보여 줌)
   - 칸 두 번 누르기로 이동, 적을 먼저 눌러도 돼요(앞·옆·뒤 칸과 명중률이 뜸). 끌기·되돌리기 없음
   - 규칙이 한 번에 계산한 '일어난 일' 목록을 하나씩 움직임으로 보여 줘요
   GB.go("battle", { practice:true }) 연습 / { room:방, party, onEnd } 는 원정(hunt.js)에서 */
GB.scenes.battle = (function () {
  var R = GB.rules, BD = GB.bdata, b = null, g = { cs: 50, ox: 0, oy: 0, cols: 6, rows: 8 }, dom = {};
  var DIRNAME = { front: "앞", side: "옆", back: "뒤" }, DIRCOL = { front: "#ffffff", side: "#ffd95a", back: "#ff6f80" };
  var EMO = { rat: "🐭", shroom: "🍄", snail: "🐌", toad: "🐸", crab: "🦀", dillo: "🥔", pepper: "🌶", rabbit: "🐰" }, FACE = { owner: "지", nari: "나", rock: "바", ciel: "시" }, FCOL = { owner: "#f39a4c", nari: "#ff9a5c", rock: "#8d9a8a", ciel: "#5cb8e8" };

  // ── 좌표 (가로 화면은 판을 눕혀 우리 편이 왼쪽) ─────────
  function portrait() { return GB.layout.mode() === "portrait"; }
  function toView(x, y) { return portrait() ? { c: x, r: y } : { c: R.H - 1 - y, r: x }; }
  function fromView(c, r) { return portrait() ? { x: c, y: r } : { x: r, y: R.H - 1 - c }; }
  function vdir(fx, fy) { return portrait() ? { x: fx, y: fy } : { x: -fy, y: fx }; }
  function xy(x, y) { var v = toView(x, y); return { x: g.ox + (v.c + 0.5) * g.cs, y: g.oy + (v.r + 0.5) * g.cs }; }
  function pref(k, d) { var v = GB.layout.settings()[k]; return v == null ? d : v; }
  function setPref(k, v) { GB.layout.settings()[k] = v; GB.layout.saveSettings(); }
  function starText(n) { return "★".repeat(n); }
  function ingName(id) { return GB.data.ING[id].name; }

  // ── 보이는 상태 (규칙 상태는 먼저 끝나 있고, 화면은 뒤따라감) ──
  function syncView() {
    b.S.units.forEach(function (u) {
      var v = b.V[u.uid] = b.V[u.uid] || { alpha: 1, flash: 0, shake: 0, lx: 0, ly: 0 };
      v.x = u.x; v.y = u.y; v.hp = u.hp; v.fx = u.fx; v.fy = u.fy; if (u.hp <= 0 && !v.dying) v.alpha = 0;
      v.sleep = u.sleep > 0 || u.dozing; v.veil = u.veil; v.guard = u.guard < 1; v.over = u.over; v.taunt = !!u.taunt; v.buff = u.buff > 0 || u.pot.atkT > 0 || u.pot.defT > 0 || u.pot.hit > 0; v.curl = u.roll ? 1 : 0; v.dizzy = !!u.dizzy; v.slow = u.slowT > 0;
    });
    b.cover = JSON.parse(JSON.stringify(b.S.cover)); b.fog = Object.assign({}, b.S.fog); b.shiny = Object.assign({}, b.S.shiny);
  }
  function refresh() {               // 예고와 위험 칸 다시 계산
    if (!b.S.over) R.applyFaces(b.S);
    syncView();
    b.intents = b.S.over ? [] : R.intents(b.S);
    b.danger = pref("btDanger", false) ? R.danger(b.S) : null;
    hud(); scene.panel(); card();
    GB.stage.requestDraw();
  }

  // ── 일어난 일 차례로 보여 주기 ─────────────
  function play(evs, done) { b.queue = b.queue.concat(evs); b.after = done; b.busy = true; b.pend = null; b.hyp = null; card(); }
  var CAST = { taunt: 1, cheer: 1, heal: 1, bite: 1, cleanse: 1, veil: 1, sauce: 1, cover: 1, brace: 1, fullcourse: 1 };      // 두 팔을 드는 기술
  function dur(e) {
    switch (e.t) {
      case "move": return 0.11 * e.path.length + 0.04;
      case "hit": return e.over ? 0.5 : 0.52;
      case "ko": return 0.45; case "phase": return 0.62; case "spore": return 0.5; case "fog": return 0.4; case "skill": return CAST[e.id] ? 0.46 : 0.32;
      case "heal": return 0.42; case "text": return 0.18; case "aware": return 0.5; case "crate": return 0.42; case "gather": return 0.4; case "item": return 0.42; case "flee": return 0.5; case "curl": return 0.4; case "crash": return 0.5; case "wall": case "bait": return 0.3; case "push": return 0.14; case "sleep": return 0.35; case "over": return 0.7;
      default: return 0.04;
    }
  }
  function rate() {
    var r = pref("btSpeed", 1), fx = pref("btFx", "all");
    if (b.enemy && b.held) r = Math.max(r, 4);
    if (fx === "off" || (fx === "mine" && b.enemy)) r *= 2.5;
    return r;
  }
  function pop(uid, text, color, big, dy) { var v = b.V[uid]; if (!v) return; b.floats.push({ x: v.x, y: v.y, text: text, c: color || "#fff", t: 0, big: big, dy: dy || 0 }); }
  function logLine(t) { b.log.push(t); if (dom.log) dom.log.textContent = t; }
  function nm(uid) { var u = R.get(b.S, uid); return u ? u.name : ""; }
  var HSND = { slash: "slash", blunt: "thud", fire: "fire", ice: "ice", mon: "thud" };

  function begin(e) {
    var v = e.u && b.V[e.u], J = GB.ui.josa;
    switch (e.t) {
      case "move": e.sx = v.x; e.sy = v.y; e.n = 0; break;
      case "phase": b.enemy = e.side === 1; b.banner = { text: e.side ? "몬스터 차례" : e.turn + "번째 차례", c: e.side ? "#ff8f9c" : "#ffd59e", t: 0 }; GB.sfx.play(e.side ? "foe" : "good"); hud(); break;
      case "aware": b.S.units.forEach(function (u) { if (u.side && u.hp > 0) pop(u.uid, "!", "#ffe08a", true); }); GB.sfx.play("foe"); logLine("몬스터들이 알아챘어요!"); break;
      case "face": v.fx = e.fx; v.fy = e.fy; break;
      case "skill": pop(e.u, BD.SKILL[e.id].icon + " " + BD.SKILL[e.id].name, "#ffe08a"); GB.sfx.play({ taunt: "shout", cheer: "cheer", heal: "heal", bite: "heal", cleanse: "heal", veil: "heal", sauce: "cheer" }[e.id] || "swish"); logLine(J(nm(e.u), "이/가") + " " + J(BD.SKILL[e.id].name, "을/를") + " 썼어요"); break;
      case "text": pop(e.uid, e.text, e.c); break;
      case "heal": v.hp = e.hp; pop(e.u, "+" + e.n, "#9df5b5", true); logLine(nm(e.u) + " 체력 +" + e.n); break;
      case "push": e.sx = v.x; e.sy = v.y; break;
      case "spore": b.puffs.push({ x: e.x, y: e.y, t: 0, c: "#d9a6f2", r: 1.5 }); GB.sfx.play("spore"); break;
      case "sleep": v.sleep = true; pop(e.u, "💤 잠들었어요", "#e6c8ff"); logLine(J(nm(e.u), "이/가") + " 포자에 잠들었어요"); break;
      case "fog": e.cells.forEach(function (c) { b.fog[R.key(c.x, c.y)] = 2; }); GB.sfx.play("steam"); break;
      case "gather": GB.sfx.play("pop"); pop(e.u, ingName(e.id) + " +" + (e.n || 1), "#c4f5d3", true); logLine(J(ingName(e.id), "을/를") + " 땄어요"); break;
      case "item": pop(e.u, BD.ITEM[e.id].name, "#c4f5d3", true); GB.sfx.play(BD.ITEM[e.id].smoke ? "steam" : BD.ITEM[e.id].wall ? "place" : "heal"); logLine(J(nm(e.u), "이/가") + " " + J(BD.ITEM[e.id].name, "을/를") + " 썼어요"); break;
      case "wall": b.cover[R.key(e.x, e.y)] = { kind: "half", id: e.id, hp: 30 }; break;
      case "unwall": delete b.cover[e.k]; break;
      case "bait": b.puffs.push({ x: e.x, y: e.y, t: 0, c: "#ffcf9a", r: 0.8 }); break;
      case "curl": v.curl = 1; pop(e.u, "몸을 말았어요!", "#ffb86b", true); GB.sfx.play("foe"); logLine(J(nm(e.u), "이/가") + " 몸을 말았어요. 다음 차례에 그 줄로 굴러요"); break;
      case "crash": v.curl = 0; v.dizzy = true; b.quake = 0.2; pop(e.u, "쿵! 어지러워요", "#ffe08a", true); GB.sfx.play("thud"); logLine(J(nm(e.u), "이/가") + " 부딪혀서 어지러워해요"); break;
      case "flee": pop(e.u, "달아났어요!", "#e8ecff", true); GB.sfx.play("whiff"); logLine(J(nm(e.u), "이/가") + " 달아났어요"); break;
      case "ko": break;
      case "hit": case "crate":
        var a = b.V[e.a || e.u]; a.fx = e.fx; a.fy = e.fy; e.done = false; if (e.gun) GB.sfx.play("shot"); break;
      case "over": GB.sfx.play(e.how === "win" ? "win" : e.how === "smoke" ? "steam" : "lose"); b.banner = { text: e.how === "win" ? "이겼어요!" : e.how === "smoke" ? "연기 속으로!" : "모두 쓰러졌어요…", c: e.how === "win" ? "#ffe08a" : "#c9d3ff", t: 0 }; break;
    }
  }
  function J2(w, p) { return GB.ui.josa(w, p); }
  function impact(e) {
    e.done = true;
    if (e.t === "crate") {
      GB.sfx.play("crack"); b.puffs.push({ x: e.x, y: e.y, t: 0, c: "#cdac77", r: 0.8 });
      var k = R.key(e.x, e.y); if (e.broke) delete b.cover[k]; else if (b.cover[k]) b.cover[k].hp = e.hp;
      b.floats.push({ x: e.x, y: e.y, text: J2(BD.COVER[e.id], "이/가") + (e.broke ? " 부서졌어요" : " " + e.hp + "/30"), c: "#ffe2b0", t: 0 }); logLine(J2(BD.COVER[e.id], "이/가") + (e.broke ? " 부서졌어요" : " 금이 갔어요 (" + e.hp + "/30)")); return;
    }
    var v = b.V[e.u], J = GB.ui.josa, a = nm(e.a), t = nm(e.u);
    if (e.kind === "veil") { pop(e.u, "빛 장막이 막음", "#fff2b0"); v.veil = 0; GB.sfx.play("ice"); logLine("빛 장막이 " + a + "의 공격을 막았어요"); return; }
    v.hp = e.hp; if (e.woke) v.sleep = false;
    if (e.kind !== "graze" && b.V[e.u] !== b.V[e.a]) v.act = { k: "h", p: 0, from: e };
    v.flash = 1; v.shake = e.kind === "graze" ? 0.4 : e.kind === "crit" ? 1.5 : 1;
    var way = e.dir === "front" ? "" : DIRNAME[e.dir] + "! ";
    pop(e.u, e.kind === "graze" ? "스침 " + e.dmg : (e.kind === "crit" ? "치명타 " : way) + e.dmg, e.kind === "graze" ? "#e8ecff" : e.kind === "crit" ? "#ff8f6b" : e.dir === "back" ? "#ff9aa6" : "#ffe08a", e.kind !== "graze");
    if (e.weak && e.kind !== "graze") pop(e.u, "약점!", "#ffb86b", false, -0.45);
    GB.sfx.play(e.kind === "graze" ? "whiff" : e.kind === "crit" ? "bighit" : HSND[e.el] || "thud");
    if (e.kind === "crit") { b.stop = 0.08; b.quake = 0.25; if (navigator.vibrate) navigator.vibrate(18); }
    b.puffs.push({ x: v.x, y: v.y, t: 0, c: { fire: "#ffb04a", ice: "#bfeaff", slash: "#fff6c9", blunt: "#ffd9a0" }[e.el] || "#ffc2ca", r: 0.7, spark: true });
    logLine(J(a, "이/가") + " " + t + (e.dir === "front" ? "" : " " + DIRNAME[e.dir] + "에서") + (e.kind === "graze" ? " 스쳐서 " : e.kind === "crit" ? " 치명타 " : " ") + e.dmg);
  }
  function stepAnim(e, p) {
    var v = e.u && b.V[e.u];
    if (v) {                        // 움직임 그림(js/sprites.js)에 지금 하는 동작을 알려 줘요
      if (e.t === "move") v.act = { k: "m", p: (p * e.path.length * 0.55) % 1 };
      else if (e.t === "skill" && CAST[e.id]) v.act = { k: "t", p: p };
      else if (e.t === "spore" || e.t === "curl") v.act = { k: e.t, p: p };
      else if (e.t === "ko") v.act = { k: "h", p: p * 0.7 };
      else if (e.t === "crash") v.act = null;
    }
    if (e.t === "hit" || e.t === "crate") {
      var who = b.V[e.a || e.u], U = R.get(b.S, e.a || e.u); who.act = { k: "a", p: p, gun: U && U.side || !!e.gun || e.skill !== "tray" && R.weaponSpec(U).rng > 1 && !e.skill };
      if (v && v.act && v.act.from === e) v.act.p = Math.max(0, (p - 0.32) / 0.68);
    }
    if (e.t === "move") {
      var n = e.path.length, q = Math.min(n, p * n), i = Math.min(n - 1, Math.floor(q)), f = q - i, fr = i ? e.path[i - 1] : { x: e.sx, y: e.sy }, to = e.path[i];
      v.x = fr.x + (to.x - fr.x) * Math.min(1, f); v.y = fr.y + (to.y - fr.y) * Math.min(1, f); v.hop = Math.abs(Math.sin(q * Math.PI)) * 0.08;
      if (e.roll) { v.hop = 0; v.curl = 2; }
      if (!e.hold && (to.x !== fr.x || to.y !== fr.y)) { v.fx = to.x - fr.x; v.fy = to.y - fr.y; }
      if (i + 1 > e.n) { e.n = i + 1; GB.sfx.play("step"); }
    } else if (e.t === "push") { v.x = e.sx + (e.x - e.sx) * p; v.y = e.sy + (e.y - e.sy) * p; }
    else if (e.t === "hit" || e.t === "crate") {
      var a = b.V[e.a || e.u], L = e.gun ? -0.07 : 0.34, k = p < 0.3 ? p / 0.3 : Math.max(0, 1 - (p - 0.3) / 0.35);
      a.lx = e.fx * L * k; a.ly = e.fy * L * k;
      if (p >= 0.32 && !e.done) impact(e);
      if (e.t === "hit" && e.gun && p < 0.34) b.shotFx = { a: { x: a.x, y: a.y }, b: { x: v.x, y: v.y }, p: p / 0.34, el: e.el }; else b.shotFx = null;
    } else if (e.t === "flee") { v.dying = true; v.alpha = 1 - p; v.hop = Math.abs(Math.sin(p * 9)) * 0.25; }
    else if (e.t === "ko") { v.dying = true; v.alpha = 1 - p; v.sink = p * 0.15; }
  }
  function finishAnim(e) {
    var v = e.u && b.V[e.u], J = GB.ui.josa;
    if (v) v.act = null; if (e.a && b.V[e.a]) b.V[e.a].act = null;
    if (e.t === "move") { var l = e.path[e.path.length - 1]; if (l) { v.x = l.x; v.y = l.y; } v.fx = e.fx; v.fy = e.fy; v.hop = 0; if (e.roll) v.curl = 0; }
    if (e.t === "flee") { v.alpha = 0; v.dying = false; }
    if (e.t === "push") { v.x = e.x; v.y = e.y; }
    if (e.t === "hit" || e.t === "crate") { if (!e.done) impact(e); var a = b.V[e.a || e.u]; a.lx = a.ly = 0; b.shotFx = null; }
    if (e.t === "ko") {
      v.alpha = 0; v.dying = false;
      if (e.loot) {
        GB.sfx.play(e.clean ? "perfect" : "ko");
        if (e.clean) pop(e.u, "깔끔한 한 방!", "#ffe08a", true, -0.5);
        e.loot.forEach(function (l, i) { pop(e.u, ingName(l.id) + (l.n > 1 ? " ×" + l.n : "") + " " + starText(e.star), "#c4f5d3", false, i * 0.4); });
        logLine(J(nm(e.u), "을/를") + " 잡았어요 · " + e.loot.map(function (l) { return ingName(l.id) + " " + l.n + "개 " + starText(e.star); }).join(", "));
      } else { GB.sfx.play("ko"); logLine(J(nm(e.u), "이/가") + " 기절했어요. 이 방이 끝나면 일어나요"); pop(e.u, "기절", "#ffc2ca", true); }
    }
  }

  function idle() {                  // 보여 줄 게 끝났을 때
    b.busy = false; b.enemy = false; b.held = false;
    if (b.S.over) { syncView(); if (!b.ended) { b.ended = true; ending(); } return; }
    var f = b.after; b.after = null;
    if (f) f();
    if (b.busy) return;
    if (b.auto) { autoStep(); return; }
    var u = b.sel && R.get(b.S, b.sel);
    if (!u || u.hp <= 0 || u.ap <= 0 || u.sleep) select(nextUnit(), true);
    if (R.doneAll(b.S) && pref("btAutoEnd", true)) { b.wait = 0.3; }
    refresh();
  }
  function nextUnit() {
    var l = R.alive(b.S, 0), rest = l.filter(function (u) { return !u.acted && u.ap > 0 && !u.sleep; });
    if (!rest.length) rest = l.filter(function (u) { return u.ap > 0 && !u.sleep; });
    return rest[0] || l[0];
  }
  function endTurn() { if (b.busy || b.S.over) return; b.pend = null; b.mode = null; b.enemy = true; var ev = R.endTurn(b.S); play(ev, function () { b.sel = null; select(nextUnit(), true); }); hud(); scene.panel(); }
  function autoStep() {
    var st = R.aiStep(b.S);
    if (!st) { b.enemy = true; play(R.endTurn(b.S), null); return; }
    b.S.auto = true; b.S.usedAuto = true; b.sel = st.u.uid; var ev = R.aiRun(b.S, st); hud();
    play(ev.length ? ev : [{ t: "face" , u: st.u.uid, fx: st.u.fx, fy: st.u.fy }], null);
  }

  // ── 고르기와 미리보기 ─────────────────
  function sel() { return b.sel ? R.get(b.S, b.sel) : null; }
  function select(u, quiet) {
    if (!u) return;
    b.sel = u.uid; b.mode = null; b.pend = null; b.hyp = null;
    b.reach = R.reach(b.S, u, R.stepsLeft(u));
    if (!quiet) { GB.sfx.play("tap"); refresh(); }
  }
  function reachNow() { var u = sel(); b.reach = u ? R.reach(b.S, u, R.stepsLeft(u)) : {}; }
  function stand(k, u) { var c = b.reach[k]; return c && (!c.noStop || !c.d); }
  function spec() { var u = sel(); return b.mode && b.mode !== "face" && b.mode !== "finish" && b.mode !== "item" ? R.skillSpec(b.mode) : R.weaponSpec(u); }

  // 이 적을 칠 수 있는 칸들 (앞·옆·뒤, 명중률)
  function spots(u, t) {
    var out = {}, sp = spec(), best = null;
    if (u.acted || u.sleep) return { list: out, best: null };
    Object.keys(b.reach).forEach(function (k) {
      if (!stand(k) || u.ap - b.reach[k].d < 2) return;
      var p = R.un(k); if (!R.inRange(b.S, p, t, sp)) return;
      var c = R.calc(b.S, u, t, p, sp); out[k] = c;
      var s = c.ev - b.reach[k].d * 0.02 + (b.fog[k] ? -1 : 0);
      if (!best || s > best.s + 1e-6) best = { k: k, s: s };
    });
    return { list: out, best: best && best.k };
  }
  function setPend(p) { b.pend = p; GB.sfx.play("tap"); hypo(); card(); scene.panel(); GB.stage.requestDraw(); }
  function hypo() {                  // 그 칸으로 갔을 때의 몬스터 예고
    b.hyp = null; var p = b.pend, u = sel();
    if (!p || !p.k || p.kind === "foe") return;
    var S = R.clone(b.S), v = R.get(S, u.uid), q = R.un(p.k); v.x = q.x; v.y = q.y; v.face = false; b.hyp = R.intents(S);
  }
  function aim(t, k) {
    var u = sel(), sp = spots(u, t);
    if (!sp.best) return false;
    var pick = k && sp.list[k] ? k : sp.best;
    setPend({ kind: "foe", t: t.uid, spots: sp.list, k: pick, skill: b.mode && b.mode !== "finish" && b.mode !== "item" ? b.mode : null, finish: b.mode === "finish" });
    return true;
  }
  function allySpots(u, id, v) {
    var best = null;
    Object.keys(b.reach).forEach(function (k) {
      if (!stand(k) || u.ap - b.reach[k].d < 2) return;
      if (v === u && b.reach[k].d) return;
      if (R.allyOk(b.S, u, id, v, v === u ? null : R.un(k)) && (!best || b.reach[k].d < b.reach[best].d)) best = k;
    });
    return best;
  }

  // ── 물약·도구 ──
  function itemBox() {
    var ui = GB.ui, u = sel(), box, seen = {}, list = [];
    b.S.items.forEach(function (it, i) { var k = it.id + it.star; if (seen[k]) { seen[k].n++; return; } seen[k] = { it: it, i: i, n: 1 }; list.push(seen[k]); });
    box = ui.balloon({ title: "챙겨 온 것 (행동력 1)", content: ui.el("div", { class: "b-scroll" }, list.map(function (q) {
      var I = BD.ITEM[q.it.id], x = ui.el("button", { type: "button", class: "list-item who-row" }, [GB.bart.icon(q.it.id, 42), ui.el("span", { class: "grow" }, [ui.el("b", { text: I.name + " " + (I.kind === "potion" ? starText(q.it.star) : "") + (q.n > 1 ? " ×" + q.n : "") }), ui.el("div", { text: I.text })])]);
      x.addEventListener("click", function () { box.close(); startItem(q.i); }); return x;
    })), buttons: [{ label: "닫기" }] });
  }
  function startItem(i) {
    var u = sel(), I = BD.ITEM[b.S.items[i].id]; b.item = i; b.mode = "item";
    if (I.to === "ally") {          // 제일 필요한 사람부터 골라 둠. 바로 옆 동료를 누르면 바뀜
      var c = R.alive(b.S, 0).filter(function (v) { return R.itemOk(b.S, u, i, { uid: v.uid }); }).sort(function (x, y) { return I.heal ? x.hp / x.max - y.hp / y.max : (x === u ? -1 : y === u ? 1 : 0); });
      if (!c.length) { b.mode = null; GB.ui.toast(I.heal ? "나와 바로 옆 동료는 지금 필요 없어요" : "지금은 쓸 수 없어요"); refresh(); return; }
      setPend({ kind: "item", t: c[0].uid, i: i, more: c.length > 1 }); return;
    }
    if (I.to === "self") { if (!R.itemOk(b.S, u, i)) { b.mode = null; GB.ui.toast("3칸 안에 적이 없어요"); refresh(); return; } setPend({ kind: "item", i: i }); return; }
    b.cells = {}; for (var x = 0; x < R.W; x++) for (var y = 0; y < R.H; y++) if (R.itemOk(b.S, u, i, { x: x, y: y })) b.cells[R.key(x, y)] = 1;
    b.pend = null; b.hyp = null;
    if (!Object.keys(b.cells).length) { b.mode = null; GB.ui.toast("놓을 빈칸이 없어요"); } else GB.ui.toast(I.bait ? "던질 칸을 누르세요" : "세울 칸을 누르세요");
    card(); scene.panel(); GB.stage.requestDraw();
  }

  function goTo(u, k) { var p = R.un(k); return p.x === u.x && p.y === u.y ? [] : R.move(b.S, u, p.x, p.y) || []; }
  function confirm() {
    var p = b.pend, u = sel(); if (!p || b.busy || !u) return;
    var ev = [], tips = GB.state.get().tips; tips.n = (tips.n || 0) + 1; if (tips.n >= 12) tips.again = true;
    if (p.kind === "move") ev = goTo(u, p.k);
    else if (p.kind === "foe") {
      var t = R.get(b.S, p.t);
      if (pref("handMotion", false) && !p.finish && !p.mult) { b.pendT = p.t; ring(function (m) { p.mult = m; b.pend = p; confirm(); }); return; }
      ev = goTo(u, p.k).concat((p.finish ? R.finish(b.S, u, t) : R.attack(b.S, u, t, p.skill, p.mult)) || []);
    } else if (p.kind === "ally") { ev = goTo(u, p.k).concat(R.help(b.S, u, R.get(b.S, p.t), p.skill) || []); if (p.skill === "cheer") b.nextSel = p.t; }
    else if (p.kind === "self") ev = R.area(b.S, u, p.skill) || [];
    else if (p.kind === "item") ev = R.useItem(b.S, u, p.i, p.t ? { uid: p.t } : { x: p.x, y: p.y }) || [];
    else if (p.kind === "crate") ev = goTo(u, p.k).concat(R.crate(b.S, u, p.x, p.y) || []);
    b.mode = null; b.pend = null;
    play(ev, after); hud(); scene.panel();
  }
  function after() { var n = b.nextSel; b.nextSel = null; if (n) b.sel = n; reachNow(); }
  function simple(ev) { if (!ev) return; b.mode = null; b.pend = null; play(ev, after); scene.panel(); }

  // 손 동작 (설정에서 켜기): 줄어드는 원에 맞춰 누르기
  function ring(cb) { b.ring = { t: 0, cb: cb }; b.busy = true; card(); }
  function ringTap() {
    var r = b.ring; if (!r || r.t < 0.12) return;
    var d = Math.abs(r.t - 0.75), m = d < 0.07 ? 1.2 : d < 0.17 ? 1 : 0.85;
    b.ring = null; b.busy = false; GB.ui.toast(m > 1 ? "완벽! 위력 1.2배" : m === 1 ? "좋음" : "살짝 빗나감 0.85배", 700); GB.sfx.play(m > 1 ? "perfect" : m === 1 ? "good" : "miss"); r.cb(m);
  }

  // ── 누르기 ─────────────────────────
  function tapCell(x, y) {
    var u = sel(), o = R.at(b.S, x, y), k = R.key(x, y), p = b.pend;
    if (b.mode === "face" && u) {
      var dx = x - u.x, dy = y - u.y;
      b.mode = null;
      if (Math.abs(dx) + Math.abs(dy) > 0) { var f = { x: 0, y: 0, fx: 0, fy: -1 }; R.faceTo(f, { x: dx, y: dy }); R.turn(b.S, u, f.fx, f.fy); GB.sfx.play("tap"); }
      refresh(); return;
    }
    // 두 번째 누르기 = 실행
    if (p && ((p.kind === "foe" && (o && o.uid === p.t || p.k === k)) || (p.kind === "move" && p.k === k) || (p.kind === "ally" && o && o.uid === p.t) || (p.kind === "crate" && p.x === x && p.y === y) || (p.kind === "item" && (p.t ? o && o.uid === p.t : p.x != null ? p.x === x && p.y === y : o === u)))) { confirm(); return; }
    if (b.mode === "item") {
      var it = b.S.items[b.item], ID = it && BD.ITEM[it.id];
      if (ID && ID.to === "ally" && o && !o.side && R.itemOk(b.S, u, b.item, { uid: o.uid })) { setPend({ kind: "item", t: o.uid, i: b.item, more: true }); return; }
      if (ID && ID.to === "cell" && b.cells[k]) { setPend({ kind: "item", x: x, y: y, i: b.item }); return; }
      b.mode = null; b.pend = null; refresh(); return;
    }
    if (p && p.kind === "foe" && p.spots[k]) { aim(R.get(b.S, p.t), k); return; }        // 다른 칸에서 치기
    if (b.mode && BD.SKILL[b.mode] && BD.SKILL[b.mode].to === "ally") {
      if (o && !o.side) {
        var ak = allySpots(u, b.mode, o);
        if (ak) { setPend({ kind: "ally", t: o.uid, k: ak, skill: b.mode }); return; }
        GB.ui.toast(BD.SKILL[b.mode].needActed ? "이미 움직인 동료에게만 쓸 수 있어요 (2칸 안)" : "지금은 " + o.name + "에게 쓸 수 없어요"); return;
      }
      b.mode = null; b.pend = null; refresh(); return;
    }
    if (o && !o.side) { if (o.uid === b.sel && p) { b.pend = null; b.hyp = null; refresh(); return; } select(o); if (o.sleep || o.dozing) GB.ui.toast(GB.ui.josa(o.name, "은/는") + " 자는 중이에요. 다음 차례에 깨요"); return; }
    if (o && o.side) {
      if (u && aim(o)) return;
      b.pend = { kind: "info", t: o.uid }; GB.sfx.play("tap"); b.hyp = null; card(); scene.panel(); GB.stage.requestDraw(); return;
    }
    var c = b.S.cover[k];
    if (c && u) {
      if (c.kind === "half" && !u.acted) {
        var bk = null;
        Object.keys(b.reach).forEach(function (q) { if (stand(q) && u.ap - b.reach[q].d >= 2 && R.inRange(b.S, R.un(q), { x: x, y: y }, R.weaponSpec(u)) && (!bk || b.reach[q].d < b.reach[bk].d)) bk = q; });
        if (bk) { b.mode = null; setPend({ kind: "crate", x: x, y: y, k: bk }); return; }
      }
      GB.ui.toast(BD.COVER[c.id] + (c.kind === "full" ? ": 완전 엄폐 (맞을 확률 −50%)" : ": 반 엄폐 (맞을 확률 −25%), 쳐서 부술 수 있어요")); return;
    }
    if (u && b.reach[k] && b.reach[k].d && stand(k)) { b.mode = null; setPend({ kind: "move", k: k }); return; }
    if (p || b.mode) { b.mode = null; b.pend = null; b.hyp = null; refresh(); }
  }

  // ── 미리보기 카드 (손가락 반대쪽) ────────────
  function card() {
    var el = dom.card; if (!el) return;
    var p = b.pend, u = sel();
    if (!p || b.busy) { el.classList.remove("show"); return; }
    var rows = [], pos = null, dots = function (n) { return "행동력 " + n; };
    if (p.kind === "foe") {
      var t = R.get(b.S, p.t), c = p.spots[p.k], how = { el: p.finish ? "fire" : p.skill ? BD.SKILL[p.skill].el : u.el, dir: c.dir, crit: false }, star = R.lootStar(b.S, t, how), nm0 = ingName(BD.MON[t.key].loot[0].id);
      pos = t;
      if (c.soak) rows = [["big", "불은 안 통해요"], ["", "불을 먹고 체력을 채워요. 다른 공격을 써 보세요"]];
      else if (p.finish) rows = [["big", "불로 마무리 · 꼭 쓰러져요"], ["", nm0 + " " + starText(R.lootStar(b.S, t, { el: "fire" })) + " (익은 재료)"]];
      else {
        rows.push(["big " + c.dir, (p.skill ? BD.SKILL[p.skill].name + " · " : "") + DIRNAME[c.dir] + "에서 · 명중 " + Math.round(c.hit * 100) + "%"]);
        rows.push(["", "피해 " + (c.lo === c.hi ? c.lo : c.lo + "~" + c.hi) + (c.hits > 1 ? " ×" + c.hits : "") + " · 치명타 " + Math.round(c.crit * 100) + "%" + (c.weak ? " · 약점!" : "") + (c.shell ? " · 껍데기" : "") + (c.claw ? " · 집게가 막음" : "") + (c.cover ? " · 엄폐 " + (c.cover === "full" ? "−50%" : "−25%") : "")]);
        rows.push(["loot", "잡으면 " + nm0 + " " + starText(star) + (star < 3 && how.el === "slash" ? " · 치명타면 ★★★" : "")]);
      }
    } else if (p.kind === "info") {
      var m = R.get(b.S, p.t), M = BD.MON[m.key]; pos = m;
      rows = [["big", m.name + " · 체력 " + m.hp + "/" + m.max], ["", "약점 " + BD.EL[M.weak].icon + " " + BD.EL[M.weak].name + " · " + M.loot.map(function (l) { return ingName(l.id); }).join(", ")], ["", M.tip]];
      if (u && !u.acted) rows.push(["loot", "이번 차례에는 닿지 않아요"]);
    } else if (p.kind === "move") {
      pos = R.un(p.k);
      var d = b.reach[p.k].d, th = (b.hyp || []).filter(function (q) { return q.target === u.uid; });
      rows = [["big", d + "칸 이동 · 남는 행동력 " + (u.ap - d)], [th.length ? "warn" : "", th.length ? "여기 있으면 " + th.map(function (q) { return nm(q.uid) + (q.act === "spore" ? " 포자" : " " + DIRNAME[q.dir] + "에서 " + Math.round(q.calc.base)); }).join(", ") : "여기 있으면 나를 노리는 적이 없어요"]];
      if (b.S.shiny[p.k]) rows.push(["loot", "✨ " + GB.ui.josa(ingName(b.S.shiny[p.k]), "을/를") + " 딸 수 있는 칸 (행동력 1)"]);
    } else if (p.kind === "ally" || p.kind === "self") {
      var K = BD.SKILL[p.skill]; pos = p.t ? R.get(b.S, p.t) : u;
      rows = [["big", K.icon + " " + K.name + (p.t ? " → " + nm(p.t) : "")], ["", K.text]];
    } else if (p.kind === "item") {
      var q0 = b.S.items[p.i], I0 = BD.ITEM[q0.id]; pos = p.t ? R.get(b.S, p.t) : p.x != null ? { x: p.x, y: p.y } : u;
      rows = [["big", I0.name + (I0.kind === "potion" ? " " + starText(q0.star) : "") + (p.t ? " → " + nm(p.t) : "")], ["", I0.text]]; if (p.more) rows.push(["", "바로 옆 동료를 누르면 그 사람에게"]);
    } else if (p.kind === "crate") { pos = { x: p.x, y: p.y }; rows = [["big", BD.COVER[b.S.cover[R.key(p.x, p.y)].id] + " 부수기"], ["", "남은 튼튼함 " + b.S.cover[R.key(p.x, p.y)].hp + " · 피해 " + u.atk]]; }
    el.innerHTML = "";
    rows.forEach(function (r) { el.appendChild(GB.ui.el("div", { class: "bt-row " + r[0], text: r[1] })); });
    if (p.kind !== "info" && !GB.state.get().tips.again) el.appendChild(GB.ui.el("div", { class: "bt-row again", text: "한 번 더 누르면 실행" }));   // 몇 번 해 보면 안 나와요
    var low = toView(pos.x, pos.y).r >= g.rows / 2;
    el.classList.toggle("bottom", !low); el.classList.add("show");
  }

  // ── 위쪽 차례 막대 ───────────────────
  function hud() {
    var h = dom.hud; if (!h) return;
    h.innerHTML = "";
    h.appendChild(GB.ui.el("span", { class: "bt-turn", text: b.enemy ? "몬스터 차례" : b.S.turn + "차례" }));
    function chip(u, cls) {
      var hurt = Math.max(0, b.V[u.uid] ? b.V[u.uid].hp : u.hp) / u.max;
      var c = GB.ui.el("button", { type: "button", class: "bt-face " + cls, "aria-label": u.name, text: u.side ? EMO[u.key] : FACE[u.key] }), pic = GB.bart.badge(u, 32);
      if (pic) { c.textContent = ""; c.appendChild(pic); c.classList.add("pic"); }
      if (!u.side) c.style.background = "linear-gradient(0deg, " + FCOL[u.key] + " " + hurt * 100 + "%, rgba(0,0,0,.45) " + hurt * 100 + "%)";
      c.addEventListener("click", function () { info(u); });
      h.appendChild(c);
    }
    R.alive(b.S, 0).forEach(function (u) { chip(u, (u.uid === b.sel && !b.enemy ? "on " : "") + (u.acted || u.sleep ? "done" : "")); });
    h.appendChild(GB.ui.el("span", { class: "bt-sep", text: "▸" }));
    R.order(b.S).forEach(function (u) { chip(u, "mon" + (u.elite ? " elite" : "")); });
    if (R.order(b.S).some(function (u) { return GB.spr.waiting(u.key, "b"); })) { clearTimeout(b.hudT); b.hudT = setTimeout(function () { if (b && dom.hud === h) hud(); }, 400); }      // 몬스터 그림이 오면 얼굴로 바꾸기
  }
  function info(u) {
    var ui = GB.ui, rows = [["체력", u.hp + " / " + u.max], ["공격 · 방어", Math.round(u.atk) + " · " + u.def], ["이동력 · 사거리", R.mvOf(u) + "칸 · " + (u.shape === "box" ? "둘레 칸" : u.rng + "칸" + (u.shape === "line" ? " (일자)" : ""))]];
    var kids = [];
    if (u.side) { var M = BD.MON[u.key]; rows.push(["약점", BD.EL[M.weak].icon + " " + BD.EL[M.weak].name]); rows.push(["떨구는 것", M.loot.map(function (l) { return ingName(l.id); }).join(", ")]); kids.push(ui.text(M.tip)); }
    else {
      kids.push(ui.text("✦ " + BD.TRAIT_RACE[u.race].name + ": " + BD.TRAIT_RACE[u.race].text));
      u.skills.forEach(function (id) { var K = BD.SKILL[id]; kids.push(ui.el("div", { class: "list-item col" }, [ui.el("div", { class: "row-between" }, [ui.el("b", { text: K.icon + " " + K.name }), ui.el("span", { class: "tag", text: "기력 " + K.ki })]), ui.el("div", { class: "small-text", text: K.text })])); });
    }
    ui.balloon({ title: u.name + (u.side ? "" : " · 레벨 " + u.lv), content: ui.el("div", { class: "b-scroll" }, [ui.el("div", { class: "list" }, rows.map(function (r) { return ui.el("div", { class: "list-item" }, [ui.el("span", { text: r[0] }), ui.el("b", { text: r[1] })]); }))].concat(kids)), buttons: [{ label: "닫기" }] });
  }

  // ── 끝 ───────────────────────────
  function ending() {
    var S = b.S, us = S.units.filter(function (u) { return !u.side; });
    var res = { smoke: S.over === "smoke", items: S.items, win: S.over === "win", loot: S.loot, xp: S.xp, turns: S.turn, ko: S.ko, auto: S.usedAuto, hp: {}, stars: S.over !== "win" ? 0 : 1 + (S.ko === 0 ? 1 : 0) + (S.turn <= (b.room.big ? 6 : 5) ? 1 : 0) };
    us.forEach(function (u) { res.hp[u.uid] = Math.max(0, u.hp); });
    if (b.onEnd) { b.onEnd(res); return; }
    GB.ui.balloon({ title: res.win ? "연습 끝! " + "★".repeat(res.stars) : "연습 끝", text: res.win ? "연습이라 재료와 경험치는 안 받아요. 실제 원정에서는 " + (res.loot.length ? "재료 " + res.loot.length + "개를 얻었을 거예요." : "재료를 얻어요.") : "괜찮아요, 연습이에요. 엄폐물을 등지고 서면 뒤를 안 내줘요.", closable: false,
      buttons: [{ label: "한 번 더", onClick: function () { GB.go("battle", { practice: true }); } }, { label: "돌아가기", cls: "primary", onClick: function () { GB.go(b.back || "day"); } }] });
  }
  function helpBalloon(first) {
    var li = [["칸을 누르고, 한 번 더", "갈 칸을 누르면 길과 거기서 맞을 피해가 보여요. 한 번 더 누르면 가요."], ["적을 바로 눌러도 돼요", "칠 수 있는 칸이 앞·옆·뒤로 떠요. 제일 좋은 칸이 골라져 있고, 한 번 더 누르면 가서 쳐요."], ["옆과 뒤가 약해요", "뒤에서 베어 쓰러뜨리거나 치명타면 재료가 ★★★이에요. 불로 잡으면 확실하지만 ★이에요."], ["빨간 화살표는 예고", "지금 차례를 끝내면 몬스터가 갈 길과 때릴 사람이에요."], ["한 사람에 공격은 한 번", "남은 행동력으로 자리를 옮길 수 있어요. 벽이나 상자를 등지면 안전해요."]];
    GB.ui.balloon({ title: "싸우는 법", content: GB.ui.el("div", { class: "b-scroll" }, li.map(function (l) { return GB.ui.el("div", { class: "list-item col" }, [GB.ui.el("b", { text: l[0] }), GB.ui.el("div", { class: "small-text", text: l[1] })]); })), buttons: [{ label: first ? "해 볼게요" : "닫기", cls: "primary" }] });
  }

  var PRAC = { mons: ["rat", "shroom"], big: false };
  var scene = {
    title: "", assetGroup: "battle",
    help: helpBalloon,
    _debug: { b: function () { return b; }, g: function () { return g; }, xy: xy, tap: tapCell, confirm: confirm, end: endTurn, select: select },
    enter: function (p) {
      var s = GB.state.get(), room = p.room || Object.assign({ seed: Math.floor(Math.random() * 1e9) }, PRAC), party = p.party || ["owner", "nari"].map(function (k) { return { key: k, rec: GB.crew.rec(k) }; }), AR = BD.AREA[p.area || "pipes"];
      b = { S: R.create({ party: party, mons: room.mons, week: room.week || GB.state.week(), seed: room.seed, shinyIng: AR.gather, cover: AR.cover, items: p.items || [] }), belt: p.area === "belt", V: {}, queue: [], floats: [], puffs: [], log: [], busy: false, sel: null, mode: null, pend: null,
            room: room, onEnd: p.onEnd, back: p.back, canAuto: !!p.canAuto, auto: false, bg: AR.bg, stop: 0, quake: 0, wait: 0, reach: {} };
      document.getElementById("app").classList.add("in-battle");
      var wrap = document.getElementById("stage-wrap"), ui = GB.ui;
      dom = { card: ui.el("div", { class: "bt-card" }), hud: ui.el("div", { id: "bt-hud" }), left: ui.el("div", { class: "bt-float left" }), right: ui.el("div", { class: "bt-float right" }) };
      wrap.appendChild(dom.card); wrap.appendChild(dom.left); wrap.appendChild(dom.right);
      document.getElementById("hud").insertBefore(dom.hud, document.getElementById("hud").firstChild);
      floats(); select(nextUnit(), true); refresh();
      b.banner = { text: room.big ? "큰 방!" : "기습! 먼저 움직여요", c: "#ffe08a", t: 0 };
      if (!s.tips.battle) { s.tips.battle = true; GB.state.save(); setTimeout(function () { if (GB.currentName === "battle") helpBalloon(true); }, 700); }
      GB.layout.apply();
    },
    leave: function () {
      document.getElementById("app").classList.remove("in-battle");
      ["card", "hud", "left", "right"].forEach(function (k) { if (dom[k]) dom[k].remove(); }); dom = {}; b = null;
      GB.layout.apply();
    },
    panel: function () {
      if (!b) return;
      var ui = GB.ui, u = sel(), nodes = [], S = b.S;
      var strip = ui.el("div", { class: "bt-strip" }), pips = function (n, m, a, z) { return a.repeat(Math.max(0, n)) + z.repeat(Math.max(0, m - n)); };
      if (u && !b.auto) {
        strip.appendChild(ui.el("b", { text: u.name + " Lv" + u.lv }));
        strip.appendChild(ui.el("span", { class: "hp", text: "체력 " + u.hp + "/" + u.max }));
        strip.appendChild(ui.el("span", { class: "ap", text: "행동력 " + pips(u.ap, u.apMax, "●", "○") }));
        strip.appendChild(ui.el("span", { class: "ki", text: "기력 " + pips(u.ki, 3, "◆", "◇") }));
      } else strip.appendChild(ui.el("b", { text: "자동으로 싸우는 중 · 재료 ★ 하나 낮아요" }));
      nodes.push(strip);
      dom.log = ui.el("button", { type: "button", class: "bt-log", text: b.log[b.log.length - 1] || "적을 누르면 앞·옆·뒤 칸이 보여요", onclick: function () {
        ui.balloon({ title: "전투 기록", content: ui.el("div", { class: "b-scroll" }, (b.log.length ? b.log.slice(-40) : ["아직 없어요"]).map(function (l) { return ui.el("div", { class: "small-text", text: l }); })), buttons: [{ label: "닫기" }] });
      } });
      nodes.push(dom.log);
      var acts = ui.el("div", { class: "bt-acts" });
      function add(icon, label, fn, on, sub) { var x = ui.el("button", { type: "button", class: "bt-act" + (on ? " on" : "") }, [ui.el("span", { class: "i", text: icon }), ui.el("span", { class: "l", text: label })]); if (sub) x.appendChild(ui.el("span", { class: "k", text: sub })); x.addEventListener("click", function () { if (!b.busy) fn(); }); acts.appendChild(x); }
      if (u && !b.busy && !b.auto && !S.over && !u.sleep) {
        var atkOn = !b.mode;
        if (!u.acted && u.ap >= 2) {
          add(BD.EL[u.el].icon, "공격", function () { b.mode = null; b.pend = null; refresh(); var t = bestFoe(u); if (t) aim(t); else ui.toast("이번 차례에 닿는 적이 없어요"); }, atkOn);
          u.skills.forEach(function (id) {
            if (!R.canSkill(u, id)) return;
            var K = BD.SKILL[id];
            if (K.to === "ally" && !R.alive(S, 0).some(function (v) { return allySpots(u, id, v); })) return;
            if (id === "taunt" && !R.alive(S, 1).some(function (m) { return R.dist(m, u) <= 2; })) return;
            add(K.icon, K.name, function () {
              b.pend = null; b.hyp = null;
              if (b.mode === id) { if (K.to === "self") { b.pend = { kind: "self", skill: id }; confirm(); } else { b.mode = null; refresh(); } return; }
              b.mode = id; GB.sfx.play("tap");
              if (K.to === "self") { b.pend = { kind: "self", skill: id }; card(); scene.panel(); GB.stage.requestDraw(); return; }
              if (K.to === "foe") { var t = bestFoe(u); if (t && aim(t)) return; ui.toast(K.name + ": 닿는 적이 없어요"); b.mode = null; }
              else { var al = R.alive(S, 0).filter(function (v) { return allySpots(u, id, v); }).sort(function (a, c) { return a.hp / a.max - c.hp / c.max; })[0]; if (al) { setPend({ kind: "ally", t: al.uid, k: allySpots(u, id, al), skill: id }); return; } }
              refresh();
            }, b.mode === id, "◆".repeat(R.kiCost(u, id)));
          });
          b.mode0 = b.mode; b.mode = "finish";
          var ft = R.alive(S, 1).filter(function (m) { return m.hp / m.max <= R.RULE.finishAt && spots(u, m).best; })[0]; b.mode = b.mode0;
          if (ft) add("🔥", "마무리", function () { b.mode = "finish"; aim(ft); }, b.mode === "finish");
        }
        if (S.items.length && u.ap >= 1) add("🎒", "물약", function () { if (b.mode === "item") { b.mode = null; b.pend = null; refresh(); return; } b.pend = null; b.mode = null; itemBox(); }, b.mode === "item", "×" + S.items.length);
        if (S.shiny[R.key(u.x, u.y)] && u.ap >= 1) add("✨", "따기", function () { simple(R.gather(S, u)); });
        if (!u.acted && u.ap >= 1) add("🛡", "지키기", function () { simple(R.guard(S, u)); });
        if (!u.acted && u.ap >= 2 && S.week >= 2) add("👁", "경계", function () { simple(R.watch(S, u)); });
        add("🧭", "방향", function () { b.pend = null; b.mode = b.mode === "face" ? null : "face"; card(); scene.panel(); GB.stage.requestDraw(); }, b.mode === "face");
      }
      nodes.push(acts);
      var p = b.pend, big = p && p.kind !== "info" && !b.busy;
      var label = big ? { item: p.kind === "item" ? BD.ITEM[S.items[p.i].id].name + " 쓰기" : "", move: "여기로 이동", foe: p.finish ? "불로 마무리" : p.skill ? BD.SKILL[p.skill].name + " 쓰기" : "공격하기", ally: p.skill ? BD.SKILL[p.skill].name + " 쓰기" : "", self: p.skill ? BD.SKILL[p.skill].name + " 쓰기" : "", crate: p.kind === "crate" && S.cover[R.key(p.x, p.y)] ? BD.COVER[S.cover[R.key(p.x, p.y)].id] + " 부수기" : "" }[p.kind] : "차례 끝내기";
      var main = ui.button(b.busy ? (b.enemy ? "몬스터 차례… (누르고 있으면 빨리)" : "…") : label, function () { if (big) confirm(); else endTurn(); }, big ? "primary bt-main" : "blue bt-main");
      if (b.busy || b.auto) main.setAttribute("disabled", "");
      var left = R.alive(S, 0).filter(function (x) { return !x.acted && x.ap > 0 && !x.sleep; });
      if (!big && !b.busy && left.length) main.appendChild(ui.el("span", { class: "sub dark", text: "(" + left.map(function (x) { return x.name; }).join("·") + " 남음)" }));
      var quit = ui.button(b.onEnd ? "후퇴" : "그만", function () {
        ui.confirm(b.onEnd ? "후퇴할까요?" : "연습을 그만할까요?", b.onEnd ? "지금까지 가방에 넣은 재료를 들고 가게로 돌아가요. 이 방에서 얻은 재료는 못 가져가요." : "가게 일로 돌아가요.", b.onEnd ? "후퇴" : "그만하기", function () { if (b.onEnd) b.onEnd({ retreat: true }); else GB.go(b.back || "day"); });
      }, "small bt-quit");
      nodes.push(ui.el("div", { class: "spacer" }));
      nodes.push(ui.el("div", { class: "bt-bottom" }, [quit, main]));
      ui.setPanel(nodes);
    },
    resize: function (w, h) {
      g.cols = portrait() ? R.W : R.H; g.rows = portrait() ? R.H : R.W;
      var top = 0.2, A = Math.min((w - 6) / g.cols, (h - 58) / (g.rows + top)), B = Math.min((w - 108) / g.cols, (h - 8) / (g.rows + top)), side = B >= A;   // 윗줄 체력 막대 자리
      g.cs = Math.floor(Math.max(A, B)); g.ox = Math.round((w - g.cs * g.cols) / 2);
      var H = g.cs * (g.rows + top); g.oy = Math.round((side ? (h - H) / 2 : Math.max(2, (h - 52 - H) / 2)) + g.cs * top);
    },
    update: function (dt, t) {
      if (!b) return false;
      if (b.ring) { b.ring.t += dt; if (b.ring.t > 1.05) { b.ring.t = 9; ringTap(); } return true; }
      if (b.stop > 0) { b.stop -= dt; return true; }
      var sp = rate(), left = dt * sp;
      if (b.press && !b.press.long && !b.busy && (b.press.t += dt) > 0.45) { b.press.long = true; var o = R.at(b.S, b.press.x, b.press.y); if (o) info(o); }
      while (b && b.busy && left > 0) {
        if (!b.cur) { b.cur = b.queue.shift(); if (!b.cur) { idle(); break; } b.p = 0; b.cur.d = dur(b.cur); begin(b.cur); }
        b.p += left / b.cur.d; left = 0;
        if (b.p >= 1) { left = (b.p - 1) * b.cur.d; stepAnim(b.cur, 1); finishAnim(b.cur); b.cur = null; } else stepAnim(b.cur, b.p);
        if (b.stop > 0) break;
      }
      if (!b) return false;
      if (b.wait > 0 && !b.busy) { b.wait -= dt; if (b.wait <= 0) endTurn(); }
      Object.keys(b.V).forEach(function (k) { var v = b.V[k]; v.flash = Math.max(0, v.flash - dt * 5); v.shake = Math.max(0, v.shake - dt * 5); });
      b.quake = Math.max(0, b.quake - dt);
      b.floats.forEach(function (f) { f.t += dt * Math.max(1, sp * 0.7); }); b.floats = b.floats.filter(function (f) { return f.t < 1.25; });
      b.puffs.forEach(function (f) { f.t += dt * 2.4 * Math.max(1, sp * 0.6); }); b.puffs = b.puffs.filter(function (f) { return f.t < 1; });
      if (b.banner && (b.banner.t += dt * Math.max(1, sp * 0.8)) > 1.1) b.banner = null;
      return true;
    },
    draw: function (ctx, w, h, t) { if (b) draw(ctx, w, h, t); },
    pointer: function (ty, x, y) {
      if (!b) return;
      if (ty === "down") {
        if (b.ring) { ringTap(); return; }
        b.held = true;
        var c = Math.floor((x - g.ox) / g.cs), r = Math.floor((y - g.oy) / g.cs);
        b.press = c >= 0 && r >= 0 && c < g.cols && r < g.rows ? Object.assign(fromView(c, r), { t: 0, px: x, py: y }) : null;
        if (!b.press) b.pressOut = true;
      } else if (ty === "up") {
        b.held = false;
        var q = b.press; b.press = null;
        if (b.busy || b.auto || b.S.over || b.wait > 0) return;
        if (q && !q.long && Math.hypot(x - q.px, y - q.py) < g.cs * 0.6) tapCell(q.x, q.y);
        else if (!q && b.pressOut && (b.pend || b.mode)) { b.pend = null; b.mode = null; b.hyp = null; refresh(); }
        b.pressOut = false;
      }
    },
  };
  function bestFoe(u) {
    var best = null;
    R.alive(b.S, 1).forEach(function (m) { var s = spots(u, m); if (!s.best) return; var c = s.list[s.best], v = Math.min(m.hp, c.ev) + (c.ev >= m.hp ? 20 : 0); if (!best || v > best.v) best = { v: v, m: m }; });
    return best && best.m;
  }
  function floats() {
    var ui = GB.ui;
    dom.left.innerHTML = ""; dom.right.innerHTML = "";
    function fb(box, label, fn, on) { var x = ui.el("button", { type: "button", class: "bt-fb" + (on ? " on" : ""), text: label }); x.addEventListener("click", fn); box.appendChild(x); }
    fb(dom.left, "위험", function () { setPref("btDanger", !pref("btDanger", false)); b.danger = pref("btDanger", false) ? R.danger(b.S) : null; floats(); GB.stage.requestDraw(); }, pref("btDanger", false));
    if (b.canAuto) fb(dom.right, "자동", function () {
      b.auto = !b.auto; b.S.auto = b.auto; floats();
      if (b.auto && !b.busy) { b.pend = null; b.mode = null; card(); autoStep(); } else if (!b.auto) GB.ui.toast("다음부터 직접 해요");
      scene.panel();
    }, b.auto);
    fb(dom.right, pref("btSpeed", 1) + "배", function () { var v = pref("btSpeed", 1); setPref("btSpeed", v >= 3 ? 1 : v + 1); floats(); }, pref("btSpeed", 1) > 1);
  }

  // ── 그리기 ─────────────────────────
  function cellRect(k) { var p = typeof k === "string" ? R.un(k) : k, v = toView(p.x, p.y); return { x: g.ox + v.c * g.cs, y: g.oy + v.r * g.cs }; }
  function fillCell(ctx, k, color, pad, stroke, lw) { var c = cellRect(k), s = g.cs, q = pad == null ? 2 : pad; GB.assets.roundRect(ctx, c.x + q, c.y + q, s - q * 2, s - q * 2, s * 0.14); if (color) { ctx.fillStyle = color; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2.5; ctx.stroke(); } }
  function txt(ctx, s, x, y, size, color, align) { ctx.font = GB.font(size); ctx.textAlign = align || "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round"; ctx.lineWidth = Math.max(3, size * 0.26); ctx.strokeStyle = "rgba(14,12,34,.92)"; ctx.strokeText(s, x, y); ctx.fillStyle = color || "#fff"; ctx.fillText(s, x, y); }
  function arrow(ctx, pts, color, lw, dash, head) {
    ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = lw; ctx.lineCap = "round"; ctx.lineJoin = "round"; if (dash) ctx.setLineDash(dash);
    ctx.beginPath(); pts.forEach(function (p, i) { if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }); ctx.stroke(); ctx.setLineDash([]);
    if (head !== false && pts.length > 1) { var a = pts[pts.length - 2], z = pts[pts.length - 1], an = Math.atan2(z.y - a.y, z.x - a.x), s = lw * 2.6; ctx.beginPath(); ctx.moveTo(z.x + Math.cos(an) * s * 0.6, z.y + Math.sin(an) * s * 0.6); ctx.lineTo(z.x + Math.cos(an + 2.5) * s, z.y + Math.sin(an + 2.5) * s); ctx.lineTo(z.x + Math.cos(an - 2.5) * s, z.y + Math.sin(an - 2.5) * s); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  }
  function floor(ctx, w, h) {
    var cs = g.cs, W = cs * g.cols, H = cs * g.rows, A = GB.assets;
    ctx.save(); ctx.fillStyle = "#191633"; A.roundRect(ctx, g.ox - 5, g.oy - 5, W + 10, H + 10, 14); ctx.fill();
    if (A.load(b.bg).ok) { GB.sart.cover(ctx, A.load(b.bg).img, g.ox, g.oy, W, H); ctx.fillStyle = "rgba(20,18,48,.3)"; ctx.fillRect(g.ox, g.oy, W, H); }
    for (var r = 0; r < g.rows; r++) for (var c = 0; c < g.cols; c++) {
      var x = g.ox + c * cs, y = g.oy + r * cs, n = (c * 7 + r * 13) % 5;
      if (!A.load(b.bg).ok && b.belt) { A.roundRect(ctx, x + 1, y + 1, cs - 2, cs - 2, cs * 0.2); ctx.fillStyle = (c + r) % 2 ? "#6b5f63" : "#75686a"; ctx.fill(); if (n < 2) { ctx.fillStyle = "rgba(40,28,40,.28)"; ctx.beginPath(); ctx.ellipse(x + cs * (0.35 + n * 0.3), y + cs * (0.6 - n * 0.2), cs * 0.16, cs * 0.1, 0, 0, 7); ctx.fill(); } if (n === 3) { ctx.fillStyle = "rgba(255,240,210,.2)"; ctx.fillRect(x + cs * 0.2, y + cs * 0.25, 3, 3); ctx.fillRect(x + cs * 0.7, y + cs * 0.65, 4, 4); } }
      else if (!A.load(b.bg).ok) { A.roundRect(ctx, x + 1, y + 1, cs - 2, cs - 2, cs * 0.12); ctx.fillStyle = (c + r) % 2 ? "#4a4470" : "#524b7a"; ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.07)"; ctx.fillRect(x + 4, y + 3, cs - 8, 2);
        if (n === 0) { ctx.fillStyle = "rgba(255,190,130,.13)"; ctx.fillRect(x + cs * 0.2, y + cs * 0.42, cs * 0.6, cs * 0.05); ctx.fillRect(x + cs * 0.2, y + cs * 0.55, cs * 0.6, cs * 0.05); }
        if (n === 3) { ctx.fillStyle = "rgba(130,220,150,.16)"; ctx.beginPath(); ctx.ellipse(x + cs * 0.72, y + cs * 0.74, cs * 0.16, cs * 0.1, 0, 0, 7); ctx.fill(); }
      } else { ctx.fillStyle = (c + r) % 2 ? "rgba(255,255,255,.10)" : "rgba(255,255,255,.04)"; A.roundRect(ctx, x + 1, y + 1, cs - 2, cs - 2, cs * 0.12); ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,.34)"; ctx.lineWidth = 1.2; ctx.stroke(); }
    }
    ctx.restore();
  }
  function draw(ctx, w, h, t) {
    var S = b.S, cs = g.cs, u = sel(), p = b.pend, live = !b.busy && !S.over && !b.auto;
    ctx.save();
    if (b.quake > 0) ctx.translate(Math.sin(t * 90) * b.quake * 14, Math.cos(t * 70) * b.quake * 10);
    floor(ctx, w, h);
    // 위험 칸
    if (b.danger && live) Object.keys(b.danger).forEach(function (k) { fillCell(ctx, k, "rgba(255,80,100,.24)", 1); });
    // 이동 칸
    if (u && live && b.mode !== "face") Object.keys(b.reach).forEach(function (k) { if (b.reach[k].d && stand(k)) fillCell(ctx, k, p && p.kind === "foe" ? "rgba(110,200,255,.2)" : "rgba(110,205,255,.42)", 2, "rgba(170,230,255,.75)", 1.5); });
    // 적을 고르면 앞·옆·뒤 칸
    if (live && p && p.kind === "foe") {
      var tg = R.get(S, p.t);
      Object.keys(p.spots).forEach(function (k) { var c = p.spots[k]; fillCell(ctx, k, { front: "rgba(255,255,255,.22)", side: "rgba(255,217,90,.34)", back: "rgba(255,100,120,.42)" }[c.dir], 2, DIRCOL[c.dir], k === p.k ? 4 : 2); });
    }
    if (live && p && p.kind === "move") fillCell(ctx, p.k, "rgba(255,217,140,.5)", 2, "#ffe08a", 4);
    if (live && b.mode === "item" && b.cells && BD.ITEM[(S.items[b.item] || {}).id] && BD.ITEM[S.items[b.item].id].to === "cell") Object.keys(b.cells).forEach(function (k) { fillCell(ctx, k, "rgba(139,232,168,.34)", 2, "#9df5b5", 1.5); });
    if (live && p && p.kind === "item" && p.x != null) fillCell(ctx, { x: p.x, y: p.y }, "rgba(255,217,140,.5)", 2, "#ffe08a", 4);
    // 몸을 만 아르마딜로가 굴러올 줄
    S.units.forEach(function (m) { if (!m.side || m.hp <= 0 || !m.roll || !live) return; var X = m.x, Y = m.y; for (var i = 0; i < 5; i++) { X += m.roll.x; Y += m.roll.y; if (X < 0 || Y < 0 || X >= R.W || Y >= R.H || b.cover[R.key(X, Y)]) break; fillCell(ctx, { x: X, y: Y }, "rgba(255,120,80," + (0.2 + 0.1 * Math.sin(t * 5)).toFixed(2) + ")", 3, "#ff8f6b", 2); } });
    // 반짝이는 칸, 안개
    Object.keys(b.shiny).forEach(function (k) { var c = cellRect(k); GB.bart.ing(ctx, b.shiny[k], c.x + cs / 2, c.y + cs * 0.55, cs * 0.5); for (var i = 0; i < 3; i++) { var a = t * 2 + i * 2.1; ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 4 + i * 2); txt(ctx, "✦", c.x + cs / 2 + Math.cos(a) * cs * 0.34, c.y + cs / 2 + Math.sin(a) * cs * 0.3, cs * 0.2, "#fff6c2"); ctx.globalAlpha = 1; } });
    // 가는 길
    if (live && p && p.k && u && b.reach[p.k] && b.reach[p.k].d) arrow(ctx, [xy(u.x, u.y)].concat(R.pathTo(b.reach, p.k).map(function (q) { return xy(q.x, q.y); })), "#ffe9a8", Math.max(3, cs * 0.07));
    // 몬스터 예고 (바닥 선)
    var its = live ? (b.hyp || b.intents || []) : [];
    its.forEach(function (it) {
      var m = R.get(S, it.uid); if (!m || !it.path.length) return;
      arrow(ctx, [xy(it.from.x, it.from.y)].concat(it.path.map(function (q) { return xy(q.x, q.y); })), it.act === "move" ? "rgba(255,190,196,.65)" : "rgba(255,120,135,.95)", Math.max(2, cs * 0.045), [cs * 0.1, cs * 0.1], false);
      if (it.act !== "wait") { var e = xy(it.to.x, it.to.y); ctx.save(); ctx.strokeStyle = "rgba(255,120,135,.95)"; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(e.x, e.y + cs * 0.1, cs * 0.3, 0, 7); ctx.stroke(); ctx.restore(); }
      if (it.act === "spore") { ctx.save(); ctx.setLineDash([6, 5]); for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) { var X = it.to.x + dx, Y = it.to.y + dy; if (X >= 0 && Y >= 0 && X < R.W && Y < R.H) fillCell(ctx, { x: X, y: Y }, "rgba(200,130,240,.2)", 3); } ctx.restore(); }
    });
    // 엄폐물·사람·몬스터를 위에서 아래로 (앞뒤 겹침)
    var list = [];
    Object.keys(b.cover).forEach(function (k) { var c = xy(R.un(k).x, R.un(k).y); list.push({ z: c.y, f: function () { GB.bart.cover(ctx, b.cover[k], c.x, c.y, cs); } }); });
    S.units.forEach(function (x) {
      var v = b.V[x.uid]; if (!v || v.alpha <= 0) return;
      var c = xy(v.x + v.lx, v.y + v.ly), d = vdir(v.fx, v.fy);
      list.push({ z: c.y + 1, f: function () { drawUnit(ctx, x, v, c, d, t, u === x && live); } });
    });
    list.sort(function (a, c) { return a.z - c.z; }).forEach(function (l) { l.f(); });
    Object.keys(b.fog).forEach(function (k) { var c = cellRect(k); ctx.save(); for (var i = 0; i < 3; i++) { ctx.globalAlpha = 0.3; ctx.fillStyle = "#eef4ff"; ctx.beginPath(); ctx.ellipse(c.x + cs * (0.3 + i * 0.2) + Math.sin(t + i) * 3, c.y + cs * (0.45 + (i % 2) * 0.2), cs * 0.32, cs * 0.22, 0, 0, 7); ctx.fill(); } ctx.restore(); });
    // 앞·옆·뒤 글자와 명중률
    if (live && p && p.kind === "foe") Object.keys(p.spots).forEach(function (k) {
      var q = R.un(k), c = xy(q.x, q.y), s = p.spots[k], big = k === p.k;
      txt(ctx, DIRNAME[s.dir], c.x, c.y - cs * (u.x === q.x && u.y === q.y ? 0.1 : 0.16), cs * (big ? 0.32 : 0.27), DIRCOL[s.dir]);
      txt(ctx, Math.round(s.hit * 100) + "%", c.x, c.y + cs * 0.2, cs * (big ? 0.28 : 0.24), "#fff");
    });
    if (live && p && p.kind === "foe") { var tc = cellRect(R.get(S, p.t)); ctx.strokeStyle = "#ff6f80"; ctx.lineWidth = 3.5; GB.assets.roundRect(ctx, tc.x + 2, tc.y + 2, cs - 4, cs - 4, cs * 0.14); ctx.stroke(); }
    if (live && p && p.kind === "item" && p.t) fillCell(ctx, R.get(S, p.t), null, 2, "#9df5b5", 4);
    if (live && p && p.kind === "ally") fillCell(ctx, R.get(S, p.t), null, 2, "#9df5b5", 4);
    if (live && p && p.kind === "crate") fillCell(ctx, p, null, 2, "#ffe08a", 4);
    // 서는 칸 둘레 엄폐 방패
    if (live && u) { var q = p && p.k ? R.un(p.k) : u; R.DIRS.forEach(function (d) { var c = b.cover[R.key(q.x + d[0], q.y + d[1])]; if (!c) return; var vd = vdir(d[0], d[1]), o = xy(q.x, q.y); GB.bart.shield(ctx, o.x + vd.x * cs * 0.46, o.y + vd.y * cs * 0.46, cs * 0.14, c.kind === "full"); }); }
    // 예고: 누구를 어느 쪽에서
    var cnt = {};
    its.forEach(function (it) {
      var tagOf = { curl: "몸 말기", crash: "굴러가요", flee: "달아나요", dizzy: "어지러움", bait: "미끼로" }[it.act];
      if (tagOf) { var zz = xy(it.to.x, it.to.y); txt(ctx, tagOf, zz.x, zz.y, Math.max(13, cs * 0.22), "#ffe08a"); }
      if (!it.target) return;
      var tu = R.get(S, it.target), pos = tu.uid === b.sel && p && p.k && b.hyp ? R.un(p.k) : tu, z = xy(pos.x, pos.y), a = xy(it.to.x, it.to.y), n = cnt[it.target] = (cnt[it.target] || 0) + 1;
      var mx = a.x + (z.x - a.x) * 0.62, my = a.y + (z.y - a.y) * 0.62;
      arrow(ctx, [{ x: a.x + (z.x - a.x) * 0.25, y: a.y + (z.y - a.y) * 0.25 }, { x: mx, y: my }], it.act === "spore" ? "#d79af5" : "#ff6f80", Math.max(3.5, cs * 0.075));
      if (!(p && p.kind === "foe")) txt(ctx, it.act === "spore" ? "💤" : DIRNAME[it.dir] + " " + Math.round(it.calc.base), z.x + (n === 1 ? -1 : 1) * cs * 0.02, z.y + cs * 0.44 - (n - 1) * cs * 0.24, Math.max(13, cs * 0.23), it.act === "spore" ? "#eacbff" : it.dir === "back" ? "#ff9aa6" : it.dir === "side" ? "#ffd95a" : "#fff");
    });
    S.units.forEach(function (x) { var v = b.V[x.uid]; if (v && v.alpha > 0) drawBar(ctx, x, v, xy(v.x + v.lx, v.y + v.ly)); });
    // 방향 고르기
    if (live && b.mode === "face" && u) R.DIRS.forEach(function (d) { var o = xy(u.x, u.y), vd = vdir(d[0], d[1]), on = u.fx === d[0] && u.fy === d[1]; ctx.beginPath(); ctx.arc(o.x + vd.x * cs * 0.95, o.y + vd.y * cs * 0.95, cs * 0.34, 0, 7); ctx.fillStyle = on ? "#ffd59e" : "rgba(20,24,56,.94)"; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = "#fff"; ctx.stroke(); arrow(ctx, [{ x: o.x + vd.x * cs * 0.8, y: o.y + vd.y * cs * 0.8 }, { x: o.x + vd.x * cs * 1.05, y: o.y + vd.y * cs * 1.05 }], on ? "#3a2208" : "#fff", cs * 0.08); });
    // 날아가는 것, 반짝임, 숫자
    if (b.shotFx) { var f0 = xy(b.shotFx.a.x, b.shotFx.a.y), f1 = xy(b.shotFx.b.x, b.shotFx.b.y), fp = b.shotFx.p; ctx.beginPath(); ctx.arc(f0.x + (f1.x - f0.x) * fp, f0.y + (f1.y - f0.y) * fp - cs * 0.3 - Math.sin(fp * Math.PI) * cs * 0.15, cs * 0.12, 0, 7); ctx.fillStyle = { ice: "#bfeaff", blunt: "#eef2ff", fire: "#ffb04a" }[b.shotFx.el] || "#e8f4ff"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#231a33"; ctx.stroke(); }
    b.puffs.forEach(function (f) { var c = xy(f.x, f.y); ctx.save(); ctx.globalAlpha = 1 - f.t; if (f.spark) { ctx.strokeStyle = f.c; ctx.lineWidth = cs * 0.06; for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4 + 0.3, r0 = cs * (0.12 + f.t * 0.3), r1 = cs * (0.22 + f.t * f.r * 0.7); ctx.beginPath(); ctx.moveTo(c.x + Math.cos(a) * r0, c.y - cs * 0.15 + Math.sin(a) * r0); ctx.lineTo(c.x + Math.cos(a) * r1, c.y - cs * 0.15 + Math.sin(a) * r1); ctx.stroke(); } } else { ctx.fillStyle = f.c; for (var j = 0; j < 10; j++) { var a2 = j * 0.63, r2 = cs * f.r * f.t; ctx.beginPath(); ctx.arc(c.x + Math.cos(a2) * r2, c.y + Math.sin(a2) * r2, cs * 0.12, 0, 7); ctx.fill(); } } ctx.restore(); });
    b.floats.forEach(function (f) { var c = xy(f.x, f.y), k = Math.min(1, f.t * 7), sz = Math.max(f.big ? 20 : 15, cs * (f.big ? 0.38 : 0.27)) * (1.3 - 0.3 * k); ctx.save(); ctx.globalAlpha = Math.min(1, (1.25 - f.t) * 4); ctx.font = GB.font(sz); var half = ctx.measureText(f.text).width / 2 + 6; txt(ctx, f.text, Math.max(half, Math.min(w - half, c.x)), Math.max(14, c.y - cs * (0.55 + f.t * 0.35 - f.dy)), sz, f.c); ctx.restore(); });
    ctx.restore();
    if (b.ring && u) { var rc = xy(R.get(S, b.pendT || u.uid).x, R.get(S, b.pendT || u.uid).y), rr = cs * (1.4 - b.ring.t * 1.2); ctx.beginPath(); ctx.arc(rc.x, rc.y, cs * 0.5, 0, 7); ctx.strokeStyle = "#ffe08a"; ctx.lineWidth = 5; ctx.stroke(); ctx.beginPath(); ctx.arc(rc.x, rc.y, Math.max(2, rr), 0, 7); ctx.strokeStyle = "#fff"; ctx.lineWidth = 4; ctx.stroke(); txt(ctx, "겹칠 때 눌러요", rc.x, rc.y - cs * 0.9, 18, "#fff"); }
    if (b.banner) { var bt = b.banner.t, al = Math.min(1, bt * 6, (1.1 - bt) * 5), yy = g.oy + cs * g.rows * 0.42; ctx.save(); ctx.globalAlpha = Math.max(0, al); ctx.fillStyle = "rgba(12,14,36,.82)"; ctx.fillRect(0, yy - 32, w, 64); ctx.font = GB.font(30, 400, true); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = b.banner.c; ctx.fillText(b.banner.text, w / 2 + (1 - Math.min(1, bt * 5)) * 40, yy); ctx.restore(); }
  }
  function drawUnit(ctx, x, v, c, d, t, isSel) {
    var cs = g.cs, foot = c.y + cs * 0.36 + (v.sink || 0) * cs, sx = c.x + Math.sin(t * 60) * v.shake * cs * 0.05;
    if (isSel) { ctx.save(); ctx.strokeStyle = "#ffe08a"; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.ellipse(c.x, foot, cs * 0.4, cs * 0.15, 0, 0, 7); ctx.stroke(); ctx.restore(); }
    if (x.elite) { ctx.save(); ctx.globalAlpha = 0.55 + 0.3 * Math.sin(t * 4); ctx.strokeStyle = "#ffd36b"; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(c.x, foot - cs * 0.02, cs * 0.38, cs * 0.16, 0, 0, 7); ctx.stroke(); ctx.restore(); }
    // 바라보는 쪽 세모
    ctx.save(); ctx.globalAlpha = v.alpha; var tx = c.x + d.x * cs * 0.43, ty = c.y + cs * 0.1 + d.y * cs * 0.4, an = Math.atan2(d.y, d.x), ts = cs * 0.12; ctx.beginPath(); ctx.moveTo(tx + Math.cos(an) * ts, ty + Math.sin(an) * ts); ctx.lineTo(tx + Math.cos(an + 2.2) * ts, ty + Math.sin(an + 2.2) * ts); ctx.lineTo(tx + Math.cos(an - 2.2) * ts, ty + Math.sin(an - 2.2) * ts); ctx.closePath(); ctx.fillStyle = x.side ? "#ff6f80" : "#ffe08a"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#231a33"; ctx.stroke(); ctx.restore();
    var acted = !x.side && x.acted && x.ap <= 0 && !b.busy;
    GB.bart.unit(ctx, x, sx, foot - (v.hop || 0) * cs, cs * (x.elite ? 1.1 : 1), t, { vx: d.x, vy: d.y, sleep: v.sleep, curl: v.curl, dizzy: v.dizzy, act: !x.side && b.S.over === "win" && !b.busy ? { k: "j" } : v.act, alpha: v.alpha * (acted ? 0.72 : 1), flash: v.flash });
  }
  function drawBar(ctx, x, v, c) {       // 체력 막대와 숫자 (화살표 위에)
    var cs = g.cs;
    ctx.save(); ctx.globalAlpha = v.alpha;
    var bw = cs * 0.74, bh = Math.max(6, cs * 0.11), bx = c.x - bw / 2, by = c.y - cs * 0.56, f = Math.max(0, v.hp / x.max);
    GB.assets.roundRect(ctx, bx - 1.5, by - 1.5, bw + 3, bh + 3, bh / 2); ctx.fillStyle = "#17132b"; ctx.fill();
    if (f > 0) { GB.assets.roundRect(ctx, bx, by, Math.max(bh, bw * f), bh, bh / 2); ctx.fillStyle = x.side ? (f <= 0.3 ? "#ffb04a" : "#ff7a8a") : f <= 0.3 ? "#ffb04a" : "#7fe39a"; ctx.fill(); }
    txt(ctx, String(Math.max(0, v.hp)), c.x, by + bh * 0.5, Math.max(13, cs * 0.22));
    var ic = []; if (v.sleep) ic.push("💤"); if (v.veil) ic.push("🔆"); if (v.guard) ic.push("🛡"); if (v.over) ic.push("👁"); if (v.taunt) ic.push("💢"); if (v.buff) ic.push("⬆"); if (v.slow) ic.push("🐌"); if (x.side && !b.S.aware) ic.push("❔");
    ic.forEach(function (s, i) { txt(ctx, s, c.x + cs * 0.34 - i * cs * 0.24, by + cs * 0.24, Math.max(14, cs * 0.24)); });
    ctx.restore();
  }
  return scene;
})();
