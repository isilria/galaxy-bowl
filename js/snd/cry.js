/* 전투의 기합과 신음, 몬스터 소리 (0.8.45, 인계서 0-62)
   사용자 맥에서 Stable Audio 3 로 뽑고 사용자가 들어 본 64개예요. tools/cry-pack.py 가 한 파일(assets/snd/cry.mp3)로 묶었어요
   - 이름은 cry_<누구>_<무엇>: a 공격, m 마법, h 맞음, k 쓰러짐. 우리 편은 동작마다 셋을 번갈아, 몬스터는 a 와 h 하나씩(높낮이를 조금씩 달리해요)
   - 원정 준비나 전투 화면에 들어갈 때 한 번 받아요. 받기 전이나 못 받았을 때 우리 편은 조용하고, 몬스터는 빚은 울음(js/snd/battle.js 의 v_)이 나요
   - 전투 화면은 GB.sndCry.play(누구, 무엇, 크기) 로 불러요. 그 소리가 없으면 false */
GB.sndCry = (function () {
  var MAP = { owner_a: [[2646,9528],[14379,8428],[25012,10848]], owner_m: [[38065,30340],[70610,34580],[107395,35620]], owner_h: [[145220,10188],[157613,11200],[171018,8868]], owner_k: [[182091,24928],[209224,31528],[242957,37468]], nari_a: [[282630,12828],[297663,9000],[308868,11068]], nari_m: [[322141,24180],[348526,22508],[373239,19208]], nari_h: [[394652,9088],[405945,10540],[418690,8613]], nari_k: [[429508,51181],[482894,26944],[512043,47821]], rock_a: [[562069,17888],[582162,12608],[596975,8648]], rock_m: [[607828,27568],[637601,28448],[668254,43628]], rock_h: [[714087,18988],[735280,12388],[749873,13928]], rock_k: [[766006,39228],[807439,35708],[845352,30428]], ciel_a: [[877985,10408],[890598,12388],[905191,7768]], ciel_m: [[915164,42469],[959838,44728],[1006771,29328]], ciel_h: [[1038304,10848],[1051357,8648],[1062210,8428]], ciel_k: [[1072843,31528],[1106576,22948],[1131729,26846]], rat_a: [[1160780,30340]], rat_h: [[1193325,10308]], shroom_a: [[1205838,22050]], shroom_h: [[1230093,15248]], snail_a: [[1247546,30083]], snail_h: [[1279834,12080]], toad_a: [[1294119,39491]], toad_h: [[1335815,21036]], crab_a: [[1359056,31570]], crab_h: [[1392831,8560]], dillo_a: [[1403596,30868]], dillo_h: [[1436669,21871]], pepper_a: [[1460745,31752]], pepper_h: [[1494702,22050]], rabbit_a: [[1518957,19951]], rabbit_h: [[1541113,16078]] };
  var K = GB.sndKit, R = K.R, HERO = { owner: 1, nari: 1, rock: 1, ciel: 1 }, pcm = null, zero = 0, state = "아직", want = false, N = {};
  // 크기(dB)와 다시 나기까지의 틈(초). 무기와 맞는 소리는 -17 에서 -18.5dB 쯤이에요
  var DB = { a: -14.5, m: -15, h: -14.5, k: -15 }, MDB = { a: -19, h: -18.5 }, GAP = { a: 0.3, m: 0.4, h: 0.25, k: 0.5 }, LEAD = { h: 0.07, k: 0.07 };      // LEAD: 맞는 소리의 '퍽' 바로 뒤에 들리게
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
  function has(who, what) { return !!pcm && !!N["cry_" + who + "_" + what]; }
  return {
    load: load, use: use, has: has, state: function () { return state; }, names: function () { return Object.keys(MAP); },
    play: function (who, what, gain) { if (!has(who, what)) return false; GB.sfx.play("cry_" + who + "_" + what, gain); return true; },
  };
})();
