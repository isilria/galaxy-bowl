/* 직접 조리 — 2단계: 손가락(마우스)으로 하는 조리 동작 11가지
   썰기 · 다지기 · 다듬기 · 섞기 · 굽기 · 튀기기 · 화덕 · 끓이기/찌기 · 식히기/얼리기 · 뿌리기 · 담기
   - 동작 하나 2~6초, 요리 하나 2~5동작 (기획서 '조리 방식'과 '1장 요리 21가지 조리 과정')
   - 불 쓰는 동작은 먼저 도마 위 재료를 화구·냄비·냉각대로 끌어다 옮겨야 시작돼요
   - 화구 수는 가게에 산 화구 레인지를 따라감 (처음 2구 → 4구 → 6구)
   - 평가: 동작마다 완벽 · 좋음 · 아쉬움, 완벽이 절반 이상이면 ★3, 아쉬움 2개 이상이면 ★1 */
GB.scenes.cook = (function () {
  var A = function () { return GB.assets; };

  // ── 재료 색 (재료 그림이 생기기 전까지 코드로 그리는 덩어리 색)
  var ICOL = {
    ing_star_rice: "#f4efe2", ing_meat: "#cf6b5c", ing_oil: "#f2d36b", ing_ice_crystal: "#bfe9ff",
    ing_nebula_honey: "#c98bf0", ing_crystal_fruit: "#7fe0c9", ing_float_egg: "#fff0a8", ing_tube_milk: "#f2f4ff",
    ing_pipe_moss: "#6fae5a", ing_spore_mushroom: "#b9a2d6", ing_rust_snail: "#b8733e", ing_pipe_rat_meat: "#b5776a",
    ing_gravel_potato: "#c2a978", ing_mineral_salt: "#ece6f5", ing_lava_pepper: "#ff5a3a", ing_meteor_crab: "#ff8a6a",
    ing_king_crab: "#e0563c",
  };
  // 소스·가루 색
  var SAUCE = { cream: "#fff8ec", ketchup: "#e8443a", honey: "#b06ee8", red: "#ff6a3d", herb: "#7cc46a", salt: "#ffffff",
                gold: "#ffd36b", moon: "#fff4b0", sugar: "#ffffff", galaxy: "#9a7bff", comet: "#ffb15c" };

  // ── 요리 21가지 조리 과정 (기획서 그대로, 가상의 요리라 이름은 조금 놀이처럼)  [동작, 이름, 옵션]
  var R = {
    dish_star_riceball:   [["stir", "별쌀 버무리기", { ing: "ing_star_rice", b: "ing_mineral_salt", laps: 2 }], ["plate", "꾹 눌러 삼각형 담기", { ing: "ing_star_rice", tri: true }]],
    dish_float_friedrice: [["stir", "둥실 달걀 풀기", { ing: "ing_float_egg", b: "ing_float_egg", laps: 3, float: true }], ["grill", "볶다가 두 번 뒤집기", { ing: "ing_star_rice", flips: 2 }], ["plate", "담기", { ing: "ing_star_rice" }]],
    dish_tube_soup:       [["boil", "튜브 우유 끓이기", { ing: "ing_tube_milk" }], ["stir", "저어 주기", { ing: "ing_tube_milk", b: "ing_star_rice", laps: 2 }], ["sprinkle", "크림 나선 그리기", { pat: "spiral", col: "cream" }]],
    dish_zero_g_omelet:   [["stir", "둥둥 뜨는 달걀 풀기", { ing: "ing_float_egg", b: "ing_tube_milk", laps: 3, float: true }], ["grill", "한 번 뒤집기", { ing: "ing_float_egg", flips: 1 }], ["sprinkle", "케첩 고리 그리기", { pat: "ring", col: "ketchup" }]],
    dish_nebula_toast:    [["slice", "별쌀 빵 썰기", { ing: "ing_star_rice", cuts: 2 }], ["grill", "노릇하게 굽기", { ing: "ing_star_rice", flips: 1 }], ["sprinkle", "성운꿀 소용돌이", { pat: "swirl", col: "honey" }]],
    dish_station_set:     [["slice", "고기 썰기", { ing: "ing_meat", cuts: 2 }], ["grill", "고기 굽기", { ing: "ing_meat", flips: 1 }], ["boil", "국 끓이기", { ing: "ing_tube_milk" }], ["plate", "칸마다 담기", { ing: "ing_meat", items: 3 }]],
    dish_gravity_noodle:  [["stir", "무중력 반죽 띄우기", { ing: "ing_star_rice", b: "ing_pipe_moss", laps: 3, float: true }], ["slice", "면 썰기", { ing: "ing_star_rice", cuts: 3 }], ["boil", "면 삶기", { ing: "ing_star_rice" }], ["plate", "담기", { ing: "ing_pipe_moss" }]],
    dish_moss_bibimbap:   [["scrub", "배관 이끼 다듬기", { ing: "ing_pipe_moss" }], ["slice", "용암 고추 썰기", { ing: "ing_lava_pepper", cuts: 2 }], ["plate", "둥글게 담기", { ing: "ing_pipe_moss", items: 2 }], ["sprinkle", "매운 소스 고리", { pat: "ring", col: "red" }]],
    dish_pebble_croquette:[["scrub", "자갈 감자 닦기", { ing: "ing_gravel_potato" }], ["mince", "으깨기", { ing: "ing_gravel_potato" }], ["fry", "튀기기", { ing: "ing_gravel_potato" }]],
    dish_comet_dumpling:  [["mince", "소 다지기", { ing: "ing_meat" }], ["stir", "반죽 섞기", { ing: "ing_star_rice", b: "ing_spore_mushroom", laps: 2 }], ["boil", "찜통에 찌기", { ing: "ing_star_rice", steam: true }], ["sprinkle", "혜성 꼬리 그리기", { pat: "comet", col: "comet" }], ["plate", "담기", { ing: "ing_star_rice" }]],
    dish_snail_butter:    [["scrub", "녹슨 껍데기 닦기", { ing: "ing_rust_snail" }], ["grill", "버터에 굽기", { ing: "ing_rust_snail", flips: 1 }], ["sprinkle", "허브 가루 뿌리기", { pat: "zigzag", col: "herb" }]],
    dish_pipe_skewer:     [["slice", "배관쥐 고기 썰기", { ing: "ing_pipe_rat_meat", cuts: 2 }], ["plate", "나선 꼬치에 꿰기", { ing: "ing_pipe_rat_meat", items: 3, skewer: true }], ["oven", "화덕에 굽기", { ing: "ing_pipe_rat_meat" }]],
    dish_pebble_fry:      [["scrub", "자갈 감자 닦기", { ing: "ing_gravel_potato" }], ["slice", "썰기", { ing: "ing_gravel_potato", cuts: 2 }], ["fry", "아주 바삭하게 튀기기", { ing: "ing_gravel_potato", narrow: true }]],
    dish_geode_bread:     [["stir", "광물 반죽", { ing: "ing_star_rice", b: "ing_mineral_salt", laps: 3 }], ["oven", "화덕에 굽기", { ing: "ing_star_rice" }], ["slice", "반으로 갈라 결정 보이기", { ing: "ing_star_rice", cuts: 1, geode: true }]],
    dish_lava_stew:       [["slice", "감자·고기 썰기", { ing: "ing_gravel_potato", cuts: 2 }], ["boil", "불 세게 끓이기", { ing: "ing_lava_pepper", hot: true }], ["sprinkle", "고추 가루 뿌리기", { pat: "zigzag", col: "red" }]],
    dish_salt_crab:       [["scrub", "갑각 손질", { ing: "ing_meteor_crab" }], ["sprinkle", "소금으로 덮기", { pat: "cover", col: "salt" }], ["oven", "화덕에 굽기", { ing: "ing_meteor_crab" }]],
    dish_moon_jelly:      [["stir", "꿀 젤리 섞기", { ing: "ing_nebula_honey", b: "ing_ice_crystal", laps: 2 }], ["freeze", "흔들어 굳히기", { ing: "ing_nebula_honey" }], ["sprinkle", "초승달 무늬", { pat: "crescent", col: "moon" }]],
    dish_cloud_candy:     [["boil", "꿀 녹이기", { ing: "ing_nebula_honey" }], ["stir", "빠르게 감기", { ing: "ing_ice_crystal", b: "ing_nebula_honey", laps: 4, fast: true }], ["sprinkle", "설탕 비 뿌리기", { pat: "zigzag", col: "sugar" }]],
    dish_crystal_tart:    [["stir", "타르트 반죽", { ing: "ing_star_rice", b: "ing_oil", laps: 2 }], ["oven", "화덕에 굽기", { ing: "ing_star_rice" }], ["slice", "결정 과일 각 썰기", { ing: "ing_crystal_fruit", cuts: 3 }], ["plate", "보석처럼 담기", { ing: "ing_crystal_fruit", items: 3 }]],
    dish_nebula_ice:      [["freeze", "흔들어 얼리기", { ing: "ing_ice_crystal" }], ["mince", "얼음 갈기", { ing: "ing_ice_crystal" }], ["sprinkle", "은하 소용돌이", { pat: "spiral", col: "galaxy" }], ["plate", "결정 과일 올리기", { ing: "ing_crystal_fruit" }]],
    dish_king_crab_steam: [["scrub", "껍데기 금 내기", { ing: "ing_king_crab" }], ["slice", "다리 썰기", { ing: "ing_king_crab", cuts: 2 }], ["sprinkle", "소금과 고추", { pat: "zigzag", col: "red" }], ["boil", "통째로 찌기", { ing: "ing_king_crab", steam: true }], ["plate", "담기", { ing: "ing_king_crab" }]],
  };
  var HINT = {
    slice: "점선을 따라 위에서 아래로 쭉 그어요",
    mince: "빠르게 톡톡 눌러 노란 칸까지 채우고 멈춰요",
    scrub: "재료 위를 문질러 얼룩을 다 벗겨요",
    stir: "그릇 안에서 같은 빠르기로 빙글빙글 원을 그려요",
    grill: "재료를 팬으로 끌어다 놓고, 초록일 때 눌러 뒤집어요",
    fry: "재료를 기름으로 끌어다 놓고, 꾹 누르고 있다가 황금색일 때 떼요",
    oven: "다이얼을 돌려 초록에 맞추고 재료를 화덕으로 끌어다 넣어요. 종이 울리면 눌러 꺼내요",
    boil: "재료를 냄비로 끌어다 놓고, 불이 약해지면 톡톡 눌러 초록 칸을 지켜요",
    freeze: "재료를 냉각대로 끌어다 놓고, 좌우로 빠르게 흔들어 서리를 채워요",
    sprinkle: "점선 무늬를 따라 그려요. 그린 길 그대로 소스가 올라가요",
    plate: "재료를 접시 위 그림자 자리로 끌어다 놓아요",
  };
  var STATION_OF = { grill: "pan", fry: "fryer", boil: "pot", freeze: "cold" };

  function stepsFor(dishId) {
    var r = R[dishId];
    if (!r) {   // 혹시 빠진 요리: 섞기 → 굽기 → 담기
      var d = GB.data.DISH[dishId], ing = d ? Object.keys(d.need)[0] : "ing_star_rice";
      r = [["stir", "섞기", { ing: ing, laps: 2 }], ["grill", "굽기", { ing: ing, flips: 1 }], ["plate", "담기", { ing: ing }]];
    }
    return r.map(function (x) { return { kind: x[0], name: x[1], opt: x[2] || {} }; });
  }

  // ── 도우미
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function hex(c) { c = c.replace("#", ""); return [parseInt(c.substr(0, 2), 16), parseInt(c.substr(2, 2), 16), parseInt(c.substr(4, 2), 16)]; }
  function mix(c1, c2, t) { var a = hex(c1), b = hex(c2); return "rgb(" + [0, 1, 2].map(function (i) { return Math.round(lerp(a[i], b[i], clamp(t, 0, 1))); }).join(",") + ")"; }
  // 익음 정도 0→1 : 원래색 → 노릇 → 탄 갈색
  function cookCol(base, d) { return d < 0.7 ? mix(base, "#e0a64a", d / 0.7) : mix("#e0a64a", "#4a2a14", (d - 0.7) / 0.3); }
  function grade(q) { return q >= 0.8 ? "완벽" : q >= 0.5 ? "좋음" : "아쉬움"; }
  function relaxed() { return !!(GB.state.get().relaxedCook); }
  function dist(a, b, c, d) { return Math.hypot(a - c, b - d); }
  function avg(a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : 0; }

  function blob(ctx, x, y, rx, ry, col, seed) {
    ctx.save();
    ctx.fillStyle = col; ctx.strokeStyle = "rgba(40,20,10,.35)"; ctx.lineWidth = Math.max(1.5, rx * 0.05);
    ctx.beginPath(); ctx.ellipse(x, y, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.35)";
    ctx.beginPath(); ctx.ellipse(x - rx * 0.35, y - ry * 0.35, Math.max(1, rx * 0.28), Math.max(1, ry * 0.18), -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(60,30,10,.18)";
    for (var i = 0; i < 4; i++) {
      var a = (seed || 1) * 2.3 + i * 1.7;
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * rx * 0.5, y + Math.sin(a) * ry * 0.45, Math.max(1.5, rx * 0.06), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  function dashed(ctx, pts, col, w) {
    ctx.save(); ctx.strokeStyle = col || "rgba(255,255,255,.8)"; ctx.lineWidth = w || 3; ctx.setLineDash([8, 8]); ctx.lineCap = "round";
    ctx.beginPath(); pts.forEach(function (p, i) { if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }); ctx.stroke(); ctx.restore();
  }
  function stroke(ctx, pts, col, w) {
    if (pts.length < 2) return;
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); pts.forEach(function (p, i) { if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }); ctx.stroke(); ctx.restore();
  }
  function vgauge(ctx, x, y, w, h, v, zones) {
    var a = A();
    ctx.save();
    ctx.fillStyle = "rgba(10,12,30,.55)"; a.roundRect(ctx, x, y, w, h, w / 2); ctx.fill();
    zones.forEach(function (z) { ctx.fillStyle = z.col; ctx.fillRect(x + 3, y + h * (1 - z.b), w - 6, h * (z.b - z.a)); });
    ctx.fillStyle = "#fff"; ctx.fillRect(x - 4, y + h * (1 - clamp(v, 0, 1)) - 2, w + 8, 4);
    ctx.restore();
  }
  function hgauge(ctx, x, y, w, h, v, zones) {
    var a = A();
    ctx.save();
    ctx.fillStyle = "rgba(10,12,30,.55)"; a.roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
    zones.forEach(function (z) { ctx.fillStyle = z.col; ctx.fillRect(x + w * z.a, y + 3, w * (z.b - z.a), h - 6); });
    ctx.fillStyle = "#fff"; a.roundRect(ctx, x + w * clamp(v, 0, 1) - 3, y - 4, 6, h + 8, 3); ctx.fill();
    ctx.restore();
  }
  var GREEN = "rgba(139,232,168,.75)", YEL = "rgba(255,213,120,.9)", RED = "rgba(255,122,138,.55)";

  // ── 조리대 그리기
  function board(ctx, L) {
    var a = A();
    ctx.save();
    ctx.fillStyle = "#b98a58"; a.roundRect(ctx, L.cx - L.s * 0.42, L.cy - L.s * 0.28, L.s * 0.84, L.s * 0.56, L.s * 0.05); ctx.fill();
    ctx.strokeStyle = "rgba(90,55,25,.35)"; ctx.lineWidth = 2;
    for (var i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(L.cx - L.s * 0.4, L.cy - L.s * 0.28 + i * L.s * 0.11); ctx.lineTo(L.cx + L.s * 0.4, L.cy - L.s * 0.26 + i * L.s * 0.11); ctx.stroke(); }
    ctx.restore();
  }
  function bowl(ctx, x, y, r) {
    ctx.save();
    ctx.fillStyle = "#e9eef8"; ctx.beginPath(); ctx.arc(x, y, r * 1.08, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#c8d2e6"; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function plateDraw(ctx, x, y, r) {
    ctx.save();
    ctx.fillStyle = "#f7f7fb"; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.72, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#cfd5e6"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y, r * 0.72, r * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  // 화구 레인지 (산 만큼 구멍). 쓰는 화구 하나에 불꽃
  function range(ctx, L, t, active, heat) {
    var a = A();
    ctx.save();
    ctx.fillStyle = "#3b4058"; a.roundRect(ctx, L.rx, L.ry, L.rw, L.rh, 14); ctx.fill();
    ctx.fillStyle = "#2a2e42"; a.roundRect(ctx, L.rx + 6, L.ry + L.rh - 18, L.rw - 12, 12, 6); ctx.fill();
    L.slots.forEach(function (sl, i) {
      ctx.strokeStyle = "#9aa3c4"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(sl.x, sl.y, sl.r, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(sl.x, sl.y, sl.r * 0.55, 0, Math.PI * 2); ctx.stroke();
      if (i === active && heat > 0) {   // 불꽃
        for (var k = 0; k < 10; k++) {
          var an = k / 10 * Math.PI * 2, fl = sl.r * (0.25 + 0.18 * heat * (0.7 + 0.3 * Math.sin(t * 18 + k * 2)));
          ctx.fillStyle = k % 2 ? "rgba(90,170,255,.9)" : "rgba(255,170,80,.9)";
          ctx.beginPath(); ctx.ellipse(sl.x + Math.cos(an) * sl.r * 0.62, sl.y + Math.sin(an) * sl.r * 0.62, 3, Math.max(1, fl * 0.5), an + Math.PI / 2, 0, Math.PI * 2); ctx.fill();
        }
      }
    });
    ctx.restore();
    a.label(ctx, L.burners + "구 화구", L.rx + L.rw / 2, L.ry - 12, 12);
  }

  // ── 동작 만들기
  function makeMotion(step, L) {
    var o = step.opt, slow = relaxed() ? 1.5 : 1;
    var m = { kind: step.kind, t: 0, done: false, res: null, need: STATION_OF[step.kind] || null };
    m.placed = !m.need;
    m.ing = o.ing || "ing_star_rice"; m.col = ICOL[m.ing] || "#e0c48a";
    m.finish = function (q) { if (m.done) return; m.done = true; m.res = typeof q === "string" ? q : grade(q); };
    m.limit = 6 * slow;
    // 불 쓰는 동작: 먼저 도마에서 조리대로 끌어 옮기기 (이 동안은 시간이 안 흘러요)
    m.carry = { x: L.boardX, y: L.boardY, held: false };
    m.ptrCarry = function (ty, x, y) {
      var c = m.carry, tgt = targetOf(m, L);
      if (ty === "down" && dist(x, y, c.x, c.y) < L.s * 0.14) c.held = true;
      else if (ty === "move" && c.held) { c.x = x; c.y = y; }
      else if (ty === "up" && c.held) {
        c.held = false;
        if (dist(c.x, c.y, tgt.x, tgt.y) < tgt.r * 1.4) { m.placed = true; m.dropT = 0.35; }
        else m.back = 0.3;
      }
    };
    var K = KINDS[step.kind];
    K.init(m, o, L, slow);
    m.update = function (dt) {
      if (!m.placed) { if (m.back) { m.back = Math.max(0, m.back - dt); var c = m.carry; c.x = lerp(c.x, L.boardX, 0.3); c.y = lerp(c.y, L.boardY, 0.3); } return; }
      if (m.dropT) m.dropT = Math.max(0, m.dropT - dt);
      m.t += dt; K.update(m, dt, L);
      if (!m.done && m.t > m.limit) K.timeout(m, L);
    };
    m.ptr = function (ty, x, y) { if (m.done) return; if (!m.placed) return m.ptrCarry(ty, x, y); K.ptr(m, ty, x, y, L); };
    m.draw = function (ctx, t) { K.draw(m, ctx, L, t); if (!m.placed) drawCarry(m, ctx, L, t); };
    return m;
  }
  function targetOf(m, L) {
    if (m.need === "cold") return { x: L.cx + L.s * 0.12, y: L.cy, r: L.s * 0.2 };
    var sl = L.slots[L.useSlot]; return { x: sl.x, y: sl.y, r: Math.max(sl.r, L.s * 0.08) };
  }
  function drawCarry(m, ctx, L, t) {
    var a = A(), tgt = targetOf(m, L), c = m.carry;
    ctx.save();
    ctx.setLineDash([6, 6]); ctx.strokeStyle = "rgba(255,213,120,.95)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(tgt.x, tgt.y, tgt.r * (1.1 + 0.08 * Math.sin(t * 6)), 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    ctx.save(); ctx.fillStyle = "#b98a58"; a.roundRect(ctx, L.boardX - L.s * 0.14, L.boardY - L.s * 0.09, L.s * 0.28, L.s * 0.18, 10); ctx.fill(); ctx.restore();
    blob(ctx, c.x, c.y - (c.held ? 8 : 0), L.s * 0.08, L.s * 0.06, m.col, 3);
    if (!c.held) {   // 손가락 안내: 도마 → 조리대
      var k = (t * 0.7) % 1, hx = lerp(L.boardX, tgt.x, k), hy = lerp(L.boardY, tgt.y, k);
      ctx.save(); ctx.globalAlpha = 0.9 * (1 - k); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(hx, hy, 11, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    a.label(ctx, "재료를 끌어다 옮겨요", L.boardX, L.boardY + L.s * 0.13, 13);
  }

  var KINDS = {};

  // 1) 썰기
  KINDS.slice = {
    init: function (m, o, L, slow) {
      m.cuts = o.cuts || 2; m.k = 0; m.qs = []; m.limit = (2.4 * m.cuts + 2) * slow; m.sep = 0; m.geode = o.geode;
      m.bw = L.s * 0.5; m.bh = L.s * 0.24; m.stroke = [];
      m.lineX = function (i) { return L.cx - m.bw / 2 + m.bw * (i + 1) / (m.cuts + 1); };
      m.tol = L.s * (relaxed() ? 0.06 : 0.045);
    },
    update: function (m, dt) { m.sep = lerp(m.sep, m.k, 0.15); if (m.knife) m.knife = Math.max(0, m.knife - dt * 3); },
    timeout: function (m) { while (m.qs.length < m.cuts) m.qs.push(0); m.finish(avg(m.qs)); },
    ptr: function (m, ty, x, y, L) {
      if (ty === "down") m.stroke = [{ x: x, y: y }];
      else if (ty === "move" && m.stroke.length) m.stroke.push({ x: x, y: y });
      else if (ty === "up" && m.stroke.length > 2) {
        var lx = m.lineX(m.k), top = L.cy - m.bh / 2, bot = L.cy + m.bh / 2;
        var ys = m.stroke.map(function (p) { return p.y; }), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
        var span = clamp((Math.min(y1, bot + 10) - Math.max(y0, top - 10)) / (bot - top), 0, 1);
        var down = m.stroke[m.stroke.length - 1].y > m.stroke[0].y;
        if (span < 0.45 || !down) { m.stroke = []; return; }    // 썰다 만 건 다시
        var inside = m.stroke.filter(function (p) { return p.y > top && p.y < bot; });
        var dev = avg(inside.map(function (p) { return Math.abs(p.x - lx); }));
        var q = Math.min(1, span * 1.1) * clamp(1 - Math.max(0, dev - m.tol * 0.4) / (m.tol * 2.2), 0, 1);
        m.qs.push(q); m.k++; m.knife = 1; m.lastStroke = m.stroke; m.stroke = [];
        if (m.k >= m.cuts) m.finish(avg(m.qs));
      } else m.stroke = [];
    },
    draw: function (m, ctx, L) {
      board(ctx, L);
      var xs = [L.cx - m.bw / 2]; for (var i = 0; i < m.k; i++) xs.push(m.lineX(i)); xs.push(L.cx + m.bw / 2);
      var n = xs.length - 1;
      for (var j = 0; j < n; j++) {   // 자른 자리마다 조각이 벌어져요
        var off = (j - (n - 1) / 2) * m.sep * L.s * 0.025;
        ctx.save();
        ctx.beginPath(); ctx.rect(xs[j] + off, L.cy - m.bh, xs[j + 1] - xs[j], m.bh * 2); ctx.clip();
        ctx.translate(off, 0);
        blob(ctx, L.cx, L.cy, m.bw / 2, m.bh / 2, m.col, 2);
        if (m.geode && m.k > 0) {   // 정동석 빵: 갈라진 속에 반짝이는 결정
          ctx.fillStyle = "rgba(170,120,255,.9)";
          for (var g = 0; g < 6; g++) { var gx = L.cx + (g - 2.5) * m.bw * 0.07, gy = L.cy + Math.sin(g * 2) * m.bh * 0.15; ctx.beginPath(); ctx.moveTo(gx, gy - 8); ctx.lineTo(gx + 6, gy); ctx.lineTo(gx, gy + 8); ctx.lineTo(gx - 6, gy); ctx.fill(); }
        }
        ctx.restore();
      }
      if (!m.done) {
        var lx = m.lineX(m.k), top = L.cy - m.bh / 2 - L.s * 0.08, bot = L.cy + m.bh / 2 + L.s * 0.08;
        dashed(ctx, [{ x: lx, y: top }, { x: lx, y: bot }], "rgba(255,255,255,.95)", 4);
        ctx.save(); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(lx - 9, bot); ctx.lineTo(lx + 9, bot); ctx.lineTo(lx, bot + 14); ctx.fill(); ctx.restore();
      }
      stroke(ctx, m.stroke, "rgba(220,240,255,.9)", 5);
      if (m.knife && m.lastStroke) { ctx.save(); ctx.globalAlpha = m.knife; stroke(ctx, m.lastStroke, "rgba(255,255,255,.9)", 7); ctx.restore(); }
      A().label(ctx, "썰기 " + m.k + " / " + m.cuts, L.cx, L.cy + L.s * 0.34, 14);
    },
  };

  // 2) 다지기
  KINDS.mince = {
    init: function (m, o, L, slow) { m.g = 0; m.idle = 0; m.limit = 7 * slow; m.za = relaxed() ? 0.64 : 0.68; m.zb = relaxed() ? 0.88 : 0.85; m.bob = 0; },
    update: function (m, dt) {
      m.g = Math.max(0, m.g - dt * 0.03); m.idle += dt; m.bob = Math.max(0, m.bob - dt * 6);
      if (m.g >= 1) m.finish("아쉬움");
      else if (m.g > 0.3 && m.idle > 0.9) KINDS.mince.judge(m);
    },
    judge: function (m) { var c = (m.za + m.zb) / 2, w = (m.zb - m.za) / 2; m.finish(m.g >= m.za && m.g <= m.zb ? (Math.abs(m.g - c) < w * 0.6 ? "완벽" : "좋음") : "아쉬움"); },
    timeout: function (m) { KINDS.mince.judge(m); },
    ptr: function (m, ty) { if (ty === "down") { m.g += 0.065; m.idle = 0; m.bob = 1; } },
    draw: function (m, ctx, L) {
      board(ctx, L);
      var n = Math.round(1 + m.g * 26), r = L.s * (0.18 / Math.sqrt(n));   // 다질수록 잘게
      var col = m.g > m.zb ? mix(m.col, "#bfa98a", (m.g - m.zb) / (1 - m.zb)) : m.col;
      for (var i = 0; i < n; i++) { var a = i * 2.39996, rr = Math.sqrt(i / n) * L.s * 0.2; blob(ctx, L.cx + Math.cos(a) * rr * 1.3, L.cy + Math.sin(a) * rr * 0.7, r, r * 0.8, col, i); }
      var ky = L.cy - L.s * 0.26 + m.bob * L.s * 0.12;   // 칼
      ctx.save(); ctx.fillStyle = "#dfe6f2"; ctx.beginPath(); ctx.moveTo(L.cx - L.s * 0.08, ky); ctx.lineTo(L.cx + L.s * 0.2, ky - 8); ctx.lineTo(L.cx + L.s * 0.2, ky + 10); ctx.lineTo(L.cx - L.s * 0.08, ky + 14); ctx.fill();
      ctx.fillStyle = "#5b3a24"; ctx.fillRect(L.cx - L.s * 0.18, ky, L.s * 0.1, 14); ctx.restore();
      vgauge(ctx, L.cx + L.s * 0.44, L.cy - L.s * 0.25, 22, L.s * 0.5, m.g, [{ a: m.za, b: m.zb, col: YEL }, { a: 0.95, b: 1, col: RED }]);
      A().label(ctx, m.g > m.zb ? "너무 다지면 죽이 돼요!" : "톡톡톡 눌러 다지기", L.cx, L.cy + L.s * 0.34, 14);
    },
  };

  // 3) 다듬기 (문지르기)
  KINDS.scrub = {
    init: function (m, o, L, slow) {
      m.limit = 5 * slow; m.spots = []; m.last = null; m.sparks = [];
      for (var i = 0; i < 14; i++) { var a = i * 2.4, rr = Math.sqrt((i + 0.5) / 14); m.spots.push({ x: L.cx + Math.cos(a) * rr * L.s * 0.22, y: L.cy + Math.sin(a) * rr * L.s * 0.14, d: 1 }); }
    },
    update: function (m, dt) {
      m.sparks.forEach(function (s) { s.t -= dt; s.y -= dt * 30; }); m.sparks = m.sparks.filter(function (s) { return s.t > 0; });
      if (m.spots.every(function (s) { return s.d <= 0.05; })) m.finish(m.t < m.limit * 0.75 ? "완벽" : "좋음");
    },
    timeout: function (m) { var c = m.spots.filter(function (s) { return s.d <= 0.2; }).length / m.spots.length; m.finish(c >= 0.95 ? 0.85 : c >= 0.7 ? 0.6 : 0.2); },
    ptr: function (m, ty, x, y, L) {
      if (ty === "down") m.last = { x: x, y: y };
      else if (ty === "move" && m.last) {
        var mv = dist(x, y, m.last.x, m.last.y);
        m.spots.forEach(function (s) { if (s.d > 0 && dist(x, y, s.x, s.y) < L.s * 0.075) { s.d = Math.max(0, s.d - mv / (L.s * 0.12)); if (s.d <= 0.05 && !s.popped) { s.popped = true; m.sparks.push({ x: s.x, y: s.y, t: 0.6 }); } } });
        m.last = { x: x, y: y };
      } else if (ty === "up") m.last = null;
    },
    draw: function (m, ctx, L) {
      board(ctx, L);
      blob(ctx, L.cx, L.cy, L.s * 0.27, L.s * 0.18, m.col, 5);
      m.spots.forEach(function (s) { if (s.d > 0.02) { ctx.save(); ctx.globalAlpha = s.d; ctx.fillStyle = "#5a4630"; ctx.beginPath(); ctx.ellipse(s.x, s.y, L.s * 0.04, L.s * 0.03, s.x, 0, Math.PI * 2); ctx.fill(); ctx.restore(); } });
      m.sparks.forEach(function (s) { ctx.save(); ctx.globalAlpha = s.t / 0.6; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(s.x, s.y, 6, 0, Math.PI * 2); ctx.fill(); ctx.restore(); });
      var left = m.spots.filter(function (s) { return s.d > 0.05; }).length;
      A().label(ctx, left ? "얼룩 " + left + "개 남았어요" : "깨끗해요!", L.cx, L.cy + L.s * 0.34, 14);
    },
  };

  // 4) 섞기·반죽 (원 그리기)
  KINDS.stir = {
    init: function (m, o, L, slow) {
      m.laps = o.laps || 3; m.acc = 0; m.lapT = []; m.lastLap = 0; m.lapStart = null; m.prev = null; m.limit = (o.fast ? 1.4 : 2) * m.laps * slow + 2;
      m.b = ICOL[o.b] || m.col; m.float = o.float; m.trail = [];
    },
    update: function (m, dt) { m.trail.forEach(function (p) { p.t -= dt; }); m.trail = m.trail.filter(function (p) { return p.t > 0; }); },
    timeout: function (m) { KINDS.stir.judge(m); },
    judge: function (m) {
      var done = m.lapT.length;
      if (done < m.laps) { m.finish(done >= m.laps - 1 && done > 0 ? "좋음" : "아쉬움"); return; }
      var mean = avg(m.lapT), sd = Math.sqrt(avg(m.lapT.map(function (v) { return (v - mean) * (v - mean); }))), cv = sd / (mean || 1);
      var lim = relaxed() ? 0.32 : 0.24;
      m.finish(cv < lim ? "완벽" : cv < lim * 2 ? "좋음" : "아쉬움");
    },
    ptr: function (m, ty, x, y, L) {
      var r = dist(x, y, L.cx, L.cy);
      if (ty === "down") { m.prev = Math.atan2(y - L.cy, x - L.cx); if (m.lapStart == null) { m.lapStart = m.t; m.lastLap = m.t; } }
      else if (ty === "move" && m.prev != null) {
        var a = Math.atan2(y - L.cy, x - L.cx);
        if (r < L.s * 0.06 || r > L.s * 0.45) { m.prev = a; return; }
        var d = a - m.prev;
        if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
        m.acc += Math.abs(d); m.prev = a; m.trail.push({ x: x, y: y, t: 0.5 });
        if (m.acc >= Math.PI * 2 * (m.lapT.length + 1)) {
          m.lapT.push(m.t - m.lastLap); m.lastLap = m.t;
          if (m.lapT.length >= m.laps) KINDS.stir.judge(m);
        }
      } else if (ty === "up") m.prev = null;
    },
    draw: function (m, ctx, L, t) {
      var R0 = L.s * 0.3, p = clamp(m.acc / (Math.PI * 2 * m.laps), 0, 1);
      var by = L.cy + (m.float ? Math.sin(t * 2) * 6 : 0);
      bowl(ctx, L.cx, by, R0);
      ctx.save(); ctx.beginPath(); ctx.arc(L.cx, by, R0 * 0.86, 0, Math.PI * 2); ctx.clip();   // 두 재료가 섞여 가는 모습
      ctx.fillStyle = mix(m.col, m.b, 0.5 * p); ctx.fillRect(L.cx - R0, by - R0, R0 * 2, R0 * 2);
      ctx.strokeStyle = mix(m.b, m.col, 0.5 * p); ctx.lineWidth = Math.max(2, R0 * 0.12 * (1 - p * 0.8)); ctx.lineCap = "round";
      ctx.beginPath();
      for (var i = 0; i < 60; i++) { var a = i * 0.25 + m.acc, rr = R0 * 0.8 * (i / 60); var px = L.cx + Math.cos(a) * rr, py = by + Math.sin(a) * rr; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
      ctx.stroke(); ctx.restore();
      if (m.float) {   // 무중력: 방울이 둥실 떠올라요
        for (var f = 0; f < 5; f++) { var fy = by - R0 * 1.1 - ((t * 30 + f * 40) % 80); ctx.save(); ctx.globalAlpha = 0.7; ctx.fillStyle = m.b; ctx.beginPath(); ctx.arc(L.cx + Math.sin(t + f * 2) * R0 * 0.6, fy, 5 + f % 3, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      }
      m.trail.forEach(function (q) { ctx.save(); ctx.globalAlpha = Math.min(1, q.t * 1.6); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(q.x, q.y, 5, 0, Math.PI * 2); ctx.fill(); ctx.restore(); });
      if (!m.done && m.acc < 0.3) { ctx.save(); ctx.setLineDash([8, 8]); ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(L.cx, by, R0 * 0.55, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
      A().label(ctx, "빙글 " + Math.min(m.lapT.length, m.laps) + " / " + m.laps + "바퀴", L.cx, L.cy + L.s * 0.38, 14);
    },
  };

  // 5) 굽기 (팬, 초록일 때 눌러 뒤집기)
  KINDS.grill = {
    init: function (m, o, L, slow) {
      m.flips = o.flips || 1; m.f = 0; m.d = 0; m.dOther = 0; m.qs = []; m.limit = 6 * m.flips * slow + 3; m.rate = 0.22 / slow;
      m.za = relaxed() ? 0.56 : 0.6; m.zb = relaxed() ? 0.86 : 0.82; m.air = 0; m.drops = [];
    },
    update: function (m, dt) {
      m.drops.forEach(function (d) { d.t -= dt; }); m.drops = m.drops.filter(function (d) { return d.t > 0; });
      if (m.air > 0) { m.air = Math.max(0, m.air - dt * 2.2); return; }
      m.d += dt * m.rate;
      if (Math.random() < dt * 14) m.drops.push({ a: Math.random() * Math.PI * 2, t: 0.5 });   // 지글지글 기름 방울
      if (m.d >= 1) { m.qs.push(0); KINDS.grill.flip(m); GB.ui.toast("앗, 조금 탔어요", 900); }
    },
    flip: function (m) { m.f++; var tmp = m.dOther; m.dOther = m.d; m.d = tmp; m.air = 1; if (m.f >= m.flips) m.finish(avg(m.qs)); },
    timeout: function (m) { while (m.qs.length < m.flips) m.qs.push(0); m.finish(avg(m.qs)); },
    ptr: function (m, ty) {
      if (ty !== "down" || m.air > 0) return;
      var c = (m.za + m.zb) / 2, w = (m.zb - m.za) / 2;
      m.qs.push(m.d >= m.za && m.d <= m.zb ? (Math.abs(m.d - c) < w * 0.6 ? 1 : 0.65) : m.d < m.za ? 0.15 : 0.25);
      KINDS.grill.flip(m);
    },
    draw: function (m, ctx, L, t) {
      range(ctx, L, t, L.useSlot, m.placed ? 1 : 0);
      if (!m.placed) return;
      var sl = L.slots[L.useSlot];
      ctx.save();
      ctx.fillStyle = "#24242c"; ctx.beginPath(); ctx.arc(sl.x, sl.y, sl.r * 1.05, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#3a3a46"; ctx.fillRect(sl.x + sl.r * 0.95, sl.y - 7, sl.r * 1.1, 14);
      ctx.restore();
      m.drops.forEach(function (d) { var k = 0.5 - d.t; ctx.save(); ctx.globalAlpha = d.t * 2; ctx.fillStyle = "#ffe9a8"; ctx.beginPath(); ctx.arc(sl.x + Math.cos(d.a) * sl.r * (0.4 + k), sl.y + Math.sin(d.a) * sl.r * (0.4 + k) - k * 30, 3, 0, Math.PI * 2); ctx.fill(); ctx.restore(); });
      // 뒤집을 때 포물선으로 날아올랐다 떨어짐
      var hgt = m.air > 0 ? Math.sin(m.air * Math.PI) * sl.r * 1.6 : 0, sq = m.air > 0 ? Math.cos(m.air * Math.PI * 2) : 1;
      blob(ctx, sl.x, sl.y - hgt - (m.dropT || 0) * 60, sl.r * 0.62, sl.r * 0.48 * Math.max(0.1, Math.abs(sq)), cookCol(m.col, m.air > 0.5 ? m.dOther : m.d), 4);
      hgauge(ctx, sl.x - sl.r, sl.y - sl.r * 1.55, sl.r * 2, 16, m.d, [{ a: m.za, b: m.zb, col: GREEN }, { a: 0.95, b: 1, col: RED }]);
      A().label(ctx, "뒤집기 " + m.f + " / " + m.flips + " · 초록일 때 눌러요", sl.x, sl.y + sl.r * 1.5, 14);
    },
  };

  // 6) 튀기기 (꾹 누르면 기름에, 황금색일 때 떼기)
  KINDS.fry = {
    init: function (m, o, L, slow) { m.c = 0; m.hold = false; m.limit = 8 * slow; m.za = o.narrow ? 0.7 : 0.62; m.zb = o.narrow ? (relaxed() ? 0.82 : 0.78) : (relaxed() ? 0.86 : 0.82); m.dip = 0; m.bub = []; },
    update: function (m, dt) {
      m.dip = lerp(m.dip, m.hold ? 1 : 0, 0.2);
      if (m.hold) { m.c += dt * 0.3 / (relaxed() ? 1.3 : 1); if (Math.random() < dt * 25) m.bub.push({ x: Math.random() - 0.5, t: 0.6 }); }
      m.bub.forEach(function (b) { b.t -= dt; }); m.bub = m.bub.filter(function (b) { return b.t > 0; });
      if (m.c >= 1) m.finish("아쉬움");
    },
    timeout: function (m) { KINDS.fry.judge(m); },
    judge: function (m) { var c = (m.za + m.zb) / 2, w = (m.zb - m.za) / 2; m.finish(m.c >= m.za && m.c <= m.zb ? (Math.abs(m.c - c) < w * 0.6 ? "완벽" : "좋음") : "아쉬움"); },
    ptr: function (m, ty) {
      if (ty === "down") m.hold = true;
      else if (ty === "up" && m.hold) { m.hold = false; if (m.c > 0.3) KINDS.fry.judge(m); }
    },
    draw: function (m, ctx, L, t) {
      range(ctx, L, t, L.useSlot, m.placed ? 1 : 0);
      if (!m.placed) return;
      var sl = L.slots[L.useSlot], a = A(), w2 = sl.r * 1.25;
      ctx.save();
      ctx.fillStyle = "#30303a"; a.roundRect(ctx, sl.x - w2, sl.y - sl.r * 0.6, w2 * 2, sl.r * 1.3, 10); ctx.fill();
      ctx.fillStyle = "#e8b84a"; a.roundRect(ctx, sl.x - w2 + 6, sl.y - sl.r * 0.2, w2 * 2 - 12, sl.r * 0.82, 8); ctx.fill();
      ctx.restore();
      blob(ctx, sl.x, sl.y - sl.r * 0.9 + m.dip * sl.r * 0.75 - (m.dropT || 0) * 60, sl.r * 0.5, sl.r * 0.34, cookCol(m.col, m.c), 6);
      m.bub.forEach(function (b) { ctx.save(); ctx.globalAlpha = b.t; ctx.strokeStyle = "#fff6d0"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sl.x + b.x * w2 * 1.6, sl.y - (0.6 - b.t) * 20, 4, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); });
      hgauge(ctx, sl.x - sl.r, sl.y - sl.r * 1.6, sl.r * 2, 16, m.c, [{ a: m.za, b: m.zb, col: YEL }, { a: 0.95, b: 1, col: RED }]);
      A().label(ctx, m.hold ? "황금색일 때 손을 떼요" : "꾹 눌러서 기름에 담가요", sl.x, sl.y + sl.r * 1.3, 14);
    },
  };

  // 7) 화덕 (다이얼 맞추기 → 재료를 끌어 넣기 → 종이 울리면 꺼내기)
  KINDS.oven = {
    init: function (m, o, L, slow) { m.limit = 14 * slow; m.dial = 0.1; m.target = 0.55 + Math.random() * 0.25; m.phase = "dial"; m.bake = 0; m.bell = 0; m.dq = null; },
    update: function (m, dt) {
      if (m.phase === "bake") { m.bake += dt; if (m.bake >= 2.4) { m.phase = "bell"; m.bell = 0; } }
      else if (m.phase === "bell") { m.bell += dt; if (m.bell > 3) { m.finish("아쉬움"); GB.ui.toast("앗, 조금 탔어요", 900); } }
    },
    timeout: function (m) { m.finish(m.phase === "dial" ? "아쉬움" : 0.4); },
    ptr: function (m, ty, x, y, L) {
      var c = m.carry;
      if (m.phase === "dial") {
        if (ty === "down") { if (dist(x, y, L.dialX, L.dialY) < L.s * 0.14) m.turning = true; else if (dist(x, y, c.x, c.y) < L.s * 0.13) c.held = true; }
        else if (ty === "move") {
          if (m.turning) { var a = Math.atan2(y - L.dialY, x - L.dialX), v = a + Math.PI * 1.25; if (v > Math.PI * 2) v -= Math.PI * 2; m.dial = clamp(v / (Math.PI * 1.5), 0, 1); }
          else if (c.held) { c.x = x; c.y = y; }
        } else if (ty === "up") {
          m.turning = false;
          if (c.held) {
            c.held = false;
            if (dist(c.x, c.y, L.ovenX, L.ovenY) < L.s * 0.22) {
              var e = Math.abs(m.dial - m.target), tol = relaxed() ? 0.09 : 0.07;
              m.dq = e < tol * 0.6 ? 1 : e < tol ? 0.65 : 0.25; m.phase = "bake";
            } else { c.x = L.boardX; c.y = L.boardY; }
          }
        }
      } else if (m.phase === "bell" && ty === "down") { m.finish((m.dq + (m.bell < 1 ? 1 : m.bell < 2 ? 0.65 : 0.3)) / 2); }
      else if (m.phase === "bake" && ty === "down") { m.finish(0.2); GB.ui.toast("너무 일찍 꺼냈어요", 900); }
    },
    draw: function (m, ctx, L, t) {
      var a = A(), ow = L.s * 0.42, oh = L.s * 0.34;
      ctx.save();
      ctx.fillStyle = "#8a5a3c"; a.roundRect(ctx, L.ovenX - ow / 2, L.ovenY - oh / 2, ow, oh, 30); ctx.fill();
      ctx.fillStyle = m.phase === "dial" ? "#2a1a12" : mix("#5a2a12", "#ff9a3a", 0.5 + 0.3 * Math.sin(t * 8));
      ctx.beginPath(); ctx.ellipse(L.ovenX, L.ovenY + oh * 0.08, ow * 0.32, oh * 0.28, 0, Math.PI, 0); ctx.lineTo(L.ovenX + ow * 0.32, L.ovenY + oh * 0.2); ctx.lineTo(L.ovenX - ow * 0.32, L.ovenY + oh * 0.2); ctx.fill();
      ctx.restore();
      if (m.phase === "dial") {
        ctx.save(); ctx.setLineDash([6, 6]); ctx.strokeStyle = "rgba(255,213,120,.9)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(L.ovenX, L.ovenY, L.s * 0.2, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      } else {
        var bk = m.phase === "bake" ? m.bake / 2.4 : 1;
        blob(ctx, L.ovenX, L.ovenY + oh * 0.08, ow * 0.18, oh * 0.12, cookCol(m.col, 0.3 + bk * 0.4 + (m.phase === "bell" ? m.bell * 0.1 : 0)), 7);
        hgauge(ctx, L.ovenX - ow / 2, L.ovenY - oh / 2 - 26, ow, 14, bk, []);
      }
      if (m.phase === "bell") {   // 종
        var sw = Math.sin(t * 25) * 0.4;
        ctx.save(); ctx.translate(L.ovenX + ow * 0.42, L.ovenY - oh * 0.55); ctx.rotate(sw);
        ctx.fillStyle = "#ffd36b"; ctx.beginPath(); ctx.moveTo(-16, 14); ctx.quadraticCurveTo(-16, -18, 0, -18); ctx.quadraticCurveTo(16, -18, 16, 14); ctx.fill(); ctx.restore();
        a.label(ctx, "땡! 지금 눌러 꺼내요", L.ovenX, L.ovenY + oh * 0.72, 15);
      }
      // 다이얼
      ctx.save();
      ctx.fillStyle = "#2c3048"; ctx.beginPath(); ctx.arc(L.dialX, L.dialY, L.s * 0.11, 0, Math.PI * 2); ctx.fill();
      var a0 = -Math.PI * 1.25, span = Math.PI * 1.5, tol = relaxed() ? 0.09 : 0.07;
      ctx.lineWidth = 8; ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.beginPath(); ctx.arc(L.dialX, L.dialY, L.s * 0.13, a0, a0 + span); ctx.stroke();
      ctx.strokeStyle = GREEN; ctx.beginPath(); ctx.arc(L.dialX, L.dialY, L.s * 0.13, a0 + span * (m.target - tol), a0 + span * (m.target + tol)); ctx.stroke();
      var da = a0 + span * m.dial;
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 6; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(L.dialX, L.dialY); ctx.lineTo(L.dialX + Math.cos(da) * L.s * 0.1, L.dialY + Math.sin(da) * L.s * 0.1); ctx.stroke();
      ctx.restore();
      a.label(ctx, "온도 다이얼 (돌려요)", L.dialX, L.dialY + L.s * 0.17, 13);
      if (m.phase === "dial") {
        var c = m.carry;
        ctx.save(); ctx.fillStyle = "#b98a58"; a.roundRect(ctx, L.boardX - L.s * 0.12, L.boardY - L.s * 0.08, L.s * 0.24, L.s * 0.16, 10); ctx.fill(); ctx.restore();
        blob(ctx, c.x, c.y - (c.held ? 8 : 0), L.s * 0.08, L.s * 0.06, m.col, 7);
        a.label(ctx, "초록에 맞추고 재료를 화덕으로 끌어 넣어요", L.cx, L.top + 56, 13);
      }
    },
  };

  // 8) 끓이기·찌기 (불이 약해지면 톡톡)
  KINDS.boil = {
    init: function (m, o, L, slow) {
      m.f = 0.55; m.inZone = 0; m.dur = 4.5; m.limit = m.dur; m.hot = o.hot; m.steam = o.steam;
      m.za = o.hot ? 0.66 : 0.42; m.zb = o.hot ? 0.92 : 0.74; if (relaxed()) { m.za -= 0.04; m.zb += 0.04; } m.puffs = [];
    },
    update: function (m, dt) {
      m.f = Math.max(0, m.f - dt * (m.hot ? 0.26 : 0.18) / (relaxed() ? 1.3 : 1));
      if (m.f >= m.za && m.f <= m.zb) m.inZone += dt;
      if (Math.random() < dt * 10 * m.f) m.puffs.push({ x: Math.random() - 0.5, t: 1 });
      m.puffs.forEach(function (p) { p.t -= dt; }); m.puffs = m.puffs.filter(function (p) { return p.t > 0; });
    },
    timeout: function (m) { var q = m.inZone / m.dur; m.finish(q >= 0.82 ? "완벽" : q >= 0.55 ? "좋음" : "아쉬움"); },
    ptr: function (m, ty) { if (ty === "down") m.f = Math.min(1, m.f + 0.16); },
    draw: function (m, ctx, L, t) {
      range(ctx, L, t, L.useSlot, m.placed ? m.f : 0);
      if (!m.placed) return;
      var sl = L.slots[L.useSlot], a = A(), w2 = sl.r * 1.15;
      ctx.save();
      if (m.steam) {   // 찜통
        ctx.fillStyle = "#d7b277"; a.roundRect(ctx, sl.x - w2, sl.y - sl.r * 1.0, w2 * 2, sl.r * 1.2, 12); ctx.fill();
        ctx.strokeStyle = "#a98450"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sl.x - w2, sl.y - sl.r * 0.4); ctx.lineTo(sl.x + w2, sl.y - sl.r * 0.4); ctx.stroke();
      } else {
        ctx.fillStyle = "#9aa3b8"; a.roundRect(ctx, sl.x - w2, sl.y - sl.r * 0.8, w2 * 2, sl.r * 1.1, 12); ctx.fill();
        ctx.fillStyle = cookCol(m.col, 0.15); ctx.beginPath(); ctx.ellipse(sl.x, sl.y - sl.r * 0.8, w2 * 0.92, sl.r * 0.26, 0, 0, Math.PI * 2); ctx.fill();
        for (var i = 0; i < Math.round(m.f * 8); i++) { ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sl.x + Math.sin(t * 3 + i * 1.7) * w2 * 0.7, sl.y - sl.r * 0.8 + Math.cos(t * 4 + i) * 4, 3 + (i % 3), 0, Math.PI * 2); ctx.stroke(); }
      }
      ctx.restore();
      m.puffs.forEach(function (p) { ctx.save(); ctx.globalAlpha = p.t * 0.55; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(sl.x + p.x * w2 * 1.4, sl.y - sl.r * 1.1 - (1 - p.t) * sl.r * 1.2, 8 + (1 - p.t) * 10, 0, Math.PI * 2); ctx.fill(); ctx.restore(); });
      vgauge(ctx, sl.x + w2 + 18, sl.y - sl.r * 1.1, 20, sl.r * 1.9, m.f, [{ a: m.za, b: m.zb, col: GREEN }]);
      hgauge(ctx, sl.x - w2, sl.y + sl.r * 0.55, w2 * 2, 10, m.t / m.dur, []);
      a.label(ctx, (m.hot ? "불을 세게! " : "") + "불이 약해지면 톡톡", sl.x, sl.y + sl.r * 1.05, 14);
    },
  };

  // 9) 식히기·얼리기 (좌우로 흔들기)
  KINDS.freeze = {
    init: function (m, o, L, slow) { m.fr = 0; m.limit = 4.5 * slow; m.lastX = null; m.dir = 0; m.ext = 0; m.shake = 0; },
    update: function (m) { m.shake *= 0.85; if (m.fr >= 1) m.finish(m.t < m.limit * 0.6 ? "완벽" : "좋음"); },
    timeout: function (m) { m.finish(m.fr >= 0.75 ? "좋음" : "아쉬움"); },
    ptr: function (m, ty, x, y, L) {
      if (ty === "down") { m.lastX = x; m.ext = x; m.dir = 0; }
      else if (ty === "move" && m.lastX != null) {
        var d = x - m.lastX; m.shake = clamp(m.shake + d * 0.6, -L.s * 0.08, L.s * 0.08);
        var nd = d > 2 ? 1 : d < -2 ? -1 : 0;
        if (nd && nd !== m.dir) { if (m.dir && Math.abs(x - m.ext) > L.s * 0.06) m.fr = Math.min(1, m.fr + 0.085); m.dir = nd; m.ext = x; }
        m.lastX = x;
      } else if (ty === "up") m.lastX = null;
    },
    draw: function (m, ctx, L) {
      var a = A(), tx = L.cx + L.s * 0.12, ty2 = L.cy;
      ctx.save(); ctx.fillStyle = "#7fb6d9"; a.roundRect(ctx, tx - L.s * 0.3, ty2 - L.s * 0.18, L.s * 0.6, L.s * 0.36, 16); ctx.fill(); ctx.restore();
      a.label(ctx, "냉각대", tx, ty2 - L.s * 0.22, 12);
      if (!m.placed) return;
      var x = tx + m.shake;
      bowl(ctx, x, ty2, L.s * 0.13);
      blob(ctx, x, ty2, L.s * 0.11, L.s * 0.09, mix(m.col, "#e8f6ff", m.fr * 0.6), 8);
      ctx.save(); ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = 2;   // 서리 결정
      for (var i = 0; i < Math.round(m.fr * 14); i++) {
        var an = i * 2.4, rr = L.s * (0.12 + (i % 3) * 0.035), cx = x + Math.cos(an) * rr, cy = ty2 + Math.sin(an) * rr * 0.7;
        for (var k = 0; k < 3; k++) { var b = k * Math.PI / 3; ctx.beginPath(); ctx.moveTo(cx - Math.cos(b) * 6, cy - Math.sin(b) * 6); ctx.lineTo(cx + Math.cos(b) * 6, cy + Math.sin(b) * 6); ctx.stroke(); }
      }
      ctx.restore();
      hgauge(ctx, tx - L.s * 0.3, ty2 - L.s * 0.3, L.s * 0.6, 14, m.fr, [{ a: 0.95, b: 1, col: GREEN }]);
      a.label(ctx, "↔ 좌우로 빠르게 흔들어요", tx, ty2 + L.s * 0.27, 14);
    },
  };

  // 10) 뿌리기 (점선 무늬 따라 그리기, 그은 길대로 소스가 남음)
  function pattern(kind, L) {
    var c = { x: L.cx, y: L.cy }, r = L.s * 0.24, pts = [], i, n;
    if (kind === "spiral") for (i = 0; i <= 70; i++) { var a = i / 70 * Math.PI * 4; pts.push({ x: c.x + Math.cos(a) * r * (0.15 + 0.85 * i / 70), y: c.y + Math.sin(a) * r * 0.72 * (0.15 + 0.85 * i / 70) }); }
    else if (kind === "ring") for (i = 0; i <= 48; i++) { var b = i / 48 * Math.PI * 2; pts.push({ x: c.x + Math.cos(b) * r * 0.75, y: c.y + Math.sin(b) * r * 0.55 }); }
    else if (kind === "swirl") for (i = 0; i <= 50; i++) { var s = i / 50; pts.push({ x: c.x - r + s * r * 2, y: c.y + Math.sin(s * Math.PI * 3) * r * 0.4 }); }
    else if (kind === "comet") for (i = 0; i <= 40; i++) { var u = i / 40; pts.push({ x: c.x + r * 0.7 - u * r * 1.6, y: c.y - r * 0.4 + u * r * 0.7 + Math.sin(u * Math.PI * 2) * r * 0.12 }); }
    else if (kind === "crescent") {
      for (i = 0; i <= 30; i++) { var v = -Math.PI * 0.75 + i / 30 * Math.PI * 1.5; pts.push({ x: c.x + Math.cos(v) * r * 0.7, y: c.y + Math.sin(v) * r * 0.55 }); }
      for (i = 30; i >= 0; i--) { var w = -Math.PI * 0.6 + i / 30 * Math.PI * 1.2; pts.push({ x: c.x + r * 0.2 + Math.cos(w) * r * 0.45, y: c.y + Math.sin(w) * r * 0.42 }); }
    } else if (kind === "cover") { n = 4; for (i = 0; i < n * 12; i++) { var row = Math.floor(i / 12), k = i % 12, dir = row % 2 ? -1 : 1; pts.push({ x: c.x + dir * (-r + k / 11 * r * 2), y: c.y - r * 0.45 + row * r * 0.3 }); } }
    else { n = 5; for (i = 0; i <= n * 8; i++) { var kk = i % 8; pts.push({ x: c.x - r + i / (n * 8) * r * 2, y: c.y + (Math.floor(i / 8) % 2 ? 1 : -1) * r * 0.3 * (kk < 4 ? kk / 4 : (8 - kk) / 4) }); } }   // 지그재그
    return pts;
  }
  KINDS.sprinkle = {
    init: function (m, o, L, slow) {
      m.pat = pattern(o.pat || "zigzag", L); m.hit = m.pat.map(function () { return false; }); m.lines = []; m.cur = null; m.good = 0; m.all = 0;
      m.limit = 7 * slow; m.sc = SAUCE[o.col] || "#fff"; m.tol = L.s * (relaxed() ? 0.065 : 0.05); m.upT = 0;
      m.dotty = o.col === "salt" || o.col === "sugar" || o.col === "herb" || o.col === "red";
    },
    update: function (m, dt) {
      var cov = m.hit.filter(Boolean).length / m.hit.length;
      if (cov >= 0.94) KINDS.sprinkle.judge(m);
      else if (!m.cur && cov >= 0.55) { m.upT += dt; if (m.upT > 0.9) KINDS.sprinkle.judge(m); }
    },
    judge: function (m) { var cov = m.hit.filter(Boolean).length / m.hit.length, acc = m.all ? m.good / m.all : 0; m.finish(cov * 0.7 + acc * 0.3); },
    timeout: function (m) { KINDS.sprinkle.judge(m); },
    ptr: function (m, ty, x, y) {
      if (ty === "down") { m.cur = [{ x: x, y: y }]; m.lines.push(m.cur); m.upT = 0; }
      else if (ty === "move" && m.cur) {
        m.cur.push({ x: x, y: y }); m.all++;
        var near = false;
        m.pat.forEach(function (p, i) { var d = dist(x, y, p.x, p.y); if (d < m.tol) m.hit[i] = true; if (d < m.tol * 1.6) near = true; });
        if (near) m.good++;
      } else if (ty === "up") m.cur = null;
    },
    draw: function (m, ctx, L) {
      plateDraw(ctx, L.cx, L.cy, L.s * 0.36);
      A().draw(ctx, scene._dish, L.cx, L.cy, L.s * 0.42, L.s * 0.3, { showId: false, alpha: 0.3, fit: true, shape: "round" });
      dashed(ctx, m.pat, "rgba(70,90,150,.8)", 3);
      m.lines.forEach(function (ln) {
        if (m.dotty) ln.forEach(function (p, i) { if (i % 2) return; ctx.save(); ctx.fillStyle = m.sc; ctx.strokeStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.arc(p.x + Math.sin(i * 7) * 4, p.y + Math.cos(i * 5) * 4, 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore(); });
        else { stroke(ctx, ln, "rgba(0,0,0,.18)", 11); stroke(ctx, ln, m.sc, 8); }
      });
      var cov = Math.round(m.hit.filter(Boolean).length / m.hit.length * 100);
      A().label(ctx, "무늬 따라 그리기 " + cov + "%", L.cx, L.cy + L.s * 0.36, 14);
    },
  };

  // 11) 담기 (그림자 자리로 끌어다 놓기)
  KINDS.plate = {
    init: function (m, o, L, slow) {
      var n = o.items || 1; m.items = []; m.limit = (3.5 + 2 * n) * slow; m.tri = o.tri; m.skewer = o.skewer; m.drag = null;
      for (var i = 0; i < n; i++) {
        var tx = n === 1 ? L.cx : m.skewer ? L.cx - L.s * 0.16 + i * L.s * 0.16 : L.cx + Math.cos(i / n * Math.PI * 2 - 0.4) * L.s * 0.16;
        var ty = n === 1 ? L.cy - L.s * 0.02 : m.skewer ? L.cy - L.s * 0.04 : L.cy - L.s * 0.03 + Math.sin(i / n * Math.PI * 2 - 0.4) * L.s * 0.1;
        var hx = L.cx - L.s * 0.24 + i * L.s * 0.16, hy = L.cy + L.s * 0.34;
        m.items.push({ x: hx, y: hy, hx: hx, hy: hy, tx: tx, ty: ty, held: false, placed: false, q: 0, b: 0, back: 0 });
      }
    },
    update: function (m, dt) { m.items.forEach(function (it) { if (it.b) it.b = Math.max(0, it.b - dt * 3); if (it.back) { it.x = lerp(it.x, it.hx, 0.3); it.y = lerp(it.y, it.hy, 0.3); it.back = Math.max(0, it.back - dt); } }); },
    timeout: function (m) { m.finish(avg(m.items.map(function (it) { return it.placed ? it.q : 0; }))); },
    ptr: function (m, ty, x, y, L) {
      if (ty === "down") { var it = m.items.filter(function (i) { return !i.placed && dist(x, y, i.x, i.y) < L.s * 0.12; })[0]; if (it) { it.held = true; it.back = 0; m.drag = it; } }
      else if (ty === "move" && m.drag) { m.drag.x = x; m.drag.y = y; }
      else if (ty === "up" && m.drag) {
        var d = m.drag; d.held = false; m.drag = null;
        var e = dist(d.x, d.y, d.tx, d.ty) / L.s, tol = relaxed() ? 1.3 : 1;
        if (e < 0.2) { d.placed = true; d.q = e < 0.045 * tol ? 1 : e < 0.1 * tol ? 0.65 : 0.3; d.x = lerp(d.x, d.tx, 0.6); d.y = lerp(d.y, d.ty, 0.6); d.b = 1; }
        else d.back = 0.4;
        if (m.items.every(function (i) { return i.placed; })) m.finish(avg(m.items.map(function (i) { return i.q; })));
      }
    },
    draw: function (m, ctx, L) {
      plateDraw(ctx, L.cx, L.cy, L.s * 0.32);
      if (m.skewer) { ctx.save(); ctx.strokeStyle = "#c9a26a"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(L.cx - L.s * 0.28, L.cy - L.s * 0.04); ctx.lineTo(L.cx + L.s * 0.28, L.cy - L.s * 0.04); ctx.stroke(); ctx.restore(); }
      var r = L.s * (m.items.length > 1 ? 0.06 : 0.1);
      m.items.forEach(function (it) { if (!it.placed) { ctx.save(); ctx.fillStyle = "rgba(20,20,40,.3)"; ctx.beginPath(); ctx.ellipse(it.tx, it.ty, r, r * 0.75, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); } });
      m.items.forEach(function (it, i) {
        var bob = it.b ? Math.sin(it.b * Math.PI) * 10 : 0, sq = it.b ? 1 - Math.sin(it.b * Math.PI) * 0.18 : 1, y = it.y - bob - (it.held ? 6 : 0);
        if (m.tri) {   // 꾹 눌러 삼각형 주먹밥
          ctx.save(); ctx.translate(it.x, y); ctx.scale(1 / sq, sq);
          ctx.fillStyle = m.col; ctx.strokeStyle = "rgba(40,20,10,.35)"; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r * 0.95, r * 0.7); ctx.lineTo(-r * 0.95, r * 0.7); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#2c3a2a"; ctx.fillRect(-r * 0.4, r * 0.25, r * 0.8, r * 0.45); ctx.restore();
        } else blob(ctx, it.x, y, r, r * 0.75 * sq, cookCol(m.col, 0.35), i + 9);
      });
      var left = m.items.filter(function (i) { return !i.placed; }).length;
      A().label(ctx, left ? "그림자 자리에 끌어다 놓아요 (" + left + ")" : "딱 맞았어요!", L.cx, L.cy + L.s * 0.45, 14);
    },
  };

  // ── 화면 배치 (무대 크기에 따라)
  function layout(w, h) {
    var portrait = h > w * 0.9, top = portrait ? h * 0.18 : h * 0.15;
    var L = { w: w, h: h, portrait: portrait, top: top };
    L.s = Math.min(w * 0.92, (h - top) * 0.92);
    L.cx = w / 2; L.cy = top + (h - top) * 0.5;
    var wide = !portrait && w > h * 1.25;
    L.boardX = wide ? L.cx - L.s * 0.66 : L.cx - L.s * 0.3; L.boardY = wide ? L.cy + L.s * 0.18 : L.cy + L.s * 0.38;
    // 화구 레인지: 산 화구 수만큼 자리
    var n = GB.state.get().burners || 2; L.burners = n;
    var cols = n <= 2 ? 2 : 3, rows = Math.ceil(n / cols);
    L.rw = L.s * (cols === 2 ? 0.62 : 0.84); L.rh = L.s * (rows === 1 ? 0.44 : 0.66);
    L.rx = L.cx - L.rw / 2; L.ry = L.cy - L.rh / 2 - L.s * 0.04;
    var cw = L.rw / cols, ch = (L.rh - 18) / rows, rr = Math.min(cw, ch) * 0.32;
    L.slots = [];
    for (var i = 0; i < n; i++) { var c = i % cols, r = Math.floor(i / cols); L.slots.push({ x: L.rx + cw * (c + 0.5), y: L.ry + ch * (r + 0.55), r: rr }); }
    L.useSlot = rows > 1 ? Math.min(n - 1, cols + 1) : 0;   // 손 닿기 쉬운 자리
    L.ovenX = L.cx + L.s * 0.14; L.ovenY = L.cy - L.s * 0.04;
    L.dialX = L.cx - L.s * 0.28; L.dialY = L.cy - L.s * 0.1;
    if (!wide) { L.dialX = L.cx - L.s * 0.3; L.dialY = L.cy - L.s * 0.16; }
    return L;
  }

  // ── 진행
  var st = null, STEPS = [], L = null;

  function stars(results) {
    var perfect = results.filter(function (r) { return r === "완벽"; }).length;
    var miss = results.filter(function (r) { return r === "아쉬움"; }).length;
    var s = 2;                                   // 기본 ★2
    if (perfect >= Math.ceil(results.length / 2) && miss === 0) s += 1;   // 아쉬움 없이 완벽이 절반 이상이면 ★+1
    if (miss >= 2) s -= 1;                       // 아쉬움 2개 이상 ★-1
    return Math.max(1, Math.min(3, s));
  }

  function startStep(i) { st.i = i; st.m = makeMotion(STEPS[i], L); st.gap = 0; scene.panel(); }
  function afterStep() {
    var r = st.m.res;
    st.results.push(r); st.flash = { text: r, t: 1 };
    if (r === "완벽" && navigator.vibrate) { try { navigator.vibrate(30); } catch (e) {} }
    if (st.results.length >= STEPS.length) { st.finished = true; st.serve = 0; st.sc = stars(st.results); scene.panel(); finishDish(); return; }
    st.gap = 0.9;   // 잠깐 평가를 보여 주고 다음 동작
    scene.panel();
  }
  function finishDish() {
    var sc = st.sc, me = st;
    setTimeout(function () {
      if (st !== me || GB.current !== scene) return;
      var count = function (k) { return st.results.filter(function (x) { return x === k; }).length; };
      GB.ui.balloon({
        title: st.name + " 완성 " + "★".repeat(sc),
        text: "완벽 " + count("완벽") + " · 좋음 " + count("좋음") + " · 아쉬움 " + count("아쉬움"),
        closable: false,
        buttons: [{ label: st.uid ? "손님에게 내기" : "가게로 가기", cls: "primary", onClick: function () {
          GB.go("shop", st.uid ? { cooked: { uid: st.uid, stars: sc } } : {});
        } }],
      });
    }, 1300);
  }

  var scene = {
    title: "조리",
    assetGroup: "cook",
    enter: function (p) {
      p = p || {};
      var dishId = p.dish || "dish_comet_dumpling", d = GB.data.DISH[dishId];
      STEPS = stepsFor(dishId);
      scene._dish = dishId;
      st = { uid: p.uid || null, dish: dishId, name: p.name || (d ? d.name : "요리"), results: [], finished: false, flash: null, i: 0, gap: 0 };
      var sz = GB.stage.size(); L = layout(sz.w, sz.h);
      startStep(0);
    },
    resize: function (w, h) {
      if (!st) return;
      L = layout(w, h);
      if (!st.finished && st.m && !st.m.done && st.m.t < 0.05 && st.m.placed !== true) st.m = makeMotion(STEPS[st.i], L);
    },
    panel: function () {
      if (!st) return;
      var ui = GB.ui, s = GB.state.get();
      var list = ui.el("div", { class: "list" });
      STEPS.forEach(function (sp, k) {
        var r = st.results[k], now = k === st.results.length && !st.finished;
        list.appendChild(ui.el("div", { class: "list-item" + (now ? " total" : "") }, [
          ui.el("span", { text: (k + 1) + ". " + sp.name }),
          ui.el("span", { class: r === "완벽" ? "pos" : r === "아쉬움" ? "neg" : "", text: r || (now ? "지금" : "") }),
        ]));
      });
      var cur = STEPS[Math.min(st.i, STEPS.length - 1)];
      ui.setPanel([
        ui.title(st.name),
        list,
        st.finished ? ui.text("다 됐어요! 접시에 담는 중…") : ui.el("div", { class: "boss-note" }, [ui.el("div", { class: "who", text: cur.name }), ui.el("div", { text: HINT[cur.kind] })]),
        ui.el("div", { class: "spacer" }),
        ui.el("div", { class: "sticky-bottom" }, [
          ui.text("조리 빠르기"),
          ui.segmented([{ label: "보통", value: false }, { label: "느긋하게", value: true }], !!s.relaxedCook, function (v) { s.relaxedCook = v; GB.state.save(); }),
          st.finished ? null : ui.button(st.uid ? "지점장에게 맡기기" : "가게로 돌아가기", function () {
            if (st.uid) GB.go("shop", { cancelCook: st.uid }); else GB.go("shop", {});
          }, "small"),
        ]),
      ]);
    },
    update: function (dt) {
      if (!st) return false;
      if (st.flash) { st.flash.t -= dt; if (st.flash.t <= 0) st.flash = null; }
      if (st.finished) { st.serve = Math.min(1, (st.serve || 0) + dt * 1.6); return true; }
      if (st.gap > 0) { st.gap -= dt; if (st.gap <= 0) startStep(st.i + 1); return true; }
      if (st.m) { st.m.update(dt); if (st.m.done) afterStep(); }
      return true;
    },
    pointer: function (ty, x, y) { if (st && !st.finished && st.gap <= 0 && st.m) st.m.ptr(ty, x, y); },
    draw: function (ctx, w, h, t) {
      if (!st) return;
      if (!L || L.w !== w || L.h !== h) L = layout(w, h);
      var a = A();
      ctx.save(); var g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#2a2f4a"); g.addColorStop(1, "#1a1d30"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "rgba(255,255,255,.05)"; ctx.fillRect(0, L.top - 2, w, 2); ctx.restore();
      // 위: 목표 요리 + 단계 점
      var th = L.top * 0.8, tx = Math.max(th * 0.7, L.portrait ? w * 0.14 : w * 0.08);
      a.draw(ctx, st.dish, tx, L.top * 0.5, th * 1.3, th, { shape: "round", fit: true, labelSize: 11 });
      ctx.save(); ctx.fillStyle = "#fff"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.font = GB.font(Math.max(16, Math.min(24, w * 0.04)));
      ctx.fillText(st.name, tx + th * 0.8, L.top * 0.34); ctx.restore();
      STEPS.forEach(function (sp, k) {
        var dx = tx + th * 0.8 + 9 + k * 30, dy = L.top * 0.7, r = st.results[k];
        ctx.save(); ctx.fillStyle = r === "완벽" ? "#ffd36b" : r === "좋음" ? "#8be8a8" : r === "아쉬움" ? "#ff9aa6" : k === st.i ? "#fff" : "rgba(255,255,255,.3)";
        ctx.beginPath(); ctx.arc(dx, dy, k === st.i && !r ? 9 : 7, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      });
      if (st.finished) {   // 완성: 접시에 툭 떨어지며 살짝 튕김
        var p = st.serve, bounce = p < 0.6 ? (1 - p / 0.6) * L.s * 0.4 : Math.abs(Math.sin((p - 0.6) * 10)) * (1 - p) * L.s * 0.06;
        plateDraw(ctx, L.cx, L.cy + L.s * 0.08, L.s * 0.38);
        a.draw(ctx, st.dish, L.cx, L.cy - bounce, L.s * 0.6, L.s * 0.48, { shape: "round", fit: true });
        for (var k2 = 0; k2 < 8; k2++) { var an = k2 / 8 * Math.PI * 2 + t; ctx.save(); ctx.globalAlpha = 0.6 * p; ctx.fillStyle = "#ffe9a8"; ctx.beginPath(); ctx.arc(L.cx + Math.cos(an) * L.s * 0.36, L.cy + Math.sin(an) * L.s * 0.24, 5, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
        a.label(ctx, st.name + " " + "★".repeat(st.sc || 2), L.cx, L.cy + L.s * 0.42, 16);
      } else if (st.m) {
        st.m.draw(ctx, t);
        if (st.m.placed && st.gap <= 0 && !st.m.done) hgauge(ctx, w * 0.2, L.top + 8, w * 0.6, 8, 1 - st.m.t / st.m.limit, []);   // 남은 시간
        a.label(ctx, (st.i + 1) + "단계 · " + STEPS[st.i].name, L.cx, L.top + 34, 15);
      }
      if (st.flash) {
        ctx.save(); ctx.globalAlpha = Math.min(1, st.flash.t * 2); ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillStyle = st.flash.text === "완벽" ? "#ffd98a" : st.flash.text === "좋음" ? "#c4f5d3" : "#ffc2ca";
        ctx.font = GB.font(Math.max(28, L.s * 0.1));
        ctx.fillText(st.flash.text + "!", L.cx, L.cy - L.s * 0.3 - (1 - st.flash.t) * 30);
        ctx.restore();
      }
    },
  };
  scene._kinds = KINDS; scene._recipes = R;
  scene._layout = function () { return L; }; scene._st = function () { return st; }; scene._steps = function () { return STEPS; };
  return scene;
})();
