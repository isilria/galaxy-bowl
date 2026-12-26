/* 화면 틀: 늘 가로 (0.5.0부터)
   - 무대(그림)는 화면 끝까지 채우고, 누를 것과 읽을 것만 '안전한 자리' 안에 둬요.
   - 안전한 자리 = 기기가 알려 주는 여백(safe-area-inset 네 방향) + 카메라 구멍이 올 수 있는 모서리.
     접은 아이폰 듀오는 구멍이 화면 안에 있고, 눕히는 쪽에 따라 왼쪽 위나 오른쪽 아래로 와요.
     기기가 여백을 0으로 알려 줄 때도 그 두 모서리는 비워 둬요.
   - 폰을 세로로 쥐면 화면을 90도 눕혀 그려요 (회전 잠금이어도 폰만 돌리면 가로).
   - CSS 변수: --l --t --r --b 네 여백, --tlx 왼쪽 위에서 시작하는 것의 왼쪽 자리, --brx 오른쪽 아래 단추의 오른쪽 자리,
     --try 오른쪽 위 단추의 위 자리, --u 단추·글자 크기 배율, --pw 옆 판 너비 */
GB.layout = (function () {
  var settings = { handMotion: false, showIds: false, sound: true, volume: 0.6, hole: "auto" };
  var HOLE = 78;               // 접은 듀오: 모서리에서 29 + 구멍 37 + 숨 쉴 틈 12
  var S = { W: 0, H: 0, l: 12, t: 12, r: 12, b: 12, tlx: 12, brx: 12, try: 12, u: 1, pw: 340, rot: false, x: 0, y: 0 };
  var listeners = [], probe = null;

  function loadSettings() {
    try { var raw = localStorage.getItem(GB.config.settingsKey); if (raw) settings = Object.assign(settings, JSON.parse(raw)); } catch (e) {}
    delete settings.layout; settings.showIds = false;       // 옛 버전 설정(화면 방향·그림 이름표)은 이제 안 써요
  }
  function saveSettings() { try { localStorage.setItem(GB.config.settingsKey, JSON.stringify(settings)); } catch (e) {} }

  // 기기가 알려 주는 여백 (화면 기준 위·오른쪽·아래·왼쪽). GB.testEnv 를 넣으면 그 값으로 (점검용)
  function env() {
    if (GB.testEnv) return GB.testEnv;
    if (!probe) {
      probe = document.createElement("div"); probe.style.cssText = "position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)";
      document.body.appendChild(probe);
    }
    var c = getComputedStyle(probe), n = function (v) { return parseFloat(v) || 0; };
    return { t: n(c.paddingTop), r: n(c.paddingRight), b: n(c.paddingBottom), l: n(c.paddingLeft) };
  }
  function coarse() { return !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches); }
  // 접은 듀오가 화면을 꽉 채워 쓰는 중인가 (사파리 탭이면 구멍 있는 기둥이 페이지 밖이라 괜찮아요)
  function duoFolded(vw, vh) {
    if (settings.hole === "on") return true;
    if (settings.hole === "off" || !coarse()) return false;
    var a = Math.min(vw, vh), b = Math.max(vw, vh), sw = Math.max(screen.width, screen.height), sh = Math.min(screen.width, screen.height);
    return a >= 430 && a <= 500 && b / a < 1.62 && b >= sw - 2 && a >= sh - 2;
  }

  function apply() {
    var app = document.getElementById("app"), vp = document.getElementById("viewport");
    var vw = vp.clientWidth || window.innerWidth, vh = vp.clientHeight || window.innerHeight;
    var up = vh > vw * 1.02, rot = up && coarse(), e = env(), framed = false, o = S, was = S.W + "x" + S.H + rot + S.l + S.r;
    S = { rot: rot };
    if (rot) { S.W = vh; S.H = vw; e = { l: e.t, t: e.r, r: e.b, b: e.l }; }           // 시계 방향으로 눕힘: 화면 위쪽이 게임의 왼쪽
    else if (up) { framed = true; S.W = vw - 16; S.H = Math.round(S.W / 1.42); e = { l: 0, t: 0, r: 0, b: 0 }; }   // 세로로 긴 PC 창
    else { S.W = vw; S.H = vh; }
    app.style.width = S.W + "px"; app.style.height = S.H + "px";
    app.style.transform = rot ? "rotate(90deg)" : "";
    app.classList.toggle("framed", framed);
    S.x = (vw - S.W) / 2; S.y = (vh - S.H) / 2; S.vw = vw; S.vh = vh;

    var u = Math.pow(Math.min(S.W / 951, S.H / 669), 0.5); S.u = Math.max(0.7, Math.min(1.12, u));
    var m = Math.round(8 + 8 * S.u), hole = duoFolded(vw, vh), none = !(e.l || e.t || e.r || e.b);
    S.l = Math.max(m, e.l + (e.l ? 4 : 0)); S.r = Math.max(m, e.r + (e.r ? 4 : 0)); S.t = Math.max(m - 2, e.t + (e.t ? 2 : 0)); S.b = Math.max(m, e.b + (e.b ? 2 : 0));
    S.hole = hole;
    S.tlx = hole ? Math.max(S.l, HOLE) : S.l; S.brx = hole ? Math.max(S.r, HOLE) : S.r;
    // 시각·배터리 표시가 오른쪽 위 구석에 겹쳐 올 수 있는 경우 (홈 화면 앱인데 여백이 0으로 올 때)
    var app1 = window.navigator.standalone === true;
    S.try = app1 && none && coarse() ? Math.max(S.t, Math.round(S.H * 0.22)) : S.t;
    S.pw = Math.round(Math.max(262, Math.min(400, (S.W - S.l - S.r) * 0.42)));
    ["l", "t", "r", "b", "tlx", "brx", "try", "pw", "W", "H"].forEach(function (k) { app.style.setProperty("--" + k, S[k] + "px"); });
    app.style.setProperty("--u", S.u.toFixed(3));
    app.classList.toggle("short", S.H < 540); app.classList.toggle("hole", hole); app.classList.toggle("tiny", S.H < 420 || S.W < 640);
    if (was !== S.W + "x" + S.H + rot + S.l + S.r) listeners.forEach(function (fn) { fn(); });
    GB.stage && GB.stage.resize();
  }
  // 손가락 자리(화면 좌표) → 게임 화면 좌표
  function toApp(cx, cy) {
    if (S.rot) return { x: cy - (S.vh - S.W) / 2, y: (S.vw + S.H) / 2 - cx };
    return { x: cx - S.x, y: cy - S.y };
  }

  function refreshHud() {
    var s = GB.state.get();
    document.getElementById("hud-day").textContent = (GB.ch && GB.ch.n() === 2 ? "2장 " : "") + (GB.ch ? GB.ch.dt() : s.day + "일차") + (S.H < 540 ? "" : " · " + s.phase);
    document.getElementById("hud-cash").textContent = GB.ui.won(s.cash);
    if (GB.guide) GB.guide.refresh();
  }

  function openSettings() {
    var ui = GB.ui;
    // 들어 보기: 폰에서 소리가 나는지 여기서 바로 확인해요
    var said = ui.el("div", { class: "panel-text snd-say", "aria-live": "polite" });
    var SAY = { sent: "폰으로 소리를 보냈어요. 안 들렸다면 '소리 시험'에서 들리는 방법을 골라 주세요.", off: "소리가 꺼져 있어요. '켜기'를 누르면 나요.", none: "소리를 못 켰어요. '소리 시험'에서 다른 방법을 골라 주세요." };
    function hear() { GB.sfx.test(function (r) { said.textContent = SAY[r]; said.classList.add("show"); }); }
    var content = ui.el("div", { class: "b-scroll", style: "gap:12px" }, [
      ui.el("div", { class: "panel-text", text: "소리" }),
      ui.segmented([{ label: "끄기", value: false }, { label: "켜기", value: true }], settings.sound !== false,
        function (v) { settings.sound = v; saveSettings(); GB.sfx.set(v); GB.music.sync(); said.classList.remove("show"); if (v) GB.sfx.play("good"); }),
      ui.el("div", { class: "panel-text", text: "소리 크기" }),
      ui.segmented([{ label: "작게", value: 0.3 }, { label: "보통", value: 0.6 }, { label: "크게", value: 1 }], settings.volume == null ? 0.6 : settings.volume,
        function (v) { settings.volume = v; saveSettings(); GB.music.sync(); GB.sfx.play("good"); }),
      ui.el("div", { class: "panel-text", text: "배경음악" }),
      ui.segmented([{ label: "끄기", value: 0 }, { label: "작게", value: 0.4 }, { label: "보통", value: 0.7 }, { label: "크게", value: 1.1 }], settings.musicVol == null ? 0.7 : settings.musicVol,
        function (v) { settings.musicVol = v; saveSettings(); GB.music.sync(); }),
      ui.el("div", { class: "panel-row" }, [ui.button("소리 들어 보기", hear, "small"), ui.button("소리 시험", function () { box.close(); GB.sndLab.open(document.getElementById("app"), function () {}); }, "small primary")]), said,
      ui.el("div", { class: "panel-row" }, [ui.button("효과음 듣기 (번호로 하나씩)", function () { box.close(); GB.cookLab.open(document.getElementById("app"), function () {}); }, "small")]),
      ui.el("div", { class: "panel-text", text: "전투 손 동작 (원에 맞춰 눌러 위력 0.85~1.2배)" }),
      ui.segmented([{ label: "끄기", value: false }, { label: "켜기", value: true }], settings.handMotion,
        function (v) { settings.handMotion = v; saveSettings(); }),
      ui.el("div", { class: "panel-text", text: "전투 연출" }),
      ui.segmented([{ label: "항상", value: "all" }, { label: "내 차례만", value: "mine" }, { label: "빠르게", value: "off" }], settings.btFx || "all",
        function (v) { settings.btFx = v; saveSettings(); }),
      ui.el("div", { class: "panel-text", text: "모두 움직이면 차례 저절로 끝내기" }),
      ui.segmented([{ label: "켜기", value: true }, { label: "끄기", value: false }], settings.btAutoEnd !== false,
        function (v) { settings.btAutoEnd = v; saveSettings(); }),
      ui.el("div", { class: "panel-text", text: "카메라 구멍 자리 비우기 (접는 아이폰을 접었을 때)" }),
      ui.segmented([{ label: "알아서", value: "auto" }, { label: "늘 비우기", value: "on" }, { label: "안 비우기", value: "off" }], settings.hole || "auto",
        function (v) { settings.hole = v; saveSettings(); apply(); }),
      ui.el("div", { class: "panel-text", text: GB.standalone ? "저장 옮기기 (사파리에서 하던 것 가져오기)" : "저장 옮기기 (홈 화면 앱이나 다른 폰으로)" }),
      ui.el("div", { class: "panel-row" }, [ui.button("저장 코드 복사", function () { box.close(); GB.carry.give(); }, "small"), ui.button("코드로 가져오기", function () { box.close(); GB.carry.take(); }, "small")]),
      GB.keep.has() ? ui.el("div", { class: "panel-text", text: "업데이트 전 저장 (" + GB.keep.label() + ")" }) : null,
      GB.keep.has() ? ui.el("div", { class: "panel-row" }, [ui.button("이 저장으로 되돌리기", function () { box.close(); GB.keep.open(); }, "small")]) : null,
      ui.el("div", { class: "panel-text", text: "화면 바로 가기 (만드는 중 확인용)" }),
      ui.el("div", { class: "panel-row" }, [
        ui.button("가게", function () { box.close(); if (GB.hunt) GB.hunt.bank(); GB.go("shop"); }, "small"),
        ui.button("조리", function () { box.close(); GB.go("cook", { from: "jump" }); }, "small"),
        ui.button("전투 연습", function () { box.close(); GB.trip.practice(GB.state.get().exp ? "hunt" : "day"); }, "small"),
        ui.button("보고", function () { box.close(); GB.go("settle"); }, "small"),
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
    if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener("change", function () { setTimeout(apply, 150); });
    apply();
  }

  return {
    init: init, apply: apply, save: saveSettings, refreshHud: refreshHud, openSettings: openSettings, toApp: toApp,
    mode: function () { return "landscape"; },
    safe: function () { return S; }, u: function () { return S.u; },
    settings: function () { return settings; }, saveSettings: saveSettings,
    onChange: function (fn) { listeners.push(fn); },
  };
})();
