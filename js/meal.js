/* 먹는 자리: 손님 앞의 요리와 다 먹은 그릇, 닷지에서 주방을 보고 먹는 뒷모습
   - 요리는 메뉴 그림 그대로 상 위에 놓고, 먹는 만큼 두 번 줄어들어요(베어 문 자국이나 떠 있던 것이 없어짐). 다 먹으면 빈 그릇이 남아 치울 때까지 있어요
   - 뒷모습 그림은 assets/spr/cus_*_k.webp, 표는 js/meal-art.js (galaxy-bowl-assets/meal3d/source/bar.py 가 찍고 pack_bar.py 가 모아요)
   - 그리는 차례와 자리는 js/scenes/shop.js 가 정하고, 여기는 무엇을 그릴지만 알아요 */
GB.meal = (function () {
  var INK = "#4a3426";
  // 베어 문 자리: [가로, 세로, 반지름] 모두 그림 너비·높이의 몇 배. 첫째 줄이 반쯤, 둘째 줄까지가 거의 다 먹었을 때
  var BITE = {
    dish_star_riceball: [[[0.7, 0.16, 0.17]], [[0.44, 0.06, 0.2], [0.84, 0.46, 0.15]]], dish_nebula_toast: [[[0.86, 0.16, 0.13]], [[0.63, 0.02, 0.15], [0.9, 0.42, 0.1]]],
    dish_zero_g_omelet: [[[0.72, 0.2, 0.12]], [[0.52, 0.04, 0.14], [0.8, 0.42, 0.08]]], dish_moon_jelly: [[[0.7, 0.3, 0.13], [0.48, 0.08, 0.12]], [[0.45, 0.3, 0.15]]],
    dish_crystal_tart: [[[0.84, 0.24, 0.17]], [[0.5, 0.1, 0.2], [0.2, 0.2, 0.14]]], dish_geode_bread: [[[0.86, 0.2, 0.18]], [[0.52, 0.06, 0.2], [0.9, 0.55, 0.14]]],
    dish_comet_dumpling: [[[0.86, 0.12, 0.26]], [[0.66, 0.28, 0.13], [0.36, 0.3, 0.09]]], dish_pebble_fry: [[[0.78, 0.06, 0.24]], [[0.4, 0.1, 0.32]]],
    dish_pipe_skewer: [[[0.86, 0.1, 0.2]], [[0.66, 0.32, 0.18]]], dish_salt_crab: [[[0.5, 0.06, 0.2]], [[0.84, 0.3, 0.16], [0.2, 0.3, 0.13]]], dish_cloud_candy: [[[0.8, 0.12, 0.2]], [[0.4, 0.05, 0.3]]],
    dish_honey_mushroom: [[[0.78, 0.2, 0.17]], [[0.5, 0.1, 0.2], [0.26, 0.36, 0.12]]],
    // 2장 요리 (자리는 우리가 어림한 것)
    dish_icefish_ferment: [[[0.7, 0.22, 0.16]], [[0.45, 0.18, 0.18], [0.25, 0.3, 0.12]]], dish_kelp_roll: [[[0.78, 0.2, 0.14]], [[0.5, 0.15, 0.16], [0.24, 0.4, 0.13]]],
    dish_shrimp_tempura: [[[0.72, 0.25, 0.14]], [[0.5, 0.2, 0.16], [0.32, 0.35, 0.12]]], dish_whale_aged: [[[0.7, 0.3, 0.16]], [[0.45, 0.2, 0.18], [0.3, 0.45, 0.12]]],
    dish_spore_sour: [[[0.7, 0.25, 0.16]], [[0.45, 0.2, 0.2]]], dish_acid_sweet_meat: [[[0.66, 0.25, 0.15]], [[0.45, 0.25, 0.18]]],
    dish_pollen_dumpling: [[[0.72, 0.2, 0.17]], [[0.45, 0.15, 0.18], [0.3, 0.42, 0.14]]], dish_queen_pickle: [[[0.55, 0.12, 0.14]], [[0.5, 0.3, 0.16]]],
    dish_whale_roast: [[[0.8, 0.2, 0.15]], [[0.55, 0.15, 0.2], [0.3, 0.3, 0.14]]], dish_queen_cake: [[[0.6, 0.12, 0.15]], [[0.45, 0.2, 0.18], [0.6, 0.45, 0.15]]]
  };
  // 위에서부터 없어지는 것 (떠 있는 달걀·국수, 꼬치 두 개 가운데 하나, 빙수 꼭대기)
  var CROP = { dish_float_friedrice: [0.47, 0.47], dish_gravity_noodle: [0.52, 0.52], dish_lava_stew: [0.1, 0.3], dish_nebula_ice: [0.16, 0.36], dish_salt_sherbet: [0.2, 0.38], dish_cloud_candy: [0, 0.52] };
  var TALL = { dish_float_friedrice: 1, dish_gravity_noodle: 1, dish_cloud_candy: 1, dish_nebula_ice: 1, dish_salt_sherbet: 1 }, BOWL = /friedrice|noodle|stew|soup|nebula_ice|sherbet|bibimbap/;
  var COLD = /nebula_ice|sherbet|moon_jelly|crystal_tart|cloud_candy|star_riceball|pebble_fry/;
  var cut = {};

  function kind(id) { return /^(dr|ck)_|free_ck/.test(id) ? "glass" : BOWL.test(id) ? "bowl" : "plate"; }
  // 먹은 만큼 덜어 낸 그림. n 0 그대로, 1 반쯤, 2 거의 다
  function eaten(id, n) {
    var A = GB.assets, r = A.load(id), sk = /^sk_|free_sk/.test(id), b = BITE[id], q = CROP[id] || (sk ? [0.5, 0.5] : null); if (!n || !r.ok || !b && !q) return null;
    var k = id + n; if (cut[k]) return cut[k];
    var im = r.img, z = Math.min(1, 220 / Math.max(im.width, im.height)), W = Math.round(im.width * z), H = Math.round(im.height * z), v = document.createElement("canvas"); v.width = W; v.height = H;
    var c = v.getContext("2d"); c.imageSmoothingQuality = "high"; c.drawImage(im, 0, 0, W, H);
    if (q && q[n - 1]) c.clearRect(0, 0, W, H * q[n - 1]);
    if (b) b.slice(0, n).forEach(function (L) { L.forEach(function (p) {      // 앞니 자국 셋이 이어진 모양
      [[-0.45, 0.12], [0, 0.28], [0.45, 0.12]].forEach(function (s) { var x = (p[0] + s[0] * p[2]) * W, y = p[1] * H + s[1] * p[2] * W, R = p[2] * W * 0.72; c.globalCompositeOperation = "destination-out"; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill(); });
    }); });
    return cut[k] = v;
  }

  function base(c, x, y, u, k) { c.fillStyle = "rgba(40,22,14,.28)"; c.beginPath(); c.ellipse(x + u * 0.012, y + u * 0.014, u * 0.17 * (k || 1), u * 0.075 * (k || 1), 0, 0, 7); c.fill(); }
  function steam(c, x, y, u, t, a) {
    c.save(); c.lineCap = "round"; c.strokeStyle = "#fff"; c.lineWidth = Math.max(1.4, u * 0.026);
    [-0.07, 0.06].forEach(function (dx, i) { var p = (t * 0.55 + i * 0.5) % 1, h = u * 0.13; c.globalAlpha = Math.sin(p * Math.PI) * 0.75 * a; c.beginPath(); for (var j = 0; j <= 6; j++) { var v = j / 6, X = x + dx * u + Math.sin(v * 5 + t * 3 + i * 2) * u * 0.018, Y = y - p * u * 0.12 - v * h; if (j) c.lineTo(X, Y); else c.moveTo(X, Y); } c.stroke(); });
    c.restore();
  }
  // 아직 메뉴 그림이 없는 요리 넷은 작게 그려요. n 은 덜어 낸 만큼 (0, 1, 2)
  var DRAW = {
    dish_moss_bibimbap: function (c, E, n) { crock(c, E); E(0, -0.075, 0.125, 0.046, "#fff6e2"); if (n < 2) E(-0.06, -0.085, 0.055, 0.026, "#7fb84e", 1); E(0.065, -0.08, 0.05, 0.024, "#e88b3f", 1); if (n < 1) { E(0, -0.1, 0.055, 0.03, "#ffffff", 1); E(0, -0.106, 0.026, 0.016, "#ffc13d"); } },
    dish_pebble_croquette: function (c, E, n) { E(0, 0, 0.185, 0.086, "#fffaf0", 1); E(0, 0.004, 0.125, 0.054, "#ece0cf"); [[0.005, -0.075], [-0.07, -0.025], [0.07, -0.02]].slice(n).forEach(function (q) { E(q[0], q[1], 0.062, 0.05, "#d8913f", 1); E(q[0] - 0.018, q[1] - 0.018, 0.022, 0.012, "#f3c274"); }); },
    dish_snail_butter: function (c, E, n) { E(0, 0, 0.185, 0.086, "#fffaf0", 1); E(0, 0.004, 0.13, 0.055, "#f6d77a"); [[-0.055, -0.045], [0.06, -0.03]].slice(n > 1 ? 1 : 0).forEach(function (q) { E(q[0], q[1], 0.06, 0.055, "#9a6b8f", 1); E(q[0] + 0.004, q[1] + 0.004, 0.035, 0.032, "#c795b8", 1); E(q[0] + 0.006, q[1] + 0.006, 0.012, 0.011, "#5d3a56"); }); if (n < 1) E(0.005, 0.02, 0.026, 0.015, "#fff3b8", 1); },
    dish_king_crab_steam: function (c, E, n) { E(0, 0, 0.2, 0.092, "#d9b98a", 1); E(0, 0.002, 0.16, 0.066, "#b98f5e"); (n > 1 ? [] : n ? [-1] : [-1, 1]).forEach(function (s) { E(s * 0.125, -0.05, 0.045, 0.034, "#e2553f", 1); E(s * 0.105, 0.012, 0.05, 0.018, "#e2553f", 1); }); E(0, -0.05, 0.1, 0.064, n > 1 ? "#f3b39c" : "#ef6a4c", 1); if (n < 2) { E(-0.03, -0.075, 0.03, 0.014, "#ff9f82"); E(-0.03, -0.04, 0.009, 0.011, "#3a1a16"); E(0.035, -0.04, 0.009, 0.011, "#3a1a16"); } }
  };
  function pen(c, x, y, u) { return function (X, Y, a, b, f, s) { c.beginPath(); c.ellipse(x + X * u, y + Y * u, a * u, b * u, 0, 0, 7); if (f) { c.fillStyle = f; c.fill(); } if (s) c.stroke(); }; }
  function crock(c, E) { E(0, -0.012, 0.155, 0.082, "#f3eadb", 1); E(0, -0.07, 0.15, 0.06, "#fffaf0", 1); }

  /* 상 위의 요리. (x, y) 그릇이 닿는 자리, u 칸 너비(px), k 0~1 먹은 만큼, t 시각 */
  function dish(c, id, x, y, u, k, t) {
    var r = GB.assets.load(id), g = kind(id), n = k > 0.68 ? 2 : k > 0.36 ? 1 : 0, im = eaten(id, n) || (r.ok ? r.img : null), w, h, top;
    if (k > 0.9 && g !== "glass" || r.bad && !DRAW[id]) { empty(c, g, x, y, u); return; }
    if (!im && !DRAW[id]) return;      // 그림이 오는 중
    c.save();
    if (im) {
      var F = GB.assets.load(id).img, s = Math.min(u * (g === "glass" ? 0.27 : /^sk_|free_sk/.test(id) ? 0.44 : 0.43) / F.width, u * (g === "glass" ? 0.3 : TALL[id] ? 0.44 : 0.33) / F.height), by = y + u * 0.085;
      w = F.width * s; h = F.height * s; top = by - h * (n ? 0.8 : 1); base(c, x, by - u * 0.045, u, Math.max(0.5, Math.min(1.1, w / u / 0.37))); c.imageSmoothingQuality = "high"; c.drawImage(im, x - w / 2, by - h, w, h);
    } else { c.strokeStyle = INK; c.lineWidth = Math.max(1, u * 0.018); base(c, x, y, u, 1.05); DRAW[id](c, pen(c, x, y, u), n); top = y - u * 0.12; }
    if (g !== "glass" && !COLD.test(id) && k < 0.5) steam(c, x, top + u * 0.06, u, t, 1 - k * 2);
    c.restore();
  }
  // 다 먹은 그릇
  function empty(c, g, x, y, u) {
    c.save(); base(c, x, y, u, g === "glass" ? 0.6 : 1.05); c.strokeStyle = INK; c.lineWidth = Math.max(1, u * 0.02); c.lineJoin = "round";
    var E = function (X, Y, a, b, f, s) { c.beginPath(); c.ellipse(X, Y, a * u, b * u, 0, 0, 7); if (f) { c.fillStyle = f; c.fill(); } if (s) c.stroke(); };
    if (g === "glass") {
      c.beginPath(); c.moveTo(x - u * 0.075, y - u * 0.19); c.lineTo(x - u * 0.06, y + u * 0.02); c.quadraticCurveTo(x, y + u * 0.055, x + u * 0.06, y + u * 0.02); c.lineTo(x + u * 0.075, y - u * 0.19); c.closePath(); c.fillStyle = "rgba(226,244,250,.72)"; c.fill(); c.stroke();
      E(x, y - u * 0.19, 0.075, 0.03, "rgba(255,255,255,.75)", 1); c.beginPath(); c.moveTo(x - u * 0.045, y - u * 0.13); c.lineTo(x - u * 0.036, y - u * 0.03); c.strokeStyle = "#fff"; c.stroke();
    } else if (g === "bowl") {
      c.beginPath(); c.moveTo(x - u * 0.15, y - u * 0.07); c.bezierCurveTo(x - u * 0.13, y + u * 0.085, x + u * 0.13, y + u * 0.085, x + u * 0.15, y - u * 0.07); c.closePath(); c.fillStyle = "#f3eadb"; c.fill(); c.stroke();
      E(x, y - u * 0.07, 0.15, 0.062, "#fffaf0", 1); E(x, y - u * 0.055, 0.115, 0.04, "#e2d2bd"); E(x + u * 0.03, y - u * 0.045, 0.045, 0.014, "#d99a5c");
    } else {
      E(x, y, 0.185, 0.086, "#fffaf0", 1); E(x, y + u * 0.004, 0.125, 0.054, "#ece0cf"); c.lineCap = "round"; c.strokeStyle = "#d58a4c"; c.lineWidth = Math.max(1, u * 0.018); c.beginPath(); c.moveTo(x - u * 0.06, y + u * 0.012); c.quadraticCurveTo(x, y - u * 0.02, x + u * 0.055, y + u * 0.01); c.stroke();
      [[-0.03, 0.028], [0.075, -0.014], [0.02, 0.022]].forEach(function (q) { E(x + q[0] * u, y + q[1] * u, 0.011, 0.008, "#a8713f"); });
    }
    c.restore();
  }

  // 먹기 시작하고 지난 초와 먹은 만큼 (시작 화면의 손님은 먹는 시간이 늘어나기도 해서 가장 길었던 값에서 재요)
  function gone(g) { g.eat0 = Math.max(g.eat0 || 0, g.timer); return g.eat0 - g.timer; }
  function part(g) { var e = gone(g); return g.eat0 ? Math.max(0, Math.min(1, e / g.eat0)) : 0; }

  /* 닷지 손님의 뒷모습 칸. 몸은 늘 주방을 보고, 기분은 고갯짓으로 보여 줘요
     - 맛있으면 별 말풍선 다음에 잠깐 옆을 보며 웃고 다시 먹어요. 맛없으면 돌아보며 찡그렸다가 고개를 떨궈요. 오래 기다리면 자꾸 돌아봐요 */
  function back(g, t, seed) {
    if (g.state === "eating") {
      var e = gone(g) - 1.7, m = g.yum && g.yum.k;
      if (GB.yum.sour(g)) return g.bubble || e < 0 ? "s_bk_normal" : e % 4.4 < 1.3 ? "s_bk_angry" : "s_bk_sour";
      if (g.wow > 0 || (m === "wow" || m === "yum") && e >= 0 && e < 1.1) return "s_bk_happy";
      return "e_bk_" + Math.floor(t * 5 + seed) % 6;
    }
    if (g.bubble && /★|♪|😊/.test(g.bubble.text)) return "s_bk_happy";
    if (g.state === "waiting" && g.patience < g.patienceMax * 0.3) return g.bubble || (t + seed) % 3.6 < 1.5 ? "s_bk_angry" : "s_bk_normal";
    return "s_bk_normal";
  }
  return { kind: kind, dish: dish, empty: empty, part: part, back: back, _eaten: eaten };
})();
