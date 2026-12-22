/* 저녁 영업 — 마름모(아이소) 가게
   전체 자리 11×9칸 중 1단계는 5×4칸만 열림 (나머지 점선 = 빈 점포)
   홀 / 주방(왼쪽 뒤) / 식자재 창고(왼쪽 앞)를 낮은 벽으로 나눔 */
GB.scenes.shop = (function () {
  var FULL = { cols: 11, rows: 9 };
  var OPEN = { cols: 5, rows: 4 };                 // 1단계
  var ZONES = function (gx, gy) {
    if (gx <= 1 && gy <= 1) return "kitchen";
    if (gx <= 1 && gy >= 2) return "storage";
    return "hall";
  };
  // 가구 (칸 좌표 gx, gy). 이 칸은 못 지나감
  var FURN = [
    { id: "furn_stove_fire", gx: 0, gy: 0, h: 1.0 },
    { id: "furn_prep_table", gx: 1, gy: 0, h: 0.8 },
    { id: "furn_sink", gx: 0, gy: 1, h: 0.8 },
    { id: "furn_shelf", gx: 0, gy: 2, h: 1.5 },
    { id: "furn_fridge", gx: 0, gy: 3, h: 1.4 },
    { id: "furn_crate", gx: 1, gy: 3, h: 0.6 },
    { id: "furn_pass_counter", gx: 2, gy: 0, h: 0.9 },
    { id: "furn_menu_board", gx: 3, gy: 0, h: 1.3 },
    { id: "furn_counter", gx: 4, gy: 0, h: 0.9 },
    { id: "furn_table_round", gx: 3, gy: 1, h: 0.7 },
    { id: "furn_table_round", gx: 3, gy: 3, h: 0.7 },
  ];
  // 손님 자리 (의자 칸) — 의자 칸은 지나갈 수 있고, 손님이 앉음
  var SEATS = [
    { gx: 4, gy: 1, table: [3, 1] },
    { gx: 2, gy: 3, table: [3, 3] },
    { gx: 2, gy: 1, table: [3, 1] },
  ];
  var ENTRY = { gx: 4, gy: 3 }, OUTSIDE = { gx: 4, gy: 4.6 };
  var CUSTOMER_IDS = ["cus_terran_01", "cus_krag_01", "cus_terran_02", "cus_lumina_01"];
  var MENU = [{ dish: "dish_comet_dumpling", name: "별똥별 만두", price: 40 }];
  var MAX_GUESTS = 6;

  var geo = { tw: 40, th: 20, ox: 0, oy: 0 };
  var rt = null;     // 영업 중 상태 (조리 화면에 다녀와도 유지)

  function freshRuntime() {
    return { open: false, done: false, guests: [], spawned: 0, spawnTimer: 1.2, nextId: 1, sales: 0, served: 0,
             nari: { gx: 2.3, gy: 2.0, path: [], task: null } };
  }

  function blocked(gx, gy) {
    if (gx < 0 || gy < 0 || gx >= OPEN.cols || gy >= OPEN.rows) return true;
    if (ZONES(gx, gy) !== "hall") return true;
    return FURN.some(function (f) { return f.gx === gx && f.gy === gy; });
  }

  // 칸 길찾기 (홀 안)
  function path(from, to) {
    var key = function (x, y) { return x + "," + y; };
    var start = [Math.round(from.gx), Math.round(from.gy)];
    var q = [start], prev = {}; prev[key(start[0], start[1])] = null;
    while (q.length) {
      var c = q.shift();
      if (c[0] === to.gx && c[1] === to.gy) break;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var nx = c[0] + d[0], ny = c[1] + d[1], k = key(nx, ny);
        if (k in prev) return;
        if (blocked(nx, ny) && !(nx === to.gx && ny === to.gy)) return;
        prev[k] = c; q.push([nx, ny]);
      });
    }
    var out = [], cur = [to.gx, to.gy];
    if (!(key(cur[0], cur[1]) in prev)) return [];
    while (cur) { out.unshift({ gx: cur[0], gy: cur[1] }); cur = prev[key(cur[0], cur[1])]; }
    return out.slice(1);
  }

  function iso(gx, gy) { return { x: geo.ox + (gx - gy) * geo.tw / 2, y: geo.oy + (gx + gy) * geo.th / 2 }; }
  function cellCenter(gx, gy) { var p = iso(gx, gy); return { x: p.x, y: p.y + geo.th / 2 }; }

  function fit(w, h) {
    // 열린 칸이 가운데 오도록, 둘레 1칸(빈 점포)이 살짝 보이게 맞춤
    var vc = OPEN.cols + 1, vr = OPEN.rows + 1, span = vc + vr;
    var tw = Math.min(w * 0.96 / (span / 2), (h * 0.9) / (span / 4 + 0.75));
    geo.tw = tw; geo.th = tw / 2;
    var wallH = tw * 0.75;
    var openH = (OPEN.cols + OPEN.rows) * geo.th / 2;
    geo.ox = w / 2 - (OPEN.cols - OPEN.rows) * tw / 4;
    geo.oy = (h - openH - wallH) / 2 + wallH;
  }

  function poly(ctx, pts) { ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y); ctx.closePath(); }
  function tile(ctx, gx, gy, fill, stroke, dash) {
    var t = iso(gx, gy), hw = geo.tw / 2, hh = geo.th / 2;
    poly(ctx, [t, { x: t.x + hw, y: t.y + hh }, { x: t.x, y: t.y + geo.th }, { x: t.x - hw, y: t.y + hh }]);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.save(); if (dash) ctx.setLineDash(dash); ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); ctx.restore(); }
  }
  function wall(ctx, a, b, hgt, fill) {
    poly(ctx, [a, b, { x: b.x, y: b.y - hgt }, { x: a.x, y: a.y - hgt }]);
    ctx.fillStyle = fill; ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1; ctx.stroke();
  }
  // 가구: 그림이 있으면 그림, 없으면 칸 크기에 맞춘 마름모 상자 + ID
  function furniture(ctx, f) {
    var A = GB.assets, rec = A.load(f.id), c = cellCenter(f.gx, f.gy);
    var hgt = geo.tw * 0.42 * f.h;
    if (rec.ok) { A.draw(ctx, f.id, c.x, c.y + geo.th * 0.5, geo.tw, geo.tw * rec.img.height / rec.img.width, { anchor: "bottom" }); return; }
    var k = 0.78, hw = geo.tw / 2 * k, hh = geo.th / 2 * k;
    var top = { x: c.x, y: c.y - hh - hgt }, R = { x: c.x + hw, y: c.y - hgt }, B = { x: c.x, y: c.y + hh - hgt }, L = { x: c.x - hw, y: c.y - hgt };
    var base = A.kindOf(f.id).fill;
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 1;
    poly(ctx, [L, B, { x: B.x, y: B.y + hgt }, { x: L.x, y: L.y + hgt }]); ctx.fillStyle = shade(base, -0.18); ctx.fill(); ctx.stroke();
    poly(ctx, [B, R, { x: R.x, y: R.y + hgt }, { x: B.x, y: B.y + hgt }]); ctx.fillStyle = shade(base, -0.32); ctx.fill(); ctx.stroke();
    poly(ctx, [top, R, B, L]); ctx.fillStyle = shade(base, 0.12); ctx.fill(); ctx.stroke();
    ctx.restore();
    if (GB.layout.settings().showIds !== false) A.label(ctx, f.id.replace(/^furn_/, ""), c.x, c.y - hgt + 2, 11, geo.tw * 1.1);
  }
  function shade(hex, amt) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    var f = function (v) { return Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt))); };
    return "rgb(" + f(r) + "," + f(g) + "," + f(b) + ")";
  }
  function floorColor(zone, gx, gy) {
    var odd = (gx + gy) % 2;
    if (zone === "kitchen") return odd ? "#8d93a6" : "#9aa0b3";
    if (zone === "storage") return odd ? "#7a6450" : "#856d58";
    return odd ? "#c49a6c" : "#cfa676";
  }

  function spawnGuest() {
    var free = SEATS.filter(function (s) { return !rt.guests.some(function (g) { return g.seat === s && g.state !== "leaving"; }); });
    if (!free.length) return false;
    var seat = free[Math.floor(Math.random() * free.length)];
    var g = { uid: rt.nextId++, id: CUSTOMER_IDS[(rt.spawned) % CUSTOMER_IDS.length], gx: OUTSIDE.gx, gy: OUTSIDE.gy,
              seat: seat, path: [ENTRY].concat(path(ENTRY, seat)), state: "walking", timer: 0, order: MENU[0], stars: 0 };
    rt.guests.push(g); rt.spawned++;
    return true;
  }

  function step(ent, dt, speed) {
    if (!ent.path.length) return true;
    var tgt = ent.path[0];
    var dx = tgt.gx - ent.gx, dy = tgt.gy - ent.gy, d = Math.hypot(dx, dy), v = speed * dt;
    if (d <= v) { ent.gx = tgt.gx; ent.gy = tgt.gy; ent.path.shift(); return !ent.path.length; }
    ent.gx += dx / d * v; ent.gy += dy / d * v;
    return false;
  }

  var scene = {
    title: "저녁 영업",
    assetGroup: "shop",
    enter: function (p) {
      var s = GB.state.get();
      s.phase = "저녁";
      if (!rt || rt.day !== s.day) { rt = freshRuntime(); rt.day = s.day; }
      // 조리 화면에서 돌아옴
      if (p && p.cooked) {
        var g = rt.guests.filter(function (x) { return x.uid === p.cooked.uid; })[0];
        if (g) { g.state = "served"; g.stars = p.cooked.stars; deliver(g); }
      }
      this.panel();
    },
    panel: function () {
      var ui = GB.ui, s = GB.state.get();
      var nodes = [ui.title(s.day + "일차 저녁 영업")];
      if (!rt.open && !rt.done) {
        nodes.push(ui.text("가게는 1단계 노점이에요. 홀·주방·창고가 낮은 벽으로 나뉘어 있어요. 점선 칸은 빈 점포(넓히기 ₵2,000)예요."));
        nodes.push(ui.el("div", { class: "spacer" }));
        nodes.push(ui.button("가게 문 열기", function () { rt.open = true; scene.panel(); }, "primary"));
      } else {
        nodes.push(ui.text("손님 " + rt.spawned + "/" + MAX_GUESTS + " · 오늘 매출 " + ui.won(rt.sales)));
        var waiting = rt.guests.filter(function (g) { return g.state === "ordered"; });
        var list = ui.el("div", { class: "list" });
        if (!waiting.length) list.appendChild(ui.el("div", { class: "list-item", text: rt.done ? "오늘 손님은 다 왔어요" : "주문을 기다리는 중…" }));
        waiting.forEach(function (g) {
          list.appendChild(ui.el("div", { class: "list-item" }, [
            ui.el("span", { text: g.order.name + " · " + g.id }),
            ui.el("span", { style: "display:flex;gap:6px" }, [
              ui.button("직접", function () { g.state = "cooking"; GB.go("cook", { uid: g.uid, dish: g.order.dish, name: g.order.name }); }, "small primary"),
              ui.button("맡기기", function () {
                // 직원에게 맡기면 품질은 운 (★1~3) — 섞는 방식의 자리
                g.state = "served"; g.stars = 1 + Math.floor(Math.random() * 3); deliver(g); scene.panel();
              }, "small"),
            ]),
          ]));
        });
        nodes.push(list);
        nodes.push(ui.el("div", { class: "spacer" }));
        nodes.push(ui.button("영업 마치기", function () {
          var busy = rt.guests.filter(function (g) { return g.state !== "leaving"; }).length;
          var finish = function () { var s = GB.state.get(); s.today.sales += rt.sales; s.today.served += rt.served; rt = null; GB.go("settle"); };
          if (busy) ui.confirm("영업을 마칠까요?", "아직 가게에 손님이 " + busy + "명 있어요. 지금 닫으면 그 손님들은 돈을 안 내고 가요.", "닫기", finish);
          else finish();
        }, rt.done && !rt.guests.length ? "primary" : ""));
      }
      ui.setPanel(nodes);
    },
    resize: function (w, h) { fit(w, h); },
    update: function (dt) {
      if (!rt) return false;
      if (rt.open && !rt.done) {
        rt.spawnTimer -= dt;
        if (rt.spawnTimer <= 0) {
          if (spawnGuest()) rt.spawnTimer = 5 + Math.random() * 3; else rt.spawnTimer = 1.5;
          if (rt.spawned >= MAX_GUESTS) rt.done = true;
          scene.panel();
        }
      }
      var changed = false;
      rt.guests.forEach(function (g) {
        if (g.state === "walking") { if (step(g, dt, 1.6)) { g.state = "ordered"; changed = true; } }
        else if (g.state === "eating") { g.timer -= dt; if (g.timer <= 0) { pay(g); g.state = "leaving"; g.path = path(g.seat, ENTRY).concat([OUTSIDE]); changed = true; } }
        else if (g.state === "leaving") { if (step(g, dt, 1.8)) g.gone = true; }
      });
      var before = rt.guests.length;
      rt.guests = rt.guests.filter(function (g) { return !g.gone; });
      if (before !== rt.guests.length) changed = true;
      // 서빙 직원 나리
      var n = rt.nari;
      if (n.path.length) { if (step(n, dt, 2.4) && n.task) { var t = n.task; n.task = null; t(); } }
      if (changed) scene.panel();
      return true;
    },
    draw: function (ctx, w, h, t) {
      if (!rt) return;
      var A = GB.assets;
      GB.drawStars(ctx, w, h, t, 5);
      // 1) 바닥: 잠긴 칸(점선) → 열린 칸
      for (var gy = 0; gy < FULL.rows; gy++) for (var gx = 0; gx < FULL.cols; gx++) {
        var open = gx < OPEN.cols && gy < OPEN.rows;
        if (open) tile(ctx, gx, gy, floorColor(ZONES(gx, gy), gx, gy), "rgba(0,0,0,.18)");
        else tile(ctx, gx, gy, "rgba(255,255,255,.03)", "rgba(255,255,255,.28)", [4, 4]);
      }
      var lockC = cellCenter(OPEN.cols + 1, OPEN.rows - 1);
      A.label(ctx, "빈 점포 · 넓히기 ₵2,000", lockC.x, lockC.y, Math.max(12, geo.tw * 0.24), geo.tw * 4);
      // 2) 뒷벽 두 면
      var wallH = geo.tw * 0.75;
      wall(ctx, iso(0, 0), iso(0, OPEN.rows), wallH, "#5a4a6e");
      wall(ctx, iso(0, 0), iso(OPEN.cols, 0), wallH, "#6b5a80");
      // 창문 (코드로 그리는 부분)
      var wa = iso(3, 0), wb = iso(4, 0);
      ctx.save(); poly(ctx, [{ x: wa.x + 4, y: wa.y - wallH * 0.75 }, { x: wb.x - 4, y: wb.y - wallH * 0.75 }, { x: wb.x - 4, y: wb.y - wallH * 0.3 }, { x: wa.x + 4, y: wa.y - wallH * 0.3 }]);
      ctx.fillStyle = "#1a2250"; ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
      // 4) 깊이 순서대로: 낮은 칸막이, 가구, 사람
      var items = [];
      items.push({ d: 2.0 + 0.5, f: function () { wall(ctx, iso(2, 0), iso(2, 2), wallH * 0.28, "#7d6b91"); } });
      items.push({ d: 2 + 2 + 0.5, f: function () { wall(ctx, iso(2, 2), iso(2, 4), wallH * 0.28, "#7d6b91"); } });
      items.push({ d: 0 + 2 + 0.4, f: function () { wall(ctx, iso(0, 2), iso(1, 2), wallH * 0.28, "#7d6b91"); } });
      FURN.forEach(function (f) {
        items.push({ d: f.gx + f.gy + 1, f: function () {
          furniture(ctx, f);
        } });
      });
      var person = function (id, gx, gy, bob) {
        items.push({ d: gx + gy + 1.2, f: function () {
          var c = cellCenter(gx, gy);
          A.draw(ctx, id, c.x, c.y + geo.th * 0.2 + bob, geo.tw * 0.42, geo.tw * 0.8, { anchor: "bottom", shape: "char", labelSize: 11,
            showId: GB.layout.settings().showIds !== false, text: id.replace(/^(chr|cus)_/, "") });
        } });
      };
      person("chr_owner_cook", 1, 1, Math.sin(t * 6) * 1.5);
      person("chr_nari_tray", rt.nari.gx, rt.nari.gy, 0);
      rt.guests.forEach(function (g) {
        var bob = g.state === "walking" || g.state === "leaving" ? Math.abs(Math.sin(t * 10 + g.uid)) * -3 : 0;
        person(g.id, g.gx, g.gy, bob);
        // 말풍선 기분 아이콘 (코드로 그림)
        if (g.state === "ordered" || g.state === "eating") {
          items.push({ d: g.gx + g.gy + 1.3, f: function () {
            var c = cellCenter(g.gx, g.gy), y = c.y - geo.tw * 1.05;
            ctx.save(); ctx.fillStyle = "#fff";
            ctx.beginPath(); ctx.ellipse(c.x, y, geo.tw * 0.26, geo.tw * 0.18, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#2a1606"; ctx.font = "700 " + Math.max(11, geo.tw * 0.2) + "px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
            ctx.fillText(g.state === "ordered" ? "🍜" : "★" + g.stars, c.x, y + 1); ctx.restore();
          } });
        }
      });
      items.sort(function (a, b) { return a.d - b.d; });
      items.forEach(function (it) { it.f(); });
      // 구역 이름 (벽에 붙은 이름표)
      [["주방", 0, 1], ["창고", 0, 3], ["홀", 4.55, 0]].forEach(function (z) {
        var p = iso(z[1], z[2]); A.label(ctx, z[0], p.x, p.y - wallH * 0.62, 13);
      });
      if (!rt.open) A.label(ctx, "문 열기 전", w / 2, h - 20, 14);
    },
    tap: function (x, y) {
      if (!rt) return;
      var hit = rt.guests.filter(function (g) {
        var c = cellCenter(g.gx, g.gy);
        return Math.abs(x - c.x) < geo.tw * 0.35 && y < c.y + geo.th * 0.3 && y > c.y - geo.tw;
      })[0];
      if (hit) {
        var msg = { walking: "자리로 가는 중", ordered: hit.order.name + " 주문을 기다려요", cooking: "요리를 기다려요", served: "음식이 가는 중", eating: "맛있게 먹는 중 ★" + hit.stars, leaving: "돌아가는 중" }[hit.state];
        GB.ui.toast(hit.id + " · " + msg);
      }
    },
  };

  function deliver(g) {
    // 나리가 배식구에서 받아 손님에게 가져다 줌
    var n = rt.nari;
    var near = { gx: Math.max(2, g.seat.gx - (g.seat.gx > 2 ? 1 : 0)), gy: g.seat.gy === 3 ? 2 : g.seat.gy + 1 };
    if (blocked(near.gx, near.gy)) near = { gx: 2, gy: 2 };
    n.path = path({ gx: Math.round(n.gx), gy: Math.round(n.gy) }, near);
    n.task = function () {
      g.state = "eating"; g.timer = 4;
      n.path = path(near, { gx: 2, gy: 2 });
    };
    if (!n.path.length) n.task();
  }

  function pay(g) {
    var mult = { 1: 0.8, 2: 1, 3: 1.25 }[g.stars] || 1;
    var amount = Math.round(g.order.price * mult);
    rt.sales += amount; rt.served++;
    GB.state.addCash(amount);
    GB.ui.toast(g.order.name + " ★" + g.stars + " · " + GB.ui.won(amount) + " 받았어요", 1200);
  }

  return scene;
})();
