/* 전투 자리 그림 — 그림 파일(assets/ID.png)이 있으면 그 그림을, 없으면 코드로 그린 꼬마 그림을 써요
   GB.bart.unit(ctx, 유닛, 발밑x, 발밑y, 칸 크기, 시간, {보는 쪽 vx vy, 자는 중, 흐림}) */
GB.bart = (function () {
  var INK = "#231a33";
  function rr(ctx, x, y, w, h, r) { GB.assets.roundRect(ctx, x, y, w, h, r); }
  function fs(ctx, fill, lw) { ctx.fillStyle = fill; ctx.fill(); if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke(); } }
  function ell(ctx, x, y, a, b, fill, lw) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, a), Math.max(0.1, b), 0, 0, Math.PI * 2); fs(ctx, fill, lw); }
  function eyes(ctx, x, y, s, vx, vy, sleep, gap) {        // 보는 쪽으로 눈이 몰려요. 위(뒤돌아 봄)면 안 보여요
    if (vy < 0) return;
    var ox = vx * s * 0.075; gap = (gap || 0.085) * s;
    [-1, 1].forEach(function (d) {
      if (vx && d === -vx) { if (Math.abs(vx) > 0) gap *= 0.9; }
      var ex = x + ox + d * gap;
      if (sleep) { ctx.beginPath(); ctx.arc(ex, y, s * 0.035, 0.1, Math.PI - 0.1); ctx.lineWidth = Math.max(1.5, s * 0.022); ctx.strokeStyle = INK; ctx.stroke(); }
      else { ell(ctx, ex, y, s * 0.028, s * 0.042, INK); ell(ctx, ex + s * 0.009, y - s * 0.014, s * 0.01, s * 0.012, "#fff"); }
    });
  }
  function mouth(ctx, x, y, s, vx, vy) { if (vy < 0) return; ctx.beginPath(); ctx.arc(x + vx * s * 0.075, y, s * 0.03, 0.2, Math.PI - 0.2); ctx.lineWidth = Math.max(1.2, s * 0.018); ctx.strokeStyle = INK; ctx.stroke(); }

  var HERO = {
    owner: { skin: "#ffdfc2", hair: "#6b4430", body: "#ffffff", trim: "#f39a4c" },
    nari:  { skin: "#ffe3cb", hair: "#ff9a5c", body: "#4fb0a5", trim: "#ffffff" },
    rock:  { skin: "#a9b3a6", hair: "#7f8b7e", body: "#8a5a3c", trim: "#ffc98a" },
    ciel:  { skin: "#e6f6ff", hair: "#8fd9ff", body: "#7b86e8", trim: "#fff2b0" },
    // 가게 일만 하는 지원자 셋 (like = 같은 종족 생김새)
    dodam: { like: "terran", skin: "#f6d3b0", hair: "#3d3350", body: "#fff6e6", trim: "#d9583f" },
    pebble:{ like: "rock", skin: "#c2a98e", hair: "#8f7760", body: "#5f8f8a", trim: "#ffe1a8" },
    bandi: { like: "ciel", skin: "#fff0f6", hair: "#ffc3e2", body: "#f3a35c", trim: "#fff2b0" },
    haerang: { like: "terran", skin: "#d2f0ea", hair: "#1f5d70", body: "#2f4f7e", trim: "#fffaf2" },      // 0.9.4
    wingka: { like: "terran", skin: "#ffe6c4", hair: "#c27a2a", body: "#ffd23f", trim: "#2f2a35" },
  };
  function hero(ctx, k, x, y, s, t, o) {
    var c = HERO[k] || HERO.owner, wpn = o.weapon; k = c.like || k;
    var lw = Math.max(2, s * 0.04), big = k === "rock" ? 1.12 : 1, vx = o.vx, vy = o.vy;
    var hr = s * 0.235 * big, hy = y - s * 0.56 * big, bob = o.sleep ? 0 : Math.sin(t * 3 + x) * s * 0.008;
    hy += bob;
    // 발
    ell(ctx, x - s * 0.1, y - s * 0.03, s * 0.075, s * 0.05, INK); ell(ctx, x + s * 0.1, y - s * 0.03, s * 0.075, s * 0.05, INK);
    // 무기 (보는 쪽)
    var wx = x + (vx || 0.75) * s * 0.27, wy = y - s * 0.24;
    if (wpn && !o.bare) gear(ctx, wpn, wx + (vx < 0 ? -1 : 1) * s * 0.06, wy, s * 0.42, vx < 0);
    else if (!o.bare && (k === "owner" || k === "nari")) {
      ctx.save(); ctx.translate(wx, wy); ctx.rotate(vx < 0 ? -0.5 : 0.5);
      if (k === "nari") { ell(ctx, 0, 0, s * 0.13, s * 0.05, "#dfe6f2", lw * 0.7); }
      ctx.lineCap = "round"; ctx.lineWidth = s * 0.075; ctx.strokeStyle = k === "owner" ? "rgba(255,170,90,.45)" : "rgba(120,240,220,.45)"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s * 0.3); ctx.stroke();
      ctx.lineWidth = s * 0.03; ctx.strokeStyle = "#fffbe8"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s * 0.3); ctx.stroke(); ctx.restore();
    }
    if (k === "ciel" && !wpn && !o.bare) { rr(ctx, wx - s * 0.07, wy - s * 0.04, s * 0.16, s * 0.07, s * 0.02); fs(ctx, "#bfe9ff", lw * 0.7); }
    // 몸
    rr(ctx, x - s * 0.17 * big, y - s * 0.38 * big, s * 0.34 * big, s * 0.34 * big, s * 0.11); fs(ctx, c.body, lw);
    if (vy >= 0) { rr(ctx, x - s * 0.1 + vx * s * 0.03, y - s * 0.3, s * 0.2, s * 0.2, s * 0.05); fs(ctx, c.trim); }
    if (k === "rock") { ell(ctx, x - s * 0.25, y - s * 0.2, s * 0.09, s * 0.1, c.skin, lw); ell(ctx, x + s * 0.25, y - s * 0.2, s * 0.09, s * 0.1, c.skin, lw); }
    // 뒤 머리칼
    if (k === "nari") ell(ctx, x - (vx || 0.6) * s * 0.24, hy - s * 0.02, s * 0.09, s * 0.15, c.hair, lw);
    if (k === "ciel") { rr(ctx, x - hr * 1.02, hy - hr * 0.3, hr * 2.04, hr * 1.75, s * 0.1); fs(ctx, c.hair, lw); }
    // 얼굴
    if (k === "rock") { rr(ctx, x - hr, hy - hr * 0.92, hr * 2, hr * 1.86, s * 0.1); fs(ctx, c.skin, lw); } else ell(ctx, x, hy, hr, hr * 0.96, c.skin, lw);
    // 앞 머리칼 (뒤돌면 머리 전체)
    ctx.save(); ctx.beginPath(); if (k === "rock") rr(ctx, x - hr, hy - hr * 0.92, hr * 2, hr * 1.86, s * 0.1); else ctx.ellipse(x, hy, hr, hr * 0.96, 0, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = c.hair;
    if (vy < 0) ctx.fillRect(x - hr, hy - hr, hr * 2, hr * (k === "rock" ? 1.1 : 1.6));
    else { ctx.beginPath(); ctx.ellipse(x - vx * hr * 0.35, hy - hr * 0.72, hr * 1.15, hr * 0.62, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    if (k === "owner") {          // 요리사 모자
      ell(ctx, x - s * 0.09, hy - hr * 1.22, s * 0.1, s * 0.09, "#fff", lw * 0.8); ell(ctx, x + s * 0.09, hy - hr * 1.22, s * 0.1, s * 0.09, "#fff", lw * 0.8);
      rr(ctx, x - s * 0.15, hy - hr * 1.2, s * 0.3, s * 0.11, s * 0.03); fs(ctx, "#fff", lw * 0.8);
    }
    if (k === "ciel") { ctx.save(); ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 3); ell(ctx, x, hy - hr * 1.25, s * 0.05, s * 0.05, "#fff2b0"); ctx.restore(); }
    eyes(ctx, x, hy + hr * 0.2, s * (k === "rock" ? 1.05 : 1), vx, vy, o.sleep);
    if (vy >= 0 && k !== "rock") { ctx.globalAlpha *= 0.6; ell(ctx, x + vx * s * 0.075 - s * 0.13, hy + hr * 0.5, s * 0.03, s * 0.02, "#ff9aa6"); ell(ctx, x + vx * s * 0.075 + s * 0.13, hy + hr * 0.5, s * 0.03, s * 0.02, "#ff9aa6"); ctx.globalAlpha /= 0.6; }
    mouth(ctx, x, hy + hr * 0.5, s, vx, vy);
  }

  var MON = {
    rat: function (ctx, x, y, s, t, o) {
      var lw = Math.max(2, s * 0.04), vx = o.vx, vy = o.vy, by = y - s * 0.2, hx = x + vx * s * 0.17, hy = by - s * 0.1 + vy * s * 0.05;
      ctx.beginPath(); ctx.moveTo(x - vx * s * 0.2, by + s * 0.05); ctx.quadraticCurveTo(x - (vx || 1) * s * 0.45, by - s * 0.1, x - (vx || 1) * s * 0.36, by - s * 0.32 + Math.sin(t * 5) * s * 0.03);
      ctx.lineWidth = s * 0.05; ctx.strokeStyle = "#e79aa8"; ctx.lineCap = "round"; ctx.stroke();
      ell(ctx, x, by, s * 0.27, s * 0.2, "#9a8478", lw);
      [-1, 1].forEach(function (d) { ell(ctx, hx + d * s * 0.14, hy - s * 0.16, s * 0.09, s * 0.095, vy < 0 ? "#9a8478" : "#f2b5bf", lw * 0.8); });
      ell(ctx, hx, hy, s * 0.2, s * 0.17, "#b09a8c", lw);
      eyes(ctx, hx, hy - s * 0.02, s, vx, vy, o.sleep, 0.075);
      if (vy >= 0) ell(ctx, hx + vx * s * 0.12, hy + s * 0.07, s * 0.03, s * 0.025, "#e7647a");
    },
    shroom: function (ctx, x, y, s, t, o) {
      var lw = Math.max(2, s * 0.04), sw = Math.sin(t * 2.2) * s * 0.01;
      rr(ctx, x - s * 0.15, y - s * 0.32, s * 0.3, s * 0.3, s * 0.11); fs(ctx, "#fff1da", lw);
      eyes(ctx, x, y - s * 0.19, s, o.vx, o.vy, o.sleep, 0.07);
      ctx.beginPath(); ctx.moveTo(x - s * 0.34, y - s * 0.32); ctx.quadraticCurveTo(x - s * 0.32, y - s * 0.72 + sw, x, y - s * 0.73 + sw); ctx.quadraticCurveTo(x + s * 0.32, y - s * 0.72 + sw, x + s * 0.34, y - s * 0.32); ctx.quadraticCurveTo(x, y - s * 0.22, x - s * 0.34, y - s * 0.32); ctx.closePath();
      fs(ctx, "#b06ad0", lw);
      [[-0.16, -0.46, 0.06], [0.06, -0.58, 0.07], [0.2, -0.42, 0.045]].forEach(function (d) { ell(ctx, x + d[0] * s, y + d[1] * s, d[2] * s, d[2] * s * 0.85, "#f4d9ff"); });
    },
    snail: function (ctx, x, y, s, t, o) {
      var lw = Math.max(2, s * 0.04), vx = o.vx, vy = o.vy, hx = x + vx * s * 0.27, hy = y - s * 0.17 + (vy > 0 ? s * 0.05 : 0);
      ell(ctx, x + vx * s * 0.06, y - s * 0.1, s * 0.34, s * 0.09, "#cfd6a0", lw);
      function head() {
        [-1, 1].forEach(function (d) { ctx.beginPath(); ctx.moveTo(hx + d * s * 0.05, hy); ctx.lineTo(hx + d * s * 0.09, hy - s * 0.24); ctx.lineWidth = s * 0.045; ctx.strokeStyle = INK; ctx.stroke(); ell(ctx, hx + d * s * 0.09, hy - s * 0.25, s * 0.045, s * 0.045, "#fff", lw * 0.7); if (vy >= 0) ell(ctx, hx + d * s * 0.09 + vx * s * 0.015, hy - s * 0.245, s * 0.018, s * 0.022, INK); });
        ell(ctx, hx, hy, s * 0.13, s * 0.12, "#dfe5b4", lw); mouth(ctx, hx, hy + s * 0.02, s, vx, vy);
      }
      if (vy < 0) head();
      var sx = x - vx * s * 0.07, sy = y - s * 0.32 - (vy > 0 ? s * 0.05 : 0);
      ell(ctx, sx, sy, s * 0.26, s * 0.25, "#b8683c", lw);
      ctx.beginPath(); for (var a = 0; a < 11; a += 0.4) { var r = s * 0.02 * (11 - a) * 0.95; ctx.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); } ctx.lineWidth = s * 0.03; ctx.strokeStyle = "#ffcf9a"; ctx.stroke();
      if (vy >= 0) head();
    },
    toad: function (ctx, x, y, s, t, o) {
      var lw = Math.max(2, s * 0.04), vx = o.vx, vy = o.vy, br = 1 + Math.sin(t * 2.6) * 0.03;
      ell(ctx, x - s * 0.24, y - s * 0.06, s * 0.1, s * 0.06, "#5aa884", lw); ell(ctx, x + s * 0.24, y - s * 0.06, s * 0.1, s * 0.06, "#5aa884", lw);
      ell(ctx, x, y - s * 0.24, s * 0.33, s * 0.23 * br, "#74c69d", lw);
      if (vy >= 0) ell(ctx, x + vx * s * 0.06, y - s * 0.16, s * 0.2, s * 0.12, "#e9f7d9");
      [-1, 1].forEach(function (d) { ell(ctx, x + d * s * 0.15 + vx * s * 0.05, y - s * 0.45, s * 0.09, s * 0.09, "#74c69d", lw); if (vy >= 0 && !o.sleep) { ell(ctx, x + d * s * 0.15 + vx * s * 0.07, y - s * 0.45, s * 0.05, s * 0.055, "#fff"); ell(ctx, x + d * s * 0.15 + vx * s * 0.085, y - s * 0.445, s * 0.025, s * 0.032, INK); } });
      if (vy >= 0) { ctx.beginPath(); ctx.moveTo(x + vx * s * 0.08 - s * 0.13, y - s * 0.26); ctx.quadraticCurveTo(x + vx * s * 0.08, y - s * 0.2, x + vx * s * 0.08 + s * 0.13, y - s * 0.26); ctx.lineWidth = s * 0.025; ctx.strokeStyle = INK; ctx.stroke(); }
      [-1, 1].forEach(function (d, i) { var p = (t * 0.7 + i * 0.5) % 1; ctx.save(); ctx.globalAlpha *= 0.5 * (1 - p); ell(ctx, x + d * s * 0.12, y - s * (0.55 + p * 0.22), s * (0.04 + p * 0.05), s * (0.04 + p * 0.05), "#fff"); ctx.restore(); });
    },
    // ── 소행성대 ──
    crab: function (ctx, x, y, s, t, o) {
      var lw = Math.max(2, s * 0.04), vx = o.vx, vy = o.vy, by = y - s * 0.24, sw = Math.sin(t * 3) * s * 0.012;
      [-1, 1].forEach(function (d) { [0, 1, 2].forEach(function (i) { ctx.beginPath(); ctx.moveTo(x + d * s * 0.2, by + s * 0.06); ctx.lineTo(x + d * s * (0.32 + i * 0.03), by + s * (0.02 + i * 0.07)); ctx.lineTo(x + d * s * (0.36 + i * 0.02), y - s * 0.02); ctx.lineWidth = s * 0.045; ctx.strokeStyle = INK; ctx.stroke(); }); });
      ell(ctx, x, by, s * 0.29, s * 0.21, "#8f7f9a", lw);
      [[-0.14, -0.08], [0.1, -0.12], [0.02, 0.04]].forEach(function (d) { ell(ctx, x + d[0] * s, by + d[1] * s, s * 0.05, s * 0.035, "#b9a8c4"); });
      if (vy >= 0) [-1, 1].forEach(function (d) { ctx.beginPath(); ctx.moveTo(x + d * s * 0.08 + vx * s * 0.08, by - s * 0.14); ctx.lineTo(x + d * s * 0.09 + vx * s * 0.1, by - s * 0.27); ctx.lineWidth = s * 0.035; ctx.strokeStyle = INK; ctx.stroke(); ell(ctx, x + d * s * 0.09 + vx * s * 0.1, by - s * 0.28, s * 0.05, s * 0.055, "#fff", lw * 0.7); if (!o.sleep) ell(ctx, x + d * s * 0.09 + vx * s * 0.12, by - s * 0.275, s * 0.022, s * 0.03, INK); });
      [-1, 1].forEach(function (d) {        // 집게 (보는 쪽으로 내밀어요)
        var cx = x + vx * s * 0.3 + (vx ? 0 : d * s * 0.24), cy = by + (vx ? d * s * 0.1 : 0) + (vy > 0 ? s * 0.1 : vy < 0 ? -s * 0.2 : 0) + sw * d;
        ell(ctx, cx, cy, s * 0.12, s * 0.1, "#e0784f", lw); ctx.beginPath(); ctx.moveTo(cx + (vx || d * 0.5) * s * 0.03, cy); ctx.lineTo(cx + (vx || d * 0.6) * s * 0.13, cy - s * 0.02); ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke(); });
    },
    dillo: function (ctx, x, y, s, t, o) {
      var lw = Math.max(2, s * 0.04), vx = o.vx, vy = o.vy;
      if (o.curl) {                          // 몸을 만 공
        var a = o.curl > 1 ? t * 14 : Math.sin(t * 12) * 0.12; ctx.save(); ctx.translate(x, y - s * 0.29); ctx.rotate(a);
        ell(ctx, 0, 0, s * 0.29, s * 0.29, "#b8935e", lw);
        [-0.5, 0, 0.5].forEach(function (k) { ctx.beginPath(); ctx.ellipse(0, 0, s * 0.29 * Math.abs(k), s * 0.28, 0, 0, 7); ctx.lineWidth = lw * 0.8; ctx.strokeStyle = "#7a5a34"; ctx.stroke(); });
        ell(ctx, -s * 0.1, -s * 0.12, s * 0.06, s * 0.04, "rgba(255,255,255,.4)"); ctx.restore(); return;
      }
      var hx = x + vx * s * 0.25, hy = y - s * 0.2 + (vy > 0 ? s * 0.04 : 0);
      function head() { [-1, 1].forEach(function (d) { ell(ctx, hx + d * s * 0.08, hy - s * 0.13, s * 0.045, s * 0.07, "#e3c79a", lw * 0.7); }); ell(ctx, hx, hy, s * 0.14, s * 0.12, "#e3c79a", lw); eyes(ctx, hx, hy - s * 0.01, s, vx, vy, o.sleep, 0.055); if (vy >= 0) ell(ctx, hx + vx * s * 0.1, hy + s * 0.05, s * 0.028, s * 0.022, INK); }
      if (vy < 0) head();
      [-1, 1].forEach(function (d) { ell(ctx, x + d * s * 0.15, y - s * 0.04, s * 0.06, s * 0.05, "#e3c79a", lw * 0.8); });
      ell(ctx, x - vx * s * 0.03, y - s * 0.26, s * 0.28, s * 0.22, "#b8935e", lw);
      [-0.13, 0, 0.13].forEach(function (k) { ctx.beginPath(); ctx.ellipse(x - vx * s * 0.03 + k * s, y - s * 0.26, s * 0.05, s * (0.2 - Math.abs(k) * 0.4), 0, -Math.PI / 2, Math.PI / 2); ctx.lineWidth = lw * 0.7; ctx.strokeStyle = "#7a5a34"; ctx.stroke(); });
      if (vy >= 0) head();
      if (o.dizzy) { for (var i = 0; i < 3; i++) { var q = t * 4 + i * 2.1; ell(ctx, hx + Math.cos(q) * s * 0.17, hy - s * 0.24 + Math.sin(q) * s * 0.05, s * 0.03, s * 0.03, "#ffe08a", lw * 0.4); } }
    },
    pepper: function (ctx, x, y, s, t, o) {
      var lw = Math.max(2, s * 0.04), vx = o.vx, vy = o.vy, by = y - s * 0.32 + Math.sin(t * 4 + x) * s * 0.025, fl = Math.sin(t * 22) * 0.25;
      [-1, 1].forEach(function (d) { ctx.save(); ctx.translate(x + d * s * 0.13, by - s * 0.04); ctx.rotate(d * (0.7 + fl)); ell(ctx, d * s * 0.12, -s * 0.05, s * 0.15, s * 0.075, "rgba(255,226,170,.85)", lw * 0.6); ctx.restore(); });
      ctx.beginPath(); ctx.moveTo(x - s * 0.17, by - s * 0.1); ctx.quadraticCurveTo(x, by - s * 0.27, x + s * 0.17, by - s * 0.1); ctx.quadraticCurveTo(x + s * 0.17, by + s * 0.14, x + s * 0.02, by + s * 0.29); ctx.quadraticCurveTo(x - s * 0.17, by + s * 0.14, x - s * 0.17, by - s * 0.1); ctx.closePath(); fs(ctx, "#ff5a3a", lw);
      ell(ctx, x - s * 0.08, by + s * 0.02, s * 0.025, s * 0.07, "rgba(255,255,255,.45)");
      ctx.beginPath(); ctx.moveTo(x, by - s * 0.18); ctx.quadraticCurveTo(x + s * 0.02, by - s * 0.3, x + s * 0.1, by - s * 0.31); ctx.lineWidth = s * 0.055; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = s * 0.03; ctx.strokeStyle = "#6fbf6b"; ctx.stroke();
      eyes(ctx, x, by - s * 0.03, s, vx, vy, o.sleep, 0.06); mouth(ctx, x, by + s * 0.05, s, vx, vy);
      ctx.save(); ctx.globalAlpha *= 0.7; ell(ctx, x + s * 0.02, by + s * 0.3 + Math.sin(t * 9) * s * 0.01, s * 0.04, s * 0.06, "#ffcf5a"); ctx.restore();
    },
    rabbit: function (ctx, x, y, s, t, o) {
      var lw = Math.max(2, s * 0.04), vx = o.vx, vy = o.vy, hop = Math.abs(Math.sin(t * 5 + x)) * s * 0.02, by = y - s * 0.18 - hop;
      ell(ctx, x - (vx || 0.6) * s * 0.18, by - s * 0.02, s * 0.075, s * 0.075, "#fff", lw * 0.8);
      ell(ctx, x, by, s * 0.2, s * 0.16, "#d9d3e6", lw);
      var hx = x + vx * s * 0.11, hy = by - s * 0.18;
      [-1, 1].forEach(function (d) { ctx.save(); ctx.translate(hx + d * s * 0.07, hy - s * 0.1); ctx.rotate(d * 0.18 + Math.sin(t * 6) * 0.05); ell(ctx, 0, -s * 0.12, s * 0.05, s * 0.15, "#d9d3e6", lw * 0.8); if (vy >= 0) ell(ctx, 0, -s * 0.11, s * 0.022, s * 0.1, "#ffc3d4"); ctx.restore(); });
      ell(ctx, hx, hy, s * 0.165, s * 0.145, "#ebe6f4", lw); eyes(ctx, hx, hy, s, vx, vy, o.sleep, 0.06);
      if (vy >= 0) ell(ctx, hx + vx * s * 0.075, hy + s * 0.055, s * 0.022, s * 0.016, "#ff8fa3");
    },
  };

  // ── 장비·물약·도구 자리 그림 (gear_* / item_* 그림이 오면 그 그림) ──
  function gear(ctx, id, x, y, s, flip) {
    if (GB.assets.load(id).ok) { GB.assets.draw(ctx, id, x, y, s, s, { fit: true, showId: false, flip: flip }); return; }
    var lw = Math.max(1.5, s * 0.05); ctx.save(); ctx.translate(x, y); if (flip) ctx.scale(-1, 1); ctx.lineCap = "round"; ctx.lineJoin = "round";
    var ak = GB.spr && GB.spr.armKind[id]; if (ak && GB.armsArt && GB.armsArt.a[ak]) { if (!GB.spr.armIcon(ctx, ak, s)) { ctx.beginPath(); ctx.arc(0, 0, s * 0.2, 0, 7); ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fill(); } ctx.restore(); return; }      // 3D로 빚은 새 무기 열 가지
    if (id === "gear_beam_whip") {           // 새 무기 셋 (새 전투에만 나와요)
      ctx.beginPath(); ctx.moveTo(-s * 0.2, s * 0.16); ctx.bezierCurveTo(-s * 0.1, -s * 0.5, s * 0.5, -s * 0.46, s * 0.36, -s * 0.06); ctx.bezierCurveTo(s * 0.26, s * 0.24, -s * 0.12, s * 0.04, s * 0.08, -s * 0.14); ctx.bezierCurveTo(s * 0.2, -s * 0.22, s * 0.3, s * 0.3, s * 0.42, s * 0.34);
      ctx.lineWidth = s * 0.17; ctx.strokeStyle = "rgba(255,122,208,.45)"; ctx.stroke(); ctx.lineWidth = s * 0.075; ctx.strokeStyle = "#ff7ad0"; ctx.stroke(); ctx.lineWidth = s * 0.03; ctx.strokeStyle = "#fff"; ctx.stroke(); ctx.translate(-s * 0.23, s * 0.26); ctx.rotate(0.35); rr(ctx, -s * 0.07, -s * 0.12, s * 0.14, s * 0.3, s * 0.04); fs(ctx, "#5b6478", lw); rr(ctx, -s * 0.11, -s * 0.14, s * 0.22, s * 0.08, s * 0.03); fs(ctx, "#ffcf5a", lw);
    } else if (id === "gear_beam_knuckle") {
      ell(ctx, s * 0.06, -s * 0.1, s * 0.4, s * 0.3, "rgba(255,210,60,.35)"); rr(ctx, -s * 0.32, -s * 0.02, s * 0.62, s * 0.24, s * 0.1); fs(ctx, "#5b6478", lw); [-0.24, -0.08, 0.08, 0.24].forEach(function (d) { ell(ctx, d * s, -s * 0.12, s * 0.1, s * 0.12, "#ffd23c", lw); ell(ctx, (d - 0.02) * s, -s * 0.16, s * 0.035, s * 0.04, "#fffbe0"); }); rr(ctx, -s * 0.24, s * 0.2, s * 0.46, s * 0.1, s * 0.04); fs(ctx, "#8a93a8", lw);
    } else if (id === "gear_sniper_rifle") {
      ctx.rotate(-0.42); rr(ctx, -s * 0.46, -s * 0.03, s * 0.2, s * 0.2, s * 0.05); fs(ctx, "#4a4458", lw); rr(ctx, -s * 0.3, -s * 0.09, s * 0.44, s * 0.17, s * 0.05); fs(ctx, "#7a6bd6", lw); rr(ctx, -s * 0.1, s * 0.05, s * 0.09, s * 0.18, s * 0.03); fs(ctx, "#5b6478", lw); rr(ctx, s * 0.12, -s * 0.06, s * 0.36, s * 0.08, s * 0.03); fs(ctx, "#e9eef4", lw); ell(ctx, s * 0.5, -s * 0.02, s * 0.05, s * 0.06, "#ff4a86", lw * 0.8); rr(ctx, -s * 0.18, -s * 0.23, s * 0.28, s * 0.1, s * 0.04); fs(ctx, "#3f63a8", lw); ell(ctx, s * 0.11, -s * 0.18, s * 0.045, s * 0.06, "#8fe6ff", lw * 0.7);
    } else if (/knife|sword/.test(id)) {
      var big = /sword/.test(id), c = big ? "120,220,255" : "255,170,90"; ctx.rotate(0.7);
      ctx.beginPath(); ctx.moveTo(0, s * 0.06); ctx.lineTo(0, -s * (big ? 0.44 : 0.34)); ctx.lineWidth = s * 0.2; ctx.strokeStyle = "rgba(" + c + ",.45)"; ctx.stroke(); ctx.lineWidth = s * 0.08; ctx.strokeStyle = "#fffbe8"; ctx.stroke();
      rr(ctx, -s * 0.07, s * 0.08, s * 0.14, s * 0.3, s * 0.04); fs(ctx, "#5b6478", lw); rr(ctx, -s * 0.13, s * 0.05, s * 0.26, s * 0.08, s * 0.03); fs(ctx, "#ffcf5a", lw);
    } else if (/pistol|rifle/.test(id)) {
      var hot = /heat/.test(id), long = /rifle/.test(id), L = long ? 0.44 : 0.32, body = hot ? "#e9724c" : "#8fd9ff";
      rr(ctx, -s * 0.2, -s * 0.02, s * 0.14, s * 0.3, s * 0.04); fs(ctx, "#5b6478", lw); rr(ctx, -s * (long ? 0.42 : 0.26), -s * 0.16, s * (L + (long ? 0.3 : 0.16)), s * 0.2, s * 0.05); fs(ctx, body, lw);
      rr(ctx, s * (L - 0.14), -s * 0.11, s * 0.2, s * 0.1, s * 0.03); fs(ctx, "#e9eef4", lw); ell(ctx, -s * 0.04, -s * 0.06, s * 0.045, s * 0.045, hot ? "#ffe08a" : "#fff", lw * 0.7);
      if (long) { rr(ctx, -s * 0.12, -s * 0.27, s * 0.24, s * 0.08, s * 0.03); fs(ctx, "#3f63a8", lw); }
    } else if (/_vest/.test(id)) {
      ctx.beginPath(); ctx.moveTo(-s * 0.3, -s * 0.3); ctx.lineTo(-s * 0.12, -s * 0.34); ctx.quadraticCurveTo(0, -s * 0.16, s * 0.12, -s * 0.34); ctx.lineTo(s * 0.3, -s * 0.3); ctx.lineTo(s * 0.26, s * 0.34); ctx.lineTo(-s * 0.26, s * 0.34); ctx.closePath(); fs(ctx, "#6fa39b", lw);
      ctx.beginPath(); ctx.moveTo(0, -s * 0.22); ctx.lineTo(0, s * 0.33); ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke(); [-1, 1].forEach(function (d) { rr(ctx, d * s * 0.14 - s * 0.075, s * 0.05, s * 0.15, s * 0.14, s * 0.02); fs(ctx, "#ffcf5a", lw * 0.8); });
    } else if (/shield/.test(id)) {
      ctx.beginPath(); ctx.moveTo(0, -s * 0.4); ctx.lineTo(s * 0.32, -s * 0.24); ctx.quadraticCurveTo(s * 0.32, s * 0.2, 0, s * 0.4); ctx.quadraticCurveTo(-s * 0.32, s * 0.2, -s * 0.32, -s * 0.24); ctx.closePath(); fs(ctx, "rgba(140,215,255,.85)", lw * 1.3);
      ctx.beginPath(); ctx.moveTo(-s * 0.02, -s * 0.2); ctx.lineTo(-s * 0.12, s * 0.03); ctx.lineTo(s * 0.02, s * 0.03); ctx.lineTo(-s * 0.02, s * 0.22); ctx.lineTo(s * 0.13, -s * 0.05); ctx.lineTo(0, -s * 0.05); ctx.closePath(); fs(ctx, "#fff6c2", lw * 0.7);
    } else if (/_shoe_/.test(id)) {          // 신발 넷 (js/battle2/next.js)
      var SH = { moss: ["#7fae5c", "#4f7a3a", "#d8ecb0"], spring: ["#ff9a5c", "#fff3d6", "#ffe08a"], magnet: ["#6d7bb8", "#e2483f", "#dfe6f2"], comet: ["#3f4f9c", "#8fe6ff", "#fff6c2"] }[id.slice(10)] || ["#aaa", "#777", "#fff"], hi = /magnet|comet/.test(id);
      [-0.19, 0.13].forEach(function (d, i) {
        ctx.save(); ctx.translate(d * s, (i ? 0.05 : -0.03) * s); var t0 = hi ? -0.32 : -0.12;
        if (/comet/.test(id)) { ctx.beginPath(); ctx.moveTo(-s * 0.1, s * 0.02); ctx.quadraticCurveTo(-s * 0.3, -s * 0.02, -s * 0.36, s * 0.16); ctx.quadraticCurveTo(-s * 0.24, s * 0.1, -s * 0.08, s * 0.14); ctx.closePath(); fs(ctx, "#8fe6ff", lw * 0.6); }
        ctx.beginPath(); ctx.moveTo(-s * 0.12, t0 * s); ctx.lineTo(s * 0.06, t0 * s); ctx.lineTo(s * 0.08, -s * 0.02); ctx.quadraticCurveTo(s * 0.3, s * 0.0, s * 0.29, s * 0.16); ctx.lineTo(-s * 0.13, s * 0.16); ctx.closePath(); fs(ctx, SH[0], lw);
        rr(ctx, -s * 0.15, s * 0.13, s * 0.46, s * (/moss/.test(id) ? 0.12 : 0.08), s * 0.04); fs(ctx, SH[1], lw * 0.8); rr(ctx, -s * 0.14, t0 * s - s * 0.03, s * 0.22, s * 0.08, s * 0.03); fs(ctx, SH[2], lw * 0.7);
        if (/spring/.test(id)) { ctx.beginPath(); for (var j = 0; j < 4; j++) { ctx.moveTo((-0.06 + (j % 2) * 0.2) * s, (0.22 + j * 0.045) * s); ctx.lineTo((0.14 - (j % 2) * 0.2) * s, (0.265 + j * 0.045) * s); } ctx.lineWidth = lw; ctx.strokeStyle = "#8a93a8"; ctx.stroke(); }
        if (/moss/.test(id)) [-0.08, 0.06, 0.2].forEach(function (q) { ell(ctx, q * s, s * 0.25, s * 0.05, s * 0.04, "#a6d27a", lw * 0.5); });
        if (/magnet/.test(id)) { rr(ctx, -s * 0.02, -s * 0.12, s * 0.1, s * 0.08, s * 0.02); fs(ctx, "#e2483f", lw * 0.6); }
        if (/comet/.test(id)) { ell(ctx, s * 0.12, s * 0.06, s * 0.04, s * 0.04, "#fff6c2", 0); }
        ctx.restore();
      });
    } else if (/boots/.test(id)) {
      [-0.17, 0.15].forEach(function (d) { ctx.beginPath(); ctx.moveTo((d - 0.1) * s, -s * 0.28); ctx.lineTo((d + 0.08) * s, -s * 0.28); ctx.lineTo((d + 0.08) * s, s * 0.02); ctx.quadraticCurveTo((d + 0.24) * s, s * 0.04, (d + 0.22) * s, s * 0.17); ctx.lineTo((d - 0.1) * s, s * 0.17); ctx.closePath(); fs(ctx, "#d9583f", lw); ell(ctx, (d - 0.02) * s, s * 0.28, s * 0.07, s * 0.1, "#ffcf5a", lw * 0.6); });
    } else if (/goggles/.test(id)) {
      rr(ctx, -s * 0.44, -s * 0.07, s * 0.88, s * 0.12, s * 0.04); fs(ctx, "#5b6478", lw); [-1, 1].forEach(function (d) { ell(ctx, d * s * 0.17, 0, s * 0.17, s * 0.17, "#ffcf5a", lw); ell(ctx, d * s * 0.17, 0, s * 0.1, s * 0.1, "#7fe0c8", lw * 0.8); });
    } else {                                 // 수확 장갑
      rr(ctx, -s * 0.18, s * 0.12, s * 0.36, s * 0.2, s * 0.05); fs(ctx, "#ffcf5a", lw); [-0.17, -0.06, 0.05, 0.16].forEach(function (d, i) { rr(ctx, (d - 0.05) * s, -s * (i % 3 ? 0.36 : 0.3), s * 0.11, s * 0.34, s * 0.05); fs(ctx, "#6fae6b", lw); });
      rr(ctx, -s * 0.22, -s * 0.08, s * 0.44, s * 0.26, s * 0.08); fs(ctx, "#6fae6b", lw); ell(ctx, -s * 0.27, s * 0.02, s * 0.09, s * 0.06, "#6fae6b", lw);
    }
    ctx.restore();
  }
  function item(ctx, id, x, y, s) {
    if (GB.assets.load(id).ok) { GB.assets.draw(ctx, id, x, y, s, s, { fit: true, showId: false }); return; }
    var lw = Math.max(1.5, s * 0.05), d = GB.bdata.ITEM[id] || {};
    if (d.kind === "potion") {
      rr(ctx, x - s * 0.08, y - s * 0.42, s * 0.16, s * 0.12, s * 0.03); fs(ctx, "#b98a5a", lw); rr(ctx, x - s * 0.1, y - s * 0.32, s * 0.2, s * 0.2, s * 0.03); fs(ctx, "#e9f2f7", lw);
      ell(ctx, x, y + s * 0.1, s * 0.3, s * 0.29, "#e9f2f7", lw); ctx.save(); ctx.beginPath(); ctx.ellipse(x, y + s * 0.1, s * 0.26, s * 0.25, 0, 0, 7); ctx.clip(); ctx.fillStyle = d.col; ctx.fillRect(x - s * 0.3, y, s * 0.6, s * 0.4); ctx.restore();
      ell(ctx, x - s * 0.12, y - s * 0.02, s * 0.05, s * 0.08, "rgba(255,255,255,.85)"); ell(ctx, x + s * 0.08, y + s * 0.18, s * 0.03, s * 0.03, "rgba(255,255,255,.7)");
    } else if (id === "item_lunchbox") {
      rr(ctx, x - s * 0.34, y - s * 0.12, s * 0.68, s * 0.42, s * 0.08); fs(ctx, "#d9583f", lw); rr(ctx, x - s * 0.36, y - s * 0.22, s * 0.72, s * 0.16, s * 0.06); fs(ctx, "#f0c48a", lw); ctx.beginPath(); ctx.arc(x, y - s * 0.22, s * 0.14, Math.PI, 0); ctx.lineWidth = s * 0.07; ctx.strokeStyle = INK; ctx.stroke(); ell(ctx, x, y + s * 0.1, s * 0.08, s * 0.08, "#fff0d0", lw * 0.7);
    } else if (id === "item_smoke") {
      ell(ctx, x, y + s * 0.06, s * 0.27, s * 0.27, "#5b6478", lw); rr(ctx, x - s * 0.07, y - s * 0.32, s * 0.14, s * 0.14, s * 0.03); fs(ctx, "#ffcf5a", lw); ctx.beginPath(); ctx.arc(x + s * 0.14, y - s * 0.3, s * 0.1, Math.PI, 0); ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke(); [[-0.26, -0.18, 0.11], [0.26, -0.12, 0.09]].forEach(function (q) { ell(ctx, x + q[0] * s, y + q[1] * s, q[2] * s, q[2] * s, "rgba(240,244,255,.9)", lw * 0.6); });
    } else if (id === "item_bait") {
      ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x - s * 0.3, y + s * 0.28); ctx.lineTo(x + s * 0.3, y - s * 0.28); ctx.lineWidth = s * 0.17; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = s * 0.09; ctx.strokeStyle = "#fff"; ctx.stroke(); ell(ctx, x, y, s * 0.26, s * 0.22, "#c9704f", lw); ell(ctx, x - s * 0.08, y - s * 0.07, s * 0.08, s * 0.05, "rgba(255,255,255,.5)");
    } else {                                 // 휴대 엄폐막
      [-1, 1].forEach(function (q) { ctx.beginPath(); ctx.moveTo(x + q * s * 0.3, y - s * 0.24); ctx.lineTo(x + q * s * 0.34, y + s * 0.36); ctx.lineWidth = s * 0.08; ctx.strokeStyle = INK; ctx.stroke(); });
      rr(ctx, x - s * 0.36, y - s * 0.28, s * 0.72, s * 0.48, s * 0.06); fs(ctx, "#5fa8a0", lw); [-0.16, 0.02].forEach(function (q) { ctx.fillStyle = "#ffcf5a"; ctx.beginPath(); ctx.moveTo(x + q * s, y + s * 0.18); ctx.lineTo(x + (q + 0.1) * s, y + s * 0.18); ctx.lineTo(x + (q + 0.24) * s, y - s * 0.26); ctx.lineTo(x + (q + 0.14) * s, y - s * 0.26); ctx.closePath(); ctx.fill(); });
    }
  }
  // 목록에 넣는 작은 그림 (DOM). 그림 파일이 늦게 와도 다시 그려요
  function icon(id, px, who) {
    px = px || 44; var cv = document.createElement("canvas"); cv.width = cv.height = px * 2; cv.className = "gi"; cv.style.width = cv.style.height = px + "px";
    function paint() { var c = cv.getContext("2d"); if (!c) return; c.clearRect(0, 0, px * 2, px * 2); if (who) { c.save(); c.beginPath(); c.arc(px, px, px - 2, 0, 7); c.fillStyle = "#ffe0b0"; c.fill(); c.clip(); portrait(c, who, px, px * 2 * 0.98, px * 1.9, 1); c.restore(); c.beginPath(); c.arc(px, px, px - 2, 0, 7); c.lineWidth = 4; c.strokeStyle = "#7a4a2a"; c.stroke(); } else (/^gear_/.test(id) ? gear : /^ing_/.test(id) ? ing : item)(c, id, px, px, px * 1.8); }
    paint(); var id2 = who ? "face_" + who + "_normal" : id;
    GB.assets.when(id2, paint); if (!who && GB.spr && GB.spr.whenArms && GB.spr.armKind[id]) GB.spr.whenArms(paint);
    return cv;
  }
  // 사람 얼굴: face_<이름>_normal 그림이 있으면 그 그림, 없으면 코드로 그린 상반신 (x 가운데, y 아래, s 크기)
  function portrait(ctx, k, x, y, s, t, mood) {
    var im = GB.assets.load("face_" + k + "_" + (mood || "normal")); if (!im.ok && mood) im = GB.assets.load("face_" + k + "_normal");
    if (im.ok) { GB.sart.cover(ctx, im.img, x - s / 2, y - s, s, s); return; }
    hero(ctx, k, x, y + s * 0.52, s * 1.5, t || 1, { vx: 0, vy: 1, bare: true });
  }

  function unit(ctx, u, x, y, s, t, o) {
    o = o || {};
    ctx.save();
    if (o.alpha != null) ctx.globalAlpha = o.alpha;
    ell(ctx, x, y - s * 0.01, s * 0.3, s * 0.1, "rgba(0,0,0,.32)");
    var w = u.side ? null : u.wpn !== undefined ? u.wpn : GB.crew ? GB.crew.weaponOf(u.key) : null, rec;
    if (GB.spr && GB.spr.battle(ctx, u, x, y, s, t, Object.assign({ weapon: w, out: o.bare ? null : GB.wear.unit(u) }, o))) { ctx.restore(); return; }      // 3D로 빚은 움직임 그림
    rec = GB.assets.load(u.id);
    if (rec.ok) GB.assets.draw(ctx, u.id, x, y, s * 0.95, s * 1.05, { anchor: "bottom", fit: true, showId: false, flip: o.vx < 0 });
    else if (u.side) (MON[u.key] || MON.rat)(ctx, x, y, s, t, o);
    else hero(ctx, u.key, x, y, s, t, Object.assign({ weapon: w }, o));
    if (o.flash > 0) { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = o.flash * 0.6; ell(ctx, x, y - s * 0.35, s * 0.3, s * 0.35, "#fff"); }
    ctx.restore();
  }

  function cover(ctx, c, x, y, s) {          // x,y = 칸 가운데
    var lw = Math.max(2, s * 0.035), by = y + s * 0.42;
    ell(ctx, x, by - s * 0.02, s * 0.42, s * 0.1, "rgba(0,0,0,.3)");
    if (GB.assets.load(c.id).ok) { GB.assets.draw(ctx, c.id, x, by, s * 0.92, s * (c.kind === "full" ? 1.2 : 0.85), { anchor: "bottom", fit: true, showId: false }); return; }
    if (/^cover_rock|crystal/.test(c.id)) { rock(ctx, c, x, by, s, lw); return; }
    if (c.id === "item_cover_kit") { item(ctx, c.id, x, by - s * 0.36, s * 0.95); return; }
    if (c.kind === "full") {                 // 큰 배관
      rr(ctx, x - s * 0.3, by - s * 1.08, s * 0.6, s * 1.06, s * 0.08); fs(ctx, "#c07a4a", lw);
      rr(ctx, x - s * 0.22, by - s * 1.02, s * 0.12, s * 0.94, s * 0.05); fs(ctx, "rgba(255,226,190,.55)");
      [0.98, 0.22].forEach(function (k) { rr(ctx, x - s * 0.37, by - s * k - s * 0.08, s * 0.74, s * 0.16, s * 0.05); fs(ctx, "#8f5636", lw); });
      ell(ctx, x + s * 0.06, by - s * 0.58, s * 0.14, s * 0.14, "#e9e2d0", lw * 0.8); ctx.beginPath(); ctx.moveTo(x + s * 0.06, by - s * 0.58); ctx.lineTo(x + s * 0.13, by - s * 0.65); ctx.lineWidth = lw * 0.7; ctx.strokeStyle = "#d9425a"; ctx.stroke();
    } else {                                 // 상자
      rr(ctx, x - s * 0.34, by - s * 0.6, s * 0.68, s * 0.58, s * 0.06); fs(ctx, "#a98a5c", lw);
      rr(ctx, x - s * 0.34, by - s * 0.6, s * 0.68, s * 0.16, s * 0.05); fs(ctx, "#cdac77", lw);
      ctx.beginPath(); ctx.moveTo(x - s * 0.27, by - s * 0.38); ctx.lineTo(x + s * 0.27, by - s * 0.08); ctx.moveTo(x + s * 0.27, by - s * 0.38); ctx.lineTo(x - s * 0.27, by - s * 0.08); ctx.lineWidth = s * 0.05; ctx.strokeStyle = "#7d6440"; ctx.stroke();
      if (c.hp < 30) { ctx.beginPath(); ctx.moveTo(x - s * 0.1, by - s * 0.58); ctx.lineTo(x, by - s * 0.4); ctx.lineTo(x - s * 0.06, by - s * 0.25); ctx.lineTo(x + s * 0.06, by - s * 0.06); ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke(); }
    }
  }

  function rock(ctx, c, x, by, s, lw) {       // 큰 바위 · 작은 바위 · 광물 결정
    if (c.id === "cover_crystal") {
      [[-0.2, 0.42, -0.25, "#b79cff"], [0.2, 0.46, 0.22, "#8fe0ff"], [0, 0.66, 0, "#d9c6ff"]].forEach(function (q) { ctx.save(); ctx.translate(x + q[0] * s, by - s * 0.03); ctx.rotate(q[2]); ctx.beginPath(); ctx.moveTo(-s * 0.12, 0); ctx.lineTo(-s * 0.13, -q[1] * s * 0.7); ctx.lineTo(0, -q[1] * s); ctx.lineTo(s * 0.13, -q[1] * s * 0.7); ctx.lineTo(s * 0.12, 0); ctx.closePath(); fs(ctx, q[3], lw); ctx.beginPath(); ctx.moveTo(-s * 0.04, -s * 0.05); ctx.lineTo(-s * 0.05, -q[1] * s * 0.65); ctx.lineWidth = s * 0.03; ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.stroke(); ctx.restore(); });
    } else {
      var h = c.kind === "full" ? 1.05 : 0.56, col = c.kind === "full" ? "#8b8296" : "#a3978f";
      ctx.beginPath(); ctx.moveTo(x - s * 0.4, by - s * 0.02); ctx.lineTo(x - s * 0.36, by - h * s * 0.55); ctx.lineTo(x - s * 0.16, by - h * s * 0.95); ctx.lineTo(x + s * 0.14, by - h * s); ctx.lineTo(x + s * 0.36, by - h * s * 0.6); ctx.lineTo(x + s * 0.4, by - s * 0.02); ctx.closePath(); fs(ctx, col, lw);
      ctx.beginPath(); ctx.moveTo(x - s * 0.3, by - h * s * 0.55); ctx.lineTo(x - s * 0.13, by - h * s * 0.88); ctx.lineTo(x + s * 0.12, by - h * s * 0.92); ctx.lineTo(x - s * 0.02, by - h * s * 0.55); ctx.closePath(); ctx.fillStyle = "rgba(255,255,255,.22)"; ctx.fill();
      [[0.14, 0.4, 0.08], [-0.16, 0.24, 0.06]].forEach(function (q) { ell(ctx, x + q[0] * s, by - q[1] * h * s, q[2] * s, q[2] * s * 0.7, "rgba(50,40,60,.35)"); });
    }
    if (c.hp && c.hp < 30) { ctx.beginPath(); ctx.moveTo(x - s * 0.1, by - s * 0.5); ctx.lineTo(x, by - s * 0.34); ctx.lineTo(x - s * 0.06, by - s * 0.22); ctx.lineTo(x + s * 0.06, by - s * 0.06); ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke(); }
  }

  // 엄폐 방패: 반쪽 / 꽉 찬
  function shield(ctx, x, y, r, full, color) {
    function p() { ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.85, y - r * 0.6); ctx.quadraticCurveTo(x + r * 0.85, y + r * 0.5, x, y + r); ctx.quadraticCurveTo(x - r * 0.85, y + r * 0.5, x - r * 0.85, y - r * 0.6); ctx.closePath(); }
    ctx.save(); p(); ctx.fillStyle = "rgba(12,16,40,.85)"; ctx.fill();
    ctx.save(); p(); ctx.clip(); ctx.fillStyle = color || "#8fdcff"; ctx.fillRect(full ? x - r : x - r, y - r, full ? r * 2 : r, r * 2); ctx.restore();
    p(); ctx.lineWidth = Math.max(1.5, r * 0.22); ctx.strokeStyle = "#fff"; ctx.stroke(); ctx.restore();
  }

  // 재료 자리 그림
  var ING = { ing_pipe_rat_meat: "#d9705f", ing_spore_mushroom: "#b06ad0", ing_rust_snail: "#b8683c", ing_pipe_moss: "#74c069", ing_nebula_honey: "#ffcf5a",
              ing_gravel_potato: "#c2a978", ing_mineral_salt: "#ece6f5", ing_lava_pepper: "#ff5a3a", ing_meteor_crab: "#ff8a6a", ing_crystal_fruit: "#7fe0c9", ing_star_rice: "#fff6dc", ing_ice_crystal: "#bfe9ff", ing_meat: "#cf6b5c", ing_oil: "#f2d36b", ing_float_egg: "#fff0a8", ing_tube_milk: "#f2f4ff" };
  function ing(ctx, id, x, y, s) {
    if (GB.assets.load(id).ok) { GB.assets.draw(ctx, id, x, y, s, s, { fit: true, showId: false }); return; }
    var lw = Math.max(1.5, s * 0.06), c = ING[id] || "#d9c35a";
    if (id === "ing_spore_mushroom") { rr(ctx, x - s * 0.12, y, s * 0.24, s * 0.32, s * 0.08); fs(ctx, "#fff1da", lw); ctx.beginPath(); ctx.arc(x, y + s * 0.04, s * 0.34, Math.PI, 0); ctx.closePath(); fs(ctx, c, lw); ell(ctx, x - s * 0.1, y - s * 0.12, s * 0.06, s * 0.05, "#f4d9ff"); }
    else if (id === "ing_pipe_moss") { [[-0.18, 0.08], [0.18, 0.08], [0, -0.1]].forEach(function (d) { ell(ctx, x + d[0] * s, y + d[1] * s, s * 0.2, s * 0.18, c, lw); }); }
    else if (id === "ing_mineral_salt" || id === "ing_ice_crystal" || id === "ing_crystal_fruit") { [[-0.14, 0.06, 0.2], [0.14, 0.08, 0.18], [0, -0.1, 0.24]].forEach(function (d) { ctx.save(); ctx.translate(x + d[0] * s, y + d[1] * s); ctx.rotate(0.78 + d[0]); rr(ctx, -d[2] * s / 1.4, -d[2] * s / 1.4, d[2] * s * 1.4, d[2] * s * 1.4, s * 0.04); fs(ctx, c, lw); ctx.restore(); }); }
    else if (id === "ing_lava_pepper") { ctx.beginPath(); ctx.moveTo(x - s * 0.2, y - s * 0.24); ctx.quadraticCurveTo(x + s * 0.2, y - s * 0.3, x + s * 0.12, y + s * 0.02); ctx.quadraticCurveTo(x + s * 0.06, y + s * 0.3, x - s * 0.26, y + s * 0.34); ctx.quadraticCurveTo(x - s * 0.1, y + s * 0.1, x - s * 0.2, y - s * 0.24); ctx.closePath(); fs(ctx, c, lw); ctx.beginPath(); ctx.moveTo(x - s * 0.02, y - s * 0.26); ctx.lineTo(x + s * 0.08, y - s * 0.4); ctx.lineWidth = s * 0.09; ctx.strokeStyle = "#57965b"; ctx.stroke(); }
    else if (id === "ing_rust_snail") { ell(ctx, x, y, s * 0.32, s * 0.3, c, lw); ctx.beginPath(); ctx.arc(x, y, s * 0.15, 0, 5); ctx.lineWidth = lw; ctx.strokeStyle = "#ffcf9a"; ctx.stroke(); }
    else if (id === "ing_pipe_rat_meat") { ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x + s * 0.1, y + s * 0.1); ctx.lineTo(x + s * 0.34, y + s * 0.32); ctx.lineWidth = s * 0.16; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = s * 0.08; ctx.strokeStyle = "#fff"; ctx.stroke(); ell(ctx, x - s * 0.06, y - s * 0.06, s * 0.3, s * 0.25, c, lw); ell(ctx, x - s * 0.12, y - s * 0.12, s * 0.09, s * 0.06, "rgba(255,255,255,.5)"); }
    else { ell(ctx, x, y, s * 0.3, s * 0.32, c, lw); ell(ctx, x - s * 0.1, y - s * 0.1, s * 0.07, s * 0.08, "rgba(255,255,255,.6)"); }
  }

  // 차례 막대의 동그란 작은 얼굴 (우리 편·몬스터). 그림이 없으면 null
  function badge(u, px) {
    var cv = document.createElement("canvas"), n = px * 2; cv.width = cv.height = n; cv.style.width = cv.style.height = px + "px";
    function paint() {
      var c = cv.getContext("2d"); if (!c) return false; c.clearRect(0, 0, n, n);
      if (u.side) return GB.spr.monFace(c, u.key, n / 2, n / 2, n / 2);
      var im = GB.assets.load("face_" + u.key + "_normal"); if (!im.ok) return false;
      c.save(); c.beginPath(); c.arc(n / 2, n / 2, n / 2, 0, 7); c.clip(); GB.sart.cover(c, im.img, 0, 0, n, n); c.restore(); return true;
    }
    if (!paint() && !u.side) GB.assets.when("face_" + u.key + "_normal", function () { if (cv.isConnected) paint(); });
    return u.side ? (GB.spr.ready(u.key, GB.spr.faceSet(u.key)) ? cv : null) : GB.assets.load("face_" + u.key + "_normal").bad ? null : cv;
  }
  return { badge: badge, gear: gear, item: item, icon: icon, portrait: portrait, unit: unit, cover: cover, shield: shield, ing: ing, INGCOL: ING };
})();
