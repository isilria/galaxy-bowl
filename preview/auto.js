// 화면 확인용: ?try=9&pv=shop 손맛 팁이 뜨는 순간에 멈춤 · pv=cook 완성 풍선 · pv=settle 정산 장부
(function () {
  var m = (/[?&]pv=(\w+)/.exec(location.search) || [])[1]; if (!m) return; var did = 0;
  setTimeout(function () { if (/hole/.test(location.search)) { GB.layout.settings().hole = "on"; window.dispatchEvent(new Event("resize")); } GB.state.reset(); var s = GB.state.get(); if (/big/.test(location.search)) { s.shopStage = 3; s.cold = 1; } Object.keys(GB.data.ING).forEach(function (k) { if (k !== "ing_king_crab") GB.state.addStock(k, 40); }); GB.go("shop"); }, 1500);
  setTimeout(function () { GB.scenes.shop._debug.open(); var S = GB.scenes.shop._debug, api = GB.shopApi, rt = S.rt();
    var iv = setInterval(function () {
      if (GB.currentName === "shop" && rt.floats.some(function (f) { return /손맛/.test(f.text) && f.t < 1.9; }) && m === "shop") { rt.speed = 0; clearInterval(iv); return; }
      var q = api.tickets().filter(function (t) { return t.st === "queue"; })[0]; if (!q) return;
      if (m === "cook" && !did) { did = 1; clearInterval(iv); api.take(q.id); GB.go("cook", { uid: q.id }); setTimeout(function () { var st = GB.scenes.cook._st(); st.steps = st.steps.slice(0, 1); st.X.m.res = "완벽"; st.X.m.done = true; st.slipAt = -1; }, 2500); return; }
      if (api.take(q.id)) api.deliver(q.id, 3, q.req ? (function () { var a = {}; a[q.req.k] = q.req.lv; return a; })() : {});
    }, 250);
    if (m === "settle") setTimeout(function () { clearInterval(iv); var n = 0; while (rt.phase === "open" && n++ < 9000) { api.tick(0.1); if (n % 5 === 0) { var q = api.tickets().filter(function (t) { return t.st === "queue"; })[0]; if (q && did++ < 6 && api.take(q.id)) api.deliver(q.id, 3, {}); } } GB.go("settle"); }, 1000);
  }, 3200);
})();
