// 새 원정 처음부터: 시작 화면 → 1일차 → 원정 준비 → 맵 → 자동으로 끝까지 → 가방 → 저녁 영업
import {open} from './shot.mjs'; const [w,h,port,day,area,hole]=process.argv.slice(2); const O=`/home/claude/shots/T${w}-${day}-`; const T=await open({w:+w,h:+h,port:+port,q:'',dpr:1.5}),{p}=T; const sh=n=>p.screenshot({path:O+n+'.png'}); const ev=(f,a)=>p.evaluate(f,a), wait=n=>p.waitForTimeout(n);
await ev(h=>{const s=GB.layout.settings(); s.sound=false; s.btSpeed=3; if(h) s.hole='on'; GB.layout.apply();},hole||'');
await sh('0title'); await ev(d=>{GB.state.startAt(+d); if(+d>10){const s=GB.state.get(); ['owner','nari','rock'].forEach(k=>{s.party[k].lv=5; s.party[k].traits={3:'war'}}); GB.crew.hire('ciel'); s.party.ciel.lv=5; s.party.ciel.traits={3:'war'}; GB.state.save();} GB.go('day')},day); await wait(1800);
await ev(()=>GB.ui.closeAll()); await ev(()=>GB.go('hunt')); await wait(900); if(area){ await ev(a=>{GB.scenes.hunt._at(a); GB.scenes.hunt.panel();},area);} await wait(5200); await sh('2prep'); await ev(()=>{const q=document.getElementById('panel'); q.scrollTop=9999;}); await wait(300); await sh('3prep2');
const before=await ev(()=>({cash:GB.state.get().cash,stock:JSON.stringify(GB.state.get().stock)})); await p.getByText('원정 출발').tap(); await wait(3500); await sh('4map');
console.log('저장 크기',await ev(()=>localStorage.getItem('galaxyBowl.save.v0').length),'열쇠',await ev(()=>Object.keys(localStorage)));
// 자동으로
await ev(()=>{const D=GB.scenes.battle2._debug,b=D.b(); b.canAuto=true; b.auto=true; b.S.auto=true; GB.layout.settings().btSpeed=3; GB.layout.settings().btFx=false;});
await ev(()=>{const D=GB.scenes.battle2._debug,b=D.b(),R=GB.rules2; let g=0; while(!b.S.over&&g++<900){const st=R.aiStep(b.S); if(st)R.aiRun(b.S,st); else R.endTurn(b.S);} D.play([],null);}); await wait(1500); await sh('5end'); console.log('결과',await ev(()=>{const e=GB.state.get().exp;return JSON.stringify({area:e.area,t:e.t,first:e.first,fell:e.fell,res:{...e.res,loot:e.res.loot.length}})}));
await p.getByText('가방에 넣기').tap(); await wait(700); await sh('6bag'); if(await p.getByText('이대로 챙기기').count()) { await p.getByText('이대로 챙기기').tap(); await wait(600); }
for(let i=0;i<8&&await p.getByText('특기 고르기').count();i++){ await sh('6trait'); await p.locator('.choice').first().tap(); await wait(600); }
await sh('7home'); console.log(await ev(()=>document.querySelector('.balloon')?.innerText.replace(/\n/g,' | '))); await p.getByText('저녁 영업 준비하기').tap(); await wait(2500); await sh('8shop');
console.log(before.cash,await ev(()=>GB.state.get().cash+' '+GB.currentName+' exp:'+GB.state.get().exp),before.stock,await ev(()=>JSON.stringify(GB.state.get().stock)),'오류',T.errs); await T.close();
