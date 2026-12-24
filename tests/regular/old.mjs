// 0.7.x 저장(단골 자리가 없는)으로 이어 하기: 팔던 특별 요리는 남고, 아니면 잠기고, 이야기는 처음부터. 저장 코드·이번 주 다시도
import {open,btn} from './shot.mjs'; const {p,errs,close}=await open({port:8120,q:''}); const W=t=>p.waitForTimeout(t); const ok=(n,v)=>console.log(v?'OK  ':'나쁨',n);
const look=()=>p.evaluate(()=>{const s=GB.state.get(),m=GB.state.menu().map(q=>q.dish),D=GB.data.DISH;return {day:s.day,crab:GB.state.unlocked(D.dish_salt_crab),ice:GB.state.unlocked(D.dish_nebula_ice),menuCrab:m.includes('dish_salt_crab'),reg:s.reg}});
const make=(day,big,strip)=>p.evaluate(([day,big])=>{const r=GB.reg;GB.reg=null;GB.state.startAt(day);const s=GB.state.get();if(day<8){Object.keys(s.staff).forEach(k=>s.staff[k].hired=false)}if(big){s.shopStage=3;s.cold=1;s.cash=5000;GB.crew.hire('ciel')}GB.state.newlyKnown();GB.state.save();GB.state.snapWeek();GB.reg=r;for(const k of ['galaxyBowl.save.v0','galaxyBowl.week.v0']){const o=JSON.parse(localStorage.getItem(k));delete o.reg;localStorage.setItem(k,JSON.stringify(o));}},[day,big]);
try{
 await make(9,false); await p.reload(); await W(2500); let l=await look(); ok('바위돌 있는 저장: 소금구이 그대로',l.crab&&l.menuCrab&&l.reg.dok.free===true); ok('시엘 없는 저장: 빙수 잠김',!l.ice&&!l.reg.opal?.free);
 await btn(p,'이어 하기'); await W(1500); await p.evaluate(()=>GB.state.save()); await p.reload(); await W(2300); l=await look(); ok('다시 열어도 그대로',l.crab&&l.reg.dok.free===true);
 ok('이번 주 다시',await p.evaluate(()=>{GB.state.backToWeek();return GB.state.get().reg.dok.free===true}));
 const code=await p.evaluate(()=>GB.carry.pack()); ok('저장 코드',(await p.evaluate(c=>GB.carry.unpack(c).then(o=>o.s.day),code))===9);
 await make(16,true); await p.reload(); await W(2300); l=await look(); ok('둘 다 팔던 저장',l.crab&&l.ice&&l.reg.dok.free&&l.reg.opal.free);
 await make(5,false); await p.reload(); await W(2300); l=await look(); ok('요리사 없던 저장: 잠김',!l.crab&&!l.ice); ok('요리사를 고용해도 부탁 전엔 잠김',await p.evaluate(()=>{const s=GB.state.get();s.day=9;s.staff.rock.hired=true;s.known=[];return !GB.state.unlocked(GB.data.DISH.dish_salt_crab)&&GB.state.unlocked(GB.data.DISH.dish_lava_stew)}));
 // 이미 팔던 저장으로 이야기 끝까지
 await make(9,false); await p.reload(); await W(2300); await btn(p,'이어 하기'); await W(1300); await p.evaluate(()=>{Object.assign(GB.reg.of('dok'),{st:3,n:3,last:8});GB.state.addStock('ing_meteor_crab',4);GB.state.addStock('ing_mineral_salt',3);GB.go('shop')}); await W(1100); await btn(p,'영업 시작'); await W(300);
 const g=await p.evaluate(()=>{let i=0,cooked=0;while(i++<4000&&GB.shopApi.open()){GB.shopApi.tick(.1);const T=GB.scenes.shop._debug.rt().tickets,t=T.find(t=>t.gift);if(T.some(t=>!t.gift&&t.dish.id=='dish_salt_crab'))cooked=1;if(t&&t.st!='queue'&&t.st!='ready'&&t.st!='carry'&&t.st!='served')return 'staff '+t.st;if(t&&t.st=='queue'&&t.guest.patience<150)GB.shopApi.deliver(t.id,3,{});}return JSON.stringify([GB.reg.of('dok').st,cooked])}); ok('팔면서도 부탁은 따로 '+g,/^\[4/.test(g));
 await W(500); await btn(p,'이야기하기'); await W(900); await btn(p,'건너뛰기'); await W(700); await p.screenshot({path:'/tmp/w/s/old_box.png'}); await btn(p,'좋아요'); await W(900); ok('정산으로',await p.evaluate(()=>GB.currentName==='settle'));
 // 새 게임
 await p.evaluate(()=>{GB.state.reset();GB.go('day')}); await W(1400); l=await look(); ok('새 게임 1일차',l.day===1&&!l.crab); await p.screenshot({path:'/tmp/w/s/old_day1.png'});
}catch(e){console.log('FAIL',e.message.slice(0,300))} console.log('ERR',errs); await close();
