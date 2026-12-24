// 저절로 오는지: 9일차부터 여러 날 넘기며 도크가 단골이 되고 요리를 배우기까지
import {open,btn,setup} from './lib.mjs'; const {p,errs,close}=await open({port:8107,q:''}); const W=t=>p.waitForTimeout(t);
try{ await setup(p,{day:9}); await W(1300); const log=[];
 for(let d=0;d<9;d++){ await p.evaluate(d=>{['ing_star_rice','ing_float_egg','ing_oil','ing_tube_milk','ing_meat'].forEach(i=>GB.state.addStock(i,15)); if(d>4){GB.state.addStock('ing_meteor_crab',1);GB.state.addStock('ing_mineral_salt',1);} GB.go('shop')},d); await W(700); await btn(p,'영업 시작'); await W(150);
  log.push(await p.evaluate(()=>{let n=0,seen=0,pal=0;while(n++<9000&&GB.shopApi.open()){GB.shopApi.tick(.1);const rt=GB.scenes.shop._debug.rt();if(rt.guests.some(g=>g.reg))seen=1;const t=rt.tickets.find(t=>t.gift&&t.st=='queue');if(t)GB.shopApi.deliver(t.id,2,{});}const r=GB.reg.of('dok');const o=GB.state.get().day+':'+(seen?'옴':'-')+' st'+r.st+' n'+r.n;if(GB.reg.pending())GB.reg.told('dok');GB.state.newDay();return o+' menu'+GB.state.menu().some(m=>m.dish=='dish_salt_crab');})); }
 console.log(log.join('\n'));
}catch(e){console.log('FAIL',e.message.slice(0,300))} console.log('ERR',errs); await close();
