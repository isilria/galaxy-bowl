/* 세로/가로 배치 자동 전환
   - 자동: 화면 비율(가로÷세로)이 config.portraitRatio보다 작으면 세로, 크면 가로
   - 설정에서 '세로'/'가로'를 고르면 PC 화면 안에 그 모양의 틀로 보여 줌 (폰 화면 미리 보기용) */
GB.layout = (function () {
  var settings = { layout: "auto", handMotion: false, showIds: true, sound: true, volume: 0.6 };
  var mode = "landscape";
  var listeners = [];

  function loadSettings() {
    try { var raw = localStorage.getItem(GB.config.settingsKey); if (raw) settings = Object.assign(settings, JSON.parse(raw)); } catch (e) {}
  }
  function saveSettings() { try { localStorage.setItem(GB.config.settingsKey, JSON.stringify(settings)); } catch (e) {} }

  function apply() {
    var app = document.getElementById("app");
    var vw = window.innerWidth, vh = window.innerHeight;
    var want = settings.layout;
    var next;
    app.style.width = ""; app.style.height = "";
    app.classList.remove("framed");
    if (want === "auto") {
      next = vw / vh < GB.config.portraitRatio ? "portrait" : "landscape";
    } else {
      next = want;
      var autoMode = vw / vh < GB.config.portraitRatio ? "portrait" : "landscape";
      if (autoMode !== want) {
        // 다른 모양을 강제로 고른 경우: 화면 안에 틀로 보여 줌
        var r = want === "portrait" ? GB.config.framePortrait : GB.config.frameLandscape;
        var h = vh - 24, w = h * r;
        if (w > vw - 24) { w = vw - 24; h = w / r; }
        app.style.width = Math.floor(w) + "px"; app.style.height = Math.floor(h) + "px";
        app.classList.add("framed");
      }
    }
    var changed = next !== mode;
    mode = next;
    app.classList.toggle("layout-portrait", mode === "portrait");
    app.classList.toggle("layout-landscape", mode === "landscape");
    app.classList.toggle("compact", mode === "portrait" && (parseFloat(app.style.height) || vh) < 720);   // 접은 폰처럼 짧은 세로 화면
    app.classList.toggle("short", mode === "landscape" && (parseFloat(app.style.height) || vh) < 500);   // 폰을 눕힌 화면
    if (changed) listeners.forEach(function (fn) { fn(mode); });
    GB.stage && GB.stage.resize();
  }

  function refreshHud() {
    var s = GB.state.get(), R = GB.state.RULES;
    document.getElementById("hud-day").textContent = s.day + "일차 · " + s.phase;
    document.getElementById("hud-cash").textContent = GB.ui.won(s.cash);
    document.getElementById("hud-debt-text").textContent = GB.ui.won(s.repaid) + " / " + GB.ui.won(R.debtTotal);
    document.getElementById("hud-debt-fill").style.width = Math.min(100, s.repaid / R.debtTotal * 100) + "%";
    if (GB.guide) GB.guide.refresh();
  }

  function openSettings() {
    var ui = GB.ui;
    var content = ui.el("div", { class: "b-scroll", style: "gap:12px" }, [
      ui.el("div", { class: "panel-text", text: "화면 배치" }),
      ui.segmented([
        { label: "자동", value: "auto" }, { label: "세로", value: "portrait" }, { label: "가로", value: "landscape" },
      ], settings.layout, function (v) { settings.layout = v; saveSettings(); apply(); }),
      ui.el("div", { class: "panel-text", text: "소리" }),
      ui.segmented([{ label: "끄기", value: false }, { label: "켜기", value: true }], settings.sound !== false,
        function (v) { settings.sound = v; saveSettings(); if (v) GB.sfx.play("coin"); }),
      ui.el("div", { class: "panel-text", text: "소리 크기" }),
      ui.segmented([{ label: "작게", value: 0.3 }, { label: "보통", value: 0.6 }, { label: "크게", value: 1 }], settings.volume == null ? 0.6 : settings.volume,
        function (v) { settings.volume = v; saveSettings(); GB.sfx.play("coin"); }),
      ui.el("div", { class: "panel-text", text: "전투 손 동작 (원에 맞춰 눌러 위력 0.85~1.2배)" }),
      ui.segmented([{ label: "끄기", value: false }, { label: "켜기", value: true }], settings.handMotion,
        function (v) { settings.handMotion = v; saveSettings(); }),
      ui.el("div", { class: "panel-text", text: "전투 연출" }),
      ui.segmented([{ label: "항상", value: "all" }, { label: "내 차례만", value: "mine" }, { label: "빠르게", value: "off" }], settings.btFx || "all",
        function (v) { settings.btFx = v; saveSettings(); }),
      ui.el("div", { class: "panel-text", text: "모두 움직이면 차례 저절로 끝내기" }),
      ui.segmented([{ label: "켜기", value: true }, { label: "끄기", value: false }], settings.btAutoEnd !== false,
        function (v) { settings.btAutoEnd = v; saveSettings(); }),
      ui.el("div", { class: "panel-text", text: "그림 자리 이름(ID) 보기" }),
      ui.segmented([{ label: "보기", value: true }, { label: "숨기기", value: false }], settings.showIds,
        function (v) { settings.showIds = v; saveSettings(); GB.stage.requestDraw(); }),
      ui.el("div", { class: "panel-text", text: "화면 바로 가기 (만드는 중 확인용)" }),
      ui.el("div", { class: "panel-row" }, [
        ui.button("가게", function () { box.close(); if (GB.hunt) GB.hunt.bank(); GB.go("shop"); }, "small"),
        ui.button("조리", function () { box.close(); GB.go("cook", { from: "jump" }); }, "small"),
        ui.button("전투 연습", function () { box.close(); if (GB.currentName !== "battle") GB.go("battle", { practice: true, back: GB.state.get().exp ? "hunt" : "day" }); }, "small"),
        ui.button("보고", function () { box.close(); GB.go("settle"); }, "small"),
      ]),
      ui.el("div", { class: "panel-text", text: "시험용 직원 (고용 게시판은 4단계)" }),
      ui.el("div", { class: "panel-row" }, [
        ui.button(GB.state.hiredList().length ? "직원 돌려보내기" : "시험용 직원 데려오기", function () {
          var s = GB.state.get(), on = !GB.state.hiredList().length;
          Object.keys(s.staff).forEach(function (k) { s.staff[k].hired = on; });
          if (on) { s.staff.nari.role = "서빙"; s.staff.rock.role = "화덕"; s.staff.ciel.role = "쉬기"; }
          GB.state.save(); box.close();
          ui.toast(on ? "나리·바위돌·시엘이 왔어요. 영업 준비 화면에서 자리를 정해요" : "직원들이 돌아갔어요");
          if (GB.currentName === "shop") GB.go("shop");
        }, "small"),
      ]),
      ui.el("div", { class: "panel-row" }, [
        ui.button("처음부터 다시", function () {
          box.close();
          ui.confirm("처음부터 다시 할까요?", "저장된 진행이 지워지고 1일차로 돌아가요.", "다시 시작", function () { GB.state.reset(); GB.go("title"); });
        }, "small danger"),
      ]),
      ui.el("div", { class: "panel-text", text: GB.config.name + " " + GB.config.version + " · 웹앱이라 새 버전은 다시 열면 바로 적용돼요." }),
    ]);
    var box = ui.balloon({ title: "설정", content: content, buttons: [] });
  }

  function init() {
    loadSettings();
    window.addEventListener("resize", apply);
    window.addEventListener("orientationchange", function () { setTimeout(apply, 150); });
    document.getElementById("btn-settings").addEventListener("click", openSettings);
    apply();
  }

  return {
    init: init, apply: apply, refreshHud: refreshHud,
    mode: function () { return mode; },
    settings: function () { return settings; }, saveSettings: saveSettings,
    onChange: function (fn) { listeners.push(fn); },
  };
})();
