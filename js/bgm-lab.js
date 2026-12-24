/* 브금 듣기 (0.8.17): 곡을 번호로 눌러 들어 보는 화면. 주소 music.html
   번호는 사용자가 "몇 번이 좋다"고 말할 이름이라 순서를 바꾸지 말고, 새 곡은 뒤에 붙여요. 이 화면은 저장을 바꾸지 않아요 */
(function () {
  var G = [
    ["저녁 영업", "셋 중에 하나만 골라 주세요", [["eve-waltz", "피아노 왈츠", "살랑살랑, 제일 포근해요"], ["eve-chamber", "작은 실내악", "클라리넷과 플루트가 통통, 제일 밝아요"], ["eve-serenade", "창가의 세레나데", "기타와 첼로, 제일 느긋해요"]]],
    ["시작과 낮", "", [["title", "시작 화면", "오르골 왈츠"], ["day", "낮 정거장", "플루트와 현을 뜯는 산책"]]],
    ["낮에 들르는 곳", "", [["market", "시장", "바이올린 춤곡, 탬버린"], ["tools", "조리도구 가게", "하프시코드, 달그락 냄비"], ["gear", "장비 공방", "호른 행진, 뚝딱 모루"], ["potion", "물약 공방", "신비한 종소리와 하프"], ["hire", "고용 게시판", "피아노 위의 두 악기 대화"]]],
    ["밤과 원정", "", [["night", "심야 이자카야", "고토, 피아노, 첼로"], ["battle", "원정 전투", "달리는 현악, 호른, 북"]]]];
  var MIX = [["", "브금만"], ["cook", "조리 소리"], ["shop", "가게 소리"], ["fight", "전투 소리"]], LV = [["작게", 0.25], ["보통", 0.42], ["크게", 0.71]];
  var L = [], bts = [], mix = "", mixT = null, bedT = null, box, msg, bar, seam, on = -1, segs = {};
  function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
  function btn(c, x, fn) { var b = el("button", c, x); b.type = "button"; b.addEventListener("click", fn); return b; }
  function sfx(n, g) { GB.sfx.play(n, g); }
  // 같이 트는 소리: 실제 게임에서 나는 소리를 비슷한 빠르기로
  var SEQ = { cook: [[0, "sear"], [900, "rattle"], [1500, "cut_leaf"], [1760, "cut_leaf"], [2020, "cut_leaf"], [2280, "cut_leaf"], [3300, "turn"], [4600, "cut_meat"], [5000, "cut_meat"], [6200, "turn"], [7400, "plate"], [8200, "bell"]],
    shop: [[0, "door_in"], [900, "chair"], [1700, "order"], [2700, "ready"], [3300, "serve"], [4100, "eat_terran"], [4900, "happy_terran"], [5800, "coin"], [6700, "dishes"], [7600, "door_in"], [8300, "happy_krag"]],
    fight: [[0, "step_field"], [260, "step_field"], [520, "step_field"], [1100, "saber"], [1250, "hit_saber"], [2400, "gun_cryo"], [2600, "hit_ice"], [3700, "v_rat"], [4300, "claw"], [4450, "hit_claw"], [5500, "cast_fire"], [6000, "m_fire"], [7300, "crit"], [8100, "ko"]] }, LEN = 9200, T = [];
  function mixOff() { T.forEach(clearTimeout); T = []; clearInterval(mixT); clearInterval(bedT); mixT = bedT = null; GB.sfx.bed(null, true); }
  function mixOn() {
    mixOff(); if (!mix) return; var t0 = performance.now();
    function round() { SEQ[mix].forEach(function (q) { T.push(setTimeout(function () { sfx(q[1]); }, q[0])); }); } round(); mixT = setInterval(function () { T = []; t0 = performance.now(); round(); }, LEN);
    if (mix === "cook") bedT = setInterval(function () { var t = performance.now() - t0; if (t < 7000) GB.sfx.bed(t < 1500 ? "bed_pan2" : t < 5500 ? "bed_pan3" : "bed_pan4"); }, 50);
  }
  function muted() { return GB.layout.settings().sound === false; }
  function seg(key, list, now, fn) { var s = el("div", "bl-seg"); segs[key] = list.map(function (q, i) { var b = btn(i === now ? "on" : "", q[1 - (key === "lv")] === undefined ? q[0] : key === "lv" ? q[0] : q[1], function () { segs[key].forEach(function (x) { x.classList.toggle("on", x === b); }); fn(q); }); s.appendChild(b); return b; }); return s; }
  function halt(t) { GB.bgm.stop(); mixOff(); if (on >= 0) bts[on].classList.remove("on"); on = -1; seam.disabled = true; bar.style.width = "0"; msg.textContent = t || ""; }
  function run(i) {
    var was = on; halt(); if (was === i) { msg.textContent = "멈췄어요."; return; } on = i; bts[i].classList.add("on"); seam.disabled = false; var q = L[i];
    GB.bgm.play(q[0], function (s) { if (on !== i) return; msg.textContent = (i + 1) + "번 " + q[1] + (s === "load" ? ", 받는 중이에요" : s === "fail" ? ", 받지 못했어요. 인터넷을 보고 다시 눌러 주세요" : ""); });
    if (mix) mixOn(); if (muted()) msg.textContent += " (게임 소리가 꺼져 있어 같이 트는 소리는 안 나요)";
  }
  function open() {
    if (GB.cookSnd) GB.cookSnd.ready(); GB.bgm.level(LV[1][1]);
    box = el("div", "snd-lab bgm-lab"); var top = el("div", "sl-top"); top.appendChild(el("b", "", "브금 듣기")); top.appendChild(btn("sl-x", "게임으로", function () { halt(); location.href = "./"; })); box.appendChild(top);
    msg = el("p", "sl-how", "번호를 누르면 나고, 한 번 더 누르면 멈춰요. 아직 게임에는 안 들어갔어요."); msg.setAttribute("aria-live", "polite");
    var tool = el("div", "bl-tool"); [["같이 틀기", seg("mix", MIX, 0, function (q) { mix = q[0]; if (on >= 0) mixOn(); else msg.textContent = mix ? "이제 번호를 누르면 " + q[1] + "와 같이 나요." : "브금만 나요."; })], ["브금 크기", seg("lv", LV, 1, function (q) { GB.bgm.level(q[1]); })]].forEach(function (q) { var d = el("div", "bl-set"); d.appendChild(el("span", "", q[0])); d.appendChild(q[1]); tool.appendChild(d); });
    seam = btn("bl-seam", "이어지는 곳 듣기", function () { var n = GB.bgm.now(); if (n) { GB.bgm.seek(n.loop - 7); msg.textContent = "7초 뒤에 처음으로 이어져요."; } }); seam.disabled = true; tool.appendChild(seam);
    var hold = el("div", "bl-hold"); hold.appendChild(msg); var tr = el("div", "bl-bar"); bar = el("i"); tr.appendChild(bar); hold.appendChild(tr); hold.appendChild(tool); box.appendChild(hold);
    G.forEach(function (g) {
      var h = el("h2", "bl-h", g[0]); if (g[1]) h.appendChild(el("small", "", g[1])); box.appendChild(h); var row = el("div", "cl-row");
      g[2].forEach(function (q) { var i = L.push(q) - 1, b = btn("cl-n bl-n", "", function () { run(i); }), w = el("span"); b.appendChild(el("b", "", String(i + 1))); w.appendChild(el("strong", "", q[1])); w.appendChild(el("em", "", q[2])); b.appendChild(w); bts.push(b); row.appendChild(b); }); box.appendChild(row);
    });
    box.appendChild(el("p", "cl-ver", "버전 " + GB.config.version)); document.body.appendChild(box);
    setInterval(function () { var n = GB.bgm.now(); if (n) bar.style.width = Math.min(100, n.t / n.loop * 100) + "%"; }, 200);
    document.addEventListener("visibilitychange", function () { if (document.hidden) mixOff(); else if (on >= 0 && mix) mixOn(); });
  }
  GB.bgmLab = { open: open, list: L, run: run };
})();
