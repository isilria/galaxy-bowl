/* 크리스마스 장식: 직원 산타 모자와 가게 입간판 옆 트리 (진짜 날짜로 켜지고 꺼져요. 게임 속 날짜와는 상관없음)
   - 켜지는 날은 DAYS 한 곳 (한국 시간). 다시 켜려면 날짜를 더하기만 하면 돼요. 예: "2027-12-25"
   - 시험: 주소 끝에 ?xmas=1 이면 날짜와 상관없이 보이고, ?xmas=0 이면 안 보여요
   - 켜 둔 채 자정이 지나도 저절로 벗어요. 모자를 벗은 그림을 먼저 받아 두고 한 번에 바꿔요
   - 모자는 영업 그림(묶음 s), 얼굴(face_), 서 있는 지점장(chr_owner_stand)을 모자 쓴 그림으로 바꿔 끼우는 것. 원정·전투 그림은 그대로예요
   - 그림은 assets/xmas/, 표는 js/xmas-data.js. 만드는 법은 채널 파일 galaxy-bowl-assets/xmas3d/HANDOVER.md */
GB.xmas = (function () {
  var DAYS = ["2026-12-25"], V = 1, BIG = 1.08;                          // BIG 트리 크기
  var AT = { 1: [7.55, 6.72], 2: [8.45, 8.72], 3: [10.15, 9.72] };      // 가게마다 트리 자리 (가게 안 칸, 입간판 오른쪽. 앉은 손님과 요리를 안 가리는 곳)
  var D = GB.xmasData || null, q = /[?&]xmas=([01])/.exec(window.location.search), force = q ? q[1] === "1" : null, was = {}, bad = {}, pics = {}, glows = {}, shown = false, busy = false;
  function day() { return new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); }
  function due() { return !!D && (force != null ? force : DAYS.indexOf(day()) >= 0); }
  function on() { return shown; }

  // ── 모자: 그림 표와 주소 바꿔 끼우기 ──
  function wear(k, yes) { var W = GB.sprData.who[k]; if (!W || !D.who[k]) return; if (yes && !was[k]) { was[k] = W.s; W.s = D.who[k]; } else if (!yes && was[k]) { W.s = was[k]; delete was[k]; } }
  function spr(who, set) { return set === "s" && was[who] ? GB.config.assetDir + "xmas/" + who + "_s.webp?v=" + V : null; }      // js/sprites.js load 가 물어봐요
  function fail(who) { bad[who] = 1; wear(who, false); }                                                                             // 모자 그림이 안 오면 원래 그림으로
  function art(id) { return shown && /^(face_(owner|nari|rock|ciel|dodam|pebble|bandi)_|chr_owner_stand)/.test(id) ? "xmas/" + id : null; }            // js/assets.js load 가 물어봐요
  function set(yes) {
    shown = yes; Object.keys(D.who).forEach(function (k) { wear(k, yes && !bad[k]); });
    if (GB.spr) GB.spr.forget(Object.keys(D.who), "s"); GB.assets.forget(/^(face_(owner|nari|rock|ciel|dodam|pebble|bandi)_|chr_owner_stand)/); if (GB.stage) GB.stage.requestDraw();
  }
  // 날이 바뀌었나. 바꿔 낄 그림을 먼저 받고 나서 바꿔요 (빈자리가 안 보이게)
  function check() {
    var yes = due(); if (!D || busy || yes === shown) return; busy = true; var left = 0, dir = GB.config.assetDir, done = function () { if (!busy) return; busy = false; if (due() === yes) set(yes); }, one = function (src) { var im = new Image(); left++; im.onload = im.onerror = function () { if (--left === 0) done(); }; im.src = src; };
    Object.keys(D.who).forEach(function (k) { one(yes ? dir + "xmas/" + k + "_s.webp?v=" + V : dir + "spr/" + k + "_s.webp?v=" + GB.sprData.v); }); setTimeout(done, 8000);
  }
  if (due()) set(true);
  setInterval(check, 20000); document.addEventListener("visibilitychange", function () { if (!document.hidden) check(); });

  function pic(n) { var r = pics[n]; if (!r) { r = pics[n] = { ok: false, el: new Image() }; r.el.onload = function () { r.ok = true; if (GB.stage) GB.stage.requestDraw(); }; r.el.src = GB.config.assetDir + "xmas/" + n + ".webp?v=" + V; } return r; }
  // 직원 그림을 못 받아 자리 그림으로 나올 때도 모자를 얹어요. x 가운데, y 머리 끝, w 자리 그림 너비
  function cap(c, x, y, w) { if (!shown) return; var r = pic("cap"); if (!r.ok) return; var W = w * 1.12, H = W * r.el.height / r.el.width; c.imageSmoothingQuality = "high"; c.drawImage(r.el, x - W * 0.47, y - H * 0.80, W, H); }

  // ── 트리 ──
  function spot(n) { return shown && AT[n] || null; }
  function glow(col) {                     // 색마다 번지는 빛 한 장 (전구마다 새로 만들지 않게)
    var g = glows[col]; if (g) return g; g = glows[col] = document.createElement("canvas"); g.width = g.height = 64; var c = g.getContext("2d"), r = parseInt(col.slice(1), 16), s = (r >> 16) + "," + (r >> 8 & 255) + "," + (r & 255), a = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    a.addColorStop(0, "rgba(" + s + ",.95)"); a.addColorStop(0.28, "rgba(" + s + ",.5)"); a.addColorStop(1, "rgba(" + s + ",0)"); c.fillStyle = a; c.fillRect(0, 0, 64, 64); return g;
  }
  // 전구 하나의 밝기 0~1. 색깔끼리 세 박자로 번갈아 천천히 켜지고 꺼져요 (번쩍이지 않게)
  function lit(i, t) { var p = (t * 0.42 + (i % 3) / 3 + (i % 2) * 0.04) % 1, k = p < 0.5 ? 1 : p < 0.62 ? 1 - (p - 0.5) / 0.12 : p < 0.88 ? 0 : (p - 0.88) / 0.12; return 0.16 + 0.84 * k; }
  // x, y = 발밑, k = 1/100단위의 화면 크기 (방 가구와 같음)
  function tree(c, x, y, k, t) {
    k *= BIG;     var r = pic("tree"), T = D.tree; if (!r.ok) return; c.save(); c.fillStyle = "rgba(20,12,30,.30)"; c.beginPath(); c.ellipse(x, y - 2 * k, 82 * k, 38 * k, 0, 0, 7); c.fill();
    c.imageSmoothingQuality = "high"; c.drawImage(r.el, x + T.x * k, y + T.y * k, T.w / 2 * k, T.h / 2 * k); c.restore(); bulbs(c, x, y, k, t, 1);
  }
  function lights(c, x, y, k, t, a) { bulbs(c, x, y, k * BIG, t, a); }      // 심야에는 어두운 막을 씌운 뒤에 한 번 더 켜요
  function bulbs(c, x, y, k, t, a) {
    if (!pic("tree").ok) return; c.save(); c.globalCompositeOperation = "lighter"; var B = D.tree.bulbs, i, b, l, r;
    r = 62 * k * (1 + 0.05 * Math.sin(t * 1.7)); c.globalAlpha = 0.26 * a; c.drawImage(glow("#ffd84a"), x - r, y - 211 * k - r, r * 2, r * 2);      // 꼭대기 별
    for (i = 0; i < B.length; i++) { b = B[i]; l = lit(i, t); r = 15 * k * (0.75 + 0.25 * l); c.globalAlpha = 0.62 * l * a; c.drawImage(glow(b[2]), x + b[0] * k - r, y + b[1] * k - r, r * 2, r * 2); }
    c.globalCompositeOperation = "source-over";
    for (i = 0; i < B.length; i++) { b = B[i]; l = lit(i, t); c.globalAlpha = (0.35 + 0.65 * l) * a; c.fillStyle = b[2]; c.beginPath(); c.arc(x + b[0] * k, y + b[1] * k, 3.9 * k, 0, 7); c.fill(); c.globalAlpha = 0.9 * l * a; c.fillStyle = "#fffdf0"; c.beginPath(); c.arc(x + (b[0] - 0.8) * k, y + (b[1] - 1) * k, 1.6 * k, 0, 7); c.fill(); }
    c.restore();
  }
  return { on: on, spr: spr, fail: fail, art: art, cap: cap, spot: spot, tree: tree, lights: lights, check: check, DAYS: DAYS };
})();
