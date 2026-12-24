/* 다 됐어요 벨 (사용자가 정함) — 마지막 소스 작업이나 플레이팅 때 화면 위에서 스르륵 나와요. 누르면 땡! 하고 거기까지 한 만큼 매겨서 끝나요
   - 나오는 때: 무늬 소스(차례가 중간이어도) · 서빙 바로 앞 동작 · 서빙. 만두와 대왕게의 소스는 뒤에 담기가 남아서 벨은 소스만 끝내요
   - 동작은 m.bell = function () { 끝내기 } 를 둬요. 아직 못 끝내면 까닭(글자)을 돌려줘요 (빈 접시를 내보내지 않게)
   - 마지막 동작에서 누르면 st.rung: 서빙도 저절로. 자리는 조리대의 왼쪽 위, 화구와 접시 사이 빈 데(할 일 줄 바로 아래). 위쪽 주문표, 오른쪽 부탁 쪽지와 고명 그릇, 폰 모서리의 카메라 구멍을 피해요 */
GB.cookBell = (function () {
  var K = GB.cookKit, U = GB.sart, box = null;
  function mode(st) {      // "" 안 나옴 · "part" 이 동작만 끝 · "all" 요리 끝
    if (!st || st.brew || st.finished || st.dead || st.rung) return ""; var m = st.X.m, s = st.steps[st.i + 1]; if (!m || !m.bell || m.gate || m.bellOn && !m.bellOn()) return "";
    return m.kind === "serve" || s && s.kind === "serve" ? "all" : m.kind === "sauce" ? "part" : "";
  }
  function state(st) { return st.bell || (st.bell = { k: 0, hit: 0, no: 0, md: "", say: "" }); }
  function tick(st, dt) {
    var b = state(st), md = mode(st), on = !!md && !(st.X.m.done && md === "part"); if (st.X.m && st.X.m.done && st.gap > 0 && !st.rung && b.md === "all") on = true;      // 담기 → 서빙 사이에는 그대로 있어요
    if (md) { b.md = md; b.say = md === "part" ? "소스 끝!" : "완성!"; } if (on && !b.on) { b.on = 1; GB.sfx.play("whoosh", 0.35); } if (!on) b.on = 0; if (!on && b.hit > 0.5) on = true;      // 울리는 동안은 보이게
    b.k = on ? Math.min(1, b.k + dt * 2.2) : Math.max(0, b.k - dt * 2.6); b.hit = Math.max(0, b.hit - dt * 2); b.no = Math.max(0, b.no - dt * 2.4);
  }
  function hitAt(x, y) { return box && Math.abs(x - box.x) < Math.max(34, box.w / 2 + 6) && y > box.y - box.h / 2 - 8 && y < box.y + box.h / 2 + 26; }
  function press(st, x, y) {      // 벨을 눌렀으면 true
    var b = st.bell; if (!b || b.k < 0.6 || !hitAt(x, y)) return false; if (b.hit > 0.4 || !mode(st) || st.X.m.done) return true;
    var md = mode(st), why = st.X.m.bell(); if (typeof why === "string") { b.no = 1; GB.sfx.play("tap"); K.buzz(10); GB.ui.toast(why, 1500); return true; }
    b.hit = 1; GB.sfx.play("deskbell"); K.buzz(22); if (md === "all") st.rung = true; return true;
  }
  // 화면 좌표. x 단계 별의 왼쪽 끝, y 할 일 줄의 아래 끝, y2 단계 별의 아래 끝
  function draw(c, st, x, y, y2, fs, t) {
    var b = st.bell; box = null; if (!b || b.k <= 0) return; var h = K.clamp(K.k * 200, 76, 128), w = h * 1.1, q = b.k, e = 1 + 2.2 * Math.pow(q - 1, 3) + 1.2 * Math.pow(q - 1, 2), n = Math.sin(t * 60) * (b.hit > 0 ? b.hit * 4 : b.no * 6);
    var bx = K.toView(K.gx - K.cw / 2, 0).x + 12 + w / 2, by = (bx + w / 2 > x ? y2 : y) + h * 0.5, yy = by - (1 - e) * (by + h), dn = b.hit > 0.8, f = Math.max(15, fs * 0.8); box = { x: bx, y: yy, w: w, h: h };
    c.save(); c.translate(bx + n, yy); if (b.hit > 0) { c.save(); c.globalAlpha = b.hit; c.strokeStyle = "#ffe08a"; c.lineWidth = 4; c.lineCap = "round"; for (var i = 0; i < 9; i++) { var a = -Math.PI * (0.02 + 0.96 * i / 8), r = h * (0.58 + 0.22 * (1 - b.hit)); c.beginPath(); c.moveTo(Math.cos(a) * r, Math.sin(a) * r); c.lineTo(Math.cos(a) * (r + h * 0.16), Math.sin(a) * (r + h * 0.16)); c.stroke(); } c.restore(); }
    U.ell(c, 5, h * 0.36, w * 0.45, h * 0.16, "rgba(60,26,10,.28)"); var s = h / 200 * (1 + (b.hit > 0 ? 0 : 0.025 * Math.sin(t * 4))); c.scale(s, s); GB.cookArt.put(c, dn ? "ck_desk_bell_down" : "ck_desk_bell", 0, 0); c.restore();
    if (st.X.m && st.X.m.auto > 0 && !st.X.m.done) { c.save(); c.beginPath(); c.arc(bx, yy, w * 0.56, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, st.X.m.auto)); c.lineWidth = 5; c.strokeStyle = "#7fe08a"; c.lineCap = "round"; c.stroke(); c.restore(); }      // 양이 딱 맞으면 저절로 끝나기까지
    c.save(); c.font = GB.font(f, 400, true); var tw = c.measureText(b.say).width + f * 1.3; c.restore(); U.box(c, bx - tw / 2, yy + h * 0.36, tw, f * 1.55, f * 0.77, "rgba(51,37,74,.94)", 2.2, "#fff"); K.text(c, b.say, bx, yy + h * 0.36 + f * 0.8, f, "#fff", 1, true);
  }
  return { mode: mode, tick: tick, press: press, draw: draw, on: function (st) { return !!st && !!st.bell && st.bell.k > 0.1; }, _box: function () { return box; } };
})();
