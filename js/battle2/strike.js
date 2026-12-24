/* 새 전투의 공격 모습: 무기마다 휘두르고 쏘고 맞는 그림과 시간 (모두 코드로 그려요)
   plan(e, U) → { st 모양, d 걸리는 초, c 맞는 순간(0~1), f 쏘는 순간 } · body: 치는 이와 맞는 이의 몸 움직임 · draw: 자국, 총알, 불꽃
   근접: blade 광선 칼, sword 광선검, whip 채찍, knuckle 너클, fist 돌주먹·박치기, claw 몬스터
   멀리: pistol 열선, cryo 냉각, frost 시엘의 작은 냉각총, sniper 저격, stone 돌, tray 쟁반, ember 불씨, steam 증기 */
GB.b2hit = (function () {
  var T2 = Math.PI * 2;
  var ST = {
    blade: [0.74, 0.42], sword: [0.78, 0.42], whip: [0.86, 0.46], knuckle: [0.62, 0.42], fist: [0.76, 0.44], claw: [0.62, 0.38],
    pistol: [0.9, 0.48, 0.34], cryo: [0.96, 0.52, 0.34], frost: [0.9, 0.5, 0.32], sniper: [1.3, 0.53, 0.47], stone: [0.8, 0.58, 0.3], tray: [0.86, 0.56, 0.3], ember: [0.86, 0.56, 0.32], steam: [0.8, 0.5, 0.28],
  };
  var COL = { blade: ["#ffb05a", "#fff3d0"], sword: ["#6fd4ff", "#f0fcff"], whip: ["#ff7ad0", "#fff0fb"], knuckle: ["#ffd23c", "#fffbe0"], fist: ["#f0b26a", "#fff4dc"], claw: ["#ff6a78", "#fff0f0"], pistol: ["#ff7a3c", "#fff0a8"], cryo: ["#6fd0ff", "#ffffff"], frost: ["#8fdcff", "#ffffff"], sniper: ["#ff4a86", "#ffffff"], stone: ["#b98f58", "#ffe9b8"], tray: ["#dfe6f2", "#ffffff"], ember: ["#ff6b2c", "#ffe28a"], steam: ["#dfeaff", "#ffffff"] };
  function cl(v) { return Math.max(0, Math.min(1, v)); }
  function rn(i, s) { var v = Math.sin(i * 127.1 + (s || 0) * 311.7) * 43758.5453; return v - Math.floor(v); }
  function rgba(h, a) { var n = parseInt(h.slice(1), 16); return "rgba(" + (n >> 16) + "," + (n >> 8 & 255) + "," + (n & 255) + "," + cl(a).toFixed(3) + ")"; }
  function styleOf(e, U) {
    if (!U) return "fist"; if (e.t === "crate") return !e.gun ? U.gun ? "fist" : U.w || "fist" : U.gun && !U.min ? U.w : "stone";
    if (U.side) return e.gun ? U.elm === "fire" ? "ember" : "steam" : "claw";
    if (e.skill) return e.skill === "tray" ? "tray" : e.kind0 === "slash" ? (/^(sword|whip)$/.test(U.w) ? "sword" : "blade") : "fist";
    if (U.gun) return U.w || "frost"; return U.w || (U.rng > 1 ? "frost" : U.kind === "slash" ? "blade" : "fist");
  }
  function plan(e, U) {
    var st = styleOf(e, U), q = ST[st], o = { st: st, d: q[0], c: q[1], f: q[2] == null ? null : q[2], ko: e.kind === "crit" };
    if (st === "knuckle" && e.i) { o.d = 0.46; o.c = 0.32; } if (e.i && e.skill) { o.d *= 0.72; } return o;
  }

  // ── 몸: 뒤로 젖혔다가 확 나가고, 맞은 쪽은 밀렸다가 돌아와요 (칸 단위) ──
  // 우리 편이 피할 때: 맞는 순간 바로 전에 옆으로 폴짝, 잠깐 있다가 제자리로 (있는 그림을 옮기는 것이라 새 옷도 그대로예요)
  function dodge(P, p) { var q = cl((p - (P.c - 0.16)) / (1.16 - P.c)), f = q < 0.2 ? 1 - Math.pow(1 - q / 0.2, 3) : q < 0.6 ? 1 : 1 - Math.pow((q - 0.6) / 0.4, 2); return { f: q <= 0 || q >= 1 ? 0 : f, hop: q < 0.24 ? Math.sin(q / 0.24 * Math.PI) * 0.16 : q > 0.66 ? Math.sin((q - 0.66) / 0.34 * Math.PI) * 0.1 : 0 }; }
  function body(P, e, p, reachTo) {
    var c = P.c, f = P.f, a, h = 0, side = 0;
    if (f == null) { var L = P.st === "whip" ? 0.16 : reachTo; a = p < c * 0.62 ? -0.13 * Math.sin(p / (c * 0.62) * Math.PI / 2) : p < c ? -0.13 + (L + 0.13) * Math.pow((p - c * 0.62) / (c * 0.38), 2) : p < c + 0.14 ? L : L * Math.pow(1 - cl((p - c - 0.14) / (0.86 - c)), 2); }
    else { var r = P.st === "sniper" ? 0.3 : P.st === "stone" || P.st === "tray" ? -0.12 : 0.17; a = p < f ? 0 : -r * Math.pow(1 - cl((p - f) / 0.4), 2) * cl((p - f) / 0.03); }
    if (p >= c) { var k = cl((p - c) / (1 - c)), big = e.kind === "crit" ? 0.4 : e.kind === "graze" ? 0.06 : P.st === "fist" || P.st === "sniper" ? 0.3 : 0.2; if (e.kind === "miss") side = Math.sin(cl(k * 1.3) * Math.PI) * 0.26; else if (e.kind !== "veil") h = big * Math.min(1, k * 9) * Math.pow(1 - k, 1.6); }
    else if (e.kind === "miss" && p > c - 0.12) side = 0.1 * (p - c + 0.12) / 0.12;
    return { a: a, h: h, side: side };
  }

  // 손에 든 것이 가리키는 쪽: 총은 겨눈 쪽 그대로, 칼은 휘두른 자국과 같이 돌아요 (채찍과 너클은 그림 그대로)
  function aim(P, e, p, an) {
    if (P.f != null) return /stone|tray|ember|steam/.test(P.st) ? null : an; if (P.st !== "blade" && P.st !== "sword") return null;
    var up = e.i % 2 ? -1 : 1, z0 = P.c * 0.7, q = cl((p - z0) / (P.c + 0.06 - z0)), back = -1.75 * up * cl(p / z0 * 1.6), a = an + (p < z0 ? back : -1.75 * up + 2.9 * up * (1 - Math.pow(1 - q, 2))); return p > 0.82 ? an + 1.15 * up * (1 - (p - 0.82) / 0.18) : a;
  }
  // ── 그리기 도우미 ──
  function glow(c, x, y, r, col, a) { if (r <= 0 || a <= 0) return; var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  function line(c, x0, y0, x1, y1, w, col) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineWidth = w; c.strokeStyle = col; c.stroke(); }
  function burst(c, x, y, r, n, col, edge, rot, a) {           // 만화 같은 뾰족 별
    c.save(); c.globalAlpha *= a; c.beginPath(); for (var i = 0; i < n * 2; i++) { var q = rot + i * Math.PI / n, k = i % 2 ? r * 0.46 : r * (0.82 + rn(i, 3) * 0.36); c.lineTo(x + Math.cos(q) * k, y + Math.sin(q) * k); } c.closePath(); c.fillStyle = col; c.fill(); if (edge) { c.lineWidth = Math.max(2, r * 0.08); c.lineJoin = "round"; c.strokeStyle = edge; c.stroke(); } c.restore();
  }
  function sparks(c, x, y, an, s, k, n, col, wide) { c.lineCap = "round"; for (var i = 0; i < n; i++) { var q = an + (rn(i, 1) - 0.5) * wide, d = s * (0.25 + rn(i, 2) * 0.9), e0 = d * (1 - Math.pow(1 - k, 2)), e1 = Math.max(0, e0 - s * 0.2 * (1 - k)); line(c, x + Math.cos(q) * e1, y + Math.sin(q) * e1 + k * k * s * 0.15, x + Math.cos(q) * e0, y + Math.sin(q) * e0 + k * k * s * 0.15, Math.max(1.5, s * 0.05 * (1 - k)), rgba(col, 1 - k)); } }
  function ringAt(c, x, y, r, w, col, a, sq) { if (a <= 0 || w <= 0) return; c.beginPath(); c.ellipse(x, y, r, r * (sq || 1), 0, 0, T2); c.lineWidth = w; c.strokeStyle = rgba(col, a); c.stroke(); }
  // 휘두른 자국: 양 끝이 가늘어지는 초승달
  function sweep(c, x, y, r, a0, a1, th, col, a) { var n = 18, i, q; c.beginPath(); for (i = 0; i <= n; i++) { q = a0 + (a1 - a0) * i / n; c.lineTo(x + Math.cos(q) * r, y + Math.sin(q) * r * 0.82); } for (i = n; i >= 0; i--) { q = a0 + (a1 - a0) * i / n; var t = th * Math.pow(i / n, 0.8) * Math.sin(Math.min(1, (n - i) / n * 5) * Math.PI / 2); c.lineTo(x + Math.cos(q) * (r - t), y + Math.sin(q) * (r - t) * 0.82); } c.closePath(); c.fillStyle = rgba(col, a); c.fill(); }
  function cut(c, x, y, an, len, w, k, col) {                 // 몸을 가르는 빛줄
    if (k <= 0 || k >= 1) return; var g = cl(k * 5), th = w * Math.pow(1 - k, 1.2), cx = Math.cos(an), sy = Math.sin(an), l0 = -len, l1 = -len + len * 2 * g; [[1.9, col, 0.55], [1.15, col, 1], [0.5, "#ffffff", 1]].forEach(function (q) { var h = th * q[0]; c.beginPath(); c.moveTo(x + cx * l0, y + sy * l0); c.quadraticCurveTo(x + cx * (l0 + l1) / 2 - sy * h, y + sy * (l0 + l1) / 2 + cx * h, x + cx * l1, y + sy * l1); c.quadraticCurveTo(x + cx * (l0 + l1) / 2 + sy * h, y + sy * (l0 + l1) / 2 - cx * h, x + cx * l0, y + sy * l0); c.fillStyle = rgba(q[1], q[2] * (1 - k * k)); c.fill(); });
  }

  /* 한 장면. A 치는 이 가슴, T 맞는 이 가슴, H 손(총구), Z 빗나간 총알이 가는 곳, s 사람 크기 */
  function draw(c, P, e, p, t, A, T, H, Z, s) {
    var st = P.st, C = COL[st]; if (e.stop) T = Z; var an = Math.atan2(T.y - A.y, T.x - A.x), hit = p - P.c, k = cl(hit / (1 - P.c)), miss = e.kind === "miss", soft = e.kind === "graze" || e.dodge, crit = e.kind === "crit", big = crit ? 1.35 : soft ? 0.6 : 1, i; c.save(); c.lineCap = c.lineJoin = "round";
    if (st === "blade" || st === "sword") {
      var up = e.i % 2 ? -1 : 1, z0 = P.c * 0.7, q = cl((p - z0) / (P.c + 0.06 - z0)), al = 1 - cl((p - P.c - 0.04) / 0.26), R = Math.min(Math.hypot(T.x - A.x, T.y - A.y), s * 1.5) + s * 0.42;
      if (p < z0) glow(c, H.x, H.y, s * 0.42 * cl(p / z0), C[0], 0.7);
      if (q > 0 && al > 0) { var a0 = an - 1.75 * up, a1 = a0 + 2.9 * up * (1 - Math.pow(1 - q, 2)); sweep(c, A.x, A.y, R * 1.06, a0, a1, s * 0.62, C[0], 0.38 * al); sweep(c, A.x, A.y, R, a0 + 0.2 * up, a1, s * 0.4, C[0], 0.85 * al); sweep(c, A.x, A.y, R * 0.97, a0 + 0.5 * up, a1, s * 0.17, C[1], al); }
      if (hit > 0) { glow(c, T.x, T.y, s * 0.95 * big, C[0], 0.75 * (1 - k)); cut(c, T.x, T.y, an + 1.05 * up, s * 0.72 * big, s * 0.12, k * 1.25, C[0]); if (st === "sword" || crit) cut(c, T.x, T.y, an - 0.75 * up, s * 0.62 * big, s * 0.1, k * 1.35 - 0.12, C[0]); sparks(c, T.x, T.y, an, s * big, k, 12, C[1], 1.9); }
    } else if (st === "whip") {
      var w0 = P.c * 0.55, ex = p < w0 ? 0 : p < P.c ? Math.pow((p - w0) / (P.c - w0), 1.7) : 1 - cl((hit - 0.1) / 0.3), wv = p < P.c ? 1 - 0.75 * ex : 0.25 + 0.5 * k; var pts = [], dx = T.x - H.x, dy = T.y - H.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      if (p < w0) { var cu = p / w0; for (i = 0; i <= 22; i++) { var f = i / 22, ca = an + Math.PI + 1.1 - f * 2.4 * cu, r0 = s * (0.12 + f * 0.95) * (0.4 + 0.6 * cu); pts.push([H.x + Math.cos(ca) * r0, H.y + Math.sin(ca) * r0 * 0.7 - f * s * 0.35 * cu]); } }
      else if (ex > 0.02) for (i = 0; i <= 26; i++) { var g = i / 26, m = Math.sin(g * Math.PI * 1.6 - ex * 2.4) * s * 0.55 * wv * Math.sin(g * Math.PI * 0.94); pts.push([H.x + dx * g * ex + nx * m, H.y + dy * g * ex + ny * m - Math.sin(g * Math.PI) * s * 0.18]); }
      if (pts.length) [[0.26, C[0], 0.35], [0.13, C[0], 1], [0.055, "#ffffff", 1]].forEach(function (q) { for (i = 1; i < pts.length; i++) line(c, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], s * q[0] * (1 - i / pts.length * 0.62), rgba(q[1], q[2])); });
      if (hit > 0) { glow(c, T.x, T.y, s * 1.05 * big, C[0], 0.8 * (1 - k)); burst(c, T.x, T.y, s * 0.5 * big * cl(k * 8), 7, C[1], C[0], 0.3, 1 - cl(k * 1.9)); cut(c, T.x, T.y, an + 0.9, s * 0.7 * big, s * 0.08, k * 1.2, C[0]); sparks(c, T.x, T.y, an + 0.3, s * big, k, 13, C[1], 4.4); }
    } else if (st === "knuckle" || st === "fist") {
      var kn = st === "knuckle", oy = kn ? (e.i ? 0.2 : -0.16) * s : 0, X = T.x, Y = T.y + oy, z1 = P.c * 0.6; if (p < z1) { glow(c, H.x, H.y, s * (kn ? 0.5 : 0.3) * p / z1, C[0], 0.85); }
      if (p > z1 && p < P.c + 0.1) { var sp = cl((p - z1) / (P.c - z1)); for (i = -2; i <= 2; i++) { var b0 = Math.max(0, sp - 0.75); line(c, A.x + (X - A.x) * b0 - Math.sin(an) * i * s * 0.11, A.y + (Y - A.y) * b0 + Math.cos(an) * i * s * 0.11, A.x + (X - A.x) * sp - Math.sin(an) * i * s * 0.06, A.y + (Y - A.y) * sp + Math.cos(an) * i * s * 0.06, s * (i ? 0.035 : 0.12), rgba(i ? "#ffffff" : C[0], 0.85)); } if (kn) { glow(c, A.x + (X - A.x) * sp, A.y + (Y - A.y) * sp, s * 0.4, C[0], 0.95); } }
      if (hit > 0) { glow(c, X, Y, s * 1.1 * big, C[0], 0.8 * (1 - k)); burst(c, X, Y, s * (kn ? 0.5 : 0.62) * big * (0.4 + 0.6 * cl(k * 7)), 9, C[1], kn ? "#e08a00" : "#8a4a1c", e.i || 0, 1 - cl((k - 0.12) * 2.6)); ringAt(c, X, Y, s * (0.25 + 1.0 * (1 - Math.pow(1 - k, 2))) * big, s * 0.13 * (1 - k), C[0], 1 - k, 0.85); sparks(c, X, Y, an, s * 1.1 * big, k, 12, kn ? C[0] : "#c9a06a", 2.4); }
    } else if (st === "claw") {
      if (hit > 0) { glow(c, T.x, T.y, s * 0.85 * big, C[0], 0.7 * (1 - k)); [-1, 0, 1].forEach(function (j) { cut(c, T.x - Math.sin(an + 1) * j * s * 0.18, T.y + Math.cos(an + 1) * j * s * 0.18, an + 1, s * (j ? 0.42 : 0.52) * big, s * 0.075, k * 1.25 - Math.abs(j) * 0.04, C[0]); }); sparks(c, T.x, T.y, an, s * 0.9 * big, k, 8, C[1], 2); }
    } else shot(c, P, e, p, t, A, T, H, Z, s, C, an, hit, k, big, miss);
    c.restore();
  }
  function shot(c, P, e, p, t, A, T, H, Z, s, C, an, hit, k, big, miss) {
    var st = P.st, gun = /pistol|cryo|frost|sniper/.test(st), i, ha = Math.atan2(T.y - H.y, T.x - H.x), sn = st === "sniper", f = P.f;
    if (gun && p < f) {                                       // 겨누기: 가는 조준선과 총구에 모이는 빛
      var ch = p / f; c.setLineDash(sn ? [] : [s * 0.09, s * 0.11]); line(c, H.x, H.y, T.x, T.y, Math.max(1.5, s * (sn ? 0.03 : 0.025)), rgba(C[0], (sn ? 0.5 : 0.35) + 0.4 * ch)); c.setLineDash([]); glow(c, H.x, H.y, s * (sn ? 0.7 : 0.4) * ch, C[0], 0.95); if (sn) { var rr = s * (1.05 - 0.55 * ch); ringAt(c, T.x, T.y, rr, Math.max(2, s * 0.045), C[0], ch); for (i = 0; i < 4; i++) { var q = i * Math.PI / 2; line(c, T.x + Math.cos(q) * rr * 0.72, T.y + Math.sin(q) * rr * 0.72, T.x + Math.cos(q) * rr * 1.25, T.y + Math.sin(q) * rr * 1.25, Math.max(2, s * 0.04), rgba("#ffffff", ch)); } for (i = 0; i < 8; i++) { var qa = i * T2 / 8 + t * 4, rd = s * 0.6 * (1 - (ch * 2 + rn(i)) % 1); glow(c, H.x + Math.cos(qa) * rd, H.y + Math.sin(qa) * rd, s * 0.09, "#ffffff", 0.9); } }
    }
    if (gun && p >= f && p < f + 0.17) { var m = (p - f) / 0.17, mr = s * (sn ? 0.85 : 0.55); glow(c, H.x, H.y, mr * 1.5, C[0], 0.9 * (1 - m)); c.save(); c.translate(H.x, H.y); c.rotate(ha); c.globalAlpha = 1 - m; [[C[0], 1], [C[1], 0.62]].forEach(function (q) { c.beginPath(); [[0, -0.1], [0.32, -0.42], [0.4, -0.13], [1.15, 0], [0.4, 0.13], [0.32, 0.42], [0, 0.1]].forEach(function (v) { c.lineTo(v[0] * mr * q[1] * (0.7 + 0.4 * m), v[1] * mr * q[1]); }); c.closePath(); c.fillStyle = q[0]; c.fill(); }); c.restore(); }      // 총구 불꽃
    var aim = miss ? { x: T.x - Math.sin(ha) * s * 0.3, y: T.y + Math.cos(ha) * s * 0.3 - s * 0.12 } : T, end = miss ? Math.min(0.94, P.c + (sn ? 0.02 : 0.2)) : P.c, x, y, fl = p >= f && p < end;
    function at(v) { if (v < P.c) { var g = (v - f) / (P.c - f), hi = st === "stone" || st === "tray" || st === "ember" ? Math.sin(cl(g) * Math.PI) * s * (st === "tray" ? 0.15 : 0.5) : 0; return { x: H.x + (aim.x - H.x) * g, y: H.y + (aim.y - H.y) * g - hi }; } var h = cl((v - P.c) / Math.max(0.01, end - P.c)); return { x: aim.x + (Z.x - aim.x) * h, y: aim.y + (Z.y - aim.y) * h }; }
    if (sn && p >= f) {                                       // 저격: 한 줄기 빛이 꿰뚫고 지나가요
      var b = cl((p - f) / 0.34), g1 = cl((p - f) / 0.05), over = miss ? Z : { x: T.x + Math.cos(ha) * s * 2.2, y: T.y + Math.sin(ha) * s * 2.2 }, X1 = H.x + (over.x - H.x) * g1, Y1 = H.y + (over.y - H.y) * g1; if (b < 1) { [[0.5, C[0], 0.35], [0.24, C[0], 0.95], [0.11, "#ffffff", 1]].forEach(function (q) { line(c, H.x, H.y, X1, Y1, s * q[0] * Math.pow(1 - b, 1.3) + 0.5, rgba(q[1], q[2] * (1 - b * b))); }); for (i = 0; i < 14; i++) { var u = rn(i, 5) * g1; glow(c, H.x + (over.x - H.x) * u + (rn(i, 6) - 0.5) * s * 0.5 * b, H.y + (over.y - H.y) * u + (rn(i, 7) - 0.5) * s * 0.5 * b, s * 0.12, "#ffd0e2", 1 - b); } }
    } else if (fl) {
      var o = at(p), o2 = at(p - 0.012), ra = Math.atan2(o.y - o2.y, o.x - o2.x);
      if (st === "pistol") { for (i = 9; i > 0; i--) { var tr = at(Math.max(f, p - i * 0.009)); glow(c, tr.x, tr.y, s * (0.34 - i * 0.024), i > 4 ? "#ff5a2c" : "#ffb04a", 0.8 - i * 0.06); } c.save(); c.translate(o.x, o.y); c.rotate(ra); [["#ff6b2c", 0.42, 0.14], ["#ffe07a", 0.32, 0.09], ["#ffffff", 0.2, 0.05]].forEach(function (q) { c.beginPath(); c.ellipse(-s * 0.08, 0, s * q[1], s * q[2], 0, 0, T2); c.fillStyle = q[0]; c.fill(); }); c.restore(); }
      else if (st === "cryo" || st === "frost") { for (i = 8; i > 0; i--) { var tf = at(Math.max(f, p - i * 0.011)); glow(c, tf.x + (rn(i) - 0.5) * s * 0.12, tf.y + (rn(i, 2) - 0.5) * s * 0.12, s * 0.2, "#d6f6ff", 0.65 - i * 0.06); } var sz = st === "cryo" ? 1 : 0.72; glow(c, o.x, o.y, s * 0.5 * sz, "#6fd0ff", 0.8); c.save(); c.translate(o.x, o.y); c.rotate(ra); c.scale(sz, sz); c.beginPath(); c.moveTo(s * 0.4, 0); c.lineTo(-s * 0.05, -s * 0.13); c.lineTo(-s * 0.34, 0); c.lineTo(-s * 0.05, s * 0.13); c.closePath(); c.fillStyle = "#a9e8ff"; c.fill(); c.lineWidth = Math.max(2, s * 0.04); c.strokeStyle = "#1f6a9a"; c.stroke(); c.beginPath(); c.moveTo(s * 0.4, 0); c.lineTo(-s * 0.05, -s * 0.13); c.lineTo(-s * 0.34, 0); c.closePath(); c.fillStyle = "#ffffff"; c.fill(); c.restore(); }
      else if (st === "steam") { for (i = 0; i < 14; i++) { var sv = cl((p - f) / (P.c - f)) * (0.35 + rn(i) * 0.75), sx = H.x + (T.x - H.x) * sv, sy = H.y + (T.y - H.y) * sv; c.beginPath(); c.arc(sx + (rn(i, 2) - 0.5) * s * 0.6 * sv, sy + (rn(i, 3) - 0.5) * s * 0.4 * sv, s * (0.1 + 0.16 * sv), 0, T2); c.fillStyle = "rgba(240,247,255,.72)"; c.fill(); } }
      else if (st === "ember") { for (i = 7; i > 0; i--) { var te = at(Math.max(f, p - i * 0.014)); glow(c, te.x, te.y, s * (0.32 - i * 0.03), "#ff6b2c", 0.75 - i * 0.08); } glow(c, o.x, o.y, s * 0.4, "#ffb04a", 1); c.beginPath(); c.arc(o.x, o.y, s * 0.13, 0, T2); c.fillStyle = "#fff0a8"; c.fill(); c.lineWidth = 2; c.strokeStyle = "#a82f12"; c.stroke(); }
      else { c.save(); c.translate(o.x, o.y); c.rotate(p * 40); if (st === "tray") { c.beginPath(); c.ellipse(0, 0, s * 0.24, s * 0.12, 0, 0, T2); c.fillStyle = "#dfe6f2"; } else { c.beginPath(); [[-0.13, 0], [-0.05, -0.13], [0.1, -0.1], [0.14, 0.04], [0, 0.13]].forEach(function (v) { c.lineTo(v[0] * s, v[1] * s); }); c.closePath(); c.fillStyle = "#b98f58"; } c.fill(); c.lineWidth = Math.max(2, s * 0.035); c.strokeStyle = "#35210f"; c.stroke(); c.restore(); }
    }
    if (miss) { if (p >= end) { var v0 = cl((p - end) / (1 - end)); glow(c, Z.x, Z.y, s * 0.55, C[0], 0.8 * (1 - v0)); sparks(c, Z.x, Z.y, ha + Math.PI, s * 0.7, v0, 7, C[1], 2.6); } return; }
    if (hit <= 0) return;
    // 맞는 순간
    glow(c, T.x, T.y, s * 1.15 * big, C[0], 0.85 * (1 - k)); ringAt(c, T.x, T.y, s * (0.2 + 0.95 * (1 - Math.pow(1 - k, 2))) * big, s * 0.12 * (1 - k), C[1], 1 - k);
    if (st === "pistol" || st === "ember") { burst(c, T.x, T.y, s * 0.6 * big * (0.4 + 0.6 * cl(k * 6)), 8, "#ff8a2c", "#a82f12", 0.2, 1 - cl((k - 0.1) * 2.3)); burst(c, T.x, T.y, s * 0.34 * big, 7, "#fff0a8", null, 0.6, 1 - cl(k * 2.6)); for (i = 0; i < 9; i++) { var fa = rn(i, 4) * T2, fd = s * (0.2 + 0.65 * k) * (0.6 + rn(i, 8) * 0.6), fr = s * 0.17 * (1 - k); c.beginPath(); c.ellipse(T.x + Math.cos(fa) * fd, T.y + Math.sin(fa) * fd * 0.8 - k * s * 0.35, fr * 0.7, fr, 0, 0, T2); c.fillStyle = i % 2 ? "#ff6b2c" : "#ffc04a"; c.fill(); } }
    else if (st === "cryo" || st === "frost") { for (i = 0; i < 9; i++) { var ia = i * T2 / 9 + 0.2, il = s * (0.28 + 0.5 * cl(k * 5)) * (0.75 + rn(i) * 0.5) * big, iw = s * 0.09; c.save(); c.translate(T.x, T.y); c.rotate(ia); c.globalAlpha = 1 - cl((k - 0.35) * 1.7); c.beginPath(); c.moveTo(s * 0.08, -iw); c.lineTo(il, 0); c.lineTo(s * 0.08, iw); c.closePath(); c.fillStyle = i % 2 ? "#dff8ff" : "#8fdcff"; c.fill(); c.lineWidth = Math.max(1.5, s * 0.025); c.strokeStyle = "#1f6a9a"; c.stroke(); c.restore(); } sparks(c, T.x, T.y, ha, s * big, k, 10, "#ffffff", 5); }
    else if (sn) { c.save(); c.translate(T.x, T.y); c.rotate(ha); for (i = 0; i < 2; i++) { var rk = cl(k * 1.5 - i * 0.16); if (rk <= 0 || rk >= 1) continue; c.beginPath(); c.ellipse(i * s * 0.5 * rk, 0, s * 0.22 * (0.4 + rk), s * (0.3 + 0.75 * rk) * big, 0, 0, T2); c.lineWidth = s * 0.12 * (1 - rk); c.strokeStyle = rgba(i ? C[0] : "#ffffff", 1 - rk); c.stroke(); } c.restore(); burst(c, T.x, T.y, s * 0.55 * big * (0.5 + 0.5 * cl(k * 8)), 8, "#ffffff", C[0], 0.1, 1 - cl(k * 2.2)); sparks(c, T.x, T.y, ha, s * 1.7 * big, k, 16, "#ffd0e2", 0.8); }
    else if (st === "steam") { for (i = 0; i < 10; i++) { var za = i * T2 / 10; c.beginPath(); c.arc(T.x + Math.cos(za) * s * 0.6 * k, T.y + Math.sin(za) * s * 0.4 * k, s * 0.2 * (1 - k * 0.5), 0, T2); c.fillStyle = "rgba(240,247,255," + (0.6 * (1 - k)).toFixed(2) + ")"; c.fill(); } }
    else { burst(c, T.x, T.y, s * 0.45 * big, 8, C[1], "#8a4a1c", 0, 1 - cl(k * 2.2)); sparks(c, T.x, T.y, ha, s * big, k, 9, C[0], 3); }
  }

  // ── 총에 맞은 열매나무 위에 겹치는 것 (연기와 불티, 서리와 고드름) ──
  function scarOn(c, G, x, y, w, h, t) {
    var i, q; if (!G.scar) return; c.save(); var how = G.dead || G.how;
    if (how === "ice") { if (G.dead) for (i = 0; i < 5; i++) { var sx = x + (i - 2) * w * 0.13, hh = h * (0.34 + rn(i) * 0.34); c.beginPath(); c.moveTo(sx - w * 0.055, y + w * 0.05 - Math.abs(i - 2) * w * 0.03); c.lineTo(sx + w * 0.01, y - hh); c.lineTo(sx + w * 0.06, y + w * 0.05 - Math.abs(i - 2) * w * 0.03); c.closePath(); c.fillStyle = i % 2 ? "rgba(214,246,255,.9)" : "rgba(143,220,255,.88)"; c.fill(); c.lineWidth = Math.max(1.5, w * 0.014); c.strokeStyle = "#2c6a94"; c.stroke(); }
      for (i = 0; i < (G.dead ? 6 : 3); i++) { q = 0.5 + 0.5 * Math.sin(t * 2.4 + i * 1.9); glow(c, x + (rn(i, 3) - 0.5) * w * 0.5, y - h * (0.2 + rn(i, 4) * 0.75), w * 0.07, "#ffffff", 0.9 * q); } }
    else { for (i = 0; i < (G.dead ? 5 : 3); i++) { q = (t * 0.45 + i / 5) % 1; c.beginPath(); c.arc(x + Math.sin(i * 2.4 + t) * w * 0.07 + q * w * 0.06, y - h * 0.75 - q * w * 0.55, w * (0.045 + q * 0.09), 0, T2); c.fillStyle = "rgba(60,50,62," + (0.5 * (1 - q)).toFixed(2) + ")"; c.fill(); }
      for (i = 0; i < (G.dead ? 8 : 3); i++) { q = 0.5 + 0.5 * Math.sin(t * 5 + i * 2.3); glow(c, x + (rn(i, 5) - 0.5) * w * 0.42, y - h * (0.08 + rn(i, 6) * 0.8), w * 0.065, "#ff7a2c", 0.45 + 0.55 * q); } }
    c.restore();
  }
  // ── 공격 전에 잡는 포즈: 무기마다 모양과 길이(초)가 달라요. 길이는 모두 우리가 정한 값 ──
  var POSE = { blade: ["sword", 0.5], sword: ["sword", 0.56], whip: ["whip", 0.6], knuckle: ["fist", 0.5], fist: ["fist", 0.5], pistol: ["gun", 0.5], cryo: ["gun", 0.54], frost: ["gun", 0.5], sniper: ["snipe", 0.62], stone: ["whip", 0.42], tray: ["whip", 0.46], claw: ["mon", 0.3], ember: ["mon", 0.34], steam: ["mon", 0.34] };
  function poseOf(e, U, SK) {                // 이 장면 앞에 넣을 포즈 (없으면 null)
    if (e.t === "magic") return { k: "magic", st: "magic", d: 0.5 + 0.08 * (SK[e.id].ki || 1), el: e.el };
    var st = styleOf(e, U), q = POSE[st]; return q ? { k: q[0], st: st, d: q[1], col: COL[st] } : null;
  }
  function star4(c, x, y, r, rot, col, a) { if (r <= 0 || a <= 0) return; c.save(); c.translate(x, y); c.rotate(rot); c.globalAlpha *= a; [[1, col], [0.62, "#ffffff"]].forEach(function (q) { c.beginPath(); for (var i = 0; i < 8; i++) { var z = i * Math.PI / 4, l = r * q[0] * (i % 2 ? 0.16 : i % 4 ? 0.72 : 1); c.lineTo(Math.cos(z) * l, Math.sin(z) * l); } c.closePath(); c.fillStyle = q[1]; c.fill(); }); c.restore(); }
  function poseUnder(c, P, p, t, o, s) {     // 발밑: 모여드는 빛줄과 퍼지는 고리
    var C = P.col, k = cl(p / 0.3), a = p > 0.8 ? (1 - p) / 0.2 : 1, i; c.save(); c.lineCap = "round"; glow(c, o.x, o.y - s * 0.35, s * (P.k === "mon" ? 0.8 : 1.15) * k, C[0], 0.5 * a);
    if (P.k !== "mon") for (i = 0; i < 16; i++) { var z = i * T2 / 16 + rn(i) * 0.3, q = cl(p * 3.2 - rn(i, 2) * 0.5), r1 = s * (1.75 - 0.75 * q), r0 = r1 + s * (0.55 + 0.35 * rn(i, 3)) * (1 - q * 0.6); if (q <= 0 || q >= 1) continue; line(c, o.x + Math.cos(z) * r0, o.y - s * 0.4 + Math.sin(z) * r0 * 0.8, o.x + Math.cos(z) * r1, o.y - s * 0.4 + Math.sin(z) * r1 * 0.8, s * 0.035, rgba(i % 3 ? C[0] : "#ffffff", 0.85 * (1 - q))); }
    if (p > 0.26) { var w = cl((p - 0.26) / 0.4); ringAt(c, o.x, o.y, s * (0.35 + 0.65 * (1 - Math.pow(1 - w, 2))), s * 0.09 * (1 - w), C[0], 1 - w, 0.5); ringAt(c, o.x, o.y, s * (0.3 + 0.4 * w), s * 0.05 * (1 - w), "#ffffff", 1 - w, 0.5); }
    c.restore();
  }
  function poseOver(c, P, p, t, o, H, s) {   // 무기에서 번쩍. H 손과 날 끝
    var C = P.col, i, g = cl((p - 0.3) / 0.42), x = H.ex == null ? H.x : H.ex, y = H.ey == null ? H.y : H.ey, up = Math.sin(cl(g) * Math.PI); c.save(); c.lineCap = "round";
    if (P.k === "sword") { var m = cl((p - 0.24) / 0.2), gx = H.x + (x - H.x) * m, gy = H.y + (y - H.y) * m; glow(c, gx, gy, s * 0.3, "#ffffff", m < 1 && m > 0 ? 0.9 : 0); star4(c, x, y, s * 0.62 * up, g * 0.9, C[0], up); }
    else if (P.k === "gun" || P.k === "snipe") { glow(c, x, y, s * 0.32 * cl(p / 0.5), C[0], 0.9); star4(c, x, y, s * (P.k === "snipe" ? 0.6 : 0.42) * up, 0.4 - g * 0.6, C[0], up); if (P.k === "snipe") for (i = 0; i < 7; i++) { var q = (p * 2.6 + rn(i)) % 1, z = i * T2 / 7 + 0.4; glow(c, x + Math.cos(z) * s * 0.6 * (1 - q), y + Math.sin(z) * s * 0.6 * (1 - q), s * 0.08, "#ffffff", q); } }
    else if (P.k === "fist") { glow(c, H.x, H.y, s * 0.5 * cl(p / 0.4), C[0], 0.8); star4(c, H.x, H.y, s * 0.55 * up, g, C[0], up); sparks(c, H.x, H.y, -Math.PI / 2, s * 0.7, g, 9, C[1], 5); }
    else if (P.k === "whip") { star4(c, o.x, o.y - s * 1.35, s * 0.45 * up, g, C[0], up * 0.9); }
    else if (P.k === "magic") { H = { x: H.x + (H.x < o.x ? -1 : 1) * s * 0.1, y: H.y - s * 0.24 }; for (i = 0; i < 10; i++) { var q2 = cl(p * 1.9 - rn(i) * 0.7), z2 = i * T2 / 10 + p * 3, r = s * 1.15 * (1 - q2); if (q2 <= 0 || q2 >= 1) continue; glow(c, H.x + Math.cos(z2) * r, H.y + Math.sin(z2) * r * 0.8, s * 0.14, i % 2 ? C[0] : "#ffffff", 0.95 * Math.min(1, q2 * 4)); } glow(c, H.x, H.y, s * 0.4 * cl(p / 0.7), C[0], 0.95); glow(c, H.x, H.y, s * 0.2 * cl(p / 0.7), "#ffffff", 1); star4(c, H.x, H.y, s * 0.46 * up, -g * 0.8, C[0], up); }
    c.restore();
  }
  return { poseOf: poseOf, poseUnder: poseUnder, poseOver: poseOver, plan: plan, aim: aim, body: body, dodge: dodge, draw: draw, scarOn: scarOn, styleOf: styleOf, COL: COL };
})();
