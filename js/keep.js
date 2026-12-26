/* 업데이트 전 저장 보관 — 0.8.0에서 새 원정·단골·피로·심야영업이 한꺼번에 들어가요.
   이 파일은 다른 파일보다 먼저 돌아서, 처음 여는 날의 본편 저장을 글자 그대로 한 번 베껴 둬요. 설정에서 언제든 되돌릴 수 있어요
   galaxyBowl.keep.v0  = { at: 베낀 때, s: 저장, w: 이번 주 첫날 저장 }  (저장이 없던 사람은 s: null. 한 번 쓰면 다시 안 써요)
   galaxyBowl.keep2.v0 = 되돌리기 바로 전 저장 (되돌린 걸 되돌릴 때) */
GB.keep = (function () {
  var K = "galaxyBowl.keep.v0", K2 = "galaxyBowl.keep2.v0", SAVE = "galaxyBowl.save.v0", WEEK = "galaxyBowl.week.v0", on = GB.config.saveKey === SAVE;      // 맛보기·시험판 주소에서는 아무것도 안 해요
  function now() { return { at: Date.now(), s: localStorage.getItem(SAVE), w: localStorage.getItem(WEEK) }; }
  function read(k) { try { var o = JSON.parse(localStorage.getItem(k)); return o && o.s && JSON.parse(o.s).day >= 1 ? o : null; } catch (e) { return null; } }
  try { if (on && !localStorage.getItem(K)) localStorage.setItem(K, JSON.stringify(now())); } catch (e) {}      // 자리가 없으면 다음에 열 때 다시 해 봐요
  function say(o) { var s = JSON.parse(o.s); return (s.ch === 2 ? "2장 " + (s.day - 28) : s.day) + "일차 · " + GB.ui.won(s.cash); }
  function put(o) {
    var before = now();
    try { if (before.s) localStorage.setItem(K2, JSON.stringify(before)); localStorage.setItem(SAVE, o.s); if (o.w) localStorage.setItem(WEEK, o.w); else localStorage.removeItem(WEEK); } catch (e) { GB.ui.toast("저장할 자리가 없어요"); return false; }
    GB.state.load(); GB.go("title"); setTimeout(function () { GB.ui.toast("되돌렸어요. " + say(o), 2400); }, 500); return true;
  }
  function open() {
    var ui = GB.ui, a = read(K), b = read(K2), box; if (!a) return;
    function row(ic, t, o, d) { return ui.choice(ic, t + " (" + say(o) + ")", d, function () { box.close(); put(o); }); }
    box = ui.balloon({ title: "저장 되돌리기", content: ui.el("div", { class: "b-scroll" }, [row("📒", "업데이트 전", a, "지금 저장은 따로 보관해 두니 다시 돌아올 수 있어요")].concat(b ? [row("↩", "되돌리기 전", b, "마지막으로 되돌리기 바로 전 저장이에요")] : [])), buttons: [{ label: "닫기" }] });
  }
  return { has: function () { return on && !!read(K); }, label: function () { var a = read(K); return a ? say(a) : ""; }, open: open, put: put };
})();
