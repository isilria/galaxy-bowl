/* 전투 시험판 — 주소 끝에 ?lab=battle 을 붙이면 맵 여섯 장을 골라 바로 싸워 볼 수 있어요. 게임 저장은 안 건드려요
   일행 수와 몬스터 주차를 바꿔 볼 수 있고, 보는 각도는 전투 화면에서도 바뀌어요 */
(function () {
  var o = { n: 3, w: 1 }, LV = [1, 3, 5, 7], M = GB.b2data, st = document.createElement("style"), thumbs = {};
  st.textContent = ".lb-t{left:0;right:0;top:var(--t);text-align:center;pointer-events:none;color:#fff;font-family:var(--font-title);font-size:max(22px,calc(30px*var(--u)));text-shadow:0 3px 0 #3a1d10,0 0 12px rgba(0,0,0,.6)}" +
    ".lb-c{left:max(var(--l),var(--tlx));right:max(var(--r),var(--brx));top:calc(var(--t) + 52px*var(--u));bottom:calc(var(--b) + 66px*var(--u));display:grid;grid-template-columns:repeat(3,1fr);grid-auto-rows:1fr;gap:calc(12px*var(--u))}" +
    ".lb-c button{min-height:0;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding:5px;background:var(--cream);border:3px solid var(--ink);border-radius:20px;box-shadow:0 5px 0 #8a5b38;color:var(--text)}.lb-c button:active{transform:translateY(3px)}.lb-c canvas{flex:1 1 0;min-height:0;max-width:94%;object-fit:contain}.lb-c b{font-family:var(--font-title);font-weight:400;font-size:max(16px,calc(20px*var(--u)));white-space:nowrap}.lb-c span{font-size:max(13px,calc(15px*var(--u)));font-weight:700;white-space:nowrap}" +
    ".lb-b{left:0;right:0;bottom:var(--b);display:flex;justify-content:center;gap:9px;pointer-events:none}.lb-b .btn{pointer-events:auto;padding:0 16px;min-height:44px}.b2-off{opacity:.55;border-color:#cfd3ea}.ac em.ap{right:-5px;top:-5px;width:20px;height:20px;border-radius:50%;background:#2f8fc7;color:#fff;font-size:13px;line-height:20px;text-align:center;border:2px solid #fff}#app.b2.hole .mates{gap:2px}#app.b2.short .mates .rb.sq{height:38px}#app.b2.short .bt-top .cap{display:none}#app.b2.short .bt-face+.bt-face{margin-left:-10px}.at-battle .bt-util .b2-t{width:calc(72px*var(--u));min-width:60px}"; document.head.appendChild(st);
  function party() { return ["owner", "nari", "rock"].slice(0, o.n).map(function (k) { return { key: k, rec: { lv: LV[o.w - 1], traits: o.w > 1 ? { 3: "war", 6: "war" } : {} } }; }); }
  function start(id) { GB.sfx.play("tap"); GB.go("battle2", { map: id, party: party(), week: o.w, items: [{ id: "item_honey_potion", star: 2 }, { id: "item_honey_potion", star: 2 }, { id: "item_cover_kit" }] }); }
  function thumb(m) {                        // 맵 작은 그림
    if (thumbs[m.id]) return thumbs[m.id]; var V = GB.b2view, g = V.g, cv = document.createElement("canvas"), W = 460, H = 270; cv.width = W; cv.height = H;
    var S = GB.rules2.create({ map: m, party: party(), week: 1, seed: 4 }), c = cv.getContext("2d"), l = []; g.mode = "iso"; V.use(S); V.resize(W, H, { l: 6, r: 6, t: 4, b: 4 }); g.min = 10; V.setW(g.fit); V.bake(1);
    for (var x = 0; x < S.W; x++) for (var y = 0; y < S.H; y++) l.push({ x: x, y: y, d: V.depth(x, y) }); l.sort(function (a, b) { return a.d - b.d; });
    l.forEach(function (q) { var k = q.x + "," + q.y, p = V.xy(q.x, q.y), cc = S.cover[k]; V.ground(c, q.x, q.y); V.terrain(c, q.x, q.y, 0, false); if (S.ter[k] === "grass") { V.grass(c, q.x, q.y, 0, false); V.grass(c, q.x, q.y, 0, true); } if (S.gath[k]) V.gath(c, S.gath[k], p.x, p.y + 2, g.s, 0, 0); else if (cc) { if (cc.gas) V.gas(c, p.x, p.y + 2, g.s, 0); else GB.bart.cover(c, cc, p.x, p.y - g.s * 0.26, g.s); } });
    return thumbs[m.id] = cv;
  }
  function menu() {
    var ui = GB.ui; ui.setPanel([]);
    ui.setOverlay([ui.el("div", { class: "lb-t", text: "전투 시험판" }),
      ui.el("div", { class: "lb-c" }, M.MAP.map(function (m) { return ui.el("button", { type: "button", onclick: function () { start(m.id); } }, [thumb(m), ui.el("b", { text: m.name }), ui.el("span", { text: m.text })]); })),
      ui.el("div", { class: "lb-b" }, [ui.button("일행 " + o.n + "명", function () { o.n = o.n === 3 ? 2 : 3; menu(); }), ui.button("몬스터 " + o.w + "주차", function () { o.w = o.w % 4 + 1; menu(); }), ui.button("싸우는 법", function () { GB.scenes.battle2.help(); }), ui.button("내 게임으로", function () { window.location.href = window.location.pathname; })])]);
  }
  GB.scenes.labBattle = { title: "", assetGroup: "battle", enter: function () { document.getElementById("app").classList.add("at-battle"); GB.b2view.g.vw = 100; menu(); }, leave: function () { document.getElementById("app").classList.remove("at-battle"); }, panel: function () {}, resize: function () {}, update: function () { return true; },
    draw: function (c, w, h, t) { var gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#1b1838"); gr.addColorStop(1, "#4a3a6e"); c.fillStyle = gr; c.fillRect(0, 0, w, h); GB.drawStars(c, w, h, t, 2); } };
})();
