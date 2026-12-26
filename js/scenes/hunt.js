/* 원정 공통 — 누가 갈 수 있나, 가방에 고르기, 특기 고르기, 창고로 옮기고 저녁으로 가기
   맵으로 나가고 돌아오는 것은 js/battle2/trip.js (준비 화면 GB.scenes.hunt 도 거기), 싸움 화면은 js/battle2/scene.js */
GB.hunt = (function () {
  var BD = GB.bdata, D = GB.data;
  function S() { return GB.state.get(); }
  function rec(k) { return GB.crew.rec(k); }                 // 레벨·특기 + 입은 장비
  function canJoin(k) {              // 나리는 고용 전에도 같이 가요. 쓰러진 사람은 다음 날 쉬어요
    var s = S();
    if (s.rest[k] >= s.day) return "오늘은 쉬는 날";
    if (k === "nari" || k === "owner" || s.staff[k].hired) return "";
    return "아직 직원이 아니에요";
  }
  function starStr(n) { return "★".repeat(n); }
  function group(list) {             // [{id, star}] → "배관쥐 고기 ★★ ×3"
    var m = {}; list.forEach(function (l) { var k = l.id + "|" + l.star; m[k] = (m[k] || 0) + 1; });
    return Object.keys(m).sort(function (a, b) { return b.split("|")[1] - a.split("|")[1]; }).map(function (k) { var a = k.split("|"); return { id: a[0], star: +a[1], n: m[k], name: D.ING[a[0]].name }; });
  }
  function rows(list) { return group(list).map(function (g) { return GB.ui.el("div", { class: "list-item" + (g.star === 3 ? " hl" : "") }, [GB.ui.el("span", { text: g.name + (g.n > 1 ? " ×" + g.n : "") }), GB.ui.el("b", { class: "stars", text: starStr(g.star) })]); }); }

  function room4() { return GB.state.bagSize() + (GB.camp ? GB.camp.bag() : 0) - (S().exp.items || []).length; }      // 스탭밀 정동석 빵은 가방 +2칸        // 물약이 한 칸씩 차지해요
  // 가방에 넣기. 넘치면 무엇을 두고 올지 골라요 (덜 좋은 것부터 골라져 있음)
  function pack(loot, done) {
    var e = S().exp, all = e.bag.concat(loot), size = room4();
    if (all.length <= size) { e.bag = all; e.wait = null; GB.state.save(); done(); return; }
    var over = all.length - size, need = need0(), idx = all.map(function (_, i) { return i; }).sort(function (a, b) { return all[a].star - all[b].star || (need[all[b].id] ? 1 : 0) - (need[all[a].id] ? 1 : 0) || b - a; });
    var drop = {}; idx.slice(0, over).forEach(function (i) { drop[i] = true; });
    var ui = GB.ui, E = ui.el, set = GB.layout.settings(), grid = E("div", { class: "bag-grid" }), head = E("div", { class: "b-text" }), ok;
    // 칸은 재료마다 하나씩 만들어 두고 자리만 바꿔요. 그래서 정렬을 바꿔도 '두고 가요'는 고른 그 재료에 남아요
    var cells = all.map(function (l, i) {
      var c = E("button", { type: "button", class: "bag-cell" }, [E("b", { text: D.ING[l.id].name }), E("span", { class: "bag-in" }, [pic(l.id), E("span", { class: "stars", text: starStr(l.star) })]), E("i", { class: "bag-tag", text: "두고 가요" })]);
      c.addEventListener("click", function () { if (drop[i]) delete drop[i]; else drop[i] = true; GB.sfx.play("tap"); mark(); }); return c;
    });
    function mark() {
      var n = Object.keys(drop).length;
      head.textContent = "재료를 " + size + "칸 넣을 수 있어요" + (size < GB.state.bagSize() ? "(물약·도구가 " + (GB.state.bagSize() - size) + "칸)" : "") + ". 두고 갈 재료 " + over + "개를 골라요. (" + n + "개 고름)";
      cells.forEach(function (c, i) { c.classList.toggle("drop", !!drop[i]); });
      if (ok) { if (n === over) ok.removeAttribute("disabled"); else ok.setAttribute("disabled", ""); }
    }
    function lay(by) {
      grid.innerHTML = "";
      sorted(all, by).forEach(function (g) {
        grid.appendChild(E("div", { class: "bag-sec" }, by === "kind" ? [E("b", { text: D.ING[g.id].name + " " + g.list.length + "개" }), E("span", { text: "창고에 " + (S().stock[g.id] || 0) + "개" })] : [E("b", { class: "stars", text: starStr(g.star) }), E("span", { text: g.list.length + "개" })]));
        g.list.forEach(function (i) { grid.appendChild(cells[i]); });
      });
    }
    ok = ui.button("이대로 챙기기", function () { box.close(); e.bag = all.filter(function (_, i) { return !drop[i]; }); e.wait = null; GB.state.save(); done(); }, "primary");
    var now = set.bagSort === "kind" ? "kind" : "star", list = E("div", { class: "b-scroll" }, [grid]);
    var seg = ui.segmented([{ label: "별 순", value: "star" }, { label: "종류 순", value: "kind" }], now, function (v) { if (v === now) return; now = v; set.bagSort = v; GB.layout.save(); GB.sfx.play("tap"); lay(v); list.scrollTop = 0; });
    lay(now); mark();
    var box = ui.balloon({ cls: "bag-box", title: "가방이 가득 찼어요", content: E("div", { class: "b-col" }, [head, seg, list, ok]), buttons: [], closable: false });
  }
  function pic(id) { var cv = GB.ui.el("canvas", { width: 66, height: 66, class: "bag-pic" }); GB.bart.ing(cv.getContext("2d"), id, 33, 33, 54); return cv; }
  /* 가방 정렬. 돌려주는 것은 묶음마다 원래 번호(all의 자리) 목록
     star: 별이 적은 묶음부터, 안에서는 같은 재료끼리(많이 주운 재료 먼저) / kind: 많이 주운 재료부터, 안에서는 별이 적은 것부터 */
  function sorted(all, by) {
    var n = {}, ids = Object.keys(D.ING), m = {}, out = [];
    all.forEach(function (l) { n[l.id] = (n[l.id] || 0) + 1; });
    function kind(a, b) { return n[b.id] - n[a.id] || ids.indexOf(a.id) - ids.indexOf(b.id); }
    all.map(function (_, i) { return i; }).sort(function (i, j) { var a = all[i], b = all[j]; return (by === "kind" ? kind(a, b) || a.star - b.star : a.star - b.star || kind(a, b)) || i - j; })
      .forEach(function (i) { var l = all[i], k = by === "kind" ? l.id : l.star; if (!m[k]) out.push(m[k] = { id: l.id, star: l.star, list: [] }); m[k].list.push(i); });
    return out;
  }
  // 오늘 모자란 사냥 재료 (배운 요리에 드는데 창고에 2개 미만)
  function need0(where) {
    var s = S(), n = {}, W = where || (s.exp ? s.exp.area : "pipes"), inBag = {};
    if (s.exp) s.exp.bag.forEach(function (l) { inBag[l.id] = (inBag[l.id] || 0) + 1; });
    Object.keys(D.ING).forEach(function (id) { if (GB.hunt.from(id, W) && (s.stock[id] || 0) + (inBag[id] || 0) < 2) n[id] = true; });
    return n;
  }

  // 가방을 창고로 옮기고 원정 끝
  function bank() {
    var s = S(), e = s.exp; if (!e) return [];
    var got = e.bag.slice();
    got.forEach(function (l) { GB.state.addStock(l.id, 1, l.star); s.today.loot.push(l.id); });
    Object.keys(e.fell).forEach(function (k) { if (k !== "owner") s.rest[k] = s.day + 1; });
    (e.items || []).forEach(function (q) { GB.state.addItem(q.id, q.star); });          // 안 쓴 물약은 선반으로
    s.exp = null; GB.state.save();
    return got;
  }

  // 레벨 3·6·10 특기 고르기
  function traits(done) {
    var p = GB.state.pendingTraits().filter(function (t) { return !S().exp || S().exp.party.indexOf(t.k) >= 0; })[0], ui = GB.ui;
    if (!p) { done(); return; }
    var h = BD.HERO[p.k], K = BD.SKILL[h.extra];
    function pick(v) { return function () { box.close(); S().party[p.k].traits[p.lv] = v; GB.state.save(); GB.sfx.play("level"); traits(done); }; }
    var box = ui.balloon({ title: h.name + " 레벨 " + p.lv + " · 특기 고르기", closable: false, buttons: [], content: ui.el("div", { class: "b-col" }, [
      ui.choice("⚔", "원정 쪽", p.lv === 3 ? "새 기술 '" + K.name + "' — " + K.text : "체력 +15, 공격 +2", pick("war")),
      ui.choice("🍳", "요리 쪽", "가게에서 요리와 걸음이 15% 빨라져요", pick("shop")),
      ui.text("한 번 고르면 바꿀 수 없어요.")]) });
  }

  function home(title) {
    var s = S(), e = s.exp, fell = Object.keys(e.fell).filter(function (k) { return k !== "owner"; }), got = bank(), ui = GB.ui;
    var body = rows(got);
    if (!body.length) body.push(ui.text("가져온 재료가 없어요."));
    else body.unshift(ui.text("창고에 재료 " + got.length + "개를 넣었어요."));
    var ds = GB.state.menu().map(function (m) { return D.DISH[m.dish]; }).filter(function (d) { return Object.keys(d.need).some(function (id) { return got.some(function (l) { return l.id === id; }); }); });
    if (ds.length) body.push(ui.text("이 재료로 만드는 요리: " + ds.map(function (d) { return d.name + (GB.state.servings(d) ? "" : " (다른 재료 모자람)"); }).join(", ")));
    if (s.today.nariHelped) body.push(ui.text("나리는 저녁에 한 그릇 대접받기로 했어요."));
    if (fell.length) body.push(ui.text("쓰러졌던 " + ui.josa(fell.map(function (k) { return BD.HERO[k].name; }).join("·"), "은/는") + " 내일 하루 쉬어요."));
    var go = function () { GB.go("shop"); };
    ui.balloon({ title: title || "가게로 돌아왔어요", closable: false, content: ui.el("div", { class: "b-scroll" }, body), buttons: [{ label: "저녁 영업 준비하기", cls: "primary", onClick: go }] });
  }
  // from(재료, 원정지)는 trip.js 가 넣어요
  return { bank: bank, pack: pack, home: home, traits: traits, canJoin: canJoin, need: need0, rec: rec, room4: room4, group: group, rows: rows, starStr: starStr };
})();
