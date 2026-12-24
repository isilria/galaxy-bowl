/* 조리 소리 듣기 — 조리 소리를 번호로 하나씩 눌러 들어 보는 목록 (0.8.16, 인계서 0-38)
   여는 법: 설정의 '조리 소리 듣기', 소리 시험 화면의 같은 단추, 또는 주소 sound.html?cook=1
   열려 있는 동안 영업은 멈춰요 (js/stage.js 가 GB.sndLab.on() 을 봐요). 번호는 사용자가 "몇 번이 아쉽다"고 말할 이름이라, 순서를 바꾸지 말고 새것은 뒤에 붙여요 */
GB.cookLab = (function () {
  var box = null, on = -1, T = [], loop = null, key = null, bts = [], msg = null;
  function at(ms, fn) { T.push(setTimeout(fn, ms)); }
  function hit(ms, name, gain) { at(ms, function () { GB.sfx.play(name, gain); }); }
  function bed(ms, name) { at(ms, function () { key = name; if (!name) GB.sfx.bed(null); }); }
  function four(name, step, n) { return function () { for (var i = 0; i < (n || 4); i++) hit(i * step, name); return (n || 4) * step + 500; }; }
  function hold(name, len, first) { return function () { var t = 0; if (first) { hit(0, first); t = 120; } bed(t, name); bed(t + len, null); return t + len + 900; }; }
  // 번호, 이름, 틀기 → 몇 ms 걸리나
  var L = [
    ["팬 굽기 처음부터 끝까지", function () { hit(0, "ignite"); hit(750, "sear"); bed(700, "bed_pan1"); bed(1100, "bed_pan2"); bed(2600, "bed_pan3"); hit(3600, "rattle"); hit(3900, "rattle"); hit(5000, "turn"); bed(5600, "bed_pan4"); hit(7000, "turn"); bed(8600, "bed_pan5"); bed(11200, "bed_pan2"); bed(11600, "bed_pan1"); bed(12000, null); return 12900; }],
    ["약한 불 지글지글", hold("bed_pan1", 4500)], ["센 불 치지지직", hold("bed_pan3", 4500)], ["노릇노릇, 더 거칠게", hold("bed_pan4", 4500)], ["타기 직전 타닥타닥", hold("bed_pan5", 4500)],
    ["재료 넣는 순간 촤아", four("sear", 1500, 2)], ["뒤집기 휙, 치이익", four("turn", 1100, 3)], ["꾹 누르기 치이이익", four("press", 1400, 2)], ["팬 흔들기 촤르륵", four("rattle", 420)],
    ["파, 고추 썰기", four("cut_leaf", 260, 6)], ["감자 썰기", four("cut_hard", 300, 5)], ["고기 썰기", four("cut_meat", 380)], ["빵 썰기", four("cut_bread", 450)], ["으깨기", four("mash", 300, 5)],
    ["튀기기: 넣고, 바삭, 건지기", function () { hit(0, "dropin"); bed(150, "bed_fry1"); bed(3600, "bed_fry2"); bed(6600, null); hit(7500, "basket"); hit(7750, "basket"); return 8300; }],
    ["약하게 끓기", hold("bed_boil1", 4500)], ["펄펄 끓기", hold("bed_boil3", 4500)], ["돌솥 자글자글, 꾹", function () { bed(0, "bed_stone1"); bed(2600, "bed_stone2"); hit(3900, "press"); bed(3900, "bed_stone1"); bed(6400, null); return 7300; }],
    ["꼬치 석쇠", function () { hit(0, "sear", 0.8); bed(150, "bed_grill1"); hit(2600, "turn"); hit(4300, "flare"); bed(4300, "bed_grill2"); bed(6400, "bed_grill1"); bed(8000, null); return 8900; }],
    ["긁어 담기", four("scrape", 330)], ["붓기", four("pour", 420, 3)], ["재료 놓기, 접시 놓기", function () { hit(0, "put"); hit(350, "put"); hit(700, "put"); hit(1300, "plate"); hit(1900, "plate"); return 2500; }],
    ["완성 종", four("bell", 1600, 1)], ["불 켜기, 달걀, 젓기, 소스", function () { hit(0, "ignite"); hit(1100, "egg"); hit(1700, "egg"); hit(2400, "stir"); hit(2850, "stir"); hit(3600, "squirt"); hit(3900, "squirt"); return 4500; }]];
  function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
  function btn(c, x, fn) { var b = el("button", c, x); b.type = "button"; b.addEventListener("click", function (e) { e.stopPropagation(); fn(); }); return b; }
  function stop() { T.forEach(clearTimeout); T = []; key = null; clearInterval(loop); loop = null; GB.sfx.bed(null, true); if (on >= 0) bts[on].classList.remove("on"); on = -1; }
  function run(i) {
    var was = on; stop(); if (was === i) { msg.textContent = "멈췄어요."; return; }
    var s = GB.layout.settings(); if (s.sound === false) { msg.textContent = "소리가 꺼져 있어요. 설정에서 소리를 켜 주세요."; return; }
    on = i; bts[i].classList.add("on"); msg.textContent = (i + 1) + "번 " + L[i][0]; var len = L[i][1]();
    loop = setInterval(function () { if (key) GB.sfx.bed(key); }, 50); at(len, stop);
  }
  function open(host, onClose) {
    if (box) return; GB.sfx.hush(false); GB.sfx.probeEnd(""); GB.sfx.hum(0); GB.cookSnd.ready(); bts = [];
    box = el("div", "snd-lab cook-lab"); var top = el("div", "sl-top"); top.appendChild(el("b", "", "조리 소리 듣기")); top.appendChild(btn("sl-x", onClose ? "닫기" : "게임으로", function () { close(onClose); })); box.appendChild(top);
    msg = el("p", "sl-how", "번호를 누르면 나고, 한 번 더 누르면 멈춰요. 아쉬운 소리는 번호로 말해 주세요."); msg.setAttribute("aria-live", "polite"); box.appendChild(msg);
    var row = el("div", "cl-row"); L.forEach(function (q, i) { var b = btn("cl-n", "", function () { run(i); }); b.appendChild(el("b", "", String(i + 1))); b.appendChild(el("span", "", q[0])); bts.push(b); row.appendChild(b); }); box.appendChild(row);
    box.appendChild(el("p", "cl-ver", "게임 버전 " + GB.config.version)); host.appendChild(box);
  }
  function close(fn) { stop(); if (box) box.remove(); box = null; if (fn) fn(); else location.href = "./"; }
  return { open: open, on: function () { return !!box; }, list: L, run: run, stop: stop };
})();
