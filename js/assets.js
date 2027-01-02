/* 그림 자리 관리
   - 모든 그림은 '에셋 주문서'의 ID로 부릅니다.
   - assets/ 폴더에 ID와 같은 이름의 그림(png/webp/jpg)을 넣으면 네모 대신 그 그림이 나와요.
   - 없으면 종류별 색 네모 + ID 글자로 자리만 그립니다. */
GB.assets = (function () {
  var cache = {};    // id -> { img, ok, tried }

  // 종류(앞머리)별 자리 색
  var KIND = {
    chr:   { name: "직원",   fill: "#e98a6a" },
    face:  { name: "표정",   fill: "#e9a06a" },
    cus:   { name: "손님",   fill: "#6ac39a" },
    dish:  { name: "요리",   fill: "#f2b84b" },
    ing:   { name: "식재료", fill: "#d9c35a" },
    furn:  { name: "가구",   fill: "#a9825f" },
    mon:   { name: "몬스터", fill: "#d9667a" },
    gear:  { name: "장비",   fill: "#5fb5d9" },
    item:  { name: "물약",   fill: "#9b7fe0" },
    cover: { name: "엄폐물", fill: "#8a90a8" },
    walker:{ name: "행인",   fill: "#8f98c0" },
    bld:   { name: "이웃 가게", fill: "#b9a6c9" },
    bg:    { name: "배경",   fill: "#2f3a63" },
    scr:   { name: "화면",   fill: "#2f3a63" },
    room:  { name: "정거장 방", fill: "#8a97a8" },
    obj:   { name: "물건",   fill: "#e9724c" },
  };

  // 0단계에서 화면에 자리를 잡아 둔 ID들 (주문서 이름 그대로)
  var USED = {
    title:  [],                               // 시작 화면·도킹장·전투 배경은 화면 모양과 구역에 따라 한 장만 써서, 그릴 때 그것만 불러와요
    hire:   ["bg_hire", "face_owner_normal", "face_nari_normal", "face_rock_normal", "face_ciel_normal", "face_dodam_normal", "face_pebble_normal", "face_bandi_normal"],
    gear:   ["bg_workshop", "gear_laser_sword", "gear_energy_shield", "gear_heat_pistol"],
    tools:  ["bg_tools"],
    station: ["face_owner_normal", "room_lounge", "room_cargo", "room_home", "room_market", "room_potion", "room_tools", "room_shop1", "room_shop1_next", "room_shop2", "room_shop2_empty", "room_shop2_next", "room_shop3", "room_shop3_empty", "obj_ship"],
    shop:   ["chr_owner_cook", "chr_owner_tray", "chr_nari_tray", "chr_rock_cook", "chr_rock_stand", "chr_ciel_cook", "chr_ciel_stand",
             "cus_terran_01", "cus_terran_02", "cus_terran_03", "cus_terran_04", "cus_krag_01", "cus_krag_02", "cus_krag_03",
             "cus_lumina_01", "cus_lumina_02", "cus_lumina_03", "walker_tourist", "walker_resident", "walker_miner",
             "furn_stove_fire", "furn_stove_burner", "furn_prep_table", "furn_sink", "furn_dish_rack", "furn_pass_counter",
             "furn_bar_counter", "furn_bar_stool", "furn_shelf", "furn_fridge", "furn_crate", "furn_table_round", "furn_table_long",
             "furn_chair", "furn_menu_board", "furn_lantern", "furn_plant", "furn_toilet", "furn_washbasin",
             "furn_signboard", "furn_signboard_fancy", "bg_shop_room", "bg_street",
             "bld_teahouse", "bld_workshop", "bld_general_store", "bld_miner_lounge",
             "dish_star_riceball", "dish_float_friedrice", "dish_tube_soup", "dish_zero_g_omelet", "dish_nebula_toast", "dish_station_set",
             "dish_gravity_noodle", "dish_moss_bibimbap", "dish_pebble_croquette", "dish_comet_dumpling", "dish_snail_butter", "dish_pipe_skewer",
             "dish_pebble_fry", "dish_geode_bread", "dish_lava_stew", "dish_salt_crab", "dish_moon_jelly", "dish_cloud_candy",
             "dish_crystal_tart", "dish_nebula_ice", "dish_king_crab_steam", "dish_honey_mushroom", "dish_salt_sherbet",
             "dish_icefish_ferment", "dish_kelp_roll", "dish_shrimp_tempura", "dish_whale_aged", "dish_spore_sour", "dish_acid_sweet_meat", "dish_pollen_dumpling", "dish_queen_pickle", "dish_whale_roast", "dish_queen_cake",
             "dr_rice", "dr_honey", "dr_fruit", "dr_moss", "ck_galaxy", "ck_highball", "ck_tonic", "ck_comet", "ck_punch", "ck_desert", "ck_moonmilk", "ck_blackhole", "free_ck", "sk_meat", "sk_mush", "sk_snail", "sk_fruit", "free_sk"],
    report: ["room_home", "chr_owner_stand", "chr_owner_stand_happy", "chr_owner_stand_angry", "chr_owner_stand_surprised", "face_dok_normal", "face_owner_normal", "face_nari_normal", "face_rock_normal", "face_ciel_normal"],
    cook:   ["dish_star_riceball", "dish_float_friedrice", "dish_tube_soup", "dish_zero_g_omelet", "dish_nebula_toast", "dish_station_set",
             "dish_gravity_noodle", "dish_moss_bibimbap", "dish_pebble_croquette", "dish_comet_dumpling", "dish_snail_butter", "dish_pipe_skewer",
             "dish_pebble_fry", "dish_geode_bread", "dish_lava_stew", "dish_salt_crab", "dish_moon_jelly", "dish_cloud_candy",
             "dish_crystal_tart", "dish_nebula_ice", "dish_king_crab_steam", "dish_honey_mushroom", "dish_salt_sherbet",
             "dish_icefish_ferment", "dish_kelp_roll", "dish_shrimp_tempura", "dish_whale_aged", "dish_spore_sour", "dish_acid_sweet_meat", "dish_pollen_dumpling", "dish_queen_pickle", "dish_whale_roast", "dish_queen_cake",
             "dr_rice", "dr_honey", "dr_fruit", "dr_moss", "ck_galaxy", "ck_highball", "ck_tonic", "ck_comet", "ck_punch", "ck_desert", "ck_moonmilk", "ck_blackhole", "free_ck", "sk_meat", "sk_mush", "sk_snail", "sk_fruit", "free_sk"],
    battle: ["face_owner_normal", "face_nari_normal", "face_rock_normal", "face_ciel_normal", "mon_rock_crab", "mon_pebble_dillo", "mon_lava_pepper", "mon_dust_bunny", "chr_owner_attack", "chr_rock_attack", "chr_ciel_attack", "chr_nari_attack",
             "mon_pipe_rat", "mon_spore_puff", "mon_rust_snail", "mon_steam_toad", "cover_crate", "cover_pipe_big"],
    hunt:   ["scr_expedition_map", "ing_pipe_moss", "ing_spore_mushroom", "ing_rust_snail", "ing_pipe_rat_meat", "ing_nebula_honey"],
    market: ["ing_star_rice", "ing_meat", "ing_oil", "ing_ice_crystal", "ing_nebula_honey", "ing_crystal_fruit", "ing_float_egg", "ing_tube_milk", "ing_star_bean", "ing_rice_wine", "ing_moss_wine", "ing_lava_wine"],
    potion: ["bg_potion", "item_honey_potion", "item_rice_potion", "item_lava_potion", "item_crystal_potion", "item_moss_potion", "item_mushroom_potion", "item_snail_potion", "item_lunchbox", "item_smoke", "item_bait", "item_cover_kit"],
  };

  function kindOf(id) { var k = String(id).split("_")[0]; return KIND[k] || { name: "그림", fill: "#7a7f9a" }; }

  // 그림 파일 불러오기 시도 (png → webp → jpg)
  function load(id) {
    if (cache[id]) return cache[id];
    var rec = { img: null, ok: false, tried: 0 };
    cache[id] = rec;
    var exts = GB.config.assetExt;
    if (/^(scr|room|bg|face|chr|ck|dr|sk|tk|free)_|_wine$|^gear_out_|^gear_(shell_guard|frost_spine|honey_glove|scale_vest|crab_charm)$|^dish_(octo_stirfry|quail_skewer|clam_noodle|ember_potato|potato_candy|goat_icecream|roe_bowl|roe_risotto|drop_jelly|drop_gangjeong|flame_tail|king_crab_steam)$/.test(id)) exts = [".webp"].concat(exts.filter(function (e) { return e !== ".webp"; }));      // 배경·얼굴은 webp로 넣었으니 그것부터
    var alt = GB.xmas && GB.xmas.art(id);      // 크리스마스: 산타 모자를 쓴 얼굴 (없으면 원래 그림)
    (function next(i) {
      if (i >= exts.length) { if (alt) { alt = null; next(0); } else rec.bad = true; return; }      // 끝내 없음
      var img = new Image();
      img.onload = function () { rec.img = img; rec.ok = true; GB.stage && GB.stage.requestDraw(); };
      img.onerror = function () { next(i + 1); };
      img.src = GB.config.assetDir + (alt || id) + exts[i];
    })(0);
    return rec;
  }

  function forget(re) { Object.keys(cache).forEach(function (id) { if (re.test(id)) delete cache[id]; }); }      // 다음에 그릴 때 다시 받기 (js/xmas.js)
  function preload(group) { (USED[group] || []).forEach(load); if (GB.spr) GB.spr.preload(group); if (GB.room && /^(shop|station)$/.test(group)) { GB.room.load(); GB.room.shipReady(); } }

  function roundRect(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // 흰 글씨 이름표 (작은 글씨도 흰색, 어두운 받침)
  function label(ctx, text, cx, cy, size, maxW) {
    size = Math.max(11, size);
    ctx.save();
    ctx.font = GB.font(size);
    var w = Math.min(ctx.measureText(text).width, maxW || 9999);
    var padX = 5, h = size + 6;
    ctx.fillStyle = "rgba(10,12,30,.72)";
    roundRect(ctx, cx - w / 2 - padX, cy - h / 2, w + padX * 2, h, h / 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(text, cx, cy + 1, maxW || undefined);
    ctx.restore();
  }

  /* 그림 하나 그리기
     opt.anchor: "center"(기본) | "bottom"(발 밑 기준, 캐릭터·가구)
     opt.shape: "rect" | "round"(동그라미) | "char"(사람 모양 자리)
     opt.showId: 자리 상태일 때 ID 이름표 보이기 (기본 true) */
  function draw(ctx, id, x, y, w, h, opt) {
    opt = opt || {};
    var rec = load(id);
    var left = x - w / 2, top = opt.anchor === "bottom" ? y - h : y - h / 2;
    if (rec.ok) {
      if (opt.fit || /^(dish|ck|dr|sk|free)_/.test(id)) {   // 요리 그림은 비율 그대로 (넓이·높이 안에 맞춤)
        var sc = Math.min(w / rec.img.width, h / rec.img.height), dw = rec.img.width * sc, dh = rec.img.height * sc;
        left = x - dw / 2; top = opt.anchor === "bottom" ? y - dh : y - dh / 2; w = dw; h = dh;
      }
      if (opt.alpha != null) { ctx.save(); ctx.globalAlpha = opt.alpha; ctx.drawImage(rec.img, left, top, w, h); ctx.restore(); return; }
      if (opt.flip) { ctx.save(); ctx.translate(x, 0); ctx.scale(-1, 1); ctx.drawImage(rec.img, -w / 2, top, w, h); ctx.restore(); }
      else ctx.drawImage(rec.img, left, top, w, h);
      return;
    }
    var k = kindOf(id);
    ctx.save();
    ctx.globalAlpha = opt.alpha == null ? 1 : opt.alpha;
    ctx.fillStyle = opt.fill || k.fill;
    ctx.strokeStyle = "rgba(255,255,255,.75)";
    ctx.lineWidth = Math.max(1.5, w * 0.03);
    if (opt.shape === "round") {
      ctx.beginPath(); ctx.ellipse(x, top + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else if (opt.shape === "char") {
      // 머리 + 몸통 (전신 꼬마 캐릭터 자리)
      var headR = Math.min(w * 0.34, h * 0.2);
      ctx.beginPath(); ctx.arc(x, top + headR + 2, headR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      roundRect(ctx, left + w * 0.14, top + headR * 2 + 4, w * 0.72, h - headR * 2 - 4, w * 0.22);
      ctx.fill(); ctx.stroke();
    } else if (/^(bg|scr)_/.test(id)) {
      roundRect(ctx, left, top, w, h, 12);   // 배경 자리: 테두리 없이
      ctx.fill();
    } else {
      roundRect(ctx, left, top, w, h, Math.min(w, h) * 0.14);
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();
    if (opt.showId !== false) {
      var fs = opt.labelSize || Math.max(11, Math.min(14, w * 0.16));
      label(ctx, opt.text || id, x, top + h / 2, fs, Math.max(w * 1.6, 70));
    }
  }

  // 주문서에 없는 임시 자리 (글자만 있는 네모)
  function box(ctx, text, x, y, w, h, fill) {
    ctx.save();
    ctx.fillStyle = fill || "rgba(255,255,255,.08)";
    ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.setLineDash([6, 5]); ctx.lineWidth = 1.5;
    roundRect(ctx, x - w / 2, y - h / 2, w, h, 14); ctx.fill(); ctx.stroke();
    ctx.restore();
    if (text) label(ctx, text, x, y, 13, w - 10);
  }

  // 그림이 늦게 오면 그때 다시 그리기 (느린 인터넷에서 얼굴 자리가 빈 채로 남지 않게)
  function when(id, fn) {
    var rec = load(id), n = 0; if (rec.ok) return;
    (function look() { if (rec.ok) fn(); else if (!rec.bad && n++ < 60) setTimeout(look, 250); })();
  }

  return { forget: forget, when: when, box: box, KIND: KIND, USED: USED, load: load, preload: preload, draw: draw, label: label, roundRect: roundRect, kindOf: kindOf };
})();
