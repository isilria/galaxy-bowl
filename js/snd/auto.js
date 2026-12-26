/* 저절로 나는 작은 소리: 단추, 풍선창, 알림 글 (0.8.17, 인계서 0-39)
   화면마다 일일이 부르지 않아도, 누른 단추가 다른 소리를 안 냈으면 여기서 하나 내요 (GB.sfx.soft).
   앞서는 차례: 톡 0 < 단추 1 < 닫기 2 < 열기 3 < 화면 넘기기 4 < 알림 5 < 안 돼요 6 */
GB.sndAuto = (function () {
  var up = 0, NO = /모자라|없어요|못 |막았|까지예요|까지만|아직|필요해요|맞지 않|쉬어야|한 번이에요|에 열려요|배워요|있어야|바빠요|지쳐서/;
  function now() { return performance.now(); }
  document.addEventListener("click", function (e) {
    var t = e.target, b = t && t.closest && t.closest("button,[role=button],.choice"); if (!b || b.closest(".snd-lab")) return; up = now();
    if (b.disabled) return;
    if (b.closest(".b-close")) GB.sfx.soft("close", 2);
    else if (b.closest(".seg,.stepper,.chips,.b2-map") || /list-item|who-row|party-card/.test(b.className)) GB.sfx.soft("tap", 0);
    else GB.sfx.soft("btn", 1);
  }, true);
  document.addEventListener("pointerup", function () { up = now(); }, true);
  // 화면에 들어갈 때 그 화면의 짧은 소리를 틈틈이 미리 빚어 둬요 (긴 것은 부를 때 바로 빚어도 돼요)
  var SET = { day: "ui", shop: "shop", battle2: "battle" }, did = {};
  function warm(scene) {
    if (scene === "hunt" || scene === "battle2") GB.sndCry.load(); if (GB.sndSpell) GB.sndSpell.load();      // 기합과 신음은 싸우러 갈 때만 받아요
    var g = SET[scene]; if (!g || did[g] || !GB.sfx.level("fx")) return; did[g] = 1;
    setTimeout(function () { var R = GB.sfx._debug().reg; GB.sfx.warm(GB.sndKit.sets[g].filter(function (k) { return !R[k].bed && R[k].len <= 0.6; })); }, 900);
  }
  // 막 눌러서 나온 '안 돼요' 글이면 툭, 그냥 뜬 알림이면 작은 방울
  return { warm: warm, toast: function (msg) { if (now() - up < 90 && NO.test(msg)) GB.sfx.soft("no", 6); else GB.sfx.soft("notice", 5); } };
})();
