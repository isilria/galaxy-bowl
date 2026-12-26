/* 원정 재료 가방 보기 (0.8.53, 사용자 12-26 "전투 후 지금 재료가방에 뭐뭐 채집했는지 볼 수 있게", "전투 중에도 볼 수 있게 상시 아이콘 메뉴로")
   - 전투 화면 오른쪽 위 단추 줄의 [가방] (몇 칸 찼는지 숫자). 누르면 풍선창, 여는 동안 전투와 자동은 멈춰요(scene.js update)
   - 전투가 끝난 결과 창도 같은 칸 그림(grid)으로 '이번에 얻은 재료'와 '가방 전체'를 보여 줘요(trip.js show)
   - 칸: 재료 그림 · 이름 · 별 · 개수. 별 높은 것부터, 같은 재료끼리 */
GB.b2bag = (function () {
  var box = null;
  function E(t, a, k) { return GB.ui.el(t, a, k); }
  function group(list) { return GB.hunt.group(list || []); }
  function pic(id) { var cv = E("canvas", { width: 72, height: 72, class: "bb-pic" }), c = cv.getContext("2d"), go = function () { c.clearRect(0, 0, 72, 72); GB.bart.ing(c, id, 36, 36, 66); }; go(); setTimeout(go, 350); setTimeout(go, 1200); return cv; }
  // [{id, star}] → 칸 그림. fresh: 이번에 얻은 것 표시할 {id|star: 개수}
  function grid(list, fresh) {
    var g = group(list); if (!g.length) return E("div", { class: "bb-none", text: "아직 아무것도 없어요" });
    return E("div", { class: "bb-grid" }, g.map(function (q) {
      var nw = fresh && fresh[q.id + "|" + q.star];
      return E("div", { class: "bb-cell" + (q.star === 3 ? " s3" : q.star === 1 ? " s1" : "") }, [nw ? E("i", { class: "bb-new", text: "+" + nw }) : null, pic(q.id), E("b", { class: "bb-nm", text: q.name }), E("span", { class: "bb-n" }, [E("em", { text: "★".repeat(q.star) }), E("b", { text: "×" + q.n })])].filter(Boolean));
    }));
  }
  function countOf(list) { var m = {}; (list || []).forEach(function (l) { var k = l.id + "|" + l.star; m[k] = (m[k] || 0) + 1; }); return m; }
  function bar(n, m) { return E("div", { class: "bb-bar" + (n >= m ? " full" : "") }, [E("span", { text: "가방 " + n + " / " + m + "칸" }), E("i", {}, [E("u", { style: "width:" + Math.min(100, n / Math.max(1, m) * 100) + "%" })])]); }
  // o = { now: 이번 전투에서 딴 것, had: 원정에서 이미 넣은 것, room: 재료 칸(물약 뺀), items: 물약·도구 }
  function body(o) {
    var kids = [], all = (o.had || []).concat(o.now || []);
    if (o.room) kids.push(bar(all.length, o.room));
    kids.push(E("div", { class: "bb-sec" }, [E("b", { text: "이번 전투에서 딴 재료" }), E("span", { text: (o.now || []).length + "개" })]), grid(o.now));
    if ((o.had || []).length) kids.push(E("div", { class: "bb-sec" }, [E("b", { text: "원정에서 먼저 챙긴 재료" }), E("span", { text: o.had.length + "개" })]), grid(o.had));
    if ((o.items || []).length) kids.push(E("div", { class: "bb-sec" }, [E("b", { text: "물약·도구" }), E("span", { text: o.items.length + "칸" })]), E("div", { class: "bb-items", text: o.items.map(function (it) { var d = (GB.bdata && GB.bdata.ITEM || {})[it.id]; return (d ? d.name : it.id) + " " + "★".repeat(it.star || 2); }).join(" · ") }));
    if (o.room && all.length > o.room) kids.push(E("div", { class: "bb-warn", text: "칸보다 " + (all.length - o.room) + "개 많아요. 돌아가면 두고 갈 재료를 골라요." }));
    return kids;
  }
  function open(get) {
    if (box) return; var o = get ? get() : {}; GB.sfx.play("page");
    box = GB.ui.balloon({ cls: "cream bb-box", title: "재료 가방", content: E("div", { class: "b-scroll" }, body(o)), buttons: [{ label: "닫기", cls: "primary" }], hold: 250, onClose: function () { box = null; } });
  }
  // 전투 단추 줄의 [가방]: 몇 칸 찼는지 숫자가 붙어요
  function button(get, cls) {
    var b = GB.ui.rb("bag", "가방", function () { open(get); }, cls || "sq b2-bag", 24), em = E("em", { class: "bg" }); b.appendChild(em);
    b.tag = function (n, m) { em.textContent = m ? n + "/" + m : String(n); em.classList.toggle("full", !!m && n >= m); };
    return b;
  }
  return { open: open, button: button, grid: grid, body: body, countOf: countOf, isOpen: function () { return !!box; }, close: function () { if (box) box.close(); } };
})();
