/* 3D로 빚어 2D처럼 찍은 움직임 그림 (주인공 넷, 1장 손님 열, 몬스터 여덟)
   - 그림은 assets/spr/<이름>_<묶음>.webp 한 장에 모여 있고, 어느 칸인지는 js/sprites-data.js 에 있어요 (3d_test/source/pack.py 가 만들어요)
   - 묶음: s 영업, k 닷지에 앉은 뒷모습(js/meal.js), b 전투. 칸 이름은 '동작_방향_번호' (예: w_se_3 = 오른쪽 아래로 걷기 넷째 장)
   - 그림이 아직 안 왔거나 없는 사람이면 false를 돌려줘서, 부르는 쪽이 옛 자리 그림을 그려요 */
GB.spr = (function () {
  var D = GB.sprData || { v: "", who: {} }, cache = {}, INK = "#2a1b24";
  function faceSet(k) { return GB.b2data && has(k, "d") ? "d" : "b"; }       // 얼굴로 쓸 그림: 시험판은 마름모 그림, 본편은 전과 같이
  function has(who, set) { return !!(D.who[who] && D.who[who][set]); }
  function load(who, set) {
    var k = who + "_" + set; if (cache[k]) return cache[k];
    var r = cache[k] = { ok: false, bad: false, img: null }; if (!has(who, set)) { r.bad = true; return r; }
    var im = new Image();
    im.onload = function () { r.img = im; r.ok = true; if (GB.stage) GB.stage.requestDraw(); };
    var hat = GB.xmas && GB.xmas.spr(who, set);      // 크리스마스: 산타 모자를 쓴 그림 (js/xmas.js)
    im.onerror = function () { if (hat) { GB.xmas.fail(who); delete cache[k]; load(who, set); } else r.bad = true; };
    im.src = hat || GB.config.assetDir + (who.indexOf("@") > 0 ? "spr/out/" + k.replace("@", "_") + ".webp?v=" + GB.wear.V : "spr/" + k + ".webp?v=" + D.v);
    return r;
  }
  /* 입은 옷 그림 (js/battle/wear.js): 이름은 '누구@옷'. 칸 표와 그림을 그때 받고, 다 올 때까지는 원래 옷으로 그려요 */
  var asked = {};
  function table(who, out) {
    var k = who + "@" + out; if (D.who[k]) return k; if (asked[k]) return null; asked[k] = 1;
    fetch(GB.config.assetDir + "spr/out/" + who + "_" + out + ".json?v=" + GB.wear.V).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { D.who[k] = j; load(k, "d"); if (GB.stage) GB.stage.requestDraw(); }).catch(function () { setTimeout(function () { asked[k] = 0; }, 4000); });
    return null;
  }
  function dressed(who, out) { var k = out && table(who, out); return k && load(k, "d").ok ? k : null; }
  function need(u, set) { var out = GB.wear.unit(u), k = out && table(u.key, out); if (!out) load(u.key, set); else if (k) load(k, set); }      // 싸우는 사람에게 필요한 묶음 미리 받기
  function trim() { Object.keys(cache).forEach(function (k) { var m = /^(\w+)@([a-z]+)_/.exec(k); if (m && GB.wear.on(m[1]) !== m[2]) delete cache[k]; }); }      // 아무도 안 입은 옷 그림은 놓아주기
  function forget(list, set) { list.forEach(function (k) { delete cache[k + "_" + set]; }); }      // 그림을 바꿔 끼울 때 (js/xmas.js)
  function ready(who, set) { return has(who, set) && load(who, set).ok; }
  function waiting(who, set) { if (!has(who, set)) return false; var r = load(who, set); return !r.ok && !r.bad; }   // 오는 중 (잠깐 비워 둠)
  function frame(who, set, f) { return D.who[who][set][f]; }

  /* 한 장 그리기. x, y = 발밑, u = 1단위 크기(px). o: flip 좌우 뒤집기, sy 숨쉬기, flash 번쩍, back(ctx)·front(ctx) 뒤·앞에 덧그리기 */
  function draw(ctx, who, set, f, x, y, u, o) {
    var r = load(who, set), m = r.ok && frame(who, set, f); if (!m) return false;
    o = o || {}; var k = u / 100;
    ctx.save(); ctx.translate(x, y); if (o.flip || o.sy) ctx.scale(o.flip ? -1 : 1, o.sy || 1);
    if (o.back) o.back(ctx, m, k);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(r.img, m[0], m[1], m[2], m[3], m[4] * k, m[5] * k, m[2] * k, m[3] * k);
    if (o.flash > 0) { ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha *= Math.min(1, o.flash) * 0.75; ctx.drawImage(r.img, m[0], m[1], m[2], m[3], m[4] * k, m[5] * k, m[2] * k, m[3] * k); ctx.restore(); }
    if (o.front) o.front(ctx, m, k);
    ctx.restore(); return true;
  }

  // ── 영업 화면 사람 ─────────────────────
  // 가는 쪽: gx+ 오른쪽 아래, gy+ 왼쪽 아래, gx− 왼쪽 위, gy− 오른쪽 위
  function dirOf(dx, dy) { return Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? "se" : "nw") : dy > 0 ? "sw" : "ne"; }
  function side(d) { return { v: d === "nw" || d === "ne" ? "ne" : "se", flip: d === "sw" || d === "nw" }; }
  var SCALE = 0.52;      // 1단위 = 바닥 칸 너비의 0.52배 (3D 방을 만들 때도 이 비율)

  // ── 전투 ───────────────────────────
  var BIG = { kingcrab: 1.15, lizard: 1.3 };      // 0.9.5 1장 우두머리는 조금 크게
  var HERO = { owner: 1, nari: 1, rock: 1, ciel: 1, haerang: 1, wingka: 1 };      // 0.9.4 해랑·윙카
  var AT = { hero: [0.16, 0.32, 0.43, 0.5, 0.6, 0.76, 0.9], mon: [0.12, 0.26, 0.36, 0.42, 0.5, 0.62, 0.78, 0.92] }, HIT = { hero: 0.5, mon: 0.42 };
  function near(a, t) { var b = 0; a.forEach(function (q, i) { if (Math.abs(q - t) < Math.abs(a[b] - t)) b = i; }); return b; }
  var hand = {}, KIND = { gear_laser_sword: "sword", gear_beam_whip: "whip", gear_beam_knuckle: "knuckle", gear_heat_pistol: "pistol", gear_cryo_rifle: "cryo", gear_sniper_rifle: "sniper",
    gear_beam_longsword: "longsword", gear_beam_scythe: "scythe", gear_beam_dagger: "dagger", gear_beam_spear: "spear", gear_beam_hammer: "hammer", gear_crab_hammer: "hammer", gear_beam_shotgun: "shotgun", gear_beam_rapid: "rapid", gear_wind_bow: "bow", gear_beam_launcher: "launcher", gear_shadow_gun: "shadow" };      // 새 전투: 손이 화면 어디 있나 (총구 불꽃과 채찍이 거기서 나와요)
  var GUN = /^(pistol|cryo|sniper|frost|shotgun|rapid|bow|launcher|shadow)$/, mir = 1;      // mir = 그림이 좌우로 뒤집혔나 (낫 날이 휘두르는 쪽을 보게)
  function gunOf(who, w) { return w ? GUN.test(KIND[w] || "") : who === "ciel"; }
  /* 새 무기 열 가지는 3D로 빚은 그림 한 장(assets/spr/arms.webp, 자리는 js/battle2/arms-art.js). 돌려 놓은 좌표에서 손을 (0, 0)으로 그려요. grow = 빛 날이 뻗어 나온 만큼 */
  var arms = null, armWait = [];
  function armsImg() { if (!arms) { arms = { ok: false, img: null }; var im = new Image(); im.onload = function () { arms.img = im; arms.ok = true; armWait.splice(0).forEach(function (f) { f(); }); if (GB.stage) GB.stage.requestDraw(); }; im.src = GB.config.assetDir + "spr/arms.webp?v=" + GB.armsArt.v; } return arms.ok ? arms.img : null; }
  function whenArms(f) { if (!GB.armsArt || armsImg()) return; armWait.push(f); }
  /* 목록 그림: 네모 s 안에 비스듬히. 가운데가 (0, 0) */
  function armIcon(c, st, s) {
    if (!armsImg()) return false; var A = GB.armsArt.a[st], x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, q = st === "bow" ? -0.35 : st === "scythe" ? -0.5 : /^(longsword|dagger|spear|hammer)$/.test(st) ? -0.785 : -0.42, C = Math.cos(q), S = Math.sin(q), pad = 20;
    Object.keys(A).forEach(function (l) { var m = A[l], g = l === "s" ? 0 : pad; [[m[4] + g, m[5] + g], [m[4] + m[2] - g, m[5] + g], [m[4] + g, m[5] + m[3] - g], [m[4] + m[2] - g, m[5] + m[3] - g]].forEach(function (p) { var X = p[0] * C - p[1] * S, Y = p[0] * S + p[1] * C; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }); });
    var k = Math.min(1.05 * s / Math.max(x1 - x0, y1 - y0), s / 150 * 1.3); c.save(); c.translate(-(x0 + x1) / 2 * k, -(y0 + y1) / 2 * k); c.rotate(q); armPic(c, st, k * GB.armsArt.u, 1); c.restore(); return true;
  }
  function armPic(c, st, u, grow, shot) {
    var A = GB.armsArt && GB.armsArt.a[st], im = A && armsImg(); if (!im) return false; var k = u / GB.armsArt.u; c.imageSmoothingQuality = "high";
    ["b", "s", "a"].forEach(function (l) { var m = A[l]; if (!m || l === "a" && shot) return; c.save(); if (l === "b" && grow < 1 && st !== "bow") { var x0 = st === "longsword" || st === "dagger" ? 0.13 * u : st === "hammer" ? 0.74 * u : 0.78 * u; c.translate(x0, 0); c.scale(grow, st === "longsword" || st === "dagger" ? 0.6 + 0.4 * grow : grow); c.translate(-x0, 0); } c.drawImage(im, m[0], m[1], m[2], m[3], m[4] * k, m[5] * k, m[2] * k, m[3] * k); c.restore(); }); return true;
  }
  /* act = { k: m 이동 · a 공격 · h 맞음 · t 기술 · j 신남 · spore · curl, p 0~1, el } */
  function battle(ctx, u, x, y, s, t, o) {
    var who = u.key, hero = !u.side && HERO[who]; if (u.side ? who in HERO : !hero) return false;
    var set = (o.iso || !has(who, "b")) && has(who, "d") ? "d" : "b";      // 0.9.4: 마름모 그림만 있는 사람(해랑·윙카)은 어디서나 d         // d = 마름모 전투의 비스듬한 두 방향
    var art = who, dr = hero && o.out && dressed(who, o.out); if (dr) { art = dr; set = "d"; }      // art = 그림 이름 (옷을 입었으면 그 옷)
    if (!ready(art, set)) return waiting(art, set);
    var v = o.vy > 0 || (!o.vx && !o.vy) ? "d" : o.vy < 0 ? "u" : "s", flip = v === "s" && o.vx < 0, a = o.act || {}, p = a.p || 0, f, sy = 1, S = D.who[art][set], fd = set === "d" ? "se" : "d", w = o.weapon, still = false;       // fd = 앞모습
    if (set === "d") { v = o.vx > 0 || o.vy < 0 ? "ne" : "se"; flip = o.vx < 0 || o.vy < 0; }
    var tired = o.tired && set === "d" && !o.sleep && !o.dizzy && !o.curl && (!a.k || a.k === "m") && has(art, "w") && load(art, "w").ok;      // 체력이 많이 닳으면 축 처진 그림 (묶음 w)
    var seed = (u.uid ? String(u.uid).length * 7 + String(u.uid).charCodeAt(String(u.uid).length - 1) : 0);
    if (tired) { set = "w"; if (a.k === "m") f = "l_" + v + "_" + Math.floor(p * 6) % 6; else { var br = t * 1.5 + seed * 0.37; f = "w_" + v + "_" + Math.floor(br * 4) % 4; sy = 1 + 0.022 * Math.sin(br * 6.283); x += Math.sin(t * 41) * s * 0.006 * (Math.sin(t * 1.3 + seed) > 0.3 ? 1 : 0); } }
    else if (hero) {
      if (o.sleep && a.k !== "p" && a.k !== "a") { f = "z_" + v; sy = 1 + 0.02 * Math.sin(t * 1.7); still = true; }
      else if (a.k === "m") f = "m_" + v + "_" + Math.floor(p * 6) % 6;
      else if (a.k === "p") {                       // 공격 전에 잡는 포즈 (묶음 p): 웅크렸다가 쭉 펴며 착!
        if (a.pose !== "snipe" && set === "d") v = "se";      // 뒤를 볼 때도 포즈는 얼굴이 보이게 우리 쪽으로 (저격만 겨눈 쪽 그대로)
        if (has(art, "p") && load(art, "p").ok && set === "d") { set = "p"; f = "p_" + a.pose + "_" + v; } else f = a.pose === "magic" ? "t_" + v : a.pose === "gun" || a.pose === "snipe" ? "g_" + v + "_0" : "a_" + v + "_1";
        sy = p < 0.16 ? 1 - 0.13 * Math.sin(p / 0.16 * 1.57) : p < 0.32 ? 0.87 + 0.22 * (p - 0.16) / 0.16 : 1 + 0.09 * Math.exp(-(p - 0.32) * 16) * Math.cos((p - 0.32) * 34); if (p > 0.82) x += Math.sin(t * 70) * s * 0.008;
      }
      else if (a.k === "a" && gunOf(who, w) && a.gun !== false) f = "g_" + v + "_" + (p < (a.f || 0.24) ? 0 : p < (a.f ? a.f + 0.22 : 0.55) ? 1 : 2);
      else if (a.k === "a") f = "a_" + v + "_" + near(AT.hero, a.c ? swing2(p, HIT.hero, a.c) : swing(p, HIT.hero));
      else if (a.k === "h") f = "h_" + v + "_" + (p < 0.6 ? 0 : 1);
      else if (a.k === "t") f = "t_" + v;
      else if (a.k === "j") { f = "j_" + Math.floor(t * 6 + seed) % 4; flip = false; }
      else { f = "r_" + v; sy = 1 + 0.014 * Math.sin(t * 2.8 + seed); }
    } else {
      var i4 = Math.floor(t * 4 + seed) % 4;
      if (o.curl === 2 && S["roll_" + v + "_0"]) f = "roll_" + v + "_" + Math.floor(t * 16) % 6;
      else if (a.k === "curl" && S["curl_" + fd + "_0"]) f = "curl_" + v + "_" + Math.min(2, Math.floor(p * 3));
      else if (o.curl && S["curl_" + fd + "_0"]) f = "curl_" + v + "_2";
      else if (o.dizzy && S["dizzy_" + fd + "_0"]) { f = "dizzy_" + fd + "_" + i4; flip = false; }
      else if (a.k === "m") f = "m_" + v + "_" + Math.floor(p * 6) % 6;
      else if (a.k === "p") { f = "a_" + v + "_" + (p < 0.3 ? 0 : 1); sy = 1 - 0.12 * Math.sin(Math.min(1, p / 0.35) * 1.57) + (p > 0.8 ? 0.1 * (p - 0.8) / 0.2 : 0); if (p > 0.35) x += Math.sin(t * 62) * s * 0.012; }      // 몬스터는 몸을 움츠리고 부르르
      else if (a.k === "a") f = "a_" + v + "_" + near(AT.mon, a.c ? swing2(p, HIT.mon, a.c) : swing(p, HIT.mon));
      else if (a.k === "h") f = "h_" + v + "_" + (p < 0.4 ? 0 : p < 0.75 ? 1 : 2);
      else if (a.k === "spore" && S["spore_" + fd + "_0"]) f = "spore_" + v + "_" + Math.min(7, Math.floor(p * 8));
      else if (a.k === "breath" && S["breath_" + fd + "_0"]) f = "breath_" + v + "_" + Math.min(7, Math.floor(p * 8));      // 0.9.5 불꽃 도마뱀왕 불 뿜기
      else f = o.sleep ? "r_" + v + "_0" : "r_" + v + "_" + i4;
      if (o.sleep) sy = 1 + 0.02 * Math.sin(t * 1.7);
    }
    var hold = hero && !o.bare && !still && !(who === "rock" && !w) && !a.bare;
    function wpn(c, m, k) { var up = a.k === "t" || a.k === "j", bx = m[8], by = m[9]; if (/^[rm]/.test(f) && set === "b" && v !== "s" && !gunOf(who, w)) { bx = v === "d" ? -0.5 : 0.5; by = -0.8; } if (a.k === "p" && a.pose !== "snipe") { var ga = POSEA[a.pose] || POSEA.sword; ga = ga[v === "ne" ? 1 : 0]; if (a.pose === "magic" && gunOf(who, w)) ga = -1.57; bx = Math.cos(ga); by = Math.sin(ga); } else if (a.aim != null && KIND[w] !== "whip" && KIND[w] !== "knuckle") { bx = Math.cos(a.aim) * (flip ? -1 : 1); by = Math.sin(a.aim); } droop = tired ? (v === "ne" ? 0.2 : 0.62) : 0; mir = flip ? -1 : 1; held(c, who, w, m[6] * k, m[7] * k, up ? -0.3 : bx, up ? -0.95 : by, 100 * k * (o.wscale || 1), a.k === "a" || a.k === "p" ? a : null); droop = 0; if (base0) mark(c, base0, u.uid, t); }      // 두 팔을 들 때와 우리를 보고 설 때는 날이 보이게 위로
    var base0 = GB.b2data && (a.k === "a" || a.k === "p") && u.uid && ctx.getTransform ? ctx.getTransform() : null;
    var ok = draw(ctx, art, set, f, x, y, s * 0.58 * (BIG[art] || 1), { flip: flip, sy: sy, flash: o.flash,
      back: a.k === "p" && !hold ? function (c, m, k) { if (base0 && m.length > 7) { tip.x = end.x = m[6] * k; tip.y = end.y = m[7] * k; mark(c, base0, u.uid, t); } } : hold && function (c, m, k) { if (m.length > 9 && (m[10] || o.wback && !a.k)) wpn(c, m, k); }, front: hold && function (c, m, k) { if (m.length > 9 && !m[10] && !(o.wback && !a.k)) wpn(c, m, k); } });      // wback: 서 있을 때 무기를 몸 뒤로 (손이 손잡이를 덮어 쥔 것처럼, 장비 공방)
    if (ok && tired) weary(ctx, frame(who, "w", f), x, y, s, t + seed * 0.37, flip, v === "se", !!a.k);
    if (ok && hero && a.k === "a" && !a.c && !gunOf(who, w) && p > 0.24 && p < 0.52) arc(ctx, x, y - s * 0.38, s, set === "d" ? (flip ? -1 : 1) : o.vx, set === "d" ? (v === "ne" ? -0.5 : 0.5) : o.vy, (p - 0.24) / 0.28, w, who);
    return ok;
  }
  /* 지친 티: 머리에서 떨어지는 땀방울과 헉헉 뱉는 숨. 그림에 넣지 않고 여기서 움직이게 그려요 */
  function weary(c, m, x, y, s, t, flip, face, walk) {
    var k = s * 0.0058, top = y + m[5] * k, h = m[3] * k, L = x + (flip ? -(m[4] + m[2]) : m[4]) * k, R = L + m[2] * k, mid = (L + R) / 2, w = (R - L) / 2, i, q; c.save(); c.lineJoin = "round";
    for (i = 0; i < 2; i++) {
      q = (t * 0.75 + i * 0.5) % 1; var sd = i ? 1 : -1, dx = mid + sd * (w * 0.62 + s * 0.10 + q * s * 0.10), dy = top + h * 0.16 - Math.sin(Math.min(1, q * 2.2) * 1.57) * s * 0.07 + q * q * s * 0.42, z = s * 0.062 * Math.min(1, q * 6), al = q > 0.8 ? (1 - q) * 5 : 1;
      c.globalAlpha = al; c.beginPath(); c.moveTo(dx - sd * z * 0.5, dy - z * 1.9); c.quadraticCurveTo(dx + z * 1.05, dy - z * 0.5, dx + z, dy + z * 0.15); c.arc(dx, dy + z * 0.15, z, 0, Math.PI); c.quadraticCurveTo(dx - z * 1.05, dy - z * 0.5, dx - sd * z * 0.5, dy - z * 1.9); c.closePath(); c.lineWidth = Math.max(2.4, s * 0.036); c.strokeStyle = INK; c.stroke(); c.fillStyle = "#7fd0ff"; c.fill(); c.beginPath(); c.arc(dx - z * 0.3, dy + z * 0.1, z * 0.26, 0, 7); c.fillStyle = "#fff"; c.fill();
    }
    if (face) { q = (t * 1.5 + 0.75) % 1; if (q < 0.62) { q /= 0.62; var fs = flip ? -1 : 1; for (i = 0; i < 3; i++) { var g = Math.max(0, q - i * 0.13); if (g <= 0) continue; c.globalAlpha = 0.85 * (1 - g); c.beginPath(); c.arc(mid + fs * (w * 0.52 + g * s * 0.30 + i * s * 0.03), top + h * 0.52 + g * s * 0.07 - i * s * 0.05, s * (0.03 + 0.05 * g), 0, 7); c.fillStyle = "#fff"; c.fill(); } } }
    c.restore();
  }
  function swing2(p, hit, c) { var q = p / c; return p < c ? q < 0.62 ? q / 0.62 * hit * 0.62 : hit * (0.62 + (q - 0.62) / 0.38 * 0.38) : p < c + 0.12 ? hit : hit + (p - c - 0.12) / (0.88 - c) * (1 - hit); }      // 새 전투: 뒤로 젖혔다가 확, 맞는 순간에 잠깐 멈칫
  var tip = { x: 0, y: 0 }, end = { x: 0, y: 0 }, POSEA = { sword: [-1.95, -1.2], whip: [-1.75, -1.4], fist: [0.4, -0.4], gun: [-1.95, -1.42], magic: [-1.95, -1.2] };      // 포즈에서 무기가 가리키는 쪽 [앞모습, 뒷모습]
  function mark(c, m0, uid, t) { var m = c.getTransform(), X = m.a * tip.x + m.c * tip.y + m.e, Y = m.b * tip.x + m.d * tip.y + m.f, i = m0.inverse(); hand[uid] = { x: i.a * X + i.c * Y + i.e, y: i.b * X + i.d * Y + i.f, t: t }; X = m.a * end.x + m.c * end.y + m.e; Y = m.b * end.x + m.d * end.y + m.f; hand[uid].ex = i.a * X + i.c * Y + i.e; hand[uid].ey = i.b * X + i.d * Y + i.f; }      // ex, ey = 날 끝(총은 총구)
  function swing(p, hit) { return p < 0.32 ? p / 0.32 * hit : hit + (p - 0.32) / 0.68 * (1 - hit); }   // 맞는 순간(0.32)에 휘두른 장면이 오게

  // 손에 든 무기: (x, y) 손, (dx, dy) 뻗는 쪽(짧으면 우리 쪽이나 저쪽을 향한 것), u 1단위
  function held(c, who, id, x, y, dx, dy, u, act) {
    if (GB.b2data) { held2(c, who, id, x, y, dx, dy, u, act); return; }
    var n = Math.hypot(dx, dy) || 1, a = Math.atan2(dy, dx), gun = gunOf(who, id), lw = u * 0.032; c.save(); c.translate(x, y); c.rotate(a); c.lineCap = "round"; c.lineJoin = "round";
    function box(x0, y0, w, h, r, col) { GB.assets.roundRect(c, x0, y0, w, h, r); c.fillStyle = col; c.fill(); c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); }
    if (gun) {
      if (dx < 0) c.scale(1, -1);
      var long = /rifle/.test(id || ""), hot = /heat/.test(id || ""), L = Math.max(0.14, (long ? 0.62 : 0.34) * n) * u, col = hot ? "#e9724c" : "#8fd9ff";
      box(-u * 0.02, -u * 0.02, u * 0.09, u * 0.13, u * 0.03, "#5b6478"); box(-u * (long ? 0.16 : 0.05), -u * 0.09, L, u * 0.13, u * 0.035, col); box(L - u * (long ? 0.18 : 0.07), -u * 0.065, u * 0.10, u * 0.08, u * 0.02, "#e9eef4");
      if (long) box(u * 0.02, -u * 0.15, u * 0.16, u * 0.06, u * 0.02, "#3f63a8");
    } else {
      var big = /sword/.test(id || ""), g = big ? "120,220,255" : who === "nari" ? "110,240,214" : "255,170,90", B = Math.max(0.2, (big ? 0.72 : 0.56) * Math.max(0.35, n)) * u, w = u * (big ? 0.12 : 0.10);
      c.beginPath(); c.moveTo(u * 0.1, 0); c.lineTo(B, 0); c.lineWidth = w * 2.1; c.strokeStyle = "rgba(" + g + ",.35)"; c.stroke(); c.lineWidth = w + lw * 1.6; c.strokeStyle = INK; c.stroke(); c.lineWidth = w; c.strokeStyle = "rgb(" + g + ")"; c.stroke(); c.lineWidth = w * 0.42; c.strokeStyle = "#fffbe8"; c.stroke();
      box(-u * 0.10, -u * 0.035, u * 0.17, u * 0.07, u * 0.025, "#4a4458"); box(u * 0.05, -u * 0.07, u * 0.05, u * 0.14, u * 0.02, "#ffcf5a");
    }
    c.restore();
  }
  /* 새 전투의 손에 든 무기: 광선검 날을 1.6배쯤 길게, 무기 여섯이 멀리서도 달라 보이게. tip = 총구나 손잡이 끝 자리 */
  var droop = 0;                            // 지쳤을 때 날을 아래로 늘어뜨리는 각도
  function held2(c, who, id, x, y, dx, dy, u, act) {
    var n = Math.hypot(dx, dy) || 1, st = KIND[id] || (who === "ciel" ? "frost" : "blade"), gun = GUN.test(st), a = Math.atan2(dy, dx), lw = u * 0.03, L; if (!act && !gun && st !== "knuckle" && dy > -0.94)  a = droop || -0.86; if (!act && gun && GB.armsArt && GB.armsArt.a[st] && dy > -0.94) a = droop ? 0.9 : st === "bow" ? -0.12 : -0.3;       // 서 있거나 걸을 때는 날을 비스듬히 위로 (두 팔을 들 때만 곧게)
    c.save(); c.translate(x, y); c.rotate(a); c.lineCap = c.lineJoin = "round"; tip.x = end.x = x; tip.y = end.y = y; var po = act && act.k === "p", grow = po ? 0.3 + 0.7 * Math.min(1, Math.max(0, act.p - 0.1) / 0.22) : 1;      // 포즈를 잡을 때 날이 지잉 뻗어 나와요
    function box(x0, y0, w, h, r, col) { GB.assets.roundRect(c, x0, y0, w, h, r); c.fillStyle = col; c.fill(); c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); }
    function ray(col, w, pth) { [[2.3, col, 0.36], [1, INK, 1, lw * 1.6], [1, col, 1], [0.45, "#ffffff", 1]].forEach(function (q) { c.save(); c.globalAlpha *= q[2]; pth(); c.lineWidth = w * q[0] + (q[3] || 0); c.strokeStyle = q[1]; c.stroke(); c.restore(); }); }
    if (GB.armsArt && GB.armsArt.a[st]) {      // 새 무기: 3D 그림(쏘고 나면 활에 화살이 없어요). 총은 거꾸로 안 서게, 낫은 날이 휘두르는 쪽을 보게
      var E = { longsword: 1.42, scythe: 0.95, dagger: 0.78, spear: 1.46, hammer: 0.9, shotgun: 0.72, rapid: 0.62, bow: 0.46, launcher: 0.58, shadow: 0.52 }[st], ez = { shotgun: 0.085, rapid: 0.115, launcher: 0.13, shadow: 0.11 }[st] || 0, gs = gun ? (Math.cos(a) < 0 ? -1 : 1) : st === "scythe" || st === "dagger" ? (act && (act.k === "a" || act.k === "p") ? -(act.up || 1) * mir : 1) : 1;
      c.scale(1, gs); armPic(c, st, u, grow, act && act.k === "a" && act.p > act.f); tip.x = end.x = Math.cos(a) * E * u + Math.sin(a) * ez * u * gs + x; tip.y = end.y = Math.sin(a) * E * u - Math.cos(a) * ez * u * gs + y; if (!gun) { tip.x = Math.cos(a) * u * 0.12 + x; tip.y = Math.sin(a) * u * 0.12 + y; }
    } else if (gun) {
      var sg = Math.cos(a) < 0 ? -1 : 1; c.scale(1, sg); L = { pistol: 0.42, frost: 0.36, cryo: 0.7, sniper: 1.02 }[st] * Math.max(0.72, n) * u;
      if (st === "pistol") { box(-u * 0.03, -u * 0.02, u * 0.1, u * 0.16, u * 0.03, "#5b6478"); box(-u * 0.07, -u * 0.12, L * 0.8, u * 0.16, u * 0.04, "#e9724c"); box(L * 0.62, -u * 0.09, L * 0.38, u * 0.1, u * 0.025, "#ffe08a"); }
      else if (st === "frost") { box(-u * 0.03, -u * 0.02, u * 0.09, u * 0.14, u * 0.03, "#5b6478"); box(-u * 0.06, -u * 0.1, L * 0.85, u * 0.14, u * 0.05, "#8fd9ff"); box(L * 0.68, -u * 0.075, L * 0.32, u * 0.09, u * 0.03, "#ffffff"); }
      else if (st === "cryo") { box(-u * 0.24, -u * 0.05, u * 0.2, u * 0.15, u * 0.04, "#3f63a8"); box(-u * 0.02, 0, u * 0.09, u * 0.15, u * 0.03, "#5b6478"); box(-u * 0.12, -u * 0.12, L * 0.72, u * 0.17, u * 0.04, "#8fd9ff"); box(L * 0.52, -u * 0.09, L * 0.48, u * 0.1, u * 0.03, "#e9eef4"); box(u * 0.03, -u * 0.2, u * 0.2, u * 0.08, u * 0.03, "#ffffff"); }
      else { box(-u * 0.32, -u * 0.04, u * 0.26, u * 0.17, u * 0.04, "#4a4458"); box(-u * 0.02, 0, u * 0.09, u * 0.16, u * 0.03, "#5b6478"); box(-u * 0.14, -u * 0.12, L * 0.5, u * 0.18, u * 0.04, "#7a6bd6"); box(L * 0.34, -u * 0.085, L * 0.6, u * 0.085, u * 0.02, "#e9eef4"); box(L * 0.9, -u * 0.11, L * 0.12, u * 0.135, u * 0.03, "#ff4a86"); box(u * 0.0, -u * 0.25, u * 0.32, u * 0.1, u * 0.04, "#3f63a8"); }
      tip.x = Math.cos(a) * L + x + Math.sin(a) * u * 0.05 * sg; tip.y = Math.sin(a) * L + y - Math.cos(a) * u * 0.05 * sg; end.x = tip.x; end.y = tip.y;
    } else if (st === "knuckle") {
      c.globalAlpha *= 0.5; c.beginPath(); c.arc(u * 0.04, 0, u * 0.24, 0, 7); c.fillStyle = "#ffd23c"; c.fill(); c.globalAlpha /= 0.5; box(-u * 0.1, -u * 0.13, u * 0.17, u * 0.26, u * 0.06, "#5b6478"); [-0.09, 0, 0.09].forEach(function (q) { c.beginPath(); c.arc(u * 0.1, q * u, u * 0.062, 0, 7); c.fillStyle = "#ffd23c"; c.fill(); c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); c.beginPath(); c.arc(u * 0.115, q * u - u * 0.015, u * 0.022, 0, 7); c.fillStyle = "#fff"; c.fill(); });
    } else {
      if (st === "whip" && po) { var wr = u * 0.62 * grow, wa = act.p * 15; ray("#ff7ad0", u * 0.075, function () { c.beginPath(); c.moveTo(u * 0.1, 0); for (var i = 0; i <= 30; i++) { var q = i / 30, r = wr * (0.25 + 0.75 * q); c.lineTo(u * 0.72 * grow + Math.sin(wa + q * 7.4) * r * 0.36, Math.cos(wa + q * 7.4) * r * 1.25); } }); }      // 머리 위에서 빙빙
      else if (st === "whip") { if (!act || act.p > act.c + 0.38) ray("#ff7ad0", u * 0.07, function () { c.beginPath(); c.moveTo(u * 0.1, 0); c.bezierCurveTo(u * 0.55, -u * 0.12, u * 0.62, u * 0.3, u * 0.36, u * 0.3); c.bezierCurveTo(u * 0.14, u * 0.3, u * 0.2, u * 0.02, u * 0.46, u * 0.12); c.bezierCurveTo(u * 0.62, u * 0.2, u * 0.5, u * 0.46, u * 0.62, u * 0.56); }); }
      else { var col = st === "sword" ? "#6fd4ff" : who === "nari" ? "#5cf0cc" : "#ffa94f"; L = (st === "sword" ? 1.42 : 1.2) * u * grow; end.x = Math.cos(a) * L + x; end.y = Math.sin(a) * L + y; ray(col, u * (st === "sword" ? 0.13 : 0.105), function () { c.beginPath(); c.moveTo(u * 0.12, 0); c.lineTo(L, 0); }); }
      box(-u * 0.12, -u * 0.04, u * 0.2, u * 0.08, u * 0.025, "#4a4458"); box(u * 0.06, -u * 0.085, u * 0.06, u * 0.17, u * 0.02, st === "whip" ? "#ff7ad0" : "#ffcf5a"); tip.x = Math.cos(a) * u * 0.12 + x; tip.y = Math.sin(a) * u * 0.12 + y;
    }
    c.restore();
  }
  // 휘두른 자리에 남는 빛
  function arc(c, x, y, s, vx, vy, p, w, who) {
    var a = Math.atan2(vy || 0, vx || 0), r = s * 0.62, col = /sword/.test(w || "") ? "150,230,255" : who === "nari" ? "150,250,228" : who === "rock" ? "255,240,200" : "255,205,140";
    c.save(); c.translate(x + (vx || 0) * s * 0.12, y + (vy || 0) * s * 0.12); c.rotate(a); c.globalAlpha *= Math.sin(p * Math.PI) * 0.9; c.scale(1, 0.85);
    var a0 = -1.15 + p * 0.5, a1 = -0.2 + p * 1.5;
    c.beginPath(); c.arc(0, 0, r, a0, a1); c.arc(-s * 0.13, 0, r * 0.93, a1, a0, true); c.closePath(); c.fillStyle = "rgba(" + col + ",.9)"; c.fill(); c.lineWidth = s * 0.018; c.strokeStyle = "#fff"; c.stroke(); c.restore();
  }

  // ── 얼굴 ───────────────────────────
  var FACE = {};      // 얼굴 그림이 따로 있는 사람 (assets/face_이름_표정.webp)
  (D.faces || []).forEach(function (k) { FACE[k] = 1; });
  /* 몬스터 작은 얼굴: 앞모습 그림에서 얼굴 둘레만 잘라 동그라미에 담아요 */
  function monFace(c, who, x, y, r) {
    var st = faceSet(who); if (!ready(who, st)) return false;
    var m = frame(who, st, st === "d" ? "r_se_0" : "r_d_0"), im = load(who, st).img, z = (D.who[who].f || [0, -60, 60]), k = r / z[2];
    c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip(); c.imageSmoothingQuality = "high"; c.drawImage(im, m[0], m[1], m[2], m[3], x + (m[4] - z[0]) * k, y + (m[5] - z[1]) * k, m[2] * k, m[3] * k); c.restore(); return true;
  }
  var SETS = { shop: ["owner", "nari", "rock", "ciel", "dodam", "pebble", "bandi"], battle: ["owner", "nari", "rock", "ciel", "haerang", "wingka"] };
  function preload(group) {
    var s = GB.state && GB.state.get && GB.state.get();
    if (group === "shop") { SETS.shop.forEach(function (k) { if (k === "owner" || (s && s.staff && s.staff[k] && s.staff[k].hired)) load(k, "s"); }); Object.keys(D.who).forEach(function (k) { if (/^cus_/.test(k)) { load(k, "s"); if (has(k, "k")) load(k, "k"); } }); }
    // 전투 그림은 커서 데려가는 사람과 이번 원정에 나오는 몬스터만
    if (group === "hunt" || group === "gear") SETS.battle.forEach(function (k) { if (k === "owner" || k === "nari" || (s && s.staff && s.staff[k] && s.staff[k].hired)) load(k, has(k, "b") ? "b" : "d"); });
    if (group === "hunt" || group === "gear") SETS.battle.forEach(function (k) { var q = s && GB.wear.on(k); if (q) table(k, q); });
    if (group === "hunt" && s && s.exp && s.exp.rooms) s.exp.rooms.forEach(function (r) { (r.mons || []).forEach(function (m) { load(m.k || m, "b"); }); });
    if (group === "station") load("owner", "b");
  }
  // 반디 머리칼에서 은은하게 번지는 빛 (draw 의 back 에 넣어요). 다른 사람은 없음
  function aura(who, t) { if (who !== "bandi") return null; return function (c, m, k) { GB.sart.glow(c, 0, -112 * k, 105 * k, "255,246,150", 0.34 + 0.12 * Math.sin(t * 2.1)); }; }
  return { aura: aura, forget: forget, need: need, trim: trim, dressed: dressed, hand: hand, armPic: armPic, armIcon: armIcon, whenArms: whenArms, armKind: KIND, has: has, load: load, ready: ready, waiting: waiting, draw: draw, frame: frame, dirOf: dirOf, side: side, SCALE: SCALE, battle: battle, held: held, monFace: monFace, preload: preload, faceSet: faceSet, hasFace: function (k) { return !!FACE[k]; } };
})();
