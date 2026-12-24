/* 가게 셋 — 크기, 구역, 가구, 자리, 벽, 들어가는 도구, 이사 비용과 임대료
   칸은 모두 '가게 안 칸'(왼쪽 뒤 모서리가 0,0, x는 오른쪽 아래, y는 왼쪽 아래). sx, sy = 거리 전체에서 가게 모서리 자리.
   가게 앞벽 바로 밖 줄이 y = rows, 사람이 지나다니는 길은 그 밖 두 번째~네 번째 줄(+1, +2, +3)이에요.
   모양을 바꾸면 3D 방 그림(assets/spr/room*)도 다시 찍어야 해요. 약속은 공유 폴더 galaxy-bowl/shops-spec.md */
GB.shops = (function () {
  var L = [null,
    { n: 1, name: "첫 가게", place: "구석 닷지", next: "별사탕 가게", cols: 8, rows: 6, sx: 7, sy: 3, world: { cols: 22, rows: 16 },
      move: 0, rent: 150, guests: -2, hire: false, cap: { cold: 0 }, door: 3, sign: 5,
      zone: ["KKKKKKSS", "KKKKKKSS", "KKKKKKHH", "HHHHHHHH", "HHHHHHHH", "HHHHHHHH"],
      furn: [["furn_oven", 0, 0], ["furn_burner", 1, 0], ["furn_prep_table", 2, 0], ["furn_sink", 3, 0], ["furn_lantern", 5, 0],
        ["furn_shelf", 6, 0], ["furn_fridge", 7, 0], ["furn_crate", 7, 1],
        ["furn_bar_counter", 0, 2], ["furn_bar_counter", 1, 2], ["furn_bar_counter", 2, 2], ["furn_bar_counter", 3, 2], ["furn_pass_counter", 4, 2], ["furn_menu_board", 7, 2],
        ["furn_table_round", 1, 5], ["furn_table_round", 5, 5], ["furn_plant", 7, 5]],
      bar: [0, 1, 2, 3], barY: 3,
      chairs: [[0, 5, 0, 4, "se"], [2, 5, 2, 4, "nw"], [4, 5, 4, 4, "se"], [6, 5, 6, 4, "nw"]],
      spot: { burner: [1, 1], oven: [0, 1], ownerIdle: [3, 1], passKitchen: [4, 1], passHall: [5, 3], serverIdle: [6, 3], doorIn: [3, 5], toilet: null },
      inner: [[6, 1, 6, 2, "inner"], [7, 1, 7, 2, "inner"]] },
    { n: 2, name: "두 번째 가게", place: "복도 식당", next: "헌책방", cols: 12, rows: 8, sx: 5, sy: 1, world: { cols: 22, rows: 16 },
      move: 1000, rent: 300, guests: -2, hire: true, cap: { cold: 0 }, door: 4, sign: 6,
      zone: ["KKKKKKKSSSSS", "KKKKKKKSSSSS", "KKKKKKKSSSSS", "HHHHHHHHHWWW", "HHHHHHHHHWWW", "HHHHHHHHHWWW", "HHHHHHHHHHHH", "HHHHHHHHHHHH"],
      furn: [["furn_oven", 0, 0], ["furn_burner", 1, 0], ["furn_prep_table", 2, 0], ["furn_sink", 3, 0], ["furn_dish_rack", 4, 0], ["furn_lantern", 6, 0],
        ["furn_bar_counter", 0, 2], ["furn_bar_counter", 1, 2], ["furn_bar_counter", 2, 2], ["furn_bar_counter", 3, 2], ["furn_bar_counter", 4, 2], ["furn_pass_counter", 5, 2],
        ["furn_table_round", 2, 6], ["furn_table_long", 6, 6], ["furn_menu_board", 8, 3], ["furn_plant", 0, 7], ["furn_plant", 11, 7],
        ["furn_shelf", 8, 0], ["furn_shelf", 9, 0], ["furn_fridge", 11, 0], ["furn_crate", 11, 2], ["furn_crate", 8, 2],
        ["furn_toilet", 10, 3], ["furn_toilet", 11, 3], ["furn_washbasin", 11, 5]],
      bar: [0, 1, 2, 3, 4, 5], barY: 3,
      chairs: [[1, 6, 1, 5, "se"], [3, 6, 3, 5, "nw"], [5, 6, 5, 5, "se"], [7, 6, 7, 5, "nw"], [6, 5, 6, 4, "sw"], [6, 7, 5, 7, "ne"]],
      spot: { burner: [1, 1], oven: [0, 1], ownerIdle: [3, 1], passKitchen: [5, 1], passHall: [6, 3], serverIdle: [7, 4], doorIn: [4, 7], toilet: [10, 4] },
      inner: [[6, 0, 7, 0, "inner"], [6, 2, 7, 2, "inner"], [8, 2, 8, 3, "inner"], [9, 2, 9, 3, "inner"], [10, 2, 10, 3, "inner"], [11, 2, 11, 3, "inner"],
        [8, 3, 9, 3, "glass"], [8, 5, 9, 5, "glass"], [9, 5, 9, 6, "glass"], [10, 5, 10, 6, "glass"], [11, 5, 11, 6, "glass"]] },
    { n: 3, name: "큰 가게", place: "광장 식당", next: "", cols: 15, rows: 9, sx: 4, sy: 1, world: { cols: 23, rows: 17 },
      move: 1800, rent: 500, guests: 4, pay: 1.25, hire: true, cap: { cold: 2 }, door: 5, sign: 8,
      zone: ["KKKKKKKKKKSSSSS", "KKKKKKKKKKSSSSS", "KKKKKKKKKKSSSSS", "HHHHHHHHHHHHWWW", "HHHHHHHHHHHHWWW", "HHHHHHHHHHHHWWW", "HHHHHHHHHHHHHHH", "HHHHHHHHHHHHHHH", "HHHHHHHHHHHHHHH"],
      furn: [["furn_oven", 0, 0], ["furn_burner", 1, 0], ["furn_cold", 2, 0], ["furn_prep_table", 3, 0], ["furn_prep_table", 4, 0], ["furn_sink", 5, 0], ["furn_dish_rack", 6, 0], ["furn_lantern", 8, 0],
        ["furn_bar_counter", 0, 2], ["furn_bar_counter", 1, 2], ["furn_bar_counter", 2, 2], ["furn_bar_counter", 3, 2], ["furn_bar_counter", 4, 2], ["furn_bar_counter", 5, 2], ["furn_bar_counter", 6, 2], ["furn_bar_counter", 7, 2], ["furn_pass_counter", 8, 2],
        ["furn_table_long", 2, 6], ["furn_table_long", 7, 6], ["furn_table_round", 11, 6], ["furn_table_round", 11, 8], ["furn_menu_board", 11, 3], ["furn_plant", 0, 8], ["furn_plant", 14, 8],
        ["furn_shelf", 11, 0], ["furn_shelf", 12, 0], ["furn_fridge", 13, 0], ["furn_fridge", 14, 0], ["furn_crate", 14, 2], ["furn_crate", 11, 2],
        ["furn_toilet", 13, 3], ["furn_toilet", 14, 3], ["furn_washbasin", 14, 5]],
      bar: [0, 1, 2, 3, 4, 5, 6, 7], barY: 3,
      chairs: [[1, 6, 1, 5, "se"], [3, 6, 3, 5, "nw"], [2, 5, 2, 4, "sw"], [2, 7, 3, 7, "ne"], [6, 6, 6, 5, "se"], [8, 6, 8, 5, "nw"], [7, 5, 7, 4, "sw"], [7, 7, 6, 7, "ne"],
        [10, 6, 10, 5, "se"], [12, 6, 12, 7, "nw"], [10, 8, 10, 7, "se"], [12, 8, 12, 7, "nw"]],
      spot: { burner: [1, 1], oven: [0, 1], cold: [2, 1], ownerIdle: [4, 1], passKitchen: [8, 1], passHall: [9, 3], serverIdle: [10, 4], doorIn: [5, 8], toilet: [13, 4] },
      inner: [[9, 0, 10, 0, "inner"], [9, 2, 10, 2, "inner"], [10, 2, 10, 3, "inner"], [11, 2, 11, 3, "inner"], [12, 2, 12, 3, "inner"], [13, 2, 13, 3, "inner"], [14, 2, 14, 3, "inner"],
        [11, 3, 12, 3, "glass"], [11, 5, 12, 5, "glass"], [12, 5, 12, 6, "glass"], [13, 5, 13, 6, "glass"], [14, 5, 14, 6, "glass"]] },
  ];
  var BLD = function (id, name, x0, x1, y0, y1, h, wall, side, roof, stripe) { return { id: id, name: name, x0: x0, x1: x1, y0: y0, y1: y1, h: h, wall: wall, side: side, roof: roof, stripe: stripe }; };
  // 이웃 건물 넷 [왼쪽, 오른쪽, 길 건너 둘] (거리 전체 칸)
  var near = function (a, b, c, d) { return [BLD.apply(null, ["bld_teahouse", "달빛 찻집"].concat(a, [1.5, "#b9a6c9", "#9c88ae", "#d6c6e2", "#a47fc4"])), BLD.apply(null, ["bld_workshop", "도크 공방"].concat(b, [1.2, "#c9bb98", "#ab9d7c", "#ddd2b6", "#c98a4a"])),
    BLD.apply(null, ["bld_general_store", "잡화점"].concat(c, [0.7, "#a9c7b4", "#8eab99", "#c8dfd0", "#5fa27a"])), BLD.apply(null, ["bld_miner_lounge", "광부 휴게소"].concat(d, [0.7, "#cdbb98", "#b09f7e", "#e2d6bc", "#d0604c"]))]; };
  L[1].buildings = near([0, 6, 2, 8], [16, 22, 2, 7], [0, 4, 14, 16], [15, 21, 14, 16]);
  L[2].buildings = near([0, 5, 1, 7], [18, 22, 1, 5], [0, 4, 14, 16], [15, 21, 14, 16]);
  L[3].buildings = near([0, 4, 1, 7], [20, 23, 1, 6], [0, 4, 15, 17], [15, 21, 15, 17]);

  /* 3D 방에 얹는 것들의 자리 (가게 안 칸, 높이는 단위). name 벽 간판 글, lamps 가로등, pots 문 옆 화분, posts 기둥과 문기둥,
     bld 이웃 건물 조각을 놓는 자리, sgn 이웃 건물 간판 글. 방 그림을 다시 빚으면 여기를 맞춰요 */
  L[1].look = { name: [7.0, 0.12, 2.36], nameSize: 27, lamps: [[-0.6, 7.5], [9.0, 6.4], [3.0, 10.75], [8.6, 10.75]], pots: [],
    posts: [[6, 2, "w_post"], [3, 6, "w_door"], [4, 6, "w_door"], [8, 6, "w_post"]],
    bld: { bld_miner_lounge: [8.6, 12.4] }, sgn: { bld_teahouse: [-3.08, 4.52, 2.17], bld_workshop: [11.7, 2.72, 1.57] } };
  L[2].look = { name: [9.05, 0.13, 2.5], lamps: [[-0.5, 7.7], [12.7, 6.3], [3.2, 12.75], [8.2, 12.75], [-3.6, 12.75]], pots: [[12.6, 7.5]],
    posts: [[7, 3, "w_post"], [8, 3, "w_post"], [9, 4, "w_post"], [9, 5, "w_post"], [4, 8, "w_door"], [5, 8, "w_door"], [12, 8, "w_post"]],
    bld: { bld_workshop: [15, 2], bld_general_store: [-3, 14], bld_miner_lounge: [13, 14] }, sgn: { bld_teahouse: [-2.5, 6.12, 2.67], bld_workshop: [15.55, 4.12, 1.54] } };
  L[3].look = { name: [11.6, 0.12, 2.55], nameSize: 36, lamps: [[-0.6, 10.4], [3.2, 13.75], [9.2, 13.75], [15.9, 9.55]], pots: [],
    posts: [[10, 1, "w_post"], [10, 2, "w_post"], [10, 3, "w_post"], [12, 4, "w_post"], [12, 5, "w_post"], [12, 6, "w_post"], [5, 9, "w_door"], [6, 9, "w_door"], [15, 9, "w_post"]],
    bld: { bld_miner_lounge: [11.5, 15.6], prop_fountain: [-2.8, 14.6] }, sgn: { bld_workshop: [18.7, 4.42, 1.57] } };

  /* 조리도구 — 살수록 한 번에 더 많이 만들어요. n = 한 번에 접시 수, shop = 놓을 수 있는 가장 작은 가게
     guests = 그만큼 많이 만들 수 있어서 더 오는 하루 손님.
     산 도구는 이사할 때 가져가요. 화구 저장 값은 예전 그대로 구 수(2·4·6), 화덕·냉각대는 접시 수 */
  var TOOLS = {
    burner: { name: "화구", st: "burner", key: "burners", lv: [
      { v: 2, n: 1, name: "2구 화구", cost: 0, shop: 1, piece: "furn_burner_2", say: "볶음·굽기·국물 요리를 한 접시씩" },
      { v: 4, n: 2, name: "4구 화구 레인지", cost: 350, shop: 1, guests: 1, piece: "furn_burner_4", say: "볶음·굽기·국물 요리를 한 번에 두 접시" },
      { v: 6, n: 3, name: "6구 화구 레인지", cost: 900, shop: 3, guests: 4, piece: "furn_burner_6", say: "볶음·굽기·국물 요리를 한 번에 세 접시" }] },
    oven: { name: "화덕", st: "oven", key: "oven", lv: [
      { v: 1, n: 1, name: "벽돌 화덕", cost: 0, shop: 1, piece: "furn_oven_1", say: "화덕 요리를 한 접시씩" },
      { v: 2, n: 2, name: "2단 오븐", cost: 300, shop: 2, guests: 1, piece: "furn_oven_2", say: "화덕 요리를 한 번에 두 접시" },
      { v: 3, n: 3, name: "3단 큰 오븐", cost: 800, shop: 3, guests: 3, piece: "furn_oven_3", say: "화덕 요리를 한 번에 세 접시" }] },
    cold: { name: "냉각대", st: "cold", key: "cold", lv: [
      { v: 1, n: 1, name: "냉각대", cost: 0, shop: 3, piece: "furn_cold_1", say: "차가운 요리를 한 접시씩 (큰 가게에 딸려 와요)" },
      { v: 2, n: 2, name: "두 칸 냉각대", cost: 300, shop: 3, guests: 1, piece: "furn_cold_2", say: "차가운 요리를 한 번에 두 접시" }] },
  };
  function S() { return GB.state.get(); }
  function get(n) { return L[Math.max(1, Math.min(3, n || S().shopStage || 1))]; }
  function seats(n) { var q = get(n); return q.bar.length + q.chairs.length; }
  function now(kind) { var T = TOOLS[kind], v = S()[T.key] || 0; return T.lv.filter(function (x) { return x.v === v; })[0] || null; }       // 지금 쓰는 것
  function next(kind) { var T = TOOLS[kind], v = S()[T.key] || 0; return T.lv.filter(function (x) { return x.v > v; })[0] || null; }
  function guests() { return Object.keys(TOOLS).reduce(function (a, k) { var q = now(k); return a + (q && q.guests || 0); }, get().guests); }      // 가게와 도구 덕에 더 오는(덜 오는) 하루 손님
  function hands(st) { if (st === "bar") return get().n > 1 ? 2 : 1; var q = now(st); return q ? q.n : 0; }           // 한 사람이 한 번에 만드는 접시 수
  // 살 수 없는 까닭 (없으면 "")
  function why(kind) { var q = next(kind); return !q ? "제일 좋은 걸 쓰고 있어요" : q.shop > get().n ? L[q.shop].name + "에 놓을 수 있어요" : !q.cost ? "" : S().cash < q.cost ? "돈이 " + GB.ui.won(q.cost - S().cash) + " 모자라요" : ""; }
  function buy(kind) {
    var s = S(), q = next(kind); if (!q || !q.cost || why(kind)) return null;
    GB.state.addCash(-q.cost); s[TOOLS[kind].key] = q.v; s.today.facility = (s.today.facility || 0) + q.cost; s.did.tools = true; GB.state.save(); return q;
  }

  // ── 이사 ──
  function target() { return L[get().n + 1] || null; }
  function move() {                 // 다음 가게로. 그날 저녁부터 새 가게에서 영업해요
    var s = S(), q = target(); if (!q || s.cash < q.move) return null;
    GB.state.addCash(-q.move); s.shopStage = q.n; s.movedDay = s.day; s.today.facility = (s.today.facility || 0) + q.move;
    if (q.cap.cold && !s.cold) { s.cold = 1; GB.state.hiredList().forEach(function (k) { if (GB.data.STAFF[k].race === "lumina" && /쉬기|서빙/.test(s.staff[k].role)) s.staff[k].role = "냉각대"; }); }      // 시엘이 새 냉각대를 맡아요
    s.today.guide = null; GB.state.save(); return q;
  }
  function openDay() { return S().movedDay === S().day; }                 // 이사한 날 저녁: 구경 온 손님이 더 와요
  return { LIST: L, TOOLS: TOOLS, get: get, seats: seats, now: now, next: next, hands: hands, guests: guests, why: why, buy: buy, target: target, move: move, openDay: openDay };
})();
