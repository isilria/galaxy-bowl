/* 마법 소리: 마법마다 시전과 맞음 (0.9.1, 인계서 0-72)
   사용자 맥에서 뽑고 사용자가 고른 30개예요(12-26). tools/spell-pack.py 가 한 파일(assets/snd/spell.mp3)로 묶었어요
   - 이름은 <마법 id>_c 시전, <마법 id>_h 맞음. plain_h 는 무속성 맞음. 순풍·어둠 장막·돌벽은 시전만 있어요(맞는 게 없는 마법)
   - 기합(js/snd/cry.js)과 같이 원정 준비나 전투 화면에 들어갈 때 한 번 받아요. 받기 전이나 못 받았을 때는 예전 빚은 소리(js/snd/battle.js 의 cast_, m_)가 나요
   - 전투 화면은 GB.sndSpell.play(마법, "c" 또는 "h", 크기) 로 불러요. 그 소리가 없으면 false */
GB.sndSpell = (function () {
  var MAP = { ember_c: [2646,30929], ember_h: [35780,39600], pillar_c: [77585,39750], pillar_h: [119540,56100], meteor_c: [177845,52980], meteor_h: [233030,71940], gust_c: [307175,26520], gust_h: [335900,21780], tail_c: [359885,48570], twister_c: [410660,44100], twister_h: [456965,46640], drop_c: [505810,25960], drop_h: [533975,28380], frost_c: [564560,36960], frost_h: [603725,25520], rain_c: [631450,52980], rain_h: [686635,57420], blizzard_c: [746260,48570], blizzard_h: [797035,53240], stone_c: [852480,30929], stone_h: [885614,30800], wall_c: [918619,59840], quake_c: [980664,44028], quake_h: [1026897,66660], grasp_c: [1095762,34980], grasp_h: [1132947,39730], shroud_c: [1174882,46288], hole_c: [1223375,48570], hole_h: [1274150,68860], plain_h: [1345215,19905] };
  var K = GB.sndKit, R = K.R, pcm = null, zero = 0, state = "아직", want = false, N = {};
  var DB = { c: -18.5, h: -15 }, GAP = { c: 0.3, h: 0.12 }, RATE = [1, 0.97, 1.03];      // 맞음은 여럿이 맞을 때 겹쳐 나서 높낮이를 조금씩 달리해요
  function clip(q, rate) {
    var n = Math.floor(q[1] / rate), d = K.buf(n / R), o = zero + q[0], i, j, p;
    for (i = 0; i < n && i < d.length; i++) { p = i * rate; j = Math.floor(p); if (j + 1 >= q[1]) break; p -= j; d[i] = pcm[o + j] * (1 - p) + pcm[o + j + 1] * p; } return d;
  }
  /* 소리의 가장 센 데가 시작에서 몇 초 뒤인지. 전투 화면이 그만큼 먼저 불러서 던지는 순간·터지는 순간에 가장 세게 들려요
     시전은 0.3초, 맞음은 0.25초까지만 당겨요(더 당기면 포즈보다 먼저 나요). 치유의 비 맞음은 부드럽게 내리는 소리라 당기지 않아요 */
  var CAP = { c: 0.3, h: 0.25 }, NOLEAD = { rain_h: 1 }, LEAD = {};
  function peak(q) { var w = 441, n = Math.floor(q[1] / w), best = 0, at = 0, i, j, e, o = zero + q[0]; for (i = 0; i < n; i++) { e = 0; for (j = 0; j < w; j++) e += pcm[o + i * w + j] * pcm[o + i * w + j]; if (e > best) { best = e; at = i; } } return at * w / R; }
  function build() {
    N = {}; LEAD = {}; Object.keys(MAP).forEach(function (k) { LEAD[k] = NOLEAD[k] ? 0 : Math.min(CAP[k.slice(-1)], peak(MAP[k])); });
    Object.keys(MAP).forEach(function (k) {
      var q = MAP[k], a = k.slice(-1), hit = a === "h";
      N["sp_" + k] = { n: hit ? 3 : 1, gap: GAP[a], len: q[1] / R / (hit ? RATE[1] : 1), cry: 1, gen: function (v) { return K.fin(clip(q, hit ? RATE[v % 3] : 1), DB[a], 0.45); } };
    });
    GB.sfx.add(N); GB.sfx.warm(Object.keys(N));
  }
  function use(d) { var z = GB.sndReal.mark(d); if (z < 0) { state = "자리를 못 찾음"; return false; } zero = z; pcm = d; build(); state = "준비됨"; return true; }
  function load() {
    want = true; if (!/^(아직|못)/.test(state) || !GB.sfx.level("fx")) return; state = "받는 중";
    if (!GB.sndReal.get("assets/snd/spell.mp3", use, function (e) { state = "못 받음 " + (e && (e.name || e.message) || ""); })) state = "아직";
  }
  document.addEventListener("click", function () { if (want && state === "아직") setTimeout(load, 300); }, true);      // 전투 중에 소리를 켜면 그때 받아요
  function has(id, part) { return !!pcm && !!N["sp_" + id + "_" + part]; }
  return {
    load: load, use: use, has: has, state: function () { return state; }, names: function () { return Object.keys(MAP); },
    lead: function (id, part) { return LEAD[id + "_" + part] || 0; },
    play: function (id, part, gain) { if (!has(id, part)) return false; GB.sfx.play("sp_" + id + "_" + part, gain); return true; },
  };
})();
