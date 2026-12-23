/* 장면 그림 — 그림 파일이 없을 때 코드로 그리는 배경과 장소 (시작 화면·낮 화면)
   모든 그림은 갈색 외곽선 + 따뜻한 색. 좌표는 장소의 바닥 가운데(x, y), 너비 s 기준 */
GB.sart = (function () {
  var INK = "#4a2c1a";
  function rr(c, x, y, w, h, r) { GB.assets.roundRect(c, x, y, w, h, r); }
  function fs(c, fill, lw, ink) { if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.lineWidth = lw; c.strokeStyle = ink || INK; c.lineJoin = "round"; c.stroke(); } }
  function box(c, x, y, w, h, r, fill, lw, ink) { rr(c, x, y, w, h, r); fs(c, fill, lw, ink); }
  function ell(c, x, y, a, b, fill, lw, ink) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, a), Math.max(0.1, b), 0, 0, Math.PI * 2); fs(c, fill, lw, ink); }
  function line(c, pts, w, col) { c.beginPath(); pts.forEach(function (p, i) { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.lineWidth = w; c.strokeStyle = col || INK; c.lineCap = "round"; c.lineJoin = "round"; c.stroke(); }
  function grad(c, x0, y0, x1, y1, a) { var g = c.createLinearGradient(x0, y0, x1, y1); a.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }
  function glow(c, x, y, r, col, a) { var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, "rgba(" + col + "," + a + ")"); g.addColorStop(1, "rgba(" + col + ",0)"); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }

  // 별이 보이는 둥근 창
  function porthole(c, x, y, r, t, planet) {
    ell(c, x, y, r * 1.16, r * 1.16, "#8a5b38", Math.max(2, r * 0.05));
    ell(c, x, y, r, r, grad(c, x, y - r, x, y + r, [[0, "#121a45"], [1, "#2d4f93"]]), Math.max(2, r * 0.05));
    c.save(); c.beginPath(); c.arc(x, y, r * 0.97, 0, 7); c.clip();
    for (var i = 0; i < 26; i++) {
      var a = i * 2.4, d = Math.sqrt((i + 0.5) / 26) * r, tw = 0.55 + 0.45 * Math.sin((t || 0) * 1.6 + i * 2);
      c.fillStyle = "rgba(255,250,225," + tw.toFixed(2) + ")"; c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * (i % 6 ? 0.013 : 0.026) + 0.4, 0, 7); c.fill();
    }
    if (planet) {
      var px = x + r * 0.36, py = y + r * 0.22, pr = r * 0.36;
      ell(c, px, py, pr, pr, grad(c, px - pr, py - pr, px + pr, py + pr, [[0, "#ffe3b0"], [0.6, "#f2a878"], [1, "#b9686a"]]));
      c.save(); c.translate(px, py); c.rotate(-0.35); c.beginPath(); c.ellipse(0, 0, pr * 1.6, pr * 0.34, 0, 0.12, Math.PI - 0.12); c.lineWidth = pr * 0.15; c.strokeStyle = "rgba(255,236,200,.9)"; c.stroke(); c.restore();
    }
    c.restore();
    c.beginPath(); c.arc(x, y, r * 0.86, Math.PI * 1.1, Math.PI * 1.4); c.lineWidth = r * 0.06; c.strokeStyle = "rgba(255,255,255,.4)"; c.lineCap = "round"; c.stroke();
    for (i = 0; i < 8; i++) ell(c, x + Math.cos(i * Math.PI / 4 + 0.39) * r * 1.08, y + Math.sin(i * Math.PI / 4 + 0.39) * r * 1.08, r * 0.035, r * 0.035, "#e2b981");
  }
  function lamp(c, x, y0, y, s, on) {
    line(c, [[x, y0], [x, y]], Math.max(1.5, s * 0.06));
    if (on !== false) glow(c, x, y + s * 0.4, s * 2.6, "255,214,130", 0.42);
    c.beginPath(); c.moveTo(x - s * 0.16, y); c.lineTo(x + s * 0.16, y); c.lineTo(x + s * 0.42, y + s * 0.42); c.lineTo(x - s * 0.42, y + s * 0.42); c.closePath(); fs(c, "#6d4630", Math.max(1.5, s * 0.07));
    c.beginPath(); c.arc(x, y + s * 0.42, s * 0.24, 0, Math.PI); c.closePath(); fs(c, "#fff0b8", Math.max(1.2, s * 0.05));
  }


  // 그림을 네모에 꽉 차게 (넘치는 쪽은 잘림)
  function cover(c, img, x, y, w, h) { var k = Math.max(w / img.width, h / img.height), iw = w / k, ih = h / k; c.drawImage(img, (img.width - iw) / 2, (img.height - ih) / 2, iw, ih, x, y, w, h); }
  // 게임 이름 (두꺼운 외곽선)
  function logo(c, name, sub, x, y, s) {
    c.save(); c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.font = GB.font(s, 400, true);
    [["#4a2410", 0.26], ["#d9583f", 0.1]].forEach(function (k) { c.lineWidth = s * k[1]; c.strokeStyle = k[0]; c.strokeText(name, x, y); }); c.fillStyle = "#ffe3a8"; c.fillText(name, x, y);
    if (sub) { var q = Math.max(15, s * 0.32); c.font = GB.font(q, 400, true); c.lineWidth = q * 0.34; c.strokeStyle = "#4a2410"; c.strokeText(sub, x, y + s * 0.5 + q); c.fillStyle = "#fff"; c.fillText(sub, x, y + s * 0.5 + q); }
    c.restore();
  }

  /* 정거장 복도: 뒷벽 + 바닥. o.floor = 바닥이 시작하는 높이(0~1), o.night, o.windows=[[x비율,y비율,r비율(폭 기준),행성]] */
  function corridor(c, x, y, w, h, t, o) {
    o = o || {}; var n = o.night, fy = y + h * (o.floor || 0.72), u = Math.min(w, h);
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    c.fillStyle = n ? grad(c, 0, y, 0, fy, [[0, "#2b2a4d"], [1, "#54456a"]]) : grad(c, 0, y, 0, fy, [[0, "#d9c39b"], [1, "#efdcb6"]]); c.fillRect(x, y, w, h);
    var step = u * 0.34, seam = n ? "rgba(20,16,45,.38)" : "rgba(130,90,55,.28)";
    for (var i = Math.ceil(-w / 2 / step); i * step < w / 2; i++) line(c, [[x + w / 2 + (i + 0.5) * step, y], [x + w / 2 + (i + 0.5) * step, fy]], Math.max(1.5, u * 0.005), seam);
    // 천장 배관
    [[0.0, 0.05, n ? "#6b4a55" : "#b77b4d"], [0.058, 0.03, n ? "#4f6480" : "#7fa3a0"]].forEach(function (p) {
      c.fillStyle = p[2]; c.fillRect(x, y + u * p[0], w, u * p[1]); c.fillStyle = "rgba(255,255,255,.2)"; c.fillRect(x, y + u * (p[0] + p[1] * 0.2), w, u * p[1] * 0.18);
      line(c, [[x, y + u * (p[0] + p[1])], [x + w, y + u * (p[0] + p[1])]], Math.max(1.5, u * 0.006), n ? "#231a38" : INK);
    });
    (o.windows || []).forEach(function (q) { porthole(c, x + w * q[0], y + h * q[1], u * q[2], t, q[3]); });
    // 걸레받이 + 바닥
    c.fillStyle = n ? "#3a2d4c" : "#a8774a"; c.fillRect(x, fy - u * 0.045, w, u * 0.045);
    line(c, [[x, fy - u * 0.045], [x + w, fy - u * 0.045]], Math.max(1.5, u * 0.005), n ? "#231a38" : INK);
    c.fillStyle = n ? grad(c, 0, fy, 0, y + h, [[0, "#4a3d5c"], [1, "#2a2440"]]) : grad(c, 0, fy, 0, y + h, [[0, "#c39a6c"], [1, "#a27a52"]]); c.fillRect(x, fy, w, h);
    line(c, [[x, fy], [x + w, fy]], Math.max(2, u * 0.007), n ? "#231a38" : INK);
    var fh = y + h - fy;
    for (i = -9; i <= 9; i++) line(c, [[x + w / 2 + i * w * 0.09, fy], [x + w / 2 + i * w * 0.09 * (1 + fh / u * 2.2), y + h]], Math.max(1, u * 0.004), n ? "rgba(20,16,45,.45)" : "rgba(90,55,30,.28)");
    [0.28, 0.66].forEach(function (k) { line(c, [[x, fy + fh * k], [x + w, fy + fh * k]], Math.max(1, u * 0.004), n ? "rgba(20,16,45,.45)" : "rgba(90,55,30,.28)"); });
    c.restore();
  }

  function awning(c, x, y, w, h, a, b, lw) {          // 줄무늬 차양 (x 가운데, y 위)
    var n = 7, cw = w / n, tw = w * 0.9;
    for (var i = 0; i < n; i++) {
      var x0 = x - w / 2 + i * cw, t0 = x - tw / 2 + i * tw / n;
      c.beginPath(); c.moveTo(t0, y); c.lineTo(t0 + tw / n, y); c.lineTo(x0 + cw, y + h * 0.72); c.arc(x0 + cw / 2, y + h * 0.72, cw / 2, 0, Math.PI); c.closePath(); fs(c, i % 2 ? b : a, lw);
    }
  }
  function steam(c, x, y, s, t) {
    for (var i = 0; i < 3; i++) { var p = ((t || 0) * 0.35 + i / 3) % 1; c.save(); c.globalAlpha *= 0.5 * Math.sin(p * Math.PI); ell(c, x + Math.sin(p * 5 + i * 2) * s * 0.12, y - p * s, s * (0.12 + p * 0.16), s * (0.1 + p * 0.12), "#fff"); c.restore(); }
  }
  function shadow(c, x, y, s) { ell(c, x, y, s * 0.56, s * 0.055, "rgba(30,15,10,.28)"); }

  var PLACE = {
    // 우리 가게: 따뜻한 창 + 노렌 + 다찌
    home: function (c, x, y, s, t) {
      var lw = Math.max(2, s * 0.011), H = s * 0.74;
      shadow(c, x, y, s); glow(c, x, y - s * 0.3, s * 0.75, "255,196,110", 0.4);
      box(c, x - s * 0.47, y - H, s * 0.94, H, s * 0.025, "#8b5a38", lw);
      box(c, x - s * 0.41, y - H * 0.8, s * 0.82, H * 0.54, s * 0.02, grad(c, 0, y - H * 0.8, 0, y - H * 0.26, [[0, "#ffe9b0"], [1, "#ffc878"]]), lw);
      line(c, [[x - s * 0.39, y - H * 0.56], [x + s * 0.39, y - H * 0.56]], s * 0.018, "#9a6740");
      [[-0.33, "#7fb0a6"], [-0.27, "#e08a63"], [-0.21, "#f4efe0"], [0.2, "#f4efe0"], [0.26, "#8a9cc4"], [0.32, "#e0b15e"]].forEach(function (b, i) { box(c, x + b[0] * s - s * 0.022, y - H * 0.56 - s * (i % 2 ? 0.075 : 0.06), s * 0.044, s * (i % 2 ? 0.068 : 0.053), s * 0.01, b[1], lw * 0.7); });
      // 냄비와 김
      steam(c, x + s * 0.2, y - H * 0.42, s * 0.2, t); box(c, x + s * 0.13, y - H * 0.39, s * 0.15, s * 0.09, s * 0.02, "#a9b4bd", lw * 0.8); line(c, [[x + s * 0.12, y - H * 0.39], [x + s * 0.29, y - H * 0.39]], s * 0.02, "#6a727c");
      // 노렌
      for (var i = 0; i < 4; i++) { var nx = x - s * 0.27 + i * s * 0.135, sw = Math.sin((t || 0) * 1.3 + i * 0.7) * s * 0.008; c.beginPath(); c.moveTo(nx, y - H * 0.8); c.lineTo(nx + s * 0.13, y - H * 0.8); c.lineTo(nx + s * 0.13 + sw, y - H * 0.63); c.lineTo(nx + sw, y - H * 0.63); c.closePath(); fs(c, "#d9583f", lw * 0.8); ell(c, nx + s * 0.065 + sw / 2, y - H * 0.715, s * 0.025, s * 0.025, "#fff0d0"); }
      // 다찌와 의자
      box(c, x - s * 0.5, y - H * 0.31, s, s * 0.055, s * 0.015, "#e2a866", lw);
      box(c, x - s * 0.46, y - H * 0.31 + s * 0.055, s * 0.92, H * 0.31 - s * 0.055, 0, "#a86c42", lw);
      for (i = 1; i < 8; i++) line(c, [[x - s * 0.46 + i * s * 0.115, y - H * 0.31 + s * 0.07], [x - s * 0.46 + i * s * 0.115, y - s * 0.012]], lw * 0.7, "rgba(74,44,26,.5)");
      [-0.3, 0, 0.3].forEach(function (d) { var sx = x + d * s; line(c, [[sx - s * 0.04, y + s * 0.035], [sx - s * 0.025, y - s * 0.11]], s * 0.014); line(c, [[sx + s * 0.04, y + s * 0.035], [sx + s * 0.025, y - s * 0.11]], s * 0.014); ell(c, sx, y - s * 0.12, s * 0.065, s * 0.024, "#d9583f", lw); });
      // 차양, 등
      awning(c, x, y - H - s * 0.02, s * 1.04, s * 0.15, "#e9724c", "#fff1d8", lw);
      [-1, 1].forEach(function (d) { var lx = x + d * s * 0.5, ly = y - H * 0.66; glow(c, lx, ly, s * 0.2, "255,190,100", 0.5); line(c, [[lx, ly - s * 0.13], [lx, ly - s * 0.07]], lw); ell(c, lx, ly, s * 0.048, s * 0.065, "#ffd98a", lw); line(c, [[lx - s * 0.03, ly - s * 0.055], [lx + s * 0.03, ly - s * 0.055]], s * 0.016); line(c, [[lx - s * 0.03, ly + s * 0.055], [lx + s * 0.03, ly + s * 0.055]], s * 0.016); });
    },
    // 시장: 초록 차양 가판대
    market: function (c, x, y, s, t) {
      var lw = Math.max(2, s * 0.013), H = s * 0.72; shadow(c, x, y, s);
      [-1, 1].forEach(function (d) { box(c, x + d * s * 0.4 - s * 0.02, y - H, s * 0.04, H, 0, "#9a6740", lw); });
      box(c, x - s * 0.38, y - H * 0.94, s * 0.76, H * 0.6, 0, "#6f8f78", lw);
      line(c, [[x - s * 0.36, y - H * 0.6], [x + s * 0.36, y - H * 0.6]], s * 0.02, "#d2a06a");
      [["#f3e9d2", -0.27], ["#ffd36b", -0.13], ["#bfe3f2", 0.01], ["#f3e9d2", 0.15], ["#ffb35c", 0.28]].forEach(function (b, i) { box(c, x + b[1] * s - s * 0.045, y - H * 0.6 - s * 0.115, s * 0.09, s * 0.105, s * 0.02, b[0], lw * 0.8); box(c, x + b[1] * s - s * 0.03, y - H * 0.6 - s * 0.135, s * 0.06, s * 0.025, s * 0.006, "#a86c42", lw * 0.6); });
      [[-0.3, ["#fff8e6", "#f6ecd0"]], [0, ["#ff9a6b", "#ffc05a"]], [0.3, ["#a9dcf5", "#d9f1ff"]]].forEach(function (b) {
        for (var i = 0; i < 7; i++) ell(c, x + b[0] * s + ((i % 4) - 1.5) * s * 0.06 + (i > 3 ? s * 0.03 : 0), y - s * (i > 3 ? 0.335 : 0.285), s * 0.038, s * 0.038, b[1][i % 2], lw * 0.8);
        box(c, x + b[0] * s - s * 0.145, y - s * 0.27, s * 0.29, s * 0.13, s * 0.012, "#d2a06a", lw); line(c, [[x + b[0] * s - s * 0.13, y - s * 0.205], [x + b[0] * s + s * 0.13, y - s * 0.205]], lw * 0.7);
      });
      box(c, x - s * 0.45, y - s * 0.145, s * 0.9, s * 0.145, 0, "#8b5a38", lw);
      awning(c, x, y - H - s * 0.05, s * 1.02, s * 0.19, "#4f9d78", "#fff1d8", lw);
    },
    // 배관구역: 둥근 문
    hatch: function (c, x, y, s, t) {
      var lw = Math.max(2, s * 0.013), r = s * 0.34, cy = y - r * 1.12; shadow(c, x, y, s * 0.9);
      line(c, [[x - s * 0.47, y - s * 0.02], [x - s * 0.47, y - s * 0.78], [x - s * 0.2, y - s * 0.78]], s * 0.105, INK); line(c, [[x - s * 0.47, y - s * 0.02], [x - s * 0.47, y - s * 0.78], [x - s * 0.2, y - s * 0.78]], s * 0.08, "#c07a4a");
      line(c, [[x + s * 0.45, y - s * 0.02], [x + s * 0.45, y - s * 0.62]], s * 0.085, INK); line(c, [[x + s * 0.45, y - s * 0.02], [x + s * 0.45, y - s * 0.62]], s * 0.06, "#6fa39b");
      steam(c, x + s * 0.45, y - s * 0.62, s * 0.22, t);
      box(c, x - r * 1.22, y - r * 2.4, r * 2.44, r * 2.4, r * 0.4, "#77869a", lw);
      ell(c, x, cy, r * 1.06, r * 1.06, "#c9d2da", lw); ell(c, x, cy, r * 0.86, r * 0.86, "#1d2333", lw);
      c.save(); c.beginPath(); c.arc(x, cy, r * 0.84, 0, 7); c.clip(); glow(c, x, cy + r * 0.5, r * 1.1, "110,230,180", 0.42);
      [0.62, 0.38].forEach(function (k) { ell(c, x, cy, r * k, r * k, null, lw * 0.8, "rgba(130,220,200,.35)"); });
      [[-0.3, -0.05], [0.28, 0.12]].forEach(function (e, i) { var bl = Math.sin((t || 0) * 0.9 + i * 2) > 0.94 ? 0.12 : 1; [-1, 1].forEach(function (d) { ell(c, x + r * e[0] + d * r * 0.085, cy + r * e[1], r * 0.052, r * 0.07 * bl, "#ffe37a"); }); });
      c.restore();
      for (var i = 0; i < 8; i++) ell(c, x + Math.cos(i * Math.PI / 4 + 0.39) * r * 0.96, cy + Math.sin(i * Math.PI / 4 + 0.39) * r * 0.96, r * 0.05, r * 0.05, "#77869a", lw * 0.6);
      for (i = 0; i < 6; i++) { c.beginPath(); var bx = x - r * 1.22 + i * r * 0.407; c.moveTo(bx + r * 0.08, y - r * 0.13); c.lineTo(bx + r * 0.3, y - r * 0.13); c.lineTo(bx + r * 0.22, y); c.lineTo(bx, y); c.closePath(); c.fillStyle = i % 2 ? "#3a3340" : "#ffcf5a"; c.fill(); }
    },
    // 물약: 작업대
    potion: function (c, x, y, s, t) {
      var lw = Math.max(2, s * 0.013), H = s * 0.74; shadow(c, x, y, s * 0.95);
      box(c, x - s * 0.43, y - H, s * 0.86, H, s * 0.02, "#75648f", lw); box(c, x - s * 0.36, y - H * 0.86, s * 0.72, H * 0.5, s * 0.015, "#4c3f68", lw);
      line(c, [[x - s * 0.34, y - H * 0.58], [x + s * 0.34, y - H * 0.58]], s * 0.018, "#d2a06a");
      [["#7fe0a0", -0.25], ["#ffcf5a", -0.09], ["#8fd9ff", 0.08], ["#ff8fa3", 0.24]].forEach(function (b, i) { var bx = x + b[1] * s, by = y - H * 0.58 - s * 0.05; box(c, bx - s * 0.014, by - s * 0.075, s * 0.028, s * 0.05, 0, "#e9f2f7", lw * 0.7); ell(c, bx, by, s * 0.042, s * 0.042, b[0], lw * 0.8); ell(c, bx - s * 0.013, by - s * 0.014, s * 0.01, s * 0.012, "rgba(255,255,255,.8)"); });
      box(c, x - s * 0.47, y - s * 0.27, s * 0.94, s * 0.05, s * 0.012, "#e2a866", lw); box(c, x - s * 0.41, y - s * 0.22, s * 0.82, s * 0.22, 0, "#a86c42", lw); line(c, [[x, y - s * 0.21], [x, y - s * 0.01]], lw);
      ell(c, x - s * 0.05, y - s * 0.02 - s * 0.09, s * 0.012, s * 0.012, "#ffd98a", lw * 0.6); ell(c, x + s * 0.05, y - s * 0.11, s * 0.012, s * 0.012, "#ffd98a", lw * 0.6);
      glow(c, x, y - s * 0.38, s * 0.25, "120,240,170", 0.4); steam(c, x, y - s * 0.42, s * 0.2, t); c.beginPath(); c.arc(x, y - s * 0.37, s * 0.115, -0.25, Math.PI + 0.25); c.closePath(); fs(c, "#3a4152", lw); ell(c, x, y - s * 0.4, s * 0.115, s * 0.03, "#86efb0", lw);
      box(c, x - s * 0.46, y - H - s * 0.05, s * 0.92, s * 0.07, s * 0.015, "#9a6740", lw);
    },
  };
  // 그림 파일이 있으면 그것을(바닥 가운데 맞춤), 없으면 코드 그림
  var ID = { home: "place_home", market: "place_market", hatch: "place_pipes", potion: "place_potion" };
  function place(c, kind, x, y, s, t) {
    if (GB.assets.load(ID[kind]).ok) { GB.assets.draw(c, ID[kind], x, y, s, s, { anchor: "bottom", fit: true, showId: false }); return; }
    PLACE[kind](c, x, y, s, t);
  }

  /* ── 정거장 배치도: 위에서 비스듬히 본 방들. 방마다 (x, y, w, h) 네모, 뒷벽 + 바닥 ── */
  function clipBox(c, r, k, f) { c.save(); rr(c, r.x, r.y, r.w, r.h, k); c.clip(); f(); c.restore(); }
  function tiles(c, r, fy, u, col) { for (var X = r.x + r.w / 2 % u; X < r.x + r.w; X += u) line(c, [[X, fy], [X, r.y + r.h]], 1.2, col); for (var Y = fy + u * 0.8; Y < r.y + r.h; Y += u * 0.8) line(c, [[r.x, Y], [r.x + r.w, Y]], 1.2, col); }
  function roomBase(c, r, wh, wall, floor, tile, seam) {
    c.fillStyle = wall; c.fillRect(r.x, r.y, r.w, wh); c.fillStyle = "rgba(255,255,255,.14)"; c.fillRect(r.x, r.y, r.w, wh * 0.16);
    c.fillStyle = floor; c.fillRect(r.x, r.y + wh, r.w, r.h - wh);
    tiles(c, r, r.y + wh, tile, seam);
    c.fillStyle = "rgba(50,25,15,.2)"; c.fillRect(r.x, r.y + wh, r.w, wh * 0.13); line(c, [[r.x, r.y + wh], [r.x + r.w, r.y + wh]], 2.5);
  }
  function plant(c, x, y, s) { box(c, x - s * 0.22, y - s * 0.4, s * 0.44, s * 0.4, s * 0.06, "#cf7a4d", 2); [-0.9, -0.45, 0, 0.45, 0.9].forEach(function (a) { c.save(); c.translate(x, y - s * 0.38); c.rotate(a); ell(c, 0, -s * 0.34, s * 0.12, s * 0.36, a % 0.9 ? "#6fae6b" : "#57965b", 1.8); c.restore(); }); }
  function stool(c, x, y, s) { line(c, [[x - s * 0.28, y], [x - s * 0.2, y - s * 0.5]], s * 0.12); line(c, [[x + s * 0.28, y], [x + s * 0.2, y - s * 0.5]], s * 0.12); ell(c, x, y - s * 0.55, s * 0.42, s * 0.2, "#d9583f", 2); }
  function table(c, x, y, s) { ell(c, x, y, s * 0.36, s * 0.1, "rgba(30,15,10,.25)"); box(c, x - s * 0.07, y - s * 0.5, s * 0.14, s * 0.5, 2, "#7d5236", 2); ell(c, x, y - s * 0.55, s * 0.62, s * 0.28, "#f0c48a", 2.2); }
  function crate(c, x, y, s, col) { box(c, x - s / 2, y - s * 0.78, s, s * 0.78, 3, col || "#cf9c62", 2.2); box(c, x - s / 2, y - s * 0.98, s, s * 0.3, 3, "#e6bd84", 2.2); line(c, [[x - s * 0.36, y - s * 0.34], [x + s * 0.36, y - s * 0.34]], 1.8); }
  function drum(c, x, y, s, col) { box(c, x - s * 0.36, y - s, s * 0.72, s, s * 0.12, col, 2.2); line(c, [[x - s * 0.36, y - s * 0.62], [x + s * 0.36, y - s * 0.62]], 1.8); line(c, [[x - s * 0.36, y - s * 0.3], [x + s * 0.36, y - s * 0.3]], 1.8); ell(c, x, y - s, s * 0.36, s * 0.13, "#fff1d8", 2); }
  // 지나가는 꼬마들
  function folk(c, x, y, s, skin, coat, t, kind) {
    y += Math.sin((t || 0) * 4 + x) * s * 0.02; ell(c, x, y, s * 0.26, s * 0.08, "rgba(30,15,10,.28)");
    ell(c, x - s * 0.1, y - s * 0.03, s * 0.08, s * 0.05, INK); ell(c, x + s * 0.1, y - s * 0.03, s * 0.08, s * 0.05, INK);
    box(c, x - s * 0.19, y - s * 0.42, s * 0.38, s * 0.38, s * 0.12, coat, 2.2); 
    if (kind === "rock") box(c, x - s * 0.27, y - s * 0.92, s * 0.54, s * 0.52, s * 0.13, skin, 2.2); else ell(c, x, y - s * 0.66, s * 0.28, s * 0.27, skin, 2.2);
    if (kind === "glow") { ell(c, x - s * 0.13, y - s * 1.02, s * 0.05, s * 0.05, "#fff2b0", 1.6); ell(c, x + s * 0.13, y - s * 1.02, s * 0.05, s * 0.05, "#fff2b0", 1.6); }
    if (!kind) { c.save(); c.beginPath(); c.ellipse(x, y - s * 0.66, s * 0.28, s * 0.27, 0, 0, 7); c.clip(); ell(c, x, y - s * 0.88, s * 0.34, s * 0.18, "#6b4430"); c.restore(); }
    [-1, 1].forEach(function (d) { ell(c, x + d * s * 0.1, y - s * 0.62, s * 0.03, s * 0.045, INK); });
  }
  // 우리 우주선: 그릇 모양 꼬마 배달선 (바닥 가운데 x, y, 너비 s)
  function ship(c, x, y, s, t, fly) {
    var lw = Math.max(2, s * 0.022), b = Math.sin((t || 0) * 1.8) * s * 0.012; ell(c, x, y, s * 0.42, s * 0.09, "rgba(20,12,20,.38)"); if (!fly) { [-0.27, 0, 0.27].forEach(function (d) { line(c, [[x + d * s * 0.8, y - s * 0.2], [x + d * s, y - s * 0.01]], s * 0.06, INK); line(c, [[x + d * s * 0.8, y - s * 0.2], [x + d * s, y - s * 0.02]], s * 0.032, "#aeb9c6"); ell(c, x + d * s, y - s * 0.005, s * 0.055, s * 0.022, "#aeb9c6", lw * 0.7); }); }
    y += b - s * 0.02;
    [-1, 1].forEach(function (d) { c.beginPath(); c.moveTo(x + d * s * 0.4, y - s * 0.36); c.lineTo(x + d * s * 0.58, y - s * 0.24); c.lineTo(x + d * s * 0.52, y - s * 0.16); c.lineTo(x + d * s * 0.32, y - s * 0.2); c.closePath(); fs(c, "#ffcf5a", lw); });
    c.beginPath(); c.arc(x, y - s * 0.44, s * 0.27, Math.PI, 0); c.closePath(); fs(c, "rgba(170,225,245,.92)", lw); c.beginPath(); c.arc(x, y - s * 0.44, s * 0.2, Math.PI * 1.12, Math.PI * 1.42); c.lineWidth = s * 0.028; c.strokeStyle = "rgba(255,255,255,.9)"; c.stroke();
    ell(c, x, y - s * 0.73, s * 0.035, s * 0.035, "#ff7a5c", lw * 0.8);
    c.beginPath(); c.moveTo(x - s * 0.46, y - s * 0.44); c.bezierCurveTo(x - s * 0.42, y - s * 0.1, x - s * 0.18, y - s * 0.1, x, y - s * 0.1); c.bezierCurveTo(x + s * 0.18, y - s * 0.1, x + s * 0.42, y - s * 0.1, x + s * 0.46, y - s * 0.44); c.closePath(); fs(c, grad(c, 0, y - s * 0.44, 0, y - s * 0.1, [[0, "#ef6f4d"], [1, "#c9452f"]]), lw);
    box(c, x - s * 0.49, y - s * 0.49, s * 0.98, s * 0.085, s * 0.04, "#fff4dc", lw);
    c.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? s * 0.035 : s * 0.08; c.lineTo(x + Math.cos(a) * r, y - s * 0.27 + Math.sin(a) * r); } c.closePath(); fs(c, "#ffe08a", lw * 0.7);
    [-0.24, 0.24].forEach(function (d) { ell(c, x + d * s, y - s * 0.3, s * 0.055, s * 0.055, "#bfe9ff", lw * 0.8); });
  }
  function space(c, x, y, w, h, t) {
    c.fillStyle = grad(c, 0, y, 0, y + h, [[0, "#0e1334"], [1, "#25305f"]]); c.fillRect(x, y, w, h);
    for (var i = 0; i < 90; i++) { var sx = x + ((i * 97.13) % 101) / 101 * w, sy = y + ((i * 57.7) % 103) / 103 * h; c.fillStyle = "rgba(255,248,220," + (0.45 + 0.4 * Math.sin((t || 0) * 1.5 + i)).toFixed(2) + ")"; c.beginPath(); c.arc(sx, sy, i % 9 ? 1.1 : 2.1, 0, 7); c.fill(); }
  }

  var ROOM = {
    home: function (c, r, t) {
      var wh = Math.min(r.h * 0.36, r.w * 0.26), x = r.x, y = r.y, w = r.w, h = r.h, u = Math.min(w / 3.6, h / 2.1);
      roomBase(c, r, wh, "#e9b87a", "#c98d58", u * 0.42, "rgba(90,50,25,.28)");
      line(c, [[x + w * 0.05, y + wh * 0.5], [x + w * 0.4, y + wh * 0.5]], 5, "#8b5a38");
      ["#7fb0a6", "#f4efe0", "#e08a63", "#f4efe0", "#8a9cc4"].forEach(function (k, i) { box(c, x + w * (0.07 + i * 0.066), y + wh * 0.5 - wh * 0.25, w * 0.042, wh * 0.24, 3, k, 1.8); });
      porthole(c, x + w * 0.84, y + wh * 0.46, wh * 0.33, t, true);
      for (var i = 0; i < 4; i++) { var nx = x + w * 0.47 + i * w * 0.062; box(c, nx, y + 2, w * 0.058, wh * 0.44, 2, "#d9583f", 1.8); ell(c, nx + w * 0.029, y + wh * 0.24, w * 0.011, w * 0.011, "#fff0d0"); }
      // 화구와 냄비
      box(c, x + w * 0.05, y + wh - u * 0.1, w * 0.2, u * 0.42, 4, "#9aa7b4", 2.4); box(c, x + w * 0.05, y + wh - u * 0.18, w * 0.2, u * 0.16, 4, "#d8dfe6", 2.4); box(c, x + w * 0.09, y + wh - u * 0.38, w * 0.11, u * 0.24, 4, "#6d7a88", 2.2); steam(c, x + w * 0.145, y + wh - u * 0.4, u * 0.4, t);
      box(c, x + w * 0.27, y + wh - u * 0.1, w * 0.2, u * 0.42, 4, "#a86c42", 2.4); box(c, x + w * 0.27, y + wh - u * 0.18, w * 0.2, u * 0.16, 4, "#f0c48a", 2.4); ell(c, x + w * 0.37, y + wh - u * 0.12, u * 0.14, u * 0.07, "#fff8e6", 1.8);
      var fh = h - wh, tall = h > w * 0.95, dy = y + wh + fh * (tall ? 0.2 : 0.42), i2;
      if (tall) { u = w / 3.4; ell(c, x + w * 0.5, y + wh + fh * 0.6, w * 0.4, fh * 0.17, "#d98a5c", 2.4); ell(c, x + w * 0.5, y + wh + fh * 0.6, w * 0.34, fh * 0.14, null, 2.5, "#ffe0b0"); }
      // 다찌
      box(c, x + w * 0.05, dy, w * (tall ? 0.66 : 0.46), u * 0.32, 4, "#a86c42", 2.4); box(c, x + w * 0.04, dy - u * 0.14, w * (tall ? 0.68 : 0.48), u * 0.2, 5, "#ffd094", 2.4);
      for (i2 = 0; i2 < (tall ? 3 : 2); i2++) ell(c, x + w * (0.13 + i2 * 0.2), dy - u * 0.05, u * 0.12, u * 0.055, "#fff8e6", 1.8);
      for (i2 = 0; i2 < 4; i2++) stool(c, x + w * (tall ? 0.13 + i2 * 0.165 : 0.1 + i2 * 0.12), dy + u * 0.62, u * 0.36);
      if (tall) {
        [[0.3, 0.6], [0.7, 0.64]].forEach(function (q) { var tx = x + w * q[0], ty = y + wh + fh * q[1]; stool(c, tx - u * 0.5, ty + u * 0.03, u * 0.36); stool(c, tx + u * 0.5, ty + u * 0.03, u * 0.36); table(c, tx, ty, u * 0.72); ell(c, tx, ty - u * 0.42, u * 0.13, u * 0.06, "#fff8e6", 1.8); });
        plant(c, x + w * 0.09, y + h * 0.94, u * 0.62); plant(c, x + w * 0.91, y + h * 0.94, u * 0.62);
      } else { table(c, x + w * 0.76, y + wh + fh * 0.36, u * 0.6); ell(c, x + w * 0.76, y + wh + fh * 0.36 - u * 0.35, u * 0.12, u * 0.05, "#fff8e6", 1.8); stool(c, x + w * 0.63, y + wh + fh * 0.42, u * 0.34); stool(c, x + w * 0.89, y + wh + fh * 0.42, u * 0.34); }
      glow(c, x + w * 0.5, y + h * 0.45, w * 0.5, "255,205,120", 0.25);
    },
    market: function (c, r, t) {
      var wh = Math.min(r.h * 0.33, r.w * 0.34), x = r.x, y = r.y, w = r.w, h = r.h, u = Math.min(w, h);
      roomBase(c, r, wh, "#9cc3a4", "#d9c08d", u * 0.17, "rgba(110,80,40,.25)");
      for (var i = 0; i < 9; i++) { c.beginPath(); var fx = x + w * (i + 0.5) / 9; c.moveTo(fx - w * 0.04, y + 4); c.lineTo(fx + w * 0.04, y + 4); c.lineTo(fx, y + 4 + wh * 0.26); c.closePath(); fs(c, ["#e9724c", "#ffcf5a", "#fff1d8"][i % 3], 1.6); }
      var wide = w > h * 1.35, s = wide ? Math.min(w * 0.42, h * 0.72) : Math.min(w * 0.76, h * 0.78);
      if (wide) { PLACE.market(c, x + w * 0.27, y + h * 0.74, s, t); PLACE.market(c, x + w * 0.74, y + h * 0.74, s, t); } else PLACE.market(c, x + w * 0.46, y + h * 0.71, s, t);
      crate(c, x + w * 0.9, y + h * 0.66, u * 0.17); crate(c, x + w * 0.9, y + h * 0.8, u * 0.17, "#b98a5a");
    },
    potion: function (c, r, t) {
      var wh = Math.min(r.h * 0.33, r.w * 0.34), x = r.x, y = r.y, w = r.w, h = r.h, u = Math.min(w, h), wide = w > h * 1.35;
      roomBase(c, r, wh, "#8f7bb0", "#a896bd", u * 0.17, "rgba(50,35,80,.25)");
      PLACE.potion(c, x + w * (wide ? 0.3 : 0.44), y + h * 0.71, wide ? Math.min(w * 0.42, h * 0.74) : Math.min(w * 0.68, h * 0.74), t);
      plant(c, x + w * 0.88, y + h * 0.72, u * 0.24);
      if (wide) { box(c, x + w * 0.6, y + wh * 0.3, w * 0.2, h * 0.5, 4, "#7d5236", 2.4); [0, 1, 2].forEach(function (k) { ["#e08a63", "#7fb0a6", "#ffcf5a", "#8a9cc4"].forEach(function (q, i) { box(c, x + w * (0.614 + i * 0.043), y + wh * 0.3 + h * (0.03 + k * 0.155), w * 0.036, h * 0.11, 2, q, 1.6); }); }); }
    },
    // 도킹 스테이션: 열린 쪽(open: up | right)으로 우주가 보이고 우주선이 대기
    dock: function (c, r, t) {
      var x = r.x, y = r.y, w = r.w, h = r.h, up = r.open !== "right", sp = up ? h * 0.4 : w * 0.3, u = Math.min(w / 1.6, h);
      space(c, x, y, w, h, t);
      var px = up ? x + w * 0.83 : x + w * 0.9, py = up ? y + h * 0.17 : y + h * 0.2, pr = u * 0.12; ell(c, px, py, pr, pr, grad(c, px - pr, py - pr, px + pr, py + pr, [[0, "#ffe3b0"], [1, "#c0706c"]]));
      var f = up ? { x: x, y: y + sp, w: w, h: h - sp } : { x: x, y: y, w: w - sp, h: h };
      c.fillStyle = "#8a97a8"; c.fillRect(f.x, f.y, f.w, f.h); tiles(c, f, f.y, u * 0.2, "rgba(30,40,60,.28)");
      // 위험 줄무늬 + 에너지 막
      var n = Math.ceil((up ? w : h) / (u * 0.09)), bw = u * 0.055;
      for (var i = 0; i < n; i++) { c.fillStyle = i % 2 ? "#3a3340" : "#ffcf5a"; if (up) c.fillRect(x + i * u * 0.09, f.y, u * 0.09, bw); else c.fillRect(x + f.w - bw, y + i * u * 0.09, bw, u * 0.09); }
      if (up) line(c, [[x, f.y], [x + w, f.y]], 2.5); else line(c, [[x + f.w, y], [x + f.w, y + h]], 2.5);
      c.save(); c.globalAlpha = 0.5 + 0.2 * Math.sin((t || 0) * 2); c.fillStyle = up ? grad(c, 0, f.y - u * 0.22, 0, f.y, [[0, "rgba(120,220,255,0)"], [1, "rgba(120,220,255,.75)"]]) : grad(c, x + f.w, 0, x + f.w + u * 0.22, 0, [[0, "rgba(120,220,255,.75)"], [1, "rgba(120,220,255,0)"]]); if (up) c.fillRect(x, f.y - u * 0.22, w, u * 0.22); else c.fillRect(x + f.w, y, u * 0.22, h); c.restore();
      // 착륙판
      var cx = up ? x + w * 0.5 : x + f.w * 0.52, cy = up ? y + h * 0.64 : y + h * 0.56, s = up ? Math.min(w * 0.4, h * 0.72) : Math.min(f.w * 0.74, h * 0.5);
      if (!up) { cx = x + f.w * 0.5; cy = y + h * 0.55; }
      if (!up) for (i = 0; i < 4; i++) { var ax = cx + s * 0.05, ay = y + h * (0.70 + i * 0.045); c.save(); c.globalAlpha = 0.85; line(c, [[x + f.w * 0.36, ay], [x + f.w * 0.5, ay + h * 0.02], [x + f.w * 0.64, ay]], 5, i % 2 ? '#ffcf5a' : '#e9eef4'); c.restore(); }
      ell(c, cx, cy, s * 0.72, s * 0.24, "#6d7a8c", 2.5); ell(c, cx, cy, s * 0.6, s * 0.19, null, 4, "#ffcf5a");
      [0, 1, 2, 3, 4, 5].forEach(function (k) { var a = k * Math.PI / 3 + 0.3, on = Math.sin((t || 0) * 3 + k) > 0; ell(c, cx + Math.cos(a) * s * 0.67, cy + Math.sin(a) * s * 0.215, s * 0.022, s * 0.018, on ? "#aef5c4" : "#5a8f74", 1.4); });
      ship(c, cx, cy + s * 0.05, s, t);
      if (up) { drum(c, x + w * 0.08, y + h * 0.72, u * 0.17, "#e9724c"); drum(c, x + w * 0.155, y + h * 0.8, u * 0.17, "#5fa8a0"); crate(c, x + w * 0.9, y + h * 0.74, u * 0.19); crate(c, x + w * 0.84, y + h * 0.86, u * 0.17, "#b98a5a"); }
      else { drum(c, x + w * 0.09, y + h * 0.2, u * 0.13, "#e9724c"); drum(c, x + w * 0.19, y + h * 0.17, u * 0.13, "#5fa8a0"); crate(c, x + w * 0.56, y + h * 0.19, u * 0.14, "#b98a5a"); crate(c, x + w * 0.4, y + h * 0.16, u * 0.13); crate(c, x + w * 0.09, y + h * 0.76, u * 0.14); crate(c, x + w * 0.1, y + h * 0.87, u * 0.15, "#b98a5a"); }
    },
  };
  function room(c, kind, r, t) { clipBox(c, r, 10, function () { var im = GB.assets.load("room_" + kind); if (im.ok) cover(c, im.img, r.x, r.y, r.w, r.h); else ROOM[kind](c, r, t); }); rr(c, r.x, r.y, r.w, r.h, 10); fs(c, null, 4); }

  /* 방 자리 계산: 화면 크기에 맞춰 (세로: 도킹이 맨 위, 가로: 도킹이 오른쪽) */
  function plan(x, y, w, h) {
    var g = Math.min(w, h) * 0.026, R, halls, doors;
    if (w < h * 1.05) {
      var iw = w - g * 2, ih = h - g * 2, a = ih * 0.285, b = ih * 0.285, k = ih * 0.125, v = iw * 0.13, x0 = x + g, y1 = y + g + a, y2 = y1 + g + b, rw = (iw - v) / 2;
      R = { dock: { x: x0, y: y + g, w: iw, h: a, open: "up" }, market: { x: x0, y: y1 + g, w: rw, h: b }, potion: { x: x0 + rw + v, y: y1 + g, w: rw, h: b }, home: { x: x0, y: y2 + k, w: iw, h: y + h - g - y2 - k } };
      halls = [{ x: x0 + rw, y: y1, w: v, h: b + g + k * 0.5 }, { x: x0, y: y2, w: iw, h: k }];
      doors = [[x0 + rw + v / 2, y1, v * 0.62, 0], [x0 + rw * 0.72, y2, rw * 0.3, 0], [x0 + rw + v + rw * 0.28, y2, rw * 0.3, 0], [x0 + iw * 0.6, y2 + k, iw * 0.13, 0]];
    } else {
      var iw2 = w - g * 2, ih2 = h - g * 2, hw = iw2 * 0.345, kw = iw2 * 0.085, dw = iw2 * 0.31, vh = ih2 * 0.12, mw = iw2 - hw - kw - dw - g, X = x + g, Y = y + g, mh = (ih2 - vh) / 2;
      R = { home: { x: X, y: Y, w: hw, h: ih2 }, market: { x: X + hw + kw, y: Y, w: mw, h: mh }, potion: { x: X + hw + kw, y: Y + mh + vh, w: mw, h: mh }, dock: { x: X + iw2 - dw, y: Y, w: dw, h: ih2, open: "right" } };
      halls = [{ x: X + hw, y: Y, w: kw, h: ih2 }, { x: X + hw + kw * 0.5, y: Y + mh, w: kw * 0.5 + mw + g, h: vh }];
      doors = [[X + hw, Y + ih2 * 0.5, vh * 0.8, 1], [X + hw + kw, Y + mh * 0.72, vh * 0.7, 1], [X + hw + kw, Y + mh + vh + mh * 0.72, vh * 0.7, 1], [X + iw2 - dw, Y + mh + vh / 2, vh * 0.8, 1]];
    }
    return { rooms: R, halls: halls, doors: doors, g: g, hull: { x: x, y: y, w: w, h: h }, tall: w < h * 1.05 };
  }
  function station(c, p, t, o) {
    o = o || {}; var H = p.hull, R = p.rooms;
    c.save(); c.shadowColor = "rgba(5,5,25,.6)"; c.shadowBlur = 24; rr(c, H.x, H.y, H.w, H.h, 26); c.fillStyle = "#c3b7a6"; c.fill(); c.restore();
    rr(c, H.x, H.y, H.w, H.h, 26); fs(c, grad(c, 0, H.y, 0, H.y + H.h, [[0, "#d6cbb9"], [1, "#a99a86"]]), 4);
    // 십자 복도
    p.halls.forEach(function (q) { c.fillStyle = "#f0e0c0"; c.fillRect(q.x - 2, q.y - 2, q.w + 4, q.h + 4); tiles(c, q, q.y, 26, "rgba(120,85,50,.22)"); });
    p.halls.forEach(function (q, z) { var vert = q.h > q.w, n = Math.floor((vert ? q.h : q.w) / 34); for (var i = 0; i < n; i++) { var on = Math.sin((t || 0) * 2.4 - i * 0.8) > 0.2; ell(c, vert ? q.x + q.w / 2 : q.x + (i + 0.5) * q.w / n, vert ? q.y + (i + 0.5) * q.h / n : q.y + q.h * 0.84, 4.5, 3.2, on ? "#ffb347" : "#d9b27a", 1.4); } });
    ["dock", "market", "potion", "home"].forEach(function (k) { room(c, k, R[k], t); if (o.dim && o.dim[k]) { rr(c, R[k].x, R[k].y, R[k].w, R[k].h, 10); c.fillStyle = "rgba(60,50,75,.42)"; c.fill(); } });
    // 문: 벽이 열린 자리와 발매트
    p.doors.forEach(function (d) { var L = d[2], th = 13; if (d[3]) box(c, d[0] - th / 2, d[1] - L / 2, th, L, 4, "#ffd38a", 2.6); else box(c, d[0] - L / 2, d[1] - th / 2, L, th, 4, "#ffd38a", 2.6); });
    if (o.hot) { var q = R[o.hot]; rr(c, q.x, q.y, q.w, q.h, 10); c.save(); c.shadowColor = "#ffb347"; c.shadowBlur = 22; fs(c, null, 7, "#ff9f3d"); c.restore(); }
  }
  return { cover: cover, logo: logo, plan: plan, station: station, space: space, ship: ship, folk: folk, plant: plant, corridor: corridor, place: place, porthole: porthole, lamp: lamp, steam: steam, glow: glow, ID: ID, line: line, box: box, ell: ell, grad: grad, INK: INK };
})();
