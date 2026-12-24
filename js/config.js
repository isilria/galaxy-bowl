/* 은하 한 그릇 — 기본 설정 */
var GB = window.GB || {};
window.GB = GB;
GB.scenes = GB.scenes || {};   // 화면들 (js/scenes/*.js 가 여기에 등록)

GB.config = {
  name: "은하 한 그릇",
  version: "0.7.7",          // 단골 시험판(?reg=1). 새 원정 해 보기(?trip=1), 전투 시험판(?lab=battle)은 그대로, 본편은 0.7.6 그대로
  saveKey: "galaxyBowl.save.v0",
  settingsKey: "galaxyBowl.settings.v0",
  // 그림 파일을 찾을 폴더. 파일 이름 = 에셋 주문서의 ID (예: assets/chr_owner_stand.png)
  assetDir: "assets/",
  assetExt: [".png", ".webp", ".jpg"],
};

// 맛보기: 주소 끝에 ?try=9 를 붙이면 9일차부터 해 보는 판이 열려요. 저장 자리가 따로라 하던 게임은 그대로예요
GB.config.tryDay = Math.min(27, +((/[?&]try=(\d+)/.exec(window.location.search) || [])[1] || 0));
if (GB.config.tryDay) GB.config.saveKey = "galaxyBowl.try.v0";
// 조작 시험판: ?lab=1 (js/lab.js). 여기도 저장 자리가 따로예요
GB.config.lab = /[?&]lab=1/.test(window.location.search);
// 전투 시험판: ?lab=battle (js/lab-battle.js, js/battle2/). 본편 전투는 그대로예요
GB.config.labBattle = /[?&]lab=battle/.test(window.location.search);
// 새 원정 해 보기: ?trip=1 (js/battle2/trip.js). 원정이 새 전투 맵으로 바뀐 게임을 저장 자리를 따로 두고 해 봐요. 본편은 그대로예요
GB.config.trip = /[?&]trip=1/.test(window.location.search) && !GB.config.tryDay;
if (GB.config.trip) GB.config.saveKey = "galaxyBowl.trip.v0";
// 단골 시험판: ?reg=1 (js/regular/). 단골이 오고, 이야기를 들려주고, 부탁을 들어주면 특별 요리를 배워요. 저장 자리가 따로라 본편은 그대로예요
GB.config.reg = /[?&]reg=1/.test(window.location.search) && !GB.config.tryDay && !GB.config.trip;
if (GB.config.reg) GB.config.saveKey = "galaxyBowl.reg.v0";
// 저녁 시험판: ?eve=1 (js/evening/). 지치면 직접 조리에서 가끔 삐끗하고, 맡긴 요리가 가끔 타요. 저장 자리가 따로라 본편은 그대로예요
GB.config.eve = /[?&]eve=1/.test(window.location.search) && !GB.config.tryDay && !GB.config.trip && !GB.config.reg;
if (GB.config.eve) GB.config.saveKey = "galaxyBowl.eve.v0";
GB.config.weekKey = GB.config.eve ? "galaxyBowl.eveweek.v0" : GB.config.reg ? "galaxyBowl.regweek.v0" : GB.config.trip ? "galaxyBowl.tripweek.v0" : GB.config.tryDay ? "galaxyBowl.tryweek.v0" : "galaxyBowl.week.v0";
if (GB.config.lab || GB.config.labBattle) GB.config.saveKey = "galaxyBowl.lab.v0";

// 캔버스 글꼴 (CSS의 --font-body / --font-title 과 같은 순서)
GB.FONT_BODY = '"SebangGothic", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", system-ui, sans-serif';
GB.FONT_TITLE = '"DancingPeople", "Jua", ' + GB.FONT_BODY;   // 춤추는사람들 파일이 없으면 주아
GB.font = function (size, weight, title) { return (weight || 700) + " " + Math.round(size) + "px " + (title ? GB.FONT_TITLE : GB.FONT_BODY); };
