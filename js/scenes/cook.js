/* 직접 조리 — 조리대를 위에서 내려다보며 손질하고, 화구로 옮겨 굽고, 접시에 담아 배식구로 밀어요
   이 파일은 주문·진행·화면 위 정보만 맡아요. 동작은 js/cook/steps.js, 차례는 js/cook/recipes.js, 자리와 카메라는 js/cook/kit.js
   - 화구(2·4·6구) · 오븐(1·2·3단) · 냉각대(1·2칸)는 js/shops.js의 단계대로 그림이 바뀌어요
   - 평가: 동작마다 완벽 · 좋음 · 아쉬움. 점수와 별은 js/cook/grade.js */
GB.scenes.cook = (function () {
  var A = function () { return GB.assets; }, K = GB.cookKit, B = GB.cookBench, E = GB.cookEngine, Art = GB.cookArt, U = GB.sart, R = GB.cookRecipes;
  function relaxed() { return !!(GB.state.get().relaxedCook); }
  var st = null, parked = {}, V = { w: 0, h: 0 };
  function api() { return GB.shopApi || null; }
  function levels() { if (K.camp) return { burner: 2, oven: 1, cold: 1 }; var s = GB.state.get(), o = scene._lv || {}; return { burner: o.burner || s.burners || 2, oven: o.oven || s.oven || 1, cold: o.cold || s.cold || 1 }; }
  function mkX(b, req, brew) { var X = E.make(b, levels()); X.req = req || null; X.amtOn = !brew; return X; }
  /* 밤 실험(js/research/): 고른 재료와 조리법의 짧은 차례를 한 번 해 봐요. 별은 매기지만 요리 이름은 지점장이 먹어 본 다음에 나와요 */
  function labSt() { var r = GB.research.recipe(), b = B.fresh("lab"); b.plate.type = r.plate; return { brew: true, lab: true, uid: null, dish: "lab", name: r.name, steps: r.steps, results: [], why: [], finished: false, i: 0, gap: 0, X: mkX(b, null, true), cs: 0, vals: [], time: 0, req: null, slipAt: -1 }; }
  function newSt(uid, dishId, name, req) {
    var d = GB.data.DISH[dishId] || GB.bdata.ITEM[dishId];
    return { brew: !!R.brews[dishId], uid: uid || null, dish: dishId, name: name || (d ? d.name : "요리"), steps: R.steps(dishId), results: [], why: [], finished: false, i: 0, gap: 0, X: mkX(B.fresh(dishId), req, !!R.brews[dishId]), cs: 0, vals: [], time: 0, req: req || null, slipAt: GB.eve && !R.brews[dishId] ? GB.eve.plan(R.steps(dishId)) : -1 };
  }
  function size() { var f = GB.layout.safe(), n = K.W, m = K.k; V = { w: f.W, h: f.H, f: f, strip: st && st.uid ? f.H >= 600 ? 74 : 60 : 0 }; K.size(f.l, f.t, f.W - f.l - f.r, f.H - f.t - f.b); return Math.abs(K.W - n) > 1 || Math.abs(K.k - m) > 0.001; }
  function useSt(x, fresh) {
    st = x; K.reset(); K.shop = GB.state.get().shopStage || 1; size(); st.X.lv = levels(); K.lookAll(); K.look(K.cam.tx, K.cam.ty, 1, true);
    if (fresh || !x.X.m) startStep(x.i || 0); else if (Math.abs((x.w0 || K.W) - K.W) > 1) redo(); else if (!x.finished) (x.X.m.look || function () { ({ board: K.lookBoard, stove: K.lookStove, all: K.lookAll, plate: function () { K.look(K.D.x, 600, 1.1); } })[x.X.m.zone](); })();
    scene.panel();
  }
  // 이 동작을 처음부터 (화면을 접거나 펴서 자리가 바뀌었을 때)
  function redo() { if (!st || st.finished) return; if (st.gap > 0) { st.gap = 0; startStep(st.i + 1); return; } var b = JSON.parse(st.snap), lit = st.X.lit; if (st.X.b.bg && b.bg) b.bg.t = st.X.b.bg.t; else if (st.X.b.off && b.bg) GB.cookEarly.off(b, b.bg.st, st.X.b.off.s, b.bg.obj); st.X = mkX(b, st.req, st.brew); st.X.lit = lit; startStep(st.i); }
  function park() { if (st && st.uid && !st.finished && !st.dead) { st.w0 = K.W; st.X.pos = null; st.X.held = null; GB.sfx.hum(0); GB.sfx.bed(null, true); parked[st.uid] = st; } }
  // 다음으로 만들 주문: 만들다 둔 것 먼저, 그다음 아무도 안 잡은 주문 가운데 오래 기다린 손님. 직원이 만드는 것은 안 가져와요 (skip: 방금 맡긴 주문)
  function nextId(skip) {
    var ids = Object.keys(parked).concat(GB.nightPark ? GB.nightPark.ids() : []).map(Number);
    if (ids.length) return ids.sort(function (a, b) { return a - b; })[0];
    var q = api() ? api().tickets().filter(function (t) { return t.st === "queue" && t.id !== skip; }).sort(function (a, b) { return a.ratio - b.ratio; }) : [];
    return q.length ? q[0].id : null;
  }
  function switchTo(id) {
    if (id == null || (st && st.uid === id && !st.finished)) return;
    GB.ui.closeAll();
    GB.sfx.play("tap");
    if (parked[id]) { park(); var x = parked[id]; delete parked[id]; useSt(x); return; }
    var nt = api() && api().ticket(id); if (nt && nt.dish.kit === "night") { if (GB.nightPark.has(id) || api().take(id)) GB.go("night", { uid: id }); return; }      // 음료·칵테일·꼬치는 바 화면에서
    var t = api() && api().take(id); if (!t) return;
    park(); useSt(newSt(id, t.dish.id, t.dish.name, t.req), true);
  }
  function goNextOrShop(skip) { var n = nextId(skip); if (n != null) switchTo(n); else GB.go("shop", {}); }
  // 올려 둔 냄비·찜통·오븐은 다른 손질을 하는 동안에도, 다른 주문을 만드는 동안에도 익어요
  function bgTick(x, dt, quiet) { var b = x.X.b.bg; if (!b || x.finished) return; b.t += dt; if (b.t >= b.dur && !b.dinged) { b.dinged = true; GB.sfx.play("timer"); if (quiet) GB.ui.toast(x.name + ": " + GB.ui.josa(b.name, "이/가") + " 다 됐어요", 1300); } }
  // 만들다 둔 요리: 냄비는 익고, 손님이 가 버리면 정리
  GB.cookPark = {
    tick: function (dt) {
      Object.keys(parked).forEach(function (k) {
        var x = parked[k], t = api() && api().ticket(x.uid);
        if (!t || t.cancel || t.st !== "player") { delete parked[k]; if (t) api().drop(x.uid); GB.ui.toast("손님이 가 버려서 만들다 둔 " + GB.ui.josa(x.name, "은/는") + " 정리했어요", 1500); return; }
        bgTick(x, dt, true);
      });
    },
    has: function (id) { return !!parked[id]; },
    count: function () { return Object.keys(parked).length; },
  };

  /* 요리 중 사건 (0.9.3, 사용자 12-26 "요리 중에 이벤트 발생하면 사장님 사장님 하고 누가 말 걸어서 이벤트 확인하고 마저 조리하거나 손 남는 직원이 조리 이어가게")
     js/event/event.js 가 사건이 생길 때 부르면, 서빙 직원(없으면 다른 직원, 혼자면 지점장)이 풍선창으로 불러요. 그동안 조리와 가게는 멈춰요
     - [대답하고 마저 조리]: 그 자리에서 사건을 처리하고(받기·달래기·붙잡기) 하던 요리를 이어서
     - [OO에게 맡기고 가게로]: 손이 남는 직원이 하던 데서부터 이어 만들고, 사장님은 가게 화면에서 사건을 직접 봐요(단체 손님 묻는 창, 아이·먹튀는 톡). 손 남는 사람이 없으면 [잠깐 두고 가게 보기](만들다 둔 요리로 남아요) */
  var calls = [];
  function callOn() { return !!(st && st.uid && !st.dead && !st.lab && !st.camp && api() && api().open()); }
  GB.cookCall = function (kind, who) { if (!callOn()) return; if (calls.some(function (c) { return c.kind === kind && c.who === who; })) return; calls.push({ kind: kind, who: who }); };
  GB.cookCall.on = callOn;
  GB.cookCall.say = function (text) { if (!callOn()) return; var c = api().caller(); GB.sfx.play("notice"); GB.ui.toast((c ? c.name + ": " : "") + text, 2200); };
  GB.cookCall.pending = function () { return calls.length; };
  function showCall() {
    var q = calls.shift(), I = q && GB.evt && GB.evt.callInfo(q.kind, q.who); if (!I || !callOn()) { calls.length = 0; return; }
    var ui = GB.ui, A2 = api(), c = A2.caller() || { key: "owner", name: "지점장" }, me = st, helper = st.finished ? null : A2.freeHand(st.uid);
    var head = st.steps.length ? st.results.length / st.steps.length : 0, done = function () { if (st === me) st.pause = false; };
    st.pause = true; GB.sfx.hum(0); GB.sfx.bed(null); GB.sfx.play("hurry"); GB.cookKit.buzz && GB.cookKit.buzz(20);
    var face = GB.bart.icon("", 46, c.key), btn = [{ label: I.yes, cls: "primary", onClick: function () { I.act(true); done(); } }];
    if (I.no) btn.push({ label: I.no, onClick: function () { I.act(false); done(); } });
    if (!st.finished) btn.push(helper
      ? { label: GB.ui.josa(helper.info.name, "에게") + " 맡기고 가게로", onClick: function () { var h = A2.handOff(me.uid, head); if (h) { me.dead = true; GB.ui.toast(GB.ui.josa(h.name, "이/가") + " " + GB.ui.josa(me.name, "을/를") + " 이어서 만들어요", 1800); } GB.go("shop", {}); } }
      : { label: "잠깐 두고 가게 보기", onClick: function () { GB.go("shop", {}); } });
    ui.balloon({ title: "사장님! 사장님!", cls: "ev-ask ev-call", closable: false, buttons: btn,
      content: ui.el("div", { class: "ev-who" }, [face, ui.el("div", { class: "grow" }, [ui.el("b", { text: c.name }), ui.el("div", { class: "place-text", text: I.line })])]) });
  }

  function startStep(i) { st.i = i; st.gap = 0; st.snap = JSON.stringify(st.X.b); st.w0 = K.W; var s = st.steps[i], o = s.opt; if (o.eat) { if (st.X.b.onBoard || st.X.b.stock.length) { st.X.b.onBoard = null; st.X.b.stock = []; } } st.X.plateItem = null; E.start(st.X, s); scene.panel(); }
  function afterStep() {
    var r = st.X.m.res; if (st.X.m.short) st.short = 1; if (GB.eve && GB.eve.slip(st, r)) r = "삐끗"; st.results.push(r); if (st.X.m.why && r !== "삐끗") st.why.push({ kind: st.X.m.kind, n: st.steps[st.i].name, r: r, t: st.X.m.why }); if (r === "삐끗") { st.gap = GB.eve.DOZE; return; } if (r) { st.flash = { text: r, t: 0.9 }; if (r === "아쉬움") GB.sfx.play("miss"); }
    if (st.results.length >= st.steps.length) {
      st.finished = true; st.serve = 0; st.sc = GB.cookGrade.stars(st.results, st.steps.map(function (s) { return s.kind; })); if (st.short) st.sc = 1;      // 반쯤 빈 접시로 벨을 눌렀으면 ★1
      if (st.uid && api()) { api().deliver(st.uid, st.sc, st.X.b.amt); st.delivered = true; }   // 다 되면 바로 배식구로
      GB.sfx.bed(null); if (!st.rung) GB.sfx.play("bell"); scene.panel(); finishDish(); return;
    }
    st.gap = st.rung ? 0.45 : r ? 0.7 : 0.4;
  }
  function pic(ctx, x, y, w, h, o) { if (st.brew) GB.bart.item(ctx, st.dish, x, y, Math.min(w, h)); else A().draw(ctx, st.dish, x, y, w, h, o); }
  function finishDish() {
    if (st.camp) { campDone(); return; }
    if (st.lab) { var m0 = st; GB.research.cooked(st.sc, B.snap(st.X.b).plate); setTimeout(function () { if (st === m0 && GB.current === scene) GB.go("research"); }, 1300); return; }
    var sc = st.sc, me = st; if (me.brew) GB.scenes.potion.made(me.dish, sc);
    setTimeout(function () {
      if (st !== me || GB.current !== scene) return; GB.sfx.play(sc > 1 ? "dish" : "miss"); [1, 2, 3].slice(0, sc).forEach(function (n) { setTimeout(function () { if (st === me) GB.sfx.play("star" + n, 0.8); }, 200 + n * 170); });
      var count = function (k) { return st.results.filter(function (x) { return x === k; }).length; };
      GB.ui.balloon({
        title: st.name + " 완성 " + "★".repeat(sc),
        text: "완벽 " + count("완벽") + " · 좋음 " + count("좋음") + " · 아쉬움 " + count("아쉬움") + (count("삐끗") ? " · 졸다가 삐끗 1" : "") + (st.delivered ? " · 배식구에 올렸어요" : "") + (st.brew && sc === 3 ? " · 효과가 1.25배예요" : st.brew && sc === 1 ? " · 효과가 조금 약해요" : ""),
        closable: false, content: amtNote(),
        buttons: (function () {
          if (st.brew) return [{ label: "공방으로 돌아가기", cls: "primary", onClick: function () { GB.go("potion", { done: st.dish, star: sc }); } }];
          if (!st.uid) return [{ label: "가게로 가기", cls: "primary", onClick: function () { GB.go("shop", {}); } }];
          var n = nextId();
          return n != null
            ? [{ label: "다음 주문 만들기", cls: "primary", onClick: function () { goNextOrShop(); } }, { label: "가게 보기", onClick: function () { GB.go("shop", {}); } }]
            : [{ label: "가게 보기", cls: "primary", onClick: function () { GB.go("shop", {}); } }];
        })(),
      });
    }, 900);
  }

  // 캠핑 스탭밀(js/camp/): 다 만들면 재료를 쓰고, 커피나 다 같이 먹기로
  function campDone() {
    var sc = st.sc, me = st, what = K.camp.what, M = GB.camp.meal(); GB.camp.cooked(what, sc); var nx = M && M.stage === "coffee" ? "모카포트 커피 내리기" : "다 같이 먹기";
    setTimeout(function () {
      if (st !== me || GB.current !== scene) return; GB.sfx.play(sc > 1 ? "dish" : "miss"); [1, 2, 3].slice(0, sc).forEach(function (n) { setTimeout(function () { if (st === me) GB.sfx.play("star" + n, 0.8); }, 200 + n * 170); });
      var f = GB.camp.scaled(GB.camp.FX[st.dish] || {}, sc), w = GB.camp.words(f);
      GB.ui.balloon({ title: st.name + " 완성 " + "★".repeat(sc), text: (w.length ? "먹으면 " + w.join(", ") : "별이 낮아서 특별한 효과는 없어요") + " · " + K.camp.n + (what === "coffee" ? "잔" : "인분"), closable: false, content: amtNote(),
        buttons: [{ label: nx, cls: "primary", onClick: function () { GB.camp.next(); } }] });
    }, 900);
  }
  // 완성 풍선에 넣은 양과 부탁 한 줄
  function amtNote() {
    var kids = [], bad = st.why.slice().sort(function (a, b) { return (a.r === "아쉬움" ? 0 : 1) - (b.r === "아쉬움" ? 0 : 1); }).slice(0, 3); if (st.sc < 3 || !st.brew) bad.forEach(function (w) { kids.push(GB.ui.el("p", { class: w.r === "아쉬움" ? "neg" : "", text: w.n + ": " + w.t })); });      // 왜 완벽이 아니었나
    if (st.brew) return kids.length ? GB.ui.el("div", { class: "amt-note" }, kids) : null; var T = GB.cookAmt, a = st.X.b.amt, r = st.req, fl = T.flavor(st.dish, a); if (r) { var ok = (a[r.k] == null ? 2 : a[r.k]) === r.lv; kids.push(GB.ui.el("p", { class: ok ? "pos" : "neg", text: "부탁: " + T.label(r) + (ok ? " · 딱 맞췄어요!" : " · 양이 달라요") })); }
    if (fl) kids.push(GB.ui.el("p", { text: fl })); if (st.uid && st.sc >= 3) kids.push(GB.ui.el("p", { class: "pos", text: "★3 손맛! 손님이 팁을 더 얹어 줘요" })); return kids.length ? GB.ui.el("div", { class: "amt-note" }, kids) : null;
  }
  // 화면 오른쪽 위에 늘 붙어 있는 손님 부탁 쪽지. 맞추면 초록으로
  function drawReq(c, t) {
    var r = st.req; if (!r) return; var T = GB.cookAmt, txt = "부탁: " + T.label(r), lv = st.X.b.amt[r.k], now = null, m = st.X.m; if (lv == null && m.L) { var q = m.L.filter(function (z) { return z.k === r.k; })[0]; if (q && q.u) now = T.level(r.k, q.u); } if (lv == null && m.u) { if (m.o.amt === r.k) now = T.level("dust", m.u); } if (lv == null) lv = now;
    var ok = lv === r.lv, s = 18; c.save(); c.font = GB.font(s, 700); var w = c.measureText(txt).width + 44, x = V.w - V.f.r - w - 4, y = V.f.t + V.strip + 20 + (V.w < 760 ? 44 : 0), p = !ok && st.time < 6 ? 1 + 0.05 * Math.sin(t * 8) : 1; c.translate(x + w / 2, y + 19); c.scale(p, p); c.rotate(0.02);
    U.box(c, -w / 2, -19, w, 38, 10, ok ? "#dff5d8" : "#fff2c9", 2.6, ok ? "#3f9a4c" : "#d9583f"); c.fillStyle = "#3a2010"; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText(txt, -w / 2 + 12, 1); c.fillStyle = ok ? "#3f9a4c" : "#d9583f"; c.textAlign = "center"; c.fillText(ok ? "✓" : "!", w / 2 - 15, 1); c.restore();
  }

  function orderSig() { return api() && st && st.uid ? api().tickets().map(function (t) { return t.id + t.st; }).join(",") + "|" + Object.keys(parked).join(",") : ""; }
  // 맨 위 줄: 영업 시계 · 연속 · 주문표(js/orders.js). 누르면 그 주문으로 바꿔 만들어요
  function drawStrip(ctx, w, t) {
    var A2 = api(); if (!A2) return;
    var cmb = A2.combo(), l1 = A2.clock().replace(/^\S+ /, ""), l2 = (A2.running() ? "" : "멈춤 · ") + (cmb ? "연속 " + cmb : "가게 " + (relaxed() ? GB.state.RULES.cookFlowRelaxed : GB.state.RULES.cookFlow) + "배");
    var h = V.strip - 6, big = h > 58, r = big ? 25 : 21, x = V.f.tlx + 62 * Math.max(0.86, V.f.u), cy = h / 2 + 2; GB.dayClock.draw(ctx, x + r, cy, r, A2.progress(), t); st._clock = x + r * 2; x += r * 2 + 7;
    ctx.save(); ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.lineJoin = "round"; ctx.lineWidth = 4; ctx.strokeStyle = "rgba(35,18,35,.85)"; ctx.font = GB.font(big ? 22 : 19, 400, true); ctx.strokeText(l1, x, cy - h * 0.18); ctx.fillStyle = "#fff"; ctx.fillText(l1, x, cy - h * 0.18); var tw = ctx.measureText(l1).width;
    ctx.font = GB.font(15, 700); ctx.strokeText(l2, x, cy + h * 0.24); ctx.fillStyle = cmb >= 5 ? "#ffd36b" : "#fff"; ctx.fillText(l2, x, cy + h * 0.24); tw = Math.max(tw, ctx.measureText(l2).width, 62); ctx.restore();
    var list = A2.tickets(true).map(function (o) { o.cur = o.id === st.uid; o.parked = !!parked[o.id] || GB.nightPark.has(o.id); return o; }).sort(function (p, q) { return (q.cur ? 1 : 0) - (p.cur ? 1 : 0) || p.id - q.id; });
    GB.orderRail.draw(ctx, list, x + tw + 16, w - V.f.r - 62 * Math.max(0.86, V.f.u), 4, h, t);
  }


  // ── 주방 그리기: 화구나 냉각대, 오븐, 도마, 접시, 팬 차례로
  function lvIdx(kind, v) { return kind === "burner" ? (v >= 6 ? 3 : v >= 4 ? 2 : 1) : Math.max(1, v); }
  function kitchen(c, t) {
    var X = st.X, b = X.b, m = X.m, v = b.vessel, lv = X.lv, S = K.S, cs = st.cs, O = K.OV, sm = K.small(lv.burner), ov = m.oven ? m.oven() : { open: false, glow: b.bg && b.bg.st === "oven" ? 0.8 : 0, obj: b.bg && b.bg.st === "oven" ? b.bg.obj : b.off && b.off.st === "oven" ? b.off.obj : null }; K.busy = !!(m.L || m.closeAt); K.floor(c, t);
    if (cs < 0.99) { c.save(); c.translate(0, cs * 1000); K.shade(c, S.x, K.SP.y + 20, 296, 330, 0.24); Art.put(c, "ck_stove_" + lvIdx("burner", lv.burner), S.x, K.SP.y); GB.cookLever.draw(c, X, m, t); if (X.fire > 0.03) { Art.put(c, "ck_fire", S.x, S.y, { rot: Math.sin(t * 13) * 0.05, s: ((Art.has("ck_fire") ? 1.17 : 0.94) + 0.04 * Math.sin(t * 23)) * (0.8 + 0.2 * Math.min(1, X.fire * 1.3)), a: Math.min(1, X.fire * 1.4) }); U.glow(c, S.x, S.y, 330, "255,150,60", 0.28 * X.fire); }
      if (b.soup || b.bg && b.bg.st === "soup") { if (b.bg) Art.put(c, "ck_fire_small", sm[0].x, sm[0].y, { s: 1.1 + 0.06 * Math.sin(t * 21) }); if (m.kind !== "arrange") { var hot = b.bg && b.bg.t >= b.bg.dur; Art.put(c, hot || b.bg && b.bg.t > b.bg.dur * 0.7 ? "ck_soup_pot_hot" : "ck_soup_pot", sm[0].x + (hot ? Math.sin(t * 40) * 3 : 0), sm[0].y, { s: lv.burner > 4 ? 0.78 : 1 }); if (b.bg) ring(c, sm[0].x, sm[0].y, 84, b.bg, t); } } c.restore(); }
    if (cs > 0.01) { c.save(); c.translate(0, (1 - cs) * 1000); K.shade(c, S.x, K.SP.y + 20, 296, 330, 0.24); Art.put(c, "ck_cold_" + Math.min(2, lv.cold), S.x, K.SP.y); Art.put(c, "ck_frost", S.x, S.y, { a: 0.4 + 0.15 * Math.sin(t * 2) }); c.restore(); }
    if (!K.camp) Art.put(c, "ck_oven_" + Math.min(3, lv.oven) + (ov.open || ov.obj ? "_open" : ""), O.x, O.y); if (!K.camp && ov.glow > 0 || b.off && ov.obj) { var mo = Art.has("ck_oven_" + Math.min(3, lv.oven)) ? [[450, 162, 19], [414, 64, 62], [414, 43, 80]][Math.min(3, lv.oven) - 1] : [380, 90, 20], oy = O.y + mo[2]; c.save(); c.beginPath(); c.rect(O.mx - mo[0] / 2, oy - mo[1] / 2, mo[0], mo[1]); c.clip(); if (ov.obj) { c.save(); c.translate(O.mx, oy); c.scale(0.62, 0.42); GB.cookSteps.tray(c, 0, 0, ov.obj, 0, t); c.restore(); } Art.put(c, "ck_oven_glow", O.mx, oy, { a: ov.glow * (0.65 + 0.15 * Math.sin(t * 9)) }); c.restore(); } if (b.bg && b.bg.st === "oven") K.bar(c, O.x, 372, 380, Math.min(1, b.bg.t / b.bg.dur) * 0.72, 0.7, 1);
    if (b.bk > 0.01) { var by = K.B.y + (1 - b.bk) * 900; if (!(m.hideBoard && m.hideBoard())) { K.shadow(c, K.B.x, by, 290, 205, 0); Art.put(c, "ck_board", K.B.x, by); } }
    if (m.under) m.under(c, t); if (b.obj && b.bk > 0.1) B.obj(c, b.obj, K.B.x, K.B.y + (1 - b.bk) * 900, t);
    if (m.dial) m.dial(c, t); B.drawPlate(c, b, t, X);
    if (v && v.kind === "basket") { K.shadow(c, S.x, S.y, 240, 240, 0); Art.put(c, "ck_fryer", S.x, S.y); }
    var vd = m.hideV ? null : v, vt = vd && (X.held || vd.held); X.items.forEach(function (o) { if (o !== X.held && !(m.hideP && vd)) item(c, o, t); });
    if (vd) { var P0 = vd.P; if (m.hideP) vd.P = []; var o = m.liquid ? m.liquid() : v.kind === "pot" && b.liq && v.P.some(function (q) { return q.k === "soup"; }) ? { liquid: b.liq, level: 1 } : {}; if (m.inside) o.inside = m.inside; if (b.steam) o.inside = function (c) { var s = {}; for (var k in b.steam) s[k] = b.steam[k]; s.z = 0.86; s.legs = [[-150, -60, Math.PI + 0.35], [150, -60, -0.35], [-140, 76, Math.PI - 0.35], [140, 76, 0.35]]; if (m.kind !== "dish") B.obj(c, s, 0, 0, t); }; c.save(); if (v.kind === "basket" && m.dp) c.globalAlpha = 1 - 0.25 * m.dp; B.drawVessel(c, vd, t, o); c.restore(); vd.P = P0; if (b.bg && b.bg.st === "steam") { var w = b.bg.t >= b.bg.dur; Art.put(c, "ck_steamer_lid", v.x + (w ? Math.sin(t * 38) * 3 : 0), v.y - 6); ring(c, v.x, v.y, 262, b.bg, t); if (Math.random() < 0.2) E.smoke(X, v.x + K.rnd(-190, 190), v.y + K.rnd(-190, 190)); } }
    if (m.hideP && vd) X.items.forEach(function (o) { if (o !== X.held) item(c, o, t); }); if (X.held) item(c, X.held, t);
    if (m.over) m.over(c, t); GB.cookEarly.over(c, X, t); X.smoke.forEach(function (q) { c.save(); c.globalAlpha = q.t * 0.42; U.ell(c, q.x + Math.sin(q.t * 5) * 8, q.y - (1 - q.t) * 120, 50 - q.t * 28, 50 - q.t * 28, q.d ? "#5a4a4a" : "#fff"); c.restore(); });
  }
  function item(c, o, t) { var k = o.pop < 1 ? 0.6 + 0.4 * o.pop : 1; if (k < 1) { c.save(); c.translate(o.x, o.y); c.scale(k, k); c.translate(-o.x, -o.y); } o.draw(c, o.x, o.y, o.lift, t); if (k < 1) c.restore(); }
  function ring(c, x, y, r, g, t) { var p = K.clamp(g.t / g.dur, 0, 1), done = p >= 1, late = g.t > g.dur + g.win; c.beginPath(); c.arc(x, y, r, 0, 7); c.lineWidth = 17; c.strokeStyle = "rgba(67,40,26,.85)"; c.stroke(); c.beginPath(); c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p); c.lineWidth = 9; c.strokeStyle = late ? "#ff6a4a" : done ? (Math.sin(t * 10) > 0 ? "#ffd95a" : "#fff") : "#7fe08a"; c.lineCap = "round"; c.stroke(); }

  function menu() {
    var ui = GB.ui, s = GB.state.get(), shown = st.steps.filter(function (q) { return q.kind !== "serve"; }), others = st.uid && api() ? api().tickets(true).filter(function (t) { return t.id !== st.uid; }) : [], box;
    var list = ui.el("div", { class: "list" }, st.steps.map(function (sp, k) { var r = st.results[k], now = k === st.results.length && !st.finished; return ui.el("div", { class: "list-item" + (now ? " total" : "") }, [ui.el("span", { text: (k + 1) + ". " + sp.name }), ui.el("span", { class: r === "완벽" ? "pos" : r === "아쉬움" ? "neg" : "", text: r || (k < st.results.length ? "했어요" : now ? "지금" : "") })]); }));
    var kids = [list]; if (others.length) kids.push(ui.el("div", { class: "sec", text: "다른 주문 (누르면 바꿔 만들어요)" }), ui.el("div", { class: "list" }, others.map(function (t) { return ui.el("div", { class: "list-item" }, [ui.el("span", { class: "grow", text: t.name + (t.req ? " · " + GB.cookAmt.label(t.req) : "") + (parked[t.id] ? " · 만들다 둠" : t.by ? " · " + t.by + " 조리 중" : "") }), ui.button(parked[t.id] ? "이어서" : "만들기", function () { box.close(); switchTo(t.id); }, "small")]); })));
    kids.push(ui.el("div", { class: "sec", text: "조리하는 동안 가게 시간" }), ui.segmented([{ label: "보통", value: false }, { label: "느긋하게", value: true }], !!s.relaxedCook, function (v) { s.relaxedCook = v; GB.state.save(); }));
    var btn = [{ label: "계속 만들기", cls: "primary" }]; if (st.uid && !st.finished) btn.unshift({ label: "지점장에게 맡기기", onClick: function () { st.dead = true; api() && api().giveBack(st.uid); goNextOrShop(st.uid); } });
    st.pause = true; GB.sfx.bed(null); box = ui.balloon({ title: st.name, content: ui.el("div", { class: "b-scroll" }, kids), buttons: btn, onClose: function () { if (st) st.pause = false; } });
  }
  function leaveCook() { if (st && st.camp) { if (st.finished) { GB.camp.next(); return; } GB.ui.confirm("스탭밀을 그만둘까요?", "재료는 그대로 창고에 있어요. 먹지 않고 바로 맵으로 들어가요.", "그만두고 출발", function () { GB.camp.skip(); GB.trip.go(); }, "계속 만들기"); return; } if (st && st.lab) { if (!st.finished) GB.ui.confirm("잠깐 멈출까요?", "넣은 재료는 그대로 두니까, 오늘 밤 안에는 언제든 이 자리에서 다시 할 수 있어요.", "멈추기", function () { GB.go("research"); }, "계속 만들기"); return; } if (scene._back) { GB.go(scene._back); return; } if (st && st.brew) { if (st.finished) GB.go("potion", { done: st.dish, star: st.sc }); else GB.ui.confirm("그만둘까요?", "넣은 재료는 돌려받지 못해요.", "그만두기", function () { GB.go("potion"); }, "계속 만들기"); return; } GB.go("shop", {}); }

  var scene = {
    title: "", assetGroup: "cook",
    enter: function (p) {
      p = p || {}; st = null; calls.length = 0; K.camp = p.camp || null; GB.cookSnd.ready(); GB.orderRail.reset(); scene._ov = false; scene._back = p.back || null; scene._lv = p.lv || null; GB.ui.setPanel([]); Art.preload();
      if (p.research) { useSt(labSt(), true); return; } if (p.uid && parked[p.uid]) { var x = parked[p.uid]; delete parked[p.uid]; useSt(x); return; }
      var tk = p.uid && api() ? api().ticket(p.uid) : null, ns = newSt(p.uid, p.brew || p.dish || "dish_float_friedrice", p.name, tk ? tk.req : p.req); if (p.camp) { ns.camp = true; ns.slipAt = -1; } useSt(ns, true);
    },
    leave: function () { GB.sfx.hum(0); GB.sfx.bed(null, true); park(); },
    resize: function () { if (!st) return; if (size() && st.X.m) redo(); },
    panel: function () {
      if (!st) return; GB.ui.setPanel([]); if (st.ui === V.strip && scene._ov) { scene._sig = orderSig(); return; }
      var a = GB.ui.rb("exit", "", leaveCook, "sq cook-x", 27), b = GB.ui.rb("gear", "", menu, "sq cook-m", 27); a.setAttribute("aria-label", "가게 보기"); b.setAttribute("aria-label", "조리 차례와 설정"); GB.ui.setOverlay([a, b]); st.ui = V.strip; scene._ov = true; scene._sig = orderSig();
    },
    update: function (dt) {
      if (!st || dt <= 0.0005) return !!st; if (st.pause && !document.querySelector(".balloon")) st.pause = false;
      var fx = K.fx, X = st.X, A2 = api(), b = X.b; if (st.flash) { st.flash.t -= dt; if (st.flash.t <= 0) st.flash = null; }
      // 영업 중이면 가게 시간도 느리게 흘러요 (재료를 옮겨 담는 동안은 멈춤)
      if (calls.length && !document.querySelector(".balloon")) showCall();      // 요리 중 사건: 직원이 불러요
      if (st.uid && A2 && A2.running() && !st.pause && !calls.length) {
        if (st.finished || X.m.kind !== "fill") A2.tick(dt * (relaxed() ? GB.state.RULES.cookFlowRelaxed : GB.state.RULES.cookFlow)); GB.cookPark.tick(dt); GB.nightPark.tick();
        if (!st.finished && !st.dead) { var tk = A2.ticket(st.uid); if (!tk || tk.cancel || tk.st !== "player") { st.dead = true; if (tk) A2.drop(st.uid); GB.ui.toast("손님이 기다리다 가셔서 " + GB.ui.josa(st.name, "은/는") + " 그만 만들었어요", 1800); goNextOrShop(); return true; } }
      }
      K.fxTick(dt); if (st.finished) { st.serve = Math.min(1, st.serve + dt * 1.6); return true; } if (st.pause) return true; if (fx.stop > 0) { fx.stop -= dt; return true; }
      st.time += dt; if (st.doze) GB.eve.dozeTick(st, dt); K.camTick(dt); bgTick(st, dt, false); GB.cookEarly.tick(X, dt); GB.cookBell.tick(st, dt); if (st.rung && !(st.gap > 0) && X.m.kind === "serve" && !X.m.out && !X.m.done) X.m.bell(); var cold = X.m.kind === "freeze" ? 1 : 0; st.cs = K.lerp(st.cs, cold, K.ease(0.002, dt)); E.tick(X, dt);
      if (st.gap > 0) { st.gap -= dt; if (st.gap <= 0) startStep(st.i + 1); } else if (X.m.done) afterStep();
      return true;
    },
    pointer: function (ty, x, y) {
      if (!st) return;
      var up1 = V.strip && y - V.f.t < V.strip, h = GB.orderRail.ptr(ty, x, up1); if (h) { if (h !== 1) { if (h.id != null) switchTo(h.id); else menu(); } return; }      // 주문 줄: 밀면 옆으로, 톡 누르면 그 주문으로 (js/orders.js)
      if (ty === "down" && up1 && x < st._clock + 60 && x > V.f.tlx + 56) { GB.ui.toast(GB.dayClock.left(api() ? api().progress() : 0), 1800); return; }
      if (ty === "down" && GB.eve && !st.finished && GB.eve.chipHit(x, y)) return;
      if (st.finished || st.pause) return; if (ty === "down" && (GB.cookEarly.press(st.X, x, y) || GB.cookBell.press(st, x, y))) return; if (st.gap > 0 && ty === "down") return; E.ptr(st.X, ty, x, y);
    },
    draw: function (c, w, h, t) {
      if (!st) return; var f = GB.layout.safe(); if (!V.f || V.w !== f.W || V.h !== f.H) { if (size()) redo(); }
      c.fillStyle = "#3b2a33"; c.fillRect(0, 0, w, h); K.begin(c, t); kitchen(c, t); K.fxDraw(c); K.end(c);
      var fs = Math.max(17, Math.min(27, K.k * 50)), px = V.f.l + V.strip * 0, cx = V.w / 2 + (V.f.tlx > V.f.l ? 20 : 0), y0 = V.f.t + V.strip;
      if (V.strip) { var g = c.createLinearGradient(0, 0, 0, V.f.t + V.strip + 16); g.addColorStop(0, "rgba(40,24,40,.78)"); g.addColorStop(0.75, "rgba(40,24,40,.5)"); g.addColorStop(1, "rgba(40,24,40,0)"); c.fillStyle = g; c.fillRect(0, 0, w, V.f.t + V.strip + 16); c.save(); c.translate(0, V.f.t); drawStrip(c, w, t); c.restore(); }
      if (st.finished) {
        c.fillStyle = "rgba(44,24,30," + 0.45 * st.serve + ")"; c.fillRect(0, 0, w, h); var q = st.serve, S = Math.min(w, h * 1.3) * 0.42, by = q < 0.6 ? (1 - q / 0.6) * -h * 0.5 : -Math.abs(Math.sin((q - 0.6) * 10)) * (1 - q) * h * 0.08; U.glow(c, w / 2, h * 0.45, S * 1.1, "255,225,140", 0.6 * q); for (var k = 0; k < 10; k++) { var an = k / 10 * Math.PI * 2 + t * 0.6; K.star(c, w / 2 + Math.cos(an) * S * 0.78, h * 0.45 + Math.sin(an) * S * 0.5, 7 + 3 * Math.sin(t * 5 + k), "rgba(255,224,138," + 0.9 * q + ")"); }
        if (st.camp && st.dish === "camp_coffee") { c.save(); c.translate(w / 2, h * 0.45 + by); c.scale(S / 620, S / 620); GB.campMugs(c, st.X.b, K.camp.n, t); c.restore(); } else if (!st.lab && (st.brew || A().load(st.dish).ok)) pic(c, w / 2, h * 0.45 + by, S * 1.15, S * 0.95, { shape: "round", fit: true, showId: false }); else { c.save(); c.translate(w / 2, h * 0.45 + by); c.scale(S / 520, S / 520); B.drawPlate(c, st.X.b, t, { plateItem: { x: 0, y: 0, z: 1, lift: 0 } }); c.restore(); }      // 요리 그림이 아직 없으면 방금 담은 접시를 그대로 K.text(c, st.name + " " + "★".repeat(st.sc || 2), w / 2, h * 0.45 + S * 0.62, Math.max(24, fs * 1.3), "#ffd95a", q, true); return;
      }
      drawReq(c, t); if (GB.eve && !st.brew) GB.eve.chipDraw(c, V.f.tlx, y0 + (V.w < 760 ? 52 : 10), t);
      // 할 일 한 줄과 단계 별. 벨은 그 뒤에서 스르륵 내려와요
      var txt = st.X.m.hint(), n = st.steps.length, sw = Math.min(26, fs * 1.05), hy = y0 + fs * 1.05; GB.cookBell.draw(c, st, cx - n * sw / 2 - 8, hy + fs * 0.85, hy + fs * 1.5 + sw * 0.45, fs, t); c.save(); c.font = GB.font(fs, 400, true); var tw = c.measureText(txt).width; c.restore(); U.box(c, cx - tw / 2 - fs * 0.8, hy - fs * 0.85, tw + fs * 1.6, fs * 1.7, fs * 0.85, "rgba(51,37,74,.92)", 2.5, "#fff"); K.text(c, txt, cx, hy + fs * 0.04, fs, "#fff", 1, true);
      var yy = hy + fs * 1.5; U.box(c, cx - n * sw / 2 - 8, yy - sw * 0.52, n * sw + 16, sw * 1.04, sw * 0.52, "rgba(51,37,74,.82)"); for (var i = 0; i < n; i++) { var r = st.results[i], on = i < st.results.length; K.star(c, cx + (i - (n - 1) / 2) * sw, yy, sw * (i === st.i && !on ? 0.42 + 0.05 * Math.sin(t * 6) : 0.38), r === "아쉬움" ? "#ff9aa6" : r === "삐끗" ? "#c9a2ff" : r === "좋음" ? "#8be8a8" : on ? "#ffd95a" : i === st.i ? "#fff" : "rgba(255,255,255,.35)", 1.6); }
      if (st.flash) { var z = st.flash, a = Math.min(1, z.t * 3), up = (0.9 - z.t) * 26; K.text(c, z.text + "!", cx + n * sw / 2 + 58, yy - up * 0.3, fs * (z.text === "완벽" ? 1.15 : 0.95), z.text === "완벽" ? "#ffd95a" : z.text === "좋음" ? "#c4f5d3" : "#ffc2ca", a, true); }
      GB.cookEarly.label(c, st.X, V.f, yy + sw * 0.7, fs, t);
      if (st.doze) GB.eve.dozeDraw(c, st, w, h, t);
    },
  };
  scene._parked = function () { return parked; }; scene._switchTo = switchTo; scene._st = function () { return st; }; scene._recipes = R.dishes; scene._brews = R.brews;
  return scene;
})();
