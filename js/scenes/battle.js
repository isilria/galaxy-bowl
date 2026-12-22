/* 칸 위 턴제 전투 (엑스컴 방식) — 0단계 자리 잡기
   - 칸: 가로 배치 8×6, 세로 배치 6×8 (같은 판을 돌려서 보여 줌, 우리 편은 왼쪽/아래)
   - 행동력 4: 이동 1칸 1점, 공격 2점
   - 명중: 근접 90 / 총 80, 사거리 끝 −10, 반 엄폐 −25, 완전 엄폐 −50, 빗나가도 30% 스침(피해 절반)
   능력치는 기획서 '파티 4명'·'몬스터 8종' 표 기준, 무기 사거리는 임시 */
GB.scenes.battle = (function () {
  var W = 8, H = 6;              // 기준 판(가로 배치 좌표)
  var COVER = [                  // 엄폐물: half=반 엄폐, full=완전 엄폐
    { id: "cover_crate", x: 3, y: 1, kind: "half" },
    { id: "cover_crate", x: 4, y: 4, kind: "half" },
    { id: "cover_pipe_big", x: 3, y: 3, kind: "full" },
    { id: "cover_pipe_big", x: 5, y: 0, kind: "full" },
  ];
  function makeUnits() {
    return [
      { id: "chr_owner_attack", name: "사장님", team: "us", x: 0, y: 2, hp: 80, max: 80, atk: 10, def: 3, move: 3, range: 1, gun: false },
      { id: "chr_rock_attack", name: "바위돌", team: "us", x: 0, y: 3, hp: 120, max: 120, atk: 14, def: 6, move: 2, range: 1, gun: false },
      { id: "chr_ciel_attack", name: "시엘", team: "us", x: 1, y: 4, hp: 60, max: 60, atk: 7, def: 2, move: 4, range: 4, gun: true },
      { id: "chr_nari_attack", name: "나리", team: "us", x: 1, y: 1, hp: 70, max: 70, atk: 9, def: 3, move: 4, range: 3, gun: true },
      { id: "mon_pipe_rat", name: "배관쥐", team: "them", x: 6, y: 1, hp: 30, max: 30, atk: 8, def: 0, move: 3, range: 1, loot: "ing_pipe_rat_meat" },
      { id: "mon_pipe_rat", name: "배관쥐", team: "them", x: 7, y: 3, hp: 30, max: 30, atk: 8, def: 0, move: 3, range: 1, loot: "ing_pipe_rat_meat" },
      { id: "mon_spore_puff", name: "버섯몬", team: "them", x: 6, y: 4, hp: 40, max: 40, atk: 7, def: 1, move: 2, range: 1, loot: "ing_spore_mushroom" },
      { id: "mon_rust_snail", name: "녹슨 달팽이", team: "them", x: 5, y: 2, hp: 60, max: 60, atk: 9, def: 4, move: 1, range: 1, loot: "ing_rust_snail" },
    ].map(function (u, i) { u.uid = i; u.ap = 4; u.down = false; return u; });
  }

  var b = null;       // 전투 상태
  var g = { cs: 40, ox: 0, oy: 0, cols: W, rows: H };

  // 기준 좌표 ↔ 화면 칸
  function portrait() { return GB.layout.mode() === "portrait"; }
  function toView(x, y) { return portrait() ? { c: y, r: W - 1 - x } : { c: x, r: y }; }
  function fromView(c, r) { return portrait() ? { x: W - 1 - r, y: c } : { x: c, y: r }; }
  function cellXY(x, y) { var v = toView(x, y); return { x: g.ox + (v.c + 0.5) * g.cs, y: g.oy + (v.r + 0.5) * g.cs }; }

  function coverAt(x, y) { return COVER.filter(function (c) { return c.x === x && c.y === y; })[0]; }
  function unitAt(x, y) { return b.units.filter(function (u) { return !u.down && u.x === x && u.y === y; })[0]; }
  function inside(x, y) { return x >= 0 && y >= 0 && x < W && y < H; }

  function reach(u) {     // 갈 수 있는 칸과 드는 행동력
    var res = {}, q = [[u.x, u.y, 0]], maxSteps = Math.min(u.ap, u.move + (u.team === "us" ? 99 : 0));
    if (u.team === "us") maxSteps = u.ap;  // 우리 편: 행동력만큼 (이동력은 1점당 칸 수 1)
    res[u.x + "," + u.y] = 0;
    while (q.length) {
      var c = q.shift();
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var nx = c[0] + d[0], ny = c[1] + d[1], k = nx + "," + ny, cost = c[2] + 1;
        if (!inside(nx, ny) || coverAt(nx, ny) || unitAt(nx, ny) || cost > maxSteps || (k in res)) return;
        res[k] = cost; q.push([nx, ny, cost]);
      });
    }
    delete res[u.x + "," + u.y];
    return res;
  }
  function dist(a, c) { return Math.abs(a.x - c.x) + Math.abs(a.y - c.y); }

  // 공격하는 쪽에서 본 상대의 엄폐 (상대 바로 옆, 공격자 쪽 칸)
  function coverFor(att, tgt) {
    if (dist(att, tgt) <= 1) return null;          // 바로 옆은 엄폐 무시
    var best = null;
    var dx = Math.sign(att.x - tgt.x), dy = Math.sign(att.y - tgt.y);
    [[dx, 0], [0, dy]].forEach(function (d) {
      if (!d[0] && !d[1]) return;
      var c = coverAt(tgt.x + d[0], tgt.y + d[1]);
      if (c && (!best || c.kind === "full")) best = c;
    });
    return best;
  }
  function hitChance(att, tgt) {
    var base = att.team === "them" ? 75 : (att.gun ? 80 : 90);
    if (att.range > 1 && dist(att, tgt) === att.range) base -= 10;
    var c = coverFor(att, tgt);
    if (c) base -= c.kind === "full" ? 50 : 25;
    if (att.gun && dist(att, tgt) === 1) base -= 0;   // 총은 바로 옆에서 위력 0.7배 (피해에서)
    return Math.max(5, Math.min(100, base + (att.streak || 0) * 10));
  }
  function targets(u) {
    if (u.ap < 2) return [];
    return b.units.filter(function (t) { return !t.down && t.team !== u.team && dist(u, t) <= u.range; });
  }

  function floatText(x, y, text, color) { b.floats.push({ x: x, y: y, text: text, color: color, t: 1.1 }); }

  function attack(att, tgt) {
    var chance = hitChance(att, tgt), roll = Math.random() * 100;
    var p = cellXY(tgt.x, tgt.y), dmg = 0, label;
    var base = Math.max(1, att.atk * (att.gun && dist(att, tgt) === 1 ? 0.7 : 1) - tgt.def) * (0.9 + Math.random() * 0.2);
    if (roll < chance) {
      att.streak = 0;
      var crit = Math.random() < (coverFor(att, tgt) ? 0.1 : 0.4);   // 엄폐 없으면 측면 치명 +30%
      dmg = Math.round(base * (crit ? 1.5 : 1));
      label = (crit ? "치명! " : "") + dmg;
    } else if (Math.random() < 0.3) {
      att.streak = 0;
      dmg = Math.round(base * 0.5); label = "스침 " + dmg;
    } else {
      att.streak = (att.streak || 0) + 1; label = "빗나감";
    }
    tgt.hp = Math.max(0, tgt.hp - dmg);
    floatText(p.x, p.y - g.cs * 0.4, label, dmg ? "#ffd98a" : "#ffffff");
    if (tgt.hp <= 0) {
      tgt.down = true;
      floatText(p.x, p.y, tgt.team === "us" ? "기절" : "쓰러짐", "#ffc2ca");
      if (tgt.loot) b.loot.push(tgt.loot);
    }
    att.ap -= 2;
    checkEnd();
  }

  function checkEnd() {
    var usLeft = b.units.some(function (u) { return u.team === "us" && !u.down; });
    var themLeft = b.units.some(function (u) { return u.team === "them" && !u.down; });
    if (themLeft && usLeft) return;
    b.over = true;
    var s = GB.state.get();
    setTimeout(function () {
      if (!usLeft) {
        GB.ui.balloon({ title: "모두 기절했어요", text: "죽지는 않아요. 가방에서 재료 하나만 들고 돌아와요. 저녁 영업은 그대로 해요.", closable: false,
          buttons: [{ label: "가게로", cls: "primary", onClick: function () { keepLoot(1); GB.go("shop"); } }] });
      } else {
        GB.ui.balloon({ title: "원정 성공!", text: "얻은 재료 " + b.loot.length + "개를 창고에 넣었어요.", closable: false,
          buttons: [{ label: "가게로", cls: "primary", onClick: function () { keepLoot(99); GB.go("shop"); } }] });
      }
    }, 700);
    function keepLoot(n) { b.loot.slice(0, n).forEach(function (id) { s.stock[id] = (s.stock[id] || 0) + 1; s.today.loot.push(id); }); }
  }

  function enemyTurn() {
    b.busy = true; b.selected = null;
    var foes = b.units.filter(function (u) { return u.team === "them" && !u.down; });
    var i = 0;
    (function next() {
      if (b.over) return;
      if (i >= foes.length) {
        b.units.forEach(function (u) { if (u.team === "us") u.ap = Math.min(5, 4 + Math.min(1, u.ap)); });  // 남은 1점 이월
        b.turn++; b.busy = false; GB.ui.toast(b.turn + "번째 차례 · 우리 편"); scene.panel(); return;
      }
      var m = foes[i++]; m.ap = 4;
      var heroes = b.units.filter(function (u) { return u.team === "us" && !u.down; });
      heroes.sort(function (a, c) { return dist(m, a) - dist(m, c); });
      var tgt = heroes[0];
      if (tgt && dist(m, tgt) > m.range) {
        // 이동력만큼 가장 가까워지는 칸으로
        var r = reach(m), best = null, bestD = dist(m, tgt);
        Object.keys(r).forEach(function (k) {
          if (r[k] > m.move) return;
          var p = k.split(",").map(Number), d = Math.abs(p[0] - tgt.x) + Math.abs(p[1] - tgt.y);
          if (d < bestD) { bestD = d; best = p; }
        });
        if (best) { m.x = best[0]; m.y = best[1]; }
      }
      setTimeout(function () {
        if (tgt && !tgt.down && dist(m, tgt) <= m.range) attack(m, tgt);
        setTimeout(next, 450);
      }, 350);
    })();
  }

  var scene = {
    title: "원정 · 배관구역",
    debug: function () { return { b: b, cellXY: cellXY, reach: reach, targets: targets, hitChance: hitChance }; },   // 점검용
    assetGroup: "battle",
    enter: function () {
      b = { units: makeUnits(), selected: null, turn: 1, floats: [], loot: [], over: false, busy: false };
      this.panel();
      GB.ui.toast("우리 편 차례 · 캐릭터를 눌러 고르세요");
    },
    panel: function () {
      var ui = GB.ui, u = b.selected;
      var nodes = [ui.title(b.turn + "번째 차례")];
      if (u) {
        nodes.push(ui.el("div", { class: "list" }, [
          ui.el("div", { class: "list-item total" }, [ui.el("span", { text: u.name }), ui.el("span", { text: "행동력 " + u.ap })]),
          ui.el("div", { class: "list-item" }, [ui.el("span", { text: "체력" }), ui.el("span", { text: u.hp + " / " + u.max })]),
          ui.el("div", { class: "list-item" }, [ui.el("span", { text: "공격 · 방어" }), ui.el("span", { text: u.atk + " · " + u.def })]),
          ui.el("div", { class: "list-item" }, [ui.el("span", { text: "사거리" }), ui.el("span", { text: u.range + "칸" + (u.gun ? " (총)" : " (근접)") })]),
        ]));
        nodes.push(ui.text("파란 칸: 이동(1칸 1점) · 빨간 테두리: 공격(2점), 숫자는 명중 확률"));
      } else {
        nodes.push(ui.text("우리 편 캐릭터를 눌러 고르세요. 엄폐물 옆에 서면 맞을 확률이 줄어요."));
      }
      nodes.push(ui.el("div", { class: "spacer" }));
      nodes.push(ui.stack([
        ui.button("차례 끝", function () { if (!b.busy && !b.over) enemyTurn(); }, "blue"),
        ui.button("후퇴", function () {
          ui.confirm("후퇴할까요?", "지금까지 얻은 재료는 챙겨서 돌아가요.", "후퇴", function () {
            var s = GB.state.get(); b.loot.forEach(function (id) { s.stock[id] = (s.stock[id] || 0) + 1; s.today.loot.push(id); });
            GB.go("shop");
          });
        }, "small"),
      ]));
      ui.setPanel(nodes);
    },
    resize: function (w, h) {
      g.cols = portrait() ? H : W; g.rows = portrait() ? W : H;
      g.cs = Math.floor(Math.min(w / g.cols, h / g.rows) * 0.96);
      g.ox = (w - g.cs * g.cols) / 2; g.oy = (h - g.cs * g.rows) / 2;
    },
    update: function (dt) {
      if (!b) return false;
      b.floats.forEach(function (f) { f.t -= dt; f.y -= dt * 28; });
      b.floats = b.floats.filter(function (f) { return f.t > 0; });
      return true;
    },
    draw: function (ctx, w, h, t) {
      if (!b) return;
      var A = GB.assets, cs = g.cs;
      this.resize(w, h);
      // 배경 (위에서 내려다본 바닥 그림 자리)
      A.draw(ctx, "bg_pipes", g.ox + cs * g.cols / 2, g.oy + cs * g.rows / 2, cs * g.cols, cs * g.rows, { showId: false, alpha: 0.35 });
      A.label(ctx, "bg_pipes", g.ox + 44, g.oy + 14, 11);
      // 칸 선
      ctx.save(); ctx.strokeStyle = "rgba(255,255,255,.16)"; ctx.lineWidth = 1;
      for (var c = 0; c <= g.cols; c++) { ctx.beginPath(); ctx.moveTo(g.ox + c * cs, g.oy); ctx.lineTo(g.ox + c * cs, g.oy + g.rows * cs); ctx.stroke(); }
      for (var r = 0; r <= g.rows; r++) { ctx.beginPath(); ctx.moveTo(g.ox, g.oy + r * cs); ctx.lineTo(g.ox + g.cols * cs, g.oy + r * cs); ctx.stroke(); }
      ctx.restore();
      // 이동 칸 (파란 칸, 코드로 그림)
      var sel = b.selected;
      if (sel && !b.busy) {
        var rch = reach(sel);
        Object.keys(rch).forEach(function (k) {
          var p = k.split(",").map(Number), v = toView(p[0], p[1]);
          ctx.fillStyle = "rgba(127,214,255," + (0.42 - rch[k] * 0.06) + ")";
          ctx.fillRect(g.ox + v.c * cs + 2, g.oy + v.r * cs + 2, cs - 4, cs - 4);
          A.label(ctx, String(rch[k]), g.ox + (v.c + 0.82) * cs, g.oy + (v.r + 0.2) * cs, 11);
        });
      }
      // 엄폐물
      COVER.forEach(function (cv) {
        var p = cellXY(cv.x, cv.y);
        A.draw(ctx, cv.id, p.x, p.y, cs * 0.82, cs * (cv.kind === "full" ? 0.86 : 0.6), { labelSize: Math.max(11, cs * 0.14), text: cv.kind === "full" ? "완전 엄폐" : "반 엄폐" });
      });
      // 유닛
      b.units.forEach(function (u) {
        if (u.down && u.team === "them") return;
        var p = cellXY(u.x, u.y), isSel = sel === u;
        ctx.save();
        if (u.down) ctx.globalAlpha = 0.35;
        if (isSel) { ctx.strokeStyle = "#ffd98a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(p.x, p.y + cs * 0.34, cs * 0.38, cs * 0.14, 0, 0, Math.PI * 2); ctx.stroke(); }
        A.draw(ctx, u.id, p.x, p.y + cs * 0.38 + (isSel ? Math.sin(t * 6) * 2 : 0), cs * 0.6, cs * 0.82, { anchor: "bottom", shape: u.team === "us" ? "char" : "round", labelSize: Math.max(11, cs * 0.13), text: u.name });
        // 체력 막대
        var bw = cs * 0.7, bx = p.x - bw / 2, by = p.y - cs * 0.48;
        ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(bx, by, bw, 6);
        ctx.fillStyle = u.team === "us" ? "#8be8a8" : "#ff7a8a"; ctx.fillRect(bx, by, bw * u.hp / u.max, 6);
        ctx.restore();
      });
      // 공격할 수 있는 적 + 명중 확률 (큰 글씨)
      if (sel && !b.busy) targets(sel).forEach(function (tg) {
        var p = cellXY(tg.x, tg.y);
        ctx.save(); ctx.strokeStyle = "#ff7a8a"; ctx.lineWidth = 3; ctx.strokeRect(p.x - cs / 2 + 3, p.y - cs / 2 + 3, cs - 6, cs - 6); ctx.restore();
        var cv = coverFor(sel, tg);
        A.label(ctx, hitChance(sel, tg) + "%" + (cv ? (cv.kind === "full" ? " 🛡🛡" : " 🛡") : ""), p.x, p.y - cs * 0.62, Math.max(14, cs * 0.24));
      });
      // 떠오르는 숫자
      b.floats.forEach(function (f) {
        ctx.save(); ctx.globalAlpha = Math.min(1, f.t * 2); ctx.fillStyle = f.color; ctx.textAlign = "center";
        ctx.font = GB.font(Math.max(16, cs * 0.3));
        ctx.strokeStyle = "rgba(0,0,0,.6)"; ctx.lineWidth = 4; ctx.strokeText(f.text, f.x, f.y); ctx.fillText(f.text, f.x, f.y);
        ctx.restore();
      });
      if (b.busy) A.label(ctx, "적 차례…", w / 2, 20, 15);
    },
    tap: function (x, y) {
      if (!b || b.busy || b.over) return;
      var c = Math.floor((x - g.ox) / g.cs), r = Math.floor((y - g.oy) / g.cs);
      if (c < 0 || r < 0 || c >= g.cols || r >= g.rows) return;
      var p = fromView(c, r), u = unitAt(p.x, p.y), sel = b.selected;
      if (u && u.team === "us") { b.selected = u; this.panel(); GB.stage.requestDraw(); return; }
      if (sel && u && u.team === "them") {
        if (targets(sel).indexOf(u) >= 0) { attack(sel, u); this.panel(); }
        else GB.ui.toast(sel.ap < 2 ? "행동력이 모자라요 (공격 2점)" : "사거리 밖이에요");
        return;
      }
      if (sel) {
        var rch = reach(sel), k = p.x + "," + p.y;
        if (k in rch) { sel.ap -= rch[k]; sel.x = p.x; sel.y = p.y; this.panel(); }
      }
    },
  };
  return scene;
})();
