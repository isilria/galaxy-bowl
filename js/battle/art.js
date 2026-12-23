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
  };
  function hero(ctx, k, x, y, s, t, o) {
    var c = HERO[k] || HERO.owner, lw = Math.max(2, s * 0.04), big = k === "rock" ? 1.12 : 1, vx = o.vx, vy = o.vy;
    var hr = s * 0.235 * big, hy = y - s * 0.56 * big, bob = o.sleep ? 0 : Math.sin(t * 3 + x) * s * 0.008;
    hy += bob;
    // 발
    ell(ctx, x - s * 0.1, y - s * 0.03, s * 0.075, s * 0.05, INK); ell(ctx, x + s * 0.1, y - s * 0.03, s * 0.075, s * 0.05, INK);
    // 무기 (보는 쪽)
    var wx = x + (vx || 0.75) * s * 0.27, wy = y - s * 0.24;
    if (k === "owner" || k === "nari") {
      ctx.save(); ctx.translate(wx, wy); ctx.rotate(vx < 0 ? -0.5 : 0.5);
      if (k === "nari") { ell(ctx, 0, 0, s * 0.13, s * 0.05, "#dfe6f2", lw * 0.7); }
      ctx.lineCap = "round"; ctx.lineWidth = s * 0.075; ctx.strokeStyle = k === "owner" ? "rgba(255,170,90,.45)" : "rgba(120,240,220,.45)"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s * 0.3); ctx.stroke();
      ctx.lineWidth = s * 0.03; ctx.strokeStyle = "#fffbe8"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s * 0.3); ctx.stroke(); ctx.restore();
    }
    if (k === "ciel") { rr(ctx, wx - s * 0.07, wy - s * 0.04, s * 0.16, s * 0.07, s * 0.02); fs(ctx, "#bfe9ff", lw * 0.7); }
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
  };

  function unit(ctx, u, x, y, s, t, o) {
    o = o || {};
    ctx.save();
    if (o.alpha != null) ctx.globalAlpha = o.alpha;
    ell(ctx, x, y - s * 0.01, s * 0.3, s * 0.1, "rgba(0,0,0,.32)");
    var rec = GB.assets.load(u.id);
    if (rec.ok) GB.assets.draw(ctx, u.id, x, y, s * 0.95, s * 1.05, { anchor: "bottom", fit: true, showId: false, flip: o.vx < 0 });
    else if (u.side) MON[u.key](ctx, x, y, s, t, o);
    else hero(ctx, u.key, x, y, s, t, o);
    if (o.flash > 0) { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = o.flash * 0.6; ell(ctx, x, y - s * 0.35, s * 0.3, s * 0.35, "#fff"); }
    ctx.restore();
  }

  function cover(ctx, c, x, y, s) {          // x,y = 칸 가운데
    var lw = Math.max(2, s * 0.035), by = y + s * 0.42;
    ell(ctx, x, by - s * 0.02, s * 0.42, s * 0.1, "rgba(0,0,0,.3)");
    if (GB.assets.load(c.id).ok) { GB.assets.draw(ctx, c.id, x, by, s * 0.92, s * (c.kind === "full" ? 1.2 : 0.85), { anchor: "bottom", fit: true, showId: false }); return; }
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

  // 엄폐 방패: 반쪽 / 꽉 찬
  function shield(ctx, x, y, r, full, color) {
    function p() { ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.85, y - r * 0.6); ctx.quadraticCurveTo(x + r * 0.85, y + r * 0.5, x, y + r); ctx.quadraticCurveTo(x - r * 0.85, y + r * 0.5, x - r * 0.85, y - r * 0.6); ctx.closePath(); }
    ctx.save(); p(); ctx.fillStyle = "rgba(12,16,40,.85)"; ctx.fill();
    ctx.save(); p(); ctx.clip(); ctx.fillStyle = color || "#8fdcff"; ctx.fillRect(full ? x - r : x - r, y - r, full ? r * 2 : r, r * 2); ctx.restore();
    p(); ctx.lineWidth = Math.max(1.5, r * 0.22); ctx.strokeStyle = "#fff"; ctx.stroke(); ctx.restore();
  }

  // 재료 자리 그림
  var ING = { ing_pipe_rat_meat: "#d9705f", ing_spore_mushroom: "#b06ad0", ing_rust_snail: "#b8683c", ing_pipe_moss: "#74c069", ing_nebula_honey: "#ffcf5a" };
  function ing(ctx, id, x, y, s) {
    if (GB.assets.load(id).ok) { GB.assets.draw(ctx, id, x, y, s, s, { fit: true, showId: false }); return; }
    var lw = Math.max(1.5, s * 0.06), c = ING[id] || "#d9c35a";
    if (id === "ing_spore_mushroom") { rr(ctx, x - s * 0.12, y, s * 0.24, s * 0.32, s * 0.08); fs(ctx, "#fff1da", lw); ctx.beginPath(); ctx.arc(x, y + s * 0.04, s * 0.34, Math.PI, 0); ctx.closePath(); fs(ctx, c, lw); ell(ctx, x - s * 0.1, y - s * 0.12, s * 0.06, s * 0.05, "#f4d9ff"); }
    else if (id === "ing_pipe_moss") { [[-0.18, 0.08], [0.18, 0.08], [0, -0.1]].forEach(function (d) { ell(ctx, x + d[0] * s, y + d[1] * s, s * 0.2, s * 0.18, c, lw); }); }
    else if (id === "ing_rust_snail") { ell(ctx, x, y, s * 0.32, s * 0.3, c, lw); ctx.beginPath(); ctx.arc(x, y, s * 0.15, 0, 5); ctx.lineWidth = lw; ctx.strokeStyle = "#ffcf9a"; ctx.stroke(); }
    else if (id === "ing_pipe_rat_meat") { ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x + s * 0.1, y + s * 0.1); ctx.lineTo(x + s * 0.34, y + s * 0.32); ctx.lineWidth = s * 0.16; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = s * 0.08; ctx.strokeStyle = "#fff"; ctx.stroke(); ell(ctx, x - s * 0.06, y - s * 0.06, s * 0.3, s * 0.25, c, lw); ell(ctx, x - s * 0.12, y - s * 0.12, s * 0.09, s * 0.06, "rgba(255,255,255,.5)"); }
    else { ell(ctx, x, y, s * 0.3, s * 0.32, c, lw); ell(ctx, x - s * 0.1, y - s * 0.1, s * 0.07, s * 0.08, "rgba(255,255,255,.6)"); }
  }

  return { unit: unit, cover: cover, shield: shield, ing: ing, INGCOL: ING };
})();
