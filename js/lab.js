/* 조리 연습판 — 주소 끝에 ?lab=1 을 붙이면 요리 21가지를 바로 골라 만들어 볼 수 있어요. 게임 저장은 안 건드려요
   도구 단계(화구 2·4·6구, 오븐 1~3단, 냉각대 1~2칸)도 골라 보면서 조리 화면이 어떻게 바뀌는지 봐요 */
(function () {
  var lv = { burner: 2, oven: 1, cold: 1 }, tab = 0, ask = false, T = [["첫 가게", 1], ["사냥 재료", 2], ["종족·특선", 3]];
  var st = document.createElement("style"); st.textContent = ".lab-t{left:0;right:0;top:var(--t);text-align:center;pointer-events:none;color:#fff;font-family:var(--font-title);font-size:max(22px,calc(30px*var(--u)));text-shadow:0 3px 0 #3a1d10,0 0 12px rgba(0,0,0,.6)}" +
    ".lab-c{left:max(var(--l),var(--tlx));right:max(var(--r),var(--brx));top:calc(var(--t) + 108px*var(--u));bottom:calc(var(--b) + 74px*var(--u));display:grid;grid-template-columns:repeat(4,1fr);grid-auto-rows:1fr;gap:calc(12px*var(--u))}" +
    ".lab-c button{min-height:0;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:6px;background:var(--cream);border:3px solid var(--ink);border-radius:20px;box-shadow:0 5px 0 #8a5b38;color:var(--text)}.lab-c button:active{transform:translateY(3px)}.lab-c img{flex:1 1 0;min-height:0;max-width:80%;object-fit:contain}.lab-c b{font-family:var(--font-title);font-weight:400;font-size:max(15px,calc(20px*var(--u)));white-space:nowrap}" +
    ".lab-tabs{left:0;right:0;top:calc(var(--t) + 48px*var(--u));display:flex;justify-content:center;gap:8px;pointer-events:none}.lab-tabs .btn,.lab-b .btn{pointer-events:auto;padding:0 16px;min-height:42px}.lab-tabs .btn.on{background:var(--orange);color:#fff}.lab-b{left:0;right:0;bottom:var(--b);display:flex;justify-content:center;gap:9px;pointer-events:none}"; document.head.appendChild(st);
  function menu() {
    var ui = GB.ui; ui.setPanel([]); function go(id) { GB.sfx.play("tap"); var T0 = GB.cookAmt, L0 = T0.DISH[id], k0 = L0 && L0[Math.floor(Math.random() * L0.length)], r0 = ask && k0 ? { k: k0, lv: id !== "dish_star_riceball" && Math.random() < 0.35 ? 1 : 3 } : null; GB.go("cook", { dish: id, back: "lab", req: r0, lv: { burner: lv.burner, oven: lv.oven, cold: lv.cold } }); }
    function step(k, list, name) { return ui.button(name, function () { lv[k] = list[(list.indexOf(lv[k]) + 1) % list.length]; menu(); }); }
    var ds = GB.data.DISHES.filter(function (d) { return tab === 2 ? d.tier >= 3 : d.tier === tab + 1; });
    ui.setOverlay([ui.el("div", { class: "lab-t", text: "조리 연습판" }),
      ui.el("div", { class: "lab-tabs" }, T.map(function (q, i) { var b = ui.button(q[0], function () { tab = i; menu(); }); if (i === tab) b.classList.add("on"); return b; })),
      ui.el("div", { class: "lab-c", style: ds.length > 8 ? "grid-template-columns:repeat(5,1fr)" : "" }, ds.map(function (d) { return ui.el("button", { type: "button", onclick: function () { go(d.id); } }, [ui.el("img", { src: GB.config.assetDir + d.id + ".png", alt: "", onerror: function () { this.remove(); } }), ui.el("b", { text: d.name })]); })),
      ui.el("div", { class: "lab-b" }, [step("burner", [2, 4, 6], "화구 " + lv.burner + "구"), step("oven", [1, 2, 3], ["벽돌 화덕", "2단 오븐", "3단 오븐"][lv.oven - 1]), step("cold", [1, 2], "냉각대 " + lv.cold + "칸"), ui.button("손님 부탁 " + (ask ? "있음" : "없음"), function () { ask = !ask; menu(); }), ui.button("내 게임으로", function () { window.location.href = window.location.pathname; })])]);
  }
  GB.scenes.lab = { title: "", assetGroup: "cook", enter: function () { GB.cookArt.preload(); menu(); }, panel: function () {}, resize: function () {},
    draw: function (c, w, h, t) { var f = GB.layout.safe(), K = GB.cookKit; K.size(f.l, f.t, f.W - f.l - f.r, f.H - f.t - f.b); K.look(K.W / 2, 500, 1, true); K.begin(c, t); K.floor(c, t); K.end(c); c.fillStyle = "rgba(50,28,30,.5)"; c.fillRect(0, 0, w, h); } };
})();
