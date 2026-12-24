// 1장 28일을 진짜 영업 코드로 끝까지 돌려서 빚·남은 돈·평판이 어디까지 가는지 재요 (화면은 안 그림)
// 쓰기: node weeks.mjs <방법> <판수> [포트]   방법 = idle 맡기기만 · idleTrip 맡기고 원정만 · mid 보통 · good 잘 하는 사람 · goodLate 잘하고 심야도
// 직접 조리는 "한 접시에 게임 시간 9초(진짜 30초쯤), ★3 받을 확률"로, 원정은 "그곳에서 나는 재료 열두어 개"로 어림
import c from '@sparticuz/chromium'; import {chromium} from 'playwright-core'; import {spawn} from 'child_process';
const [who='good',N='4',port='8400',extra='{}']=process.argv.slice(2), ROOT=process.env.ROOT||'/home/claude/galaxy-bowl';
const PLAN={ idle:{hand:0,trips:0,smart:0}, idleTrip:{hand:0,trips:3,smart:0}, mid:{hand:5,trips:3,s3:.6,smart:.5,care:1,wipe:.4}, good:{hand:12,trips:4,s3:.85,smart:1,care:1,tap:1,wipe:.8}, goodLate:{hand:12,trips:3,s3:.85,smart:1,care:1,tap:1,wipe:.8,late:2} }[who];
const srv=spawn('http-server',[ROOT,'-p',port,'-s','-c-1'],{stdio:'ignore',detached:true}); await new Promise(r=>setTimeout(r,1200));
const b=await chromium.launch({executablePath:await c.executablePath(),args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage'],headless:true}), p=await(await b.newContext({viewport:{width:844,height:390}})).newPage(), errs=[]; p.on('pageerror',e=>errs.push(e.message+(e.stack||'').split('\n')[1]));
await p.goto('http://localhost:'+port+'/'); await p.waitForTimeout(2500);
await p.evaluate(()=>{ GB.sfx.play=()=>{}; GB.ui.toast=()=>{}; window.requestAnimationFrame=()=>0; });
for(let i=0;i<+N;i++){ const r=await p.evaluate(P=>{
  const D=GB.data, st=GB.state, R=st.RULES, C=GB.crew; st.reset(); const log=[]; let failed=0;
  const buy=(id,n)=>{ const q=D.ING[id]; n=Math.min(Math.ceil(n),Math.floor(st.get().cash/q.price)); if(n>0){ st.addStock(id,n); st.addCash(-n*q.price); st.get().today.ingredient+=n*q.price; } };
  for(let d=1; d<=28; d++){
    const s=st.get(); st.newlyKnown(); if(P.some!=null) P.smart=Math.random()<P.some?.5:0;
    // 고용·이사·도구: 갚을 돈은 남겨 두고
    const due=GB.guide.due(), keep=due.left<=2?due.need:due.need*(1-due.left/8);
    const lastWeek=d>22;
    if(s.shopStage<3){ const t=GB.shops.target(); if(s.cash>=t.move+150+(s.shopStage===2?keep:0)&&d<20) GB.shops.move(); }
    if(s.shopStage>1){ const want=P.smart?['nari','rock','ciel','dodam','bandi','pebble']:['nari','rock','ciel']; const cap=s.shopStage===2?2:P.smart?5:3; C.applicants().filter(k=>want.includes(k)).sort((a,b)=>want.indexOf(a)-want.indexOf(b)).forEach(k=>{ if(st.hiredList().length<cap&&d<24) C.hire(k); }); }
    ['burner','oven','cold'].forEach(k=>{ const q=GB.shops.next(k); if(q&&!GB.shops.why(k)&&s.cash>=q.cost+200+keep&&!lastWeek) GB.shops.buy(k); });
    if(P.smart===1&&!s.fancySign&&s.shopStage>1&&s.cash>=R.fancySignCost+300+keep){ s.fancySign=true; st.addCash(-R.fancySignCost); s.today.facility+=R.fancySignCost; }
    if(P.care&&st.hiredList().length){ const lo=st.hiredList().sort((a,b)=>C.cond(a).mor-C.cond(b).mor)[0]; C.praise(lo); }
    if(P.gear&&d%3===0&&s.cash>=P.gear+250+(due.left<=2?due.need:0)){ st.addCash(-P.gear); s.today.gear=(s.today.gear||0)+P.gear; }      // 장비·물약 값 (전투 결과에는 안 넣음)
    // 원정
    if(P.trips&&!C.closed()&&(d%7)<=P.trips*7/7&&[1,2,4,6,3,5,0].indexOf(d%7)<P.trips&&C.cond('owner').fat<75&&s.cash>=30){
      const areas=GB.b2plan.LIST.filter(a=>GB.b2plan.AREA[a].day<=d&&s.cash>=GB.b2plan.AREA[a].fuel+30), hunt=Object.keys(D.ING).filter(id=>D.ING[id].where&&id!=='ing_king_crab');
      const score=a=>hunt.filter(id=>GB.hunt.from(id,a)).reduce((q,id)=>q+Math.max(0,8-(s.stock[id]||0))*(/potato|rat|crab|salt|pepper/.test(id)?(P.smart?1.6:1):1),0); const a=areas.sort((x,y)=>score(y)-score(x))[0];
      st.addCash(-GB.b2plan.AREA[a].fuel); s.today.fuel+=GB.b2plan.AREA[a].fuel; C.tripStart(['owner','nari']); const ids=hunt.filter(id=>GB.hunt.from(id,a)).sort((x,y)=>(s.stock[x]||0)-(s.stock[y]||0)); const n=P.smart?13:10;
      for(let i=0;i<n;i++){ const id=ids[Math.floor(Math.pow(Math.random(),1.3)*ids.length)], x=Math.random(); st.addStock(id,1,x<.2?3:x<.4?1:2); } }
    // 장보기
    const f=GB.scenes.shop._debug.forecast(); const q=st.shopping(f.expect+2); q.items.forEach(i=>buy(i.id,i.n));
    if(P.smart){ // 종족마다 딱 맞는 요리가 떨어지지 않게
      const menu=st.menu().map(m=>D.DISH[m.dish]).filter(x=>!x.kit); Object.keys(D.RACES).forEach(r=>{ const best=menu.filter(x=>x.taste[r]===2); let need=Math.ceil(f.expect*f.mix[r]*(P.smart===1?1.35:1)+1), guard=0; let have=best.reduce((a,x)=>a+st.servings(x),0);
        while(have<need&&guard++<40){ const m=best.filter(x=>Object.keys(x.need).every(id=>D.ING[id].market||(s.stock[id]||0)>=x.need[id])).sort((a,b)=>st.servings(a)-st.servings(b))[0]; if(!m) break; let can=true; Object.keys(m.need).forEach(id=>{ const k=m.need[id]*(st.servings(m)+1)-(s.stock[id]||0); if(k>0){ if(D.ING[id].market&&s.cash>D.ING[id].price*k+20) buy(id,k); else can=false; } }); if(!can) break; have++; } });
      if(P.smart===1){ const m=st.menu().map(x=>x.dish), mix=f.mix; s.sign=m.sort((a,b)=>{const v=x=>Object.keys(mix).reduce((q,r)=>q+(D.DISH[x].taste[r]===2?mix[r]:0),0);return v(b)-v(a);})[0]; } }
    // 저녁
    const run=(late)=>{ const rt=GB.scenes.shop._debug.rt(), hand0=late?Math.ceil(P.hand/3):P.hand; let used=0, busy=null, n=0; const dt=.1;
      while(rt.phase==='open'&&n++<12000){ GB.shopApi.tick(dt);
        if(P.wipe&&n%24===0){ const k=Object.keys(rt.dirtySeats).find(k=>GB.eve.wipable(rt,k)); if(k!=null&&Math.random()<P.wipe) GB.eve.wiped(rt,k,GB.shopApi.seat(k)); }
        if(P.tap&&n%20===0){ rt.workers.forEach(w=>{ if(GB.eve.smoking(w)&&Math.random()<.6) GB.eve.save(w,rt); }); rt.guests.forEach(g=>{ if(GB.eve.thirsty(g)&&Math.random()<.5) GB.eve.pour(g); }); }
        if(busy){ busy.t-=dt; if(busy.t<=0){ const t=GB.shopApi.ticket(busy.id); if(t){ if(t.cancel) GB.shopApi.drop(busy.id); else { const ok=Math.random()<P.s3, slip=Math.random()<GB.eve.slipChance(); const amt={}; if(t.req) amt[t.req.k]=Math.random()<(P.amt||P.s3)?t.req.lv:2; GB.shopApi.deliver(busy.id, ok&&!slip?3:Math.random()<(P.s2||.85)?2:1, amt); } } busy=null; } }
        else if(used<hand0&&n%5===0){ const l=GB.shopApi.tickets().filter(t=>t.st==='queue').sort((a,b)=>(b.gift?1:0)-(a.gift?1:0)||(st.get().rep[a.race]-(a.req?8:0))-(st.get().rep[b.race]-(b.req?8:0))); if(l.length&&GB.shopApi.take(l[0].id)){ used++; busy={id:l[0].id,t:9}; } } } };
    if(!C.closed()){ GB.scenes.shop.enter({}); GB.scenes.shop._debug.open(); run(false);
      let k; if(GB.reg&&(k=GB.reg.pending())){ GB.reg.told(k); }
      if(P.late&&GB.late.open()&&[2,5].includes(d%7)&&GB.late.after('owner',true)<95){ const q2=GB.late.peek(()=>st.shopping(GB.late.orders())); q2.items.forEach(i=>buy(i.id,i.n)); GB.scenes.shop._debug.openLate(['owner']); run(true); } }
    // 정산
    GB.scenes.settle.enter(); const bt=[...document.querySelectorAll('.balloon button')].find(x=>x.textContent.includes('급전 빌리기')); if(bt) bt.click(); else { const c=[...document.querySelectorAll('.balloon button')].pop(); if(c) c.click(); } GB.ui.closeAll&&GB.ui.closeAll(); document.querySelectorAll('.balloon').forEach(x=>x.remove&&x.remove());   // 닫힌 풍선은 0.26초 뒤에 지워지는데 여기서는 시간이 안 흘러요. 안 지우면 '급전 빌리기'를 날마다 다시 눌러 ₵1,000씩 공짜로 생겨요
    const T=s.today; if(d%7===0||d===28) log.push([d,s.shopStage,Math.round(s.cash),s.repaid,...Object.values(s.rep).map(Math.round),T.served,T.angry].join('/'));
    if(s.failed){ failed=d; break; }
    if(d<28) st.newDay();
  }
  const s=st.get(), F=r=>Math.round(s.rep[r]/20)>=4; return {day:s.day,failed,cash:Math.round(s.cash),repaid:s.repaid,rep:Object.values(s.rep).map(v=>Math.round(v)),stars:[s.repaid>=R.debtTotal,s.repaid>=R.debtTotal&&s.cash>=GB.chap.GOAL.cash,F('terran')&&F('krag')&&F('lumina')].map(Number).join(''),log:log.join('  ')};
 },Object.assign({},PLAN,JSON.parse(extra))); console.log(who,i,JSON.stringify(r)); }
console.log('ERR',errs.slice(0,3)); await b.close(); try{process.kill(-srv.pid)}catch(e){}
