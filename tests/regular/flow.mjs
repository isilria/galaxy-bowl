import {open,btn,setup} from './lib.mjs';
const [,,w='951',h='669',port='8101',tag='a']=process.argv; const {p,errs,close}=await open({w:+w,h:+h,port:+port,q:process.env.Q||''}); const S=n=>p.screenshot({path:`/tmp/w/s/${tag}_${n}.png`}); const W=t=>p.waitForTimeout(t);
const run=(sec,until)=>p.evaluate(([n,u])=>{const f=u&&new Function('rt','return '+u);for(let i=0;i<n*10;i++){const rt=GB.scenes.shop._debug.rt();if(!rt||rt.phase!=='open')return 'closed';if(f&&f(rt))return 'hit '+rt.t.toFixed(1);GB.shopApi.tick(.1);}return 'end '+GB.scenes.shop._debug.rt().t.toFixed(1)},[sec,until]);
const st=()=>p.evaluate(()=>JSON.stringify(GB.state.get().reg));
try{
 await S('0title'); await setup(p,{day:9,reg:{dok:{st:1,n:2,last:7,force:true}}}); await W(1800); await S('2day');
 await btn(p,'단골'); await W(600); await S('3book'); await btn(p,'닫기'); await W(400);
 await p.evaluate(()=>GB.go('shop')); await W(1500); await S('4prep'); await btn(p,'영업 시작'); await W(500);
 console.log(await run(90,'rt.guests.some(g=>g.reg)')); await W(700); await S('5arrive');
 console.log(await run(60,"rt.guests.some(g=>g.reg&&g.state=='waiting')")); await W(500); await S('6wait');
 await p.evaluate(()=>{const g=GB.scenes.shop._debug.rt().guests.find(g=>g.reg);GB.regUI.who(g)}); await W(500); await S('7who'); await btn(p,'닫기');
 console.log(await run(60,"rt.guests.some(g=>g.reg&&g.state=='leaving')")); await W(300); await S('8leave'); console.log(await st());
 console.log(await run(400)); await W(700); await S('9closed'); await btn(p,'이야기하기'); await W(1500); await S('10story'); for(let i=0;i<5;i++){ await p.evaluate(()=>document.querySelector('.reg-say').click()); await W(250); if(i==2) {await W(400);await S('11story');} }
 for(let i=0;i<8&&!(await p.evaluate(()=>!!document.querySelector('.reg-box')));i++){ await p.evaluate(()=>document.querySelector('.reg-say').click()); await W(150);} await W(600); await S('12ask'); await btn(p,'부탁 들어줄게요'); await W(1200); await S('13settle'); console.log(await st(), await p.evaluate(()=>GB.currentName));
 // 다음 날: 재료를 주고 부탁 요리
 await p.evaluate(()=>{GB.scenes.settle; GB.state.newDay(); GB.go('day')}); await W(1800); await S('14day'); await btn(p,'알겠어요').catch(()=>{}); await W(300);
 await p.evaluate(()=>{GB.state.addStock('ing_meteor_crab',2,3);GB.state.addStock('ing_mineral_salt',1);GB.go('shop')}); await W(1300); await S('15prep'); await btn(p,'영업 시작'); await W(400);
 console.log('gift', await run(60,"rt.tickets.some(t=>t.gift)")); await W(700); await S('16gift'); console.log(await p.evaluate(()=>JSON.stringify([GB.state.get().stock.ing_meteor_crab,GB.state.get().reg.dok.held])));
 await run(20); console.log('still queue', await p.evaluate(()=>GB.scenes.shop._debug.rt().tickets.filter(t=>t.gift).map(t=>t.st+t.guest.patience.toFixed(0)).join()));
 await p.evaluate(()=>document.querySelector('.tk.gift').click()); await W(1500); await S('17cook'); 
 await p.evaluate(()=>{const t=GB.scenes.shop._debug.rt().tickets.find(t=>t.gift);GB.shopApi.deliver(t.id,3,{});GB.go('shop',{})}); await W(900);
 console.log(await run(60,"rt.guests.some(g=>g.reg&&g.state=='leaving')")); await W(300); await S('18yes'); console.log(await st());
 await run(400); await W(500); await btn(p,'이야기하기'); await W(900); await btn(p,'건너뛰기'); await W(800); await S('19learn'); await btn(p,'좋아요'); await W(1200); console.log(await p.evaluate(()=>GB.currentName), await st(), await p.evaluate(()=>GB.state.unlocked(GB.data.DISH.dish_salt_crab)));
 await S('20settle'); await p.evaluate(()=>{GB.state.newDay(); GB.go('day')}); await W(2200); await S('21day'); await p.evaluate(()=>GB.regUI.book()); await W(500); await S('22book'); await p.evaluate(()=>document.querySelector('.reg-row').click()); await W(800); await S('23page'); await btn(p,'다시 보기'); await W(1300); await S('24again'); await btn(p,'건너뛰기'); await W(700); console.log(await p.evaluate(()=>GB.currentName));
}catch(e){console.log('FAIL',e.message); await S('fail')} console.log('ERR',errs); await close();
