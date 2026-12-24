/* 단골 화면 — 가게에서 뜨는 말 쪽지와 이름표, 영업 뒤 이야기 장면, 부탁 쪽지, 배운 요리, 단골 수첩 */
GB.regUI = (function () {
  var X = GB.regData, R = GB.reg, D = GB.data, ui = GB.ui, E = ui.el, LIGHT = "#f3eaff", INK = "#5a3796";
  function S() { return GB.state.get(); }
  function url(id) { return GB.config.assetDir + id + ".webp"; }
  function face(k, mood, cls) { return E("img", { class: "reg-face " + (cls || ""), src: url(X[k].face + (mood || "normal")), alt: X[k].name }); }
  function pic(d) { return E("img", { class: "reg-dish", src: GB.config.assetDir + d.id + ".png", alt: d.name }); }
  function hearts(k) {                       // 하트 셋: 단골 → 부탁 → 특별 요리
    var r = R.of(k), n = r.st >= 5 ? 3 : r.st === 4 ? 2 : r.st >= 2 ? 1 : 0, w = E("span", { class: "reg-hearts", "aria-label": "하트 " + n + "/3" });
    for (var i = 0; i < 3; i++) { var h = GB.icon("heart", 20); if (i < n) h.classList.add("on"); w.appendChild(h); } return w;
  }

  // ── 가게: 단골이 들어오면 왼쪽에 잠깐 뜨는 쪽지 ──
  var note = null, noteT = 0;
  function clear() { document.getElementById("app").classList.remove("reg-on"); clearTimeout(noteT); if (note) note.remove(); note = null; }
  function card(k, text, ms) {
    clear(); if (GB.currentName !== "shop") return;
    note = E("button", { type: "button", class: "reg-card", onclick: function () { clear(); } }, [face(k), E("span", { class: "tx" }, [E("b", {}, [X[k].name, E("em", { text: R.of(k).st >= 2 ? "단골" : X[k].job })]), E("span", { text: text })])]);
    var n = note; document.getElementById("balloon-layer").appendChild(n); document.getElementById("app").classList.add("reg-on"); GB.sfx.play("happy", 0.5);
    requestAnimationFrame(function () { requestAnimationFrame(function () { n.classList.add("show"); }); });
    noteT = setTimeout(function () { n.classList.remove("show"); setTimeout(function () { if (note === n) clear(); }, 350); }, ms || 5200);
  }
  // 머리 위 말풍선과 안 겹치게 발치에 이름표
  function tag(c, k, x, y, tw, bar) {      // bar: 옆에 주문 동그라미가 있는 다찌 자리면 오른쪽으로 비켜요
   
    var st = R.of(k).st, size = Math.max(12.5, tw * 0.2), t = X[k].name, w, h = size + 7; c.save(); c.font = GB.font(size); w = c.measureText(t).width + size + 15; y += tw * 0.16; if (bar) x += w / 2 - tw * 0.1;
    c.fillStyle = INK; c.strokeStyle = "#ffd36b"; c.lineWidth = 2; GB.assets.roundRect(c, x - w / 2, y, w, h, h / 2); c.fill(); c.stroke();
    heart(c, x - w / 2 + 7 + size / 2, y + h / 2, size * 0.42, st >= 2 ? "#ffd36b" : "#b9a3dd"); c.fillStyle = "#fff"; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText(t, x - w / 2 + size + 9, y + h / 2 + 1); c.restore();
  }
  function heart(c, x, y, r, col) { c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 2.1, y - r * 0.3, x - r * 0.9, y - r * 1.5, x, y - r * 0.45); c.bezierCurveTo(x + r * 0.9, y - r * 1.5, x + r * 2.1, y - r * 0.3, x, y + r); c.fillStyle = col; c.fill(); }

  // ── 부탁 쪽지 내용: 재료와 할 일 ──
  function askBody(k) {
    var q = X[k], d = R.dish(k), L = R.lack(k);
    return E("div", { class: "reg-ask" }, [pic(d), E("div", { class: "grow" }, [
      E("div", { class: "place-text", text: "“" + q.ask + "”" }),
      E("div", { class: "reg-need" }, L.map(function (z) { return E("div", { class: "list-item" + (z.have >= z.need ? " ok" : "") }, [GB.bart.icon(z.id, 30), E("span", { class: "grow", text: z.name }), E("span", { text: z.where }), E("b", { text: Math.min(z.have, z.need) + "/" + z.need })]); })),
      E("div", { class: "reg-how", text: "재료가 모이면 그날 저녁에 " + ui.josa(q.name, "이/가") + " 와요. 직접 만들어 ★2 이상이면 이 요리를 배워요." })])]);
  }
  function askBox(k, done) { ui.balloon({ cls: "reg-box", title: "단골 부탁: " + R.dish(k).name, closable: false, content: E("div", { class: "b-scroll" }, [askBody(k)]), buttons: [{ label: "부탁 들어줄게요", cls: "wood go", onClick: done }] }); }
  function learnBox(k, done) {
    var q = X[k], d = R.dish(k), cook = Object.keys(D.STAFF).filter(function (n) { return D.STAFF[n].race === q.race && D.STAFF[n].role === "요리사"; })[0], has = GB.state.hasCook(q.race);
    GB.sfx.play("perfect");
    ui.balloon({ cls: "reg-box", title: "특별 요리를 배웠어요!", closable: false, content: E("div", { class: "b-scroll" }, [E("div", { class: "reg-ask" }, [pic(d), E("div", { class: "grow" }, [
      E("div", { class: "reg-name", text: d.name }),
      E("div", { class: "facts" }, [E("span", {}, ["값 ", E("b", { text: ui.won(GB.state.price({ dish: d.id, rate: S().prices[d.id] || 1 })) })]), E("span", {}, ["좋아하는 손님 ", E("b", { text: D.RACES[q.race].name })])]),
      E("div", { class: "place-text", text: has ? "내일부터 메뉴에 올라가요. " + ui.josa(D.STAFF[cook].name, "이/가") + " 만들 수 있어요." : D.RACES[q.race].name + " 요리사를 고용하면 메뉴에 올라가요." }),
      E("div", { class: "place-text", text: "이제 " + ui.josa(q.name, "이/가") + " 올 때 " + D.RACES[q.race].name + " 친구도 데려와요." })])])]), buttons: [{ label: "좋아요", cls: "wood go", onClick: done }] });
  }

  // ── 단골 수첩 ──
  function line(k) {
    var r = R.of(k), q = X[k];
    return r.st === 0 ? q.soon && !q.open(S()) ? q.soon : "저녁 영업을 하다 보면 찾아올 거예요." : r.st === 1 ? "만족하고 간 저녁 " + r.n + "/" + X.VISITS + ". 세 번이면 단골이 돼요." : r.st === 2 ? "단골이 됐어요. 영업이 끝나면 할 말이 있대요." : r.st === 3 ? (R.ready(k) ? "부탁 재료가 다 모였어요. 오늘 저녁에 와요." : "부탁 재료를 기다려요: " + R.needText(k)) : r.st === 4 ? "부탁한 요리를 맛봤어요. 영업이 끝나면 이야기해요." : R.dish(k).name + " 만드는 법을 알려 줬어요.";
  }
  function book() {
    var box = ui.balloon({ cls: "reg-box", title: "단골 수첩", buttons: [], content: E("div", { class: "b-scroll" }, X.ORDER.map(function (k) {
      var r = R.of(k), q = X[k], met = r.st > 0, go = r.st >= 3;
      return E("button", { type: "button", class: "reg-row" + (met ? "" : " no"), onclick: function () { if (!go) { ui.toast(line(k), 2400); return; } box.close(); setTimeout(function () { page(k); }, 240); } }, [
        met ? face(k, r.st >= 5 ? "happy" : "normal") : E("span", { class: "reg-face q", text: "?" }),
        E("span", { class: "tx" }, [E("b", {}, [met ? q.name : "아직 못 만난 손님", met ? E("em", { text: D.RACES[q.race].name + " · " + q.job }) : null]), E("span", { text: line(k) })]), hearts(k)]);
    })) });
  }
  function page(k) {
    var r = R.of(k), q = X[k], kids = r.st >= 5 ? [E("div", { class: "reg-ask" }, [pic(R.dish(k)), E("div", { class: "grow" }, [E("div", { class: "reg-name", text: R.dish(k).name }), E("div", { class: "place-text", text: line(k) + " " + (GB.state.hasCook(q.race) ? "" : D.RACES[q.race].name + " 요리사를 고용하면 메뉴에 올라가요.") })])])] : [askBody(k)];
    ui.balloon({ cls: "reg-box", title: (r.st >= 5 ? "단골 " + q.name : q.name + "의 부탁"), content: E("div", { class: "b-scroll" }, kids), buttons: [{ label: "이야기 다시 보기", cls: "wood", onClick: function () { GB.go("regular", { k: k, part: r.st >= 5 ? 2 : 1, again: true }); } }, { label: "닫기", cls: "wood go" }] });
  }
  // 가게에서 단골을 눌렀을 때
  function who(g) {
    var k = g.reg, q = X[k], t = g.ticket;
    ui.balloon({ cls: "reg-box", title: q.name + (R.of(k).st >= 2 ? " (단골)" : ""), dim: false, content: E("div", { class: "b-scroll" }, [E("div", { class: "reg-row flat" }, [face(k), E("span", { class: "tx" }, [E("b", {}, [E("em", { text: D.RACES[q.race].name + " · " + q.job })]), E("span", { text: t && t.gift ? "부탁한 " + ui.josa(t.dish.name, "을/를") + " 기다려요. 직접 만들어 주세요." : line(k) })]), hearts(k)])]), buttons: [{ label: "닫기" }] });
  }

  // ── 이야기 장면 ──
  var snap = null;
  function shoot() {        // 방금 닫은 가게를 흐린 배경으로 써요
    try { var a = document.getElementById("stage"), c = document.createElement("canvas"); c.width = 320; c.height = Math.max(1, Math.round(320 * a.height / a.width)); var x = c.getContext("2d"), i, n; x.imageSmoothingQuality = "high"; x.drawImage(a, 0, 0, c.width, c.height);
      for (n = 4; n >= 1; n /= 2) for (i = 0; i < 4; i++) { x.globalAlpha = 0.5; x.drawImage(c, i & 1 ? n : -n, i & 2 ? n : -n); }      // 조금씩 어긋나게 겹치면 흐려져요 (사파리에는 blur 가 없어요)
      snap = c; } catch (e) { snap = null; }
  }
  function after(next) { var k = R.pending(); if (!k) return false; shoot(); GB.go("regular", { k: k, part: R.of(k).st === 2 ? 1 : 2, next: next }); return true; }
  var st = null, box = null;
  GB.scenes.regular = {
    title: "",
    enter: function (p) {
      st = { k: p.k, part: p.part, again: !!p.again, next: p.next || "day", L: X[p.k]["story" + p.part], i: 0, n: 0, pop: 0, end: false }; if (st.again) snap = null;
      ["normal", "happy", "surprised"].forEach(function (m) { GB.assets.load(X[p.k].art + m); }); ["", "_happy", "_surprised"].forEach(function (m) { GB.assets.load("chr_owner_stand" + m); });
      this.panel();
    },
    leave: function () { st = null; box = null; },
    panel: function () {
      if (!st) return; ui.setPanel([]);
      var q = st.L[st.i], me = q[0] === "me"; box = { nm: E("div", { class: "reg-nm" + (me ? "" : " ow"), text: me ? X[st.k].name : "지점장" }), tx: E("div", { class: "reg-tx" }), go: E("div", { class: "reg-go", text: "눌러서 계속" }) };
      ui.setOverlay([E("div", { class: "util" }, [E("button", { type: "button", class: "btn small", onclick: function (e) { e.stopPropagation(); finish(); } }, ["건너뛰기"])]),
        E("button", { type: "button", class: "reg-say", onclick: tap }, [box.nm, box.tx, box.go])]);
      type();
    },
    update: function (dt) { if (!st) return false; st.pop = Math.min(1, st.pop + dt * 4); if (!st.end && st.n < st.L[st.i][2].length) { st.n += dt * 34; type(); } return true; },
    draw: function (c, w, h, t) {
      if (!st) return; var A = GB.assets, home = A.load("room_home");
      c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; if (snap) c.drawImage(snap, 0, 0, w, h); else if (home.ok) GB.sart.cover(c, home.img, 0, 0, w, h); else { c.fillStyle = "#2a2440"; c.fillRect(0, 0, w, h); }
      var g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "rgba(28,18,54,.62)"); g.addColorStop(0.6, "rgba(44,24,60,.46)"); g.addColorStop(1, "rgba(20,12,34,.85)"); c.fillStyle = g; c.fillRect(0, 0, w, h);
      var f = GB.layout.safe(), q = st.L[st.i], me = q[0] === "me", say = document.querySelector(".reg-say"), base = say ? say.offsetTop + 26 : h * 0.7, H = Math.min((base - f.t) * 1.12, w * 0.56);
      var lx = w * 0.33, lr = c.createRadialGradient(me ? lx : w * 0.74, base - H * 0.5, 10, me ? lx : w * 0.74, base - H * 0.5, H * 0.95); lr.addColorStop(0, "rgba(255,214,150,.42)"); lr.addColorStop(1, "rgba(255,214,150,0)"); c.fillStyle = lr; c.fillRect(0, 0, w, h);
      stand(c, X[st.k].art + mood(true), lx, base + H * 0.12, H, me, t, 1, X[st.k].art + "normal"); stand(c, "chr_owner_stand" + { normal: "", happy: "_happy", surprised: "_surprised" }[mood(false)], w * 0.74, base + H * 0.12, H * 0.84, !me, t, -1, "chr_owner_stand");
    },
    tap: function () { tap(); },
    _st: function () { return st; },
  };
  function mood(me) { for (var i = st.i; i >= 0; i--) if ((st.L[i][0] === "me") === me) return st.L[i][1]; return "normal"; }      // 말하지 않는 쪽은 마지막 표정 그대로
  function dim(r) { if (r.dim) return r.dim; var v = document.createElement("canvas"), x = v.getContext("2d"); v.width = r.img.width; v.height = r.img.height; x.drawImage(r.img, 0, 0); x.globalCompositeOperation = "source-atop"; x.fillStyle = "rgba(30,18,54,.44)"; x.fillRect(0, 0, v.width, v.height); return r.dim = v; }      // 듣는 사람은 조금 어둡게
  function stand(c, id, x, y, H, on, t, dir, alt) {
    var im = GB.assets.load(id); if (!im.ok) im = GB.assets.load(alt); if (!im.ok) return; var k = H / im.img.height, W = im.img.width * k, hop = on ? Math.sin(Math.min(1, st.pop) * Math.PI) * H * 0.025 : 0;
    c.save(); c.translate(x, y - hop); c.scale(1, 1 + 0.007 * Math.sin(t * 2.2 + dir)); c.drawImage(on ? im.img : dim(im), -W / 2, -H, W, H); c.restore();
  }
  function type() { if (!box || !st) return; var s = st.L[st.i][2]; box.tx.textContent = s.slice(0, Math.floor(st.n)); box.go.style.visibility = st.n >= s.length ? "" : "hidden"; }
  function tap() {
    if (!st || st.end || GB.currentName !== "regular") return; var s = st.L[st.i][2]; if (st.n < s.length) { st.n = s.length; type(); return; }
    GB.sfx.play("tap"); if (st.i >= st.L.length - 1) { finish(); return; } st.i++; st.n = 0; st.pop = 0; GB.scenes.regular.panel();
  }
  function finish() {
    if (!st || st.end) return; st.end = true; var k = st.k, next = st.next; if (st.again) { GB.go("day"); return; }
    st.i = st.L.length - 1; st.n = 999; type(); R.told(k); (st.part === 1 ? askBox : learnBox)(k, function () { GB.go(next); });
  }

  // 화면이 바뀌면 쪽지를 걷고, 중간에 끊긴 영업에서 챙겨 둔 재료는 낮에 돌려받아요
  var go0 = GB.go; GB.go = function (n, p) { clear(); if (n === "day" || n === "title") R.closing([]); return go0(n, p); };

  // ── 시작 화면: 어디서부터 해 볼까 ──
  GB.reg.choose = function (cont) {
    var real = null, b; try { real = JSON.parse(localStorage.getItem("galaxyBowl.save.v0")); } catch (e) {}
    function base(d) { b.close(); GB.state.startAt(d); if (d > 9) S().tips.belt = S().did.belt = true; }
    function set(k, o) { Object.assign(R.of(k), o); }
    function out() { GB.state.newlyKnown(); GB.state.save(); GB.state.snapWeek(); GB.go("day"); }
    function copy() { b.close(); try { localStorage.setItem(GB.config.saveKey, JSON.stringify(real)); var w = localStorage.getItem("galaxyBowl.week.v0"); if (w) localStorage.setItem(GB.config.weekKey, w); else localStorage.removeItem(GB.config.weekKey); } catch (e) {} cont(); }
    b = ui.balloon({ title: "어디서부터 해 볼까요?", buttons: [], content: E("div", { class: "b-col" }, [E("div", { class: "b-scroll" }, [
      ui.choice("💜", "도크가 세 번째 오는 날 (9일차)", "저녁을 먹고 나면 이야기와 부탁이 나와요", function () { base(9); set("dok", { st: 1, n: 2, last: 7, force: true }); out(); }),
      ui.choice("🦀", "도크의 부탁 요리를 내는 날 (10일차)", "재료가 다 있어요. 저녁에 직접 만들면 특별 요리를 배워요", function () { base(10); set("dok", { st: 3, n: 3, last: 9 }); GB.state.addStock("ing_meteor_crab", 2); GB.state.addStock("ing_mineral_salt", 1); out(); }),
      ui.choice("🍧", "큰 가게에 오팔이 오는 날 (16일차)", "도크와는 이미 친해요. 부탁 재료는 시장에서 사요", function () {
        base(16); var s = S(), cash = s.cash; s.cash = 9999; GB.shops.move(); s.cash = cash; delete s.movedDay; GB.crew.hire("ciel"); s.staff.ciel.hiredDay = 1; s.today = Object.assign(s.today, { facility: 0 });
        set("dok", { st: 5, n: 3, last: 14 }); set("opal", { st: 1, n: 2, last: 14, force: true }); GB.state.addStock("ing_nebula_honey", 4); GB.state.addStock("ing_ice_crystal", 3); GB.state.addStock("ing_star_rice", 8); GB.state.addStock("ing_oil", 5); out(); }),
      real && real.day ? ui.choice("📒", "내 게임 베껴서 (" + real.day + "일차)", "원래 저장은 그대로예요. 특별 요리 둘은 여기서만 다시 잠겨요", copy) : null].filter(Boolean))]) });
  };

  return { card: card, tag: tag, who: who, book: book, after: after, clear: clear, hearts: hearts, line: line, askBox: askBox, page: page };
})();
