/* 전투의 기합과 신음, 몬스터 소리 (0.8.45 인계서 0-62, 우리 편 목소리는 0.9.1 에 새 60종으로 인계서 0-72)
   몬스터 소리는 사용자 맥에서 Stable Audio 3 로 뽑은 16개, 우리 편 넷은 맥에서 새로 만든 전투 음성 60종에서 쓰러짐 2번을 뺀 56개예요(사용자 12-26). tools/cry-pack.py 가 한 파일(assets/snd/cry.mp3)로 묶었어요
   - 이름은 cry_<누구>_<무엇>: a 평타, m 스킬·마법, h 맞음, k 쓰러짐, w 이김. 우리 편은 같은 종류 안에서 아무거나(같은 소리가 잇달아 나지 않게, js/sound.js 의 vary), 몬스터는 a 와 h 하나씩(높낮이를 조금씩 달리해요)
   - 원정 준비나 전투 화면에 들어갈 때 한 번 받아요. 받기 전이나 못 받았을 때 우리 편은 조용하고, 몬스터는 빚은 울음(js/snd/battle.js 의 v_)이 나요
   - 전투 화면은 GB.sndCry.play(누구, 무엇, 크기) 로 불러요. 그 소리가 없으면 false */
GB.sndCry = (function () {
  var MAP = { owner_a: [[2646,8208],[13059,14148],[29412,8820]], owner_m: [[40437,32848],[75490,26248],[103943,15468]], owner_h: [[121616,8428],[132249,18548],[153002,6008]], owner_k: [[161215,32848],[196268,19208]], owner_w: [[217681,31748],[251634,32188],[286027,33068]], nari_a: [[321300,13268],[336773,8208],[347186,12608]], nari_m: [[361999,28668],[392872,50888],[445965,60788]], nari_h: [[508958,13400],[524563,14808],[541576,12080]], nari_k: [[555861,24048],[582114,16557]], nari_w: [[600876,32628],[635709,33508],[671422,32320]], rock_a: [[705947,24048],[732200,9086],[743491,11728]], rock_m: [[757424,59248],[818877,57708],[878790,63428]], rock_h: [[944423,28448],[975076,9220],[986501,12168]], rock_k: [[1000874,25060],[1028139,29548]], rock_w: [[1059892,20088],[1082185,17668],[1102058,28448]], ciel_a: [[1132711,23168],[1158084,10188],[1170477,8208]], ciel_m: [[1180890,25148],[1208243,32628],[1243076,45168]], ciel_h: [[1290449,19868],[1312522,8812],[1323539,10848]], ciel_k: [[1336592,25940],[1364737,33247]], ciel_w: [[1400189,27788],[1430182,32188],[1464575,33948]], rat_a: [[1500728,30340]], rat_h: [[1533273,10308]], shroom_a: [[1545786,22050]], shroom_h: [[1570041,15248]], snail_a: [[1587494,30083]], snail_h: [[1619782,12080]], toad_a: [[1634067,39491]], toad_h: [[1675763,21036]], crab_a: [[1699004,31570]], crab_h: [[1732779,8560]], dillo_a: [[1743544,30868]], dillo_h: [[1776617,21871]], pepper_a: [[1800693,31752]], pepper_h: [[1834650,22050]], rabbit_a: [[1858905,19951]], rabbit_h: [[1881061,16078]] };
  var K = GB.sndKit, R = K.R, HERO = { owner: 1, nari: 1, rock: 1, ciel: 1 }, pcm = null, zero = 0, state = "아직", want = false, N = {};
  // 크기(dB)와 다시 나기까지의 틈(초). 무기와 맞는 소리는 -17 에서 -18.5dB 쯤이에요
  var DB = { a: -14.5, m: -15, h: -14.5, k: -15, w: -15 }, MDB = { a: -19, h: -18.5 }, GAP = { a: 0.3, m: 0.4, h: 0.25, k: 0.5, w: 1 }, LEAD = { h: 0.07, k: 0.07 };      // LEAD: 맞는 소리의 '퍽' 바로 뒤에 들리게
  var RATE = [1, 0.95, 1.06];
  function clip(q, rate, lead) {
    var n = Math.floor(q[1] / rate), i0 = Math.round(lead * R), d = K.buf(lead + n / R), o = zero + q[0], i, j, p;
    for (i = 0; i < n && i0 + i < d.length; i++) { p = i * rate; j = Math.floor(p); if (j + 1 >= q[1]) break; p -= j; d[i0 + i] = pcm[o + j] * (1 - p) + pcm[o + j + 1] * p; } return d;
  }
  function build() {
    N = {}; Object.keys(MAP).forEach(function (k) {
      var L = MAP[k], w = k.split("_"), hero = HERO[w[0]], a = w[1], one = L.length < 2, lead = LEAD[a] || 0, len = 0; L.forEach(function (q) { len = Math.max(len, q[1] / R); });
      N["cry_" + k] = { n: one ? 3 : L.length, gap: GAP[a], len: len + lead, cry: 1, gen: function (v) { return K.fin(clip(L[v % L.length], one ? RATE[v % 3] : 1, lead), (hero ? DB : MDB)[a], 0.4); } };
    });
    GB.sfx.add(N); GB.sfx.warm(Object.keys(N).filter(function (k) { return N[k].len <= 0.6; }));
  }
  function use(d) { var z = GB.sndReal.mark(d); if (z < 0) { state = "자리를 못 찾음"; return false; } zero = z; pcm = d; build(); state = "준비됨"; return true; }
  function load() {
    want = true; if (!/^(아직|못)/.test(state) || !GB.sfx.level("fx")) return; state = "받는 중";
    if (!GB.sndReal.get("assets/snd/cry.mp3", use, function (e) { state = "못 받음 " + (e && (e.name || e.message) || ""); })) state = "아직";
  }
  document.addEventListener("click", function () { if (want && state === "아직") setTimeout(load, 300); }, true);      // 전투 중에 소리를 켜면 그때 받아요
  // 목소리가 따로 없는 2장·0.9.4 몹은 닮은 몹의 소리를 빌려요 (우리가 고름)
  var ALIAS = { jelly: "toad", fish: "crab", seal: "dillo", whale: "dillo", bee: "pepper", vine: "shroom", beetle: "crab", queen: "pepper", octo: "toad", haerang: "ciel", wingka: "nari", quail: "rabbit", clam: "snail", mole: "rat", goat: "dillo", urchin: "crab", ant: "pepper", kingcrab: "crab", lizard: "pepper" };
  function has(who, what) { return !!pcm && !!N["cry_" + who + "_" + what]; }
  return {
    load: load, use: use, has: has, state: function () { return state; }, names: function () { return Object.keys(MAP); },
    play: function (who, what, gain) { if (!has(who, what) && ALIAS[who]) who = ALIAS[who]; if (!has(who, what)) return false; GB.sfx.play("cry_" + who + "_" + what, gain); return true; },
  };
})();
