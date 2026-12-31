/* 직원 관리와 주간 정산 계산 (화면 없음) — 피로, 사기, 고용·해고, 팁 나눔, 입은 장비, 연체·급전
   수치는 state.js RULES 의 fat / mor 와 기획서 '피로와 사기', '직원 급여와 계약', '빚 갚기' 기준 */
GB.crew = (function () {
  function S() { return GB.state.get(); }
  function R() { return GB.state.RULES; }
  function D(k) { return GB.data.STAFF[k]; }
  function clamp(v) { return Math.max(0, Math.min(100, Math.round(v))); }

  // ── 피로·사기 ──
  function cond(k) { var c = S().cond; return c[k] || (c[k] = { fat: 0, mor: R().mor.start, tips: 0 }); }
  function tire(k, n) { var c = cond(k); c.fat = clamp(c.fat + n); }
  function cheer(k, n) { var c = cond(k); c.mor = clamp(c.mor + n); }
  function tired(k) { return cond(k).fat > R().fat.tired; }
  function team() { return ["owner"].concat(GB.state.hiredList()); }
  function off(k) { return S().rest[k] === S().day; }            // 쓰러졌거나 너무 지쳐서 오늘 쉬는 사람
  // 요리 솜씨·손놀림에 피로와 사기가 주는 영향
  function skill(k) { var c = cond(k), m = R().mor; return Math.max(0, D(k).skill + (k !== "owner" && c.mor >= m.high ? 0.08 : 0) - (k !== "owner" && c.mor < m.low ? 0.12 : 0) - (tired(k) ? 0.25 : 0)); }
  function speed(k) { return D(k).speed * GB.state.shopTrait(k) * (tired(k) ? 0.85 : 1); }
  // 오늘 저녁 그 종족 요리를 할 사람이 있나
  function cookHere(race) { var s = S(); return race === "any" || GB.state.hiredList().some(function (k) { return D(k).race === race && D(k).role === "요리사" && s.staff[k].role !== "쉬기" && !off(k); }); }
  function working() { var s = S(); return ["owner"].concat(GB.state.hiredList().filter(function (k) { return s.staff[k].role !== "쉬기" && !off(k); })); }

  function tripStart(party) { party.forEach(function (k) { if (k === "owner" || S().staff[k].hired) tire(k, R().fat.trip); }); }
  function restDay() { team().forEach(function (k) { tire(k, R().fat.rest); }); }
  // 지점장이 너무 지쳐서 오늘은 가게 문을 못 여는 날
  function closed() { return off("owner") || !!S().today.build; }      // 2장: 인테리어 공사하는 날도 (js/chapter/ch2.js)
  // 영업이 끝난 밤: 피로, 사기, 팁 나눔 몫
  function night() {
    var s = S(), f = R().fat, m = R().mor, L = s.today.late ? s.today.late.crew || [] : [], w = closed() ? [] : s.today.worked || working(), help = w.filter(function (k) { return k !== "owner"; });
    var pool = Math.round(s.today.tips * s.tipShare), each = help.length ? Math.floor(pool / help.length) : 0;
    team().forEach(function (k) {
      var on = w.indexOf(k) >= 0;
      tire(k, on ? f.evening : f.off);
      if (k !== "owner" && on) { cheer(k, m.work + m.tips[s.tipShare] + (tired(k) ? m.tired : 0)); cond(k).tips += each; }
      if (L.indexOf(k) >= 0) tire(k, f.late); else if (!(k === "owner" && s.today.lab)) tire(k, f.night);      // 심야에 선 사람은 더 지치고, 오늘 밤엔 안 풀려요. 밤 실험을 한 지점장도 안 풀려요
      if (s.day % 7 === 0) cond(k).fat = 0;
    });
    return each * help.length;
  }
  function morning() {              // 피로가 100이면 하루 쉬어요
    var s = S();
    team().forEach(function (k) { if (cond(k).fat >= 100) { s.rest[k] = s.day; tire(k, R().fat.rest); } });
  }
  function praise(k) { var s = S(); if (s.today.praised) return false; s.today.praised = k; cheer(k, R().mor.praise); GB.state.save(); return true; }
  function meal(id) {               // 직원 식사: 요리 하나를 같이 먹어요 (종족 입맛, 제일 좋아하는 요리는 두 배)
    var s = S(), d = GB.data.DISH[id], out = [];
    if (s.today.meal || GB.state.servings(d) < 1) return null;
    GB.state.takeFor(d); s.today.meal = id;
    GB.state.hiredList().forEach(function (k) { var n = D(k).like === id ? R().mor.meal[2] + 4 : R().mor.meal[d.taste[D(k).race]]; cheer(k, n); out.push({ k: k, n: n }); });
    GB.state.save(); return out;
  }
  function face(k) { var c = cond(k); return c.fat > R().fat.tired ? "😪" : c.mor >= R().mor.high ? "😄" : c.mor >= 50 ? "🙂" : c.mor >= R().mor.low ? "😐" : "😟"; }
  function blue() { return GB.state.hiredList().filter(function (k) { return cond(k).mor < R().mor.low; }); }

  // ── 고용 게시판 ──
  function open(k) { var s = S(), n = D(k).need || {}; if (!GB.shops.get().hire) return false; if (n.ch && GB.state.chN() < n.ch) return false; if (n.seen && s.seen[n.seen]) return true; return s.day >= (n.day || 0) || !!(n.rep && s.rep[n.rep[0]] >= n.rep[1]); }      // 2장 요리사는 2장부터 (윙카는 꽃가루를 처음 얻은 날에도)
  function people() { return Object.keys(GB.data.STAFF).filter(function (k) { return k !== "owner"; }); }
  function applicants() { return people().filter(function (k) { return !S().staff[k].hired && open(k) && !(S().staff[k].leftDay >= S().day); }); }
  function opens(k) { var d = D(k); return d.role === "요리사" ? GB.data.DISHES.filter(function (x) { return x.unlock.cook === d.race && (!x.unlock.cold || S().cold) && !x.unlock.ing && !(GB.reg && GB.reg.locks(x.id)); }) : []; }
  function hire(k) {
    var s = S(), st = s.staff[k];
    st.hired = true; st.hiredDay = s.day; delete st.leftDay; s.cond[k] = { fat: k === "nari" ? cond(k).fat : 0, mor: R().mor.start, tips: 0 };
    st.role = D(k).role === "서빙" ? "서빙" : freeStove(k);
    s.did.hire = true; GB.state.save();
  }
  function freeStove(k) {           // 비어 있는 조리대부터. 지점장이 서 있던 자리면 지점장이 비켜 줘요
    var s = S(), taken = {}, cold = s.cold ? ["냉각대"] : [], want = k === "dodam" ? ["화구", "화덕"].concat(cold) : D(k).race === "lumina" ? cold.concat(["화덕", "화구"]) : ["화덕", "화구"].concat(cold);
    GB.state.hiredList().forEach(function (x) { if (x !== k) taken[s.staff[x].role] = true; });
    var r = want.filter(function (w) { return !taken[w]; })[0] || "서빙", mine = s.ownerRole || "화구";
    if (r === mine) { var other = ["화구", "화덕"].filter(function (w) { return w !== r && !taken[w]; })[0]; s.ownerRole = other || "서빙"; }
    return r;
  }
  function fire(k) {                // 그 주 주급을 다 주고 보내요. 입은 장비는 두고 가요
    var s = S(), pay = D(k).wage + cond(k).tips;
    GB.state.addCash(-pay); s.today.fired = (s.today.fired || 0) + pay; leave(k); GB.state.save(); return pay;
  }
  function leave(k) { var s = S(); s.staff[k].hired = false; s.staff[k].leftDay = s.day; delete s.staff[k].hiredDay; delete s.cond[k]; if (k !== "nari") s.gear.forEach(function (g) { if (g.on === k) g.on = null; }); }

  // ── 장비 ──
  function gearOf(k) { var o = {}; (S().gear || []).forEach(function (g) { if (g.on === k) o[GB.bdata.GEAR[g.id].slot] = g; }); return o; }
  function weaponOf(k) { if (!GB.bdata.HERO[k]) return null; var g = gearOf(k).w; return g ? g.id : null; }
  function rec(k) { return Object.assign({}, S().party[k], { gear: gearOf(k) }); }           // 전투 계산에 넘기는 사람 기록
  function buyGear(id) { var s = S(), G = GB.bdata.GEAR[id], u = s.gear.reduce(function (a, g) { return Math.max(a, g.u); }, 0) + 1; GB.state.addCash(-G.cost); s.today.gear += G.cost; if (G.mat) Object.keys(G.mat).forEach(function (m) { s.stock[m] = Math.max(0, (s.stock[m] || 0) - G.mat[m]); }); var g = { u: u, id: id, lv: 0, on: null }; s.gear.push(g); s.did.gear = true; GB.state.save(); return g; }
  // 0.9.4: 돈과 함께 재료도 드는 장비(G.mat). 모자란 재료 [{id, need, have}]
  function matShort(id) { var s = S(), G = GB.bdata.GEAR[id]; return G && G.mat ? Object.keys(G.mat).filter(function (m) { return (s.stock[m] || 0) < G.mat[m]; }).map(function (m) { return { id: m, need: G.mat[m], have: s.stock[m] || 0 }; }) : []; }
  function matText(id) { var G = GB.bdata.GEAR[id]; return G && G.mat ? Object.keys(G.mat).map(function (m) { return GB.data.ING[m].name + " " + G.mat[m] + "개"; }).join(", ") : ""; }
  // 팔기: 산 값의 65%. 끼고 있던 사람은 벗고(무기는 처음 쓰던 것으로), 강화는 값에 안 들어가요. today.gear 는 산 돈에서 판 돈을 뺀 값, today.sold 는 판 돈(장부에 따로 보이려고)
  function sellPrice(g) { return Math.round(GB.bdata.GEAR[g.id].cost * R().gearSell); }
  function sellGear(g) { var s = S(), i = s.gear.indexOf(g), v; if (i < 0) return 0; v = sellPrice(g); g.on = null; s.gear.splice(i, 1); GB.state.addCash(v); s.today.gear -= v; s.today.sold = (s.today.sold || 0) + v; GB.state.save(); return v; }
  function wear(g, k) { var slot = GB.bdata.GEAR[g.id].slot; S().gear.forEach(function (x) { if (x.on === k && GB.bdata.GEAR[x.id].slot === slot) x.on = null; }); g.on = k; GB.state.save(); }
  // 강화 재료: 사냥 재료 2개 (제일 많은 것부터, 덜 좋은 것부터)
  function upMat() { var s = S(); return Object.keys(GB.data.ING).filter(function (id) { return GB.data.ING[id].where && id !== "ing_king_crab" && (s.stock[id] || 0) >= 2; }).sort(function (a, b) { return s.stock[b] - s.stock[a]; })[0] || null; }
  function upgrade(g) {
    var s = S(), cost = GB.bdata.UPCOST[g.lv], m = upMat(); if (g.lv >= 3 || !m || s.cash < cost) return false;
    for (var i = 0; i < 2; i++) { var q = s.starStock[m] || {}, mid = s.stock[m] - (q[1] || 0) - (q[3] || 0); s.stock[m]--; if (q[1] > 0) q[1]--; else if (mid <= 0 && q[3] > 0) q[3]--; }
    GB.state.addCash(-cost); s.today.gear += cost; g.lv++; GB.state.save(); return true;
  }

  // ── 한 주 정산 ──
  function slips() {                // 급여 명세서
    return GB.state.hiredList().map(function (k) { var b = GB.state.wageOf(k), t = cond(k).tips; return { k: k, name: D(k).name, base: b, part: b < D(k).wage, tips: t, sum: b + t }; });
  }
  function bills(day) {             // 그날 나갈 돈 (임대료, 주급, 급전)
    var s = S(), out = [];
    if (day % 7 === 0) {
      out.push({ name: "이번 주 임대료", v: GB.shops.get().rent });
      var w = slips().reduce(function (a, x) { return a + x.sum; }, 0); if (w) out.push({ name: "직원 급여 (주급 + 팁 나눔)", v: w, slip: true });
      if (s.loan && s.loan.day <= day) out.push({ name: s.loan.fix ? "확장 공사 외상 (도크)" : "도크에게 빌린 급전", v: s.loan.amt, loan: true });
    }
    return out;
  }
  function dueOn(day) {             // 그날 갚을 빚 { debt: 원금, fee: 연체료 }
    var s = S(), left = R().debtTotal - s.repaid;
    if (left <= 0) return { debt: 0, fee: 0 };
    if (day >= R().lastDay) return { debt: left, fee: s.lateFee || 0 };
    if (R().dueDays.indexOf(day) >= 0) return { debt: Math.min(left, R().duePay[day] + (s.overdue || 0)), fee: s.lateFee || 0 };      // 지난번에 못 갚은 원금도 같이
    return { debt: 0, fee: 0 };
  }
  // 빚 갚기: 연체 이자부터, 그다음 원금(기한 지난 것부터). 정산의 모자란 날과 '빚 미리 갚기'가 같이 써요. 돌려주는 값 = 실제로 낸 돈
  function payIn(n) { var s = S(), fee = Math.min(n, s.lateFee || 0), prin = Math.min(n - fee, R().debtTotal - s.repaid); s.lateFee = (s.lateFee || 0) - fee; s.repaid += prin; s.overdue = Math.max(0, (s.overdue || 0) - prin); return { fee: fee, prin: prin, n: fee + prin }; }
  function owed() { var s = S(); return Math.max(0, R().debtTotal - s.repaid) + (s.lateFee || 0); }
  function payDebt(n) { var s = S(); n = Math.min(n, s.cash, owed()); if (n <= 0) return 0; var p = payIn(n); GB.state.addCash(-p.n); s.today.extraPay = (s.today.extraPay || 0) + p.n; GB.state.save(); GB.layout.refreshHud(); return p.n; }
  // 밤마다 붙는 연체 이자 (기한이 지난 원금에만)
  function interest() { var s = S(), o = s.overdue || 0; if (o <= 0) return 0; var i = Math.max(1, Math.ceil(o * R().lateRate)); s.lateFee = (s.lateFee || 0) + i; s.today.interest = i; return i; }

  return { cond: cond, tire: tire, cheer: cheer, tired: tired, team: team, off: off, closed: closed, skill: skill, speed: speed, cookHere: cookHere, working: working, tripStart: tripStart, restDay: restDay, night: night, morning: morning,
           praise: praise, meal: meal, face: face, blue: blue, people: people, open: open, applicants: applicants, opens: opens, hire: hire, fire: fire, leave: leave, freeStove: freeStove,
           matShort: matShort, matText: matText, gearOf: gearOf, weaponOf: weaponOf, rec: rec, buyGear: buyGear, sellPrice: sellPrice, sellGear: sellGear, wear: wear, upMat: upMat, upgrade: upgrade, slips: slips, bills: bills, dueOn: dueOn, payDebt: payDebt, payIn: payIn, owed: owed, interest: interest };
})();
