/* 전투 시험판 화면 (?lab=battle) — 본편 js/scenes/battle.js 를 베껴 넓은 맵·높낮이·맵 위 채집에 맞춘 것
   규칙은 js/battle2/rules.js, 땅 그림과 카메라는 js/battle2/view.js
   - 한 손가락으로 밀어 둘러보기, 두 손가락으로 당겨 보기. 사람을 끌어 옮기는 조작은 없어요
   - 갈 칸을 누르면 방향 넷이 뜨고, 방향을 누르면 그리로 가서 그쪽을 봐요. 공격·채집·기술은 지금 선 자리에서만 해요
     안 닿는 적이나 열매를 누르면 저절로 안 움직이고, 어디 서면 되는지 칸을 보여 줘요
   - 위쪽 막대가 소란. 다 차면 발자국 자리로 몬스터가 더 와요. 돌아가기 단추로 끝내요
   GB.go("battle2", { map, party, week, items }) */
GB.scenes.battle2 = (function () {
  var R = GB.rules2, BD = GB.b2dex, M2 = GB.b2data, V = GB.b2view, FX = GB.b2fx, HT = GB.b2hit, b = null, g = V.g, dom = {}, CN = Object.assign({}, BD.COVER, M2.COVER, { ledge: "언덕", grass: "풀숲" });
  Object.keys(M2.GATH).forEach(function (k) { CN[k] = M2.GATH[k].name; });
  var TTEXT = { gas: "둘레 여덟 칸 피해 " + R.RULE.tank.gas.dmg + ", 풀숲에 불이 붙어요", frost: "둘레 여덟 칸 피해 " + GB.ui.josa(R.RULE.tank.frost.dmg, "과/와") + " 걸음 −2, 물이 얼어요", volt: "둘레 여덟 칸 피해 " + R.RULE.tank.volt.dmg + ", 이어진 물에 선 모두에게 퍼져요" };
  var DIRNAME = { front: "앞", side: "옆", back: "뒤" }, DIRCOL = { front: "#ffffff", side: "#ffd95a", back: "#ff6f80" };
  var EMO = { rat: "🐭", shroom: "🍄", snail: "🐌", toad: "🐸", crab: "🦀", dillo: "🥔", pepper: "🌶", rabbit: "🐰", jelly: "🪼", fish: "🐟", seal: "🦭", whale: "🐋", bee: "🐝", vine: "🌿", beetle: "🪲", queen: "👑", octo: "🐙", quail: "🐦", clam: "🦪", mole: "🐹", goat: "🐐", urchin: "🦔", ant: "🐜" }, FACE = { owner: "지", nari: "나", rock: "바", ciel: "시", haerang: "해", wingka: "윙" }, FCOL = { owner: "#f39a4c", nari: "#ff9a5c", rock: "#8d9a8a", ciel: "#5cb8e8", haerang: "#2f7f9a", wingka: "#f0b83c" };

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
      v.sleep = u.sleep > 0 || u.dozing; v.veil = u.veil; v.guard = u.guard < 1; v.dim = u.dim > 0; v.free = u.free > 0; v.over = u.over; v.taunt = !!u.taunt; v.buff = u.buff > 0 || u.pot.atkT > 0 || u.pot.defT > 0 || u.pot.hit > 0; v.curl = u.roll ? 1 : 0; v.dizzy = !!u.dizzy; v.slow = u.slowT > 0; v.awake = !!u.awake;
    });
    b.cover = JSON.parse(JSON.stringify(b.S.cover)); b.fog = Object.assign({}, b.S.fog); b.ink = Object.assign({}, b.S.ink || {}); b.goo = Object.assign({}, b.S.goo || {}); b.gath = JSON.parse(JSON.stringify(b.S.gath));
    b.T = Object.assign({}, b.S.ter); Object.keys(b.S.ash).forEach(function (k) { b.T[k] = "ash"; }); Object.keys(b.S.ice).forEach(function (k) { b.T[k] = "ice"; }); Object.keys(b.S.burn).forEach(function (k) { b.T[k] = "burn"; }); V.g.T = b.T;
    b.wave = b.S.wave; b.nz = { noise: b.S.noise, need: R.need(b.S), stage: b.S.stage };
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
    if (u) Object.keys(b.reach).forEach(function (k) { if (b.reach[k].d && stand(k) && R.seenAt(b.S, R.un(k), u).length) b.seen[k] = 1; });
  }

  // ── 일어난 일 차례로 보여 주기 ─────────────
  function play(evs, done) { b.queue = b.queue.concat(evs); b.after = done; b.busy = true; b.pend = null; b.hyp = null; card(); }
  var CAST = { taunt: 1, cheer: 1, heal: 1, bite: 1, cleanse: 1, veil: 1, sauce: 1, cover: 1, brace: 1, fullcourse: 1 };      // 두 팔을 드는 기술
  // 화면 밖에서만 움직이는 몬스터는 건너뛰어요
  function far(e) { var u = R.get(b.S, e.u), v = b.V[e.u], z = e.path[e.path.length - 1]; if (!u || !u.side || !z) return false; return !V.visible(xy(v.x, v.y), -g.w * 0.5) && !V.visible(xy(z.x, z.y), -g.w * 0.5); }
  function dur(e) {
    switch (e.t) {
      case "move": return far(e) ? 0.02 : 0.11 * e.path.length + 0.04; case "moves": return 0.075 * Math.max.apply(null, e.list.map(function (m) { return m.path.length; })) + 0.05; case "lost": return 0.3;
      case "pose": return e.d; case "magic": return 0.72 + 0.14 * BD.SKILL[e.id].ki; case "clearfog": return 0.1;
      case "hit": if (e.ex) return e.done ? 0.02 : 0.2; if (e.mg) return 0.2; e.P = HT.plan(e, R.get(b.S, e.a)); return e.P.d; case "crate": e.P = HT.plan(e, R.get(b.S, e.u)); return e.P.d; case "scar": return e.dead ? 0.8 : 0.5;
      case "ko": return 0.45; case "phase": return e.calm ? 0.25 : 0.62; case "spore": return 0.5; case "breath": return 0.8; case "grab": return 0.5; case "fog": return 0.4; case "dig": return 0.62; case "goo": return 0.3; case "skill": return CAST[e.id] ? 0.46 : 0.32;
      case "heal": return 0.42; case "text": return 0.18; case "tink": return 0.22; case "aware": return 0.5; case "gather": return 0.5; case "geyser": return 0.75; case "boom": return 0.55; case "burn": return 0.36; case "clear": return 0.5; case "item": return 0.42; case "flee": return 0.5; case "curl": return 0.4; case "crash": return 0.5; case "wall": case "bait": return 0.3; case "push": return 0.14; case "sleep": return 0.35; case "noise": return 0.1; case "steps": return 0.9; case "arrive": return 0.7; case "ignite": case "freeze": return 0.4; case "melt": case "douse": return 0.25; case "ash": return 0.12; case "over": return 0.7;
      default: return 0.04;
    }
  }
  /* 공격과 마법 전에 포즈를 잡는 장면을 끼워요. 치는 장면은 그대로라 소리와 맞는 순간도 그대로예요.
     연타의 둘째부터, 경계 사격, 불샘 같은 것, 화면 밖 몬스터, 전투 연출을 줄여 둔 차례에는 안 끼워요 */
  GB.b2pose = true;      // 본편도 켬 (0.8.36). 시험판 첫 화면에서는 끄고 견줄 수 있어요
  function poseFor(e) {
    if (!GB.b2pose || e.posed || !/^(hit|crate|magic|skill)$/.test(e.t)) return null; e.posed = true;
    var uid = e.t === "hit" ? e.a : e.u, U = R.get(b.S, uid), v = b.V[uid], fx = pref("btFx", "all"); if (!U || !v || v.alpha <= 0 || fx === "off" || fx === "mine" && b.enemy) return null;
    if (e.t === "skill") { if (CAST[e.id] || U.side) return null; var n = b.queue.filter(function (q) { return q.t === "hit" && q.a === uid; })[0]; if (!n) return null; b.queue.forEach(function (q) { if (q.t === "hit" && q.a === uid) q.posed = true; }); e.fx = n.fx; e.fy = n.fy; e = n; }
    else if (e.t === "hit" && (e.mg || e.ex || e.i || e.over) || U.side && !V.visible(xy(v.x, v.y), 0)) return null;
    var P = HT.poseOf(e, U, BD.SKILL); if (!P) return null; if (P.el) P.col = [BD.EL[P.el].col, BD.EL[P.el].lite]; if (e.t === "magic") e.held = true; if (e.fx != null) { v.fx = e.fx; v.fy = e.fy; } if (!U.side) GB.spr.load(U.key, "p"); return { t: "pose", u: uid, P: P, d: P.d };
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
  // 소리: 무기마다 휘두르는(쏘는) 소리와 맞는 소리, 몬스터 울음, 딴딴한 채집물
  var SP = GB.sndSpell || { has: function () { return false; }, play: function () { return false; }, lead: function () { return 0; } };      // 마법마다 시전·맞음 소리 (js/snd/spell.js). 아직 못 받았으면 has 가 false 라 예전 소리
  var HSND = { slash: "hit_cut", blunt: "hit_fist", fire: "hit_fire", water: "hit_ice", wind: "hit_cut", earth: "hit_rock", dark: "hit_fist" };
  var HIT = { blade: "hit_cut", sword: "hit_saber", whip: "hit_whip", knuckle: "hit_knuckle", fist: "hit_fist", claw: "hit_claw", pistol: "hit_fire", ember: "hit_fire", cryo: "hit_ice", frost: "hit_ice", sniper: "hit_snipe", stone: "hit_rock", tray: "hit_tray", steam: "hit_fire",
    longsword: "hit_saber", scythe: "hit_saber", dagger: "hit_cut", spear: "hit_saber", hammer: "hit_rock", shotgun: "hit_fire", rapid: "hit_fire", bow: "hit_cut", launcher: "boom", shadow: "hit_snipe" };
  var SWING = { blade: ["swing", 0.13], sword: ["saber", 0.33], whip: ["whip", 0.24], knuckle: ["swing", 0.1], fist: ["swing", 0.14], claw: ["claw", 0.07], pistol: ["gun_heat"], cryo: ["gun_cryo"], frost: ["gun_cryo"], sniper: ["snipe"], ember: ["ember"], steam: ["steam"], stone: ["throw"], tray: ["throw"],
    longsword: ["saber", 0.33], scythe: ["saber", 0.33], dagger: ["swing", 0.13], spear: ["whip", 0.24], hammer: ["swing", 0.14], shotgun: ["gun_heat"], rapid: ["gun_heat"], bow: ["throw"], launcher: ["throw"], shadow: ["gun_cryo"] };      // [소리, 맞기 몇 초 전]
  function voiceOf(uid) { var u = R.get(b.S, uid); return u && u.side && "v_" + u.key; }
  // 기합과 신음 (js/snd/cry.js). a 공격, m 마법, h 맞음, k 쓰러짐. 몬스터 견본을 아직 못 받았으면 빚은 울음
  function cry(uid, what, gain) { var u = R.get(b.S, uid); return !!u && GB.sndCry.play(u.key, what, gain); }
  function roar(uid) { if (!cry(uid, "a")) { var n = voiceOf(uid); if (n) GB.sfx.play(n); return false; } return true; }
  function ouch(uid, hp) { var u = R.get(b.S, uid), v = b.V[uid]; if (!u || !v) return; if (hp <= 0 && !u.side) { if (!v.cried) cry(uid, "k"); v.cried = true; } else cry(uid, "h"); }      // 쓰러질 만큼 맞으면 신음 대신 쓰러지는 소리
  function hard(e) { var q = b.gath[e.k] || {}, id = (q.id || "") + (e.id || ""); return /salt|coral|ice|potato/.test(id); }

  function begin(e) {
    var v = e.u && b.V[e.u], J = GB.ui.josa, who = b.V[e.a || e.u], far1 = e.t === "move" && e.path.length ? e.path[e.path.length - 1] : who || (e.x != null ? e : null);
    if (e.t === "steps") b.camT = V.target(e.cells[0].x, e.cells[0].y); else if (e.t === "arrive" && e.uids.length) { var a0 = R.get(b.S, e.uids[0]); b.camT = V.target(a0.x, a0.y); } else if (e.t === "moves") { var z0 = e.list[0].path; z0 = z0[z0.length - 1]; b.camT = V.target(z0.x, z0.y); } else if (far1 && !(e.t === "move" && e.d < 0.03) && /move|hit|pose|skill|magic|gather|crate|geyser|boom|spore|curl|flee|burn/.test(e.t)) follow(far1.x, far1.y);
    switch (e.t) {
      case "move": e.sx = v.x; e.sy = v.y; e.n = e.d < 0.03 || e.roll ? 99 : 0; if (e.d >= 0.03 && e.roll) GB.sfx.play("v_dillo"); break;
      case "moves": e.list.forEach(function (m) { var w = b.V[m.u]; m.sx = w.x; m.sy = w.y; }); e.n = 0; break;
      case "lost": e.uids.forEach(function (k) { b.V[k].awake = false; pop(k, "?", "#e8ecff", true); }); logLine("몬스터들이 우리를 놓쳤어요"); b.banner = { text: "따돌렸어요!", c: "#c4f5d3", t: 0 }; GB.sfx.play("calm"); break;
      case "phase": b.enemy = e.side === 1; if (!e.calm) b.banner = { text: e.side ? "몬스터 차례" : e.turn + "번째 차례", c: e.side ? "#ff8f9c" : "#ffd59e", t: 0 }; if (!e.calm) GB.sfx.play(e.side ? "foe" : "my_turn"); hud(); break;
      case "aware": e.uids.forEach(function (k) { b.V[k].awake = true; pop(k, "!", "#ffe08a", true); }); GB.sfx.play("alert"); logLine("몬스터들이 알아챘어요!"); break;
      case "face": v.fx = e.fx; v.fy = e.fy; break;
      case "pose": b.pose = e; e.pp = 0; e.snd = false; if (e.P.k === "mon") v.roared = roar(e.u); else GB.sfx.play("pose_in", 0.8); break;
      case "skill": pop(e.u, BD.SKILL[e.id].icon + " " + BD.SKILL[e.id].name, "#ffe08a"); if (CAST[e.id] && !R.get(b.S, e.u).side) cry(e.u, "m", 0.8);      // 치는 스킬은 휘두를 때 외쳐요(아래 e.yell) GB.sfx.play({ taunt: "taunt", cheer: "cheer", heal: "heal", bite: "heal", cleanse: "heal", veil: "buff", sauce: "buff", cover: "buff", brace: "buff" }[e.id] || "whoosh"); logLine(J(nm(e.u), "이/가") + " " + J(BD.SKILL[e.id].name, "을/를") + " 썼어요"); break;
      case "magic": pop(e.u, BD.SKILL[e.id].name, BD.EL[e.el].lite, true); b.mag = e; if (e.fx != null) { v.fx = e.fx; v.fy = e.fy; } if (e.x != null && !V.visible(xy(e.x, e.y), g.w * 0.75)) b.camT = V.target(e.x, e.y); e.cst = e.hsd = false; if (!SP.has(e.id, "c")) GB.sfx.play(BD.SKILL[e.id].heal ? "heal" : "cast_" + e.el); cry(e.u, "m", BD.SKILL[e.id].heal ? 0.6 : 1); logLine(J(nm(e.u), "이/가") + " " + BD.EL[e.el].name + " 마법 " + J(BD.SKILL[e.id].name, "을/를") + " 썼어요"); break;
      case "clearfog": e.ks.forEach(function (k) { delete b.fog[k]; }); break;
      case "text": pop(e.uid, e.text, e.c); break;
      case "tink": b.puffs.push({ x: e.x, y: e.y, t: 0, c: e.gas ? "#fff0a8" : "#e8d2ac", r: 0.7, spark: true }); GB.sfx.play(e.gas ? "guard" : /crate|box|barrel/.test(e.id) ? "crate" : "hit_rock"); if (e.gas) { b.floats.push({ x: e.x, y: e.y, text: "안 터졌어요", c: "#ffe08a", t: 0, big: true }); logLine(J2(CN["cover_" + e.gas], "이/가") + " 맞았지만 안 터졌어요"); } break;
      case "heal": v.hp = e.hp; pop(e.u, "+" + e.n, "#9df5b5", true); logLine(nm(e.u) + " 체력 +" + e.n); break;
      case "push": e.sx = v.x; e.sy = v.y; break;
      case "dig": e.sx = v.x; e.sy = v.y; pop(e.u, "땅속으로!", "#ffb86b", true); GB.sfx.play("whoosh", 0.6); logLine(J(nm(e.u), "이/가") + " 땅속으로 숨었다가 튀어나왔어요"); break;
      case "goo": e.cells.forEach(function (c) { b.goo[R.key(c.x, c.y)] = 3; }); GB.sfx.play("squish", 0.7); pop(e.u, "꿀이 터졌어요!", "#ffd060", true); break;
      case "spore": b.puffs.push({ x: e.x, y: e.y, t: 0, c: "#d9a6f2", r: 1.5 }); GB.sfx.play("spore"); break;
      case "breath": e.cells.forEach(function (c, i) { b.puffs.push({ x: c.x, y: c.y, t: -0.08 * i, c: i % 2 ? "#ffd84f" : "#ff7a2e", r: 1.05 }, { x: c.x, y: c.y, t: -0.08 * i - 0.05, c: "#ffb52e", r: 0.6, spark: true }); }); b.quake = 0.18; pop(e.u, "불 뿜기!", "#ffb86b", true); GB.sfx.play("hit_fire"); GB.sfx.play("m_fire", 0.8); logLine(J(nm(e.u), "이/가") + " 목도리를 펴고 앞쪽에 불을 뿜었어요"); break;
      case "grab": pop(e.v, "꽉 집혔어요!", "#ffb86b", true); GB.sfx.play("hit_rock"); logLine(J(nm(e.v), "이/가") + " 큰 집게에 잡혔어요. 다음 차례에 못 걸어요"); break;
      case "sleep": v.sleep = true; GB.sfx.play("yawn", 0.8); pop(e.u, "💤 잠들었어요", "#e6c8ff"); logLine(J(nm(e.u), "이/가") + " 포자에 잠들었어요"); break;
      case "fog": e.cells.forEach(function (c) { b.fog[R.key(c.x, c.y)] = 2; if (e.ink) b.ink[R.key(c.x, c.y)] = 1; }); GB.sfx.play(e.ink ? "squish" : "steam", 0.8); break;
      case "gather": v.fx = e.fx; v.fy = e.fy; b.shakeG = { k: e.k, v: 1 }; if (!hard(e)) GB.sfx.play("rustle"); break;
      case "geyser": b.erupt = { cells: e.cells, p: 0 }; b.quake = 0.18; GB.sfx.play("geyser"); logLine("불샘이 솟았어요"); break;
      case "boom": delete b.cover[R.key(e.x, e.y)]; b.quake = 0.35; b.puffs.push({ x: e.x, y: e.y, t: 0, c: TCOL[e.kind][0], r: 1.7 }, { x: e.x, y: e.y, t: 0, c: TCOL[e.kind][1], r: 1, spark: true }); if (e.kind === "volt") b.zap = { ks: e.ks, p: 0 }; GB.sfx.play("boom"); if (e.kind !== "gas") GB.sfx.play(e.kind === "volt" ? "zap" : "m_ice", 0.8); logLine(J(CN["cover_" + e.kind], "이/가") + " 터졌어요"); if (navigator.vibrate) navigator.vibrate(30); break;
      case "ignite": e.ks.forEach(function (k) { b.T[k] = "burn"; }); GB.sfx.play("hit_fire", 0.8); logLine("풀숲에 불이 붙었어요"); break;
      case "freeze": e.ks.forEach(function (k) { b.T[k] = "ice"; }); GB.sfx.play("hit_ice", 0.8); logLine("물이 얼었어요. 3차례 동안 걸어서 건너요"); break;
      case "melt": e.ks.forEach(function (k) { b.T[k] = b.S.ter[k]; }); logLine("얼음이 녹았어요"); break;
      case "douse": case "ash": if (e.t === "douse") GB.sfx.play("douse"); e.ks.forEach(function (k) { b.T[k] = "ash"; }); break;
      case "noise": b.nz = { noise: e.noise, need: e.need, stage: e.stage }; b.nzT = 1; hud(); break;
      case "steps": b.nz = { noise: e.noise, need: e.need, stage: e.stage }; b.wave = b.S.wave || { cells: e.cells, list: e.list, at: 0 }; e.list.forEach(function (q) { GB.spr.load(q.k, GB.spr.faceSet(q.k)); }); b.banner = { text: "발소리가 들려요!", c: "#ff9aa6", t: 0 }; GB.sfx.play("coming"); logLine("소란을 듣고 몬스터 " + e.list.length + "마리가 오고 있어요"); hud(); break;
      case "arrive": b.wave = null; e.uids.forEach(function (k) { var u = R.get(b.S, k); b.V[k] = { alpha: 1, flash: 0, shake: 0, lx: 0, ly: 0, x: u.x, y: u.y, hp: u.max, fx: u.fx, fy: u.fy, awake: true, curl: 0 }; b.puffs.push({ x: u.x, y: u.y, t: 0, c: "#e8d9c0", r: 0.9 }); pop(k, "!", "#ff9aa6", true); }); GB.sfx.play("arrive"); logLine("몬스터가 더 왔어요"); hud(); break;
      case "burn": v.hp = e.hp; v.flash = 1; v.shake = 1; pop(e.u, "−" + e.dmg, e.el === "fire" ? "#ffb04a" : e.el === "ice" ? "#bfeaff" : "#ffe08a", true); GB.sfx.play(e.el === "fire" ? "hit_fire" : e.el === "ice" ? "hit_ice" : e.el === "volt" ? "zap" : "hit_fist", 0.8); ouch(e.u, e.hp); logLine(nm(e.u) + " 체력 −" + e.dmg); break;
      case "clear": b.banner = { text: e.all ? "다 잡았어요! 더 딸까요, 돌아갈까요?" : "무리 하나 끝! 숨 고르기", c: "#c4f5d3", t: 0 }; GB.sfx.play("clear"); break;
      case "item": pop(e.u, BD.ITEM[e.id].name, "#c4f5d3", true); GB.sfx.play(BD.ITEM[e.id].smoke ? "steam" : BD.ITEM[e.id].wall ? "wall" : BD.ITEM[e.id].dish ? "eat_terran" : BD.ITEM[e.id].kind === "tool" ? "throw" : "drink"); logLine(J(nm(e.u), "이/가") + " " + J(BD.ITEM[e.id].name, "을/를") + " 썼어요"); break;
      case "wall": b.cover[R.key(e.x, e.y)] = { kind: e.full ? "full" : "half", id: e.id, hp: 30 }; break;
      case "unwall": delete b.cover[e.k]; break;
      case "bait": b.puffs.push({ x: e.x, y: e.y, t: 0, c: "#ffcf9a", r: 0.8 }); break;
      case "curl": v.curl = 1; pop(e.u, "몸을 말았어요!", "#ffb86b", true); GB.sfx.play("v_dillo"); logLine(J(nm(e.u), "이/가") + " 몸을 말았어요. 다음 차례에 그 줄로 굴러요"); break;
      case "crash": v.curl = 0; v.dizzy = true; b.quake = 0.2; pop(e.u, "쿵! 어지러워요", "#ffe08a", true); GB.sfx.play("crash"); logLine(J(nm(e.u), "이/가") + " 부딪혀서 어지러워해요"); break;
      case "flee": pop(e.u, "달아났어요!", "#e8ecff", true); if (voiceOf(e.u)) roar(e.u); else GB.sfx.play("whiff"); logLine(J(nm(e.u), "이/가") + " 달아났어요"); break;
      case "ko": if (!R.get(b.S, e.u).side && !v.cried) cry(e.u, "k"); v.cried = false; break;
      case "hit": case "crate":
        var a = b.V[e.a || e.u]; a.fx = e.fx; a.fy = e.fy; if (e.ex) break; e.done = false; e.shot = false; if (e.mg || !e.P) break;
        if (!e.i && voiceOf(e.a || e.u) && !a.roared) roar(e.a || e.u); a.roared = false; if (HT.GUNS.test(e.P.st) && e.P.st !== "bow" && !(e.P.st === "rapid" && e.i)) GB.sfx.play(e.P.st === "sniper" ? "snipe_up" : "gun_up"); b.act = e; e.p = 0; if (e.t === "hit" && /^(sniper|bow|launcher)$/.test(e.P.st) && !e.over) { var vt = b.V[e.u]; b.camT = V.target((a.x + vt.x) / 2, (a.y + vt.y) / 2); } break;
      case "scar": b.shakeG = { k: e.k, v: 1 }; var gs = b.gath[e.k]; if (gs) { gs.scar = e.scar; gs.how = e.how; if (e.dead) { gs.n = 0; gs.was = e.was; gs.dead = e.how; } } b.puffs.push({ x: e.x, y: e.y, t: 0, c: e.how === "ice" ? "#d6f6ff" : "#ff9a4c", r: e.dead ? 1.3 : 0.8, spark: !e.dead });
        b.floats.push({ x: e.x, y: e.y, text: e.dead ? e.how === "ice" ? "꽁꽁 얼었어요! 못 따요" : "타 버렸어요! 못 따요" : e.how === "ice" ? "서리가 앉았어요 " + e.scar + "/" + R.RULE.scar : "그을렸어요 " + e.scar + "/" + R.RULE.scar, c: e.how === "ice" ? "#bfeaff" : "#ffb86b", t: 0, big: e.dead }); GB.sfx.play(e.how === "ice" ? "hit_ice" : "hit_fire", 0.6);
        logLine("빗나간 총알이 " + J((CN[(b.S.gath[e.k] || {}).id] || "열매"), "을/를") + " 맞혔어요" + (e.dead ? e.how === "ice" ? ". 얼어서 이제 못 따요" : ". 타 버려서 이제 못 따요" : "")); break;
      case "over": GB.sfx.play(e.how === "win" ? "win" : e.how === "smoke" ? "steam" : e.how === "quit" ? "calm" : "lose"); if (e.how === "win") { var us = b.S.units.filter(function (u) { return !u.side && u.hp > 0; }); if (us.length) { var w = us[Math.floor(Math.random() * us.length)].uid; setTimeout(function () { if (b) cry(w, "w"); }, 450); } }      // 이기면 살아 있는 우리 편 하나가 환호 (빠밤 소리 다음에) b.banner = { text: e.how === "win" ? "무사히 돌아가요!" : e.how === "smoke" ? "연기 속으로!" : "모두 쓰러졌어요…", c: e.how === "win" ? "#ffe08a" : "#c9d3ff", t: 0 }; break;
    }
  }
  var TCOL = { gas: ["#ffb04a", "#ffe9a8"], frost: ["#bfeaff", "#ffffff"], volt: ["#ffe45c", "#fffbe0"] };
  function tgt(e) { var q = e.t === "hit" ? b.V[e.u] : e; return V.xy(q.x, q.y); }
  function J2(w, p) { return GB.ui.josa(w, p); }
  /* 낫, 창, 산탄총, 유탄포: 첫 적이 맞는 순간에 함께 맞는 적들도 같이. 뒤에 줄 선 장면(쓰러짐, 재료)은 그대로 차례로 */
  function together(e) { if (e.ex || e.mg || e.t !== "hit") return; e.exs = []; for (var i = 0; i < b.queue.length; i++) { var q = b.queue[i]; if (q.t === "phase" || q.t === "pose" || q.t === "hit" && !(q.ex && q.a === e.a)) break; if (q.t === "hit" && !q.done) { e.exs.push(q); impact(q); } } }
  function impact(e) {
    e.done = true; together(e);
    if (e.t === "crate") {
      GB.sfx.play(e.broke ? "crate_break" : "crate"); b.puffs.push({ x: e.x, y: e.y, t: 0, c: "#cdac77", r: 0.8 });
      var k = R.key(e.x, e.y); if (e.broke) delete b.cover[k]; else if (b.cover[k]) b.cover[k].hp = e.hp;
      b.floats.push({ x: e.x, y: e.y, text: J2(CN[e.id], "이/가") + (e.broke ? " 부서졌어요" : " " + e.hp + "/30"), c: "#ffe2b0", t: 0 }); logLine(J2(CN[e.id], "이/가") + (e.broke ? " 부서졌어요" : " 금이 갔어요 (" + e.hp + "/30)")); return;
    }
    var v = b.V[e.u], J = GB.ui.josa, a = nm(e.a), t = nm(e.u);
    if (e.kind === "veil") { pop(e.u, "빛 장막이 막음", "#fff2b0"); v.veil = 0; GB.sfx.play("guard"); logLine("빛 장막이 " + a + "의 공격을 막았어요"); return; }
    if (e.stop) { if (!/gas|frost|volt/.test(e.stop)) b.floats.push({ x: e.sx, y: e.sy, text: "막혔어요!", c: "#e8ecff", t: 0, big: true }); b.quake = Math.max(b.quake, 0.06); logLine(GB.ui.josa(CN[e.stop] || "엄폐물", "이/가") + " " + a + "의 공격을 막았어요"); return; }
    if (e.dodge) { pop(e.u, "빗나감", "#a8f0ff", true, -0.55); GB.sfx.play("whiff"); logLine(J(t, "이/가") + " " + a + "의 공격을 피했어요"); return; }
    if (e.kind === "miss") { pop(e.u, "빗나감", "#e8ecff", true); if (!e.ex) GB.sfx.play("whiff"); logLine(J(a, "이/가") + " 쏜 " + (e.P && e.P.st === "bow" ? "화살이 " : e.P && e.P.st === "launcher" ? "포탄이 " : "총알이 ") + J(t, "을/를") + " 빗나갔어요"); return; }
    v.hp = e.hp; if (e.woke) v.sleep = false;
    if (e.kind !== "graze" && b.V[e.u] !== b.V[e.a]) v.act = { k: "h", p: 0, from: e };
    v.flash = 1; v.shake = e.kind === "graze" ? 0.4 : e.kind === "crit" ? 1.5 : 1;
    var way = e.dir === "front" ? "" : DIRNAME[e.dir] + "! ";
    pop(e.u, e.kind === "graze" ? "스침 " + e.dmg : (e.kind === "crit" ? "치명타 " : way) + e.dmg, e.kind === "graze" ? "#e8ecff" : e.kind === "crit" ? "#ff8f6b" : e.dir === "back" ? "#ff9aa6" : "#ffe08a", e.kind !== "graze");
    if (e.kind !== "graze" && (e.weak || e.soft)) pop(e.u, e.weak ? "▲ 상성!" : "▼ 잘 안 통해요", e.weak ? "#ffb86b" : "#d3dcf5", false, -0.45);
    if (e.ex) { } else if (e.kind === "graze") GB.sfx.play("whiff"); else { var hs = !e.mg && e.P && HIT[e.P.st] || HSND[e.el] || HSND[e.kind0] || "hit_fist", body = e.mg && e.skill && SP.has(e.skill, "h"); if (e.kind === "crit") GB.sfx.play("crit", 0.9); if (!(body && SP.play("plain", "h", e.kind === "crit" ? 0.45 : e.mg ? 0.55 : 1))) GB.sfx.play(hs, e.kind === "crit" ? 0.45 : e.mg ? 0.7 : 1); }
    if (e.kind !== "graze" || e.hp <= 0) ouch(e.u, e.hp);
    if (!e.mg && !e.ex && e.kind === "hit") { b.stop = 0.045 / Math.max(1, rate()); b.quake = Math.max(b.quake, e.P && /hammer|launcher/.test(e.P.st) ? 0.26 : /sniper|fist|knuckle|shotgun/.test(e.P.st) ? 0.13 : 0.07); }
    if (e.kind === "crit") { b.stop = 0.1 / Math.max(1, rate() * 0.7); b.quake = 0.28; if (navigator.vibrate) navigator.vibrate(18); }
    if (e.mg || e.ex) b.puffs.push({ x: v.x, y: v.y, t: 0, c: e.el && e.el !== "none" ? BD.EL[e.el].lite : { slash: "#fff6c9", blunt: "#ffd9a0" }[e.kind0] || "#ffc2ca", r: 0.7, spark: true });
    logLine(J(a, "이/가") + " " + t + (e.dir === "front" ? "" : " " + DIRNAME[e.dir] + "에서") + (e.kind === "graze" ? " 스쳐서 " : e.kind === "crit" ? " 치명타 " : " ") + e.dmg);
  }
  function stepAnim(e, p) {
    var v = e.u && b.V[e.u];
    if (v) {                        // 움직임 그림(js/sprites.js)에 지금 하는 동작을 알려 줘요
      if (e.t === "move") v.act = { k: "m", p: (p * e.path.length * 0.55) % 1 };
      else if (e.t === "pose") { e.pp = p; v.act = { k: "p", p: p, pose: e.P.k, bare: e.P.k === "magic", aim: e.P.k === "snipe" ? poseAim(v) : null }; if (p > 0.3 && !e.snd) { e.snd = true; if (e.P.k !== "mon") GB.sfx.play({ sword: "pose_blade", gun: "gun_up", snipe: "gun_up", fist: "pose_fist", whip: "whip", magic: "pose_magic" }[e.P.k], 0.9); } }
      else if (e.t === "magic") { v.act = e.held && p < 0.28 ? { k: "p", pose: "magic", p: 0.7, bare: true } : { k: "t", p: Math.min(1, p * 1.3), bare: !!e.held }; e.pp = p; var big = BD.SKILL[e.id].ki > 2, pb = e.id === "meteor" ? 0.62 : 0.5, own = SP.has(e.id, "h"), sec = rate() / (e.d || 1); if (!e.cst && SP.has(e.id, "c") && p >= (e.held ? 0.28 : 0) - SP.lead(e.id, "c") * sec) { e.cst = true; SP.play(e.id, "c"); } if (own && !e.hsd && p >= pb - SP.lead(e.id, "h") * sec) { e.hsd = true; SP.play(e.id, "h"); } if (p > pb && !e.boomed) { e.boomed = true; if (big) { b.quake = 0.4; if (!own) GB.sfx.play("boom", 0.7); if (navigator.vibrate) navigator.vibrate(30); } if (!own && (BD.SKILL[e.id].mult || BD.SKILL[e.id].wall)) GB.sfx.play(BD.SKILL[e.id].wall ? "wall" : BD.SKILL[e.id].re === "ice" ? "m_ice" : "m_" + e.el); } }
      else if (e.t === "skill" && CAST[e.id]) v.act = { k: "t", p: p };
      else if (e.t === "spore" || e.t === "curl" || e.t === "breath") v.act = { k: e.t, p: p };
      else if (e.t === "ko") v.act = { k: "h", p: p * 0.7 };
      else if (e.t === "crash") v.act = null;
    }
    if (e.t === "hit" && (e.mg || e.ex)) { if (!e.done) impact(e); if (v.act && v.act.from === e) v.act.p = p; return; }
    if (e.t === "hit" || e.t === "crate") {
      var who = b.V[e.a || e.u], U = R.get(b.S, e.a || e.u); var T0 = tgt(e), oa = uxy(who), ta = Math.atan2(T0.y - oa.y, T0.x - oa.x); e.p = p; who.act = { k: "a", p: p, c: e.P.c, f: e.P.f, st: e.P.st, aim: HT.aim(e.P, e, p, ta), up: e.i % 2 ? -1 : 1, gun: U && U.side || HT.GUNS.test(e.P.st) };
      if (!e.yell && !e.i && !U.side && p >= (e.P.f != null ? e.P.f : e.P.c) - 0.2 / e.P.d) { e.yell = true; cry(e.a || e.u, e.skill && BD.SKILL[e.skill] && !BD.SKILL[e.skill].magic ? "m" : "a"); }      // 스킬로 치면(쟁반, 박치기 …) 스킬 외침      // 기합은 맞거나 쏘기 0.2초 전에: 가장 큰 데가 휘두르는 때에 와요
      if (e.exs) e.exs.forEach(function (q) { var w = b.V[q.u]; if (w.act && w.act.from === q) w.act.p = Math.max(0, (p - e.P.c) / (1 - e.P.c)); });
      var sw = SWING[e.P.st] || SWING.fist; if (!e.shot && p >= (e.P.f != null ? e.P.f : e.P.c - sw[1] / e.P.d)) { e.shot = true; GB.sfx.play(sw[0], sw[0] === "steam" ? 0.7 : 1); }
      if (v && v.act && v.act.from === e) v.act.p = Math.max(0, (p - e.P.c) / (1 - e.P.c));
    }
    if (e.t === "scar") b.shakeG.v = Math.max(0, 1 - p * 1.6);
    if (e.t === "gather") {
      b.shakeG.v = Math.max(0, 1 - p * 2); v.act = { k: "t", p: p };
      if (p >= 0.45 && !e.done) { e.done = true; if (b.gath[e.k]) b.gath[e.k].n = e.left; GB.sfx.play(hard(e) ? "mine" : "pluck"); pop(e.u, ingName(e.id) + " +" + e.n, "#c4f5d3", true); logLine(GB.ui.josa(ingName(e.id), "을/를") + " 땄어요"); }
    }
    if (e.t === "moves") {
      var mx = Math.max.apply(null, e.list.map(function (m) { return m.path.length; })), st = p * mx;
      e.list.forEach(function (m) { var w = b.V[m.u], n = m.path.length, q = Math.min(n, st), i = Math.min(n - 1, Math.floor(q)), f = q - i, fr = i ? m.path[i - 1] : { x: m.sx, y: m.sy }, to = m.path[i]; w.x = fr.x + (to.x - fr.x) * Math.min(1, f); w.y = fr.y + (to.y - fr.y) * Math.min(1, f); if (q < n) { w.fx = to.x - fr.x || (to.y === fr.y ? w.fx : 0); w.fy = to.y - fr.y; w.act = { k: "m", p: (q * 0.55) % 1 }; w.hop = Math.abs(Math.sin(q * Math.PI)) * 0.08; } else { w.act = null; w.hop = 0; w.fx = m.fx; w.fy = m.fy; } });
      if (Math.floor(st) + 1 > e.n) { e.n = Math.floor(st) + 1; GB.sfx.play("step_" + b.S.theme); }
    }
    if (e.t === "geyser") b.erupt.p = p;
    if (e.t === "boom" && b.zap) b.zap.p = p;
    if (e.t === "move") {
      var n = e.path.length, q = Math.min(n, p * n), i = Math.min(n - 1, Math.floor(q)), f = q - i, fr = i ? e.path[i - 1] : { x: e.sx, y: e.sy }, to = e.path[i];
      v.x = fr.x + (to.x - fr.x) * Math.min(1, f); v.y = fr.y + (to.y - fr.y) * Math.min(1, f); v.hop = Math.abs(Math.sin(q * Math.PI)) * 0.08;
      if (e.roll) { v.hop = 0; v.curl = 2; }
      if (!e.hold && (to.x !== fr.x || to.y !== fr.y)) { v.fx = to.x - fr.x; v.fy = to.y - fr.y; }
      if (i + 1 > e.n) { e.n = i + 1; GB.sfx.play("step_" + b.S.theme); }
    } else if (e.t === "push") { v.x = e.sx + (e.x - e.sx) * p; v.y = e.sy + (e.y - e.sy) * p; }
    else if (e.t === "dig") { var lo = p < 0.5; v.x = lo ? e.sx : e.x; v.y = lo ? e.sy : e.y; v.alpha = Math.min(1, Math.abs(1 - p * 2) * 1.4); if (!lo) { v.fx = e.fx; v.fy = e.fy; } v.hop = lo ? 0 : Math.sin((p - 0.5) * 2 * Math.PI) * 0.3; }
    else if (e.t === "hit" || e.t === "crate") {
      var a = b.V[e.a || e.u], to = e.t === "hit" ? b.V[e.u] : e, ux = to.x - a.x, uy = to.y - a.y, ul = Math.hypot(ux, uy) || 1, B = HT.body(e.P, e, p, 0.42); ux /= ul; uy /= ul;
      a.lx = ux * B.a; a.ly = uy * B.a; if (e.t === "hit") { v.lx = ux * B.h - uy * B.side; v.ly = uy * B.h + ux * B.side; }
      if (e.dodge) { var dg = HT.dodge(e.P, p), sg = e.dg || (e.dg = R.at(b.S, v.x - uy, v.y + ux) || b.cover[R.key(Math.round(v.x - uy), Math.round(v.y + ux))] ? -1 : 1); v.lx = (ux * 0.14 - uy * 0.44 * sg) * dg.f; v.ly = (uy * 0.14 + ux * 0.44 * sg) * dg.f; v.hop = dg.hop; v.lean = dg.f * 0.2 * (sd(-uy * sg, ux * sg).x >= 0 ? 1 : -1); v.ghost = dg.f; }
      if (p >= e.P.c && !e.done) impact(e);
    } else if (e.t === "flee") { v.dying = true; v.alpha = 1 - p; v.hop = Math.abs(Math.sin(p * 9)) * 0.25; }
    else if (e.t === "ko") { v.dying = true; v.alpha = 1 - p; v.sink = p * 0.15; }
  }
  function poseAim(v) { var a = xy(v.x, v.y), q = xy(v.x + v.fx, v.y + v.fy); return Math.atan2(q.y - a.y, q.x - a.x); }
  function finishAnim(e) {
    if (e.t === "pose") b.pose = null;
    var v = e.u && b.V[e.u], J = GB.ui.josa;
    if (v) v.act = null; if (e.a && b.V[e.a]) b.V[e.a].act = null;
    if (e.t === "move") { var l = e.path[e.path.length - 1]; if (l) { v.x = l.x; v.y = l.y; } v.fx = e.fx; v.fy = e.fy; v.hop = 0; if (e.roll) v.curl = 0; }
    if (e.t === "moves") e.list.forEach(function (m) { var w = b.V[m.u], l = m.path[m.path.length - 1]; w.x = l.x; w.y = l.y; w.fx = m.fx; w.fy = m.fy; w.hop = 0; w.act = null; });
    if (e.t === "geyser") b.erupt = null;
    if (e.t === "boom") b.zap = null; if (e.t === "magic") b.mag = null;
    if (e.t === "flee") { v.alpha = 0; v.dying = false; }
    if (e.t === "push") { v.x = e.x; v.y = e.y; }
    if (e.t === "dig") { v.x = e.x; v.y = e.y; v.alpha = 1; v.hop = 0; v.fx = e.fx; v.fy = e.fy; }
    if (e.t === "hit" || e.t === "crate") { if (!e.done) impact(e); var a = b.V[e.a || e.u]; a.lx = a.ly = 0; if (e.t === "hit") { v.lx = v.ly = 0; if (e.dodge) v.hop = v.lean = v.ghost = 0; } b.act = null; }
    if (e.t === "ko") {
      v.alpha = 0; v.dying = false;
      if (e.loot) {
        GB.sfx.play("ko"); GB.sfx.play(e.clean ? "perfect" : "loot", 0.8);
        if (e.clean) pop(e.u, "깔끔한 한 방!", "#ffe08a", true, -0.5);
        e.loot.forEach(function (l, i) { pop(e.u, ingName(l.id) + (l.n > 1 ? " ×" + l.n : "") + " " + starText(e.star), "#c4f5d3", false, i * 0.4); });
        logLine(J(nm(e.u), "을/를") + " 잡았어요 · " + e.loot.map(function (l) { return ingName(l.id) + " " + l.n + "개 " + starText(e.star); }).join(", "));
      } else { GB.sfx.play("faint"); logLine(J(nm(e.u), "이/가") + " 기절했어요. 이 방이 끝나면 일어나요"); pop(e.u, "기절", "#ffc2ca", true); }
    }
  }

  function keep() { if (b.params.onKeep && !b.S.over) b.params.onKeep(b.S); }         // 본편 원정: 움직일 때마다 그 자리에서 저장 (닫아도 이어서)
  function idle() {                  // 보여 줄 게 끝났을 때
    b.busy = false; b.enemy = false; b.held = false;
    if (b.S.over) { syncView(); if (!b.ended) { b.ended = true; ending(); } return; }
    keep();
    var f = b.after; b.after = null;
    if (f) f();
    if (b.busy) return;
    if (b.auto) { syncView(); autoStep(); return; }      // 자동일 때도 보이는 상태를 규칙과 맞춰요. 안 맞추면 깬 사람이 계속 자는 그림으로 남아서, 공격할 때 손 자리가 없어 게임이 멈췄어요 (0.8.52)
    var u = b.sel && R.get(b.S, b.sel);
    if (!u || u.hp <= 0 || !canGo(u)) select(nextUnit(), true);
    if (R.doneAll(b.S) && pref("btAutoEnd", true)) { b.wait = 0.3; }
    refresh();
    var tq = b.tapQ; b.tapQ = null; if (tq && Date.now() - tq.t < 4000 && !b.pend && !(b.wait > 0)) { var tu = tq.u && R.get(b.S, tq.u); if (tq.u ? tu && tu.hp > 0 && tu !== sel() : R.dist(tq.c, sel() || tq.c) > 0) tapCell(tu ? tu.x : tq.c.x, tu ? tu.y : tq.c.y); }
  }
  function canGo(u) { return !u.sleep && (u.ap > 0 || R.quiet(b.S) && R.stepsLeft(b.S, u) > 0); }
  function nextUnit() {
    var l = R.alive(b.S, 0), rest = l.filter(function (u) { return !u.acted && u.ap > 0 && !u.sleep; });
    if (!rest.length) rest = l.filter(canGo);
    return rest[0] || l[0];
  }
  function endTurn() { if (b.busy || b.S.over) return; b.pend = null; b.mode = null; b.enemy = true; var ev = R.endTurn(b.S); play(ev, function () { b.sel = null; select(nextUnit(), true); }); hud(); scene.panel(); }
  function autoStep() {
    var S = b.S; S.stay = S.stay || {}; if (b.params.room4 && S.loot.length >= b.params.room4 && R.quiet(S) && !S.stay.bag) { askHome({ why: "bag", k: "bag", hp: 1 }); return; }
    var st = R.aiStep(S); if (st && st.act === "ask") { askHome(st); return; }
    if (!st) { b.lull = R.quiet(S) && !S.wave ? (b.lull || 0) + (b.did ? 0 : 1) : 0; if (b.did) b.lull = 0; b.did = false; if (b.lull >= 3 && R.canLeave(S)) { b.lull = 0; askHome({ why: "none", k: "none" }); return; } b.enemy = true; play(R.endTurn(S), null); return; }
    b.did = true;
    b.S.auto = true; b.S.usedAuto = true; if (st.u) b.sel = st.u.uid; var ev = R.aiRun(b.S, st); hud();
    play(ev.length ? ev : [{ t: "wait" }], null);
  }

  /* 자동은 스스로 돌아가지 않아요 (사용자 12-25 "귀환은 자동으로 하지 않게 해줘"). 돌아갈 만한 때가 오면 자동을 멈추고 까닭을 말한 다음 사람이 골라요 */
  var ASK = { none: ["자동으로 할 일이 없어요", "딸 수 있는 열매도, 잡을 만한 무리도 없어요."], bag: ["가방이 가득 찼어요", "더 챙기면 돌아갈 때 골라 담아야 해요."], hurt: ["많이 다쳤어요", "지금은 조용해요. 계속하면 누가 쓰러질 수도 있어요."], noise: ["곧 발소리가 들려요", "소란이 거의 다 찼어요. 더 있으면 몬스터가 더 와요."], chase: ["위험해요", "쫓기는 중인데 많이 다쳤어요."] };
  function askHome(q) {
    var ui = GB.ui, S = b.S, can = R.canLeave(S), T = ASK[q.why], done = false, more = q.why !== "none"; b.auto = S.auto = false; b.wait = 0; b.asked = q.why; select(nextUnit(), true); refresh(); GB.sfx.play("my_turn");
    function pick(f) { return function () { done = true; if (b && !b.busy && !b.S.over) f(); }; }
    var keepOn = pick(function () { b.S.stay[q.k] = q.hp || 1; b.auto = b.S.auto = true; b.pend = null; b.mode = null; b.menu = null; b.wait = 0; hud(); card(); autoStep(); scene.panel(); });
    var home = pick(function () { if (R.canLeave(b.S)) { play(R.leave(b.S) || [], null); hud(); scene.panel(); } else goHome(); });
    ui.balloon({ title: T[0], hold: 350, content: ui.text(T[1] + " 챙긴 재료는 " + S.loot.length + "개예요. 자동은 스스로 돌아가지 않으니 골라 주세요."),
      buttons: [more ? { label: "계속 자동", onClick: keepOn } : null, { label: "직접 할래요", cls: more ? "" : "primary", onClick: pick(function () { ui.toast("다음부터 직접 해요"); }) }, { label: can ? "돌아가기" : "나가는 길", onClick: home }].filter(Boolean), onClose: function () { b && (b.asked = null); } });
  }

  // ── 고르기와 미리보기 ─────────────────
  function sel() { return b.sel ? R.get(b.S, b.sel) : null; }
  function select(u, quiet) {
    if (!u) return; b.cast = null;
    b.sel = u.uid; b.mode = null; b.pend = null; b.hyp = null; b.menu = null; b.back = null; b.asideK = null;
    b.reach = R.reach(b.S, u, R.stepsLeft(b.S, u)); follow(u.x, u.y);
    if (!quiet) { GB.sfx.play("tap"); refresh(); }
  }
  function reachNow() { var u = sel(); b.reach = u ? R.reach(b.S, u, R.stepsLeft(b.S, u)) : {}; }
  function stand(k, u) { var c = b.reach[k]; return c && (!c.noStop || !c.d); }
  function spec() { var u = sel(); return b.mode && b.mode !== "atk" && b.mode !== "face" && b.mode !== "finish" && b.mode !== "item" ? R.skillSpec(b.mode) : R.weaponSpec(u); }
  function areaMode() { var K = BD.SKILL[b.mode]; return K && K.at === "cell" ? K : null; }

  // 이 적을 칠 수 있는 칸들 (앞·옆·뒤, 명중률)
  function spots(u, t) {
    var cost = b.mode && BD.SKILL[b.mode] ? R.apCost(u, b.mode) : R.atkCost(u);
    var out = {}, sp = spec(), best = null;
    if (u.acted || u.sleep) return { list: out, best: null };
    Object.keys(b.reach).forEach(function (k) {
      if (!stand(k) || R.apLeft(b.S, u, b.reach[k]) < cost) return;
      var p = R.un(k); if (!R.inRange(b.S, p, t, sp)) return;
      var c = R.calc(b.S, u, t, p, sp); out[k] = c;
      var s = c.ev - b.reach[k].d * 0.02 + (b.fog[k] ? -1 : 0);
      if (!best || s > best.s + 1e-6) best = { k: k, s: s };
    });
    return { list: out, best: best && best.k };
  }
  function setPend(p) { b.pend = p; GB.sfx.play("tap"); hypo(); card(); scene.panel(); GB.stage.requestDraw(); }
  function hypo() {                  // 그 칸으로 갔을 때의 몬스터 예고. 방향마다 얼마나 맞는지도
    b.hyp = null; var p = b.pend, u = sel();
    if (!p || !p.k || p.kind === "foe") return;
    var S = R.clone(b.S), v = R.get(S, u.uid), q = R.un(p.k), go = p.k !== R.key(u.x, u.y); v.x = q.x; v.y = q.y; if (go) v.face = false;
    p.seen = R.seenAt(S, v, v).map(function (m) { return m.grp; }); S.units.forEach(function (m) { if (m.side && p.seen.indexOf(m.grp) >= 0) m.awake = true; });
    S.fc = {};
    if (p.kind === "move") {
      p.dirs = dirsAt(S, v); var best = p.dirs.slice().sort(function (a, c) { return (a.dmg - c.dmg) || (p.look ? lookGap(q, p.look, a.d) - lookGap(q, p.look, c.d) : lookFoe(S, q, a.d) - lookFoe(S, q, c.d)); })[0];
      p.dir = best.d; v.fx = best.d[0]; v.fy = best.d[1]; v.face = true;
    }
    b.hyp = R.intents(S);
  }
  function dirsAt(S, v) {            // 네 방향마다 다음 몬스터 차례에 받을 피해
    var fx = v.fx, fy = v.fy, fc = v.face, out = R.DIRS.map(function (d) { v.fx = d[0]; v.fy = d[1]; v.face = true; var n = 0, z = false; R.intents(S).forEach(function (it) { if (it.target !== v.uid) return; if (it.act === "spore") z = true; else n += Math.round(it.calc.base); }); return { d: d, dmg: n, z: z }; });
    v.fx = fx; v.fy = fy; v.face = fc; return out;
  }
  function lookGap(q, t, d) { var f = { x: q.x, y: q.y, fx: 0, fy: 0 }; R.faceTo(f, t); return f.fx === d[0] && f.fy === d[1] ? 0 : f.fx === -d[0] && f.fy === -d[1] ? 2 : 1; }
  function lookFoe(S, q, d) { var l = R.alive(S, 1).sort(function (a, c) { return (c.awake - a.awake) || R.dist(a, q) - R.dist(c, q); }); return l.length ? lookGap(q, l[0], d) : 0; }
  // 방향 고르는 동그라미 자리 (이동 고르는 중이거나 '방향' 단추)
  function ringAt() {
    var p = b.pend, u = sel(), q = p && p.kind === "move" ? R.un(p.k) : b.mode === "face" ? u : null; if (!q || b.busy) return null;
    if (b.mode === "face" && !b.fdirs) { var S0 = R.clone(b.S); S0.fc = {}; b.fdirs = dirsAt(S0, R.get(S0, u.uid)); }
    var o = xy(q.x, q.y), rec = p && p.kind === "move" ? p.dir : [u.fx, u.fy];
    return { o: o, r: Math.max(19, g.s * 0.31), l: (p && p.kind === "move" ? p.dirs : b.fdirs).map(function (z) { var v = V.dir(z.d[0], z.d[1]), far = Math.max(1.16 * g.w, 96); return { d: z.d, dmg: z.dmg, z: z.z, x: o.x + v.x * far, y: o.y + v.y * far, on: z.d[0] === rec[0] && z.d[1] === rec[1] }; }) };
  }
  function ringHit(x, y) { var rg = ringAt(); if (!rg) return null; var c = rg.l.map(function (z) { return { z: z, d: Math.hypot(z.x - x, z.y - y) }; }).sort(function (a, c) { return a.d - c.d; })[0]; return c.d < rg.r + 8 && c.d < Math.hypot(rg.o.x - x, rg.o.y - y) ? c.z : null; }
  function pickDir(d) {
    var u = sel(); if (b.mode === "face") { b.mode = null; R.turn(b.S, u, d[0], d[1]); GB.sfx.play("tap"); refresh(); return; }
    b.pend.dir = d; confirm();
  }
  function here(u) { return R.key(u.x, u.y); }
  /* 새 규칙의 공격 화면 (사용자 12-24): 공격이나 기술을 고르면 닿는 칸이 노란색 → 한 칸을 누르면 실제로 맞는 칸이 빨간색 → 빨간 칸을 한 번 더 누르면 공격
     b.mode = "atk" 또는 기술 번호. 동료에게 쓰는 기술과 불 마무리, 물건은 예전 그대로예요 */
  function zoning() { return !!(b && b.S.nx && b.mode && !b.busy && !(b.pend && b.pend.kind === "where") && (b.mode === "atk" || BD.SKILL[b.mode] && BD.SKILL[b.mode].to !== "ally")); }
  function zone() {
    if (!zoning()) return null; var u = sel(), S = b.S, id = b.mode, tag = id + u.uid + here(u) + S.turn + b.log.length, K = BD.SKILL[id], z = {}, x, y; if (!u) return null; if (b.zoneT === tag) return b.zoneC; b.zoneT = tag;
    if (K && K.to === "self") red0(selfArea(u, id)).forEach(function (k) { z[k] = 1; });
    else if (K && K.sweep) R.DIRS.forEach(function (d) { R.lineCells(S, u, d[0], d[1], K.rng).forEach(function (c) { z[R.key(c.x, c.y)] = 1; }); });
    else for (x = Math.max(0, u.x - 12); x <= Math.min(g.W - 1, u.x + 12); x++) for (y = Math.max(0, u.y - 12); y <= Math.min(g.H - 1, u.y + 12); y++) {
      var c = { x: x, y: y }, k = R.key(x, y), cv = S.cover[k]; if (x === u.x && y === u.y && !(K && K.at === "cell" && !K.wall)) continue;
      if (K && K.at === "cell") { if (R.dist(u, c) <= K.rng) z[k] = 1; continue; }
      if (cv && !(R.breakable(cv) && !K)) continue; if (R.inRange(S, u, c, cv && !K ? R.crateSpec(S, u, k) : spec())) z[k] = 1;
    }
    return b.zoneC = z;
  }
  function red0(l) { return l.map(function (c) { return typeof c === "string" ? c : R.key(c.x, c.y); }); }
  function redOf(l) { var o = {}; red0(l).forEach(function (k) { o[k] = 1; }); return o; }
  function selfArea(u, id) { var K = BD.SKILL[id], l = [], x, y; if (K.area) return R.areaCells(b.S, id, u, u); if (!K.rng) return [{ x: u.x, y: u.y }]; for (x = 0; x < g.W; x++) for (y = 0; y < g.H; y++) if (R.dist(u, { x: x, y: y }) <= K.rng) l.push({ x: x, y: y }); return l; }
  function aimAt(x, y) {                     // 노란 칸을 눌렀을 때: 빨간 칸을 보여 줘요. empty = 맞을 이가 없음
    var u = sel(), S = b.S, id = b.mode === "atk" ? null : b.mode, K = id && BD.SKILL[id], k = R.key(x, y), q = { x: x, y: y }, me = here(u), o = R.at(S, x, y), c = S.cover[k], p = null, red = [q];
    if (K && K.at === "cell") { p = R.spellOk(S, u, id, q) ? spellPend(u, id, q) : null; red = R.areaCells(S, id, q, u); }
    else if (K && K.sweep) {
      var f = { x: u.x, y: u.y, fx: 0, fy: 0 }; R.faceTo(f, q); red = R.lineCells(S, u, f.fx, f.fy, K.rng); var hit = red.map(function (z) { return R.at(S, z.x, z.y); }).filter(function (m) { return m && m.side && R.inRange(S, u, m, spec()); }), tr = red.filter(function (z) { return R.castOk(S, u, id, z); })[0];
      if (hit.length) { p = foePend(u, hit[0], id); p.also = hit.slice(1).map(function (m) { return m.uid; }); p.hits = hit.map(function (m) { return { u: m, c: R.calc(S, u, m, u, spec()) }; }); } else if (tr) p = { kind: "cast", x: tr.x, y: tr.y, k: me, skill: id };
    } else if (o && o.side) {
      p = foePend(u, o, id); var ws = spec(); if (!id && ws.multi) { red = R.splashCells(S, u, o, ws); var mt = R.splash(S, u, o, ws); if (mt.length) { p.also = mt.map(function (m) { return m.uid; }); p.hits = [o].concat(mt).map(function (m) { return { u: m, c: R.calc(S, u, m, u, ws) }; }); } }      // 한꺼번에 맞는 무기
    }
    else if (K) p = R.castOk(S, u, id, q) ? { kind: "cast", x: x, y: y, k: me, skill: id } : null;
    else if (c && R.breakable(c) && R.inRange(S, u, q, R.crateSpec(S, u, k))) { p = { kind: "crate", x: x, y: y, k: me }; if (c.gas) red = R.tankCells(S, x, y, c.gas); }
    p = p || { kind: "empty", x: x, y: y, k: me, skill: id }; p.red = redOf(red); setPend(p); return true;
  }
  function foePend(u, t, id) { var sp = {}; sp[here(u)] = R.calc(b.S, u, t, u, spec()); return { kind: "foe", t: t.uid, spots: sp, k: here(u), skill: id }; }
  function attackMode() { var u = sel(); b.pend = null; b.hyp = null; b.mode = "atk"; GB.sfx.play("tap"); refresh(); if (!R.alive(b.S, 1).some(function (m) { return zone()[R.key(m.x, m.y)]; })) GB.ui.toast(tooNear(u) ? NEAR : "노란 칸 안에 적이 없어요. 취소하고 파란 칸으로 다가가요", 2400); }
  function pendMove(k, look, redo) { b.mode = null; var q = R.un(k); follow(q.x, q.y); setPend({ kind: "move", k: k, look: look || null, redo: redo || null }); }
  function stands(u, need, ok) { var out = {}; Object.keys(b.reach).forEach(function (k) { if (b.reach[k].d && stand(k) && R.apLeft(b.S, u, b.reach[k]) >= need && ok(R.un(k))) out[k] = 1; }); return Object.keys(out).length ? out : null; }
  // 지금 자리에서는 안 닿을 때: 어디 서면 되는지 보여 주기만. 칸을 누르면 이동 고르기로
  function where(o) { b.pend = Object.assign({ kind: "where" }, o); b.hyp = null; GB.sfx.play("tap"); card(); scene.panel(); GB.stage.requestDraw(); return true; }
  function aim(t) {
    var u = sel(), sp = spots(u, t), me = here(u), md = b.mode;
    if (!sp.best) return false;
    if (b.S.nx && sp.list[me] && md !== "finish" && md !== "item") { if (!md) b.mode = "atk"; return aimAt(t.x, t.y); }
    if (md === "atk") md = null;
    if (!sp.list[me]) return where({ t: t.uid, spots: sp.list, look: { x: t.x, y: t.y }, skill: md, redo: function () { b.mode = md; var v = R.get(b.S, t.uid), w = sel(); if (v && v.hp > 0 && w && !w.acted && spots(w, v).list[here(w)]) aim(v); else b.mode = null; } });
    setPend({ kind: "foe", t: t.uid, spots: sp.list, k: me, skill: b.mode && b.mode !== "finish" && b.mode !== "item" ? b.mode : null, finish: b.mode === "finish" });
    return true;
  }
  function aimPick(k) {               // 채집
    var u = sel(), q = R.un(k); if (u.ap >= 1 && R.pickOk(b.S, u, k)) { b.mode = null; setPend({ kind: "gather", k: here(u), gk: k }); return true; }
    var c = u.ap >= 1 && stands(u, 1, function (p) { return R.pickOk(b.S, u, k, p); }); return c ? (b.mode = null, where({ x: q.x, y: q.y, cells: c, name: CN[b.S.gath[k].id], redo: function () { if (R.pickOk(b.S, sel(), k)) aimPick(k); } })) : false;
  }
  function aimCrate(x, y) {           // 상자와 통
    var u = sel(), k = R.key(x, y), c = b.S.cover[k], q = { x: x, y: y }, sp = R.crateSpec(b.S, u, k); if (u.acted || !R.breakable(c)) return false; if (b.S.nx && u.ap >= 2 && R.inRange(b.S, u, q, sp)) { b.mode = "atk"; return aimAt(x, y); }
    if (u.ap >= 2 && R.inRange(b.S, u, q, sp)) { b.mode = null; setPend({ kind: "crate", x: x, y: y, k: here(u) }); return true; }
    var l = stands(u, 2, function (p) { return R.inRange(b.S, p, q, sp); }); return l ? (b.mode = null, where({ x: x, y: y, cells: l, name: CN[c.id], look: q, tank: c.gas, redo: function () { aimCrate(x, y); } })) : false;
  }
  function aimAlly(o) {
    var u = sel(), id = b.mode, me = here(u); if (R.canSkill(u, id) && R.allyOk(b.S, u, id, o)) { setPend({ kind: "ally", t: o.uid, k: me, skill: id }); return true; }
    var l = o !== u && stands(u, R.apCost(u, id), function (p) { return R.allyOk(b.S, u, id, o, p); }); return l ? where({ x: o.x, y: o.y, cells: l, name: BD.SKILL[id].name, skill: id, redo: function () { b.mode = id; if (!R.canSkill(sel(), id) || !R.allyOk(b.S, sel(), id, o)) b.mode = null; else aimAlly(o); } }) : false;
  }
  function aimCast(x, y) {
    var u = sel(), id = b.mode, q = { x: x, y: y }; if (R.canSkill(u, id) && R.castOk(b.S, u, id, q)) { setPend({ kind: "cast", x: x, y: y, k: here(u), skill: id }); return true; }
    var l = stands(u, R.apCost(u, id), function (p) { return R.castOk(b.S, u, id, q, p); }); return l ? where({ x: x, y: y, cells: l, name: BD.SKILL[id].name, skill: id, look: q, redo: function () { b.mode = id; if (R.canSkill(sel(), id) && R.castOk(b.S, sel(), id, q)) aimCast(x, y); else b.mode = null; } }) : false;
  }
  // 칸을 고르는 마법: 어디에 쓰면 누가 얼마나 (한 번 더 누르면 써요)
  function aimSpell(x, y) {
    var u = sel(), id = b.mode, q = { x: x, y: y }; if (R.canSkill(u, id) && R.spellOk(b.S, u, id, q)) { setPend(spellPend(u, id, q)); return true; }
    if (R.dist(u, q) <= BD.SKILL[id].rng) return false;
    var l = stands(u, R.apCost(u, id), function (p) { return R.spellOk(b.S, u, id, q, p); }); return l ? where({ x: x, y: y, cells: l, name: BD.SKILL[id].name, skill: id, look: q, redo: function () { b.mode = id; if (R.canSkill(sel(), id) && R.spellOk(b.S, sel(), id, q)) aimSpell(x, y); else b.mode = null; } }) : false;
  }
  function spellPend(u, id, q) { var K = BD.SKILL[id]; return { kind: "spell", x: q.x, y: q.y, k: here(u), skill: id, area: R.areaCells(b.S, id, q, u), test: K.wall ? null : R.spellTest(b.S, u.uid, id, q) }; }
  function bestCell(u, id) {          // 처음 가리킬 칸: 제일 많이 맞거나 낫는 데
    var K = BD.SKILL[id], best = null; if (K.wall) return null;
    R.alive(b.S, K.heal ? 0 : 1).forEach(function (m) { if (!K.heal && !m.awake && !R.quiet(b.S)) return; for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) { var q = { x: m.x + i, y: m.y + j }; if (!R.spellOk(b.S, u, id, q)) continue; var v = 0, sp = R.skillSpec(id), to = R.spellTo(b.S, u, id, q); if (!to.length) continue; to.forEach(function (t) { v += K.heal ? Math.min(t.max - t.hp, R.healOf(u, K)) : Math.min(t.hp, R.calc(b.S, u, t, u, sp).ev); }); if (v > 0.5 && (!best || v > best.v + 0.01)) best = { v: v, q: q }; } });
    return best && best.q;
  }
  function selfPend(id) { var u = sel(), K = BD.SKILL[id]; return { kind: "self", skill: id, area: K.area ? R.areaCells(b.S, id, u, u) : null, test: K.mult ? R.spellTest(b.S, u.uid, id, { x: u.x, y: u.y }) : null }; }
  function allySpots(u, id, v) {
    var best = null;
    Object.keys(b.reach).forEach(function (k) {
      if (!stand(k) || R.apLeft(b.S, u, b.reach[k]) < 2) return;
      if (v === u && b.reach[k].d) return;
      if (R.allyOk(b.S, u, id, v, v === u ? null : R.un(k)) && (!best || b.reach[k].d < b.reach[best].d)) best = k;
    });
    return best;
  }

  // 불·얼음 기술로 바꿀 수 있는 칸 (풀숲, 물, 얼음) → 어디 서서 쓰나
  function castCells(u, id) {
    var out = {}, sp = R.skillSpec(id); if (!sp.re || !R.canSkill(u, id)) return out;
    var cs = []; for (var x = 0; x < g.W; x++) for (var y = 0; y < g.H; y++) if (R.reacts(b.S, R.key(x, y), sp.re)) cs.push({ x: x, y: y });
    Object.keys(b.reach).forEach(function (k) { if (!stand(k) || R.apLeft(b.S, u, b.reach[k]) < R.apCost(u, id)) return; var p = R.un(k); cs.forEach(function (c) { var q = R.key(c.x, c.y); if (R.castOk(b.S, u, id, c, p) && (!out[q] || b.reach[k].d < b.reach[out[q]].d)) out[q] = k; }); });
    return out;
  }
  function gatherSpot(u, gk) {        // 그 열매를 딸 수 있는 가장 가까운 칸 (안 들키는 칸 먼저)
    var best = null;
    Object.keys(b.reach).forEach(function (k) { if (!stand(k) || R.apLeft(b.S, u, b.reach[k]) < 1 || !R.pickOk(b.S, u, gk, R.un(k))) return; var v = b.reach[k].d + (R.seenAt(b.S, R.un(k), u).length ? 0.5 : 0); if (!best || v < best.v) best = { k: k, v: v }; });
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

  function confirm() {
    var p = b.pend, u = sel(); if (!p || b.busy || !u) return;
    var ev = [], tips = GB.state.get().tips; tips.n = (tips.n || 0) + 1; if (tips.n >= 12) tips.again = true;
    if (p.kind === "where" || p.kind === "empty") return;
    if (p.kind === "move") { var q = R.un(p.k); ev = (R.quiet(b.S) && pref("b2Party", true) ? R.march(b.S, u, q.x, q.y, p.dir) : R.move(b.S, u, q.x, q.y, p.dir)) || []; b.redo = p.redo; }
    else if (p.kind === "foe") {
      var t = R.get(b.S, p.t);
      if (pref("handMotion", false) && !p.finish && !p.mult) { b.pendT = p.t; ring(function (m) { p.mult = m; b.pend = p; confirm(); }); return; }
      ev = ((p.finish ? R.finish(b.S, u, t) : R.attack(b.S, u, t, p.skill, p.mult)) || []);
    } else if (p.kind === "ally") { ev = R.help(b.S, u, R.get(b.S, p.t), p.skill) || []; if (p.skill === "cheer") b.nextSel = p.t; }
    else if (p.kind === "spell") ev = R.spell(b.S, u, p.skill, { x: p.x, y: p.y }) || [];
    else if (p.kind === "self") ev = (BD.SKILL[p.skill].magic ? R.spell(b.S, u, p.skill) : R.area(b.S, u, p.skill)) || [];
    else if (p.kind === "item") ev = R.useItem(b.S, u, p.i, p.t ? { uid: p.t } : { x: p.x, y: p.y }) || [];
    else if (p.kind === "gather") { ev = R.gather(b.S, u, p.gk) || []; b.again = p.gk; }
    else if (p.kind === "cast") ev = R.cast(b.S, u, p.skill, { x: p.x, y: p.y }) || [];
    else if (p.kind === "crate") ev = R.crate(b.S, u, p.x, p.y) || [];
    b.mode = null; b.pend = null; b.menu = null; b.back = null;
    play(ev, after); hud(); scene.panel();
  }
  function after() { var n = b.nextSel; b.nextSel = null; if (n) b.sel = n; reachNow();
    var u = sel(), a = b.again, rd = b.redo; b.again = null; b.redo = null; if (rd && u && u.hp > 0 && !b.S.over) { rd(); return; }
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
  function faceMode() { b.pend = null; b.hyp = null; b.fdirs = null; b.mode = b.mode === "face" ? null : "face"; GB.sfx.play("tap"); card(); scene.panel(); GB.stage.requestDraw(); }
  function tapCell(x, y) {
    var u = sel(), o = R.at(b.S, x, y), k = R.key(x, y), p = b.pend, zn = u && zone();
    if (zn) {                                // 노란 칸과 빨간 칸
      if (p && p.red && p.red[k] && p.kind !== "empty") { confirm(); return; }
      if (zn[k] && !(p && p.kind === "self")) { aimAt(x, y); return; }
      if (o && o.side && b.mode !== "finish") { var md0 = b.mode; if (BD.SKILL[md0] && BD.SKILL[md0].to !== "foe") { GB.ui.toast("노란 칸 안을 골라 주세요"); return; } if (md0 === "atk") b.mode = null; if (aim(o)) return; b.mode = md0; GB.ui.toast(tooNear(u) ? NEAR : "이번 차례에는 안 닿아요. 노란 칸 안을 골라 주세요"); return; }
      b.mode = null; b.pend = null; b.hyp = null; refresh(); return;
    }
    if (b.mode === "face" && u) { b.mode = null; refresh(); return; }
    // 두 번째 누르기 = 실행
    if (p && ((p.kind === "foe" && o && o.uid === p.t) || (p.kind === "move" && p.k === k) || (p.kind === "ally" && o && o.uid === p.t) || ((p.kind === "crate" || p.kind === "cast" || p.kind === "spell") && p.x === x && p.y === y) || (p.kind === "gather" && p.gk === k) || (p.kind === "item" && (p.t ? o && o.uid === p.t : p.x != null ? p.x === x && p.y === y : o === u)))) { confirm(); return; }
    if (b.mode === "item") {
      var it = b.S.items[b.item], ID = it && BD.ITEM[it.id];
      if (ID && ID.to === "ally" && o && !o.side && R.itemOk(b.S, u, b.item, { uid: o.uid })) { setPend({ kind: "item", t: o.uid, i: b.item, more: true }); return; }
      if (ID && ID.to === "cell" && b.cells[k]) { setPend({ kind: "item", x: x, y: y, i: b.item }); return; }
      b.mode = null; b.pend = null; refresh(); return;
    }
    if (p && p.spots && p.spots[k] && b.reach[k] && b.reach[k].d) { var ft = R.get(b.S, p.t), md = p.finish ? "finish" : p.skill; pendMove(k, ft, p.redo || function () { b.mode = md; var w = sel(); if (ft.hp > 0 && w && !w.acted && spots(w, ft).list[here(w)]) aim(ft); else b.mode = null; }); return; }        // 다른 칸으로 옮겨서
    if (p && p.kind === "where" && p.cells && p.cells[k]) { pendMove(k, p.look, p.redo); return; }
    if (p && p.kind === "self") { if (o === u) { confirm(); return; } b.mode = null; b.pend = null; refresh(); return; }
    if (areaMode()) {
      if (aimSpell(x, y)) return;
      var AK = areaMode(); GB.ui.toast(R.dist(u, { x: x, y: y }) > AK.rng ? AK.rng + "칸 안에서 골라 주세요" : AK.wall ? "빈칸을 골라 주세요" : AK.heal ? "다친 우리 편이 들어가는 칸을 골라 주세요" : "적이나 바꿀 지형이 들어가는 칸을 골라 주세요"); return;
    }
    if (b.mode && b.cast && b.cast[k] && !o) { aimCast(x, y); return; }
    if (b.mode && BD.SKILL[b.mode] && BD.SKILL[b.mode].to === "ally") {
      if (o && !o.side) {
        if (aimAlly(o)) return;
        GB.ui.toast(BD.SKILL[b.mode].needActed ? "이미 움직인 동료에게만 쓸 수 있어요 (2칸 안)" : "지금은 " + o.name + "에게 쓸 수 없어요"); return;
      }
      b.mode = null; b.pend = null; refresh(); return;
    }
    if (o && !o.side) { if (o.uid === b.sel && p) { b.back = null; b.pend = null; b.mode = null; b.hyp = null; refresh(); return; } if (o.uid === b.sel && !b.mode && R.pickOk(b.S, o, k) && aimPick(k)) return; if (o.uid === b.sel && !o.sleep && canGo(o)) { toggleWheel(); return; } select(o); if (canGo(o)) openMenu("root"); if (o.sleep || o.dozing) GB.ui.toast(GB.ui.josa(o.name, "은/는") + " 자는 중이에요. 다음 차례에 깨요"); return; }
    if (o && o.side) {
      if (u && aim(o)) return;
      b.pend = { kind: "info", t: o.uid }; GB.sfx.play("tap"); b.hyp = null; card(); scene.panel(); GB.stage.requestDraw(); return;
    }
    var c = b.S.cover[k], G = b.S.gath[k];
    if (G && G.n > 0 && u && !u.sleep) {
      if (b.S.nx && !b.mode && !R.pickOk(b.S, u, k) && b.reach[k] && b.reach[k].d && stand(k) && R.apLeft(b.S, u, b.reach[k]) >= 1) { pendMove(k, null, function () { if (R.pickOk(b.S, sel(), k)) aimPick(k); }); return; }
      if (aimPick(k)) return;
      if (c || !b.reach[k]) { GB.ui.toast(CN[G.id] + ": " + GB.ui.josa(ingName(G.ing), "을/를") + " " + G.n + "번 딸 수 있어요. " + (u.ap < 1 ? "행동력이 없어요" : "이번 차례에는 안 닿아요")); return; }
    }
    if (c && u) {
      if (aimCrate(x, y)) return;
      GB.ui.toast(CN[c.id] + (c.g && G && G.dead ? (G.dead === "ice" ? ": 꽁꽁 얼어서 이제 못 따요. 숨는 데는 쓸 수 있어요" : ": 타 버려서 이제 못 따요. 숨는 데는 쓸 수 있어요") : c.g ? (c.kind === "full" ? ": 다 땄어요. 완전 엄폐로 써요 (맞을 확률 −50%)" : ": 다 땄어요. 반 엄폐로 써요 (맞을 확률 −25%)") : c.gas ? ": 3칸 안에서 돌을 던져 터뜨려요. " + TTEXT[c.gas] : c.kind === "full" ? ": 완전 엄폐 (맞을 확률 −50%)" : ": 반 엄폐 (맞을 확률 −25%), 쳐서 부술 수 있어요")); return;
    }
    if (u && b.reach[k] && b.reach[k].d && stand(k)) { pendMove(k); return; }
    if (p || b.mode) { b.mode = null; b.pend = null; b.hyp = null; refresh(); return; }
    if (b.wave && b.wave.cells.some(function (c) { return c.x === x && c.y === y; })) { noiseBox(); return; }
    var T = R.ter(b.S, { x: x, y: y }); if (T) GB.ui.toast(M2.TER[T].name + ": " + M2.TER[T].text, 2600); else if (b.S.pads.indexOf(k) >= 0) GB.ui.toast("우주선 타는 칸: 모두 여기 서면 쫓기는 중에도 돌아갈 수 있어요", 2600);
  }

  function affText(a) { return a > 1 ? "▲ 상성이 좋아요 ×" + a.toFixed(1).replace(".0", "") : a < 1 ? "▼ 잘 안 통해요 ×" + a : ""; }
  function names(l) { return l.map(function (e) { return BD.EL[e].name; }).join("·"); }
  function affLine(e) { var w = BD.weakTo(e), r = BD.resists(e); return e === "none" ? "상성 없음 (모든 속성 ×1)" : "▲ 약점 " + names(w) + (r.length ? " · ▼ 잘 버팀 " + names(r) : ""); }
  function hitRows(t) {              // 넓은 마법: 누가 얼마나
    if (!t || !t.hits.length) return []; var foe = t.hits.filter(function (h) { return h.u.side && h.dmg; }), us = t.hits.filter(function (h) { return !h.u.side && h.dmg; }), hl = t.hits.filter(function (h) { return h.heal; }), out = [];
    if (foe.length) out.push(["loot", foe.map(function (h) { return h.u.name + " −" + h.dmg + (h.weak ? "▲" : h.soft ? "▼" : "") + (h.ko ? " 쓰러짐" : ""); }).join(", ")]); if (hl.length) out.push(["loot", hl.map(function (h) { return h.u.name + " +" + h.heal; }).join(", ")]); if (us.length) out.push(["warn", "우리 편도 다쳐요: " + us.map(function (h) { return h.u.name + " −" + h.dmg; }).join(", ")]); return out;
  }
  function nzRow(n) { var S = b.S, N = R.need(S), full = !S.wave && S.noise + n >= N; return [full ? "warn" : "", full ? "소란이 다 차요! 다음 차례 끝에 몬스터 " + R.nextWave(S).length + "마리" : "소란 " + S.noise + "→" + (S.noise + n) + "/" + N]; }
  // ── 미리보기 (아래 상태 자리에 대신 나와요) ────────────
  function card() {
    var el = dom.pv; if (!el) return; if (dom.main) dom.main.classList.toggle("nx-wait", !!(zoning() && (!b.pend || b.pend.kind === "empty")));
    var p = b.pend, u = sel();
    el.innerHTML = ""; dom.info.classList.remove("has-pv"); var KT = p && p.skill && BD.SKILL[p.skill];
    if (!p || b.busy) return;
    var rows = [], pos = null, dots = function (n) { return "행동력 " + n; };
    if (p.kind === "where") {
      var far = p.spots ? nm(p.t) : p.name; rows = [["big", far + ": 먼저 옆으로 가야 해요"], ["loot", p.spots ? "앞·옆·뒤 글자가 뜬 칸을 누르면 그리로 가서 칠 수 있어요" : "노란 칸을 누르면 그리로 가요"]]; if (p.tank) rows[0][1] = far + ": " + (b.S.nx && u.gun ? Math.max(3, u.rng) : 3) + "칸 안에서 터뜨려요"; else if (p.skill && !p.spots) rows[0][1] = far + ": 더 가까이 가야 해요"; if (p.spots) rows[0][1] = far + (u.min && !p.skill && R.dist(u, R.get(b.S, p.t)) < u.min ? ": 너무 가까워서 못 쏴요" : ": 지금 자리에서는 안 닿아요");
    } else if (p.kind === "foe") {
      var t = R.get(b.S, p.t), c = p.spots[p.k], PK = p.skill && BD.SKILL[p.skill], how = { el: p.finish ? "fire" : PK ? PK.el : u.el, kind: PK ? PK.kind : u.kind, dir: c.dir, crit: false }, re = p.finish ? "fire" : PK ? PK.re : u.re, star = R.lootStar(b.S, t, how), nm0 = ingName(BD.MON[t.key].loot[0].id);
      pos = t;
      if (c.soak) rows = [["big", "불은 안 통해요"], ["", "불을 먹고 체력을 채워요. 다른 공격을 써 보세요"]];
      else if (p.finish) rows = [["big", "불로 마무리 · 꼭 쓰러져요"], ["", nm0 + " " + starText(R.lootStar(b.S, t, { el: "fire" })) + " (익은 재료)"]];
      else {
        rows.push(["big " + c.dir, t.name + " · " + (p.skill ? BD.SKILL[p.skill].name + " · " : "") + (c.magic ? "" : DIRNAME[c.dir] + "에서 · ") + "명중 " + Math.round(c.hit * 100) + "%", [how.el, t.elm]]);
        if (c.af !== 1) rows.push([c.af > 1 ? "loot" : "warn", affText(c.af)]);
        rows.push(["", "피해 " + (c.lo === c.hi ? c.lo : c.lo + "~" + c.hi) + (c.hits > 1 ? " ×" + c.hits : "") + " · 치명타 " + Math.round(c.crit * 100) + "%" + (c.shell ? " · 껍데기" : "") + (c.claw ? " · 집게가 막음" : "") + (c.cover ? " · " + (CN[c.coverId] || "엄폐") + " " + (c.cover === "full" ? "−50%" : "−25%") : "") + (c.dh ? (c.dh > 0 ? " · 위에서 +" : " · 아래에서 −") + Math.abs(c.dh) * 10 + "%" : "")]);
        var gT = R.ter(b.S, t); if (re === "fire" && gT === "grass") rows.push(["warn", "풀숲에 불이 붙어요"]); if (re === "ice" && gT === "water") rows.push(["loot", "물이 얼고 걸음 −2"]);
        if (u.gun && !p.skill) { var sy1 = R.strayOf(b.S, u, t), gy = sy1.k && b.S.gath[sy1.k]; if (gy && c.hit < 0.995) rows.push(["warn", "빗나가면 " + J2(CN[gy.id], "이/가") + " 맞아요" + ((gy.scar || 0) + 1 >= R.RULE.scar ? ". 이번에 맞으면 못 따요" : "")]); }
        if (c.way && c.way.length) rows.push(["warn", "길에 " + GB.ui.josa(c.way.map(function (q) { return CN[q.id] || "엄폐물"; }).filter(function (n, i, l) { return l.indexOf(n) === i; }).join(", "), "이/가") + " 있어서 " + Math.round((1 - c.pass) * 100) + "%는 막혀요" + (c.way.some(function (q) { return q.gas; }) ? ". 통은 터질 수도 있어요" : "")]);
        if (b.S.nx && u.gun && !p.skill && c.hit < 0.995) { var tk = [R.edgeOf(b.S, u, t), R.strayTank(b.S, u, t)].filter(function (q) { return q && q.gas; })[0]; if (tk) rows.push(["warn", "빗나가면 " + J2(CN["cover_" + tk.gas], "이/가") + " 터질 수도 있어요"]); }
        if (p.also && p.also.length) rows.push(["loot", "함께 맞아요: " + p.also.map(nm).join(", ")]);
        rows.push(["loot", "잡으면 " + nm0 + " " + starText(star) + (star < 3 && how.kind === "slash" ? " · 치명타면 ★★★" : "")]);
      }
    } else if (p.kind === "empty") {
      rows = [["big", "여기에는 맞을 적이 없어요"], ["", "빨간 칸이 맞는 자리예요. 적이 들어가는 노란 칸을 골라 주세요"]]; KT = null;
    } else if (p.kind === "info") {
      var m = R.get(b.S, p.t), M = BD.MON[m.key]; pos = m;
      rows = [["big", m.name + " · " + BD.EL[m.elm].name + "속성 · 체력 " + m.hp + "/" + m.max, [m.elm]], ["loot", affLine(m.elm)], ["", M.loot.map(function (l) { return ingName(l.id); }).join(", ")], ["", M.tip], ["loot", "꾹 누르면 기술, 재료, 요리까지 보여요"]];
      if (!m.awake) rows.push(["warn", "아직 못 알아챘어요 (4칸 안, 풀숲이면 2칸 안에 들어가면 들켜요)"]); else if (u && !u.acted) rows.push(u.min && R.dist(u, m) < u.min ? ["warn", NEAR] : ["loot", "이번 차례에는 닿지 않아요"]);
    } else if (p.kind === "move") {
      pos = R.un(p.k);
      var d = b.reach[p.k].d, th = (b.hyp || []).filter(function (q) { return q.target === u.uid; });
      var T1 = R.ter(b.S, R.un(p.k)), dh = R.ht(b.S, R.un(p.k)) - R.ht(b.S, u), hot1 = R.hotCells(b.S)[p.k];
      rows = [["big", "방향을 누르면 가요 · " + (b.S.nx ? d + "칸" + (b.reach[p.k].a && R.quiet(b.S) ? " (몬스터가 보는 " + b.reach[p.k].a + "칸은 행동력)" : "") : "걸음 " + d) + (b.S.nx ? "" : R.quiet(b.S) ? "/" + R.stepsLeft(b.S, u) : "") + " · 남는 행동력 " + R.apLeft(b.S, u, b.reach[p.k]) + (dh ? dh > 0 ? " · 높은 곳" : " · 낮은 곳" : "")]];
      if (p.seen && p.seen.length) rows.push(["warn", b.S.nx ? "여기서 차례를 마치면 들켜요. 공격은 먼저 할 수 있어요" : "여기로 가면 들켜요!"]);
      if (hot1) rows.push(["warn", hot1 === "fire" ? "이번 차례 끝에 불샘이 솟아요 −" + R.RULE.geyser : hot1 === "burn" ? "이번 차례 끝에 불에 데어요 −" + R.RULE.burn : "이번 차례 끝에 증기로 덮여요"]);
      if (th.length) rows.push(["warn", "여기 있으면 " + th.map(function (q) { return nm(q.uid) + (q.act === "spore" ? " 포자" : " " + DIRNAME[q.dir] + "에서 " + Math.round(q.calc.base)); }).join(", ")]);
      else if (!(p.seen && p.seen.length)) rows.push(["", R.quiet(b.S) ? "아직 아무도 못 알아챘어요" : "여기 있으면 나를 노리는 적이 없어요"]);
      if (T1 === "grass" || T1 === "water" || T1 === "ice") rows.push(["loot", M2.TER[T1].name + ": " + M2.TER[T1].text]);
    } else if (p.kind === "gather") {
      var G1 = b.S.gath[p.gk], d1 = b.reach[p.k] ? b.reach[p.k].d : 0; pos = R.un(p.gk);
      rows = [["big", CN[G1.id] + (p.more ? " 하나 더 따기" : " 따기") + " · 행동력 " + (d1 + 1)], ["loot", ingName(G1.ing) + " +1 · " + G1.n + "번 남음"], nzRow(R.RULE.noise.pick), ["", "따고 나면 행동력 " + (u.ap - d1 - 1)]];
      if (p.seen && p.seen.length) rows.push(["warn", "거기 서면 들켜요!"]);
    } else if (p.kind === "cast") {
      var Kc = BD.SKILL[p.skill], Tc = R.ter(b.S, p); pos = { x: p.x, y: p.y };
      rows = [["big", Kc.icon + " " + Kc.name + " → " + M2.TER[Tc].name], ["loot", Tc === "grass" ? "불이 붙어 이번 차례 끝에 위에 선 이 −" + R.RULE.burn + ", 옆 풀숲으로 번져요" : Tc === "ice" ? "얼음이 녹아요" : Tc === "burn" ? "불이 꺼져요" : "얼어서 3차례 동안 걸어서 건너요"]]; rows[0][2] = [Kc.el];
    } else if (p.kind === "spell") {
      var Ks = BD.SKILL[p.skill]; pos = { x: p.x, y: p.y }; rows = [["big", Ks.name + " · 기력 " + R.kiCost(u, p.skill) + " · 한 번 더 누르면 써요", [Ks.el]]].concat(hitRows(p.test)); if (Ks.wall) rows.push(["", Ks.text]);
      else p.test.ev.forEach(function (e) { var tx = { ignite: "풀숲에 불이 붙어요", freeze: "물이 얼어요", douse: "불이 꺼져요", clearfog: "증기가 걷혀요", melt: "얼음이 녹아요", boom: "통이 터져요" }[e.t]; if (tx && !rows.some(function (r) { return r[1] === tx; })) rows.push(["loot", tx]); });
      if (Ks.noise) rows.push(nzRow(Ks.noise));
    } else if (p.kind === "ally" || p.kind === "self") {
      var K = BD.SKILL[p.skill]; pos = p.t ? R.get(b.S, p.t) : u;
      rows = [["big", (K.magic ? "" : K.icon + " ") + K.name + (p.t ? " → " + nm(p.t) : ""), K.magic ? [K.el] : null]].concat(p.test ? hitRows(p.test) : [["", K.text]]); if (K.noise) rows.push(nzRow(K.noise));
    } else if (p.kind === "item") {
      var q0 = b.S.items[p.i], I0 = BD.ITEM[q0.id]; pos = p.t ? R.get(b.S, p.t) : p.x != null ? { x: p.x, y: p.y } : u;
      rows = [["big", I0.name + (I0.kind === "potion" ? " " + starText(q0.star) : "") + (p.t ? " → " + nm(p.t) : "")], ["", I0.text]]; if (p.more) rows.push(["", "바로 옆 동료를 누르면 그 사람에게"]);
    } else if (p.kind === "crate") { pos = { x: p.x, y: p.y }; rows = [["big", CN[b.S.cover[R.key(p.x, p.y)].id] + " 부수기"], ["", "남은 튼튼함 " + b.S.cover[R.key(p.x, p.y)].hp + " · 피해 " + u.atk]];
      var tk = b.S.cover[R.key(p.x, p.y)].gas; if (tk) {
        var mv = R.un(p.k), H = R.boomTest(b.S, p.x, p.y, { uid: u.uid, x: mv.x, y: mv.y }).hits;
        rows = [["big", CN["cover_" + tk] + (b.S.nx ? " 노리기 · 꼭 터져요 · 행동력 2" : " 터뜨리기 · 행동력 " + (b.reach[p.k].d + 2))], [H.some(function (q) { return !q.u.side; }) ? "warn" : "loot", H.length ? H.map(function (q) { return q.u.name + " −" + q.dmg + (q.ko ? " 쓰러짐" : ""); }).join(", ") : "지금은 맞을 이가 없어요"], ["", { gas: "풀숲에 불이 붙어요", frost: "물이 얼고, 맞으면 걸음 −2", volt: "이어진 물에 선 모두에게 퍼져요" }[tk]], nzRow(R.RULE.noise.boom)];
      } }
    if (KT && p.kind !== "ally" && !rows.some(function (r) { return r[1] === KT.text; })) rows.push(["", KT.text]);
    var hd = GB.ui.el("span", { class: rows[0][0] }); (rows[0][2] || []).forEach(function (e, i) { if (i) hd.appendChild(document.createTextNode(" → ")); hd.appendChild(FX.chip(e, 22)); }); hd.appendChild(document.createTextNode((rows[0][2] ? " " : "") + rows[0][1])); el.appendChild(hd);
    var line = GB.ui.el("div"); rows.slice(1).forEach(function (r) { if (line.childNodes.length) line.appendChild(document.createTextNode(" · ")); line.appendChild(GB.ui.el("span", { class: r[0], text: r[1] })); }); el.appendChild(line);
    dom.info.classList.add("has-pv");
  }

  // ── 위쪽(차례, 다음 몬스터)과 왼쪽(우리 편, 위험·배속·자동) ───────────
  function hud() {
    if (!dom.top) return; var ui = GB.ui, px = 46 * GB.layout.u() - 6;
    dom.top.innerHTML = ""; dom.mates.innerHTML = "";
    dom.top.appendChild(ui.el("div", { class: "bt-turn plate", text: b.enemy ? "몬스터 차례" : b.S.turn + "차례" }));
    var nz = b.nz || { noise: 0, need: R.need(b.S) }, w1 = b.wave, bar = ui.el("i", { class: "nz-b" }, [ui.el("u", { style: "width:" + Math.round(Math.min(1, nz.noise / nz.need) * 100) + "%" })]);
    var nb = ui.el("button", { type: "button", class: "b2-nz" + (w1 ? " come" : nz.noise + 2 >= nz.need ? " hot" : ""), "aria-label": "소란" }, [ui.el("b", { text: w1 ? (w1.at > b.S.turn ? "다음 차례 끝 도착" : "이번 차례 끝 도착") : "소란 " + Math.min(nz.noise, nz.need) + "/" + nz.need }), w1 ? null : bar].filter(Boolean));
    (w1 ? w1.list : R.nextWave(b.S)).forEach(function (q) { var p0 = GB.bart.badge({ side: 1, key: q.k }, 26); GB.spr.load(q.k, GB.spr.faceSet(q.k)); nb.appendChild(ui.el("span", { class: "nz-f" + (q.elite ? " elite" : "") }, p0 ? [p0] : [EMO[q.k] || "?"])); });
    nb.addEventListener("click", noiseBox); dom.top.appendChild(nb);
    var foes = R.order(b.S), calmN = [1, 2, 3, 4].filter(function (g0) { return R.alive(b.S, 1).some(function (m) { return m.grp === g0; }); }).length;
    if (!foes.length) dom.top.appendChild(ui.el("span", { class: "cap", text: calmN ? "조용해요 · 남은 무리 " + calmN : "조용해요 · 무리를 다 잡았어요" }));
    foes.forEach(function (u) {
      var c = ui.el("button", { type: "button", class: "bt-face" + (u.elite ? " elite" : "") + (u.awake ? "" : " b2-off"), "aria-label": u.name }), pic = GB.bart.badge(u, px);
      if (pic) c.appendChild(pic); else c.textContent = EMO[u.key] || "?";
      c.addEventListener("click", function () { b.camT = V.target(u.x, u.y); info(u); }); dom.top.appendChild(c);
    });
    b.S.units.filter(function (u) { return !u.side; }).forEach(function (u) {
      var hp = Math.max(0, b.V[u.uid] ? b.V[u.uid].hp : u.hp) / u.max, on = u.uid === b.sel && !b.enemy, pic = GB.bart.badge(u, 60 * GB.layout.u() - 6);
      var c = ui.el("button", { type: "button", class: "mt" + (on ? " on" : "") + (u.acted && u.ap <= 0 || u.sleep || u.hp <= 0 ? " done" : ""), "aria-label": u.name }, [ui.el("span", { class: "pic", text: pic ? "" : FACE[u.key] }, pic ? [pic] : []), ui.el("span", { class: "hb" + (hp <= 0.35 ? " low" : "") }, [ui.el("u", { style: "width:" + Math.round(hp * 100) + "%" })])]);
      c.addEventListener("click", function () { if (b.busy || b.auto || u.hp <= 0 || !canGo(u)) info(u); else if (on) toggleWheel(); else { select(u); openMenu("root"); } }); dom.mates.appendChild(c);
    });
    function fb(icon, label, fn, on) { var x = ui.rb(icon, label, fn, "sq" + (on ? " on" : ""), 20); dom.mates.appendChild(x); return x; }
    var tb = fb(b.auto ? "" : "eye", b.auto ? "자동 끄기" : b.tools ? "접기" : "보기", function () { if (b.auto || b.offAt > Date.now()) return; b.tools = !b.tools; GB.sfx.play("tap"); hud(); }, b.tools || b.auto), tw = ui.el("div", { class: "tl" }); dom.mates.replaceChild(tw, tb); tw.appendChild(tb); if (b.auto) tb.addEventListener("pointerdown", function (e) { e.preventDefault(); b.offAt = Date.now() + 500; stopAuto(); });      // 자동 중에는 단추가 자꾸 새로 그려져서 닿는 순간에 꺼요
   
    if (b.tools && !b.auto) { var row = ui.el("div", { class: "b2-tools" }); fb = function (icon, label, fn, on) { var x = ui.rb(icon, label, fn, "sq" + (on ? " on" : ""), 20); row.appendChild(x); return x; };
      fb("eye", "위험", function () { setPref("btDanger", !pref("btDanger", false)); marksNow(); hud(); GB.stage.requestDraw(); }, pref("btDanger", false));
      fb("", pref("btSpeed", 1) + "배", function () { var v = pref("btSpeed", 1); setPref("btSpeed", v >= 3 ? 1 : v + 1); hud(); }, pref("btSpeed", 1) > 1);
      if (b.canAuto) fb("auto", "자동", function () {
        b.auto = b.S.auto = true; b.tools = false; hud();
        if (!b.busy) { b.pend = null; b.mode = null; b.menu = null; card(); autoStep(); } scene.panel();
      }, b.auto);
      tw.appendChild(row);
    }
    if (foes.some(function (u) { return GB.spr.waiting(u.key, GB.spr.faceSet(u.key)); }) || R.nextWave(b.S).some(function (q) { return GB.spr.waiting(q.k, GB.spr.faceSet(q.k)); })) { var h = dom.top; clearTimeout(b.hudT); b.hudT = setTimeout(function () { if (b && dom.top === h) hud(); }, 400); }      // 몬스터 그림이 오면 얼굴로 바꾸기
  }
  function stopAuto() { b.auto = b.S.auto = false; hud(); GB.ui.toast("다음부터 직접 해요"); scene.panel(); }
  function noiseBox() {
    var ui = GB.ui, S = b.S, w = S.wave, N = R.RULE.noise, l = w ? w.list : R.nextWave(S);
    var kids = [ui.text(w ? "몬스터 " + l.length + "마리가 오고 있어요. " + (w.at > S.turn ? "다음 차례" : "이번 차례") + "가 끝나면 맵의 빨간 발자국 자리로 들어와요." : "소란이 " + R.need(S) + "까지 차면 발자국이 뜨고, 그다음 차례 끝에 몬스터 " + l.length + "마리가 더 와요."),
      ui.el("div", { class: "list" }, l.map(function (q) { var p = GB.bart.badge({ side: 1, key: q.k }, 34); return ui.el("div", { class: "list-item" }, [p || ui.el("span", { text: EMO[q.k] || "" }), ui.el("b", { text: (q.elite ? "강한 " : "") + BD.MON[q.k].name })]); })),
      ui.el("div", { class: "list" }, [["차례가 끝날 때", N.turn], ["하나 딸 때", N.pick], ["통이 터질 때", N.boom]].map(function (r) { return ui.el("div", { class: "list-item" }, [ui.el("span", { text: r[0] }), ui.el("b", { text: "소란 +" + r[1] })]); }))];
    if (w) b.camT = V.target(w.cells[0].x, w.cells[0].y);
    ui.balloon({ title: w ? "발소리가 들려요" : "소란 " + S.noise + " / " + R.need(S), content: ui.el("div", { class: "b-scroll" }, kids), buttons: [{ label: "닫기" }] });
  }
  function bagCtx() { var S = b.S, e = b.params.trip && GB.state.get().exp, had = e && e.bag || []; return { now: S.loot.slice(), had: had.slice(), room: b.params.room4 ? b.params.room4 + had.length : 0, items: (S.items || []).slice() }; }
  function bagTag(n, m) { if (dom.bagBtn) { dom.bagBtn.tag(n, m); var o = dom.bag; if (o && o.parentNode) o.parentNode.removeChild(o); dom.bag = null; return; } var e = dom.bag; if (!e || e.parentNode !== dom.home) dom.home.appendChild(e = dom.bag = GB.ui.el("em", { class: "bg" })); e.textContent = n + "/" + m; e.classList.toggle("full", n >= m); }
  function goHome() {                 // 돌아가기 단추
    if (b.busy || b.auto || b.S.over) return; var ui = GB.ui, S = b.S, can = R.canLeave(S), left = Object.keys(S.gath).reduce(function (n, k) { return n + S.gath[k].n; }, 0);
    b.pend = null; b.mode = null; refresh();
    if (can) { ui.balloon({ title: "지금 돌아갈까요?", content: ui.text("재료 " + S.loot.length + "개를 챙겼어요." + (b.params.room4 ? " 가방에는 " + b.params.room4 + "개까지 들어가요." : "") + " 맵에 남은 열매는 " + left + "개예요." + (R.alive(S, 1).length ? " 못 잡은 몬스터는 두고 가요." : "")), buttons: [{ label: "더 있을래요" }].concat(b.params.trip ? [] : [{ label: "그만하기", onClick: quit }]).concat([{ label: "돌아가기", cls: "primary", onClick: function () { play(R.leave(b.S) || [], null); } }]) }); return; }
    var walk = R.alive(S, 0).some(function (u) { return !R.onPad(S, u) && R.stepsLeft(b.S, u) > 0; });
    ui.balloon({ title: "아직은 못 떠나요", content: ui.text((S.wave ? "몬스터가 오는 중이라" : "몬스터가 쫓아와서") + " 가까운 파란 우주선 칸까지 모두 가야 해요. " + (S.wave && R.quiet(S) ? "" : "8칸 넘게 따돌리거나 다 잡으면 그 자리에서도 돌아갈 수 있어요.")), buttons: [{ label: "닫기" }, { label: b.params.trip ? "포기하기" : "그만하기", onClick: function () { setTimeout(quit, 60); } }].concat(walk ? [{ label: "우주선으로", cls: "primary", onClick: function () { simple(R.runHome(b.S)); } }] : []) });
  }
  var TIRED = 0.35;                         // 체력이 이만큼 아래면 지친 모습 (우리가 정한 값)
  // 꾹 누르거나 얼굴을 누르면: 몬스터는 몬스터 창(js/battle2/foe.js), 우리 편은 상태창(js/status.js)
  function info(u) { if (u.side) GB.b2foe.open(u, foeCtx()); else GB.status.open(u.key, mateCtx()); }
  function mateCtx() { var recs = {}; (b.params.party || []).forEach(function (q) { recs[q.key] = q.rec; }); return { units: b.S.units.filter(function (u) { return !u.side; }), recs: recs, log: logBox }; }

  // ── 끝 ───────────────────────────
  function ending() {
    var S = b.S, us = S.units.filter(function (u) { return !u.side; }), cleared = Object.keys(S.beat || {}).length, all = cleared >= 2;
    var res = { smoke: S.over === "smoke", items: S.items, win: S.over === "win", loot: S.loot, xp: S.xp, turns: S.turn, ko: S.ko, auto: S.usedAuto, hp: {}, stars: S.over !== "win" ? 0 : 1 + (S.ko === 0 ? 1 : 0) + (all ? 1 : 0) };
    us.forEach(function (u) { res.hp[u.uid] = Math.max(0, u.hp); });
    if (b.params.onEnd) { res.quit = S.over === "quit"; res.picked = S.picked; b.params.onEnd(res); return; }
    var cnt = {}, ui = GB.ui, left = Object.keys(S.gath).reduce(function (n, k) { return n + S.gath[k].n; }, 0), P = b.params;
    S.loot.forEach(function (l) { var k = l.id + l.star; cnt[k] = cnt[k] || { id: l.id, star: l.star, n: 0 }; cnt[k].n++; });
    ui.balloon({ title: res.win ? "무사히 돌아왔어요 " + starText(res.stars) : "모두 쓰러졌어요", closable: false, content: ui.el("div", { class: "b-scroll" }, [ui.text(res.win ? S.turn + "차례 동안 " + S.picked + "개를 땄고 " + left + "개를 두고 왔어요. 발소리는 " + S.stage + "번 들렸어요." : "챙긴 재료의 절반을 흘렸어요. 소란이 차기 전에 돌아가면 다 지킬 수 있어요."), ui.el("div", { class: "small-text", text: "★ 돌아오기 · ★ " + (S.ko ? "아무도 안 쓰러지기 (못 함)" : "아무도 안 쓰러지기") + " · ★ " + (all ? "무리 둘 잡기" : "무리 둘 잡기 (못 함)") + (P.practice ? " · 연습이라 가게에는 안 들어가요" : " · 시험판이라 가게에는 안 들어가요") })].concat(P.gain ? P.gain(S.xp).map(function (q) { return ui.el("div", { class: "list-item total", text: q }); }) : []).concat(Object.keys(cnt).map(function (k) { var q = cnt[k]; return ui.el("div", { class: "list-item" }, [GB.bart.icon(q.id, 36), ui.el("b", { text: ingName(q.id) + " " + starText(q.star) }), ui.el("span", { text: q.n + "개" })]); }))),
      buttons: [{ label: "한 번 더", onClick: function () { if (P.again) P.again(); else GB.go("battle2", Object.assign({}, P, { seed: 0 })); } }, P.practice ? { label: "돌아가기", cls: "primary", onClick: function () { GB.go(P.back || "day"); } } : { label: "다른 맵", cls: "primary", onClick: function () { GB.go("labBattle"); } }] });
  }
  /* 첫 원정 안내: 하나씩, 그 일이 생길 때. when = 지금 보여 줄까, done = 해 봤으니 다음으로 (없으면 '알겠어요'를 눌러야) */
  var COACH = [
    { id: "move", text: "파란 칸까지 갈 수 있어요. 한 칸을 눌러 보세요.", when: function () { return true; }, done: function () { return b.pend && b.pend.kind === "move"; } },
    { id: "dir", text: "화살표로 바라볼 쪽을 고르면 그리로 가요. 등을 보이면 더 아파요.", when: function () { return b.pend && b.pend.kind === "move"; }, done: function () { return b.S.units.some(function (u) { return !u.side && u.moved > 0; }) && !b.pend; } },
    { id: "wheel", text: "사람을 누르면 할 일이 원판으로 펼쳐져요. 지금 눌러 보세요.", when: function () { return !b.pend; }, done: function () { return !!b.menu; } },
    { id: "wheel2", text: "스킬과 마법을 누르면 목록이 열려요. 가운데는 뒤로 가기예요.", when: function () { return !!b.menu; }, done: function () { return !b.menu; } },
    { id: "pick", text: "열매 옆에서 열매를 두 번 누르면 하나 따요. 행동력이 1 들어요.", when: function () { var u = sel(); return u && !b.pend && u.ap > 0 && Object.keys(b.S.gath).some(function (k) { return b.S.gath[k].n > 0 && gatherSpot(u, k); }); }, done: function () { return b.S.picked > 0; } },
    { id: "noise", text: "위쪽 막대가 소란이에요. 차례가 지나거나 열매를 따면 차고, 다 차면 몬스터가 더 와요.", when: function () { return b.S.noise > 0 && !b.pend && !b.menu; }, spot: "nz" },
    { id: "foe", text: "몬스터가 봤어요! 빨간 화살표가 몬스터가 할 일이에요. 옆이나 뒤로 가서 몬스터를 누르면 공격해요.", when: function () { return !R.quiet(b.S) && !b.pend; }, done: function () { return b.S.units.some(function (u) { return !u.side && u.acted; }) || R.quiet(b.S); } },
    { id: "aff", text: "머리 위 동전이 속성이에요. 마법을 고르면 잘 통하는 적에 ▲가 떠요. 몬스터를 꾹 누르면 자세히 보여요.", when: function () { return !b.pend && !b.menu && b.S.units.some(function (m) { return m.side && m.hp > 0 && m.elm !== "none" && V.visible(xy(m.x, m.y)); }); } },
    { id: "turn", text: "뭉쳐서 잘 안 보이면 두 손가락으로 비틀어 맵을 돌려 보세요. 작은 지도 아래 단추도 돼요.", when: function () { return !b.pend && !b.menu && R.alive(b.S, 1).filter(function (m) { return m.awake; }).length > 1; }, done: function () { return !!g.rot; } },
    // 새 규칙에서만 (예전부터 하던 사람에게도 한 번)
    { id: "see", nx: 1, text: "느낌표 칸도 지나갈 수 있어요. 거기서 공격하거나 차례를 마치면 들켜요. 뒤로 돌아가 먼저 치세요.", when: function () { return R.quiet(b.S) && !b.pend && !b.menu && Object.keys(b.reach || {}).some(function (k) { return b.reach[k].a; }); } },
    { id: "zone", nx: 1, text: "노란 칸이 닿는 자리예요. 적을 누르면 빨간 칸과 명중 확률이 나오고, 한 번 더 누르면 공격해요.", when: function () { return zoning() && !b.menu; }, done: function () { return b.S.units.some(function (u) { return !u.side && u.acted; }); } },
    { id: "tell", nx: 1, text: "스킬이나 마법을 꾹 누르면 설명과 쓰는 모습이 나와요.", when: function () { return b.menu === "skill" || b.menu === "magic"; }, done: function () { return !b.menu; } },
    { id: "home", text: "재료가 꽤 모였어요. '돌아가기'를 눌러야 창고에 들어가요.", when: function () { return b.S.loot.length >= 8 && !!R.canLeave(b.S) && !b.pend && !b.menu; } },
  ];
  function coach() {
    if (!b.coach) return; var c = b.tip, quietNow = !b.busy && !b.auto && !b.S.over && !b.over;
    if (c && c.done && c.done()) { learned(c.id); b.coach = b.coach.filter(function (q) { return q !== c; }); c = b.tip = null; b.tipT = 0; }
    if (!c && quietNow) { c = b.coach.filter(function (q, i) { return (i === 0 || q.id !== "wheel2" && q.id !== "dir") && (q.id === "home" || q.id === "foe" || q.id === "aff" || i < 2 || !/^(move|dir)$/.test(b.coach[0].id)) && q.when(); }).sort(function (x, y) { return (y.id === "foe") - (x.id === "foe"); })[0]; if (c) b.tip = c; }
    var el = dom.coach, show = !!c && !b.auto && !b.over && (c.id === "dir" || c.id === "wheel2" || c.id === "tell" || !b.busy || !c.done); el.classList.toggle("show", show); if (show) dodge(el); if (!c || b.tipOn === c.id) return; b.tipOn = c.id;
    var ui = GB.ui; el.innerHTML = ""; el.appendChild(GB.guide.face(44)); el.appendChild(ui.el("div", { class: "grow", text: c.text }));
    el.appendChild(ui.el("button", { type: "button", class: "ck", text: c.done ? "넘기기" : "알겠어요", onclick: function () { GB.sfx.play("tap"); learned(c.id); b.coach = b.coach.filter(function (q) { return q !== c; }); b.tip = null; b.tipOn = null; coach(); if (!b.tip) el.classList.remove("show"); } }));
  }
  function dodge(el) {                       // 안내가 지금 봐야 할 것(고르는 화살표, 고른 사람)을 가리면 아래로
    var p = b.pend, u = sel(), o = p && p.k ? R.un(p.k) : u; if (!o) return; var c = xy(o.x, o.y), r = g.s * 1.15, y = GB.layout.safe().t + 58 * GB.layout.u(), h = el.offsetHeight, w = el.offsetWidth, x = g.vw / 2;
    el.classList.toggle("low", c.y - r < y + h && c.y + g.s * 0.6 > y && Math.abs(c.x - x) < w / 2 + r);
  }
  function learned(id) { if (b.params.onLearn) b.params.onLearn(id); }
  function helpBalloon(first) {
    var li = [["이동하고, 방향 고르고, 공격", "갈 칸을 누르면 방향 넷이 떠요. 방향을 누르면 그리로 가서 그쪽을 봐요. 빨간 숫자는 그쪽을 볼 때 맞을 피해예요. 공격은 이동한 다음 적을 따로 누르고, 공격하면 그쪽을 보게 돼요."], ["따고, 싸우고, 돌아가기", "옆에 있는 열매를 두 번 누르면 행동력 1로 하나 따요. 다 잡아도 끝나지 않아요. 돌아가기를 눌러야 챙긴 재료가 내 것이 돼요."], ["위쪽 막대는 소란", "차례가 끝날 때 1, 하나 딸 때 1, 통이 터지면 2씩 차요. 다 차면 빨간 발자국이 뜨고, 그다음 차례 끝에 그 자리로 몬스터가 더 와요. 옆의 얼굴이 다음에 올 몬스터예요."], ["나가는 방법은 둘", "쫓는 몬스터도 발자국도 없으면 그 자리에서 바로 돌아가요. 쫓기는 중이면 파란 우주선 칸에 모두 서야 해요. 우주선 칸은 맵 양쪽 끝 두 곳이에요."], ["맵은 돌려 볼 수 있어요", "두 손가락을 대고 비틀면 맵이 90도씩 돌아가요. 작은 지도 아래 단추를 눌러도 돼요. 뭉쳐 있어서 안 보일 때 돌려 보세요."], ["지형은 셋만 기억하기", "불은 풀숲을 태우고, 얼음은 물을 얼려 길을 내고, 번개는 이어진 물에 선 모두에게 퍼져요. 회오리와 바람 칼은 불을 번지게 하고 물 마법은 불을 꺼요."], ["속성과 상성", "수는 화를, 화는 풍을, 풍은 지를, 지는 수를 이겨요. 이기면 피해 1.5배, 지면 0.7배예요. 흑은 넷을 이기고 넷에게도 져요. 무는 상성이 없어요. 몬스터 머리 위 동전이 속성이에요."], ["무기마다 닿는 거리가 달라요", "광선검과 너클은 바로 옆, 채찍은 2칸, 열선 권총은 3칸, 냉각 소총은 4칸이에요. 저격총은 5칸에서 8칸까지 닿고 4칸 안은 못 쏴요. 너클은 두 번 치고, 채찍은 반 엄폐를 넘겨서 쳐요."], ["빗나간 총알 조심", "총알이 빗나가면 뒤로 날아가요. 근처 열매나무가 두 번 맞으면 타거나 얼어서 못 따요. 쏘기 전에 맞을 수 있는 나무를 주황색으로 보여 줘요."], ["무기는 방향, 마법은 상성", "무기 공격은 옆과 뒤에서 세고 엄폐에 막혀요. 마법은 방향과 엄폐를 안 타고 기력을 써요. 기력은 차례마다 1칸씩 차요."], ["행동 고르기", "사람을 누르면 오른쪽 아래에 원판이 펼쳐져요. 스킬이나 마법을 누르면 목록으로 바뀌고, 가운데를 누르면 뒤로 가요. 적을 바로 눌러도 공격할 수 있어요."], ["능력치 보기", "왼쪽 아래 이름을 누르면 능력치와 배운 마법, 다음에 풀리는 마법이 나와요. 몬스터는 꾹 누르면 나와요."], ["통은 누구나 터뜨려요", "3칸 안에서 누르면 돌을 던져요. 빨강은 불, 파랑은 얼음, 노랑은 번개예요. 누가 다치는지 먼저 보여 줘요."], ["조용할 때는 성큼성큼", "쫓는 몬스터가 없으면 일행이 함께, 한 차례에 8칸까지 행동력 없이 걸어요. 들키면 그때부터 한 칸에 행동력 1이에요. 8칸 넘게 달아나면 따돌려요. 오른쪽 위 작은 지도를 누르면 맵 전체가 보여요."], ["들키기 전이 기회", "몬스터는 4칸 안에 들어오면 알아채요. 풀숲에서는 2칸이에요. 느낌표가 뜬 칸은 들키는 칸이에요."], ["높은 데가 유리해요", "한 단 위에서 치면 명중과 피해가 10% 오르고, 올려 치면 명중이 10% 떨어져요. 오르막 한 칸은 행동력 2예요."], ["빨간 화살표는 예고", "지금 차례를 끝내면 몬스터가 갈 길과 때릴 사람이에요. 빨갛게 빛나는 칸은 이번 차례 끝에 데는 자리예요."]];
    if (b ? b.S.nx : GB.labNx == null ? GB.b2next.on : GB.labNx) {
      var NL = { "무기마다 닿는 거리가 달라요": "광선검과 너클은 바로 옆, 채찍은 2칸, 열선 권총은 5칸, 냉각 소총은 6칸이에요. 저격총은 5칸에서 10칸까지 닿고 행동력이 3 들어요. 4칸 안은 못 쏴요.", "들키기 전이 기회": "느낌표가 뜬 칸은 몬스터가 보는 자리예요. 걷는 동안은 안 들키고, 거기서 공격하거나 차례를 마치면 들켜요. 뒤로 돌아가 먼저 치세요.", "조용할 때는 성큼성큼": "쫓는 몬스터가 없으면 일행이 함께, 한 차례에 8칸까지 행동력 없이 걸어요. 몬스터가 보는 칸과 싸우는 중에는 한 칸에 행동력 0.5예요. 8칸 넘게 달아나면 따돌려요.", "높은 데가 유리해요": "한 단 위에서 치면 명중과 피해가 10% 오르고, 올려 치면 명중이 10% 떨어져요. 오르막과 얕은 물은 한 칸에 행동력 1이에요.",
        "통은 누구나 터뜨려요": "통을 직접 노리면 꼭 터져요. 3칸 안에서는 돌을 던지고, 총이 있으면 총이 닿는 데까지 쏴요. 빗나가거나 막힌 총알에 맞은 통은 터질 때도, 안 터질 때도 있어요. 빨강은 불, 파랑은 얼음, 노랑은 번개예요.",
        "행동 고르기": "사람을 누르면 오른쪽 아래에 원판이 펼쳐져요. 공격이나 마법을 누르면 닿는 칸이 노랗게 보이고, 한 칸을 누르면 맞는 자리가 빨갛게 보여요. 빨간 칸을 한 번 더 누르면 나가요. 적을 바로 눌러도 돼요." };
      li.forEach(function (l) { if (NL[l[0]]) l[1] = NL[l[0]]; }); li.splice(1, 0, ["총은 길이 트여야 해요", "바위, 큰 나무, 높은 언덕 너머로는 총을 못 쏴요. 상자나 통처럼 낮은 것은 넘겨 쏘지만, 길에 있는 것 하나마다 20%는 막혀요. 쏘기 전에 주황색으로 보여 줘요. 높은 데서는 너머로 쏠 수 있어요. 활과 유탄포는 포물선으로 날아서 바위와 상자를 넘고, 아주 높은 벼랑만 못 넘어요."], ["레벨과 신발", "레벨은 10까지예요. 레벨 3, 5, 7, 9가 되면 행동력이 0.5씩 늘고, 신발을 신으면 더 늘어요. 행동력은 8이 끝이에요."]);
    }
    GB.ui.balloon({ title: "싸우는 법", content: GB.ui.el("div", { class: "b-scroll" }, li.map(function (l) { return GB.ui.el("div", { class: "list-item col" }, [GB.ui.el("b", { text: l[0] }), GB.ui.el("div", { class: "small-text", text: l[1] })]); })), buttons: [{ label: first ? "해 볼게요" : "닫기", cls: "primary" }] });
  }

    var scene = {
    title: "", assetGroup: "battle",
    help: helpBalloon,
    _debug: { ring: ringAt, menu: openMenu, info: info, play: play, b: function () { return b; }, g: function () { return g; }, xy: xy, tap: tapCell, confirm: confirm, end: endTurn, select: select },
    enter: function (p) {
      var s = GB.state.get(), map = M2.MAP.filter(function (m) { return m.id === p.map; })[0] || M2.MAP[0], party = p.party, seed = p.seed || Math.floor(Math.random() * 1e9);
      document.getElementById("app").classList.add("at-battle", "b2");
      b = { S: p.snap || R.create({ map: map, party: party, week: p.week || 1, seed: seed, items: p.items || [], flip: p.flip, mons: p.mons, tune: p.tune, nx: p.nx, meal: p.meal }), params: p, V: {}, queue: [], floats: [], puffs: [], log: [], busy: false, sel: null, mode: null, pend: null,
            room: { big: false }, canAuto: !p.trip || !!p.canAuto, auto: false, stop: 0, quake: 0, wait: 0, reach: {}, zoomT: 0 };
      g.mode = "iso"; V.use(b.S); b.S.units.forEach(function (m) { GB.spr.load(m.key, GB.spr.faceSet(m.key)); });
      this.resize(GB.stage.size().w, GB.stage.size().h); if (p.snap) { var fu = R.alive(b.S, 0)[0]; V.look(fu.x, fu.y); } else V.look(3, 9); if (GB.b2pose) setTimeout(function () { if (b) R.alive(b.S, 0).forEach(function (u) { GB.spr.need(u, "p"); }); }, 1200);
      b.down = function (e) { if (!b) return; b.held = true; if (e.isPrimary !== false && b.ring) ringTap(); };
      b.up = function () { if (b) { b.held = false; } };
      var cv = document.getElementById("stage"); cv.addEventListener("pointerdown", b.down); window.addEventListener("pointerup", b.up); window.addEventListener("pointercancel", b.up);
      var ui = GB.ui;
      dom = { top: ui.el("div", { class: "bt-top" }), mates: ui.el("div", { class: "mates" }), st: ui.el("button", { type: "button", class: "st", "aria-label": "상태", onclick: function () { var su = sel(); if (su && !b.auto) info(su); else logBox(); } }), pv: ui.el("div", { class: "pv" }), acts: ui.el("div", { class: "acts" }), wheel: GB.b2wheel.make(), main: ui.el("div", { class: "bt-main" }), end: ui.el("div", { class: "bt-sub" }) };
      dom.info = ui.el("div", { class: "bt-info" }, [dom.st, dom.pv]);
      dom.util = ui.el("div", { class: "bt-util" }); dom.coach = ui.el("div", { class: "b2-coach" });
      function util() {
        dom.util.innerHTML = "";
        dom.home = ui.rb("ship", "돌아가기", goHome, "sq b2-t", 20); dom.util.appendChild(dom.home);
        dom.map = ui.el("button", { type: "button", class: "b2-map", "aria-label": "맵 전체 보기" }, [dom.mapc = ui.el("canvas", { width: 210, height: 116 })]); dom.map.addEventListener("click", function () { overview(!b.over); GB.sfx.play("tap"); }); dom.util.appendChild(dom.map);
        var tn = ui.rb("mapturn", "돌리기", turnMap, "sq b2-turn", 22); tn.setAttribute("aria-label", "맵 돌리기"); dom.util.appendChild(tn);
        if (GB.b2bag) { dom.bagBtn = GB.b2bag.button(bagCtx); dom.util.appendChild(dom.bagBtn); }      // 0.8.53 재료 가방 (늘 보여요)
        dom.util.appendChild(ui.rb("gear", "", function () { GB.layout.openSettings(); }, "sq", 27));
        dom.util.appendChild(GB.status.button(function () { var su = sel(), o = mateCtx(); o.k = su && su.key; return o; }, "sq b2-st", 24));
      }
      util();
      ui.setOverlay([dom.top, dom.mates, dom.info, dom.acts, dom.end, dom.main, dom.wheel.el, dom.util, dom.coach]);
      select(nextUnit(), true); refresh();
      b.banner = { text: p.name || map.name, c: "#ffe08a", t: 0 }; if (p.coach) b.coach = COACH.filter(function (q) { return !p.known[q.id] && (q.nx ? b.S.nx : p.coach !== "nx"); }); keep();
      if (!s.tips.battle2 && !p.trip) { s.tips.battle2 = true; GB.state.save(); setTimeout(function () { if (GB.currentName === "battle2") helpBalloon(true); }, 700); }
    },
    leave: function () {
      GB.sfx.cut("ship_fly"); clearTimeout(b && b.hudT); if (b) { document.getElementById("stage").removeEventListener("pointerdown", b.down); window.removeEventListener("pointerup", b.up); window.removeEventListener("pointercancel", b.up); } document.getElementById("app").classList.remove("at-battle", "b2"); dom = {}; b = null;
    },
    panel: function () {
      if (!b) return;
      if (!dom.st) return;
      var ui = GB.ui, u = sel(), S = b.S, f = GB.layout.safe(), n = 0; b.cast = b.mode && BD.SKILL[b.mode] && BD.SKILL[b.mode].to === "foe" && BD.SKILL[b.mode].re && u ? castCells(u, b.mode) : null;
      dom.home.classList.toggle("on", !b.busy && !!R.canLeave(S)); if (b.params.room4) bagTag(S.loot.length, b.params.room4); else if (dom.bagBtn) dom.bagBtn.tag(S.loot.length, 0); if (b.busy || b.auto) dom.home.setAttribute("disabled", ""); else dom.home.removeAttribute("disabled");
      if (GB.layout.u() !== b.u) { b.u = GB.layout.u(); hud(); }                       // 접거나 펴면 얼굴 크기도
      function pips(n, m, k) { var a = []; for (var i = 0; i < Math.max(n, m); i++) a.push(ui.el("i", { class: (k || "") + (i < n ? " on" : "") })); return a; }
      dom.st.innerHTML = "";
      if (u && !b.auto) {
        dom.st.appendChild(ui.el("span", { class: "sx-r" }, [FX.chip(u.elm, 24), ui.el("b", { text: u.name + " Lv" + u.lv })])); dom.st.appendChild(ui.el("span", { text: "체력 " + Math.max(0, u.hp) + "/" + u.max }));
        dom.st.appendChild(ui.el("span", { class: "pp" }, ["행동력 "].concat(S.nx ? [ui.el("i", { class: u.ap > 0 ? "on" : "" }), ui.el("b", { text: u.ap + "/" + u.apMax })] : pips(u.ap, u.apMax)))); dom.st.appendChild(ui.el("span", { class: "pp" }, ["기력 "].concat(pips(u.ki, u.kiMax, "k")))); dom.st.appendChild(ui.el("span", { class: "sx-more", text: "상태 ▸" }));
      } else dom.st.appendChild(ui.el("b", { text: "자동으로 싸우는 중 · 재료 ★ 하나 낮아요" }));
      // 행동 원판: 사람을 누르면 펼쳐지고, 대상을 고르는 동안은 접혀요
      var acts = dom.acts, free = u && !b.busy && !b.auto && !S.over && !u.sleep; acts.innerHTML = ""; acts.style.cssText = "";
      if (b.menu && (!free || b.pend || b.mode)) b.menu = null;
      function add(icon, label, fn, on, cls) { var x = ui.el("button", { type: "button", class: "ac" + (on ? " on" : "") + (cls ? " " + cls : "") }, [typeof icon === "string" ? GB.icon(icon, 28) : icon, ui.el("span", { text: label })]); x.addEventListener("click", function () { if (!b.busy) fn(); }); acts.appendChild(x); return x; }
      if (free && !b.menu && !b.pend && !b.mode) {
        add("drum", "행동", function () { openMenu("root"); }, false, "rv-o");
        if (R.quiet(S)) add("foot", "함께 걷기", function () { setPref("b2Party", !pref("b2Party", true)); GB.sfx.play("tap"); ui.toast(pref("b2Party", true) ? "일행이 함께 걸어요" : "고른 사람만 걸어요"); scene.panel(); }, pref("b2Party", true));
      }
      if (b.menu) { dom.wheel.show(wheelOf(u, b.menu)); aside(u); } else dom.wheel.hide();
      dom.main.classList.toggle("tuck", !!b.menu);
      var p = b.pend, big = p && p.kind !== "info" && p.kind !== "where" && p.kind !== "empty" && !b.busy, pickZ = zoning() && !big;
      var label = big ? { item: p.kind === "item" ? BD.ITEM[S.items[p.i].id].name + " 쓰기" : "", move: "이동", gather: "따기", foe: p.finish ? "불로 마무리" : p.skill ? BD.SKILL[p.skill].name + " 쓰기" : "공격하기", ally: p.skill ? BD.SKILL[p.skill].name + " 쓰기" : "", self: p.skill ? BD.SKILL[p.skill].name + " 쓰기" : "", cast: p.kind === "cast" ? BD.SKILL[p.skill].name + " 쓰기" : "", spell: p.kind === "spell" ? BD.SKILL[p.skill].name + " 쓰기" : "", crate: p.kind === "crate" && S.cover[R.key(p.x, p.y)] ? CN[S.cover[R.key(p.x, p.y)].id] + (S.cover[R.key(p.x, p.y)].gas ? " 터뜨리기" : " 부수기") : "" }[p.kind] : "차례 끝내기";
      var icon = pickZ ? "look" : !big ? "flag" : p.kind === "move" ? "foot" : p.kind === "gather" ? "leaf" : p.kind === "item" ? "potion" : p.kind === "crate" ? "blunt" : p.finish ? "fire" : p.skill ? BD.SKILL[p.skill].magic ? "magic" : SKICON[p.skill] || "star" : ELICON[u.kind] || "sword";
      if (big && p.kind === "foe" && !p.skill && !p.finish && u.wpn) icon = GB.bart.icon(u.wpn, Math.round(46 * GB.layout.u()));
      var main = ui.rb(b.busy ? null : icon, b.busy ? (b.enemy ? "몬스터 차례…" : "…") : pickZ ? "노란 칸 고르기" : label, function () { if (big) confirm(); else endTurn(); }, "big " + (big ? "or" : "blue"), 40);
      if (b.busy || b.auto || pickZ) main.setAttribute("disabled", "");
      var left = R.alive(S, 0).filter(function (x) { return !x.acted && x.ap > 0 && !x.sleep; });
      if (!big && !b.busy && !pickZ) main.appendChild(ui.el("span", { class: "sub", text: "소란 +1" + (left.length ? "\n" + left.length + "명 남음" : "") }));
      if (b.busy && b.enemy) main.appendChild(ui.el("span", { class: "sub", text: "꾹 눌러 빨리" }));
      if (big && p.kind === "move") main.appendChild(ui.el("span", { class: "sub", text: "주황 쪽 보기" }));
      dom.main.innerHTML = ""; dom.main.appendChild(main);
      dom.end.innerHTML = ""; if (p && !b.busy || b.mode && !b.busy) dom.end.appendChild(ui.rb(b.back ? "back" : "close", b.back ? "뒤로" : "취소", function () { b.pend = null; b.mode = null; b.hyp = null; b.menu = b.back; b.back = null; refresh(); }, "mid", 24));
    },
    resize: function (w, h) {
      var f = GB.layout.safe(); if (!b) return;
      V.resize(w, h, { l: f.l + 60 * f.u + 8, r: f.r + Math.max(126, 156 * f.u) + 8, t: f.t + 46 * f.u + 4, b: f.b + 54 * f.u + 8 }, g.S === b.S && b.sized === g.mode); b.sized = g.mode;
    },
    update: function (dt, t) {
      if (!b) return false; if (GB.status.isOpen() || GB.b2bag && GB.b2bag.isOpen()) return true;      // 상태창·가방을 보는 동안은 멈춤
      if (b.ring) { b.ring.t += dt; if (b.ring.t > 1.05) { b.ring.t = 9; ringTap(); } return true; }
      if (b.stop > 0) { b.stop -= dt; return true; }
      var sp = rate(), left = dt * sp;
      if (b.zoomT > 0) b.zoomT -= dt;
      if (b.spin) { var sq = b.spin, st = sq.left * Math.min(1, dt * 11), mn = dt * 1.6; if (Math.abs(st) < mn) st = Math.abs(sq.left) < mn ? sq.left : (sq.left > 0 ? mn : -mn); sq.left -= st; V.turn(st, sq.x, sq.y); if (Math.abs(sq.left) < 1e-6) { b.spin = null; g.phi = Math.abs(g.phi) < 0.01 ? 0 : g.phi; if (g.phi) b.spin = { left: -g.phi, x: sq.x, y: sq.y }; else V.clampCam(); } }
      if (b.camT) { var kk = Math.min(1, dt * 7 * Math.max(1, sp * 0.7)), ex = b.camT.x - g.cx, ey = b.camT.y - g.cy; g.cx += ex * kk; g.cy += ey * kk; if (Math.abs(ex) + Math.abs(ey) < 0.01) b.camT = null; }
      try {
      while (b && b.busy && left > 0) {
        if (!b.cur) { b.cur = b.queue.shift(); if (!b.cur) { idle(); break; } var ps = poseFor(b.cur); if (ps) { b.queue.unshift(b.cur); b.cur = ps; } b.p = 0; b.cur.d = dur(b.cur); begin(b.cur); }
        b.p += left / b.cur.d; left = 0;
        if (b.p >= 1) { left = (b.p - 1) * b.cur.d; stepAnim(b.cur, 1); finishAnim(b.cur); b.cur = null; } else stepAnim(b.cur, b.p);
        if (b.stop > 0) break;
      }
      } catch (e) {      // 장면 하나가 잘못돼도 싸움은 이어 가요: 그 장면만 건너뛰기
        GB.stage.oops(e); if (!b) return false; b.cur = null; b.pose = b.act = b.mag = null; if (!b.busy && b.auto) { b.auto = b.S.auto = false; refresh(); }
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
    slop: 14,                                // 손끝이 이만큼 밀려도 톡으로 (js/stage.js)
    holdMs: function (x, y) { var o = b && canHold() && pickUnit(x, y); return o && (b.pend && b.pend.t === o.uid || zoning() && o.side) ? 750 : GB.HOLD; },      // 칠 적을 고르는 중에는 조금 오래 눌러도 톡으로
    tap: function (x, y) {
      if (!b) return;
      if (b.busy && !b.enemy && !b.auto && !b.over && !b.spin && !g.phi && !b.S.over) { var pre = pickAt(x, y); b.tapQ = pre && { c: pre, u: (R.at(b.S, pre.x, pre.y) || {}).uid, t: Date.now() }; return; }      // 걷거나 치는 동안 미리 누른 것은 끝나자마자
      if (b.ring || b.busy || b.auto || b.S.over || b.wait > 0 || b.spin || g.phi) return; if (b.over) { var oc = V.hit(x, y); overview(false); if (oc) V.look(oc.x, oc.y); GB.sfx.play("tap"); return; }
      var p = b.pend, rh = ringHit(x, y); if (rh) { pickDir(rh.d); return; }
      var ed = (b.edge || []).filter(function (e) { return Math.hypot(e.x - x, e.y - y) < 20; })[0]; if (ed) { b.camT = V.target(ed.u.x, ed.u.y); return; }
      var c = pickAt(x, y);
      if (c) tapCell(c.x, c.y); else if (p || b.mode) { b.pend = null; b.mode = null; b.hyp = null; refresh(); }
    },
    // 꾹 누르기: 누른 사람이나 몬스터 둘레에 동그라미가 차고, 다 차면 창이 열려요 (시장의 재료와 같은 0.42초)
    holding: function (x, y) { if (!b) return; var o = x == null || !canHold() ? null : pickUnit(x, y); b.hold = o ? { uid: o.uid, t: Date.now() } : null; },
    hold: function (x, y) { var o = b && canHold() && pickUnit(x, y); if (!o) return false; if (GB.cookKit) GB.cookKit.buzz(12); info(o); return true; },
    drag: function (dx, dy) { if (!b) return; b.camT = null; V.drag(dx, dy); },
    // 두 손가락으로 비틀기(js/stage.js): a 라디안씩. 손을 떼면 turnEnd 가 가까운 쪽으로 마저 돌려요
    turn: function (a, x, y) { if (!b || b.ring) return; V.warm(); b.camT = null; b.spin = null; b.twAt = { x: x, y: y, s: (b.twAt ? b.twAt.s : 0) + a }; V.turn(a, x, y); },
    turnEnd: function () { if (!b || !b.twAt) return; var p = b.twAt, q = g.phi; b.twAt = null; b.spin = { left: Math.abs(q) > 0.3 && p.s * q > 0 ? (q > 0 ? 1 : -1) * Math.PI / 2 - q : -q, x: p.x, y: p.y }; if (Math.abs(q) > 0.3) GB.sfx.play("tap"); },
    zoom: function (f, x, y) { if (!b) return; b.camT = null; b.zoomT = 0.18; b.over = false; V.zoom(f, x, y); },
  };
  function turnMap() {                       // 돌리기 단추: 고른 사람을 두고 90도. 안 보이면 화면 가운데를 두고
    if (!b || b.ring || b.spin || b.twAt) return; V.warm(); var u = sel(), c = u && !b.over && V.xy(u.x, u.y, 0); if (!c || !V.visible(xy(u.x, u.y))) c = { x: g.pad.l + (g.vw - g.pad.l - g.pad.r) / 2, y: g.pad.t + (g.vh - g.pad.t - g.pad.b) / 2 };
    b.camT = null; b.spin = { left: Math.PI / 2, x: c.x, y: c.y }; GB.sfx.play("tap"); GB.stage.requestDraw();
  }
  function pickOld(x, y) {                   // 물건 놓기, 방향, 갈 곳 고르기: 칸을 먼저 봐요
    var p = b.pend;
    var c = V.hit(x, y, function (X, Y) { var q = R.key(X, Y); return R.at(b.S, X, Y) || b.reach[q] && b.reach[q].d && stand(q) || b.S.gath[q] && b.S.gath[q].n > 0 || R.breakable(b.S.cover[q]) || p && (p.spots && p.spots[q] || p.cells && p.cells[q]) || b.mode === "item" && b.cells && b.cells[q] || b.cast && b.cast[q] || zoning() && zone()[q]; }), k = c && R.key(c.x, c.y), o = unitAt(x, y);
    // 칸을 먼저 보고, 갈 수 있는 칸이 아니면 그 자리에 몸이 보이는 사람·몬스터로
    var active = c && (R.at(b.S, c.x, c.y) || (p && (p.spots && p.spots[k] || p.cells && p.cells[k])) || (b.mode === "item" && b.cells && b.cells[k]) || (b.cast && b.cast[k]) || (!b.mode && sel() && R.pickOk(b.S, sel(), k) && (!o || !o.side)) || b.mode === "face" || (!o && true) || (b.reach[k] && b.reach[k].d && stand(k) && (y > V.xy(o.x, o.y).y || Math.abs(x - V.xy(o.x, o.y).x) > g.s * 0.2 || y < V.xy(o.x, o.y).y - g.s * 0.72)));
    if (!active && o) c = { x: o.x, y: o.y };
    if (!c) { var gt = tallAt(x, y); if (gt) c = gt; } else if (!R.at(b.S, c.x, c.y) && !b.S.cover[k] && !(b.S.gath[k] && b.S.gath[k].n) && !(b.reach[k] && b.reach[k].d) && !b.mode) c = tallAt(x, y) || c;
    return c;
  }
  /* 누른 자리에 겹쳐 있는 것들(칸, 사람, 몬스터, 열매) 가운데 누르려던 것 하나를 점수로 골라요. 몸이 뒤 칸을 가려도 누른 데 제일 가까운 것이 이겨요
     점수: 몬스터 > 손가락 밑 갈 칸 > 동료 > 고른 사람(원판은 발밑이나 배를 눌러야 열려요). 재 보는 법: tests/lab-battle/tapmiss.mjs */
  function pickAt(x, y) {
    var u = sel(), p = b.pend, zn = u && zone(); if (!u || b.mode && !zn || p && p.kind === "where") return pickOld(x, y);
    var S = b.S, best = null, cw = g.w, near = [], busy = b.busy; function put(c, v) { if (!best || v > best.v) best = { v: v, x: c.x, y: c.y }; }
    for (var X = 0; X < g.W; X++) for (var Y = 0; Y < g.H; Y++) { var q = xy(X, Y), dc = Math.abs(x - q.x) / (cw / 2) + Math.abs(y - q.y) / (cw / 4); if (dc <= 1.3) near.push({ x: X, y: Y, dc: dc, k: R.key(X, Y), d: V.depth(X, Y) }); }
    if (p && p.red && p.kind !== "empty") { var rn = near.filter(function (c) { return p.red[c.k]; }).sort(function (a, c) { return a.dc - c.dc; })[0], rb = bodies(x, y).filter(function (o) { return p.red[R.key(o.u.x, o.u.y)]; })[0]; if (rb) return { x: rb.u.x, y: rb.u.y }; if (rn && (rn.dc <= 1 || !near.some(function (c) { return c.dc <= 1 && zn && zn[c.k]; }))) return { x: rn.x, y: rn.y }; }      // 빨간 칸은 조금 벗어나도 공격
    bodies(x, y).forEach(function (o) {
      var m = o.u, k = R.key(m.x, m.y), on = near.some(function (c) { return c.k === k && c.dc <= 1; });
      if (m.side) put(m, 1.25 - o.d * 0.7 + (zn ? zn[k] ? 0.6 : 0 : !u.acted && R.inRange(S, u, m, R.weaponSpec(u)) ? 0.35 : 0) + (on ? 0.2 : 0));
      else if (m === u) { if (on || o.d < 0.3) put(m, (zn ? 0.2 : 0.62) - o.d * 0.5 + (on ? 0.25 : 0)); }
      else put(m, (zn ? 0.3 : 1) - o.d * 0.7 + (on ? 0.25 : 0));
    });
    near.forEach(function (c) {
      var o = R.at(S, c.x, c.y), cv = S.cover[c.k], G = S.gath[c.k], v = 1 - c.dc * 0.62, fr = c.d * 1e-4; if (o) { if (c.dc <= 1) put(c, (o === u ? 0.72 : o.side ? 1.2 : 0.95) - c.dc * 0.3); return; }
      if (zn) { if (zn[c.k]) put(c, v + fr); return; }
      if (G && G.n > 0 && R.pickOk(S, u, c.k)) { put(c, v + 0.28 + fr); return; }
      if (!cv && b.reach[c.k] && b.reach[c.k].d && stand(c.k) && !busy) { put(c, v + 0.12 + fr); return; }
      if (cv && R.breakable(cv)) put(c, v - 0.1); else if (c.dc <= 1) put(c, (G && G.n > 0 || cv ? 0.42 : busy ? 0.6 : 0.12) - c.dc * 0.2 + fr);
    });
    var tl = tallAt(x, y); if (tl && (!best || best.v < 0.5)) return tl;
    return best && { x: best.x, y: best.y };
  }
  function bodies(x, y) { var l = []; b.S.units.forEach(function (m) { if (m.hp <= 0) return; var c = xy(m.x, m.y), dx = (x - c.x) / (g.s * 0.42), dy = (y - (c.y - g.s * 0.36)) / (g.s * 0.6), d = dx * dx + dy * dy; if (d < 1) l.push({ u: m, d: d }); }); return l.sort(function (a, c) { return a.d - c.d; }); }
  function unitAt(x, y) {                    // 몸이 보이는 자리로 찾기 (앞에 선 사람 먼저)
    var best = null; b.S.units.forEach(function (u) { if (u.hp <= 0) return; var c = xy(u.x, u.y); if (Math.abs(x - c.x) < g.s * 0.3 && y < c.y + g.s * 0.12 && y > c.y - g.s * 0.95 && (!best || V.depth(u.x, u.y) > V.depth(best.x, best.y))) best = u; }); return best;
  }
  function canHold() { return !b.spin && !g.phi && !b.busy && !b.auto && !b.ring && !b.over && !b.S.over; }
  function pickUnit(x, y) {                  // 꾹 누를 때: 뭉쳐 있으면 손가락에서 몸 가운데가 제일 가까운 것. 머리 위 이름표를 눌러도 돼요
    var tg = (b.tags || []).filter(function (q) { return x > q.x - 5 && x < q.x + q.w + 5 && y > q.y - 5 && y < q.y + q.h + 5; }).sort(function (p, q) { return Math.abs(p.x + p.w / 2 - x) + Math.abs(p.y + p.h / 2 - y) * 2 - Math.abs(q.x + q.w / 2 - x) - Math.abs(q.y + q.h / 2 - y) * 2; })[0]; if (tg && R.get(b.S, tg.uid).hp > 0) return R.get(b.S, tg.uid);
    var best = null, bd = 1; b.S.units.forEach(function (u) { if (u.hp <= 0) return; var c = xy(u.x, u.y), dx = (x - c.x) / (g.s * 0.42), dy = (y - (c.y - g.s * 0.36)) / (g.s * 0.62), d = dx * dx + dy * dy; if (d < bd) { bd = d; best = u; } }); return best;
  }
  function foeCtx() {
    var r = GB.stage.region(), S = b.S; return { S: S, intent: function (u) { return (b.intents || []).filter(function (q) { return q.uid === u.uid; })[0]; }, one: !!(S.tune && S.tune.one),
      near: function (u) { return R.alive(S, 1).filter(function (m) { return m === u || R.dist(m, u) <= 2 && V.visible(xy(m.x, m.y)); }).sort(function (p, q) { return xy(p.x, p.y).x - xy(q.x, q.y).x; }); },
      spot: function (u) { var c = xy(u.x, u.y), s = g.s; return { x: r.x + c.x - s * 0.44, y: r.y + c.y - s * 0.95, w: s * 0.88, h: s * 1.12 }; } };
  }
  function tallAt(x, y) {                    // 나무 잎이나 바위 윗부분을 눌러도 그 칸으로
    var best = null; Object.keys(b.S.cover).forEach(function (k) { var q = R.un(k), c = xy(q.x, q.y), h = b.S.cover[k].kind === "full" ? 1.15 : 0.6; if (Math.abs(x - c.x) < g.s * 0.34 && y < c.y && y > c.y - g.s * h && (!best || V.depth(q.x, q.y) > V.depth(best.x, best.y))) best = q; }); return best;
  }
  // ── 기술·마법 묶음 ──
  function usable(u, l) { return l.filter(function (id) { return R.canSkill(u, id); }); }
  function openMenu(m) { b.pend = null; b.hyp = null; b.mode = null; b.back = null; b.menu = m; refresh(); }
  function toggleWheel() { openMenu(b.menu ? null : "root"); if (!b.menu) GB.sfx.play("tap"); }
  function aside(u) {                // 원판에 고른 사람이 가려지면 화면을 옮겨요
    var c = xy(u.x, u.y), D = dom.wheel.D, f = GB.layout.safe(); if (b.asideK === b.menu + u.uid + D) return; b.asideK = b.menu + u.uid + D; if (c.x > g.vw - f.r - D - g.w * 0.5 && c.y > g.vh - f.b - D - g.w * 0.2) { var am = V.side(3.5, 0.5); b.camT = V.target(u.x + am[0], u.y + am[1]); }
  }
  // 원판의 스킬·마법을 꾹 누르면: 설명과 쓰는 모습 (js/battle2/tell.js). 세워 두는 몬스터는 이미 받아 둔 이 맵의 것
  function tell(u, id, lock, why) {
    if (!b || b.S.over) return; var m = R.alive(b.S, 1).filter(function (q) { return GB.spr.ready(q.key, "d"); }).sort(function (p, q) { return R.dist(p, u) - R.dist(q, u); })[0]; learned("tell"); if (b.coach) b.coach = b.coach.filter(function (q) { return q.id !== "tell"; }); if (b.tip && b.tip.id === "tell") { b.tip = b.tipOn = null; dom.coach.classList.remove("show"); }
    GB.b2tell.open(id, { u: u, mates: b.S.units.filter(function (q) { return !q.side; }), foe: m && m.key, theme: b.S.theme, live: true, lock: lock || null, why: lock ? null : why });
  }
  function whySkill(u, id) { return u.sleep ? "자는 중이에요" : u.acted ? "이번 차례에는 이미 행동했어요" : u.ap < R.apCost(u, id) ? "행동력이 " + R.apCost(u, id) + " 있어야 해요" : u.ki < R.kiCost(u, id) ? "기력이 " + (R.kiCost(u, id) - u.ki) + "칸 모자라요. 차례마다 1칸씩 차요" : null; }
  function wheelOf(u, m) {
    var S = b.S, ui = GB.ui, C = 35 * Math.max(0.85, GB.layout.u()), H = BD.HERO[u.key], items = [], big = Math.round(C), back = { art: GB.icon("back", 26), label: "뒤로", fn: function () { GB.sfx.play("tap"); openMenu("root"); } };
    function put(q) { var f = q.fn; q.fn = function () { if (b.busy) return; if (q.lock) { GB.sfx.play("tap"); ui.toast(q.name + ": 레벨 " + q.lock + "에 배워요. " + (q.text || ""), 2600); return; } if (q.why) { GB.sfx.play("tap"); ui.toast(q.name + ": " + q.why, 2200); return; } f(); if (b && (b.pend || b.mode)) { b.back = m === "root" ? null : m; b.menu = null; scene.panel(); } }; if (typeof q.art === "string") q.art = GB.icon(q.art, big); items.push(q); }
    if (m === "root") {
      var wi = u.wpn ? GB.bart.icon(u.wpn, big + 8) : ELICON[u.kind] || "sword", done = u.acted ? "이번 차례에는 이미 행동했어요" : u.ap < R.atkCost(u) ? "행동력이 " + R.atkCost(u) + " 있어야 해요" : null, sn = usable(u, u.skills).length, mn = usable(u, u.magics).length;
      put({ id: "atk", name: "공격", art: wi, why: done, fn: function () { if (S.nx) { attackMode(); return; } var t = bestFoe(u); if (t) aim(t); else ui.toast(tooNear(u) ? NEAR : "이번 차례에 닿는 적이 없어요", 2400); } });
      put({ id: "skill", name: "스킬", art: "star", badge: sn || null, fn: function () { openMenu("skill"); } });
      put({ id: "magic", name: "마법", art: FX.chip(u.elm, big), badge: mn || null, fn: function () { openMenu("magic"); } });
      var gk = u.ap >= 1 && Object.keys(S.gath).filter(function (k) { return S.gath[k].n > 0; }).map(function (k) { var q = gatherSpot(u, k); return q && { k: k, d: b.reach[q].d }; }).filter(Boolean).sort(function (a, c) { return a.d - c.d; })[0];
      put({ id: "pick", name: "따기", art: "leaf", why: gk ? null : u.ap < 1 ? "행동력이 1 있어야 해요" : "이번 차례에 닿는 열매가 없어요", fn: function () { aimPick(gk.k); } });
      put({ id: "item", name: "물건", art: "potion", badge: S.items.length ? "×" + S.items.length : null, why: !S.items.length ? "챙겨 온 것이 없어요" : u.ap < 1 ? "행동력이 1 있어야 해요" : null, fn: function () { openMenu("item"); } });
      put({ id: "stance", name: "자세", art: "shield", why: u.acted ? done : null, fn: function () { openMenu("stance"); } });
      var fc = GB.bart.badge(u, Math.round(C * 1.5)); return { key: "root" + u.uid, items: items, center: { art: fc ? ui.el("span", { class: "rv-f" }, [fc]) : GB.icon("close", 24), label: "닫기", fn: toggleWheel } };
    }
    if (m === "skill" || m === "magic") {
      var known = m === "magic" ? u.magics : u.skills, all = H[m === "magic" ? "magic" : "skills"].filter(function (q) { return !BD.SKILL[q.id].passive; }).map(function (q) { return q.id; }); known.forEach(function (id) { if (all.indexOf(id) < 0) all.push(id); });
      all.forEach(function (id) { var K = BD.SKILL[id], lk = known.indexOf(id) < 0 && H[m === "magic" ? "magic" : "skills"].filter(function (q) { return q.id === id; })[0].lv; put({ id: id, name: K.name, art: K.magic ? FX.spellArt(id, big + 6) : SKICON[id] || "star", col: K.magic ? BD.EL[K.el].col : null, ki: R.kiCost(u, id), lock: lk || null, why: whySkill(u, id), text: GB.b2tell.words(id), tell: function () { tell(u, id, lk, whySkill(u, id)); }, fn: function () { useSkill(id); } }); });
      if (m === "skill") { b.mode = "finish"; var ft = !u.acted && u.ap >= 2 && R.alive(S, 1).filter(function (x) { return x.hp / x.max <= R.RULE.finishAt && spots(u, x).best; })[0]; b.mode = null; if (ft) put({ id: "finish", name: "불 마무리", art: "fire", tell: function () { tell(u, "finish"); }, fn: function () { b.mode = "finish"; aim(ft); } }); }
    } else if (m === "item") {
      var seen = {}; S.items.forEach(function (it, i) { var k = it.id + it.star; if (seen[k]) { seen[k].badge = "×" + (parseInt(seen[k].badge.slice(1), 10) + 1); return; } var I = BD.ITEM[it.id]; put(seen[k] = { id: it.id, name: I.name, art: GB.bart.icon(it.id, big + 8), badge: "×1", why: u.ap < 1 ? "행동력이 1 있어야 해요" : null, fn: function () { startItem(i); } }); });
    } else {
      put({ id: "guard", name: "지키기", art: "shield", why: u.acted ? "이번 차례에는 이미 행동했어요" : u.ap < 1 ? "행동력이 1 있어야 해요" : null, fn: function () { b.menu = null; simple(R.guard(S, u)); } });
      put({ id: "watch", name: "경계", art: "look", lock: null, why: S.week < 2 ? (b.params.trip ? "2주차부터, 레벨 2가 되면 쓸 수 있어요" : "2주차부터 쓸 수 있어요") : u.acted ? "이번 차례에는 이미 행동했어요" : u.ap < 2 ? "행동력이 2 있어야 해요" : null, fn: function () { b.menu = null; simple(R.watch(S, u)); } });
      put({ id: "face", name: "방향", art: "turn", fn: faceMode });
    }
    return { key: m + u.uid, items: items, center: back };
  }
  function useSkill(id) {
    var u = sel(), K = BD.SKILL[id], S = b.S, ui = GB.ui; b.pend = null; b.hyp = null;
    if (b.mode === id) { if (K.to === "self") { b.pend = selfPend(id); confirm(); } else { b.mode = null; refresh(); } return; }
    b.mode = id; GB.sfx.play("tap");
    if (S.nx && K.to !== "ally") {
      if (K.to === "self") { if (K.mult && !R.spellOk(S, u, id) || id === "taunt" && !R.alive(S, 1).some(function (m) { return R.dist(m, u) <= K.rng; })) { b.mode = null; ui.toast(K.rng + "칸 안에 적이 없어요"); refresh(); return; } b.pend = selfPend(id); b.pend.red = redOf(selfArea(u, id)); card(); scene.panel(); GB.stage.requestDraw(); return; }
      refresh(); if (K.to === "foe" && !R.alive(S, 1).some(function (m) { return zone()[R.key(m.x, m.y)]; })) ui.toast(K.name + ": 노란 칸 안에 적이 없어요. 취소하고 다가가거나 다른 걸 골라요", 2400); return;
    }
    if (K.to === "self") { if (K.mult && !R.spellOk(S, u, id)) { b.mode = null; ui.toast(K.rng + "칸 안에 적이 없어요"); refresh(); return; } if (id === "taunt" && !R.alive(S, 1).some(function (m) { return R.dist(m, u) <= 2; })) { b.mode = null; ui.toast("2칸 안에 적이 없어요"); refresh(); return; } b.pend = selfPend(id); card(); scene.panel(); GB.stage.requestDraw(); return; }
    if (K.at === "cell") {
      var q = bestCell(u, id); if (q && aimSpell(q.x, q.y)) return;
      var near = !K.wall && R.alive(S, K.heal ? 0 : 1).filter(function (m) { return K.heal ? m.hp < m.max : m.awake; }).sort(function (a, c) { return R.dist(a, u) - R.dist(c, u); })[0]; if (near && aimSpell(near.x, near.y)) return;
      ui.toast(K.wall ? "벽을 세울 빈칸을 누르세요" : K.heal ? "다친 동료가 없어요" : "덮칠 칸을 누르세요"); if (K.heal) b.mode = null; refresh(); return;
    }
    if (K.to === "foe") { var t = bestFoe(u); if (t && aim(t)) return; if (Object.keys(castCells(u, id)).length) { ui.toast({ fire: "태울 풀숲이나 녹일 얼음을 누르세요", ice: "얼릴 물을 누르세요", water: "끌 불을 누르세요", wind: "불이나 증기를 누르세요" }[K.re]); refresh(); return; } ui.toast(K.name + ": 닿는 적이 없어요"); b.mode = null; refresh(); return; }
    var al = R.alive(S, 0).filter(function (v) { return allySpots(u, id, v); }).sort(function (a, c) { return a.hp / a.max - c.hp / c.max; })[0]; if (al && aimAlly(al)) return;
    b.mode = null; ui.toast(id === "tail" && R.quiet(S) ? "조용할 때는 이미 성큼성큼 걸어요" : id === "cheer" ? "2칸 안에 먼저 움직인 동료가 없어요" : "지금은 쓸 동료가 없어요"); refresh();
  }
  var NEAR = "저격총은 4칸 안을 못 쏴요. 물러나거나 스킬과 마법을 쓰세요";
  function tooNear(u) { return u.min && R.alive(b.S, 1).some(function (m) { return m.awake && R.dist(u, m) < u.min; }); }
  function bestFoe(u) {
    var best = null;
    R.alive(b.S, 1).forEach(function (m) { var s = spots(u, m); if (!s.best) return; var me = s.list[here(u)], c = me || s.list[s.best], v = (me ? 100 : 0) + Math.min(m.hp, c.ev) + (c.ev >= m.hp ? 20 : 0); if (!best || v > best.v) best = { v: v, m: m }; });
    return best && best.m;
  }
  var ELICON = { slash: "sword", blunt: "blunt" };
  var SKICON = { cheer: "horn", overheat: "fire", tray: "blunt", bite: "heart", slash: "sword", taunt: "horn", headbutt: "rock", cover: "guard", brace: "shield", heal: "heart", veil: "star", frost: "ice", cleanse: "leaf", sauce: "potion", fullcourse: "sword" };
  function logBox() {
    var ui = GB.ui; ui.balloon({ title: "전투 기록", content: ui.el("div", { class: "b-scroll" }, (b.log.length ? b.log.slice(-40) : ["아직 없어요"]).map(function (l) { return ui.el("div", { class: "small-text", text: l }); })), buttons: [{ label: "닫기" }] });
  }
  function quit() {
    if (b.params.trip) { GB.ui.confirm("포기하고 돌아갈까요?", "챙긴 재료의 절반을 흘리고 바로 가게로 가요. 우주선 칸까지 가면 다 지킬 수 있어요.", "포기하기", function () { b.S.over = "quit"; b.S.loot = b.S.loot.filter(function (l, i) { return i % 2 === 0; }); b.ended = true; ending(); }); return; }
    if (b.params.practice) { GB.go(b.params.back || "day"); return; }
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
  function sd(dx, dy) { var f = V.dir(dx, dy); return { x: f.x * g.w, y: f.y * g.w }; }                 // 판의 한 칸이 화면에서 어느 쪽인지
  function uxy(v, lunge) { return V.xy(v.x + (lunge ? v.lx : 0), v.y + (lunge ? v.ly : 0), V.hAt(v.x, v.y)); }
  function cellsBy() { if (b.order && b.orderMode === g.mode + g.rot) return b.order; var l = []; for (var x = 0; x < g.W; x++) for (var y = 0; y < g.H; y++) l.push({ x: x, y: y, k: R.key(x, y), d: V.depth(x, y) }); b.orderMode = g.mode + g.rot; return b.order = l.sort(function (a, c) { return a.d - c.d; }); }

  function draw(ctx, w, h, t) {
    var S = b.S, s = g.s, cw = g.w, u = sel(), p = b.pend, live = !b.busy && !S.over && !b.auto, marks = {}, objs = [];
    function mark(k, color, pad, stroke, lw, dash, sight) { if (typeof k !== "string") k = R.key(k.x, k.y); (marks[k] = marks[k] || []).push([color, pad == null ? 2 : pad, stroke, lw || 2.5, dash, sight]); }
    function obj(d, o, f) { objs.push({ d: d, o: o, f: f }); }
    function inView(c) { return c.x > -cw && c.x < w + cw && c.y > -cw && c.y < h + cw * 1.6; }
    V.artCheck(); if (V.stale() && !(b.zoomT > 0)) V.bake(Math.min(window.devicePixelRatio || 1, 2));
    if (t - (b.mapT || 0) > 0.25 && dom.mapc) { b.mapT = t; V.mini(dom.mapc, S, b.V, b.wave, t); under(); coach(); }
    var see = []; if (!b.over) { S.units.forEach(function (x) { var v = b.V[x.uid]; if (v && v.alpha > 0 && x.hp > 0) see.push({ c: V.xy(v.x, v.y), d: V.depth(v.x, v.y) }); }); if (live && p && p.k) { var kq = R.un(p.k); see.push({ c: V.xy(kq.x, kq.y), d: V.depth(kq.x, kq.y) }); } }
    function thin(c, d, hh) { return see.some(function (q) { return q.d < d - 0.4 && Math.abs(q.c.x - c.x) < cw * 0.42 && q.c.y > c.y - hh * cw && q.c.y < c.y; }) ? 0.42 : 1; }      // 뒤에 사람이 있으면 비쳐 보이게
    V.sky(ctx, w, h, t);
    ctx.save();
    if (b.quake > 0) ctx.translate(Math.sin(t * 90) * b.quake * 14, Math.cos(t * 70) * b.quake * 10);

    // 이번 차례 끝에 솟는 자리
    var hc = S.over ? {} : R.hotCells(b.S), pul = 0.5 + 0.5 * Math.sin(t * 5);
    if (!b.busy) Object.keys(hc).forEach(function (k) { mark(k, hc[k] !== "steam" ? "rgba(255,70,40," + (0.3 + 0.16 * pul).toFixed(2) + ")" : "rgba(235,242,255," + (0.2 + 0.12 * pul).toFixed(2) + ")", 1, hc[k] !== "steam" ? "#ff6b45" : "#dfe8ff", 2); });
    if (b.danger && live) {
      Object.keys(b.danger).forEach(function (k) { mark(k, "rgba(255,80,100,.26)", 1); });
      if (b.sight) Object.keys(b.sight).forEach(function (k) { mark(k, "rgba(255,214,90,.24)", 1); });
    }
    var zn = live && zone(), rd = zn && p && p.red;
    if (u && live && b.mode !== "face" && !zn) Object.keys(b.reach).forEach(function (k) { if (b.reach[k].d && stand(k)) mark(k, p && (p.spots || p.cells) ? "rgba(110,200,255,.2)" : "rgba(90,195,255,.46)", 2, "rgba(200,240,255,.85)", 1.5); });
    if (live && p && p.cells) Object.keys(p.cells).forEach(function (k) { mark(k, "rgba(255,217,140,.6)", 2, "#ffe08a", 3); });
    if (live && p && p.spots && !rd) Object.keys(p.spots).forEach(function (k) { var c = p.spots[k]; mark(k, c.magic ? "rgba(200,170,255,.34)" : { front: "rgba(255,255,255,.26)", side: "rgba(255,217,90,.4)", back: "rgba(255,100,120,.48)" }[c.dir], 2, c.magic ? "#e6ccff" : DIRCOL[c.dir], k === p.k ? 4 : 2); });
    if (live && p && p.kind === "move" && p.k) mark(p.k, "rgba(255,217,140,.55)", 2, "#ffe08a", 4);
    if (live && b.mode === "item" && b.cells && BD.ITEM[(S.items[b.item] || {}).id] && BD.ITEM[S.items[b.item].id].to === "cell") Object.keys(b.cells).forEach(function (k) { mark(k, "rgba(139,232,168,.4)", 2, "#9df5b5", 1.5); });
    if (live && p && p.kind === "item") mark(p.x != null ? p : p.t ? R.get(S, p.t) : u, p.x != null ? "rgba(255,217,140,.5)" : null, 2, p.x != null ? "#ffe08a" : "#9df5b5", 4);
    if (zn && !(p && p.kind === "self")) Object.keys(zn).forEach(function (k) { if (!rd || !rd[k]) mark(k, rd ? "rgba(255,200,0,.24)" : "rgba(255,200,0,.46)", 1, rd ? "rgba(255,232,56,.7)" : "#ffe838", rd ? 1.5 : 2.2); });
    if (rd) Object.keys(rd).forEach(function (k) { mark(k, "rgba(255,44,62," + (0.5 + 0.16 * pul).toFixed(2) + ")", 1, "#fff", 5, null, true); });
    if (live && areaMode() && !zn) { var AM = areaMode(); for (var ax = u.x - AM.rng; ax <= u.x + AM.rng; ax++) for (var ay = u.y - AM.rng; ay <= u.y + AM.rng; ay++) if (Math.abs(ax - u.x) + Math.abs(ay - u.y) <= AM.rng) mark(R.key(ax, ay), "rgba(255,255,255,.13)", 3, "rgba(255,255,255,.45)", 1.2); }
    if (live && p && p.area && !rd) { var AE = BD.EL[BD.SKILL[p.skill].el], hx = parseInt(AE.col.slice(1), 16), ac = "rgba(" + (hx >> 16) + "," + (hx >> 8 & 255) + "," + (hx & 255) + "," + (0.42 + 0.14 * pul).toFixed(2) + ")"; p.area.forEach(function (q) { mark(q, ac, 2, p.x === q.x && p.y === q.y ? "#fff" : AE.lite, p.x === q.x && p.y === q.y ? 4 : 2.5); }); }
    if (live && p && p.kind === "ally") mark(R.get(S, p.t), null, 2, "#9df5b5", 4);
    if (live && p && p.spots && !rd) mark(R.get(S, p.t), "rgba(255,90,110,.3)", 2, "#ff6f80", 3.5);
    if (live && u && u.gun && p && p.kind === "foe" && !p.skill && !p.finish) { var sy0 = R.strayOf(S, u, R.get(S, p.t)); if (sy0.k) mark(sy0.k, "rgba(255,150,60,.3)", 3, "#ffb04a", 3); }
    if (live && S.nx && u && p && p.kind === "foe" && !p.finish && p.spots[p.k]) { (p.spots[p.k].way || []).concat(u.gun && !p.skill ? [R.strayTank(S, u, R.get(S, p.t)), R.edgeOf(S, u, R.get(S, p.t))].filter(function (q) { return q && q.gas; }) : []).forEach(function (q) { mark(q.k, "rgba(255,150,60,.34)", 3, "#ffb04a", 3); }); }      // 막을 수 있는 것, 터질 수 있는 통
    if (live && !rd && p && p.kind === "crate" && S.cover[R.key(p.x, p.y)] && S.cover[R.key(p.x, p.y)].gas) R.tankCells(S, p.x, p.y, S.cover[R.key(p.x, p.y)].gas).forEach(function (k) { mark(k, { gas: "rgba(255,120,60,.45)", frost: "rgba(120,210,255,.5)", volt: "rgba(255,226,80,.45)" }[S.cover[R.key(p.x, p.y)].gas], 2, "#fff", 2); });
    if (live && !zn && b.cast && !areaMode() && !(p && p.kind === "foe")) Object.keys(b.cast).forEach(function (k) { mark(k, "rgba(255,190,110,.4)", 2, "#ffe08a", p && p.kind === "cast" && p.x + "," + p.y === k ? 4 : 1.5); });
    S.units.forEach(function (m) {           // 몸을 만 아르마딜로가 굴러올 줄
      if (!m.side || m.hp <= 0 || !m.roll || !live) return; var X = m.x, Y = m.y, hh = R.ht(S, m);
      for (var i = 0; i < 5; i++) { X += m.roll.x; Y += m.roll.y; var q = { x: X, y: Y }; if (X < 0 || Y < 0 || X >= g.W || Y >= g.H || b.cover[R.key(X, Y)] || R.ht(S, q) > hh || R.ter(S, q) === "deep") break; hh = R.ht(S, q); mark(q, "rgba(255,120,80," + (0.24 + 0.1 * Math.sin(t * 5)).toFixed(2) + ")", 3, "#ff8f6b", 2); }
    });
    var its = live ? (b.hyp || b.intents || []) : [];
    its.forEach(function (it) { if (it.act === "breath" && it.cells) it.cells.forEach(function (c) { mark(c, "rgba(255,130,50,.30)", 3); }); });
    its.forEach(function (it) { if (it.act !== "spore") return; for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) mark({ x: it.to.x + dx, y: it.to.y + dy }, "rgba(200,130,240,.26)", 3); });

    // 칸 위에 서 있는 것들
    var ne = V.side(1, 0), nw = V.side(0, -1);      // 화면의 오른쪽 위, 왼쪽 위 칸
    Object.keys(b.gath).forEach(function (k) { var q = R.un(k), G = b.gath[k], c = V.xy(q.x, q.y); if (!inView(c)) return; if (G.n > 0 || G.dead || b.cover[k] || G.id !== "g_drop" && G.id !== "g_ember") obj(V.depth(q.x, q.y), 1, function () { var big = b.cover[k], sk = b.shakeG && b.shakeG.k === k ? Math.sin(t * 50) * s * 0.05 * b.shakeG.v : 0; ctx.globalAlpha = big ? thin(c, V.depth(q.x, q.y), big.kind === "full" ? 0.8 : 0.4) : 1; var an0 = G.dead ? "ga_" + G.id.slice(2) + "_" + (G.dead === "ice" ? G.was || 1 : 0) : V.gathArt(G); if (!(G.dead ? V.putScar(ctx, an0, c.x + sk, c.y, G.dead) || V.putScar(ctx, "ga_" + G.id.slice(2) + "_1", c.x + sk, c.y, G.dead) : V.put(ctx, an0, c.x + sk, c.y))) V.gath(ctx, G, c.x, c.y + s * 0.1, s, t, b.shakeG && b.shakeG.k === k ? b.shakeG.v : 0); if (G.scar) HT.scarOn(ctx, G, c.x + sk, c.y, cw, cw * (big ? big.kind === "full" ? 0.85 : 0.5 : 0.25), t); ctx.globalAlpha = 1; }); });
    Object.keys(b.cover).forEach(function (k) { var cv = b.cover[k]; if (cv.g || cv.lm) return; var q = R.un(k), c = V.xy(q.x, q.y); if (!inView(c)) return; obj(V.depth(q.x, q.y), 1, function () { ctx.globalAlpha = thin(c, V.depth(q.x, q.y), cv.kind === "full" ? 0.8 : 0.45); if (V.put(ctx, V.coverArt(cv, S.theme, q.x, q.y), c.x, c.y)) { ctx.globalAlpha = 1; return; } if (cv.id === "cover_wall") { FX.wallAt(ctx, c.x, c.y, cw, b.mag && b.mag.id === "wall" ? 0 : 1); ctx.globalAlpha = 1; return; } if (cv.gas) V.gas(ctx, c.x, c.y + s * 0.12, s, t, cv.gas); else GB.bart.cover(ctx, cv, c.x, c.y - s * 0.26, s); ctx.globalAlpha = 1; }); });
    Object.keys(b.cover).forEach(function (k) {       // 큰 볼거리: 네 칸의 맨 앞 칸 차례에 한 번만
      var cv = b.cover[k], q = R.un(k); if (!cv.lm || (b.cover[R.key(q.x - ne[0], q.y - ne[1])] || {}).lm || (b.cover[R.key(q.x - nw[0], q.y - nw[1])] || {}).lm) return;
      var h0 = R.ht(S, q), c = V.xy(q.x + (ne[0] + nw[0]) / 2, q.y + (ne[1] + nw[1]) / 2, h0); if (c.x < -cw * 2 || c.x > w + cw * 2 || c.y < -cw || c.y > h + cw * 2.2) return; var d = V.depth(q.x, q.y), al = see.some(function (z) { return z.d < d - 0.4 && Math.abs(z.c.x - c.x) < cw * 0.75 && z.c.y > c.y - cw * 1.4 && z.c.y < c.y; }) ? 0.42 : 1;
      obj(d, 1, function () { ctx.globalAlpha = al; if (!V.put(ctx, cv.id, c.x, c.y)) GB.bart.cover(ctx, { kind: "full", id: "cover_rock_big" }, c.x, c.y - s * 0.2, s * 1.7); ctx.globalAlpha = 1; });
    });
    var dock = S.pads.map(R.un).filter(function (q) { return q.x === 0; }), sy = dock.reduce(function (n0, q) { return n0 + q.y; }, 0) / Math.max(1, dock.length), sc = V.xy(-3.1, sy - 0.4, 0); if (sc.x > -cw * 2.2 && sc.y < h + cw * 1.6) V.put(ctx, "sh_land", sc.x, sc.y + Math.sin(t * 1.4) * cw * 0.012);      // 내려앉은 우주선
    Object.keys(b.T).forEach(function (k) { if (b.T[k] !== "grass" && b.T[k] !== "burn") return; var f = b.T[k] === "grass" ? V.grass : V.burning, q = R.un(k), d = V.depth(q.x, q.y); if (!inView(V.xy(q.x, q.y))) return; obj(d, 0, function () { f(ctx, q.x, q.y, t, false); }); obj(d, 3, function () { f(ctx, q.x, q.y, t, true); }); });
    if (live && u && p && p.kind === "move") { var gq = R.un(p.k), gc = xy(gq.x, gq.y); obj(V.depth(gq.x, gq.y), 2, function () { GB.bart.unit(ctx, u, gc.x, gc.y + s * 0.1, s, t, { vx: V.face(p.dir[0], p.dir[1])[0], vy: V.face(p.dir[0], p.dir[1])[1], alpha: 0.62, iso: true }); }); }      // 가서 설 모습
    S.units.forEach(function (x) {
      var v = b.V[x.uid]; if (!v || v.alpha <= 0 || b.over) return;
      obj(Math.ceil(V.depth(v.x, v.y) - 1e-3), 2, function () { drawUnit(ctx, x, v, uxy(v, true), t, u === x && live); });
    });
    if (b.mag && b.V[b.mag.u]) { var mv = b.V[b.mag.u]; obj(V.depth(mv.x, mv.y), 1.5, function () { FX.under(ctx, b.mag, b.mag.pp || 0, t, mv); }); }
    if (b.pose && b.V[b.pose.u]) { var pv0 = b.V[b.pose.u]; obj(V.depth(pv0.x, pv0.y), 1.5, function () { HT.poseUnder(ctx, b.pose.P, b.pose.pp || 0, t, xy(pv0.x, pv0.y), s); }); }
    objs.sort(function (a, c) { return a.d - c.d || a.o - c.o; });
    // 땅을 뒤에서 앞으로 붙이면서 그 줄에 선 것을 바로 위에
    var oi = 0, cs = cellsBy(), i = 0;
    while (i < cs.length) {
      var d = cs[i].d, j = i;
      for (; j < cs.length && cs[j].d === d; j++) {
        var c0 = cs[j], pt = V.xy(c0.x, c0.y), on = inView(pt); if (!on) continue;
        V.ground(ctx, c0.x, c0.y, t);
        (marks[c0.k] || []).forEach(function (q) { V.path(ctx, c0.x, c0.y, q[1]); if (q[0]) { ctx.fillStyle = q[0]; ctx.fill(); } if (q[2]) { ctx.strokeStyle = q[2]; ctx.lineWidth = q[3]; if (q[4]) ctx.setLineDash(q[4]); ctx.stroke(); if (q[4]) ctx.setLineDash([]); if (q[5]) { [0.34, 0.16].forEach(function (z) { ctx.beginPath(); ctx.ellipse(pt.x, pt.y, cw * z, cw * z / 2, 0, 0, 7); ctx.lineWidth = Math.max(2, cw * 0.03); ctx.strokeStyle = "#fff"; ctx.stroke(); }); } } });
        V.terrain(ctx, c0.x, c0.y, t, hc[c0.k]); if (S.pads.indexOf(c0.k) >= 0) V.pad(ctx, c0.x, c0.y, t, live && !!R.canLeave(S));
        if (live && u && b.seen && b.seen[c0.k] && (!p || p.kind === "move" || p.kind === "gather")) { var e0 = V.xy(c0.x, c0.y); txt(ctx, "!", e0.x, e0.y, Math.max(14, s * 0.28), "#ffe08a"); }
      }
      for (; oi < objs.length && objs[oi].d <= d; oi++) objs[oi].f();
      i = j;
    }
    Object.keys(b.goo || {}).forEach(function (k) { var q = R.un(k), c = V.xy(q.x, q.y); ctx.save(); ctx.globalAlpha = 0.55; ctx.fillStyle = "#f0a830"; ctx.beginPath(); ctx.ellipse(c.x, c.y, s * 0.42, s * 0.22, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 0.7; ctx.fillStyle = "#ffe08a"; ctx.beginPath(); ctx.ellipse(c.x - s * 0.12, c.y - s * 0.05, s * 0.12, s * 0.05, 0, 0, 7); ctx.fill(); ctx.restore(); });
    Object.keys(b.fog).forEach(function (k) { var q = R.un(k), c = V.xy(q.x, q.y), ink = b.ink && b.ink[k]; ctx.save(); for (var i = 0; i < 3; i++) { ctx.globalAlpha = ink ? 0.42 : 0.34; ctx.fillStyle = ink ? "#3a3150" : "#eef4ff"; ctx.beginPath(); ctx.ellipse(c.x + s * (-0.24 + i * 0.24) + Math.sin(t + i + q.x) * 3, c.y - s * (0.08 + (i % 2) * 0.18), s * 0.36, s * 0.22, 0, 0, 7); ctx.fill(); } ctx.restore(); });

    if (b.over) { if (b.wave) b.wave.cells.forEach(function (q, i) { foot(ctx, q, b.wave.list[i], t); }); markers(ctx, t); ctx.restore(); return; }
    S.units.forEach(function (x) { var v = b.V[x.uid]; if (!v || v.alpha <= 0 || x.hp <= 0 || !behind(Math.round(v.x), Math.round(v.y))) return; ctx.save(); ctx.globalAlpha = 0.5; drawUnit(ctx, x, v, uxy(v, true), t, false, 0.5); ctx.restore(); });      // 언덕에 가려진 사람
    if (b.wave) b.wave.cells.forEach(function (q, i) { foot(ctx, q, b.wave.list[i], t); });
    if (rd) Object.keys(rd).forEach(function (k) { var q = R.un(k); V.path(ctx, q.x, q.y, 1); ctx.lineJoin = "round"; ctx.lineWidth = 6; ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.stroke(); ctx.lineWidth = 3.2; ctx.strokeStyle = "rgba(255,30,50," + (0.75 + 0.25 * pul).toFixed(2) + ")"; ctx.stroke(); });      // 몸에 가려도 맞는 칸이 보이게
    if (b.zap) zap(ctx, b.zap, t);
    if (b.mag && b.V[b.mag.u]) { FX.shade(ctx, b.mag, b.mag.pp || 0, w, h); FX.over(ctx, b.mag, b.mag.pp || 0, t, b.V[b.mag.u]); }
    S.units.forEach(function (x) { var v = b.V[x.uid]; if (v && v.alpha > 0 && x.hp > 0) drawFace(ctx, x, v, uxy(v, false)); });
    // 가는 길, 몬스터 예고
    if (live && p && p.k && u && b.reach[p.k] && b.reach[p.k].d) arrow(ctx, [xy(u.x, u.y)].concat(R.pathTo(b.reach, p.k).map(function (q) { return xy(q.x, q.y); })), "#ffe9a8", Math.max(3, s * 0.07));
    its.forEach(function (it) {
      var m = R.get(S, it.uid); if (!m || !it.path.length) return;
      arrow(ctx, [xy(it.from.x, it.from.y)].concat(it.path.map(function (q) { return xy(q.x, q.y); })), it.act === "move" ? "rgba(255,200,206,.8)" : "rgba(255,100,118,.98)", Math.max(2.5, s * 0.05), [s * 0.1, s * 0.1], false);
      if (it.act !== "wait") { var e = xy(it.to.x, it.to.y); ctx.save(); ctx.strokeStyle = "rgba(255,120,135,.95)"; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.ellipse(e.x, e.y, s * 0.32, s * 0.17, 0, 0, 7); ctx.stroke(); ctx.restore(); }
    });
    // 앞·옆·뒤 글자와 명중률
    if (live && p && p.spots && !rd) Object.keys(p.spots).forEach(function (k) {
      var q = R.un(k), c = xy(q.x, q.y), z = p.spots[k], big = k === p.k; if (Object.keys(p.spots).length > 8 && !big && g.w < 66) { txt(ctx, Math.round(z.hit * 100) + "%", c.x, c.y, Math.max(12, s * 0.23), DIRCOL[z.dir]); return; }
      if (z.magic) { txt(ctx, Math.round(z.hit * 100) + "%", c.x, c.y, Math.max(13, s * 0.24), "#fff"); return; }
      txt(ctx, DIRNAME[z.dir], c.x, c.y - s * 0.12, Math.max(13, s * (big ? 0.3 : 0.25)), DIRCOL[z.dir]); txt(ctx, Math.round(z.hit * 100) + "%", c.x, c.y + s * 0.15, Math.max(12, s * (big ? 0.26 : 0.22)), "#fff");
    });
    // 서는 칸 둘레 엄폐 방패 (엄폐물과 언덕 턱)
    if (live && u) { var q1 = p && p.k ? R.un(p.k) : u, h1 = R.ht(S, q1); R.DIRS.forEach(function (d) { var n = { x: q1.x + d[0], y: q1.y + d[1] }, c = b.cover[R.key(n.x, n.y)], dh = R.ht(S, n) - h1, kind = c && dh >= 0 ? c.kind : null; if (dh === 1) kind = c ? "full" : "half"; if (dh >= 2) kind = "full"; if (!kind) return; var o = xy(q1.x, q1.y), v = sd(d[0], d[1]); GB.bart.shield(ctx, o.x + v.x * 0.5, o.y + v.y * 0.5, s * 0.14, kind === "full"); }); }
    // 예고: 누구를 어느 쪽에서
    var hits = {};
    its.forEach(function (it) {
      var tagOf = { curl: "몸 말기", crash: "굴러가요", flee: "달아나요", dizzy: "어지러움", bait: "미끼로", breath: "불 뿜기" }[it.act];
      if (tagOf) { var zz = xy(it.to.x, it.to.y); txt(ctx, tagOf, zz.x, zz.y, Math.max(13, s * 0.22), "#ffe08a"); }
      if (!it.target) return;
      var tu = R.get(S, it.target), pos = tu.uid === b.sel && p && p.k && b.hyp ? R.un(p.k) : tu, z = xy(pos.x, pos.y), a = xy(it.to.x, it.to.y), up = s * 0.2;
      arrow(ctx, [{ x: a.x + (z.x - a.x) * 0.25, y: a.y - up + (z.y - a.y) * 0.25 }, { x: a.x + (z.x - a.x) * 0.62, y: a.y - up + (z.y - a.y) * 0.62 }], it.act === "spore" ? "#d79af5" : "#ff6f80", Math.max(3.5, s * 0.075));
      if (p && p.spots) return;
      var q0 = hits[it.target] = hits[it.target] || { z: z, v: 0, d: "front", sleep: false };
      if (it.act === "spore") q0.sleep = true; else { q0.v += Math.round(it.calc.base); if (it.dir === "back" || it.dir === "side" && q0.d === "front") q0.d = it.dir; }
    });
    var tl = tags(Math.min(0.1, Math.max(0, t - (b.tagT || t)))); b.tagT = t; tl.forEach(function (q) { drawTie(ctx, q); }); tl.forEach(function (q) { drawTag(ctx, q, t); });
    Object.keys(hits).forEach(function (k) {
      var q = hits[k], tx = (q.v ? DIRNAME[q.d] + " −" + q.v : "") + (q.sleep ? (q.v ? " " : "") + "💤" : ""), fs = Math.max(13, s * 0.19), y = q.z.y + s * 0.26; ctx.font = GB.font(fs); var tw = ctx.measureText(tx).width + 14;
      GB.assets.roundRect(ctx, q.z.x - tw / 2, y - fs * 0.72, tw, fs * 1.44, fs * 0.72); ctx.fillStyle = "#c93a4c"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#fff"; ctx.stroke(); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#fff"; ctx.fillText(tx, q.z.x, y + 1);
    });
    if (rd && p.kind === "foe" && !p.finish) (p.hits || [{ u: R.get(S, p.t), c: p.spots[p.k] }]).forEach(function (h) { hitPill(ctx, h.u, h.c, w, h.c.soak ? "안 통해요" : "피해 " + (h.c.lo === h.c.hi ? h.c.lo : h.c.lo + "~" + h.c.hi) + (h.c.hits > 1 ? " ×" + h.c.hits : "")); });
    if (rd && p.test) p.test.hits.forEach(function (h) { if (h.u.side && h.dmg) hitPill(ctx, h.u, { hit: R.RULE.hitMagic, weak: h.weak, soft: h.soft }, w, "피해 " + h.dmg); });
    if (live && p && p.test) p.test.hits.forEach(function (h) { if (rd && h.u.side && h.dmg) return;      // 넓은 마법이 줄 피해
      if (!h.dmg && !h.heal) return; var z = xy(h.u.x, h.u.y), good = h.heal && !h.dmg, tx = good ? "+" + h.heal : (h.ko ? "쓰러짐" : "−" + h.dmg) + (h.weak ? " ▲" : h.soft ? " ▼" : ""), fs = Math.max(14, s * 0.22), y = z.y + s * 0.2; ctx.font = GB.font(fs); var tw = ctx.measureText(tx).width + 14;
      GB.assets.roundRect(ctx, z.x - tw / 2, y - fs * 0.72, tw, fs * 1.44, fs * 0.72); ctx.fillStyle = good ? "#2c8f5a" : h.u.side ? "#4a2a8a" : "#c93a4c"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#fff"; ctx.stroke(); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#fff"; ctx.fillText(tx, z.x, y + 1);
    });
    drawHold(ctx); if (live && u) drawRing(ctx, ringAt());
    // 날아가는 것, 반짝임, 숫자
    if (b.pose && b.V[b.pose.u] && b.pose.P.k !== "mon") { var pq = uxy(b.V[b.pose.u], true), ph = GB.spr.hand && GB.spr.hand[b.pose.u]; ph = ph && ph.t === t ? ph : { x: pq.x - s * 0.3, y: pq.y - s * 0.55 }; HT.poseOver(ctx, b.pose.P, b.pose.pp || 0, t, pq, ph, s); }
    if (b.act && b.act.P && !b.act.mg) { var AE1 = b.act, wa = b.V[AE1.a || AE1.u], q1a = V.xy(wa.x + wa.lx * 0.6, wa.y + wa.ly * 0.6, V.hAt(wa.x, wa.y)), q1b = tgt(AE1), hd = GB.spr.hand && GB.spr.hand[AE1.a || AE1.u], up1 = s * 0.42, zz1 = AE1.sx != null ? V.xy(AE1.sx, AE1.sy, V.hAt(Math.max(0, Math.min(g.W - 1, Math.round(AE1.sx))), Math.max(0, Math.min(g.H - 1, Math.round(AE1.sy))))) : null, hm = hd && hd.t === t && !R.get(S, AE1.a || AE1.u).side ? hd : null, qa = Math.atan2(q1b.y - q1a.y, q1b.x - q1a.x);
      HT.draw(ctx, AE1.P, AE1, AE1.p || 0, t, { x: q1a.x, y: q1a.y - up1 }, { x: q1b.x, y: q1b.y - (AE1.t === "crate" ? s * 0.25 : up1) }, hm ? { x: hm.x, y: hm.y } : { x: q1a.x + Math.cos(qa) * s * 0.3, y: q1a.y - up1 + Math.sin(qa) * s * 0.3 }, zz1 ? { x: zz1.x, y: zz1.y - s * 0.4 } : null, s); }
    if (b.erupt) { var er = b.erupt; er.cells.forEach(function (q, i) { var c = V.xy(q.x, q.y), k = Math.max(0, Math.min(1, er.p * 1.6 - i * 0.08)), hh = Math.sin(k * Math.PI) * s * (i ? 0.7 : 1.3); if (V.art("fx_erupt_4") && k > 0 && k < 1) { V.put(ctx, "fx_erupt_" + Math.min(6, 1 + Math.floor(k * 6)), c.x, c.y); return; } if (hh <= 1) return; ctx.save(); ctx.globalAlpha = 0.9; var gr = ctx.createLinearGradient(0, c.y - hh, 0, c.y); gr.addColorStop(0, "rgba(255,236,150,.95)"); gr.addColorStop(0.5, "rgba(255,140,60,.95)"); gr.addColorStop(1, "rgba(230,70,40,.9)"); ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(c.x - s * 0.17, c.y); ctx.quadraticCurveTo(c.x - s * 0.1, c.y - hh * 0.7, c.x + Math.sin(t * 20) * s * 0.03, c.y - hh); ctx.quadraticCurveTo(c.x + s * 0.12, c.y - hh * 0.6, c.x + s * 0.17, c.y); ctx.closePath(); ctx.fill(); ctx.restore(); }); }
    b.puffs.forEach(function (f) { var c = V.xy(f.x, f.y); ctx.save(); ctx.globalAlpha = 1 - f.t; if (f.spark) { ctx.strokeStyle = f.c; ctx.lineWidth = s * 0.06; for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4 + 0.3, r0 = s * (0.12 + f.t * 0.3), r1 = s * (0.22 + f.t * f.r * 0.7); ctx.beginPath(); ctx.moveTo(c.x + Math.cos(a) * r0, c.y - s * 0.38 + Math.sin(a) * r0); ctx.lineTo(c.x + Math.cos(a) * r1, c.y - s * 0.38 + Math.sin(a) * r1); ctx.stroke(); } } else { ctx.fillStyle = f.c; for (var j = 0; j < 10; j++) { var a2 = j * 0.63, r2 = s * f.r * f.t; ctx.beginPath(); ctx.arc(c.x + Math.cos(a2) * r2, c.y - s * 0.2 + Math.sin(a2) * r2 * 0.7, s * 0.13, 0, 7); ctx.fill(); } } ctx.restore(); });
    b.floats.forEach(function (f) { var c = V.xy(f.x, f.y), k = Math.min(1, f.t * 7), sz = Math.max(f.big ? 20 : 15, s * (f.big ? 0.36 : 0.26)) * (1.3 - 0.3 * k); ctx.save(); ctx.globalAlpha = Math.min(1, (1.25 - f.t) * 4); ctx.font = GB.font(sz); var half = ctx.measureText(f.text).width / 2 + 6; txt(ctx, f.text, Math.max(half, Math.min(w - half, c.x)), Math.max(14, c.y - s * (0.75 + f.t * 0.35 - (f.dy || 0))), sz, f.c); ctx.restore(); });
    ctx.restore();
    if (live) edges(ctx, w, h);
    if (b.ring && u) { var rt = R.get(S, b.pendT || u.uid), rc = xy(rt.x, rt.y), rr = s * (1.4 - b.ring.t * 1.2); ctx.beginPath(); ctx.arc(rc.x, rc.y - s * 0.3, s * 0.5, 0, 7); ctx.strokeStyle = "#ffe08a"; ctx.lineWidth = 5; ctx.stroke(); ctx.beginPath(); ctx.arc(rc.x, rc.y - s * 0.3, Math.max(2, rr), 0, 7); ctx.strokeStyle = "#fff"; ctx.lineWidth = 4; ctx.stroke(); txt(ctx, "겹칠 때 눌러요", rc.x, rc.y - s * 1.2, 18, "#fff"); }
    if (b.banner) { var bt = b.banner.t, al = Math.min(1, bt * 6, (1.1 - bt) * 5), yy = h * 0.42; ctx.save(); ctx.globalAlpha = Math.max(0, al); ctx.fillStyle = "rgba(12,14,36,.82)"; ctx.fillRect(0, yy - 32, w, 64); ctx.font = GB.font(30, 400, true); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = b.banner.c; ctx.fillText(b.banner.text, w / 2 + (1 - Math.min(1, bt * 5)) * 40, yy); ctx.restore(); }
  }
  function under() {                         // 왼쪽 단추 밑에 사람이나 몬스터가 있으면 단추를 비치게
    var m = dom.mates, x1 = m.offsetLeft + m.offsetWidth, y0 = m.offsetTop, y1 = y0 + m.offsetHeight, hid = !b.over && b.S.units.some(function (u) { var v = b.V[u.uid]; if (!v || v.alpha <= 0 || u.hp <= 0) return false; var c = uxy(v); return c.x - g.s * 0.3 < x1 && c.x > m.offsetLeft - g.s * 0.3 && c.y > y0 && c.y - g.s * 1.15 < y1; });
    if (hid !== b.hid) { b.hid = hid; m.classList.toggle("thin", hid); }
  }
  function overview(on) {                    // 맵 전체 ↔ 가까이
    var u = sel(); b.over = on; b.camT = null; if (on) { b.pend = null; b.mode = null; b.hyp = null; g.min = Math.min(g.min, g.fit); V.setW(g.fit); V.look((g.W - 1) / 2, (g.H - 1) / 2); card(); scene.panel(); } else { V.setW(g.base); if (u) V.look(u.x, u.y); } GB.stage.requestDraw();
  }
  function markers(ctx, t) {                 // 전체 보기에서는 사람을 동그라미로
    var S = b.S; S.units.forEach(function (x) { var v = b.V[x.uid]; if (!v || v.alpha <= 0 || x.hp <= 0) return; var c = V.xy(v.x, v.y), r = x.side ? 8 : 10; ctx.beginPath(); ctx.arc(c.x, c.y - 6, r, 0, 7); ctx.fillStyle = x.side ? (v.awake ? "#ff4a66" : "#8d86a8") : "#ffd95a"; ctx.fill(); if (x.side) GB.spr.monFace(ctx, x.key, c.x, c.y - 6, r - 1); ctx.lineWidth = 2.5; ctx.strokeStyle = x.side ? (v.awake ? "#ff4a66" : "#fff") : "#231a33"; ctx.stroke(); if (!x.side) { ctx.font = GB.font(12); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#3a2208"; ctx.fillText(FACE[x.key], c.x, c.y - 5); } });
    txt(ctx, "보고 싶은 곳을 누르면 가까이 가요", (g.pad.l + g.vw - g.pad.r) / 2, g.vh - g.pad.b - 14, 16, "#fff");
  }
  // 앞의 큰 것이나 언덕에 가려진 사람 찾기
  function behind(x, y) { var h = R.ht(b.S, { x: x, y: y }); function H(a, c) { return a < 0 || c < 0 || a >= g.W || c >= g.H ? 0 : b.S.h[a + "," + c] || 0; } var a = V.side(-1, 0), c = V.side(0, 1); return H(x + a[0], y + a[1]) > h || H(x + c[0], y + c[1]) > h || H(x + a[0] + c[0], y + a[1] + c[1]) > h + 1; }
  function drawRing(ctx, rg) {               // 방향 넷: 주황 = 제일 덜 맞는 쪽, 빨간 숫자 = 그쪽을 볼 때 맞을 피해
    if (!rg) return; rg.l.forEach(function (z) {
      var r = rg.r, an = Math.atan2(z.y - rg.o.y, z.x - rg.o.x), cx = Math.cos(an), sy = Math.sin(an); ctx.save(); ctx.beginPath(); ctx.arc(z.x, z.y, r, 0, 7); ctx.fillStyle = z.on ? "#ffb259" : "#fff8e6"; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = "#231a33"; ctx.stroke();
      arrow(ctx, [{ x: z.x - cx * r * 0.45, y: z.y - sy * r * 0.45 }, { x: z.x + cx * r * 0.18, y: z.y + sy * r * 0.18 }], "#3a2208", r * 0.22);
      if (z.dmg || z.z) { var tx = z.dmg ? "−" + z.dmg : "💤", fs = 14; ctx.font = GB.font(fs); var tw = ctx.measureText(tx).width + 12, yy = z.y + (sy < 0 ? -1 : 1) * (r + 6); GB.assets.roundRect(ctx, z.x - tw / 2, yy - 10, tw, 20, 10); ctx.fillStyle = "#c93a4c"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#fff"; ctx.stroke(); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#fff"; ctx.fillText(tx, z.x, yy + 1); }
      ctx.restore(); });
  }
  function foot(ctx, q, m, t) {              // 곧 몬스터가 올 자리: 빨간 발자국과 얼굴
    var c = V.xy(q.x, q.y), s = g.s, p = 0.6 + 0.4 * Math.sin(t * 6); ctx.save(); V.path(ctx, q.x, q.y, 2); ctx.fillStyle = "rgba(230,50,80," + (0.25 + 0.2 * p).toFixed(2) + ")"; ctx.fill(); ctx.lineWidth = 3; ctx.setLineDash([7, 5]); ctx.strokeStyle = "#ff8fa0"; ctx.stroke(); ctx.setLineDash([]); V.put(ctx, "tr_foot", c.x, c.y);
    var y = c.y - s * 0.5 - p * s * 0.05, r = Math.max(14, s * 0.24); ctx.beginPath(); ctx.moveTo(c.x - r * 0.4, y + r * 0.8); ctx.lineTo(c.x, y + r * 1.7); ctx.lineTo(c.x + r * 0.4, y + r * 0.8); ctx.fillStyle = "#c93a4c"; ctx.fill(); ctx.beginPath(); ctx.arc(c.x, y, r + 2, 0, 7); ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = m && m.elite ? "#ffd36b" : "#fff"; ctx.stroke(); if (!m || !GB.spr.monFace(ctx, m.k, c.x, y, r)) txt(ctx, "!", c.x, y, r * 1.2, "#fff"); ctx.restore();
  }
  function zap(ctx, z, t) {                  // 번개가 퍼진 칸
    ctx.save(); ctx.globalAlpha = Math.max(0, 1 - z.p); z.ks.forEach(function (k, i) { var q = R.un(k), c = V.xy(q.x, q.y), w = g.w; V.path(ctx, q.x, q.y, 2); ctx.fillStyle = "rgba(255,240,120,.5)"; ctx.fill(); ctx.strokeStyle = "#fffbe0"; ctx.lineWidth = w * 0.035; ctx.beginPath(); for (var j = 0; j <= 5; j++) { var x = c.x - w * 0.32 + j * w * 0.128, y = c.y + Math.sin(j * 2.6 + i + Math.floor(t * 22)) * w * 0.08; if (j) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke(); }); ctx.restore();
  }
  function edges(ctx, w, h) {                // 화면 밖에 있는 깨어난 몬스터 쪽을 가리키는 표시
    var P = g.pad, x0 = P.l + 18, x1 = w - P.r - 18, y0 = P.t + 18, y1 = h - P.b - 18;
    b.edge = [];
    R.order(b.S).concat(b.wave ? [{ x: b.wave.cells[0].x, y: b.wave.cells[0].y, key: b.wave.list[0].k }] : []).forEach(function (m) {
      var c = xy(m.x, m.y); c.y -= g.s * 0.4; if (c.x > 0 && c.x < w && c.y > 0 && c.y < h) return;
      var ex = Math.max(x0, Math.min(x1, c.x)), ey = Math.max(y0, Math.min(y1, c.y)), an = Math.atan2(c.y - ey, c.x - ex);
      ctx.save(); ctx.translate(ex, ey); ctx.beginPath(); ctx.arc(0, 0, 16, 0, 7); ctx.fillStyle = "#c93a4c"; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = "#fff"; ctx.stroke(); ctx.rotate(an); ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(15, -8); ctx.lineTo(15, 8); ctx.closePath(); ctx.fillStyle = "#fff"; ctx.fill(); ctx.restore(); if (!GB.spr.monFace(ctx, m.key, ex, ey, 13)) txt(ctx, "!", ex, ey, 16, "#fff");
      b.edge.push({ x: ex, y: ey, u: m });
    });
  }
  function drawUnit(ctx, x, v, c, t, isSel, al) {
    var s = g.s, foot = c.y + s * 0.1 + (v.sink || 0) * s, sx = c.x + Math.sin(t * 60) * v.shake * s * 0.05;
    if (isSel) { ctx.save(); ctx.strokeStyle = "#ffe08a"; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.ellipse(c.x, c.y, s * 0.39, s * 0.19, 0, 0, 7); ctx.stroke(); ctx.restore(); }
    if (x.side && x.elm !== "none") { ctx.save(); ctx.globalAlpha = 0.85 * v.alpha * (al || 1); ctx.beginPath(); ctx.ellipse(c.x, c.y + s * 0.02, s * 0.37, s * 0.18, 0, 0, 7); ctx.lineWidth = Math.max(4, s * 0.075); ctx.strokeStyle = "#17132b"; ctx.stroke(); ctx.lineWidth = Math.max(2.5, s * 0.045); ctx.strokeStyle = BD.EL[x.elm].col; ctx.stroke(); ctx.restore(); }
    var acted = !x.side && x.acted && x.ap <= 0 && !b.busy;
    var fc = V.face(v.fx, v.fy); if (x.hp / x.max <= 0.6) { if (x.side) GB.spr.load(x.key, "w"); else GB.spr.need(x, "w"); } if (v.ghost > 0.05) { var g0 = V.xy(v.x, v.y, V.hAt(v.x, v.y)); [0, 0.5].forEach(function (z) { GB.bart.unit(ctx, x, g0.x + (c.x - g0.x) * z, g0.y + (c.y - g0.y) * z + s * 0.1, s, t, { vx: fc[0], vy: fc[1], alpha: (0.16 + z * 0.2) * v.ghost, iso: true }); }); }      // 피하고 난 자리의 잔상
    if (v.lean) { ctx.save(); ctx.translate(sx, foot); ctx.rotate(v.lean); ctx.translate(-sx, -foot); }
    GB.bart.unit(ctx, x, sx, foot - (v.hop || 0) * s, s, t, { vx: fc[0], vy: fc[1], tired: (v.hp == null ? x.hp : v.hp) / x.max <= TIRED && b.S.over !== "win", sleep: v.sleep, curl: v.curl, dizzy: v.dizzy, act: !x.side && b.S.over === "win" && !b.busy ? { k: "j" } : v.act, alpha: v.alpha * (acted ? 0.72 : 1) * (al || 1), flash: v.flash, iso: true });
    if (v.lean) ctx.restore();
  }
  // 적을 눌렀을 때 머리 위에 크게: 명중 확률과 피해 (사용자 12-25)
  function hitPill(ctx, m, c, w, sub) {
    var s = g.s, q = xy(m.x, m.y), a = Math.round(c.hit * 100) + "%", f1 = Math.max(21, s * 0.34), f2 = Math.max(14, s * 0.19), f0 = Math.max(14, s * 0.2), col = c.hit >= 0.8 ? "#8df0a4" : c.hit >= 0.5 ? "#ffe066" : "#ff9aa6";
    ctx.save(); ctx.font = GB.font(f0); var w0 = ctx.measureText("명중 ").width; ctx.font = GB.font(f1); var w1 = ctx.measureText(a).width; ctx.font = GB.font(f2); sub += c.weak ? " ▲" : c.soft ? " ▼" : ""; var w2 = ctx.measureText(sub).width, W = Math.max(w0 + w1, w2) + 22, H = f1 + f2 + 15, top = GB.layout.safe().t + 54 * GB.layout.u(), y = q.y - s * 1.2 - H, x = Math.max(6, Math.min(w - W - 6, q.x - W / 2)), low = y < top; if (low) y = q.y + s * 0.3;
    ctx.beginPath(); ctx.moveTo(q.x - 9, low ? y + 1 : y + H - 1); ctx.lineTo(q.x, low ? y - 9 : y + H + 9); ctx.lineTo(q.x + 9, low ? y + 1 : y + H - 1); ctx.closePath(); ctx.fillStyle = "#2b2140"; ctx.fill();
    GB.assets.roundRect(ctx, x, y, W, H, 12); ctx.fillStyle = "rgba(43,33,64,.96)"; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = col; ctx.stroke(); ctx.textBaseline = "middle"; ctx.textAlign = "left";
    var X = x + (W - w0 - w1) / 2; ctx.font = GB.font(f0); ctx.fillStyle = "#fff"; ctx.fillText("명중 ", X, y + 7 + f1 * 0.56); ctx.font = GB.font(f1); ctx.fillStyle = col; ctx.fillText(a, X + w0, y + 7 + f1 * 0.52); ctx.textAlign = "center"; ctx.font = GB.font(f2); ctx.fillStyle = "#fff"; ctx.fillText(sub, x + W / 2, y + H - 6 - f2 * 0.5); ctx.restore();
  }
  function drawFace(ctx, x, v, c) {      // 바라보는 쪽 세모 (땅에 안 가리게 따로)
    var s = g.s, d = sd(v.fx, v.fy), tx = c.x + d.x * 0.62, ty = c.y + d.y * 0.62, an = Math.atan2(d.y, d.x), ts = s * 0.13; ctx.save(); ctx.globalAlpha = v.alpha;
    ctx.beginPath(); ctx.moveTo(tx + Math.cos(an) * ts, ty + Math.sin(an) * ts); ctx.lineTo(tx + Math.cos(an + 2.2) * ts, ty + Math.sin(an + 2.2) * ts); ctx.lineTo(tx + Math.cos(an - 2.2) * ts, ty + Math.sin(an - 2.2) * ts); ctx.closePath(); ctx.fillStyle = x.side ? "#ff6f80" : "#ffe08a"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#231a33"; ctx.stroke(); ctx.restore();
  }
  /* 머리 위 이름표: [속성 동전][체력]. 몬스터 이름표의 테두리는 그 속성 색이고, 발밑 동그라미도 같은 색이에요
     뭉쳐 있으면 서로 밀어내서 안 겹치게 벌리고, 머리에서 멀어진 것은 줄로 이어요 */
  function tags(dt) {
    var s = g.s, l = []; b.S.units.forEach(function (x) {
      var v = b.V[x.uid]; if (!v || v.alpha <= 0) return; var c = uxy(v, true), h = Math.max(17, s * 0.25), cr = x.side ? Math.max(11, s * 0.16) : 0, bw = x.side && !v.awake ? Math.max(20, s * 0.28) : Math.max(36, s * 0.56), w = bw + cr * 1.5;
      l.push({ uid: x.uid, u: x, v: v, c: c, w: w, h: h, bw: bw, cr: cr, ax: c.x - w / 2, ay: c.y - s * (x.side ? 0.9 : 1.02) - h / 2, x: 0, y: 0, hv: x.side ? 1 : 0.25 });
    });
    l.sort(function (p, q) { return p.ay - q.ay || p.ax - q.ax; }); l.forEach(function (q) { q.x = q.ax; q.y = q.ay; });
    for (var n = 0; n < 14; n++) { var hit = false; for (var i = 0; i < l.length; i++) for (var j = i + 1; j < l.length; j++) {
      var A = l[i], B = l[j], ph = Math.max(A.cr * 2, A.h, B.cr * 2, B.h) + 3, ox = Math.min(A.x + A.w, B.x + B.w) - Math.max(A.x, B.x) + 5, oy = ph - Math.abs(A.y - B.y); if (ox <= 0 || oy <= 0) continue; hit = true;
      var t = A.hv + B.hv, a = A.hv / t, z = B.hv / t, sx = A.x + A.w / 2 <= B.x + B.w / 2 ? 1 : -1; if (Math.abs(A.ax - B.ax) < 2) sx = A.ay <= B.ay ? -1 : 1;
      if (ox * 0.8 < oy) { A.x -= sx * ox * a; B.x += sx * ox * z; } else { var sy = A.y <= B.y ? 1 : -1; A.y -= sy * oy * a; B.y += sy * oy * z * 0.4; A.y -= sy * oy * z * 0.6; }
    } if (!hit) break; }
    l.forEach(function (q) { var v = q.v, dx = q.x - q.ax, dy = q.y - q.ay, k = v.tg ? Math.min(1, dt * 12) : 1, o = v.tg || { x: 0, y: 0 }; v.tg = { x: o.x + (dx - o.x) * k, y: o.y + (dy - o.y) * k }; q.x = q.ax + v.tg.x; q.y = q.ay + v.tg.y; });
    return b.tags = l;
  }
  function drawTie(ctx, q) {             // 멀어진 이름표와 머리를 잇는 줄
    var s = g.s, cx = q.x + q.w / 2, cy = q.y + q.h / 2, hx = q.c.x, hy = q.c.y - s * 0.66; if (!q.u.side || Math.hypot(q.x - q.ax, q.y - q.ay) < s * 0.16) return;
    ctx.save(); ctx.globalAlpha = q.v.alpha; ctx.lineCap = "round"; [[5, "#17132b"], [2.4, BD.EL[q.u.elm].lite]].forEach(function (z) { ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(hx, hy); ctx.lineWidth = z[0]; ctx.strokeStyle = z[1]; ctx.stroke(); }); ctx.beginPath(); ctx.arc(hx, hy, 4, 0, 7); ctx.fillStyle = BD.EL[q.u.elm].col; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#fff"; ctx.stroke(); ctx.restore();
  }
  function drawTag(ctx, q, t) {
    var x = q.u, v = q.v, s = g.s, f = Math.max(0, v.hp / x.max), bx = q.x + q.cr * 1.5, by = q.y, h = q.h, E = BD.EL[x.elm], cy = by + h / 2; ctx.save(); ctx.globalAlpha = v.alpha;
    GB.assets.roundRect(ctx, bx - (x.side ? q.cr * 0.6 : 0) - 3, by - 3, q.bw + (x.side ? q.cr * 0.6 : 0) + 6, h + 6, (h + 6) / 2); ctx.fillStyle = x.side ? E.col : "#17132b"; ctx.fill(); if (x.side) { ctx.lineWidth = 1.5; ctx.strokeStyle = "#17132b"; ctx.stroke(); }
    GB.assets.roundRect(ctx, bx - (x.side ? q.cr * 0.5 : 0), by, q.bw + (x.side ? q.cr * 0.5 : 0), h, h / 2); ctx.fillStyle = "#17132b"; ctx.fill();
    if (x.side && !v.awake) txt(ctx, "…", bx + q.bw * 0.52, cy - h * 0.16, Math.max(16, s * 0.26), "#e8ecff");         // 아직 못 알아챈 몬스터
    else {
      if (f > 0) { ctx.save(); GB.assets.roundRect(ctx, bx - (x.side ? q.cr * 0.5 : 0) + 1, by + 1, q.bw + (x.side ? q.cr * 0.5 : 0) - 2, h - 2, h / 2); ctx.clip(); ctx.fillStyle = f <= 0.3 ? "#e8862a" : x.side ? "#e04a62" : "#3fae62"; ctx.fillRect(bx - q.cr, by, q.cr + q.bw * f, h); ctx.fillStyle = "rgba(255,255,255,.22)"; ctx.fillRect(bx - q.cr, by, q.cr + q.bw * f, h * 0.36); ctx.restore(); }
      txt(ctx, String(Math.max(0, v.hp)), bx + q.bw * (x.side ? 0.54 : 0.5), cy + 0.5, Math.max(14, s * 0.21));
    }
    if (x.side) { FX.icon(ctx, x.elm, q.x + q.cr, cy, q.cr); affMark(ctx, x, { x: q.x + q.w - s * 0.34 }, cy); }
    var ic = []; if (v.dim) ic.push("🌙"); if (v.free) ic.push("🍃"); if (v.sleep) ic.push("💤"); if (v.veil) ic.push("🔆"); if (v.guard) ic.push("🛡"); if (v.over) ic.push("👁"); if (v.taunt) ic.push("💢"); if (v.buff) ic.push("⬆"); if (v.slow) ic.push("🐌");
    ic.forEach(function (e, i) { txt(ctx, e, q.x + q.w - s * 0.06 - i * s * 0.24, by + h + s * 0.12, Math.max(14, s * 0.24)); });
    ctx.restore();
  }
  function drawHold(ctx) {               // 꾹 누르는 동안: 누른 것 둘레에 동그라미가 차요
    var h = b.hold, u = h && R.get(b.S, h.uid); if (!u) return; var p = (Date.now() - h.t) / GB.HOLD; if (p < 0.22) return; p = Math.min(1, (p - 0.22) / 0.74);
    var c = xy(u.x, u.y), s = g.s, y = c.y - s * 0.38, r = s * 0.6; ctx.save(); ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(c.x, y, r, 0, 7); ctx.fillStyle = "rgba(255,240,200,.16)"; ctx.fill(); ctx.lineWidth = 9; ctx.strokeStyle = "rgba(23,19,43,.75)"; ctx.stroke(); ctx.beginPath(); ctx.arc(c.x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p); ctx.lineWidth = 5; ctx.strokeStyle = "#ffd36b"; ctx.stroke(); ctx.restore(); txt(ctx, u.name, c.x, y + r + 16, 17, "#fff");
  }
  function affMark(ctx, x, c, by) {      // 속성 마법을 고르는 중이면 ▲ 잘 통함, ▼ 잘 안 통함
    var K = !b.busy && b.mode && BD.SKILL[b.mode]; if (!K || !K.magic || !K.mult) return; var a = BD.MON[x.key].fireproof && K.el === "fire" ? 0 : BD.aff(K.el, x.elm); if (a !== 1) txt(ctx, a > 1 ? "▲" : a ? "▼" : "✕", c.x + g.s * 0.44, by, Math.max(16, g.s * 0.26), a > 1 ? "#ffb347" : "#cfd8ff");
  }
  return scene;
})();
