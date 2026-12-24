/* 전투 시험판 화면 (?lab=battle) — 본편 js/scenes/battle.js 를 베껴 넓은 맵·높낮이·맵 위 채집에 맞춘 것
   규칙은 js/battle2/rules.js, 땅 그림과 카메라는 js/battle2/view.js
   - 한 손가락으로 밀어 둘러보기, 두 손가락으로 당겨 보기. 사람을 끌어 옮기는 조작은 없어요
   - 채집물을 누르면 갈 칸과 남은 행동력이 뜨고, 한 번 더 누르면 가서 따요. 더 딸 수 있으면 이어서 누르기만
   GB.go("battle2", { map, party, week, items }) */
GB.scenes.battle2 = (function () {
  var R = GB.rules2, BD = GB.bdata, M2 = GB.b2data, V = GB.b2view, b = null, g = V.g, dom = {}, CN = Object.assign({}, BD.COVER, M2.COVER, { ledge: "언덕", grass: "풀숲" });
  Object.keys(M2.GATH).forEach(function (k) { CN[k] = M2.GATH[k].name; });
  var DIRNAME = { front: "앞", side: "옆", back: "뒤" }, DIRCOL = { front: "#ffffff", side: "#ffd95a", back: "#ff6f80" };
  var EMO = { rat: "🐭", shroom: "🍄", snail: "🐌", toad: "🐸", crab: "🦀", dillo: "🥔", pepper: "🌶", rabbit: "🐰" }, FACE = { owner: "지", nari: "나", rock: "바", ciel: "시" }, FCOL = { owner: "#f39a4c", nari: "#ff9a5c", rock: "#8d9a8a", ciel: "#5cb8e8" };

  function xy(x, y) { return V.xy(x, y); }
  function pref(k, d) { var v = GB.layout.settings()[k]; return v == null ? d : v; }
  function setPref(k, v) { GB.layout.settings()[k] = v; GB.layout.saveSettings(); }
  function starText(n) { return "★".repeat(n); }
  function ingName(id) { return GB.data.ING[id].name; }

  // ── 보이는 상태 (규칙 상태는 먼저 끝나 있고, 화면은 뒤따라감) ──
  function syncView() {
    b.S.units.forEach(function (u) {
      var v = b.V[u.uid] = b.V[u.uid] || { alpha: 1, flash: 0, shake: 0, lx: 0, ly: 0 };
      v.x = u.x; v.y = u.y; v.hp = u.hp; v.fx = u.fx; v.fy = u.fy; if (u.hp <= 0 && !v.dying) v.alpha = 0;
      v.sleep = u.sleep > 0 || u.dozing; v.veil = u.veil; v.guard = u.guard < 1; v.over = u.over; v.taunt = !!u.taunt; v.buff = u.buff > 0 || u.pot.atkT > 0 || u.pot.defT > 0 || u.pot.hit > 0; v.curl = u.roll ? 1 : 0; v.dizzy = !!u.dizzy; v.slow = u.slowT > 0; v.awake = !!u.awake;
    });
    b.cover = JSON.parse(JSON.stringify(b.S.cover)); b.fog = Object.assign({}, b.S.fog); b.gath = JSON.parse(JSON.stringify(b.S.gath));
  }
  function refresh() {               // 예고와 위험 칸 다시 계산
    if (!b.S.over) R.applyFaces(b.S);
    syncView();
    b.intents = b.S.over ? [] : R.intents(b.S);
    marksNow();
    hud(); scene.panel(); card();
    GB.stage.requestDraw();
  }

  function marksNow() {              // 위험 칸, 들키는 칸
    var on = pref("btDanger", false), u = sel(), x, y; b.danger = on ? R.danger(b.S) : null; b.sight = null; b.seen = {};
    if (on) { b.sight = {}; for (x = 0; x < g.W; x++) for (y = 0; y < g.H; y++) if (R.seenAt(b.S, { x: x, y: y }).length) b.sight[R.key(x, y)] = 1; }
    if (u) Object.keys(b.reach).forEach(function (k) { if (b.reach[k].d && stand(k) && R.seenAt(b.S, R.un(k)).length) b.seen[k] = 1; });
  }

  // ── 일어난 일 차례로 보여 주기 ─────────────
  function play(evs, done) { b.queue = b.queue.concat(evs); b.after = done; b.busy = true; b.pend = null; b.hyp = null; card(); }
  var CAST = { taunt: 1, cheer: 1, heal: 1, bite: 1, cleanse: 1, veil: 1, sauce: 1, cover: 1, brace: 1, fullcourse: 1 };      // 두 팔을 드는 기술
  function dur(e) {
    switch (e.t) {
      case "move": return 0.11 * e.path.length + 0.04;
      case "hit": return e.over ? 0.5 : 0.52;
      case "ko": return 0.45; case "phase": return e.calm ? 0.25 : 0.62; case "spore": return 0.5; case "fog": return 0.4; case "skill": return CAST[e.id] ? 0.46 : 0.32;
      case "heal": return 0.42; case "text": return 0.18; case "aware": return 0.5; case "crate": return 0.42; case "gather": return 0.5; case "geyser": return 0.75; case "boom": return 0.55; case "burn": return 0.36; case "clear": return 0.5; case "item": return 0.42; case "flee": return 0.5; case "curl": return 0.4; case "crash": return 0.5; case "wall": case "bait": return 0.3; case "push": return 0.14; case "sleep": return 0.35; case "over": return 0.7;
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
  function logLine(t) { b.log.push(t); }
  function nm(uid) { var u = R.get(b.S, uid); return u ? u.name : ""; }
  var HSND = { slash: "slash", blunt: "thud", fire: "fire", ice: "ice", mon: "thud" };

  function begin(e) {
    var v = e.u && b.V[e.u], J = GB.ui.josa, who = b.V[e.a || e.u], far = e.t === "move" && e.path.length ? e.path[e.path.length - 1] : who || (e.x != null ? e : null);
    if (far && /move|hit|skill|gather|crate|geyser|boom|spore|curl|flee|burn/.test(e.t)) follow(far.x, far.y);
    switch (e.t) {
      case "move": e.sx = v.x; e.sy = v.y; e.n = 0; break;
      case "phase": b.enemy = e.side === 1; if (!e.calm) b.banner = { text: e.side ? "몬스터 차례" : e.turn + "번째 차례", c: e.side ? "#ff8f9c" : "#ffd59e", t: 0 }; GB.sfx.play(e.side ? "foe" : "good"); hud(); break;
      case "aware": e.uids.forEach(function (k) { b.V[k].awake = true; pop(k, "!", "#ffe08a", true); }); GB.sfx.play("foe"); logLine("몬스터들이 알아챘어요!"); break;
      case "face": v.fx = e.fx; v.fy = e.fy; break;
      case "skill": pop(e.u, BD.SKILL[e.id].icon + " " + BD.SKILL[e.id].name, "#ffe08a"); GB.sfx.play({ taunt: "shout", cheer: "cheer", heal: "heal", bite: "heal", cleanse: "heal", veil: "heal", sauce: "cheer" }[e.id] || "swish"); logLine(J(nm(e.u), "이/가") + " " + J(BD.SKILL[e.id].name, "을/를") + " 썼어요"); break;
      case "text": pop(e.uid, e.text, e.c); break;
      case "heal": v.hp = e.hp; pop(e.u, "+" + e.n, "#9df5b5", true); logLine(nm(e.u) + " 체력 +" + e.n); break;
      case "push": e.sx = v.x; e.sy = v.y; break;
      case "spore": b.puffs.push({ x: e.x, y: e.y, t: 0, c: "#d9a6f2", r: 1.5 }); GB.sfx.play("spore"); break;
      case "sleep": v.sleep = true; pop(e.u, "💤 잠들었어요", "#e6c8ff"); logLine(J(nm(e.u), "이/가") + " 포자에 잠들었어요"); break;
      case "fog": e.cells.forEach(function (c) { b.fog[R.key(c.x, c.y)] = 2; }); GB.sfx.play("steam"); break;
      case "gather": v.fx = e.fx; v.fy = e.fy; b.shakeG = { k: e.k, v: 1 }; GB.sfx.play("swish"); break;
      case "geyser": b.erupt = { cells: e.cells, p: 0 }; b.quake = 0.18; GB.sfx.play("fire"); logLine("불샘이 솟았어요"); break;
      case "boom": delete b.cover[R.key(e.x, e.y)]; b.quake = 0.35; b.puffs.push({ x: e.x, y: e.y, t: 0, c: "#ffb04a", r: 1.7 }, { x: e.x, y: e.y, t: 0, c: "#ffe9a8", r: 1, spark: true }); GB.sfx.play("bighit"); logLine("가스통이 터졌어요"); if (navigator.vibrate) navigator.vibrate(30); break;
      case "burn": v.hp = e.hp; v.flash = 1; v.shake = 1; pop(e.u, "−" + e.dmg, e.el === "fire" ? "#ffb04a" : "#ffe08a", true); GB.sfx.play(e.el === "fire" ? "fire" : "thud"); logLine(nm(e.u) + " 체력 −" + e.dmg); break;
      case "clear": b.banner = { text: "무리 하나 끝! 숨 고르기", c: "#c4f5d3", t: 0 }; GB.sfx.play("good"); break;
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
      b.floats.push({ x: e.x, y: e.y, text: J2(CN[e.id], "이/가") + (e.broke ? " 부서졌어요" : " " + e.hp + "/30"), c: "#ffe2b0", t: 0 }); logLine(J2(CN[e.id], "이/가") + (e.broke ? " 부서졌어요" : " 금이 갔어요 (" + e.hp + "/30)")); return;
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
    if (e.t === "gather") {
      b.shakeG.v = Math.max(0, 1 - p * 2); v.act = { k: "t", p: p };
      if (p >= 0.45 && !e.done) { e.done = true; if (b.gath[e.k]) b.gath[e.k].n = e.left; GB.sfx.play("pop"); pop(e.u, ingName(e.id) + " +" + e.n, "#c4f5d3", true); logLine(GB.ui.josa(ingName(e.id), "을/를") + " 땄어요"); }
    }
    if (e.t === "geyser") b.erupt.p = p;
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
    if (e.t === "geyser") b.erupt = null;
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
    b.reach = R.reach(b.S, u, R.stepsLeft(u)); follow(u.x, u.y);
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
    var S = R.clone(b.S), v = R.get(S, u.uid), q = R.un(p.k); v.x = q.x; v.y = q.y; v.face = false;
    p.seen = R.seenAt(S, v).map(function (m) { return m.grp; }); S.units.forEach(function (m) { if (m.side && p.seen.indexOf(m.grp) >= 0) m.awake = true; }); b.hyp = R.intents(S);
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

  function gatherSpot(u, gk) {        // 그 열매를 딸 수 있는 가장 가까운 칸 (안 들키는 칸 먼저)
    var best = null;
    Object.keys(b.reach).forEach(function (k) { if (!stand(k) || u.ap - b.reach[k].d < 1 || !R.pickOk(b.S, u, gk, R.un(k))) return; var v = b.reach[k].d + (R.seenAt(b.S, R.un(k)).length ? 0.5 : 0); if (!best || v < best.v) best = { k: k, v: v }; });
    return best && best.k;
  }
  function follow(x, y) { if (!b || !V.visible(xy(x, y), g.w * 0.75)) { if (b) b.camT = V.target(x, y); } }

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
    b.cells = {}; for (var x = 0; x < g.W; x++) for (var y = 0; y < g.H; y++) if (R.itemOk(b.S, u, i, { x: x, y: y })) b.cells[R.key(x, y)] = 1;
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
    else if (p.kind === "gather") { ev = goTo(u, p.k).concat(R.gather(b.S, u, p.gk) || []); b.again = p.gk; }
    else if (p.kind === "crate") ev = goTo(u, p.k).concat(R.crate(b.S, u, p.x, p.y) || []);
    b.mode = null; b.pend = null;
    play(ev, after); hud(); scene.panel();
  }
  function after() { var n = b.nextSel; b.nextSel = null; if (n) b.sel = n; reachNow();
    var u = sel(), a = b.again; b.again = null;
    if (a && u && u.ap >= 1 && !b.S.over && R.pickOk(b.S, u, a)) { b.pend = { kind: "gather", k: R.key(u.x, u.y), gk: a, more: true }; hypo(); }      // 더 딸 수 있으면 이어서 누르기만
  }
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
    if (p && ((p.kind === "foe" && (o && o.uid === p.t || p.k === k)) || (p.kind === "move" && p.k === k) || (p.kind === "ally" && o && o.uid === p.t) || (p.kind === "crate" && p.x === x && p.y === y) || (p.kind === "gather" && (p.gk === k || p.k === k && !p.more)) || (p.kind === "item" && (p.t ? o && o.uid === p.t : p.x != null ? p.x === x && p.y === y : o === u)))) { confirm(); return; }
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
    var c = b.S.cover[k], G = b.S.gath[k];
    if (G && G.n > 0 && u && !u.sleep) {
      var sp = gatherSpot(u, k); if (sp) { b.mode = null; setPend({ kind: "gather", k: sp, gk: k }); return; }
      if (c || !b.reach[k]) { GB.ui.toast(CN[G.id] + ": " + GB.ui.josa(ingName(G.ing), "을/를") + " " + G.n + "번 딸 수 있어요. " + (u.ap < 1 ? "행동력이 없어요" : "이번 차례에는 안 닿아요")); return; }
    }
    if (c && u) {
      if (R.breakable(c) && !u.acted) {
        var bk = null;
        Object.keys(b.reach).forEach(function (q) { if (stand(q) && u.ap - b.reach[q].d >= 2 && R.inRange(b.S, R.un(q), { x: x, y: y }, R.weaponSpec(u)) && (!bk || b.reach[q].d < b.reach[bk].d)) bk = q; });
        if (bk) { b.mode = null; setPend({ kind: "crate", x: x, y: y, k: bk }); return; }
      }
      GB.ui.toast(CN[c.id] + (c.g ? (c.kind === "full" ? ": 다 땄어요. 완전 엄폐로 써요 (맞을 확률 −50%)" : ": 다 땄어요. 반 엄폐로 써요 (맞을 확률 −25%)") : c.gas ? ": 치면 터져서 둘레 여덟 칸 모두 피해 " + R.RULE.blast : c.kind === "full" ? ": 완전 엄폐 (맞을 확률 −50%)" : ": 반 엄폐 (맞을 확률 −25%), 쳐서 부술 수 있어요")); return;
    }
    if (u && b.reach[k] && b.reach[k].d && stand(k)) { b.mode = null; setPend({ kind: "move", k: k }); return; }
    if (p || b.mode) { b.mode = null; b.pend = null; b.hyp = null; refresh(); return; }
    var T = b.S.ter[k]; if (T) GB.ui.toast(M2.TER[T].name + ": " + M2.TER[T].text, 2600);
  }

  // ── 미리보기 (아래 상태 자리에 대신 나와요) ────────────
  function card() {
    var el = dom.pv; if (!el) return;
    var p = b.pend, u = sel();
    el.innerHTML = ""; dom.info.classList.remove("has-pv");
    if (!p || b.busy) return;
    var rows = [], pos = null, dots = function (n) { return "행동력 " + n; };
    if (p.kind === "foe") {
      var t = R.get(b.S, p.t), c = p.spots[p.k], how = { el: p.finish ? "fire" : p.skill ? BD.SKILL[p.skill].el : u.el, dir: c.dir, crit: false }, star = R.lootStar(b.S, t, how), nm0 = ingName(BD.MON[t.key].loot[0].id);
      pos = t;
      if (c.soak) rows = [["big", "불은 안 통해요"], ["", "불을 먹고 체력을 채워요. 다른 공격을 써 보세요"]];
      else if (p.finish) rows = [["big", "불로 마무리 · 꼭 쓰러져요"], ["", nm0 + " " + starText(R.lootStar(b.S, t, { el: "fire" })) + " (익은 재료)"]];
      else {
        rows.push(["big " + c.dir, (p.skill ? BD.SKILL[p.skill].name + " · " : "") + DIRNAME[c.dir] + "에서 · 명중 " + Math.round(c.hit * 100) + "%"]);
        rows.push(["", "피해 " + (c.lo === c.hi ? c.lo : c.lo + "~" + c.hi) + (c.hits > 1 ? " ×" + c.hits : "") + " · 치명타 " + Math.round(c.crit * 100) + "%" + (c.weak ? " · 약점!" : "") + (c.shell ? " · 껍데기" : "") + (c.claw ? " · 집게가 막음" : "") + (c.cover ? " · " + (CN[c.coverId] || "엄폐") + " " + (c.cover === "full" ? "−50%" : "−25%") : "") + (c.dh ? (c.dh > 0 ? " · 위에서 +" : " · 아래에서 −") + Math.abs(c.dh) * 10 + "%" : "")]);
        if (R.alive(b.S, 1).length === 1 && c.ev >= t.hp * 0.8 && Object.keys(b.S.gath).some(function (k) { return b.S.gath[k].n > 0; })) rows.push(["warn", "마지막 몬스터! 잡으면 남은 열매는 두고 가요"]);
        rows.push(["loot", "잡으면 " + nm0 + " " + starText(star) + (star < 3 && how.el === "slash" ? " · 치명타면 ★★★" : "")]);
      }
    } else if (p.kind === "info") {
      var m = R.get(b.S, p.t), M = BD.MON[m.key]; pos = m;
      rows = [["big", m.name + " · 체력 " + m.hp + "/" + m.max], ["", "약점 " + BD.EL[M.weak].icon + " " + BD.EL[M.weak].name + " · " + M.loot.map(function (l) { return ingName(l.id); }).join(", ")], ["", M.tip]];
      if (!m.awake) rows.push(["warn", "아직 못 알아챘어요 (4칸 안, 풀숲이면 2칸 안에 들어가면 들켜요)"]); else if (u && !u.acted) rows.push(["loot", "이번 차례에는 닿지 않아요"]);
    } else if (p.kind === "move") {
      pos = R.un(p.k);
      var d = b.reach[p.k].d, th = (b.hyp || []).filter(function (q) { return q.target === u.uid; });
      var T1 = b.S.ter[p.k], dh = R.ht(b.S, R.un(p.k)) - R.ht(b.S, u), hot1 = R.hotCells(b.S)[p.k];
      rows = [["big", "걸음 " + d + " · 남는 행동력 " + (u.ap - d) + (dh ? dh > 0 ? " · 높은 곳" : " · 낮은 곳" : "")]];
      if (p.seen && p.seen.length) rows.push(["warn", "여기로 가면 들켜요!"]);
      if (hot1) rows.push(["warn", hot1 === "fire" ? "이번 차례 끝에 불샘이 솟아요 −" + R.RULE.geyser : "이번 차례 끝에 증기로 덮여요"]);
      if (th.length) rows.push(["warn", "여기 있으면 " + th.map(function (q) { return nm(q.uid) + (q.act === "spore" ? " 포자" : " " + DIRNAME[q.dir] + "에서 " + Math.round(q.calc.base)); }).join(", ")]);
      else if (!(p.seen && p.seen.length)) rows.push(["", R.quiet(b.S) ? "아직 아무도 못 알아챘어요" : "여기 있으면 나를 노리는 적이 없어요"]);
      if (T1 === "grass" || T1 === "water") rows.push(["loot", M2.TER[T1].name + ": " + M2.TER[T1].text]);
    } else if (p.kind === "gather") {
      var G1 = b.S.gath[p.gk], d1 = b.reach[p.k] ? b.reach[p.k].d : 0; pos = R.un(p.gk);
      rows = [["big", CN[G1.id] + (p.more ? " 하나 더 따기" : " 따기") + " · 행동력 " + (d1 + 1)], ["loot", ingName(G1.ing) + " +1 · " + G1.n + "번 남음"], ["", "따고 나면 행동력 " + (u.ap - d1 - 1)]];
      if (p.seen && p.seen.length) rows.push(["warn", "거기 서면 들켜요!"]);
    } else if (p.kind === "ally" || p.kind === "self") {
      var K = BD.SKILL[p.skill]; pos = p.t ? R.get(b.S, p.t) : u;
      rows = [["big", K.icon + " " + K.name + (p.t ? " → " + nm(p.t) : "")], ["", K.text]];
    } else if (p.kind === "item") {
      var q0 = b.S.items[p.i], I0 = BD.ITEM[q0.id]; pos = p.t ? R.get(b.S, p.t) : p.x != null ? { x: p.x, y: p.y } : u;
      rows = [["big", I0.name + (I0.kind === "potion" ? " " + starText(q0.star) : "") + (p.t ? " → " + nm(p.t) : "")], ["", I0.text]]; if (p.more) rows.push(["", "바로 옆 동료를 누르면 그 사람에게"]);
    } else if (p.kind === "crate") { pos = { x: p.x, y: p.y }; rows = [["big", CN[b.S.cover[R.key(p.x, p.y)].id] + " 부수기"], ["", "남은 튼튼함 " + b.S.cover[R.key(p.x, p.y)].hp + " · 피해 " + u.atk]];
      if (b.S.cover[R.key(p.x, p.y)].gas) { var near = b.S.units.filter(function (m) { return m.hp > 0 && Math.max(Math.abs((m === u ? R.un(p.k).x : m.x) - p.x), Math.abs((m === u ? R.un(p.k).y : m.y) - p.y)) <= 1; }); rows = [["big", "가스통 터뜨리기 · 둘레 피해 " + R.RULE.blast], [near.some(function (m) { return !m.side; }) ? "warn" : "loot", near.length ? "맞는 이: " + near.map(function (m) { return m.name; }).join(", ") : "지금은 맞을 이가 없어요"]]; } }
    el.appendChild(GB.ui.el("span", { class: rows[0][0], text: rows[0][1] }));
    var line = GB.ui.el("div"); rows.slice(1).forEach(function (r) { if (line.childNodes.length) line.appendChild(document.createTextNode(" · ")); line.appendChild(GB.ui.el("span", { class: r[0], text: r[1] })); }); el.appendChild(line);
    dom.info.classList.add("has-pv");
  }

  // ── 위쪽(차례, 다음 몬스터)과 왼쪽(우리 편, 위험·배속·자동) ───────────
  function hud() {
    if (!dom.top) return; var ui = GB.ui, px = 46 * GB.layout.u() - 6;
    dom.top.innerHTML = ""; dom.mates.innerHTML = "";
    dom.top.appendChild(ui.el("div", { class: "bt-turn plate", text: b.enemy ? "몬스터 차례" : b.S.turn + "차례" }));
    var foes = R.order(b.S).concat(R.alive(b.S, 1).filter(function (m) { return !m.awake; }));
    if (foes.length) dom.top.appendChild(ui.el("span", { class: "cap", text: R.quiet(b.S) ? "아직 못 알아챔" : "다음 몬스터" }));
    foes.forEach(function (u) {
      var c = ui.el("button", { type: "button", class: "bt-face" + (u.elite ? " elite" : "") + (u.awake ? "" : " b2-off"), "aria-label": u.name }), pic = GB.bart.badge(u, px);
      if (pic) c.appendChild(pic); else c.textContent = EMO[u.key] || "?";
      c.addEventListener("click", function () { b.camT = V.target(u.x, u.y); info(u); }); dom.top.appendChild(c);
    });
    b.S.units.filter(function (u) { return !u.side; }).forEach(function (u) {
      var hp = Math.max(0, b.V[u.uid] ? b.V[u.uid].hp : u.hp) / u.max, on = u.uid === b.sel && !b.enemy, pic = GB.bart.badge(u, 60 * GB.layout.u() - 6);
      var c = ui.el("button", { type: "button", class: "mt" + (on ? " on" : "") + (u.acted && u.ap <= 0 || u.sleep || u.hp <= 0 ? " done" : ""), "aria-label": u.name }, [ui.el("span", { class: "pic", text: pic ? "" : FACE[u.key] }, pic ? [pic] : []), ui.el("span", { class: "hb" + (hp <= 0.35 ? " low" : "") }, [ui.el("u", { style: "width:" + Math.round(hp * 100) + "%" })])]);
      c.addEventListener("click", function () { if (b.busy || b.auto || on || u.hp <= 0 || u.ap <= 0 || u.sleep) info(u); else select(u); }); dom.mates.appendChild(c);
    });
    function fb(icon, label, fn, on) { var x = ui.rb(icon, label, fn, "sq" + (on ? " on" : ""), 20); dom.mates.appendChild(x); return x; }
    fb("eye", "위험", function () { setPref("btDanger", !pref("btDanger", false)); marksNow(); hud(); GB.stage.requestDraw(); }, pref("btDanger", false));
    fb("", pref("btSpeed", 1) + "배", function () { var v = pref("btSpeed", 1); setPref("btSpeed", v >= 3 ? 1 : v + 1); hud(); }, pref("btSpeed", 1) > 1);
    if (b.canAuto) fb("auto", "자동", function () {
      b.auto = !b.auto; b.S.auto = b.auto; hud();
      if (b.auto && !b.busy) { b.pend = null; b.mode = null; card(); autoStep(); } else if (!b.auto) ui.toast("다음부터 직접 해요");
      scene.panel();
    }, b.auto);
    if (foes.some(function (u) { return GB.spr.waiting(u.key, "b"); })) { var h = dom.top; clearTimeout(b.hudT); b.hudT = setTimeout(function () { if (b && dom.top === h) hud(); }, 400); }      // 몬스터 그림이 오면 얼굴로 바꾸기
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
    var cnt = {}, ui = GB.ui, left = Object.keys(S.gath).reduce(function (n, k) { return n + S.gath[k].n; }, 0), P = b.params;
    S.loot.forEach(function (l) { var k = l.id + l.star; cnt[k] = cnt[k] || { id: l.id, star: l.star, n: 0 }; cnt[k].n++; });
    ui.balloon({ title: res.win ? "이겼어요! " + S.turn + "차례" : "모두 쓰러졌어요", closable: false, content: ui.el("div", { class: "b-scroll" }, [ui.text(res.win ? "맵에서 딴 것 " + S.picked + "개, 두고 온 것 " + left + "개. 시험판이라 재료는 가게에 안 들어가요." : "시험판이라 잃는 건 없어요. 언덕이나 바위를 끼고 싸워 보세요.")].concat(Object.keys(cnt).map(function (k) { var q = cnt[k]; return ui.el("div", { class: "list-item" }, [GB.bart.icon(q.id, 36), ui.el("b", { text: ingName(q.id) + " " + starText(q.star) }), ui.el("span", { text: q.n + "개" })]); }))),
      buttons: [{ label: "한 번 더", onClick: function () { GB.go("battle2", Object.assign({}, P, { seed: 0 })); } }, { label: "다른 맵", cls: "primary", onClick: function () { GB.go("labBattle"); } }] });
  }
  function helpBalloon(first) {
    var li = [["밀어서 둘러보기", "한 손가락으로 밀면 맵이 움직이고, 두 손가락으로 벌리면 커져요. 오른쪽 위에서 보는 각도도 바꿔 봐요."], ["열매와 나무는 행동력 1", "누르면 갈 칸이 뜨고, 한 번 더 누르면 가서 하나 따요. 공격과 따로라 때리고 남은 행동력으로도 돼요. 싸움이 끝나면 남은 건 두고 가요."], ["들키기 전이 기회", "몬스터는 무리마다 4칸 안에 들어오면 알아채요. 풀숲에서는 2칸이에요. 느낌표가 뜬 칸은 들키는 칸이에요."], ["높은 데가 유리해요", "한 단 위에서 치면 명중과 피해가 10% 오르고, 올려 치면 명중이 10% 떨어져요. 오르막 한 칸은 행동력 2예요."], ["빨간 화살표는 예고", "지금 차례를 끝내면 몬스터가 갈 길과 때릴 사람이에요. 빨갛게 빛나는 칸은 이번 차례 끝에 불샘이 솟아요."]];
    GB.ui.balloon({ title: "싸우는 법", content: GB.ui.el("div", { class: "b-scroll" }, li.map(function (l) { return GB.ui.el("div", { class: "list-item col" }, [GB.ui.el("b", { text: l[0] }), GB.ui.el("div", { class: "small-text", text: l[1] })]); })), buttons: [{ label: first ? "해 볼게요" : "닫기", cls: "primary" }] });
  }

    var scene = {
    title: "", assetGroup: "battle",
    help: helpBalloon,
    _debug: { b: function () { return b; }, g: function () { return g; }, xy: xy, tap: tapCell, confirm: confirm, end: endTurn, select: select },
    enter: function (p) {
      var s = GB.state.get(), map = M2.MAP.filter(function (m) { return m.id === p.map; })[0] || M2.MAP[0], party = p.party, seed = p.seed || Math.floor(Math.random() * 1e9);
      document.getElementById("app").classList.add("at-battle", "b2");
      b = { S: R.create({ map: map, party: party, week: p.week || 1, seed: seed, items: p.items || [] }), params: p, V: {}, queue: [], floats: [], puffs: [], log: [], busy: false, sel: null, mode: null, pend: null,
            room: { big: false }, onEnd: null, canAuto: true, auto: false, stop: 0, quake: 0, wait: 0, reach: {}, zoomT: 0 };
      g.mode = pref("b2Mode", "iso"); V.use(b.S); b.S.units.forEach(function (m) { GB.spr.load(m.key, "b"); });
      this.resize(GB.stage.size().w, GB.stage.size().h); V.look(3, 4);
      b.down = function (e) { if (!b) return; b.held = true; if (e.isPrimary === false) { b.press = null; return; } if (b.ring) { ringTap(); return; } var q = GB.layout.toApp(e.clientX, e.clientY); b.press = { t: 0, x: q.x, y: q.y }; };
      b.up = function () { if (b) { b.held = false; b.press = null; } };
      var cv = document.getElementById("stage"); cv.addEventListener("pointerdown", b.down); window.addEventListener("pointerup", b.up); window.addEventListener("pointercancel", b.up);
      var ui = GB.ui;
      dom = { top: ui.el("div", { class: "bt-top" }), mates: ui.el("div", { class: "mates" }), st: ui.el("button", { type: "button", class: "st", onclick: logBox }), pv: ui.el("div", { class: "pv" }), acts: ui.el("div", { class: "acts" }), main: ui.el("div", { class: "bt-main" }), end: ui.el("div", { class: "bt-sub" }) };
      dom.info = ui.el("div", { class: "bt-info" }, [dom.st, dom.pv]);
      dom.util = ui.el("div", { class: "bt-util" });
      function util() {
        dom.util.innerHTML = "";
        dom.util.appendChild(ui.rb("turn", g.mode === "iso" ? "마름모" : "네모 칸", function () { g.mode = g.mode === "iso" ? "tilt" : "iso"; setPref("b2Mode", g.mode); scene.resize(g.vw, g.vh); var u = sel(); if (u) V.look(u.x, u.y); util(); GB.sfx.play("tap"); }, "sq b2-t", 20));
        dom.util.appendChild(ui.rb("look", "전체", function () { var u = sel(); if (g.w > g.min * 1.05) { V.setW(g.min); V.look(5.5, 4); } else { V.setW(g.base); if (u) V.look(u.x, u.y); } b.camT = null; GB.sfx.play("tap"); }, "sq", 20));
        dom.util.appendChild(ui.rb("exit", "그만", quit, "sq", 20));
        dom.util.appendChild(ui.rb("gear", "", function () { GB.layout.openSettings(); }, "sq", 27));
      }
      util();
      ui.setOverlay([dom.top, dom.mates, dom.info, dom.acts, dom.end, dom.main, dom.util]);
      select(nextUnit(), true); refresh();
      b.banner = { text: map.name, c: "#ffe08a", t: 0 };
      if (!s.tips.battle2) { s.tips.battle2 = true; GB.state.save(); setTimeout(function () { if (GB.currentName === "battle2") helpBalloon(true); }, 700); }
    },
    leave: function () {
      clearTimeout(b && b.hudT); if (b) { document.getElementById("stage").removeEventListener("pointerdown", b.down); window.removeEventListener("pointerup", b.up); window.removeEventListener("pointercancel", b.up); } document.getElementById("app").classList.remove("at-battle", "b2"); dom = {}; b = null;
    },
    panel: function () {
      if (!b) return;
      if (!dom.st) return;
      var ui = GB.ui, u = sel(), S = b.S, f = GB.layout.safe(), n = 0;
      if (GB.layout.u() !== b.u) { b.u = GB.layout.u(); hud(); }                       // 접거나 펴면 얼굴 크기도
      function pips(n, m, k) { var a = []; for (var i = 0; i < Math.max(n, m); i++) a.push(ui.el("i", { class: (k || "") + (i < n ? " on" : "") })); return a; }
      dom.st.innerHTML = "";
      if (u && !b.auto) {
        dom.st.appendChild(ui.el("b", { text: u.name + " Lv" + u.lv })); dom.st.appendChild(ui.el("span", { text: "체력 " + Math.max(0, u.hp) + "/" + u.max }));
        dom.st.appendChild(ui.el("span", { class: "pp" }, ["행동력 "].concat(pips(u.ap, u.apMax)))); dom.st.appendChild(ui.el("span", { class: "pp" }, ["기력 "].concat(pips(u.ki, 3, "k"))));
      } else dom.st.appendChild(ui.el("b", { text: "자동으로 싸우는 중 · 재료 ★ 하나 낮아요" }));
      var acts = dom.acts; acts.innerHTML = "";
      function add(icon, label, fn, on, sub, cls) { n++; var x = ui.el("button", { type: "button", class: "ac" + (on ? " on" : "") }, [GB.icon(icon, 28), ui.el("span", { text: label })]); if (sub) x.appendChild(ui.el("em", { class: cls || "", text: sub })); x.addEventListener("click", function () { if (!b.busy) fn(); }); acts.appendChild(x); }
      if (u && !b.busy && !b.auto && !S.over && !u.sleep) {
        var atkOn = !b.mode;
        if (!u.acted && u.ap >= 2) {
          add(ELICON[u.el] || "sword", "공격", function () { b.mode = null; b.pend = null; refresh(); var t = bestFoe(u); if (t) aim(t); else ui.toast("이번 차례에 닿는 적이 없어요"); }, atkOn);
          u.skills.forEach(function (id) {
            if (!R.canSkill(u, id)) return;
            var K = BD.SKILL[id];
            if (K.to === "ally" && !R.alive(S, 0).some(function (v) { return allySpots(u, id, v); })) return;
            if (id === "taunt" && !R.alive(S, 1).some(function (m) { return R.dist(m, u) <= 2; })) return;
            add(SKICON[id] || ELICON[K.el] || "star", K.name, function () {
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
          if (ft) add("fire", "마무리", function () { b.mode = "finish"; aim(ft); }, b.mode === "finish");
        }
        if (S.items.length && u.ap >= 1) add("potion", "물약", function () { if (b.mode === "item") { b.mode = null; b.pend = null; refresh(); return; } b.pend = null; b.mode = null; itemBox(); }, b.mode === "item", "×" + S.items.length);
        var gk = !u.sleep && u.ap >= 1 && Object.keys(S.gath).filter(function (k) { return S.gath[k].n > 0; }).map(function (k) { var q = gatherSpot(u, k); return q && { k: k, s: q, d: b.reach[q].d }; }).filter(Boolean).sort(function (a, c) { return a.d - c.d; })[0];
        if (gk) add("leaf", "따기", function () { if (b.pend && b.pend.kind === "gather") { confirm(); return; } b.mode = null; setPend({ kind: "gather", k: gk.s, gk: gk.k }); }, b.pend && b.pend.kind === "gather", String(gk.d + 1), "ap");
        if (!u.acted && u.ap >= 1) add("shield", "지키기", function () { simple(R.guard(S, u)); });
        if (!u.acted && u.ap >= 2 && S.week >= 2) add("look", "경계", function () { simple(R.watch(S, u)); });
        add("turn", "방향", function () { b.pend = null; b.mode = b.mode === "face" ? null : "face"; card(); scene.panel(); GB.stage.requestDraw(); }, b.mode === "face");
      }
      // 줄 수에 맞춰 단추 높이를 정해서 위 설정 단추와 안 겹치게
      var col = n > 6 && f.H < 560 ? 3 : 2; acts.style.gridTemplateColumns = "repeat(" + col + ",1fr)"; acts.style.width = col === 3 ? Math.max(204, 252 * f.u) + "px" : "";
      var rows = Math.ceil(n / col), room = f.H - f.t - 56 * f.u - 10 - (f.hole ? Math.max(f.brx, f.b + 72 * f.u) : f.b) - 134 * f.u; acts.style.gridAutoRows = Math.floor(Math.min(68 * f.u, room / Math.max(1, rows) - 8)) + "px";
      var p = b.pend, big = p && p.kind !== "info" && !b.busy;
      var label = big ? { item: p.kind === "item" ? BD.ITEM[S.items[p.i].id].name + " 쓰기" : "", move: "여기로 이동", gather: "따기", foe: p.finish ? "불로 마무리" : p.skill ? BD.SKILL[p.skill].name + " 쓰기" : "공격하기", ally: p.skill ? BD.SKILL[p.skill].name + " 쓰기" : "", self: p.skill ? BD.SKILL[p.skill].name + " 쓰기" : "", crate: p.kind === "crate" && S.cover[R.key(p.x, p.y)] ? CN[S.cover[R.key(p.x, p.y)].id] + " 부수기" : "" }[p.kind] : "차례 끝내기";
      var icon = !big ? "flag" : p.kind === "move" ? "foot" : p.kind === "gather" ? "leaf" : p.kind === "item" ? "potion" : p.kind === "crate" ? "blunt" : p.finish ? "fire" : p.skill ? SKICON[p.skill] || "star" : ELICON[u.el] || "sword";
      var main = ui.rb(b.busy ? null : icon, b.busy ? (b.enemy ? "몬스터 차례…" : "…") : label, function () { if (big) confirm(); else endTurn(); }, "big " + (big ? "or" : "blue"), 40);
      if (b.busy || b.auto) main.setAttribute("disabled", "");
      var left = R.alive(S, 0).filter(function (x) { return !x.acted && x.ap > 0 && !x.sleep; });
      if (!big && !b.busy && left.length) main.appendChild(ui.el("span", { class: "sub", text: left.length + "명 남음" }));
      if (b.busy && b.enemy) main.appendChild(ui.el("span", { class: "sub", text: "꾹 눌러 빨리" }));
      dom.main.innerHTML = ""; dom.main.appendChild(main);
      dom.end.innerHTML = ""; if (p && !b.busy || b.mode && !b.busy) dom.end.appendChild(ui.rb("close", "취소", function () { b.pend = null; b.mode = null; b.hyp = null; refresh(); }, "mid", 24));
    },
    resize: function (w, h) {
      var f = GB.layout.safe(); if (!b) return;
      V.resize(w, h, { l: f.l + 60 * f.u + 8, r: f.r + Math.max(126, 156 * f.u) + 8, t: f.t + 46 * f.u + 4, b: f.b + 54 * f.u + 8 }, g.S === b.S && b.sized === g.mode); b.sized = g.mode;
    },
    update: function (dt, t) {
      if (!b) return false;
      if (b.ring) { b.ring.t += dt; if (b.ring.t > 1.05) { b.ring.t = 9; ringTap(); } return true; }
      if (b.stop > 0) { b.stop -= dt; return true; }
      var sp = rate(), left = dt * sp;
      if (b.press && !b.busy && (b.press.t += dt) > 0.45) { var o = unitAt(b.press.x, b.press.y); b.press = null; if (o) { b.noTap = true; info(o); } }
      if (b.zoomT > 0) b.zoomT -= dt;
      if (b.camT) { var kk = Math.min(1, dt * 7 * Math.max(1, sp * 0.7)), ex = b.camT.x - g.cx, ey = b.camT.y - g.cy; g.cx += ex * kk; g.cy += ey * kk; if (Math.abs(ex) + Math.abs(ey) < 0.01) b.camT = null; }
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
    tap: function (x, y) {
      if (!b) return; if (b.noTap) { b.noTap = false; return; }
      if (b.ring || b.busy || b.auto || b.S.over || b.wait > 0) return; var p = b.pend;
      var ed = (b.edge || []).filter(function (e) { return Math.hypot(e.x - x, e.y - y) < 24; })[0]; if (ed) { b.camT = V.target(ed.u.x, ed.u.y); return; }
      var c = V.hit(x, y, function (X, Y) { var q = R.key(X, Y); return R.at(b.S, X, Y) || b.reach[q] && b.reach[q].d && stand(q) || p && p.kind === "foe" && p.spots[q] || b.mode === "item" && b.cells && b.cells[q]; }), k = c && R.key(c.x, c.y), o = unitAt(x, y);
      // 칸을 먼저 보고, 갈 수 있는 칸이 아니면 그 자리에 몸이 보이는 사람·몬스터로
      var active = c && (R.at(b.S, c.x, c.y) || (p && p.kind === "foe" && p.spots[k]) || (b.mode === "item" && b.cells && b.cells[k]) || b.mode === "face" || (!o && true) || (b.reach[k] && b.reach[k].d && stand(k) && (y > V.xy(o.x, o.y).y || Math.abs(x - V.xy(o.x, o.y).x) > g.s * 0.2 || y < V.xy(o.x, o.y).y - g.s * 0.72)));
      if (!active && o) c = { x: o.x, y: o.y };
      if (!c) { var gt = tallAt(x, y); if (gt) c = gt; } else if (!R.at(b.S, c.x, c.y) && !b.S.cover[k] && !(b.reach[k] && b.reach[k].d) && !b.mode) c = tallAt(x, y) || c;
      if (c) tapCell(c.x, c.y); else if (p || b.mode) { b.pend = null; b.mode = null; b.hyp = null; refresh(); }
    },
    drag: function (dx, dy) { if (!b) return; b.press = null; b.camT = null; V.drag(dx, dy); },
    zoom: function (f, x, y) { if (!b) return; b.press = null; b.camT = null; b.zoomT = 0.18; V.zoom(f, x, y); },
  };
  function unitAt(x, y) {                    // 몸이 보이는 자리로 찾기 (앞에 선 사람 먼저)
    var best = null; b.S.units.forEach(function (u) { if (u.hp <= 0) return; var c = xy(u.x, u.y); if (Math.abs(x - c.x) < g.s * 0.3 && y < c.y + g.s * 0.12 && y > c.y - g.s * 0.95 && (!best || V.depth(u.x, u.y) > V.depth(best.x, best.y))) best = u; }); return best;
  }
  function tallAt(x, y) {                    // 나무 잎이나 바위 윗부분을 눌러도 그 칸으로
    var best = null; Object.keys(b.S.cover).forEach(function (k) { var q = R.un(k), c = xy(q.x, q.y), h = b.S.cover[k].kind === "full" ? 1.15 : 0.6; if (Math.abs(x - c.x) < g.s * 0.34 && y < c.y && y > c.y - g.s * h && (!best || V.depth(q.x, q.y) > V.depth(best.x, best.y))) best = q; }); return best;
  }
  function bestFoe(u) {
    var best = null;
    R.alive(b.S, 1).forEach(function (m) { var s = spots(u, m); if (!s.best) return; var c = s.list[s.best], v = Math.min(m.hp, c.ev) + (c.ev >= m.hp ? 20 : 0); if (!best || v > best.v) best = { v: v, m: m }; });
    return best && best.m;
  }
  var ELICON = { slash: "sword", blunt: "blunt", fire: "fire", ice: "ice" };
  var SKICON = { cheer: "horn", overheat: "fire", tray: "blunt", bite: "heart", slash: "sword", taunt: "horn", headbutt: "rock", cover: "guard", brace: "shield", heal: "heart", veil: "star", frost: "ice", cleanse: "leaf", sauce: "potion", fullcourse: "sword" };
  function logBox() {
    var ui = GB.ui; ui.balloon({ title: "전투 기록", content: ui.el("div", { class: "b-scroll" }, (b.log.length ? b.log.slice(-40) : ["아직 없어요"]).map(function (l) { return ui.el("div", { class: "small-text", text: l }); })), buttons: [{ label: "닫기" }] });
  }
  function quit() {
    GB.ui.confirm("이 맵을 그만할까요?", "맵 고르는 화면으로 돌아가요.", "그만하기", function () { GB.go("labBattle"); });
  }

  // ── 그리기 ─────────────────────────
  function txt(ctx, s, x, y, size, color, align) { ctx.font = GB.font(size); ctx.textAlign = align || "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round"; ctx.lineWidth = Math.max(3, size * 0.26); ctx.strokeStyle = "rgba(14,12,34,.92)"; ctx.strokeText(s, x, y); ctx.fillStyle = color || "#fff"; ctx.fillText(s, x, y); }
  function arrow(ctx, pts, color, lw, dash, head) {
    ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = lw; ctx.lineCap = "round"; ctx.lineJoin = "round"; if (dash) ctx.setLineDash(dash);
    ctx.beginPath(); pts.forEach(function (p, i) { if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }); ctx.stroke(); ctx.setLineDash([]);
    if (head !== false && pts.length > 1) { var a = pts[pts.length - 2], z = pts[pts.length - 1], an = Math.atan2(z.y - a.y, z.x - a.x), s = lw * 2.6; ctx.beginPath(); ctx.moveTo(z.x + Math.cos(an) * s * 0.6, z.y + Math.sin(an) * s * 0.6); ctx.lineTo(z.x + Math.cos(an + 2.5) * s, z.y + Math.sin(an + 2.5) * s); ctx.lineTo(z.x + Math.cos(an - 2.5) * s, z.y + Math.sin(an - 2.5) * s); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  }
  function sd(dx, dy) { var f = V.flat(dx, dy); return { x: f.x * g.w, y: f.y * g.w }; }                 // 판의 한 칸이 화면에서 어느 쪽인지
  function uxy(v, lunge) { return V.xy(v.x + (lunge ? v.lx : 0), v.y + (lunge ? v.ly : 0), V.hAt(v.x, v.y)); }
  function cellsBy() { if (b.order && b.orderMode === g.mode) return b.order; var l = []; for (var x = 0; x < g.W; x++) for (var y = 0; y < g.H; y++) l.push({ x: x, y: y, k: R.key(x, y), d: V.depth(x, y) }); b.orderMode = g.mode; return b.order = l.sort(function (a, c) { return a.d - c.d; }); }

  function draw(ctx, w, h, t) {
    var S = b.S, s = g.s, cw = g.w, u = sel(), p = b.pend, live = !b.busy && !S.over && !b.auto, marks = {}, objs = [];
    if (V.stale() && !(b.zoomT > 0)) V.bake(Math.min(window.devicePixelRatio || 1, 2));
    function mark(k, color, pad, stroke, lw) { if (typeof k !== "string") k = R.key(k.x, k.y); (marks[k] = marks[k] || []).push([color, pad == null ? 2 : pad, stroke, lw || 2.5]); }
    function obj(d, o, f) { objs.push({ d: d, o: o, f: f }); }
    V.sky(ctx, w, h, t);
    ctx.save();
    if (b.quake > 0) ctx.translate(Math.sin(t * 90) * b.quake * 14, Math.cos(t * 70) * b.quake * 10);

    // 이번 차례 끝에 솟는 자리
    var hc = S.over ? {} : R.hotCells(b.S), pul = 0.5 + 0.5 * Math.sin(t * 5);
    if (!b.busy) Object.keys(hc).forEach(function (k) { mark(k, hc[k] === "fire" ? "rgba(255,70,40," + (0.3 + 0.16 * pul).toFixed(2) + ")" : "rgba(235,242,255," + (0.2 + 0.12 * pul).toFixed(2) + ")", 1, hc[k] === "fire" ? "#ff6b45" : "#dfe8ff", 2); });
    if (b.danger && live) {
      Object.keys(b.danger).forEach(function (k) { mark(k, "rgba(255,80,100,.26)", 1); });
      if (b.sight) Object.keys(b.sight).forEach(function (k) { mark(k, "rgba(255,214,90,.24)", 1); });
    }
    if (u && live && b.mode !== "face") Object.keys(b.reach).forEach(function (k) { if (b.reach[k].d && stand(k)) mark(k, p && p.kind === "foe" ? "rgba(110,200,255,.24)" : "rgba(90,195,255,.46)", 2, "rgba(200,240,255,.85)", 1.5); });
    if (live && p && p.kind === "foe") Object.keys(p.spots).forEach(function (k) { var c = p.spots[k]; mark(k, { front: "rgba(255,255,255,.26)", side: "rgba(255,217,90,.4)", back: "rgba(255,100,120,.48)" }[c.dir], 2, DIRCOL[c.dir], k === p.k ? 4 : 2); });
    if (live && p && (p.kind === "move" || p.kind === "gather" || p.kind === "crate") && p.k) mark(p.k, "rgba(255,217,140,.55)", 2, "#ffe08a", 4);
    if (live && b.mode === "item" && b.cells && BD.ITEM[(S.items[b.item] || {}).id] && BD.ITEM[S.items[b.item].id].to === "cell") Object.keys(b.cells).forEach(function (k) { mark(k, "rgba(139,232,168,.4)", 2, "#9df5b5", 1.5); });
    if (live && p && p.kind === "item") mark(p.x != null ? p : p.t ? R.get(S, p.t) : u, p.x != null ? "rgba(255,217,140,.5)" : null, 2, p.x != null ? "#ffe08a" : "#9df5b5", 4);
    if (live && p && p.kind === "ally") mark(R.get(S, p.t), null, 2, "#9df5b5", 4);
    if (live && p && p.kind === "foe") mark(R.get(S, p.t), "rgba(255,90,110,.3)", 2, "#ff6f80", 3.5);
    if (live && p && p.kind === "crate" && S.cover[R.key(p.x, p.y)] && S.cover[R.key(p.x, p.y)].gas) for (var gi = -1; gi <= 1; gi++) for (var gj = -1; gj <= 1; gj++) mark({ x: p.x + gi, y: p.y + gj }, "rgba(255,120,60,.4)", 2, "#ff8f6b", 2);
    S.units.forEach(function (m) {           // 몸을 만 아르마딜로가 굴러올 줄
      if (!m.side || m.hp <= 0 || !m.roll || !live) return; var X = m.x, Y = m.y, hh = R.ht(S, m);
      for (var i = 0; i < 5; i++) { X += m.roll.x; Y += m.roll.y; var q = { x: X, y: Y }; if (X < 0 || Y < 0 || X >= g.W || Y >= g.H || b.cover[R.key(X, Y)] || R.ht(S, q) > hh || R.ter(S, q) === "deep") break; hh = R.ht(S, q); mark(q, "rgba(255,120,80," + (0.24 + 0.1 * Math.sin(t * 5)).toFixed(2) + ")", 3, "#ff8f6b", 2); }
    });
    var its = live ? (b.hyp || b.intents || []) : [];
    its.forEach(function (it) { if (it.act !== "spore") return; for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) mark({ x: it.to.x + dx, y: it.to.y + dy }, "rgba(200,130,240,.26)", 3); });

    // 칸 위에 서 있는 것들
    Object.keys(b.gath).forEach(function (k) { var q = R.un(k), G = b.gath[k], c = V.xy(q.x, q.y); if (G.n > 0 || b.cover[k] || G.id !== "g_drop" && G.id !== "g_ember") obj(V.depth(q.x, q.y), 1, function () { V.gath(ctx, G, c.x, c.y + s * 0.1, s, t, b.shakeG && b.shakeG.k === k ? b.shakeG.v : 0); }); });
    Object.keys(b.cover).forEach(function (k) { var cv = b.cover[k]; if (cv.g) return; var q = R.un(k), c = V.xy(q.x, q.y); obj(V.depth(q.x, q.y), 1, function () { if (cv.gas) V.gas(ctx, c.x, c.y + s * 0.12, s, t); else GB.bart.cover(ctx, cv, c.x, c.y - s * 0.26, s); }); });
    Object.keys(S.ter).forEach(function (k) { if (S.ter[k] !== "grass") return; var q = R.un(k), d = V.depth(q.x, q.y); obj(d, 0, function () { V.grass(ctx, q.x, q.y, t, false); }); obj(d, 3, function () { V.grass(ctx, q.x, q.y, t, true); }); });
    S.units.forEach(function (x) {
      var v = b.V[x.uid]; if (!v || v.alpha <= 0) return;
      obj(Math.ceil(V.depth(v.x, v.y) - 1e-3), 2, function () { drawUnit(ctx, x, v, uxy(v, true), t, u === x && live); });
    });
    objs.sort(function (a, c) { return a.d - c.d || a.o - c.o; });
    // 땅을 뒤에서 앞으로 붙이면서 그 줄에 선 것을 바로 위에
    var oi = 0, cs = cellsBy(), i = 0;
    while (i < cs.length) {
      var d = cs[i].d, j = i;
      for (; j < cs.length && cs[j].d === d; j++) {
        var c0 = cs[j], pt = V.xy(c0.x, c0.y), on = pt.x > -cw && pt.x < w + cw && pt.y > -cw && pt.y < h + cw * 1.6; if (!on) continue;
        V.ground(ctx, c0.x, c0.y);
        (marks[c0.k] || []).forEach(function (q) { V.path(ctx, c0.x, c0.y, q[1]); if (q[0]) { ctx.fillStyle = q[0]; ctx.fill(); } if (q[2]) { ctx.strokeStyle = q[2]; ctx.lineWidth = q[3]; ctx.stroke(); } });
        V.terrain(ctx, c0.x, c0.y, t, hc[c0.k]);
        if (live && u && b.seen && b.seen[c0.k] && (!p || p.kind === "move" || p.kind === "gather")) { var e0 = V.xy(c0.x, c0.y); txt(ctx, "!", e0.x, e0.y, Math.max(14, s * 0.28), "#ffe08a"); }
      }
      for (; oi < objs.length && objs[oi].d <= d; oi++) objs[oi].f();
      i = j;
    }
    Object.keys(b.fog).forEach(function (k) { var q = R.un(k), c = V.xy(q.x, q.y); ctx.save(); for (var i = 0; i < 3; i++) { ctx.globalAlpha = 0.34; ctx.fillStyle = "#eef4ff"; ctx.beginPath(); ctx.ellipse(c.x + s * (-0.24 + i * 0.24) + Math.sin(t + i + q.x) * 3, c.y - s * (0.08 + (i % 2) * 0.18), s * 0.36, s * 0.22, 0, 0, 7); ctx.fill(); } ctx.restore(); });

    S.units.forEach(function (x) { var v = b.V[x.uid]; if (v && v.alpha > 0 && x.hp > 0) drawFace(ctx, x, v, uxy(v, false)); });
    // 가는 길, 몬스터 예고
    if (live && p && p.k && u && b.reach[p.k] && b.reach[p.k].d) arrow(ctx, [xy(u.x, u.y)].concat(R.pathTo(b.reach, p.k).map(function (q) { return xy(q.x, q.y); })), "#ffe9a8", Math.max(3, s * 0.07));
    its.forEach(function (it) {
      var m = R.get(S, it.uid); if (!m || !it.path.length) return;
      arrow(ctx, [xy(it.from.x, it.from.y)].concat(it.path.map(function (q) { return xy(q.x, q.y); })), it.act === "move" ? "rgba(255,200,206,.8)" : "rgba(255,100,118,.98)", Math.max(2.5, s * 0.05), [s * 0.1, s * 0.1], false);
      if (it.act !== "wait") { var e = xy(it.to.x, it.to.y); ctx.save(); ctx.strokeStyle = "rgba(255,120,135,.95)"; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.ellipse(e.x, e.y, s * 0.32, s * 0.17, 0, 0, 7); ctx.stroke(); ctx.restore(); }
    });
    // 앞·옆·뒤 글자와 명중률
    if (live && p && p.kind === "foe") Object.keys(p.spots).forEach(function (k) {
      var q = R.un(k), c = xy(q.x, q.y), z = p.spots[k], big = k === p.k; if (Object.keys(p.spots).length > 8 && !big && g.w < 66) { txt(ctx, Math.round(z.hit * 100) + "%", c.x, c.y, Math.max(12, s * 0.23), DIRCOL[z.dir]); return; }
      txt(ctx, DIRNAME[z.dir], c.x, c.y - s * 0.12, Math.max(13, s * (big ? 0.3 : 0.25)), DIRCOL[z.dir]); txt(ctx, Math.round(z.hit * 100) + "%", c.x, c.y + s * 0.15, Math.max(12, s * (big ? 0.26 : 0.22)), "#fff");
    });
    // 서는 칸 둘레 엄폐 방패 (엄폐물과 언덕 턱)
    if (live && u) { var q1 = p && p.k ? R.un(p.k) : u, h1 = R.ht(S, q1); R.DIRS.forEach(function (d) { var n = { x: q1.x + d[0], y: q1.y + d[1] }, c = b.cover[R.key(n.x, n.y)], dh = R.ht(S, n) - h1, kind = c && dh >= 0 ? c.kind : null; if (dh === 1) kind = c ? "full" : "half"; if (dh >= 2) kind = "full"; if (!kind) return; var o = xy(q1.x, q1.y), v = sd(d[0], d[1]); GB.bart.shield(ctx, o.x + v.x * 0.5, o.y + v.y * 0.5, s * 0.14, kind === "full"); }); }
    // 예고: 누구를 어느 쪽에서
    var hits = {};
    its.forEach(function (it) {
      var tagOf = { curl: "몸 말기", crash: "굴러가요", flee: "달아나요", dizzy: "어지러움", bait: "미끼로" }[it.act];
      if (tagOf) { var zz = xy(it.to.x, it.to.y); txt(ctx, tagOf, zz.x, zz.y, Math.max(13, s * 0.22), "#ffe08a"); }
      if (!it.target) return;
      var tu = R.get(S, it.target), pos = tu.uid === b.sel && p && p.k && b.hyp ? R.un(p.k) : tu, z = xy(pos.x, pos.y), a = xy(it.to.x, it.to.y), up = s * 0.2;
      arrow(ctx, [{ x: a.x + (z.x - a.x) * 0.25, y: a.y - up + (z.y - a.y) * 0.25 }, { x: a.x + (z.x - a.x) * 0.62, y: a.y - up + (z.y - a.y) * 0.62 }], it.act === "spore" ? "#d79af5" : "#ff6f80", Math.max(3.5, s * 0.075));
      if (p && p.kind === "foe") return;
      var q0 = hits[it.target] = hits[it.target] || { z: z, v: 0, d: "front", sleep: false };
      if (it.act === "spore") q0.sleep = true; else { q0.v += Math.round(it.calc.base); if (it.dir === "back" || it.dir === "side" && q0.d === "front") q0.d = it.dir; }
    });
    S.units.forEach(function (x) { var v = b.V[x.uid]; if (v && v.alpha > 0) drawBar(ctx, x, v, uxy(v, true)); });
    Object.keys(hits).forEach(function (k) {
      var q = hits[k], tx = (q.v ? DIRNAME[q.d] + " −" + q.v : "") + (q.sleep ? (q.v ? " " : "") + "💤" : ""), fs = Math.max(13, s * 0.19), y = q.z.y + s * 0.26; ctx.font = GB.font(fs); var tw = ctx.measureText(tx).width + 14;
      GB.assets.roundRect(ctx, q.z.x - tw / 2, y - fs * 0.72, tw, fs * 1.44, fs * 0.72); ctx.fillStyle = "#c93a4c"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#fff"; ctx.stroke(); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#fff"; ctx.fillText(tx, q.z.x, y + 1);
    });
    if (live && b.mode === "face" && u) R.DIRS.forEach(function (d) { var o = xy(u.x, u.y), v = sd(d[0], d[1]), on = u.fx === d[0] && u.fy === d[1]; ctx.beginPath(); ctx.arc(o.x + v.x, o.y + v.y, s * 0.29, 0, 7); ctx.fillStyle = on ? "#ffd59e" : "rgba(20,24,56,.94)"; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = "#fff"; ctx.stroke(); arrow(ctx, [{ x: o.x + v.x * 0.86, y: o.y + v.y * 0.86 }, { x: o.x + v.x * 1.08, y: o.y + v.y * 1.08 }], on ? "#3a2208" : "#fff", s * 0.07); });
    // 날아가는 것, 반짝임, 숫자
    if (b.shotFx) { var f0 = V.xy(b.shotFx.a.x, b.shotFx.a.y), f1 = V.xy(b.shotFx.b.x, b.shotFx.b.y), fp = b.shotFx.p; ctx.beginPath(); ctx.arc(f0.x + (f1.x - f0.x) * fp, f0.y + (f1.y - f0.y) * fp - s * 0.4 - Math.sin(fp * Math.PI) * s * 0.2, s * 0.12, 0, 7); ctx.fillStyle = { ice: "#bfeaff", blunt: "#eef2ff", fire: "#ffb04a" }[b.shotFx.el] || "#e8f4ff"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#231a33"; ctx.stroke(); }
    if (b.erupt) { var er = b.erupt; er.cells.forEach(function (q, i) { var c = V.xy(q.x, q.y), k = Math.max(0, Math.min(1, er.p * 1.6 - i * 0.08)), hh = Math.sin(k * Math.PI) * s * (i ? 0.7 : 1.3); if (hh <= 1) return; ctx.save(); ctx.globalAlpha = 0.9; var gr = ctx.createLinearGradient(0, c.y - hh, 0, c.y); gr.addColorStop(0, "rgba(255,236,150,.95)"); gr.addColorStop(0.5, "rgba(255,140,60,.95)"); gr.addColorStop(1, "rgba(230,70,40,.9)"); ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(c.x - s * 0.17, c.y); ctx.quadraticCurveTo(c.x - s * 0.1, c.y - hh * 0.7, c.x + Math.sin(t * 20) * s * 0.03, c.y - hh); ctx.quadraticCurveTo(c.x + s * 0.12, c.y - hh * 0.6, c.x + s * 0.17, c.y); ctx.closePath(); ctx.fill(); ctx.restore(); }); }
    b.puffs.forEach(function (f) { var c = V.xy(f.x, f.y); ctx.save(); ctx.globalAlpha = 1 - f.t; if (f.spark) { ctx.strokeStyle = f.c; ctx.lineWidth = s * 0.06; for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4 + 0.3, r0 = s * (0.12 + f.t * 0.3), r1 = s * (0.22 + f.t * f.r * 0.7); ctx.beginPath(); ctx.moveTo(c.x + Math.cos(a) * r0, c.y - s * 0.38 + Math.sin(a) * r0); ctx.lineTo(c.x + Math.cos(a) * r1, c.y - s * 0.38 + Math.sin(a) * r1); ctx.stroke(); } } else { ctx.fillStyle = f.c; for (var j = 0; j < 10; j++) { var a2 = j * 0.63, r2 = s * f.r * f.t; ctx.beginPath(); ctx.arc(c.x + Math.cos(a2) * r2, c.y - s * 0.2 + Math.sin(a2) * r2 * 0.7, s * 0.13, 0, 7); ctx.fill(); } } ctx.restore(); });
    b.floats.forEach(function (f) { var c = V.xy(f.x, f.y), k = Math.min(1, f.t * 7), sz = Math.max(f.big ? 20 : 15, s * (f.big ? 0.36 : 0.26)) * (1.3 - 0.3 * k); ctx.save(); ctx.globalAlpha = Math.min(1, (1.25 - f.t) * 4); ctx.font = GB.font(sz); var half = ctx.measureText(f.text).width / 2 + 6; txt(ctx, f.text, Math.max(half, Math.min(w - half, c.x)), Math.max(14, c.y - s * (0.75 + f.t * 0.35 - f.dy)), sz, f.c); ctx.restore(); });
    ctx.restore();
    if (live) edges(ctx, w, h);
    if (b.ring && u) { var rt = R.get(S, b.pendT || u.uid), rc = xy(rt.x, rt.y), rr = s * (1.4 - b.ring.t * 1.2); ctx.beginPath(); ctx.arc(rc.x, rc.y - s * 0.3, s * 0.5, 0, 7); ctx.strokeStyle = "#ffe08a"; ctx.lineWidth = 5; ctx.stroke(); ctx.beginPath(); ctx.arc(rc.x, rc.y - s * 0.3, Math.max(2, rr), 0, 7); ctx.strokeStyle = "#fff"; ctx.lineWidth = 4; ctx.stroke(); txt(ctx, "겹칠 때 눌러요", rc.x, rc.y - s * 1.2, 18, "#fff"); }
    if (b.banner) { var bt = b.banner.t, al = Math.min(1, bt * 6, (1.1 - bt) * 5), yy = h * 0.42; ctx.save(); ctx.globalAlpha = Math.max(0, al); ctx.fillStyle = "rgba(12,14,36,.82)"; ctx.fillRect(0, yy - 32, w, 64); ctx.font = GB.font(30, 400, true); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = b.banner.c; ctx.fillText(b.banner.text, w / 2 + (1 - Math.min(1, bt * 5)) * 40, yy); ctx.restore(); }
  }
  function edges(ctx, w, h) {                // 화면 밖에 있는 깨어난 몬스터 쪽을 가리키는 표시
    var P = g.pad, x0 = P.l + 18, x1 = w - P.r - 18, y0 = P.t + 18, y1 = h - P.b - 18;
    b.edge = [];
    R.order(b.S).forEach(function (m) {
      var c = xy(m.x, m.y); c.y -= g.s * 0.4; if (c.x > 0 && c.x < w && c.y > 0 && c.y < h) return;
      var ex = Math.max(x0, Math.min(x1, c.x)), ey = Math.max(y0, Math.min(y1, c.y)), an = Math.atan2(c.y - ey, c.x - ex);
      ctx.save(); ctx.translate(ex, ey); ctx.beginPath(); ctx.arc(0, 0, 16, 0, 7); ctx.fillStyle = "#c93a4c"; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = "#fff"; ctx.stroke(); ctx.rotate(an); ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(15, -8); ctx.lineTo(15, 8); ctx.closePath(); ctx.fillStyle = "#fff"; ctx.fill(); ctx.restore(); if (!GB.spr.monFace(ctx, m.key, ex, ey, 13)) txt(ctx, "!", ex, ey, 16, "#fff");
      b.edge.push({ x: ex, y: ey, u: m });
    });
  }
  function drawUnit(ctx, x, v, c, t, isSel) {
    var s = g.s, foot = c.y + s * 0.1 + (v.sink || 0) * s, sx = c.x + Math.sin(t * 60) * v.shake * s * 0.05;
    if (isSel) { ctx.save(); ctx.strokeStyle = "#ffe08a"; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.ellipse(c.x, c.y, s * 0.39, s * 0.19, 0, 0, 7); ctx.stroke(); ctx.restore(); }
    var acted = !x.side && x.acted && x.ap <= 0 && !b.busy;
    GB.bart.unit(ctx, x, sx, foot - (v.hop || 0) * s, s, t, { vx: v.fx, vy: v.fy, sleep: v.sleep, curl: v.curl, dizzy: v.dizzy, act: !x.side && b.S.over === "win" && !b.busy ? { k: "j" } : v.act, alpha: v.alpha * (acted ? 0.72 : 1), flash: v.flash });
  }
  function drawFace(ctx, x, v, c) {      // 바라보는 쪽 세모 (땅에 안 가리게 따로)
    var s = g.s, d = sd(v.fx, v.fy), tx = c.x + d.x * 0.62, ty = c.y + d.y * 0.62, an = Math.atan2(d.y, d.x), ts = s * 0.13; ctx.save(); ctx.globalAlpha = v.alpha;
    ctx.beginPath(); ctx.moveTo(tx + Math.cos(an) * ts, ty + Math.sin(an) * ts); ctx.lineTo(tx + Math.cos(an + 2.2) * ts, ty + Math.sin(an + 2.2) * ts); ctx.lineTo(tx + Math.cos(an - 2.2) * ts, ty + Math.sin(an - 2.2) * ts); ctx.closePath(); ctx.fillStyle = x.side ? "#ff6f80" : "#ffe08a"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#231a33"; ctx.stroke(); ctx.restore();
  }
  function drawBar(ctx, x, v, c) {       // 체력 막대와 숫자
    var s = g.s, bw = s * 0.72, bh = Math.max(6, s * 0.1), bx = c.x - bw / 2, by = c.y - s * (x.side ? 0.86 : 0.98), f = Math.max(0, v.hp / x.max);
    ctx.save(); ctx.globalAlpha = v.alpha;
    if (x.side && !v.awake) { txt(ctx, "…", c.x, by - s * 0.02, Math.max(18, s * 0.34), "#e8ecff"); ctx.restore(); return; }        // 아직 못 알아챈 몬스터
    GB.assets.roundRect(ctx, bx - 1.5, by - 1.5, bw + 3, bh + 3, bh / 2); ctx.fillStyle = "#17132b"; ctx.fill();
    if (f > 0) { GB.assets.roundRect(ctx, bx, by, Math.max(bh, bw * f), bh, bh / 2); ctx.fillStyle = x.side ? (f <= 0.3 ? "#ffb04a" : "#ff7a8a") : f <= 0.3 ? "#ffb04a" : "#7fe39a"; ctx.fill(); }
    txt(ctx, String(Math.max(0, v.hp)), c.x, by + bh * 0.5, Math.max(13, s * 0.21));
    var ic = []; if (v.sleep) ic.push("💤"); if (v.veil) ic.push("🔆"); if (v.guard) ic.push("🛡"); if (v.over) ic.push("👁"); if (v.taunt) ic.push("💢"); if (v.buff) ic.push("⬆"); if (v.slow) ic.push("🐌");
    ic.forEach(function (q, i) { txt(ctx, q, c.x + s * 0.4 - i * s * 0.24, by + s * 0.24, Math.max(14, s * 0.24)); });
    ctx.restore();
  }
  return scene;
})();
