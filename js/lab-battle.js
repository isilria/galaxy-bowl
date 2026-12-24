/* 전투 시험판 — 주소 끝에 ?lab=battle 을 붙이면 맵 여섯 장(24×18칸)을 골라 바로 싸워 볼 수 있어요. 게임 저장은 안 건드려요
   일행과 몬스터 주차를 바꿔 볼 수 있어요 */
(function () {
  var PT = [["셋 (바위돌)", ["owner", "nari", "rock"]], ["셋 (시엘)", ["owner", "nari", "ciel"]], ["둘", ["owner", "nari"]]], o = { n: 0, w: 1, lv: 1, arm: {} }, LV = [1, 3, 5, 7], M = GB.b2data, st = document.createElement("style"), thumbs = {};
  st.textContent = ".lb-b button{white-space:nowrap}.lb-t{left:0;right:0;top:var(--t);text-align:center;pointer-events:none;color:#fff;font-family:var(--font-title);font-size:max(22px,calc(30px*var(--u)));text-shadow:0 3px 0 #3a1d10,0 0 12px rgba(0,0,0,.6)}.lb-c{left:max(var(--l),var(--tlx));right:max(var(--r),var(--brx));top:calc(var(--t) + 52px*var(--u));bottom:calc(var(--b) + 66px*var(--u));display:grid;grid-template-columns:repeat(3,1fr);grid-auto-rows:1fr;gap:calc(12px*var(--u))}.lb-c button{min-height:0;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding:5px;background:var(--cream);border:3px solid var(--ink);border-radius:20px;box-shadow:0 5px 0 #8a5b38;color:var(--text)}.lb-c button:active{transform:translateY(3px)}.lb-c canvas{flex:1 1 0;min-height:0;max-width:94%;object-fit:contain}.lb-c b{font-family:var(--font-title);font-weight:400;font-size:max(16px,calc(20px*var(--u)));white-space:nowrap}.lb-c span{font-size:max(13px,calc(15px*var(--u)));font-weight:700;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}.lb-b{left:0;right:0;bottom:var(--b);display:flex;justify-content:center;gap:9px;pointer-events:none}.lb-b .btn{pointer-events:auto;padding:0 16px;min-height:44px}"; document.head.appendChild(st);
  function party() { return PT[o.n][1].map(function (k) { return { key: k, rec: { gear: o.arm[k] ? { w: { id: o.arm[k], lv: 0 } } : {}, lv: o.lv, traits: o.lv >= 6 ? { 3: "war", 6: "war" } : o.lv >= 3 ? { 3: "war" } : {} } }; }); }
  function start(id) { GB.sfx.play("tap"); GB.go("battle2", { map: id, party: party(), week: o.w, items: [{ id: "item_honey_potion", star: 2 }, { id: "item_honey_potion", star: 2 }, { id: "item_cover_kit" }] }); }
  function thumb(m) {                        // 맵 작은 그림
    if (thumbs[m.id]) return thumbs[m.id]; var V = GB.b2view, g = V.g, cv = document.createElement("canvas"), W = 460, H = 270; cv.width = W; cv.height = H;
    var S = GB.rules2.create({ map: m, party: party(), week: 1, seed: 4 }), c = cv.getContext("2d"), l = []; g.mode = "iso"; V.use(S, true); V.resize(W, H, { l: 6, r: 6, t: 4, b: 4 }); g.min = 10; V.setW(g.fit); V.bake(1);
    for (var x = 0; x < S.W; x++) for (var y = 0; y < S.H; y++) l.push({ x: x, y: y, d: V.depth(x, y) }); l.sort(function (a, b) { return a.d - b.d; });
    l.forEach(function (q) { var k = q.x + "," + q.y, p = V.xy(q.x, q.y), cc = S.cover[k]; V.ground(c, q.x, q.y); V.terrain(c, q.x, q.y, 0, false); if (S.ter[k] === "grass") { V.grass(c, q.x, q.y, 0, false); V.grass(c, q.x, q.y, 0, true); } if (S.gath[k]) V.gath(c, S.gath[k], p.x, p.y + 2, g.s, 0, 0); else if (cc) { if (cc.gas) V.gas(c, p.x, p.y + 2, g.s, 0, cc.gas); else GB.bart.cover(c, cc.lm ? { kind: "full", id: "cover_rock_big" } : cc, p.x, p.y - g.s * 0.26, g.s); } });
    return thumbs[m.id] = cv;
  }
  function learned() {                      // 이 레벨에 새로 배우는 것
    var D = GB.b2dex, l = []; PT[o.n][1].forEach(function (k) { D.HERO[k].magic.concat(D.HERO[k].skills).forEach(function (q) { if (q.lv === o.lv) l.push(D.HERO[k].name + " " + D.SKILL[q.id].name); }); });
    GB.ui.toast(o.lv === 1 ? "처음 배우는 마법은 둘씩이에요" : l.length ? "새로 배워요: " + l.join(", ") : "능력치가 올라요", 2600);
  }
  function arms() {                         // 사람마다 무기 고르기
    var ui = GB.ui, X = GB.b2dex, box = ui.balloon({ title: "무기 고르기", content: ui.el("div", { class: "b-scroll" }, PT[o.n][1].map(function (k) {
      var r = ui.el("button", { type: "button", class: "list-item who-row" }), l = [null].concat(X.ARMS);
      function paint() { var id = o.arm[k]; r.innerHTML = ""; r.appendChild(id ? GB.bart.icon(id, 44) : GB.bart.icon("", 44, k)); r.appendChild(ui.el("span", { class: "grow" }, [ui.el("b", { text: X.HERO[k].name + " · " + (id ? X.GEAR[id].name : X.HERO[k].weapon + " (기본)") }), ui.el("div", { text: id ? X.GEAR[id].text : "누를 때마다 다음 무기로 바뀌어요" })])); }
      r.addEventListener("click", function () { o.arm[k] = l[(l.indexOf(o.arm[k] || null) + 1) % l.length]; GB.sfx.play("tap"); paint(); }); paint(); return r;
    })), buttons: [{ label: "좋아요", cls: "primary" }] });
  }
  function menu() {
    var ui = GB.ui; ui.setPanel([]);
    ui.setOverlay([ui.el("div", { class: "lb-t", text: "전투 시험판" }),
      ui.el("div", { class: "lb-c" }, M.MAP.map(function (m) { return ui.el("button", { type: "button", onclick: function () { start(m.id); } }, [thumb(m), ui.el("b", { text: m.name }), ui.el("span", { text: m.text })]); })),
      ui.el("div", { class: "lb-b" }, [ui.button(PT[o.n][0], function () { o.n = (o.n + 1) % 3; menu(); }), ui.button(o.w + "주차", function () { o.w = o.w % 4 + 1; o.lv = LV[o.w - 1]; menu(); }), ui.button("레벨 " + o.lv, function () { o.lv = o.lv % 8 + 1; menu(); learned(); }), ui.button("무기", arms), ui.button("포즈 " + (GB.b2pose ? "켬" : "끔"), function () { GB.b2pose = !GB.b2pose; GB.sfx.play("tap"); menu(); }), ui.button("싸우는 법", function () { GB.scenes.battle2.help(); }), ui.button("나가기", function () { window.location.href = window.location.pathname; })])]);
  }
  GB.scenes.labBattle = { title: "", assetGroup: "battle", enter: function () { document.getElementById("app").classList.add("at-battle"); GB.b2view.g.vw = 100; menu(); }, leave: function () { document.getElementById("app").classList.remove("at-battle"); }, panel: function () {}, resize: function () {}, update: function () { return true; },
    draw: function (c, w, h, t) { var gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#1b1838"); gr.addColorStop(1, "#4a3a6e"); c.fillStyle = gr; c.fillRect(0, 0, w, h); GB.drawStars(c, w, h, t, 2); } };
})();
