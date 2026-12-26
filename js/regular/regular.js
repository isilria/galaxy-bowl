/* 단골 규칙 — 누가 언제 오나, 부탁, 특별 요리 잠금과 배우기. 화면은 story.js
   저장은 state.reg = { dok: { st, n, last, held, tries, seen1, seen2 }, opal: {…} }
   st: 0 아직 모름 · 1 오는 중(n = 맛있게 먹고 간 저녁) · 2 단골이 됨(영업 뒤 첫 이야기 차례) · 3 부탁을 받음 · 4 부탁한 요리를 맛봄(둘째 이야기 차례) · 5 특별 요리를 배움
   free: 0.7.x 저장에서 이미 팔던 특별 요리. 잠그지 않고 이야기만 봐요
   한 단골의 길은 셋: 세 번 들르기 → 재료 구하기 → 직접 만들어 내기 */
GB.reg = (function () {
  var X = GB.regData, D = GB.data, ui = GB.ui;
  function S() { return GB.state.get(); }
  function of(k) { var s = S(); s.reg = s.reg || {}; return s.reg[k] || (s.reg[k] = { st: 0, n: 0, last: 0, held: null, tries: 0 }); }
  function dish(k) { return D.DISH[X[k].dish]; }
  function each(f) { X.ORDER.forEach(f); }

  // ── 특별 요리: 부탁을 들어주기 전에는 요리사가 있어도 잠겨 있어요 ──
  function locks(id) { return X.ORDER.some(function (k) { return X[k].dish === id && of(k).st < 4 && !of(k).free && !(GB.research && GB.research.found(id)); }); }
  function fromOld() { var s = S(); s.reg = {}; each(function (k) { var d = dish(k); if (s.known.indexOf(d.id) >= 0 || GB.state.hasCook(X[k].race) && (!d.unlock.cold || s.cold)) of(k).free = true; }); }
  // 재료가 나는 곳. 새 원정이 있으면 그 원정지 이름으로, 아직 안 열렸으면 열리는 날도
  function where(id) {
    var I = D.ING[id], P = GB.b2plan; if (I.market) return "시장"; if (!GB.trip || !P) return I.where;
    var M = GB.b2data, X2 = GB.b2dex, l = P.LIST.filter(function (a) {      // 처음부터 꼭 나는 곳만 (자갈 들판의 게처럼 나중 주에나 나오는 곳은 빼요)
      var T = M.THEME[a]; return ["T", "B", "P"].some(function (c) { return M.GATH[T[c]].ing === id; }) || T.mons[0].some(function (q) { return q.some(function (k) { return X2.MON[k].loot[0].id === id; }); }); }), on = l.filter(function (a) { return P.AREA[a].day <= S().day; }); if (!l.length) return I.where;
    return on.length ? on.slice(0, 2).map(function (a) { return P.AREA[a].nick || P.AREA[a].name; }).join("·") : P.AREA[l[0]].name + " " + GB.ch.dt(P.AREA[l[0]].day) + "부터";
  }
  function lockText(id) { var k = X.ORDER.filter(function (q) { return X[q].dish === id; })[0]; return "단골 " + X[k].name + "의 부탁을 들어주면"; }
  function lack(k) { var s = S(), d = dish(k); return Object.keys(d.need).map(function (id) { return { id: id, name: D.ING[id].name, have: s.stock[id] || 0, need: d.need[id], where: where(id) }; }); }
  function ready(k) { return of(k).st === 3 && lack(k).every(function (q) { return q.have >= q.need; }); }
  function wants() { var o = {}; each(function (k) { if (of(k).st === 3) lack(k).forEach(function (q) { if (q.have < q.need) o[q.id] = q.need - q.have; }); }); return o; }      // 부탁에 모자란 재료

  // ── 저녁마다: 누가 오나 ──
  function tonight(k) {
    var s = S(), q = X[k], r = of(k), gap = s.day - (r.last || 0);
    if (s.day < q.day && !r.st || !q.open(s) || r.st === 2 || r.st === 4) return false;
    return ready(k) || !r.last || gap > 2 || r.force || Math.random() < X.COME;
  }
  function open(rt) {
    giveBack(); each(function (k, i) {
      var come = tonight(k), full = come && ready(k); if (of(k).st === 3) hold(k, full);
      if (!come) return; var q = X[k], gift = full, t = (gift ? 7 : 16 + Math.random() * 46) + i * 9; delete of(k).force;
      rt.spawnList.push({ t: t, direct: true, reg: k, race: q.race, who: q.spr });
      if (of(k).st === 5) { var c = D.RACES[q.race].cus; rt.spawnList.push({ t: t + 3.5, direct: true, pal: k, race: q.race, who: c[Math.floor(Math.random() * c.length)] }); }
    });
    rt.spawnList.sort(function (a, b) { return a.t - b.t; });
  }
  // 부탁 재료는 문을 열 때 있는 만큼 따로 챙겨 둬요 (다른 요리에 안 쓰이게). 못 내면 문 닫을 때 별까지 그대로 돌려받아요
  function hold(k, full) {
    var d = { need: {} }, was = {}, h = {}; lack(k).forEach(function (q) { if (q.have > 0) d.need[q.id] = Math.min(q.have, q.need); }); Object.keys(d.need).forEach(function (id) { was[id] = GB.state.starsOf(id); });
    var q = GB.state.takeFor(d); Object.keys(d.need).forEach(function (id) { var now = GB.state.starsOf(id); h[id] = {}; [1, 2, 3].forEach(function (n) { if (was[id][n] > now[n]) h[id][n] = was[id][n] - now[n]; }); });
    of(k).held = { ing: h, q: q, full: !!full };
  }
  function giveBack(k) { (k ? [k] : X.ORDER).forEach(function (w) { var r = of(w); if (!r.held) return; var h = r.held.ing; Object.keys(h).forEach(function (id) { Object.keys(h[id]).forEach(function (n) { GB.state.addStock(id, h[id][n], +n); }); }); r.held = null; }); }

  // ── 손님 ──
  function arrive(g) {
    var q = X[g.reg], r = of(g.reg), gift = !!(r.held && r.held.full); g.patience = g.patienceMax = gift ? 175 : g.patience * 1.7;
    if (!r.st) r.st = 1;
    GB.regUI.card(g.reg, gift ? q.say.gift : r.st === 5 ? q.say.pal : r.st === 3 ? q.say.wait : q.say.v[Math.min(2, r.n)]);
  }
  function gift(k) { var r = of(k); return r.held && r.held.full ? { ingQ: r.held.q, best: { m: { dish: X[k].dish, rate: 1 }, d: dish(k), taste: 2, face: { icon: "🙏" } } } : null; }
  function ordered(g) { g.bubble = { text: "부탁한 그거, 될까" + (g.reg === "dok" ? "?" : "요?"), t: 4 }; GB.regUI.card(g.reg, "부탁한 " + ui.josa(dish(g.reg).name, "을/를") + " 기다려요. 보라색 주문표를 눌러 직접 만들어 주세요.", 8000); }
  // 다 먹었을 때. 돌려주는 말이 나가면서 하는 말풍선이 돼요
  function ate(g, t, band) {
    if (band === "bad" && t.stars >= 2) band = "ok";      // 바쁜 날 오래 기다려도 ★2 이상이면 맛있게 먹은 걸로 (안 그러면 큰 가게에서는 거의 안 쌓여요)
    var k = g.reg, q = X[k], r = of(k), s = S(); r.last = s.day; if (GB.leno) GB.leno.ate(k, t);      // 2장: 레노가 먹은 별 (js/chapter/ch2.js)
    if (t.gift) {
      if (t.stars >= X.PASS) { r.held = null; r.st = 4; GB.sfx.play("heart"); return "💜 " + q.yes; }
      r.tries++; ui.toast("별 두 개부터예요. 재료는 그대로 남겨 뒀으니 다음에 다시 만들어 봐요", 3000); return q.no;
    }
    if (r.st === 1 && band !== "bad") { r.n++; if (r.n >= X.VISITS) r.st = 2; return "💜 " + q.full + " (" + r.n + "/" + X.VISITS + ")"; }
    return band === "bad" ? "🙂 " + q.gone : "💜 " + q.full;
  }
  function gone(k) { of(k).last = S().day; return X[k].gone; }          // 오래 기다려도 화내지 않고 다음에 또 와요
  function closing(guests) { guests.forEach(function (g) { if (g.reg && g.state === "eating" && g.ticket) ate(g, g.ticket, "ok"); }); giveBack(); }
  function review(k, band, stars) { return X[k].review[band === "bad" && stars >= 2 ? "ok" : band]; }

  // ── 영업 뒤 이야기 (하루에 하나) ──
  function pending() { return X.ORDER.filter(function (k) { var r = of(k); return r.st === 4; })[0] || X.ORDER.filter(function (k) { return of(k).st === 2; })[0] || null; }
  function told(k) { var r = of(k); if (r.st === 2) r.st = 3; else if (r.st === 4) r.st = 5; GB.state.save(); }

  // ── 다른 화면에 한 줄씩 ──
  function needText(k) { return lack(k).filter(function (q) { return q.have < q.need; }).map(function (q) { return q.name + " " + (q.need - q.have) + "개(" + q.where + ")"; }).join(", "); }
  function news(s, L) {
    each(function (k) { var r = of(k), q = X[k]; if (r.st !== 3) return; var ok = ready(k); if (ok && !r.newsOk) { r.newsOk = true; L.push(q.name + "의 부탁 재료가 다 모였어요. 오늘 저녁에 " + ui.josa(q.name, "이/가") + " 와요!"); } else if (!ok && !r.newsNo) { r.newsNo = true; L.push(q.name + "의 부탁: " + ui.josa(dish(k).name, "을/를") + " 만들려면 " + GB.ui.josa(needText(k), "이/가") + " 더 있어야 해요."); } });
  }
  function prepNote() {
    var k = X.ORDER.filter(function (q) { return X[q].open(S()) && ready(q); })[0], b = !k && X.ORDER.filter(function (q) { return of(q).st === 3; })[0]; if (!k && !b) return null;
    return ui.el("div", { class: "boss-note reg-note" }, [ui.el("div", { class: "who", text: "단골 부탁" }), ui.el("div", { text: k ? "오늘 저녁 " + ui.josa(X[k].name, "이/가") + " " + ui.josa(dish(k).name, "을/를") + " 먹으러 와요. 직접 만들어 주세요!" : X[b].name + "의 부탁에 " + GB.ui.josa(needText(b), "이/가") + " 모자라요." })]);
  }
  function todo() {      // 지점장 안내의 둘째 할 일
    var s = S(), k = X.ORDER.filter(function (q) { return of(q).st === 3; })[0]; if (!k) return null;
    return ready(k) || of(k).held && of(k).held.full ? { text: X[k].name + " 부탁 요리 내기", done: false } : { text: X[k].name + " 부탁 재료 구하기", done: false };
  }

  return { X: X, of: of, dish: dish, locks: locks, fromOld: fromOld, lockText: lockText, lack: lack, ready: ready, wants: wants, open: open, arrive: arrive, gift: gift, ordered: ordered, ate: ate, gone: gone, closing: closing, review: review,
           pending: pending, told: told, news: news, prepNote: prepNote, todo: todo, needText: needText };
})();
