/* 은하 한 그릇 — 기본 설정 */
var GB = window.GB || {};
window.GB = GB;
GB.scenes = GB.scenes || {};   // 화면들 (js/scenes/*.js 가 여기에 등록)

GB.config = {
  name: "은하 한 그릇",
  version: "0.9.8",          // 0.9.8: 여왕벌 꿀 산미 절임 조리 세 단계(8자 춤·열매 콕콕·가스 빼기, js/cook/steps2.js)·맛탕 시럽을 냄비 돌리기로. 0.9.7: 시장 왼쪽 탭 [재료 | 조리법](레시피북을 왼쪽으로, 장바구니 넓게)·0.9.4 새 요리 열 가지 조리를 세 단계로(뮤지나 안+클로드 안, js/cook/steps3.js). 0.9.6: SG씨 새 모습(팔다리 짧고 둥글게·곧은 팔·미간 노란 털·우쿨렐레). 0.9.5: 1장 우두머리 둘(철갑 대왕게·불꽃 도마뱀왕, js/chapter/boss1.js)·심야 문어 안주 셋(js/night/tako.js)·장비 공방 무기 그림을 전투와 같게·해랑·윙카 옷 그림. 0.9.4: 새 몹 일곱·새 요리 열 가지·단골 미라·2장 장비 셋·해랑·윙카 원정·마렌·베스파 소리·도크 늦은 도장. 0.9.3: 글자 오류(조사)·밤 실험 까만 화면·요리 중 사건 부르기·아이폰 효과음 늦음. 0.9.2: 손님 사건·주말 행사·종족 축제·이동상인 팝업스토어·평온한 날(js/event/event.js). 0.9.1: 마법 소리 30개(맥에서 고른 것, js/snd/spell.js). 0.9.0: 2장(광장 입점 심사), 연체 이자 2.5%, 2장 손동작 열 가지. 0.8.53: 캠핑 스탭밀·커피, 가방 24칸, 자동 평타, 연체 이자, 시장 장바구니, 전투 중 재료 가방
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
// 전투 시험판: ?lab=battle (js/lab-battle.js). 맵과 무기를 골라 싸움만 해 봐요
GB.config.labBattle = /[?&]lab=battle/.test(window.location.search);
// 심야 메뉴 연습판: ?lab=night (js/night/). 음료·칵테일·꼬치 만드는 손맛만 해 봐요. 본편에서는 가게를 한 번 옮긴 뒤 저녁을 마치면 열 수 있어요
GB.config.labNight = /[?&]lab=night/.test(window.location.search);
// 조리 단계 건너뛰기: ?jump=1 / 2 (0.9.7 새 요리 열 가지의 둘째·셋째 단계부터, 연습판에서 보기용)
GB.config.cookJump = +((/[?&]jump=(\d)/.exec(window.location.search) || [])[1] || 0);
// 장보기 시험판: ?lab=market (2장 12일차, 레시피북 진열, 시장 화면으로 바로). 저장 자리가 따로예요
GB.config.labMarket = /[?&]lab=market/.test(window.location.search); GB.config.labMarketSide = /lab=market-book/.test(window.location.search) ? "book" : "";
GB.config.weekKey = GB.config.tryDay ? "galaxyBowl.tryweek.v0" : "galaxyBowl.week.v0";
if (GB.config.lab || GB.config.labBattle || GB.config.labNight || GB.config.labMarket) GB.config.saveKey = "galaxyBowl.lab.v0";

// 캔버스 글꼴 (CSS의 --font-body / --font-title 과 같은 순서)
GB.FONT_BODY = '"SebangGothic", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", system-ui, sans-serif';
GB.FONT_TITLE = '"DancingPeople", "Jua", ' + GB.FONT_BODY;   // 춤추는사람들 파일이 없으면 주아
GB.font = function (size, weight, title) { return (weight || 700) + " " + Math.round(size) + "px " + (title ? GB.FONT_TITLE : GB.FONT_BODY); };
