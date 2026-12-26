/* 밤 실험 화면 — 저녁 영업을 마친 뒤 주방에서. 규칙과 저장은 js/research/rules.js
   고르기(재료 2~3개 + 조리법) → 직접 조리 화면(js/scenes/cook.js, { research: true }) → 지점장이 맛보기 → 결과. 실험 노트(도감)는 언제든 풍선창으로
   왼쪽 무대는 밤 주방: 창밖 별, 등불, 도마 위에 고른 재료, 옆에 지점장 */
GB.scenes.research = (function () {
  var D = GB.data, X = GB.research, U = GB.sart, pick = [], way = null, mode = "pick", res = null, tt = 0, hop = {}, big = null;
  function S() { return GB.state.get(); }
  function E() { return GB.ui.el.apply(null, arguments); }
  function nm(id) { return D.ING[id].name; }
  function art(id) { var im = E("img", { src: GB.config.assetDir + "cook/" + id + ".webp", alt: "", draggable: "false" }); return im; }
  function dishPic(id, px) { var p = E("img", { class: "rs-dish", src: GB.config.assetDir + id + (/honey_mushroom|salt_sherbet/.test(id) ? ".webp" : ".png"), alt: D.DISH[id].name }); if (px) p.style.width = p.style.height = px + "px"; return p; }

  // 도마 위 재료: 조리 화면의 그림 그대로 (통째, 또는 작은 그릇에 담아)
  var LOOK = { ing_meat: "ck_whole_meat", ing_pipe_rat_meat: "ck_whole_rat", ing_crystal_fruit: "ck_whole_fruit", ing_pipe_moss: "ck_whole_moss", ing_lava_pepper: "ck_whole_pepper", ing_gravel_potato: "ck_whole_potato", ing_meteor_crab: "ck_crab_raw", ing_king_crab: "ck_king_body_raw", ing_rust_snail: "ck_snail_shell", ing_float_egg: "ck_egg", ing_ice_crystal: "ck_ice_cubes" };
  function thing(c, id, x, y, z) {
    var a = LOOK[id], N = GB.cookNames.size, q = a && (N[a] || N[a.replace(/_(raw|done|burnt)$/, "")]), k; c.save(); try { c.translate(x, y); if (q) { k = z * (id === "ing_float_egg" ? 0.72 : 1.06) / Math.max(q.w, q.h); c.scale(k, k); GB.cookArt.put(c, a, 0, 0); } else { k = z / 165; c.scale(k, k); GB.cookBench.stock(c, { k: X.BITS[id] || "soup", col: X.WET[id] }, 0, 0, 0); } } finally { c.restore(); }      // 그리다 틀려도 붓은 꼭 되돌려요
  }
  // 지점장 말풍선 (무대 위)
  function say(txt) { GB.ui.setOverlay([E("div", { class: "rs-bub", role: "status", text: txt })]); }
  // ── 고르기 ──
  function toggle(id) {
    var i = pick.indexOf(id); if (i >= 0) pick.splice(i, 1); else { if (pick.length >= 3) { GB.ui.toast("재료는 세 가지까지예요. 하나를 빼고 넣어요"); return; } pick.push(id); hop[id] = 1; }
    GB.sfx.play(i >= 0 ? "tap" : "put"); scene.panel();
  }
  function setWay(m) { if (X.methods().indexOf(m) < 0) { GB.ui.toast("냉각대는 큰 가게로 옮기면 쓸 수 있어요"); return; } way = way === m ? null : m; GB.sfx.play("tap"); scene.panel(); }
  function start() {
    if (pick.length < 2) { GB.ui.toast("재료를 두 가지는 골라 주세요"); return; } if (!way) { GB.ui.toast("어떻게 익힐지 골라 주세요"); return; }
    if (!X.begin(pick, way)) { GB.ui.toast("재료가 모자라요"); return; } GB.sfx.play("cue"); GB.go("cook", { research: true });
  }
  function hintLine() {
    var L = X.of(), a = pick.length >= 2 && X.already(pick), t = way && pick.length >= 2 && X.tried(pick, way);
    if (t) return t.ok ? "이건 벌써 찾은 요리예요." : "이건 " + GB.ch.d(t.day) + "일째 밤에 해 봤어요. 하나만 바꿔 볼까요?";
    if (a) return "이 재료는 이미 파는 " + a.name + " 재료예요.";
    if (!pick.length) return L.tries.length ? "오늘은 뭘 섞어 볼까요? 지난 힌트는 실험 노트에 있어요." : "창고 재료를 두세 가지 섞어 봐요. 맛은 제가 볼게요!";
    if (pick.length === 1) return GB.ui.josa(nm(pick[0]), "이랑/랑") + " 어울리는 걸 하나 더 골라 주세요.";
    return way ? "좋아요, 제가 접시 들고 기다릴게요." : "이제 어떻게 익힐지 골라요.";
  }
  function pickPanel() {
    var ui = GB.ui, s = S(), ids = X.stock(), f = X.after(), on = X.methods();
    pick = pick.filter(function (id) { return ids.indexOf(id) >= 0; });
    var grid = E("div", { class: "rs-ing" }, ids.map(function (id) { var i = pick.indexOf(id), b = E("button", { type: "button", class: i >= 0 ? "on" : "", "aria-pressed": String(i >= 0), "aria-label": nm(id) }, [GB.bart.icon(id, 40), E("b", { text: nm(id) }), E("em", { text: s.stock[id] })]); b.addEventListener("click", function () { toggle(id); }); return b; }));
    var ways = E("div", { class: "rs-way" }, Object.keys(X.METHOD).map(function (m) { var M = X.METHOD[m], no = on.indexOf(m) < 0, b = E("button", { type: "button", class: (way === m ? "on" : "") + (no ? " no" : ""), "aria-pressed": String(way === m) }, [art(M.art), E("b", { text: M.name }), E("span", { text: no ? "큰 가게부터" : M.way })]); b.addEventListener("click", function () { setWay(m); }); return b; }));
    ui.setPanel([
      E("div", { class: "rs-head" }, [ui.title("밤 실험"), ui.button("실험 노트", note, "small")]),
      E("div", { class: "sec", text: "재료 두세 가지 (" + pick.length + "/3)" }), grid,
      E("div", { class: "rs-fat", text: "하룻밤에 한 번만 할 수 있어요. 지점장 피로는 내일 아침 " + f.lab + " (그냥 자면 " + f.sleep + ")" }), E("div", { class: "spacer" }),
      E("div", { class: "sticky-bottom rs-go" }, [ways, ui.button("그만두기", leave, "small"), ui.button("실험 시작", start, "primary" + (pick.length < 2 || !way ? " wait" : ""))])]); say(hintLine());
  }
  function leave() { GB.go("shop"); }

  // ── 하다 만 것 ──
  function againPanel() {
    var ui = GB.ui, t = S().today.lab; say("아까 하던 실험이 도마에 그대로 있어요. 이어서 해 볼까요?"); ui.setPanel([ui.title("하다 만 실험"),
      E("div", { class: "rs-set" }, t.set.map(function (id) { return E("span", {}, [GB.bart.icon(id, 40), E("b", { text: nm(id) })]); })), ui.text(X.METHOD[t.m].name + " · " + X.METHOD[t.m].way), E("div", { class: "spacer" }),
      E("div", { class: "sticky-bottom rs-go" }, [ui.button("나중에", leave, "small"), ui.button("이어서 하기", function () { GB.go("cook", { research: true }); }, "primary")])]);
  }

  // ── 맛보기와 결과 ──
  function tastePanel() { GB.ui.setOverlay([]); GB.ui.setPanel([]); }
  function show() {
    mode = "done"; tt = 0; var t = res = X.taste(), ui = GB.ui; if (!t) { mode = "pick"; scene.panel(); return; }
    if (t.ok) { GB.sfx.play("star3"); GB.sfx.play("win", 0.8); } else GB.sfx.play("miss");
    scene.panel(); GB.stage.refit();
  }
  function donePanel() {
    var ui = GB.ui, t = res, kids; say(t.ok ? t.say : t.sc === 3 ? "솜씨는 완벽했어요. 이제 맛만 찾으면 돼요!" : "한 입 더 먹어 보니 알 것 같기도 하고요…"); if (t.ok) {
      var d = D.DISH[t.id], who = X.cook(d), n = X.FIND.filter(function (f) { return X.knows(f); }).length;
      kids = [E("div", { class: "rs-new", text: "새 요리를 찾았어요!" }), E("div", { class: "rs-card" }, [dishPic(t.id), E("div", { class: "grow" }, [E("b", { class: "rs-name", text: d.name }), E("div", { class: "place-text", text: GB.dishTell.words(d) }), E("div", { class: "rs-p" }, [E("span", { class: "tag fam", text: ui.won(Math.round(d.price * (GB.shops.get().pay || 1))) })].concat(GB.ch.races().filter(function (r) { return d.taste[r] === 2; }).map(function (r) { return E("span", { class: "tag", text: D.RACES[r].name + " ♥" }); })))])]),
        ui.text((who ? ui.josa(who, "이/가") + " 있어야 낼 수 있어요. 고용하면 바로 메뉴에 올라가요." : d.unlock.cold && !S().cold ? "냉각대가 있는 큰 가게로 옮기면 메뉴에 올라가요." : "내일부터 메뉴에 올라가요. 재료: " + Object.keys(d.need).map(function (k) { return nm(k) + " " + d.need[k]; }).join(", ") + ".") + (t.sc === 3 ? " ★3으로 만들어서 손에 익기도 한 번 채웠어요." : "")),
        E("div", { class: "rs-fat", text: "1장에서 찾은 요리 " + n + " / " + X.FIND.length })];
    } else {
      var back = Object.keys(t.back || {});
      kids = [ui.title("아쉽지만, 아직이에요"), E("div", { class: "rs-set" }, t.set.map(function (id) { return E("span", {}, [GB.bart.icon(id, 40), E("b", { text: nm(id) })]); }).concat([E("span", {}, [art(X.METHOD[t.m].art), E("b", { text: X.METHOD[t.m].name })])])),
        E("div", { class: "boss-note rs-hint" }, [E("div", { class: "who", text: "지점장의 힌트" }), E("div", { text: t.say })]), t.name ? E("div", { class: "boss-note reg-note" }, [E("div", { class: "who", text: "이것만은 확실해요!" }), E("div", { class: "rs-sure" }, [GB.bart.icon(t.name, 34), document.createTextNode(ui.josa(nm(t.name), "은/는") + " 꼭 들어가요.")])]) : null,
        ui.text("남은 " + ui.josa(back.map(nm).join(", "), "은/는") + " 창고에 다시 넣었어요. 힌트는 실험 노트에 적어 뒀어요.")].filter(Boolean);
    }
    ui.setPanel(kids.concat([E("div", { class: "spacer" }), E("div", { class: "sticky-bottom rs-go" }, [ui.button("실험 노트", note, "small"), ui.button("지점장 보고 듣기", function () { GB.go("settle"); }, "primary")])]));
  }

  // ── 실험 노트 (도감) ──
  function note() {
    var ui = GB.ui, L = X.of(), n = X.FIND.filter(X.knows).length;
    var cards = X.FIND.map(function (f) {
      var d = D.DISH[f.id], ok = X.knows(f), sure = L.named[f.id];
      return E("div", { class: "rs-f" + (ok ? " ok" : "") }, [ok ? dishPic(f.id) : E("div", { class: "rs-q", text: "?" }), E("div", { class: "grow" }, [E("b", { text: ok ? d.name : "아직 못 찾은 요리" }), E("div", { text: ok ? f.set.map(nm).join(" + ") + " · " + X.METHOD[f.m].name + (X.cook(d) ? " (" + GB.ui.josa(X.cook(d), "이/가") + " 있어야 팔아요)" : "") : f.clue }), sure && !ok ? E("div", { class: "rs-sure" }, [GB.bart.icon(sure, 24), document.createTextNode(nm(sure) + " 꼭 넣기")]) : null].filter(Boolean))]);
    });
    var log = L.tries.slice(0, 12).map(function (t) { return E("div", { class: "rs-l" + (t.ok ? " ok" : "") }, [E("em", { text: GB.ch.d(t.day) + "일" }), E("div", { class: "grow" }, [E("b", { text: t.set.map(nm).join(" + ") + " · " + X.METHOD[t.m].name }), E("div", { text: t.ok ? D.DISH[t.id].name + " 찾음!" : t.say })])]); });
    GB.sfx.play("tap"); return ui.balloon({ title: "실험 노트 " + n + " / " + X.FIND.length, cls: "cream rs-box", content: E("div", { class: "b-scroll rs-note" }, [E("div", { class: "rs-fs" }, cards), log.length ? E("div", { class: "sec", text: "해 본 실험" }) : null].concat(log).filter(Boolean)), buttons: [{ label: "닫기", cls: "primary" }] });
  }

  // ── 무대 ──
  var STAR = []; for (var i = 0; i < 46; i++) STAR.push([(i * 0.618) % 1, (i * 0.377 + 0.13) % 1, 0.6 + (i * 7 % 5) * 0.35, i]);
  function room(c, w, h, t) {
    var T = h * 0.60, g = c.createLinearGradient(0, 0, 0, T); g.addColorStop(0, "#3a2b52"); g.addColorStop(1, "#5d4468"); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (var k = 0; k * 74 < w + 74; k++) { c.fillStyle = k % 2 ? "rgba(255,255,255,.025)" : "rgba(20,8,40,.09)"; c.fillRect(k * 74, 0, 74, T); }
    // 창: 별이 흐르는 밤하늘과 고리 행성
    var ww = Math.min(w * 0.46, h * 0.72), wh = h * 0.36, wx = w * 0.05 + 6, wy = h * 0.09; U.box(c, wx - 11, wy - 11, ww + 22, wh + 22, 26, "#8a5a3a", 3.5); c.save(); c.beginPath(); c.roundRect ? c.roundRect(wx, wy, ww, wh, 17) : c.rect(wx, wy, ww, wh); c.clip();
    g = c.createLinearGradient(0, wy, 0, wy + wh); g.addColorStop(0, "#141433"); g.addColorStop(1, "#3b2f6e"); c.fillStyle = g; c.fillRect(wx, wy, ww, wh); U.glow(c, wx + ww * 0.24, wy + wh * 0.8, wh * 0.8, "190,120,230", 0.4);
    STAR.forEach(function (s) { var x = wx + ((s[0] + t * 0.004) % 1) * ww, y = wy + s[1] * wh; c.globalAlpha = 0.55 + 0.45 * Math.sin(t * 1.6 + s[3]); U.ell(c, x, y, s[2] * 1.3, s[2] * 1.3, "#fff"); }); c.globalAlpha = 1;
    var px = wx + ww * 0.72, py = wy + wh * 0.4, pr = wh * 0.19; U.ell(c, px, py, pr, pr, "#f0a26a", 3); U.ell(c, px - pr * 0.26, py - pr * 0.3, pr * 0.42, pr * 0.24, "#ffcf96"); c.save(); c.translate(px, py); c.rotate(-0.35); c.beginPath(); c.ellipse(0, 0, pr * 1.75, pr * 0.42, 0, 0.12, Math.PI - 0.12); c.lineWidth = pr * 0.17; c.strokeStyle = "#ffe6b8"; c.stroke(); c.restore(); c.restore();
    U.box(c, wx + ww / 2 - 4, wy, 8, wh, 2, "#8a5a3a", 2);
    // 선반: 병과 그릇
    var sx = wx + ww + 34, sw = Math.max(80, w - sx - 18), sy = h * 0.31; U.box(c, sx, sy, sw, 12, 4, "#b57a48", 3); [["#9adfc0", 0.13], ["#e78a9a", 0.33], ["#f3cf6a", 0.53], ["#a78bf0", 0.74]].forEach(function (q, i) { var x = sx + sw * q[1], z = Math.min(26, sw * 0.12), hh = z * (1.5 + (i % 2) * 0.4); U.box(c, x - z / 2, sy - hh, z, hh, z * 0.3, q[0], 2.6); U.box(c, x - z * 0.34, sy - hh - z * 0.3, z * 0.68, z * 0.34, 3, "#8a5a3a", 2.2); U.box(c, x - z * 0.3, sy - hh * 0.62, z * 0.6, hh * 0.32, 2, "rgba(255,255,255,.75)"); });
    // 등불
    var lx = w * 0.6, sway = Math.sin(t * 0.9) * 5; U.line(c, [[lx, -4], [lx + sway, h * 0.1]], 3, "#2a1b33"); U.glow(c, lx + sway, h * 0.17, h * 0.55, "255,205,120", 0.42 + 0.03 * Math.sin(t * 7)); c.beginPath(); c.moveTo(lx + sway - 30, h * 0.155); c.quadraticCurveTo(lx + sway, h * 0.055, lx + sway + 30, h * 0.155); c.closePath(); c.fillStyle = "#e2604a"; c.fill(); c.lineWidth = 3; c.strokeStyle = "#43281a"; c.stroke(); U.ell(c, lx + sway, h * 0.165, 11, 9, "#fff2c0", 2.4);
    return T;
  }
  function table(c, w, h, T) { var g = c.createLinearGradient(0, T, 0, h); g.addColorStop(0, "#c78a55"); g.addColorStop(1, "#9c6238"); c.fillStyle = g; c.fillRect(0, T, w, h - T); c.fillStyle = "#6d3f22"; c.fillRect(0, T, w, 4); c.fillStyle = "rgba(255,236,200,.35)"; c.fillRect(0, T + 4, w, 5); for (var y = T + 34, k = 0; y < h; y += 38, k++) { c.fillStyle = "rgba(90,48,22,.22)"; c.fillRect(0, y, w, 2); for (var x = (k % 2) * 90 + 60; x < w; x += 210) c.fillRect(x, y - 36, 2, 36); } }
  function owner(c, x, y, H, t, face) { var id = "chr_owner_stand" + (face && face !== "normal" ? "_" + face : ""), A = GB.assets; if (!A.load(id).ok) id = "chr_owner_stand"; var r = A.load(id); if (!r.ok) return; var z = H / r.img.height, b = 1 + 0.008 * Math.sin(t * 2.4); c.save(); c.translate(x, y); c.scale(z, z * b); c.drawImage(r.img, -r.img.width / 2, -r.img.height); c.restore(); }
  function bubble(c, x, y, txt, t) { c.save(); c.font = GB.font(19, 400, true); var tw = c.measureText(txt).width + 30, dy = Math.sin(t * 5) * 3; U.box(c, x - tw / 2, y - 20 + dy, tw, 40, 19, "#fffaf0", 3); c.beginPath(); c.moveTo(x - 8, y + 18 + dy); c.lineTo(x - 13, y + 33 + dy); c.lineTo(x + 8, y + 18 + dy); c.fillStyle = "#fffaf0"; c.fill(); c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#43281a"; c.fillText(txt, x, y + 1 + dy); c.restore(); }
  function plateOn(c, x, y, S0, t) {          // 방금 만든 접시. 이름을 알게 된 뒤에는 요리 그림
    var q = S().today.lab; if (mode === "done" && res && res.ok && GB.assets.load(res.id).ok) { GB.assets.draw(c, res.id, x, y + S0 * 0.34, S0 * 1.25, S0 * 1.05, { anchor: "bottom", fit: true, showId: false }); return; }
    if (!q || !q.plate || !GB.cookBench) return; c.save(); c.translate(x, y); c.scale(S0 / 470, S0 / 470 * 0.72); GB.cookBench.drawPlate(c, { plate: q.plate, drops: [], pk: 1 }, t, { plateItem: { x: 0, y: 0, z: 1, lift: 0 } }); c.restore();
  }
  function rays(c, x, y, R, t, a) { c.save(); c.translate(x, y); c.rotate(t * 0.25); c.globalAlpha = a; for (var k = 0; k < 14; k++) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R, k * 0.4488, k * 0.4488 + 0.2); c.closePath(); c.fillStyle = "rgba(255,226,140,.34)"; c.fill(); } c.restore(); U.glow(c, x, y, R * 0.7, "255,235,170", 0.7 * a); }

  var scene = {
    title: "", free: true, assetGroup: "report",
    _debug: { pick: function (l, m) { pick = l.slice(); way = m; scene.panel(); }, start: start, note: note, mode: function () { return mode; }, res: function () { return res; } },
    enter: function () { var q = S().today.lab; GB.cookArt.preload(); tt = 0; res = null; hop = {}; if (!q) { mode = "pick"; pick = []; way = null; } else if (q.st === "cook") mode = "again"; else if (q.st === "taste") mode = "taste"; else { mode = "done"; res = q; } this.panel(); },
    panel: function () { ({ pick: pickPanel, again: againPanel, taste: tastePanel, done: donePanel })[mode](); GB.stage.requestDraw(); },
    update: function (dt) { tt += dt; Object.keys(hop).forEach(function (k) { hop[k] -= dt * 3.2; if (hop[k] <= 0) delete hop[k]; }); if (mode === "taste") { if (tt > 0.9 && !scene._n) { scene._n = 1; GB.sfx.play("eat_terran"); } if (tt > 2.7) { scene._n = 0; show(); } } return true; },
    bg: function (c, w, h, t) { this._T = room(c, w, h, t); table(c, w, h, this._T); },
    draw: function (c, w, h, t) {
      var f = GB.stage.region(), T = (this._T || h * 0.6) - f.y, u = Math.min(w, h * 1.35), bx, by, q = S().today.lab, wide = mode === "taste";
      bx = wide ? w * 0.5 : w * 0.6; by = T + (h - T) * 0.46; var ox = wide ? w * 0.5 - u * 0.36 : Math.max(u * 0.16, w * 0.2), face = mode === "done" ? (res.ok ? "happy" : "surprised") : mode === "taste" ? (tt > 1.9 ? "surprised" : "normal") : pick.length > 1 && way ? "happy" : "normal";
      var H0 = Math.min((f.y + h) * 0.70, w * 0.92); c.save(); c.beginPath(); c.rect(-f.x, -f.y, w + f.x + 900, T + f.y); c.clip(); owner(c, ox, T + H0 * 0.27, H0, t, face); c.restore();      // 조리대 뒤에 서 있어요
      // 도마나 접시
      var bw = Math.min(w * 0.62, u * 0.62), bh = bw * 0.46;
      if (mode === "pick" || mode === "again") {
        var L = mode === "pick" ? pick : q ? q.set : [], n = Math.max(2, L.length), m = mode === "pick" ? way : q && q.m; U.ell(c, bx, by + bh * 0.46, bw * 0.52, bh * 0.2, "rgba(50,22,10,.28)"); U.box(c, bx - bw / 2, by - bh * 0.42 + 9, bw, bh * 0.9, 24, "#a8693a", 3.2); U.box(c, bx - bw / 2, by - bh * 0.42, bw, bh * 0.88, 24, "#eebf82", 3.2); U.box(c, bx - bw / 2 + 12, by - bh * 0.42 + 10, bw - 24, bh * 0.88 - 20, 16, "rgba(255,240,210,.4)"); U.ell(c, bx + bw / 2 - 25, by, 8, 8, "#a8693a", 2.4);
        for (var k = 0; k < Math.max(L.length, mode === "pick" ? Math.min(3, Math.max(2, L.length + 1)) : 0); k++) { var N = mode === "pick" ? Math.min(3, Math.max(2, L.length + (L.length < 3 ? 1 : 0))) : L.length, x = bx + (k - (N - 1) / 2) * bw * 0.28, id = L[k], z = Math.min(bw * 0.25, bh * 0.66), hh = id && hop[id] ? hop[id] : 0;
          if (id) { U.ell(c, x, by + z * 0.42, z * 0.4, z * 0.12, "rgba(80,40,16,.3)"); thing(c, id, x, by - hh * hh * 60 - 2, z * (1 + 0.16 * Math.sin(hh * Math.PI))); } else { c.save(); c.setLineDash([7, 7]); c.beginPath(); c.ellipse(x, by, z * 0.42, z * 0.42, 0, 0, 7); c.lineWidth = 3; c.strokeStyle = "rgba(120,70,34,.65)"; c.stroke(); c.restore(); c.font = GB.font(24, 400, true); c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "rgba(120,70,34,.75)"; c.fillText("+", x, by + 1); } }
        if (m) { var M = GB.cookArt, kx = bx + bw * 0.36, ky = T - h * 0.01; c.save(); c.translate(kx, ky); var sz = { pan: 0.19, oven: 0.34, pot: 0.27, fryer: 0.27, cold: 0.36 }[m] * h / 480; c.scale(sz, sz); M.put(c, X.METHOD[m].art, 0, 0); c.restore(); }
      } else {
        var P = Math.min(u * 0.44, (h - T) * 1.5), lift = 0; if (mode === "done" && res.ok) rays(c, bx, by - P * 0.1, P * 1.25, t, Math.min(1, tt * 2)); if (mode === "taste") lift = Math.max(0, Math.sin(Math.min(1, Math.max(0, tt - 0.5) / 0.5) * Math.PI)) * 10;
        U.ell(c, bx, by + P * 0.2, P * 0.52, P * 0.17, "rgba(50,22,10,.3)"); var pop = mode === "done" && res.ok ? 1 + 0.25 * Math.exp(-tt * 5) * Math.cos(tt * 16) : 1; plateOn(c, bx, by - lift, P * pop, t);
        if (mode === "taste") bubble(c, ox + u * 0.13, T - h * 0.36, tt < 0.8 ? "어디 볼까요…" : tt < 1.9 ? "냠…" : "오?", t);
        if (mode === "done" && res.ok) for (k = 0; k < 9; k++) { var an = k * 0.698 + t * 0.5, rr = P * (0.62 + 0.05 * Math.sin(t * 3 + k)); GB.cookKit.star(c, bx + Math.cos(an) * rr, by - P * 0.1 + Math.sin(an) * rr * 0.62, 8 + 3 * Math.sin(t * 5 + k), "#ffd95a", 2); }
      }
    },
  };
  return scene;
})();
