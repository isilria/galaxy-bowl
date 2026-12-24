/* 직접 조리 점수 매기기 — 동작 점수(0~1)를 완벽·좋음·아쉬움으로, 동작들을 별로 바꿔요. 숫자는 모두 여기 RULE 과 amount.js 의 정량 칸 (우리가 정한 값)
   - 무늬 소스: 점선에서 벗어난 만큼, 빠뜨린 만큼, 덧칠한 만큼 깎여요. 봐주는 폭은 화면에 보이는 크기(점)로 재서 작은 폰에서도 손가락 굵기만큼은 봐줘요
   - 재료 양: 부탁이 없으면 정량, 부탁이 있으면 그 양 (GB.cookAmt.fit)
   - 별: 아쉬움이 하나도 없고 완벽이 열에 여덟 이상이고, 소스 무늬와 재료 양이 모두 완벽이면 ★3, 아쉬움이 둘이거나 절반 이상이면 ★1. 맡긴 요리의 별은 여기를 안 거쳐요 */
GB.cookGrade = (function () {
  var RULE = { perfect: 0.85, good: 0.55, soft: [0.8, 0.5], star3: 0.8, key: { sauce: 1, fill: 1, top: 1, dust: 1 },
    line: { free: 5, far: 16, near: 12, cov: [0.6, 0.96], ink: 1.3, inkCut: 0.55, stop: 2.7 } };      // 화면 점: free 까지는 안 깎고, 거기서 far 만큼 더 벗어나면 0점. near 안이면 그 자리는 그린 것. ink 배 넘게 그으면 덧칠
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function word(q, soft) { return q >= (soft ? RULE.soft[0] : RULE.perfect) ? "완벽" : q >= (soft ? RULE.soft[1] : RULE.good) ? "좋음" : "아쉬움"; }
  function stars(results, kinds) {      // kinds: 동작 이름들. key 에 든 동작(소스 무늬, 재료 양)이 완벽이 아니면 ★3이 안 돼요
    var sure = !(kinds || []).some(function (k, i) { return RULE.key[k] && results[i] && results[i] !== "완벽"; }), L = results.filter(function (r) { return r; }), n = L.length, c = function (w) { return L.filter(function (r) { return r === w; }).length; }, miss = c("아쉬움");
    if (!n) return 2; if (miss >= 2 || miss && miss * 2 >= n) return 1; return sure && !miss && !c("삐끗") && c("완벽") >= Math.ceil(n * RULE.star3) ? 3 : 2;
  }
  function pace(t, a, z) { return 0.4 + 0.6 * clamp(1 - (t - a) / ((z - a) * 0.7), 0, 1); }      // a초 안이면 1점. 늦어도 0.4 아래로는 안 내려가요
  // 점 (x, y) 에서 꺾은선까지
  function dist(P, x, y) { var b = 1e9, i; for (i = 0; i + 1 < P.length; i++) { var ax = P[i][0], ay = P[i][1], dx = P[i + 1][0] - ax, dy = P[i + 1][1] - ay, k = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1), d = Math.hypot(x - ax - dx * k, y - ay - dy * k); if (d < b) b = d; } return b; }
  function len(P) { var s = 0, i; for (i = 1; i < P.length; i++) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return s; }
  // 무늬 채점기: add(x, y, 이어 그리는 중인가) 로 그은 자리를 넣고 q() 로 점수. px = 화면 1점이 조리대에서 몇인가
  function trace(P, px) {
    var R = RULE.line, H = P.map(function () { return 0; }), total = len(P), ink = 0, w = 0, off = 0, n = 0, last = null, near = R.near * px;
    function dab(x, y) { var d = dist(P, x, y); n++; off += Math.min(1, Math.max(0, d / px - R.free) / R.far); w = d; P.forEach(function (z, i) { if (!H[i] && Math.hypot(z[0] - x, z[1] - y) < near) H[i] = 1; }); }
    return {
      add: function (x, y, on) { if (on && last) { var d = Math.hypot(x - last[0], y - last[1]), k = Math.max(1, Math.ceil(d / 12)), i; for (i = 1; i <= k; i++) dab(last[0] + (x - last[0]) * i / k, last[1] + (y - last[1]) * i / k); ink += d; } else dab(x, y); last = [x, y]; },
      cov: function () { return H.reduce(function (a, z) { return a + z; }, 0) / H.length; }, away: function () { return w / px; }, over: function () { return ink > total * R.stop; }, drawn: function () { return ink / total; },      // drawn: 점선 길이에 견줘 그은 길이
      end: function () {
        var c = this.cov(), a = n ? 1 - off / n : 0, cv = clamp((c - R.cov[0]) / (R.cov[1] - R.cov[0]), 0, 1), ex = Math.max(0, ink / total - R.ink) * R.inkCut, q = clamp(0.7 * a + 0.3 * cv - ex, 0, 1); if (c < 0.75) q = Math.min(q, 0.25 + 0.6 * c);
        return { q: q, cov: c, acc: a, ink: ink / total, why: ex > 0.12 && ex > (1 - a) * 0.7 ? "점선보다 너무 많이 그었어요" : (1 - cv) * 0.3 > (1 - a) * 0.7 ? "점선을 빠뜨린 데가 있어요" : "점선에서 벗어났어요" };
      },
    };
  }
  // 넣은 양들 [{ k, u, lv 바라는 양, nm }] → 점수와 까닭. 제일 어긋난 재료를 더 크게 봐요
  function amounts(L) {
    var T = GB.cookAmt, lo = 1, sum = 0, bad = null; L.forEach(function (z) { var f = T.fit(z.k, z.u, z.lv); sum += f; if (f < lo) { lo = f; bad = z; } });
    return { q: L.length ? 0.4 * sum / L.length + 0.6 * lo : 1, why: bad ? GB.ui.josa(bad.nm || T.name(bad.k), "이/가") + " " + (bad.lv === 2 ? "정량보다 " : "부탁보다 ") + (bad.u < T.zone(bad.k, bad.lv)[0] ? "적어요" : "많아요") : "" };
  }
  return { RULE: RULE, word: word, stars: stars, pace: pace, trace: trace, amounts: amounts };
})();
