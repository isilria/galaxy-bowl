/* 영업 화면 3D 방과 우리 우주선 (빚어서 2D처럼 찍은 그림)
   - 표는 js/room-data.js, 그림은 assets/spr/room_shell·room_furn·ship.webp (3d_test/source/pack_room.py 가 만들어요)
   - 1단위 = 바닥 칸 너비의 0.52배. 방 그림은 1단위 = 100px (사람 그림과 같은 비율), 우주선은 1단위 = 62px
   - 방 그림의 기준점은 가게 왼쪽 뒤 모서리, 가구는 바닥 칸 한가운데, 벽 조각은 칸 경계 한가운데
   - 그림이 끝내 안 오면 on()이 false가 되어 옛 자리 그림으로 돌아가요 */
GB.room = (function () {
  var D = GB.roomData || null, im = {};
  function img(id) {
    var r = im[id]; if (r) return r;
    r = im[id] = { ok: false, bad: false, el: new Image() };
    r.el.onload = function () { r.ok = true; if (GB.stage) GB.stage.requestDraw(); };
    r.el.onerror = function () { r.bad = true; if (GB.stage) GB.stage.requestDraw(); };
    r.el.src = GB.config.assetDir + "spr/" + id + ".webp?v=" + D.v; return r;
  }
  // 가게마다 방 그림 한 장. 두 번째 가게는 처음 만든 room_shell, 나머지는 표에 D.shells[n] = { x0, y1, u, w, h } 가 있으면 room_shell_n
  function SH(n) { n = n || GB.shops.get().n; return !D ? null : n === 2 ? Object.assign({ w: 4200, h: 2560, id: "room_shell" }, D.shell) : D.shells && D.shells[n] ? Object.assign({ id: "room_shell_" + n }, D.shells[n]) : null; }
  function shop(n) { var q = SH(n); return !!q && !(im[q.id] && im[q.id].bad); }      // 이 가게를 빚어 둔 그림이 있나
  // 방 그림이 가게 모서리에서 뻗은 길이 (바닥 칸 너비의 배수): 왼쪽, 위, 오른쪽, 아래
  function ext(n) { var q = SH(n), k = 0.52; return { l: -q.x0 * k, t: q.y1 * k, r: (q.w / q.u + q.x0) * k, b: (q.h / q.u - q.y1) * k }; }
  function bad() { var q = SH(); return ["room_furn"].concat(own() ? [own()] : [], q ? [q.id] : []).some(function (k) { return im[k] && im[k].bad; }); }
  function on() { return !!D && !bad(); }                                           // 3D 방을 쓰는 중 (오는 중일 때도)
  function ready() { var q = SH(); return on() && !!q && img(q.id).ok && img("room_furn").ok && (!own() || img(own()).ok); }   // 그릴 수 있음
  function pieces() { return !!D && img("room_furn").ok; }                            // 가구 조각만
  function load() { var q = SH(); if (D) { if (q) img(q.id); img("room_furn"); if (own()) img(own()); } }
  function put(ctx, id, m, x, y, k) { ctx.imageSmoothingQuality = "high"; ctx.drawImage(img(id).el, m[0], m[1], m[2], m[3], x + m[4] * k, y + m[5] * k, m[2] * k, m[3] * k); }
  function shell(ctx, o, k) { var q = SH(), e = img(q.id).el; ctx.imageSmoothingQuality = "high"; ctx.drawImage(e, o.x + q.x0 * 100 * k, o.y - q.y1 * 100 * k, e.width * 100 / q.u * k, e.height * 100 / q.u * k); }
  // 가게마다 생김새가 다른 가구: D.rooms[n]에 있으면 room_furn_n 에서, 없으면 함께 쓰는 room_furn 에서
  function own() { var n = GB.shops.get().n; return D && D.rooms && D.rooms[n] ? "room_furn_" + n : ""; }
  function has(id) { return !!D && (!!D.room[id] || !!own() && !!D.rooms[GB.shops.get().n][id]); }
  function piece(ctx, id, x, y, k) { var o = own(), m = o && D.rooms[GB.shops.get().n][id]; if (m) put(ctx, o, m, x, y, k); else if (D && D.room[id]) put(ctx, "room_furn", D.room[id], x, y, k); }
  // 간판 글: 오른쪽 아래로 흐르는 벽에 맞춰 눕혀요. x, y = 글 가운데, k = 1/100단위의 화면 크기
  function sign(ctx, text, x, y, k, size, maxW, color) {
    ctx.save(); ctx.transform(0.7071 * k, 0.3536 * k, 0, 0.866 * k, x, y); ctx.font = GB.font(size, 700, true); ctx.fillStyle = color || "#4a2c1c"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(text, 0, 2, maxW); ctx.restore();
  }

  /* 우주선. x, y = 배 한가운데 바로 아래 바닥, s = 내려앉은 배의 너비(px)
     o: f 0~1 떠나는 정도(0이면 날개를 접고 서 있음), open "right"(오른쪽 위로 나감) · "up"(위로 나감) */
  function shipReady() { return !!D && !!D.ship && !(im.ship && im.ship.bad) && img("ship").ok; }
  function shipWait() { return !!D && !!D.ship && !(im.ship && im.ship.bad) && !img("ship").ok; }
  function ship(ctx, x, y, s, t, o) {
    if (!shipReady()) return false;
    var f = o.f || 0, k = s / D.ship.land_se_0[2], n = "land_se_0", dx = 0, dy = 0, z = 1, up = 0, i = Math.floor((t || 0) * 14) % 2;
    if (f > 0) {
      var a = Math.min(1, f / 0.55), b = Math.max(0, (f - 0.55) / 0.45), e = b * b;       // a 제자리에서 떠오르며 돌기, b 밖으로 날아가기
      up = s * 0.30 * (1 - Math.pow(1 - a, 2)); z = 1 - 0.5 * e;
      n = b > 0 ? "thrust_" + (o.open === "up" ? "back" : "ne") : "rise_" + (a < 0.4 ? "se" : a < 0.7 ? "side" : a < 0.9 || o.open !== "up" ? "ne" : "back"); n += "_" + i;
      if (o.open === "up") dy = -e * 2.4 * s; else { dx = e * 3.4 * s; dy = -e * 1.5 * s; }
      if (b === 0) dx = (i ? 1 : -1) * s * 0.004;
    }
    // 바닥 그림자와 흩어지는 먼지
    ctx.save(); ctx.fillStyle = "rgba(20,12,20," + (0.36 * (1 - f * 0.9)).toFixed(3) + ")"; ctx.beginPath(); ctx.ellipse(x, y, s * 0.42 * (1 - f * 0.35), s * 0.17 * (1 - f * 0.35), 0, 0, 7); ctx.fill();
    if (f > 0.04 && f < 0.75) for (var q = 0; q < 12; q++) { var g = q / 12 * 6.283 + 0.3, r = s * (0.34 + f * 0.5), p = s * (0.045 + 0.02 * (q % 3)) * (1 + f); ctx.globalAlpha = 0.85 * (1 - f / 0.75); ctx.fillStyle = q % 2 ? "#e6e8f2" : "#cfd3e4"; ctx.beginPath(); ctx.ellipse(x + Math.cos(g) * r, y + Math.sin(g) * r * 0.42, p, p * 0.8, 0, 0, 7); ctx.fill(); }
    ctx.restore();
    put(ctx, "ship", D.ship[n], x + dx, y - up + dy, k * z); return true;
  }
  return { on: on, shop: shop, ext: ext, pieces: pieces, load: load, ready: ready, shell: shell, has: has, piece: piece, sign: sign, ship: ship, shipReady: shipReady, shipWait: shipWait, FLY: 1.5,
    pad: { l: 0, t: 0, r: 0, b: 0 } };      // 가게를 가리는 판이 화면 위에 떠 있으면 그 두께(px)를 넣어요. 방은 화면 끝까지 차고, 가게는 남은 자리 가운데로 와요
})();
