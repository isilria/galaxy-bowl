/* 몇 장인지와 장을 넘기는 일 (2장: 광장 입점 심사, 기획서 '2장: 광장 입점 심사')
   - 날짜는 1장부터 이어서 세요. 2장 = 29~56일. 화면에는 그 장 안의 날(1~28일차)로 보여요: GB.ch.dt(day)
   - 2장으로 넘어가면 1장 기록(갚은 빚, 별, 최고 기록)은 s.ch1 에 두고, s.repaid 는 2장 계약금을 낸 돈으로 다시 0부터
   - 첫날 아침 확장 공사(수조석 둘, 베스파 홰대석 둘) ₵6,000. 돈이 모자라면 도크가 모자란 만큼 빌려주고 2장 14일째에 20% 붙여 받아요 (사용자 12-26 "좋아, 그대로". 빌려주는 방식과 20%는 우리가 정함)
   - 2장 첫날 아침을 따로 저장해 두고(chapKey), '2장 1일차부터'는 거기서 다시 해요 */
GB.ch = (function () {
  function S() { return GB.state.get(); }
  function n() { return GB.state.chN(); }
  function C() { return GB.state.CH[n()]; }
  function d(day) { return (day == null ? S().day : day) - C().off; }      // 그 장 안의 날
  function dt(day) { return d(day) + "일차"; }
  function abs(cd) { return cd + C().off; }                               // 장 안의 날 → 이어 센 날
  // 낱말: 1장은 빚, 2장은 계약금
  var W1 = { debt: "빚", pay: "갚기", paid: "갚은 빚", left: "남은 빚", payDay: "갚는 날", early: "빚 미리 갚기", none: "남은 빚 없음", all: "다 갚았어요", total: "갚을 빚" },
      W2 = { debt: "계약금", pay: "내기", paid: "낸 계약금", left: "남은 계약금", payDay: "내는 날", early: "계약금 미리 내기", none: "남은 계약금 없음", all: "다 냈어요", total: "낼 계약금" };
  function w(k) { return (n() === 2 ? W2 : W1)[k]; }
  function races() { return GB.state.races(); }
  var KEY = "galaxy-bowl-ch2";
  function snap() { try { localStorage.setItem((GB.config.saveKey || "gb") + "-ch2", JSON.stringify(S())); } catch (e) {} }
  function chapSnap() { try { var r = localStorage.getItem((GB.config.saveKey || "gb") + "-ch2"); return r ? JSON.parse(r) : null; } catch (e) { return null; } }
  function backToChap() { var r = chapSnap(); if (!r) return false; try { localStorage.setItem(GB.config.saveKey, JSON.stringify(r)); localStorage.setItem(GB.config.weekKey, JSON.stringify(r)); } catch (e) {} return GB.state.load(); }
  // 1장을 마친 저장인가 (빚을 다 갚고 28일째 정산까지). 2장으로 넘어갈 수 있어요
  function canGo() { var s = S(); return n() === 1 && s.chap && !s.chap.fail && s.day >= 28 && s.settledDay === s.day && GB.crew.owed() <= 0; }      // 1장 빚(밀린 이자까지)을 다 갚아야 2장으로
  /* 2장으로: 하루를 넘기고, 1장 기록을 옮기고, 확장 공사 */
  function start() {
    var s = S(), R = GB.state.RULES; if (!canGo()) return false;
    if (s.settledDay === s.day) GB.state.newDay();
    s.ch1 = { repaid: s.repaid, chap: s.chap, best: s.best, lates: s.lates, endCash: s.cash, endDay: 28 };
    s.ch = 2; s.repaid = 0; s.lates = 0; s.lateFee = 0; s.overdue = 0; s.chap = null; s.best = null; s.failed = false; delete s.settledDay;
    if (s.day < 29) s.day = 29;
    ["maren", "vespa"].forEach(function (r) { if (s.rep[r] == null) s.rep[r] = GB.state.CH[2].newRep; });
    var fix = GB.state.CH[2].fix, lend = Math.max(0, fix - s.cash);
    if (lend) { GB.state.addCash(lend); s.loan = { day: abs(14), amt: Math.ceil(lend * 1.2 / 10) * 10, fix: true }; }
    GB.state.addCash(-fix); s.today.facility = (s.today.facility || 0) + fix; s.ch2 = { fixDay: s.day, lend: lend, rival: null, books: {}, inter: null };
    s.did.ch2 = false; GB.state.save(); GB.state.snapWeek(); snap(); return { fix: fix, lend: lend, back: s.loan && s.loan.fix ? s.loan.amt : 0 };
  }
  return { n: n, d: d, dt: dt, abs: abs, w: w, races: races, canGo: canGo, start: start, chapSnap: chapSnap, backToChap: backToChap };
})();
