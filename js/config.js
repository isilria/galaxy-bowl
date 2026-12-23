/* 은하 한 그릇 — 기본 설정 */
var GB = window.GB || {};
window.GB = GB;
GB.scenes = GB.scenes || {};   // 화면들 (js/scenes/*.js 가 여기에 등록)

GB.config = {
  name: "은하 한 그릇",
  version: "0.4.1",          // 3D로 빚은 캐릭터·몬스터 움직임 그림, 방 배경 그림
  // 화면 가로/세로 비율이 이 값보다 작으면 '세로 배치'(접은 폰·일반 폰 세로)
  // 크면 '가로 배치'(펼친 폰·폰 가로·PC). 기기에서 어색하면 이 숫자만 바꾸면 돼요.
  portraitRatio: 0.8,
  // 설정에서 배치를 강제로 고를 때 PC 화면 안에 보여 줄 틀 비율 (가로/세로)
  framePortrait: 9 / 16,
  frameLandscape: 16 / 10,
  saveKey: "galaxyBowl.save.v0",
  settingsKey: "galaxyBowl.settings.v0",
  // 그림 파일을 찾을 폴더. 파일 이름 = 에셋 주문서의 ID (예: assets/chr_owner_stand.png)
  assetDir: "assets/",
  assetExt: [".png", ".webp", ".jpg"],
};

// 맛보기: 주소 끝에 ?try=9 를 붙이면 9일차부터 해 보는 판이 열려요. 저장 자리가 따로라 하던 게임은 그대로예요
GB.config.tryDay = Math.min(27, +((/[?&]try=(\d+)/.exec(window.location.search) || [])[1] || 0));
if (GB.config.tryDay) GB.config.saveKey = "galaxyBowl.try.v0";

// 캔버스 글꼴 (CSS의 --font-body / --font-title 과 같은 순서)
GB.FONT_BODY = '"SebangGothic", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", system-ui, sans-serif';
GB.FONT_TITLE = '"DancingPeople", "Jua", ' + GB.FONT_BODY;   // 춤추는사람들 파일이 없으면 주아
GB.font = function (size, weight, title) { return (weight || 700) + " " + Math.round(size) + "px " + (title ? GB.FONT_TITLE : GB.FONT_BODY); };
