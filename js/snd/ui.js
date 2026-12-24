/* 단추, 풍선창, 돈, 낮 정거장, 결과와 장부 소리 (0.8.17, 인계서 0-39). 도구는 js/snd/kit.js
   tap·btn·open·close·no·notice 는 js/snd/auto.js 가 저절로 붙여요 */
(function () {
  var K = GB.sndKit, def = K.def, ring = K.ring, tick = K.tick, hiss = K.hiss, rr = K.rr, rl = K.rl, mar = K.mar, kal = K.kal, glo = K.glo, tune = K.tune, osc = K.osc, line = K.line, hump = K.hump, dec = K.dec;
  // ── 단추와 창
  def("tap", { n: 3, gap: 0.05, len: 0.07, db: -30, lo: 1 }, function (d, v) { var q = [1, 1.07, 0.94][v]; ring(d, 0, 1250 * q, 0.007, 0.6); ring(d, 0, 2650 * q, 0.003, 0.25); tick(d, 0, 0.0006, 0.12); });
  def("btn", { n: 2, gap: 0.05, len: 0.12, db: -27, lo: 1 }, function (d, v) { var q = v ? 1.05 : 1; ring(d, 0, 760 * q, 0.014, 0.7, 1.12); ring(d, 0, 1530 * q, 0.008, 0.35); tick(d, 0, 0.0008, 0.14); });
  def("open", { gap: 0.12, len: 0.2, db: -26 }, function (d) { osc(d, 0, 0.13, line(430, 620, 1020), hump(0.25, 1.2), [1, 0.15]); ring(d, 0.085, 1480, 0.02, 0.25); });
  def("close", { gap: 0.12, len: 0.17, db: -28, lo: 1 }, function (d) { osc(d, 0, 0.12, line(880, 600, 430), hump(0.15, 1.4), [1, 0.15]); });
  def("no", { gap: 0.25, len: 0.4, db: -23 }, function (d) { [0, 0.13].forEach(function (t, i) { ring(d, t, i ? 466 : 554, 0.035, 0.8); ring(d, t, i ? 932 : 1108, 0.014, 0.4); tick(d, t, 0.002, 0.2); }); });
  def("notice", { gap: 0.4, len: 0.55, db: -27, lo: 1 }, function (d) { kal(d, 0, 784, 0.6, 0.7); kal(d, 0.11, 1047, 0.6); });
  def("page", { n: 3, gap: 0.12, len: 0.26, db: -25 }, function (d, v) { var a = K.sway(38); hiss(d, 0, 0.2, "bp", [1500 + v * 200, 4300], 0.8, function (k) { return Math.pow(Math.sin(k * Math.PI), 0.8) * (0.4 + 0.8 * a(k * 0.2)); }); tick(d, 0.19, 0.003, 0.35); ring(d, 0.19, 900, 0.006, 0.2); });      // 종이 넘기기
  def("pencil", { n: 2, gap: 0.2, len: 0.5, db: -29, lo: 1 }, function (d, v) { var t = 0; for (var i = 0; i < 6; i++) { var L = rr(0.04, 0.08); (function (a) { hiss(d, t, L, "bp", [2600 + a * 500, 3300 + a * 400], 1.1, function (k) { return Math.sin(k * Math.PI) * (0.7 + 0.3 * Math.sin(k * 40)); }); })(i % 2); t += L + rr(0.005, 0.03); } });      // 장부에 사각사각
  def("say", { n: 4, gap: 0.05, len: 0.06, db: -31, lo: 1 }, function (d, v) { ring(d, 0, [820, 900, 760, 960][v], 0.009, 0.6, 1.1); ring(d, 0, 2100, 0.002, 0.15); });      // 말풍선 넘어갈 때
  // ── 잘했어요 · 아쉬워요
  def("good", { gap: 0.12, len: 0.5, db: -22 }, function (d) { kal(d, 0, 1047, 0.6, 0.6); kal(d, 0.075, 1319, 0.65); });
  def("perfect", { gap: 0.15, len: 0.75, db: -19 }, function (d) { tune(d, glo, [1047, 1319, 1568, 2093], 0.055); K.spark(d, 0.16, 0.3, 7, 0.12); });
  def("miss", { gap: 0.15, len: 0.42, db: -22 }, function (d) { mar(d, 0, 622, 0.6); mar(d, 0.13, 494, 0.65); });
  def("ratchet", { n: 3, gap: 0.03, len: 0.09, db: -27, lo: 1 }, function (d, v) { tick(d, 0, 0.0015, 0.6); K.metal(d, 0.001, [900 + v * 40, 2400, 3800], 0.009, 0.55); });      // 탄창 원판이 도는 소리
  def("cue", { gap: 0.15, len: 0.4, db: -21 }, function (d) { glo(d, 0, 1760, 0.6, 0.8); tick(d, 0, 0.001, 0.15); });      // 지금이에요! 팅
  [1319, 1568, 2093].forEach(function (f, i) { def("star" + (i + 1), { gap: 0.1, len: 0.6, db: -20.5 + i }, function (d) { glo(d, 0, f, 0.7, 1.1); mar(d, 0, f / 2, 0.3); K.spark(d, 0.03, 0.2, 4 + i * 2, 0.12); }); });
  def("dish", { gap: 0.4, len: 1.1, db: -18.5 }, function (d) { tune(d, mar, [784, 988, 1175], 0.07); glo(d, 0.21, 1568, 0.6, 1.4); glo(d, 0.21, 1976, 0.35, 1.2); K.spark(d, 0.25, 0.4, 8, 0.1); });      // 요리 완성 짠
  // ── 돈과 물건
  function coins(d, t, n, len) { for (var i = 0; i < n; i++) { var u = t + (i ? rr(0.02, len) : 0), q = rr(0.9, 1.12), g = i ? rr(0.25, 0.7) : 0.8; [[2950, 0.03, 0.5], [4380, 0.045, 0.5], [6240, 0.03, 0.35], [8100, 0.018, 0.2]].forEach(function (m) { ring(d, u, m[0] * q, m[1], m[2] * g); }); tick(d, u, 0.0005, 0.2 * g); } }
  def("coin", { n: 3, gap: 0.1, len: 0.42, db: -22 }, function (d, v) { coins(d, 0, 4 + v, 0.2); });      // 계산 짤랑
  def("buy", { n: 2, gap: 0.08, len: 0.45, db: -21.5 }, function (d, v) { coins(d, 0, 3, 0.07); hiss(d, 0.13, 0.12, "bp", [1500, 2400], 0.8, function (k) { return 0.5 * Math.sin(k * Math.PI); }); ring(d, 0.2, 560 + v * 60, 0.02, 0.6, 0.85); ring(d, 0.2, 1080, 0.01, 0.35); tick(d, 0.2, 0.003, 0.25); });      // 짤랑, 톡
  def("equip", { n: 2, gap: 0.1, len: 0.32, db: -21 }, function (d, v) { hiss(d, 0, 0.09, "bp", [1300, 2500], 0.9, function (k) { return 0.5 * Math.sin(k * Math.PI); }); K.metal(d, 0.045, [1880, 3150, 4900], 0.012, 0.6); K.metal(d, 0.095 + v * 0.01, [1420, 2600, 3900], 0.016, 0.8); });      // 찰칵
  def("forge", { gap: 0.4, len: 1.25, db: -17.5 }, function (d) { [0, 0.21].forEach(function (t, i) { K.metal(d, t, [2210, 3170, 5230, 7300], 0.09, i ? 0.8 : 0.6); ring(d, t, 640, 0.02, 0.5); }); tune(d, glo, [1319, 1760, 2093], 0.07, 0.46, 0.55); K.spark(d, 0.6, 0.35, 7, 0.1); });      // 깡깡, 짜잔
  def("install", { gap: 0.4, len: 1.2, db: -17.5 }, function (d) { ring(d, 0, 330, 0.05, 0.8, 0.8); ring(d, 0, 590, 0.03, 0.6, 0.85); hiss(d, 0, 0.12, "lp", [2200, 500], 0.7, function (k) { return 1 - k; }); [0.07, 0.11, 0.14].forEach(function (t, i) { K.metal(d, t, [980, 1720, 2890], 0.012, 0.3 / (i + 1)); }); tune(d, kal, [784, 988, 1175, 1568], 0.075, 0.36, 0.6); });      // 쿵, 짜잔
  def("fanfare", { gap: 1, len: 2.3, db: -16.5 }, function (d) { [[0, 784], [0.14, 784], [0.28, 1047], [0.5, 988], [0.64, 1047], [0.86, 1319], [1.14, 1568]].forEach(function (q, i, L) { var m = i === L.length - 1 ? 2 : 1; mar(d, q[0], q[1], 0.55, m); glo(d, q[0], q[1] * (m > 1 ? 1 : 2), 0.25, m); mar(d, q[0], q[1] * 0.75, 0.3, m); }); hiss(d, 1.14, 0.18, "hp", [2600, 1500], 0.6, dec(0.02, 7)); K.spark(d, 1.2, 0.8, 18, 0.12); });      // 이사, 큰 축하
  def("potion", { gap: 0.4, len: 1, db: -18.5 }, function (d) { [0, 0.1, 0.18].forEach(function (t, i) { ring(d, t, 560 + i * 130, 0.022, 0.6, 1.9); }); ring(d, 0.32, 480, 0.02, 0.8, 2.4); tick(d, 0.32, 0.002, 0.4); tune(d, glo, [1175, 1760], 0.1, 0.42, 0.55); K.spark(d, 0.5, 0.35, 8, 0.1); });
  def("join", { gap: 0.4, len: 1, db: -18.5 }, function (d) { tune(d, kal, [784, 988, 1175], 0.1, 0, 0.6); kal(d, 0.34, 1568, 0.6, 1.5); mar(d, 0.34, 784, 0.35, 1.5); });      // 새 직원, 칭찬
  def("learn", { gap: 0.4, len: 1.3, db: -18 }, function (d) { hiss(d, 0, 0.16, "bp", [1500, 4200], 0.8, function (k) { return 0.45 * Math.sin(k * Math.PI); }); tune(d, glo, [1047, 1319, 1480, 1976, 2093], 0.08, 0.18, 0.5); K.spark(d, 0.45, 0.6, 12, 0.1); });      // 새 요리를 배움
  def("morning", { gap: 1, len: 1.7, db: -20 }, function (d) { tune(d, kal, [784, 1175, 1047, 1568], 0.21, 0, 0.55); mar(d, 0.42, 523, 0.3, 1.5); });      // 새 하루
  def("stamp", { gap: 0.2, len: 0.5, db: -14 }, function (d) { ring(d, 0, 310, 0.03, 1, 0.75); ring(d, 0, 545, 0.026, 0.9, 0.85); ring(d, 0, 1180, 0.012, 0.5); hiss(d, 0, 0.06, "lp", [3200, 700], 0.7, function (k) { return 1.2 * (1 - k); }); tick(d, 0, 0.002, 0.5); [0.08, 0.125].forEach(function (t, i) { ring(d, t, 1650, 0.008, 0.16 / (i + 1)); }); });      // 도장 쾅
  def("book", { gap: 0.2, len: 0.32, db: -20 }, function (d) { ring(d, 0, 400, 0.025, 0.8, 0.8); ring(d, 0, 730, 0.014, 0.5); hiss(d, 0, 0.09, "bp", [1800, 700], 0.7, function (k) { return 0.7 * (1 - k); }); });      // 두꺼운 장부 덮기
  // ── 정거장
  def("whoosh", { n: 2, gap: 0.15, len: 0.26, db: -29, lo: 1 }, function (d, v) { hiss(d, 0, 0.25, "bp", v ? [700, 1900] : [900, 2400], 1.1, function (k) { return Math.pow(Math.sin(Math.pow(k, 0.7) * Math.PI), 1.5); }); });
  /* 떠나는 배: 낮 정거장의 배가 1.5초에 걸쳐 점점 빨라지며 멀어져요 (js/room.js FLY, 자리 = 시간의 제곱). 0~0.35초 시동, 0.3~0.9초 떠오르기, 0.9~1.5초 확 빨라지기, 그 뒤는 멀어지는 꼬리.
     화면을 먼저 떠나면 js/scenes/day.js 의 leave 가 GB.sfx.cut 으로 끊어요 */
  def("ship_go", { n: 1, gap: 0.8, len: 2.7, db: -16.5 }, function (d) {
    var a = K.sway(24), b = K.sway(9); K.metal(d, 0, [920, 1730, 2900], 0.02, 0.45); ring(d, 0, 330, 0.03, 0.7, 0.8);
    [0.07, 0.17, 0.25].forEach(function (t, i) { hiss(d, t, 0.13, "bp", [520 + i * 90, 900 + i * 160], 0.8, function (k) { return (0.45 + i * 0.15) * Math.sin(Math.PI * Math.pow(k, 0.5)); }); });      // 푸, 푸, 푸앙
    hiss(d, 0.3, 2.35, "bp", [560, 1250, 2700, 1500, 800], 0.55, function (k) { var t = 0.3 + k * 2.35, g = t < 1.35 ? 0.35 + 0.65 * Math.pow((t - 0.3) / 1.05, 1.4) : Math.exp(-(t - 1.35) * 2.3); return Math.min(1, k * 12) * g * (0.78 + 0.22 * a(t)) * (1 - k * k * 0.3); });
    osc(d, 0.28, 2.3, K.line(130, 175, 290, 520, 400, 330), function (k) { var t = 0.28 + k * 2.3; return Math.min(1, k * 8) * (t < 1.3 ? 0.5 + 0.5 * (t - 0.28) : Math.exp(-(t - 1.3) * 2.2)) * (0.9 + 0.1 * b(t)); }, [0.09, 0.12, 0.12, 0.09, 0.06, 0.04, 0.03]);
    K.spark(d, 1.35, 0.9, 7, 0.028);
  });
  // '원정 출발'을 누른 순간: 부웅 날아가서(가장 셀 때 0.45초) 맵 옆에 내려앉아요(1.55초 쿵, 치익). 맵에는 배가 옆에 서 있어요. 화면은 0.2초 뒤에 넘어가요
  def("ship_fly", { gap: 1, len: 2.3, db: -16.5 }, function (d) {
    var a = K.sway(20), pass = function (t) { return t < 0.45 ? Math.pow(t / 0.45, 1.6) : t < 1.56 ? 0.34 + 0.66 / (1 + Math.pow((t - 0.45) * 3.6, 2)) : 0; };
    hiss(d, 0, 1.6, "bp", [1100, 2900, 1500, 900, 620], 0.55, function (k) { var t = k * 1.6; return pass(t) * (0.8 + 0.2 * a(t)) * Math.min(1, (1 - k) * 12); });
    osc(d, 0, 1.75, function (k) { var t = k * 1.75; return 395 - 130 / (1 + Math.exp(-(t - 0.47) * 13)) - 110 * Math.max(0, t - 0.8); }, function (k) { var t = k * 1.75; return (t < 1.5 ? pass(t) : 0.34 * (1.75 - t) * 4) * Math.min(1, (1 - k) * 6); }, [0.08, 0.12, 0.11, 0.08, 0.06, 0.04]);
    ring(d, 1.55, 340, 0.045, 1.3, 0.85); K.metal(d, 1.55, [760, 1310, 2240], 0.03, 0.7); ring(d, 1.68, 420, 0.025, 0.5, 0.85);
    hiss(d, 1.62, 0.6, "hp", [3000, 4500], 0.6, function (k) { return 0.4 * Math.pow(1 - k, 1.6); });
  });
  def("ship_land", { gap: 0.8, len: 1.4, db: -18.5 }, function (d) { hiss(d, 0, 1, "bp", [2100, 480], 0.6, function (k) { return Math.min(1, k * 6) * (1 - k * 0.6) * (k > 0.93 ? (1 - k) * 14 : 1) * 0.7; }); osc(d, 0, 0.95, line(420, 220, 150), hump(0.1, 0.8), [0.08, 0.1, 0.08, 0.05]); ring(d, 0.97, 340, 0.045, 0.9, 0.85); K.metal(d, 0.97, [760, 1310, 2240], 0.03, 0.5); hiss(d, 1.03, 0.35, "hp", [3000, 4500], 0.6, function (k) { return 0.35 * Math.pow(1 - k, 1.5); }); });      // 슈우, 쿵
  def("boxes", { gap: 0.4, len: 1.9, db: -20 }, function (d) { for (var i = 0; i < 9; i++) { var t = 0.05 + i * 0.2 + rr(0, 0.05); ring(d, t, rl(420, 700), 0.02, 0.6, 0.85); ring(d, t, rl(900, 1500), 0.01, 0.35); tick(d, t, 0.003, 0.25); } });      // 이삿짐
  def("heart", { gap: 0.5, len: 0.8, db: -20.5 }, function (d) { tune(d, kal, [880, 1109, 1319], 0.1, 0, 0.55); glo(d, 0.3, 2217, 0.2, 1.2); });      // 단골이 왔어요
  K.done("ui");
})();
