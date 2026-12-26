/* 효과음 듣기 — 게임 효과음을 번호로 하나씩 눌러 들어 보는 목록 (1~24 조리는 0.8.16, 25부터는 0.8.17, 131부터 말소리는 0.8.22, 고기 굽기·대파·우주선·계란·따르기·튜브는 0.8.23에, 광선검은 0.8.32에 맥 견본으로 바꿈, 인계서 0-39, 0-43, 0-44)
   여는 법: 설정의 '효과음 듣기', 소리 시험 화면의 같은 단추, 또는 주소 sound.html?cook=1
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
    ["파, 고추 썰기", four("cut_leaf", 260, 9)], ["감자 썰기", four("cut_hard", 300, 6)], ["고기 썰기", four("cut_meat", 380)], ["빵 썰기", four("cut_bread", 450)], ["으깨기", four("mash", 300, 5)],
    ["튀기기: 넣고, 바삭, 건지기", function () { hit(0, "dropin"); bed(150, "bed_fry1"); bed(3600, "bed_fry2"); bed(6600, null); hit(7500, "basket"); hit(7750, "basket"); return 8300; }],
    ["약하게 끓기", hold("bed_boil1", 4500)], ["펄펄 끓기", hold("bed_boil3", 4500)], ["돌솥 자글자글, 꾹", function () { bed(0, "bed_stone1"); bed(2600, "bed_stone2"); hit(3900, "press"); bed(3900, "bed_stone1"); bed(6400, null); return 7300; }],
    ["꼬치 석쇠", function () { hit(0, "sear", 0.8); bed(150, "bed_grill1"); hit(2600, "turn"); hit(4300, "flare"); bed(4300, "bed_grill2"); bed(6400, "bed_grill1"); bed(8000, null); return 8900; }],
    ["긁어 담기", four("scrape", 330)], ["붓기", four("pour", 420, 3)], ["재료 놓기, 접시 놓기", function () { hit(0, "put"); hit(350, "put"); hit(700, "put"); hit(1300, "plate"); hit(1900, "plate"); return 2500; }],
    ["완성 종, 다 됐어요 벨", function () { hit(0, "bell"); hit(1500, "deskbell"); hit(3000, "deskbell"); }], ["불 켜기, 달걀, 젓기, 소스", function () { hit(0, "ignite"); [1100, 1800, 2500].forEach(function (z) { hit(z, "egg"); }); hit(3300, "stir"); hit(3750, "stir"); [4400, 4750, 5100, 5450, 5800, 6150].forEach(function (z) { hit(z, "squirt"); }); return 6900; }]];
  /* 25번부터: [묶음 이름] 다음에 [이름, "소리 소리*번 소리@크기"]. *번이 없으면 가짓수만큼(적어도 두 번) 들려줘요. bed_ 는 이어지는 소리 */
  var MORE = [
    ["단추와 알림"], ["톡 고르기", "tap*4"], ["단추 누르기", "btn*3"], ["풍선창 열기, 닫기", "open close open close"], ["안 돼요 툭툭", "no*2"], ["알림 글 뜰 때", "notice*2"], ["화면 넘기기", "whoosh*3"], ["장부 넘기기, 연필", "page*2 pencil*3"], ["이야기 넘기기", "say*4"],
    ["잘함, 완벽, 아쉬움", "good perfect miss"], ["'지금' 신호", "cue*3"], ["별 하나, 둘, 셋", "star1 star2 star3"], ["접시 내기", "dish*2"], ["돈 들어오는 소리", "coin*3"], ["물건 사기", "buy*2"],
    ["낮과 가게 밖"], ["새 하루", "morning"], ["우주선 떠나기 (시동, 떠오르기, 멀리)", "ship_go*3"], ["원정 출발, 날아가서 내려앉기", "ship_fly*3"], ["돌아와 내려앉기", "ship_land*1"], ["이삿짐 옮기기", "boxes*1"], ["장비 끼우기", "equip*2"], ["장비 강화", "forge*1"], ["조리도구 들이기", "install*1"], ["물약 만들기", "potion*1"], ["새 직원, 새 요리", "join learn"], ["단골이 왔어요", "heart*1"],
    ["저녁 영업"], ["영업 시작, 끝", "shop_open shop_close"], ["심야 등불 켜기", "lantern*1"], ["마지막 손님 종", "last*1"], ["손 흔들어 부르기", "call*2"], ["손님 들어옴, 나감", "door_in*2 door_out*2"], ["의자에 앉기", "chair*3"], ["새 주문 (돈통 찰캉)", "order*3"], ["요리 다 됐어요", "ready*2"], ["손님 앞에 놓기", "serve*2"], ["그릇 치우기", "dishes*2"], ["먹기: 테란, 크라그, 루미나", "eat_terran eat_krag eat_lumina"], ["후루룩", "slurp*2"],
    ["기쁨: 테란, 크라그, 루미나", "happy_terran happy_krag happy_lumina"], ["화남: 테란, 크라그, 루미나", "angry_terran angry_krag angry_lumina"], ["한숨", "sigh*2"], ["아직이야? 재촉", "hurry*2"], ["연속 5, 연속 10", "combo5 combo10"], ["자리 닦기, 반짝", "wipe*4 shine"], ["물 따라 주기", "water*2"], ["연기, 탔어요", "smoke burnt"], ["하품, 삐끗", "yawn slip"],
    ["조리 더하기"], ["거품기, 문지르기", "whisk*3 rub*3"], ["뚝 끊기, 톡 터뜨리기", "snap*3 pop*3"], ["주무르기, 씻기", "squish*3 scrub*3"], ["뿌리기, 바르기", "sprinkle*3 brush*3"], ["얼음 갈기, 얼리기", "shave*3 frost"], ["오븐 굽는 동안", "bed_oven1"], ["오븐 타이머", "timer*1"], ["헛손질", "whiff*2"],
    ["심야 바"], ["믹서 돌리기", "bed_blend1 bed_blend2"], ["따르기, 꿀렁", "bed_pour glug"], ["탄산", "bed_fizz"], ["얼음, 셰이커 뚜껑", "ice*2 cap*2"], ["셰이커 흔들기", "shk*6"], ["건배", "cheers*1"], ["꼬치 꽂기", "skewer*3"],
    ["전투: 움직임과 공격"], ["발소리: 배관, 들판, 바다", "step_pipes*3 step_field*3 step_sea*3"], ["발소리: 사막, 산", "step_desert*3 step_peak*3"], ["원판 도는 소리", "ratchet*6"], ["광선 칼", "swing hit_cut swing hit_cut"], ["광선검", function () { [0, 1500, 3000].forEach(function (z) { hit(z, "saber"); if (z) hit(z + 330, "hit_saber"); }); return 4600; }], ["광선 채찍", "whip hit_whip whip hit_whip"], ["너클", "swing hit_knuckle hit_knuckle"], ["돌주먹", "swing hit_fist swing hit_fist"], ["몬스터 할퀴기", "claw hit_claw claw hit_claw"],
    ["열선 권총", "gun_up gun_heat hit_fire"], ["냉각총", "gun_up gun_cryo hit_ice"], ["저격총", "snipe_up snipe hit_snipe"], ["돌, 쟁반 던지기", "throw hit_rock throw hit_tray"], ["불씨, 증기", "ember steam"], ["치명타", "crit*2"], ["빛 장막이 막음", "guard*2"],
    ["전투: 마법과 기술"], ["불 마법", "cast_fire m_fire"], ["바람 마법", "cast_wind m_wind"], ["물, 얼음 마법", "cast_water m_water m_ice"], ["땅 마법", "cast_earth m_earth"], ["어둠 마법", "cast_dark m_dark"], ["큰 폭발", "boom*1"], ["번개, 불샘", "zap geyser"], ["불 꺼짐", "douse*2"], ["치유, 힘내기", "heal buff"], ["응원, 도발 고함", "cheer taunt"], ["물약, 돌벽", "drink wall"],
    ["전투: 알림과 채집"], ["우리 차례, 몬스터 차례", "my_turn foe"], ["들켰어요, 따돌렸어요", "alert calm"], ["발소리가 와요, 도착", "coming arrive"], ["몬스터 쓰러짐, 재료", "ko loot"], ["우리 편 기절", "faint*1"], ["무리 잡음, 이김, 짐", "clear win lose"], ["레벨 오름", "level*1"], ["열매 따기", "rustle pluck rustle pluck"], ["돌, 얼음 캐기", "mine*3"], ["상자 치기, 부서짐", "crate*2 crate_break"], ["쿵 부딪힘", "crash*1"], ["포자", "spore*1"],
    ["쥐, 버섯, 달팽이, 두꺼비", "v_rat v_shroom v_snail v_toad"], ["게, 아르마딜로, 고추, 토끼", "v_crab v_dillo v_pepper v_rabbit"],
    ["도장과 하루 보고"], ["도장 쾅", "stamp*2"], ["장부 덮기", "book*2"], ["별 셋 팡파르", "fanfare*1"],
    ["가스레인지"], ["레버 돌려 불 켜기", function () { [0, 1700].forEach(function (z) { hit(z, "gasknob"); hit(z + 70, "gastick"); hit(z + 190, "gastick"); hit(z + 310, "gastick"); hit(z + 380, "ignite"); }); return 3200; }],
    ["말소리"], talk("owner", "지점장", "주인님, 12일차 보고드려요. 손님 23명이 드시고 가셨고, 640 벌었어요. 오늘 최고 연속은 네 번이에요!", 38), talk("dok", "도크", "나는 소금 바다에서 자랐네. 일이 끝나면 다 같이 운석 갑각을 소금에 묻어 구워 먹었지.", 32), talk("opal", "오팔", "어릴 적 빛의 밤에는 얼음을 곱게 갈아 꿀을 뿌려 먹었어요. 입안에서 색이 바뀌었죠.", 34),
    talk("nari", "나리"), talk("dodam", "도담"), talk("rock", "바위돌"), talk("pebble", "조약돌"), talk("ciel", "시엘"), talk("bandi", "반디"), talk("terran", "테란 손님", "캬, 하루 피로가 싹 가시네요! 한 잔 더 할까…"), talk("krag", "크라그 손님", "크하하! 이 맛이지! 술이 술술 들어가네!"), talk("lumina", "루미나 손님", "반짝반짝, 마음까지 녹아요. 딱 제 취향이에요!"),
    ["전투: 기합과 신음"]].concat([["owner", "지점장"], ["nari", "나리"], ["rock", "바위돌"], ["ciel", "시엘"]].reduce(function (o, h) { return o.concat([["a", "평타", 3], ["m", "스킬·마법", 3], ["h", "맞을 때", 3], ["k", "쓰러질 때", 2], ["w", "이겼을 때", 3]].map(function (a) { return [h[1] + " " + a[1], cries([h[0] + "_" + a[0]], a[2])]; })); }, []))
    .concat([["rat", "배관쥐"], ["shroom", "포자 버섯몬"], ["snail", "녹슨 달팽이"], ["toad", "증기 두꺼비"], ["crab", "바위게"], ["dillo", "자갈 아르마딜로"], ["pepper", "용암 고추 요정"], ["rabbit", "먼지 토끼"]].map(function (m) { return [m[1] + " 공격, 맞을 때", cries([m[0] + "_a", m[0] + "_h"], 1)]; }));
  // 기합과 신음 (js/snd/cry.js). 이 화면을 열 때 받아요
  function cries(names, n) { return function () { if (GB.sndCry.state() !== "준비됨") { GB.sndCry.load(); msg.textContent = "소리를 받는 중이에요. 조금 뒤에 다시 눌러 주세요."; return 400; } var t = 0; names.forEach(function (k) { for (var i = 0; i < n; i++) { hit(t, "cry_" + k); t += GB.sfx._debug().reg["cry_" + k].len * 1000 + 260; } }); return t + 200; }; }
  // 인물의 말소리 (js/snd/voice.js). 글이 없으면 지원자 인사
  function talk(k, name, text, cps) { var H = { nari: "손이 빨라요! 원정도 계속 같이 갈래요.", dodam: "볶음은 자신 있어요. 원정은 무서워서 가게만 볼게요.", rock: "…화덕, 맡겨 주시오.", pebble: "느려도 접시는 안 깨뜨려!", ciel: "디저트라면 저예요! 앗, 접시…", bandi: "제 머리칼 빛나죠? 손님도 금방 모여요." }; text = text || H[k]; cps = cps || 17; return [name, function () { GB.voice.say(k, text, { cps: cps }); return text.length / cps * 1000 + 500; }]; }
  function seq(str) {      // "a*3 b@0.5" 를 차례로
    var R = GB.sfx._debug().reg, q = [];
    str.split(" ").forEach(function (w) { var m = /^([a-z_0-9]+)(?:\*(\d+))?(?:@([\d.]+))?$/.exec(w), o = R[m[1]], n = m[2] ? +m[2] : str === w ? Math.max(2, o.n || 1) : 1; while (n--) q.push([m[1], +m[3] || 1, o]); });
    return function () { var t = 0; q.forEach(function (x) { if (x[2].bed) { bed(t, x[0]); t += 3600; bed(t, null); t += 700; } else { hit(t, x[0], x[1]); var l = (x[2].len || 0.4) * 1000; t += l < 250 ? 240 : l < 500 ? 430 : l * 0.8 + 180; } }); return t + 500; };
  }
  var HEAD = { 0: "조리" }; MORE.forEach(function (m) { if (m.length === 1) HEAD[L.length] = m[0]; else L.push(m); });
  function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
  function btn(c, x, fn) { var b = el("button", c, x); b.type = "button"; b.addEventListener("click", function (e) { e.stopPropagation(); fn(); }); return b; }
  function stop() { T.forEach(clearTimeout); T = []; key = null; clearInterval(loop); loop = null; GB.sfx.bed(null, true); GB.voice.stop(); if (on >= 0 && typeof L[on][1] === "string") L[on][1].split(" ").forEach(function (w) { GB.sfx.cut(w.replace(/[*@].*/, "")); }); if (on >= 0) bts[on].classList.remove("on"); on = -1; }
  function run(i) {
    var was = on; stop(); if (was === i) { msg.textContent = "멈췄어요."; return; }
    var s = GB.layout.settings(); if (s.sound === false) { msg.textContent = "소리가 꺼져 있어요. 설정에서 소리를 켜 주세요."; return; }
    on = i; bts[i].classList.add("on"); msg.textContent = (i + 1) + "번 " + L[i][0]; var q = L[i][1], len = (typeof q === "string" ? seq(q) : q)();
    loop = setInterval(function () { if (key) GB.sfx.bed(key); }, 50); at(len, stop);
  }
  function open(host, onClose) {
    if (box) return; GB.sfx.hush(false); GB.sfx.probeEnd(""); GB.sfx.hum(0); GB.cookSnd.ready(); bts = []; if (GB.sndCry) GB.sndCry.load();
    box = el("div", "snd-lab cook-lab"); var top = el("div", "sl-top"); top.appendChild(el("b", "", "효과음 듣기")); top.appendChild(btn("sl-x", onClose ? "닫기" : "게임으로", function () { close(onClose); })); box.appendChild(top);
    msg = el("p", "sl-how", "번호를 누르면 나고, 한 번 더 누르면 멈춰요. 아쉬운 소리는 번호로 말해 주세요."); msg.setAttribute("aria-live", "polite"); box.appendChild(msg);
    var jump = el("div", "cl-jump"), row, heads = []; box.appendChild(jump);
    L.forEach(function (q, i) {
      if (HEAD[i]) { var h = el("h3", "cl-h", HEAD[i]); heads.push(h); box.appendChild(h); jump.appendChild(btn("", HEAD[i].replace("전투: ", "전투 "), function () { h.scrollIntoView({ block: "start", behavior: "smooth" }); })); row = el("div", "cl-row"); box.appendChild(row); }
      var b = btn("cl-n", "", function () { run(i); }); b.appendChild(el("b", "", String(i + 1))); b.appendChild(el("span", "", q[0])); bts.push(b); row.appendChild(b);
    });
    var ver = el("p", "cl-ver", ""); box.appendChild(ver); (function tell() { if (!ver.isConnected && ver.textContent) return; var s = GB.sndReal ? GB.sndReal.state() : ""; ver.textContent = "게임 버전 " + GB.config.version + (s === "바꿈" ? " · 새 소리 여섯 가지 준비됨" : /못/.test(s) ? " · 새 소리를 못 받아서 예전 소리가 나요 (" + s + ")" : " · 새 소리 받는 중"); var c = GB.sndCry ? GB.sndCry.state() : "준비됨"; ver.textContent += c === "준비됨" ? " · 기합과 신음 준비됨" : /못/.test(c) ? " · 기합과 신음을 못 받았어요 (" + c + ")" : " · 기합과 신음 받는 중"; if (s !== "바꿈" || c !== "준비됨") setTimeout(tell, 500); })();      /* 견본(js/snd/real.js)이 끼워졌는지 */ host.appendChild(box);
  }
  function close(fn) { stop(); if (box) box.remove(); box = null; if (fn) fn(); else location.href = "./"; }
  return { open: open, on: function () { return !!box; }, list: L, run: run, stop: stop };
})();
