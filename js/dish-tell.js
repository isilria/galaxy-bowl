/* 메뉴 설명창 (0.8.49) — 영업 준비 화면의 '오늘 낼 수 있는 요리'를 꾹(또는 톡) 누르면 큰 그림, 설명, 가격, 재료, 입맛, 만드는 자리가 나와요
   스킬 설명창(js/battle2/tell.js)과 같은 틀(.tl-…)이에요. 값·재료·접시 수는 모두 지금 저장에서 바로 읽고, 설명 글만 여기 있어요. 새 요리를 넣으면 TEXT 에 한 줄 적기 */
GB.dishTell = (function () {
  var E = GB.ui.el, D = GB.data, cur = null;
  var TEXT = {
    dish_star_riceball: "별쌀밥을 세모로 꾹꾹 쥐고 김을 두른 주먹밥이에요. 가운데에 새콤한 매실이 들어 있어요.",
    dish_float_friedrice: "둥실 떠오르는 달걀과 송송 썬 파를 넣고 팬을 흔들어 고슬고슬 볶은 밥이에요.",
    dish_tube_soup: "튜브에서 짠 우유를 천천히 저어 끓인 따뜻한 수프예요. 크림으로 나선을 그려 내요.",
    dish_zero_g_omelet: "떠다니는 달걀을 잡아 돌돌 만 보들보들한 오믈렛이에요. 케첩으로 물결을 그려요.",
    dish_nebula_toast: "도톰하게 썬 별쌀 빵을 앞뒤로 노릇하게 굽고 보랏빛 성운꿀을 주르륵 늘어뜨린 토스트예요.",
    dish_station_set: "밥과 국, 큼직하게 구운 고기를 식판에 칸칸이 담은 든든한 한 끼예요.",
    dish_gravity_noodle: "길게 늘인 면을 쫄깃하게 삶아 국물에 담고 고기와 배관 이끼를 올린 국수예요.",
    dish_moss_bibimbap: "뜨거운 돌솥에 누룽지를 만들고 이끼와 용암 고추를 넣어 쓱쓱 비벼 먹는 매콤한 밥이에요.",
    dish_pebble_croquette: "포슬포슬 으깬 자갈 감자에 빵가루를 입혀 바삭하게 튀긴 크로켓이에요.",
    dish_comet_dumpling: "고기와 포자 버섯을 다져 별 모양으로 빚고 찜통에 찐 만두예요. 매운 소스로 혜성 꼬리를 그려요.",
    dish_snail_butter: "녹을 싹 닦은 달팽이를 버터를 끼얹어 가며 구운 요리예요. 마지막에 허브를 뿌려요.",
    dish_pipe_skewer: "네모나게 썬 배관쥐 고기를 꼬치에 꿰고 양념을 나선으로 발라 구운 꼬치예요.",
    dish_pebble_fry: "자갈 감자를 두 번 튀겨 아주 바삭한 튀김이에요. 광물 소금을 톡톡 뿌려요.",
    dish_geode_bread: "겉은 돌처럼 단단하고, 쩍 가르면 속에서 보랏빛 결정이 반짝이는 빵이에요.",
    dish_lava_stew: "감자와 고기, 용암 고추를 부글부글 끓인 뜨겁고 얼큰한 스튜예요.",
    dish_salt_crab: "운석 갑각을 소금 껍질로 덮어 굽고, 상에 내기 전에 껍질을 깨 주는 요리예요.",
    dish_moon_jelly: "성운꿀 젤리를 차갑게 굳혀 접시에 톡 엎은 푸딩이에요. 둘레에 초승달을 그려요.",
    dish_cloud_candy: "성운꿀을 녹여 막대에 구름처럼 감은 솜사탕이에요. 살짝 얼려 사각사각해요.",
    dish_crystal_tart: "바삭하게 구운 타르트에 결정 과일을 보석처럼 올린 디저트예요.",
    dish_nebula_ice: "눈처럼 간 얼음에 성운꿀로 은하 소용돌이를 그리고 결정 과일을 올린 빙수예요.",
    dish_king_crab_steam: "철갑 대왕게를 통째로 쪄서 내는 특선 요리예요. 소금 고추 양념을 곁들여요.",
    dish_honey_mushroom: "포자 버섯을 노릇하게 굽고 보랏빛 성운꿀을 발라 윤이 나는 구이예요. 밤 실험으로 찾은 숨은 요리예요.",
    dish_icefish_ferment: "얼음 위성 바다의 물고기를 얇게 저며 깊은 바다 다시마와 살짝 숙성시킨 회예요. 마렌 손님이 제일 좋아해요.",
    dish_kelp_roll: "깊은 바다 다시마로 별쌀밥을 돌돌 만 말이예요. 마렌 가정식 책에서 배워요.",
    dish_shrimp_tempura: "빛 새우에 튀김옷을 입혀 두 번 튀긴 바삭한 튀김이에요. 튀긴 뒤에도 꼬리가 은은하게 빛나요.",
    dish_whale_aged: "서리 고래 고기를 소금 얼음 속에서 숙성시켜 얇게 저민 수육이에요. 얼음 바다 우두머리에게서 얻는 특별한 재료예요.",
    dish_spore_sour: "포자 버섯을 산성 열매와 볶아 새콤하게 맛을 낸 볶음이에요. 베스파 손님이 좋아해요.",
    dish_acid_sweet_meat: "튀긴 고기에 산성 열매 소스를 버무린 새콤달콤한 탕수 고기예요. 벌집 간식 책에서 배워요.",
    dish_pollen_dumpling: "꽃가루 반죽으로 빚어 찐 노란 만두예요. 한입 물면 달콤한 향이 퍼져요.",
    dish_queen_pickle: "꿀벌 여왕의 꿀에 열매를 절인 단지 요리예요. 벌집 하층 우두머리에게서 얻는 꿀이 들어가요.",
    dish_whale_roast: "서리 고래 고기를 큰 덩어리째 오븐에 구운 축제 요리예요. 어느 종족이나 좋아해요.",
    dish_queen_cake: "여왕벌 꿀이 흘러내리는 층 케이크예요. 꼭대기에 금빛 왕관을 올려요.",
    dish_salt_sherbet: "얼음 결정을 곱게 갈고 광물 소금과 결정 과일을 올린, 짭짤하고 상큼한 셔벗이에요. 밤 실험으로 찾은 숨은 요리예요.",
    dr_rice: "볶은 별쌀 가루를 튜브 우유에 갈아 넣은 고소한 음료예요.",
    dr_honey: "튜브 우유와 성운꿀을 함께 갈아 만든 달콤한 셰이크예요.",
    dr_fruit: "결정 과일만 그대로 갈아 만든 상큼한 주스예요.",
    dr_moss: "배관 이끼와 튜브 우유를 갈아 만든 초록빛 스무디예요.",
  };
  function words(d) { return TEXT[d.id] || Object.keys(d.need).map(function (k) { return D.ING[k].name; }).join(", ") + (d.kind === "skewer" ? " 꼬치를 숯불에 구워 내요." : d.kind === "cocktail" ? " 재료를 셰이커에 넣고 흔들어 내요." : " 재료로 만들어요."); }
  // 나무 식탁과 식탁보 위의 큰 그림
  function picture(id, W, H) {
    var cv = E("canvas", { width: W * 2, height: H * 2, class: "tl-mv", role: "img", "aria-label": D.DISH[id].name }), c = cv.getContext("2d");
    function paint() {
      c.setTransform(2, 0, 0, 2, 0, 0); c.fillStyle = "#a9683a"; c.fillRect(0, 0, W, H); var i, n = Math.ceil(H / 34), x = W / 2, y = H * 0.56, r = Math.min(W * 0.47, H * 0.62);
      for (i = 0; i < n; i++) { c.fillStyle = i % 2 ? "#b27042" : "#a5643a"; c.fillRect(0, i * 34, W, 32); c.fillStyle = "rgba(70,36,16,.35)"; c.fillRect(0, i * 34 + 32, W, 2); }
      function ell(a, b, col) { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, Math.PI * 2); c.fillStyle = col; c.fill(); }
      ell(r * 1.04, r * 0.70, "rgba(50,24,12,.32)"); ell(r, r * 0.66, "#f7e6c6"); ell(r * 0.93, r * 0.60, "#e7756a"); ell(r * 0.87, r * 0.55, "#fdf3dd");
      var g = c.createRadialGradient(W * 0.5, H * 0.3, 10, W * 0.5, H * 0.5, W * 0.75); g.addColorStop(0, "rgba(255,240,200,.30)"); g.addColorStop(1, "rgba(40,16,20,.34)"); c.fillStyle = g; c.fillRect(0, 0, W, H);
      var pl = GB.dishPlate && GB.dishPlate[id], B = GB.cookBench; if (pl && B && !GB.assets.load(id).ok) { var z = Math.min(W, H) * 0.96 / 480; c.save(); c.translate(x, H * 0.5); c.scale(z, z); B.drawPlate(c, { plate: pl, drops: [], pk: 1 }, 1, { plateItem: { x: 0, y: 0, z: 1, lift: 0 } }); c.restore(); return; }
      GB.assets.draw(c, id, x, H * 0.93, W * 0.84, H * 0.84, { anchor: "bottom", fit: true, shape: "round", showId: false });
    }
    paint(); if (!GB.assets.load(id).ok) GB.assets.when(id, paint); if (GB.dishPlate && GB.dishPlate[id]) { var k = 0, iv = setInterval(function () { if (k++ > 6 || k > 1 && !cv.isConnected) { clearInterval(iv); return; } if (!GB.assets.load(id).ok) paint(); }, 250); } return cv;      // 접시 위 재료 그림이 늦게 올 수 있어서 몇 번 다시
  }
  function row(label, kids) { return E("div", { class: "tl-r" }, [E("span", { text: label }), E("div", {}, kids.filter(Boolean))]); }
  function small(s) { return E("em", { text: s }); }
  // m = { dish, rate }: 메뉴 한 칸 (GB.state.menu())
  function open(m) {
    var d = D.DISH[m.dish]; if (!d || cur) return null;
    var St = GB.state, s = St.get(), won = GB.ui.won, n = St.servings(d), price = St.price(m), base = St.price({ dish: m.dish, rate: 1 }), pct = Math.round((m.rate || 1) * 100), pb = s.priceBook[m.dish], kids = [];
    var f = GB.layout.safe(), wide = Math.min(690, f.W - f.l - f.r - 16) - 36, W = Math.round(Math.max(170, wide * 0.42)), H = Math.round(Math.max(140, Math.min(260, W * 0.86, f.H - f.t - f.b - 130)));
    kids.push(E("div", { class: "tl-t", text: words(d) }));
    kids.push(row("가격", [E("b", { text: won(price) }), pct !== 100 ? small("기본값 " + won(base) + "의 " + pct + "%로 정해 둔 값이에요") : null, pb && pb.rate === m.rate ? small("지난 손님 얼굴 " + pb.icon) : null]));
    kids.push(row("재료", [E("div", { class: "dt-need" }, Object.keys(d.need).map(function (k) { var have = s.stock[k] || 0; return E("span", { class: have < d.need[k] ? "low" : "" }, [E("b", { text: D.ING[k].name + " " + d.need[k] }), document.createTextNode(" 창고 " + have)]); })), small(n > 0 ? "지금 " + n + "접시 만들 수 있어요" : "재료가 모자라서 지금은 품절이에요")]));
    kids.push(row("입맛", [E("div", { class: "dots" }, GB.ch.races().map(function (r) { var t = d.taste[r]; return E("span", { class: "dot t" + t, text: D.RACES[r].name + (t === 2 ? " ♥" : t === 1 ? " ○" : " ✕") }); }))]));
    kids.push(row("만들기", [E("b", { text: D.STATION[d.st] + (d.cook !== "any" ? " · " + D.RACES[d.cook].name + " 요리사" : "") }), small(St.familiar(d.id) ? "★ 손에 익어서 맡겨도 ★2 이상이에요" : d.kit ? "" : "직접 ★3 " + ((s.mastery || {})[d.id] || 0) + "/" + St.RULES.familiarAt + "번. 다 채우면 손에 익어요")].filter(function (q) { return q.textContent; })));
    if (s.sign === d.id) kids.push(E("div", { class: "tl-n", text: "🪧 오늘 입간판에 적힌 메뉴예요. 손님들이 더 자주 시켜요" }));
    var tag = d.kind === "drink" ? "음료" : d.kind === "cocktail" ? "칵테일" : d.kind === "skewer" ? "꼬치" : d.tier >= 4 ? "특선 요리" : "요리";
    var head = E("div", { class: "tl-h" }, [E("div", { class: "b-title", text: d.name }), E("span", { class: "tag fam", text: tag })]);
    cur = GB.ui.balloon({ cls: "cream tl-box dt-box", hold: 350, content: E("div", { class: "tl-in" }, [head, E("div", { class: "tl-m" }, [E("div", { class: "tl-p", style: "width:" + W + "px" }, [picture(d.id, W, H)]), E("div", { class: "b-scroll tl-x" }, kids)])]), buttons: [{ label: "닫기", cls: "primary" }], onClose: function () { cur = null; } });
    if (GB.cookKit) GB.cookKit.buzz(12); return cur;
  }
  return { open: open, isOpen: function () { return !!cur; }, words: words, TEXT: TEXT, picture: picture };
})();
