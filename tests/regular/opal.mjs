import {open,btn,setup} from './lib.mjs';
const [,,w='736',h='414',port='8102',tag='o',hole='']=process.argv; const {p,errs,close}=await open({w:+w,h:+h,port:+port,q:'',init:hole?`localStorage.setItem('galaxyBowl.settings.v0',JSON.stringify({hole:'on'}))`:''}); const S=n=>p.screenshot({path:`/tmp/w/s/${tag}_${n}.png`}); const W=t=>p.waitForTimeout(t);
const run=(sec,until)=>p.evaluate(([n,u])=>{const f=u&&new Function('rt','return '+u);for(let i=0;i<n*10;i++){const rt=GB.scenes.shop._debug.rt();if(!rt||rt.phase!=='open')return 'closed';if(f&&f(rt))return 'hit '+rt.t.toFixed(1);GB.shopApi.tick(.1);}return 'end '+GB.scenes.shop._debug.rt().t.toFixed(1)},[sec,until]);
const st=()=>p.evaluate(()=>JSON.stringify([GB.state.get().day,GB.state.get().shopStage,GB.state.get().cash,GB.state.get().reg.opal]));
try{
 await setup(p,{day:16,big:1,reg:{dok:{st:5,n:3,last:14},opal:{st:1,n:2,last:14,force:true}},stock:{ing_nebula_honey:4,ing_ice_crystal:3,ing_star_rice:8,ing_oil:5}}); await W(1800); console.log(await st()); await S('2day'); await btn(p,'알겠어요').catch(()=>{}); await W(300); await btn(p,'단골'); await W(500); await S('3book');
 await p.evaluate(()=>GB.go('shop')); await W(1300); await S('4prep'); await btn(p,'영업 시작'); await W(400);
 console.log(await run(90,"rt.guests.some(g=>g.reg=='opal')")); await W(600); await S('5arrive'); console.log(await run(300,"rt.guests.some(g=>g.reg=='opal'&&g.state=='leaving')")); await W(200); await S('6leave');
 console.log(await run(400), await st()); await W(400); await S('7closed'); await btn(p,'이야기하기'); await W(3200); await S('8story'); await btn(p,'건너뛰기'); await W(700); await S('9ask'); await btn(p,'부탁 들어'); await W(900);
 await p.evaluate(()=>{GB.state.newDay();GB.go('day')}); await W(1500); await btn(p,'알겠어요').catch(()=>{}); await W(300); await p.evaluate(()=>GB.go('market')); await W(900); await S('10market');
 await p.evaluate(()=>{GB.state.addStock('ing_crystal_fruit',2);GB.state.addStock('ing_nebula_honey',1);GB.state.addStock('ing_ice_crystal',1);GB.go('shop')}); await W(1000); await btn(p,'영업 시작'); await W(300);
 // 1) 별 하나 → 재료가 돌아오고 다시
 const stock=()=>p.evaluate(()=>['ing_crystal_fruit','ing_nebula_honey','ing_ice_crystal'].map(i=>GB.state.get().stock[i]).join());
 console.log('gift', await run(60,"rt.tickets.some(t=>t.gift)"), await stock()); await W(500); await S('11gift');
 await p.evaluate(()=>{const t=GB.scenes.shop._debug.rt().tickets.find(t=>t.gift);GB.shopApi.deliver(t.id,1,{})}); console.log(await run(60,"rt.guests.some(g=>g.reg=='opal'&&g.state=='leaving')"), await st(), await stock()); await W(300); await S('12no');
 console.log(await run(500), await p.evaluate(()=>GB.reg.pending())); await p.evaluate(()=>{GB.state.newDay();GB.go('shop')}); await W(1000); await btn(p,'영업 시작'); await W(300); console.log('gift2', await run(60,"rt.tickets.some(t=>t.gift)"));
 // 2) 안 만들면 화내지 않고 간다
 const ang=await p.evaluate(()=>GB.state.get().today.angry); console.log(await run(300,"rt.guests.some(g=>g.reg=='opal'&&g.state=='leaving')"), await st(), await stock(), 'rep angry before',ang); console.log(await run(500));
 // 3) 도중에 앱을 닫았다 열기
 await p.evaluate(()=>{GB.state.newDay();GB.go('shop')}); await W(900); await btn(p,'영업 시작'); await W(300); await run(20); await p.evaluate(()=>GB.state.save()); await p.reload(); await W(2200); await btn(p,'이어 하기'); await W(1200); console.log('다시 연 뒤', await stock(), await st());
 // 4) 성공
 await p.evaluate(()=>GB.go('shop')); await W(900); await btn(p,'영업 시작'); await W(300); console.log('gift4', await run(60,"rt.tickets.some(t=>t.gift)")); await p.evaluate(()=>{const t=GB.scenes.shop._debug.rt().tickets.find(t=>t.gift);GB.shopApi.deliver(t.id,3,{})}); await run(20,"rt.guests.some(g=>g.reg=='opal'&&g.state=='eating')"); await p.evaluate(()=>{const b=GB.scenes.shop._debug.rt(); }); await btn(p,'마감'); await W(500); await btn(p,'닫기'); await W(500); console.log('먹는 중에 마감', await st()); await btn(p,'이야기하기'); await W(3000); await S('13story2'); await btn(p,'건너뛰기'); await W(700); await S('14learn');
}catch(e){console.log('FAIL',e.message); await S('fail')} console.log('ERR',errs); await close();
