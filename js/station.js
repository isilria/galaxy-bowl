/* 정거장 배치도 (낮 화면) — 갈 곳 일곱과 가게 자리 셋 + 사이사이 생활 공간, 복도, 주민들
   GB.station.WORLD.wide : 배치. 좌표는 배치도 안의 칸(px). 쓸 때는 GB.station.world() (지금 우리 가게 자리가 go.home 으로 들어와요)
     shops = 가게 자리 셋 [없음, 첫, 두 번째, 큰]. 지금 우리 가게 / 임대 / 우리가 나간 뒤 들어온 가게로 그려요
     go    = 갈 수 있는 곳 (tools 조리도구 가게 / home 우리 가게 / market 시장 / potion 물약 공방 / dock 도킹 스테이션 / hire 고용 게시판(휴게실) / gear 장비 공방(창고))
     rooms = 구경만 하는 곳 (이름표 없음), halls = 복도, doors = 문 [가운데x, 벽y, 너비]
     folk  = 주민 [x, y, 생김새, 걷는 폭(없으면 14)], boss = 지점장, panels = 태양 전지판
   방 그림 파일: room_shop1·2·3(_empty 임대, _next 다음 가게), room_tools, room_market, room_potion, room_dock_right, obj_ship,
     구경하는 방은 room_garden 처럼 room_<이름>. 없으면 코드로 그려요 */
GB.station = (function () {
  var S = GB.sart, INK = S.INK, box = S.box, ell = S.ell, line = S.line;
  function wall(c, r, wh, w, f, seam) { c.fillStyle=w;c.fillRect(r.x,r.y,r.w,wh);c.fillStyle='rgba(255,255,255,.14)';c.fillRect(r.x,r.y,r.w,wh*.18);c.fillStyle=f;c.fillRect(r.x,r.y+wh,r.w,r.h-wh);for(let X=r.x+16;X<r.x+r.w;X+=24)line(c,[[X,r.y+wh],[X,r.y+r.h]],1,seam||'rgba(60,40,30,.18)');for(let Y=r.y+wh+18;Y<r.y+r.h;Y+=20)line(c,[[r.x,Y],[r.x+r.w,Y]],1,seam||'rgba(60,40,30,.18)');line(c,[[r.x,r.y+wh],[r.x+r.w,r.y+wh]],2.2)};
  function W(r) { return Math.min(46, r.h * 0.32); }

  // 구경하는 방 그림
  const FILL = {
    quarters(c,r,t){const h=W(r);wall(c,r,h,'#9fb4cf','#b9a58c');const n=Math.max(1,Math.floor(r.w/62));for(let i=0;i<n;i++){const x=r.x+r.w*(i+.5)/n-25,y=r.y+h-14;box(c,x,y,50,r.h>130?58:46,5,'#a8774a',2);box(c,x+3,y+3,44,14,4,'#fff8ea',1.6);box(c,x+3,y+18,44,r.h>130?36:24,4,['#e9724c','#5fa8a0','#ffcf5a','#7b86e8'][i%4],1.8)}if(r.h>140){box(c,r.x+10,r.y+r.h-42,30,30,3,'#8b5a38',2);line(c,[[r.x+13,r.y+r.h-27],[r.x+37,r.y+r.h-27]],1.6);S.prop.plant(c,r.x+r.w-20,r.y+r.h-10,34)}S.porthole(c,r.x+r.w*.5,r.y+h*.42,h*.26,t)},
    garden(c,r,t){const h=W(r);wall(c,r,h,'#bfe0c0','#9a7a58');S.glow(c,r.x+r.w/2,r.y+r.h*.5,r.w*.7,'255,170,240',.22);line(c,[[r.x+8,r.y+10],[r.x+r.w-8,r.y+10]],5,'#e8b8ff');for(let y=r.y+h+16,k=0;y<r.y+r.h-6;y+=34,k++){box(c,r.x+10,y-4,r.w-20,16,4,'#7d5236',2);for(let x=r.x+20;x<r.x+r.w-14;x+=17){const q=Math.sin(t+x)*1.5;ell(c,x+q,y-12,8,9,k%2?'#6fae6b':'#57965b',1.8);if((x+k*5|0)%3==0)ell(c,x+q+2,y-10,3.4,3.4,k%2?'#ff7a5c':'#ffcf5a',1.2)}}},
    bath(c,r,t){const h=W(r);wall(c,r,h,'#a9dbe6','#d9eef2','rgba(60,110,130,.25)');const n=Math.max(1,Math.floor(r.w/40));for(let i=0;i<n;i++){const x=r.x+r.w*(i+.5)/n,y=r.y+h+16;box(c,x-9,y-24,18,14,3,'#fff',1.8);ell(c,x,y-4,11,8,'#fff',1.8);ell(c,x,y-5,6.5,4.5,'#bfe3f2',1.4)}if(r.h>100){box(c,r.x+10,r.y+r.h-36,r.w-20,20,5,'#eef6f8',2);ell(c,r.x+r.w/2,r.y+r.h-29,12,4.5,'#9fd0e0',1.6)}},
    tea(c,r,t){const h=W(r);wall(c,r,h,'#d9b48f','#b98a62');box(c,r.x+8,r.y+h-16,r.w-16,24,4,'#7d5236',2);box(c,r.x+6,r.y+h-22,r.w-12,10,4,'#f0c48a',2);ell(c,r.x+r.w*.35,r.y+h-26,9,8,'#6fa39b',1.8);line(c,[[r.x+r.w*.35+8,r.y+h-27],[r.x+r.w*.35+15,r.y+h-32]],3);S.steam(c,r.x+r.w*.35,r.y+h-34,16,t);ell(c,r.x+r.w*.65,r.y+h-24,5,4,'#fff',1.5);S.prop.table(c,r.x+r.w*.5,r.y+r.h-24,36);S.prop.stool(c,r.x+r.w*.5-28,r.y+r.h-18,20);S.prop.stool(c,r.x+r.w*.5+28,r.y+r.h-18,20)},
    medic(c,r,t){const h=W(r);wall(c,r,h,'#d7efe6','#e9efe8');const x=r.x+r.w/2,y=r.y+h*.45;c.beginPath();c.moveTo(x,y+9);c.bezierCurveTo(x-20,y-5,x-8,y-15,x,y-5);c.bezierCurveTo(x+8,y-15,x+20,y-5,x,y+9);c.fillStyle='#ff8fa3';c.fill();c.lineWidth=2;c.strokeStyle=INK;c.stroke();const bw=Math.min(56,r.w-18);box(c,x-bw/2,r.y+h+10,bw,26,5,'#fff',2);box(c,x-bw/2,r.y+h+10,14,26,5,'#bfe3f2',1.8);box(c,x-bw/2+18,r.y+h+13,bw-20,20,4,'#9fd8c4',1.6);if(r.h>120){box(c,r.x+10,r.y+r.h-36,24,26,3,'#fff8ea',2);ell(c,r.x+22,r.y+r.h-38,4,6,'#ff8fa3',1.4)}},
    cargo(c,r,t){wall(c,r,W(r)*.6,'#8a97a8','#a9a294');const n=Math.floor(r.w/36);for(let k=0;k<Math.max(1,Math.floor(r.h/52));k++)for(let i=0;i<n;i++)if((i*3+k*2)%5!=3)S.prop.crate(c,r.x+20+i*(r.w-34)/Math.max(1,n-1)*.98,r.y+r.h-10-k*42,30,['#cf9c62','#b98a5a','#7fa3a0','#d9825f'][(i+k)%4])},
    lounge(c,r,t){const h=r.h*.44;c.save();c.beginPath();c.rect(r.x,r.y,r.w,r.h);c.clip();wall(c,r,h,'#6b5a7d','#b58a8a');box(c,r.x+8,r.y+7,r.w-16,h-15,14,'#8a5b38',2);c.save();S.box(c,r.x+13,r.y+12,r.w-26,h-25,10,'#121a45',2);c.clip();S.space(c,r.x+10,r.y+8,r.w-20,h-14,t);ell(c,r.x+r.w*.72,r.y+h*.62,17,17,'#f2a878',2);c.restore();c.restore();const y=r.y+r.h-14;[[.28,'#7b86e8'],[.72,'#e9a06a']].forEach(q=>{const x=r.x+r.w*q[0];box(c,x-24,y-34,48,22,7,q[1],2);box(c,x-27,y-20,54,18,6,q[1],2)})},
    control(c,r,t){const h=W(r);wall(c,r,h,'#3f4a6b','#6b7690','rgba(20,25,50,.3)');const n=Math.max(2,Math.floor(r.w/34));for(let i=0;i<n;i++){const x=r.x+r.w*(i+.5)/n;box(c,x-13,r.y+6,26,h-14,4,['#7fe0c8','#8fd9ff','#ffcf5a'][i%3],2);line(c,[[x-8,r.y+h-16],[x-2,r.y+h-24+Math.sin(t*3+i)*3],[x+3,r.y+h-18],[x+8,r.y+h-26]],2,'#1d2333')}box(c,r.x+10,r.y+h+8,r.w-20,18,5,'#aeb9c6',2);for(let x=r.x+18;x<r.x+r.w-14;x+=10)ell(c,x,r.y+h+16,2.6,2.6,['#ff7a5c','#8be8a8','#ffe08a'][(x|0)%3],1);[.32,.68].forEach(q=>{const x=r.x+r.w*q,y=r.y+r.h-12;if(r.h>105){box(c,x-10,y-28,20,18,5,'#e9724c',2);ell(c,x,y-7,11,5,'#5b6478',1.8)}})},
    engine(c,r,t){wall(c,r,W(r)*.7,'#5d5566','#6f6a78','rgba(20,15,30,.3)');const x=r.x+r.w/2,y=r.y+r.h*.56,q=Math.min(r.w*.3,r.h*.27);[-1,1].forEach(d=>{line(c,[[x+d*r.w*.4,r.y],[x+d*r.w*.4,y],[x,y]],13,INK);line(c,[[x+d*r.w*.4,r.y],[x+d*r.w*.4,y],[x,y]],8,d<0?'#c07a4a':'#6fa39b')});S.glow(c,x,y,q*2.4,'110,220,255',.5);ell(c,x,y,q*1.15,q*1.15,'#aeb9c6',2.4);ell(c,x,y,q*.85,q*.85,'#17304f',2);const a=.75+.25*Math.sin(t*3);ell(c,x,y,q*.6*a,q*.6*a,'#8ff0ff');ell(c,x,y,q*.3,q*.3,'#fff');box(c,r.x+8,r.y+r.h-14,r.w-16,8,2,'#ffcf5a',1.6);for(let X=r.x+14;X<r.x+r.w-14;X+=16)line(c,[[X,r.y+r.h-7],[X+6,r.y+r.h-13]],4,'#3a3340')},
    miner(c,r,t){const h=W(r);wall(c,r,h,'#b9a07a','#9c8468');S.prop.drum(c,r.x+20,r.y+h+20,30,'#a86c42');S.prop.drum(c,r.x+44,r.y+h+22,30,'#c98f55');line(c,[[r.x+r.w-40,r.y+h-6],[r.x+r.w-16,r.y+8]],4,'#8b5a38');c.beginPath();c.arc(r.x+r.w-22,r.y+16,15,Math.PI*1.1,Math.PI*1.75);c.lineWidth=5;c.strokeStyle='#6d7a88';c.stroke();S.prop.table(c,r.x+r.w*.62,r.y+r.h-16,40);S.prop.stool(c,r.x+r.w*.62-32,r.y+r.h-10,20);S.prop.stool(c,r.x+r.w*.62+32,r.y+r.h-10,20)}};
  // 옮겨 갈 가게들: 빈 가게(임대), 우리가 나간 자리에 들어온 가게. 그림이 오면 그림으로
  FILL.tools = function (c, r) {
    var h = r.h * 0.5, x = r.x, w = r.w, i; wall(c, r, h, "#8fb3ae", "#b98a62");
    line(c, [[x + 12, r.y + 20], [x + w - 12, r.y + 20]], 5, "#6b4430");
    for (i = 0; i < 6; i++) { var X = x + 24 + i * (w - 48) / 5, big = i % 2 ? 9 : 12; line(c, [[X, r.y + 20], [X, r.y + 38]], 2.4, "#5b6478"); ell(c, X, r.y + 40 + big, big, big, ["#c98f55", "#8e99ab", "#d9583f"][i % 3], 2); ell(c, X, r.y + 40 + big, big * 0.62, big * 0.62, "rgba(255,255,255,.28)"); }
    box(c, x + 12, r.y + h - 30, 46, 52, 5, "#aeb9c6", 2.4); [0, 1].forEach(function (j) { box(c, x + 18, r.y + h - 6 + j * 13, 34, 9, 2, "#2c3350", 1.6); ell(c, x + 26 + j * 18, r.y + h - 32, 8, 3.4, "#ff9f3d", 1.6); });
    box(c, x + w - 62, r.y + h - 46, 48, 68, 6, "#c9674a", 2.4); [0, 1, 2].forEach(function (j) { box(c, x + w - 56, r.y + h - 40 + j * 20, 36, 15, 4, "#3a2230", 1.8); ell(c, x + w - 38, r.y + h - 29 + j * 20, 10, 3, "#ffb347"); });
    box(c, x + 66, r.y + h + 6, w - 136, 20, 4, "#8b5a38", 2.4); [0.25, 0.55, 0.82].forEach(function (q, j) { box(c, x + 66 + (w - 136) * q - 7, r.y + h - 8, 14, 14, 3, ["#5fa8a0", "#ffcf5a", "#d9583f"][j], 2); });
  };
  FILL.candy = function (c, r) {
    var h = r.h * 0.52, i, j; wall(c, r, h, "#f3b9c9", "#d9a27c");
    for (j = 0; j < 2; j++) { var y = r.y + 34 + j * 30; line(c, [[r.x + 10, y], [r.x + r.w - 10, y]], 4, "#8b5a38"); for (i = 0; i < 6; i++) { var x = r.x + 22 + i * (r.w - 44) / 5; box(c, x - 8, y - 18, 16, 17, 4, "rgba(255,255,255,.75)", 1.8); ell(c, x - 2, y - 7, 4.5, 4.5, ["#ff7a5c", "#7b86e8", "#ffcf5a", "#6fae6b"][(i + j) % 4], 1.2); ell(c, x + 3, y - 11, 4, 4, ["#ffcf5a", "#ff8fa3", "#8fd9ff"][(i + j) % 3], 1.2); } }
    box(c, r.x + 16, r.y + h + 4, r.w - 32, 22, 5, "#fff1d8", 2.2); for (i = 0; i < 5; i++) { var q = r.x + 32 + i * (r.w - 64) / 4; line(c, [[q, r.y + h + 4], [q, r.y + h - 8]], 2, "#fff"); ell(c, q, r.y + h - 13, 7, 7, ["#ff8fa3", "#8be8a8", "#ffcf5a"][i % 3], 1.8); ell(c, q, r.y + h - 13, 3, 3, "#fff"); }
  };
  FILL.books = function (c, r) {
    var h = r.h * 0.56, i, j, n = Math.floor((r.w - 32) / 9); wall(c, r, h, "#7d6a58", "#a07850");
    for (j = 0; j < 3; j++) { var y = r.y + 34 + j * 34; box(c, r.x + 10, y - 26, r.w - 20, 28, 2, "#4d3426", 2); for (i = 0; i < n; i++) { var b = 15 + (i * 7 + j * 5) % 8; if ((i + j * 3) % 11 !== 6) box(c, r.x + 15 + i * 9, y - b, 7.5, b, 1, ["#c9674a", "#5fa8a0", "#e2b45c", "#7b86e8", "#8a9a5b", "#efe0c0"][(i * 5 + j * 2) % 6], 1.1); } }
    var x = r.x + r.w * 0.5; box(c, x - 36, r.y + h + 14, 72, 14, 4, "#c98f55", 2.2); [0, 1, 2].forEach(function (k) { box(c, x - 26 + k * 2, r.y + h + 7 - k * 6, 24, 6, 1.5, ["#c9674a", "#efe0c0", "#5fa8a0"][k], 1.4); }); ell(c, x + 20, r.y + h - 2, 9, 7, "#ffe08a", 1.8); line(c, [[x + 20, r.y + h + 4], [x + 20, r.y + h + 14]], 2.6, "#5b4634");
  };
  FILL.empty = function (c, r) {
    var h = r.h * 0.44, n = Math.max(1, Math.round(r.w / 100)), i; wall(c, r, h, "#8d8ba0", "#8f8478");
    for (i = 0; i < n; i++) { var x = r.x + r.w * (i + 0.5) / n; S.porthole(c, x, r.y + h * 0.5, h * 0.2, 0); }
    for (i = 0; i < n; i++) { x = r.x + r.w * (i + 0.5) / n; var y = r.y + h + 40; c.beginPath(); c.moveTo(x - 28, y); c.lineTo(x - 24, y - 26); c.quadraticCurveTo(x, y - 36, x + 24, y - 26); c.lineTo(x + 28, y); c.quadraticCurveTo(x + 18, y - 5, x + 10, y); c.quadraticCurveTo(x, y - 6, x - 10, y); c.quadraticCurveTo(x - 18, y - 5, x - 28, y); c.fillStyle = "#e4dfe6"; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(); }
    S.prop.crate(c, r.x + 24, r.y + r.h - 14, 28); S.prop.crate(c, r.x + r.w - 24, r.y + r.h - 14, 28, "#b98a5a");
    c.fillStyle = "rgba(30,26,60,.34)"; c.fillRect(r.x, r.y, r.w, r.h);
  };
  // 이 자리에 지금 누가 있나: "mine" 우리 가게 / "lease" 임대 / "next" 우리가 나간 뒤 들어온 가게
  function shopMode(n) { var me = GB.shops.get().n; return n === me ? "mine" : n > me ? "lease" : "next"; }
  function shopArt(n) { return "room_shop" + n + { mine: "", lease: "_empty", next: "_next" }[shopMode(n)]; }
  function paintShop(c, r, n) {
    var m = shopMode(n), im = GB.assets.load(shopArt(n));
    c.save(); rr(c, r, 0, 10); c.clip();
    if (im.ok) S.cover(c, im.img, r.x, r.y, r.w, r.h); else if (m === "mine") S.room(c, "home", r, 1.3); else FILL[m === "lease" ? "empty" : n === 1 ? "candy" : "books"](c, r, 1.3);
    c.restore();
    if (m !== "lease") return;                       // 임대 간판과 이사 비용
    var x = r.x + r.w / 2, y = r.y + 16, w = Math.min(124, r.w * 0.6);
    line(c, [[x - w * 0.32, r.y], [x - w * 0.32, y + 4]], 3, "#6b4430"); line(c, [[x + w * 0.32, r.y], [x + w * 0.32, y + 4]], 3, "#6b4430");
    box(c, x - w / 2, y, w, 56, 7, "#fff8ea", 3.4, "#8a3420"); c.textAlign = "center"; c.textBaseline = "middle";
    c.font = GB.font(25, 400, true); c.fillStyle = "#c23f28"; c.fillText("임대", x, y + 19); c.font = GB.font(16, 700); c.fillStyle = "#3a2010"; c.fillText("이사 " + GB.ui.won(GB.shops.LIST[n].move), x, y + 42);
  }
  // 지금 배치도: go.home 은 늘 지금 우리 가게 자리
  function world() { var w = WORLD.wide, me = GB.shops.get().n; w.go.home = w.shops[me]; w.boss = [w.go.home.x + w.go.home.w / 2 + 34, 268]; return w; }
  function R(k, x, y, x2, y2, o) { return Object.assign({ k: k, x: x, y: y, w: x2 - x, h: y2 - y }, o); }
  var WORLD = {
wide:{w:1500,h:512,halls: [R(0,26,226,1474,276),R(0,790,60,832,480)],
 go:{tools:R('tools',162,20,334,221),market:R('market',578,20,762,221),potion:R('potion',928,26,1106,221),gear:R('cargo',442,281,552,440),hire:R('lounge',564,281,706,494),dock:R('dock',1172,281,1472,496,{open:'right'})},
 shops:[null,R('shop1',30,281,186,441),R('shop2',198,281,430,494),R('shop3',850,281,1150,494)],
 rooms: [R('quarters',30,52,150,221),R('garden',346,24,470,221),R('tea',482,58,566,221),R('medic',850,64,916,221),R('engine',1118,40,1240,221),R('bath',1252,64,1352,221),R('control',1364,44,1470,221),R('miner',718,281,778,420)],
 doors:[[90,223,24,0],[248,223,34,0],[408,223,24,0],[524,223,22,0],[670,223,34,0],[883,223,20,0],[1017,223,34,0],[1179,223,24,0],[1302,223,22,0],[1417,223,24,0],[108,278,34,0],[314,278,34,0],[497,278,24,0],[635,278,26,0],[748,278,20,0],[1000,278,38,0],[1322,278,34,0]],
 folk:[[70,268,'rock'],[200,262,''],[395,270,'glow'],[520,264,'d'],[600,270,'rock2'],[811,120,'b'],[811,400,'rock'],[716,266,'c'],[900,262,'glow2'],[1060,270,''],[1180,263,'glow'],[1262,270,'rock2'],[1420,266,'d']],
 panels:[[42,28,96,18],[486,32,76,20],[38,452,140,34],[446,452,100,36],[720,432,56,42],[1124,20,110,14],[1256,36,92,20],[1368,24,98,14]]}};
  var FOLK = { "": ["#ffdfc2", "#5fa8d9"], b: ["#ffe3cb", "#8be8a8"], c: ["#e8b98f", "#ffcf5a"], d: ["#ffdfc2", "#e08a63"], rock: ["#a9b3a6", "#8a5a3c", "rock"], rock2: ["#b9a99a", "#5fa8a0", "rock"], glow: ["#9ee6f2", "#7b86e8", "glow"], glow2: ["#c9b6ff", "#fff1d8", "glow"] };
  // 구경하는 방이던 곳에 생긴 갈 곳: 휴게실 벽의 게시판, 창고의 작업대
  var SIGN = {
    lounge: function (c, r) { var w = Math.min(84, r.w * 0.66), h = w * 0.62, x = r.x + r.w / 2 - w / 2, y = r.y + 10; box(c, x, y, w, h, 5, "#d9a96c", 3); [[0.08, 0.14, "#fffaf0"], [0.38, 0.1, "#ffe08a"], [0.68, 0.16, "#cfeff5"], [0.2, 0.56, "#ffd3c4"], [0.55, 0.54, "#fffaf0"]].forEach(function (q) { box(c, x + w * q[0], y + h * q[1], w * 0.23, h * 0.32, 2, q[2], 1.6); ell(c, x + w * (q[0] + 0.115), y + h * q[1] + 2, 2.4, 2.4, "#d9583f", 1); }); },
    cargo: function (c, r) { var w = Math.min(86, r.w * 0.8), x = r.x + r.w / 2 - w / 2, y = r.y + r.h * 0.46; box(c, x, r.y + 8, w, r.h * 0.26, 4, "#8b5a38", 2.4); ["gear_laser_sword", "gear_energy_shield", "gear_heat_pistol"].forEach(function (id, i) { GB.bart.gear(c, id, x + w * (0.2 + i * 0.3), r.y + 8 + r.h * 0.13, 25); }); box(c, x, y, w, 12, 3, "#e2a866", 2.4); box(c, x + 5, y + 12, w - 10, 20, 2, "#a86c42", 2.4); box(c, x + w * 0.58, y - 11, 22, 11, 2, "#6d7a88", 2); line(c, [[x + 14, y - 3], [x + 30, y - 13]], 4, "#8b5a38"); },
  };
  function rr(c, r, e, k) { GB.assets.roundRect(c, r.x - e, r.y - e, r.w + e * 2, r.h + e * 2, k); }

  // 움직이지 않는 그림 한 장 (미리 그려 두고 밀 때는 이걸 옮기기만 해요)
  function paint(c, w) {
    w.panels.forEach(function (p) {
      box(c, p[0], p[1], p[2], p[3], 3, "#3f63a8", 2); var v = p[3] > p[2], i;
      for (i = 14; i < (v ? p[3] : p[2]); i += 14) line(c, v ? [[p[0], p[1] + i], [p[0] + p[2], p[1] + i]] : [[p[0] + i, p[1]], [p[0] + i, p[1] + p[3]]], 1.2, "#9ec3f0");
      line(c, v ? [[p[0] + p[2] / 2, p[1]], [p[0] + p[2] / 2, p[1] + p[3]]] : [[p[0], p[1] + p[3] / 2], [p[0] + p[2], p[1] + p[3] / 2]], 1.2, "#9ec3f0");
    });
    var go = Object.keys(w.go).filter(function (k) { return k !== "home"; }).map(function (k) { return w.go[k]; }), lots = w.shops.slice(1), hull = w.rooms.concat(go, lots, w.halls);
    [[13, INK], [10.5, "#cfc3b0"]].forEach(function (q) { c.fillStyle = q[1]; hull.forEach(function (r) { rr(c, r, q[0], 9 + q[0]); c.fill(); }); });
    w.halls.forEach(function (q) { c.fillStyle = "#f0e0c0"; c.fillRect(q.x, q.y, q.w, q.h); });
    w.halls.forEach(function (q) {
      var v = q.h > q.w, n = v ? q.h : q.w, i;
      for (i = 14; i < n; i += 24) line(c, v ? [[q.x, q.y + i], [q.x + q.w, q.y + i]] : [[q.x + i, q.y], [q.x + i, q.y + q.h]], 1, "rgba(120,85,50,.22)");
      for (i = 12; i < n; i += 30) ell(c, v ? q.x + q.w / 2 : q.x + i, v ? q.y + i : q.y + q.h / 2, 4, 2.8, "#e9b05f", 1.2);
    });
    w.rooms.forEach(function (r) {
      var im = GB.assets.load(S.roomId(r.k, r));
      c.save(); rr(c, r, 0, 7); c.clip();
      if (im.ok) S.cover(c, im.img, r.x, r.y, r.w, r.h); else FILL[r.k](c, r, 1.3);
      c.fillStyle = "rgba(48,40,80,.2)"; c.fillRect(r.x, r.y, r.w, r.h); c.restore(); box(c, r.x, r.y, r.w, r.h, 7, null, 3);
    });
    go.forEach(function (r) {
      if (FILL[r.k]) { var im = GB.assets.load(S.roomId(r.k, r)); c.save(); rr(c, r, 0, 10); c.clip(); if (im.ok) S.cover(c, im.img, r.x, r.y, r.w, r.h); else FILL[r.k](c, r, 1.3); c.restore(); if (SIGN[r.k]) SIGN[r.k](c, r); } else S.room(c, r.k, r, 1.3);
      box(c, r.x, r.y, r.w, r.h, 10, null, 5, "#fff4dc");
    });
    lots.forEach(function (r, i) { paintShop(c, r, i + 1); box(c, r.x, r.y, r.w, r.h, 10, null, 5, shopMode(i + 1) === "mine" ? "#ffcf6e" : "#fff4dc"); });
    w.doors.forEach(function (d) { box(c, d[0] - d[2] / 2, d[1] - 6, d[2], 12, 4, "#ffd38a", 2.2); });
  }

  var cache = { key: "", cv: null, k: 1 };
  function imagesKey(w) { return GB.shops.get().n + w.rooms.concat(Object.keys(w.go).filter(function (k) { return k !== "home"; }).map(function (k) { return w.go[k]; })).map(function (r) { return S.roomId(r.k, r); }).concat(["room_home"], [1, 2, 3].map(shopArt)).map(function (id) { return GB.assets.load(id).ok ? 1 : 0; }).join(""); }
  function still(w, name, scale) {
    scale = Math.min(scale, 3600 / Math.max(w.w, w.h), Math.sqrt(9e6 / (w.w * w.h)));
    var key = name + scale.toFixed(2) + imagesKey(w);
    if (cache.key !== key) { var cv = document.createElement("canvas"); cv.width = Math.ceil(w.w * scale); cv.height = Math.ceil(w.h * scale); var c = cv.getContext("2d"); c.scale(scale, scale); paint(c, w); cache = { key: key, cv: cv, k: scale }; }
    return cache.cv;
  }

  // 움직이는 것: 추천 방 테두리, 주민, 지점장, 우주선 (fly 0~1 = 떠나는 중)
  function live(c, w, t, o) {
    if (o.hot) { var q = w.go[o.hot], a = 0.75 + 0.25 * Math.sin(t * 3); c.save(); c.globalAlpha = a * 0.4; rr(c, q, 7, 16); c.lineWidth = 9; c.strokeStyle = "#ffb347"; c.stroke(); c.globalAlpha = 1; rr(c, q, 0, 10); c.lineWidth = 8; c.strokeStyle = "#ff9f3d"; c.stroke(); c.restore(); }
    var eng = w.rooms.filter(function (r) { return r.k === "engine"; })[0];
    if (eng) S.glow(c, eng.x + eng.w / 2, eng.y + eng.h * 0.56, eng.w * 0.5, "150,235,255", 0.22 + 0.16 * Math.sin(t * 3));
    var ppl = w.folk.map(function (f, i) { var v = !w.halls.some(function (q) { return q.w > q.h && f[1] > q.y && f[1] <= q.y + q.h; }), d = Math.sin(t * 0.45 + i * 1.9) * (f[3] == null ? 14 : f[3]); return { y: f[1] + (v ? d : 0), x: f[0] + (v ? 0 : d), f: FOLK[f[2]] }; });
    ppl.push({ x: w.boss[0], y: w.boss[1] + 4, boss: true });
    ppl.sort(function (a, b) { return a.y - b.y; }).forEach(function (p) { if (p.boss && GB.xmas && GB.xmas.on() && GB.spr.ready("owner", "s")) GB.spr.draw(c, "owner", "s", "i_se_happy", p.x, p.y, 60 * 0.58, { sy: 1 + 0.014 * Math.sin(t * 2.8) }); else if (p.boss) GB.bart.unit(c, { id: "chr_owner_stand", key: "owner" }, p.x, p.y, 60, t, { vx: 0, vy: 1, bare: true }); else S.folk(c, p.x, p.y, 38, p.f[0], p.f[1], t, p.f[2]); });
    var dk = w.go.dock, p = S.shipSpot(dk), f = o.fly || 0, e = f * f;
    if (GB.room && GB.room.shipWait()) return;
    if (GB.room && GB.room.ship(c, p.x, p.y, p.s, t, { f: f, open: dk.open })) return;      // 3D로 빚은 배. 아래는 그림이 없을 때
    if (f) S.glow(c, p.x + (dk.open === "right" ? e * 420 - 30 : 0), p.y - p.s * 0.1 - (dk.open === "right" ? e * 40 : e * 420) + 14, p.s * 0.6, "255,190,90", 0.7 * (1 - e));
    S.ship(c, p.x + (dk.open === "right" ? e * 420 : 0), p.y + p.s * 0.05 - (dk.open === "right" ? f * 26 : f * 20 + e * 420), p.s * (1 - e * 0.45), t, f > 0.05);
  }
  return { WORLD: WORLD, world: world, mode: shopMode, still: still, live: live };
})();
