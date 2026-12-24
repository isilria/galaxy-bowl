// 처음부터(new) 또는 옛 저장(old, 0.7.9에서 만든 것)으로 여러 날 이어 하기. node full.mjs <new|old> 날수 [너비 높이]
import {open,btn} from './shot.mjs'; const [mode='new',N='16',w='951',h='669']=process.argv.slice(2); const port=8300+Math.floor(Math.random()*90); let init=null;
const {p,errs,close}=await open({port,q:'',w:+w,h:+h,wait:1800}); const W=t=>p.waitForTimeout(t), E=(f,a)=>p.evaluate(f,a), S=n=>p.screenshot({path:`/tmp/w/s/full_${mode}_${n}.png`});
if(mode==='old'){ const {readFileSync}=await import('fs'); const sv=readFileSync('/tmp/w/old_save.json','utf8'); await E(s=>{localStorage.clear(); localStorage.setItem('galaxyBowl.save.v0',s)},sv); await p.reload(); await W(1800); }
const txt=()=>E(()=>document.querySelector('#panel')?.innerText.replace(/\s+/g,' ').slice(0,200)||''); const has=t=>E(t=>[...document.querySelectorAll('button')].some(b=>b.textContent.includes(t)&&b.offsetWidth),t);
const cl=async t=>{ if(await has(t)){ await btn(p,t); await W(450); return true;} return false; }; const fast=()=>E(()=>{ const D=GB.scenes.shop._debug; let n=0; while(D.rt()&&D.rt().phase==='open'&&n++<9000) GB.shopApi.tick(.08); return D.rt()&&D.rt().phase; });
await cl(mode==='old'?'이어 하기':'시작하기'); await W(1500); console.log('시작',await E(()=>GB.currentName+GB.state.get().day));
let lates=0, rests=0; for(let k=0;k<+N;k++){ let d=await E(()=>{const s=GB.state.get();return{day:s.day,sc:GB.currentName,cash:s.cash,stage:s.shopStage,closed:GB.crew.closed(),over:s.over}}); if(d.sc!=='day'&&d.sc!=='shop'){ console.log('화면',d.sc,await txt()); break; }
 for(let i=0;i<8;i++){ if(!(await E(()=>!!document.querySelector('.balloon')))) break; await E(()=>{const b=[...document.querySelectorAll('.balloon button')].pop(); b&&b.click()}); await W(350); }
 if(d.day===5&&mode==='new'){ await E(()=>{const s=GB.state.get(); s.cash=9000; GB.shops.move(); delete s.movedDay; s.cash=1500; ['nari','rock'].forEach(k=>{if(!s.staff[k].hired)GB.crew.hire(k)}); }); }
 if(d.day===9){ await E(()=>{GB.crew.cond('owner').fat=88}); }      // 지쳐서 심야까지 열면 다음 날 쉬기
 if(d.closed){ rests++; await S('closedday_'+d.day); }
 if(d.sc==='day'){ await E(()=>{ const s=GB.state.get(); const f=GB.scenes.shop._debug.forecast(); const q=GB.state.shopping(f.expect+3); q.items.forEach(i=>{ if(s.cash>i.n*GB.data.ING[i.id].price){GB.state.addStock(i.id,i.n); GB.state.addCash(-i.n*GB.data.ING[i.id].price);} }); GB.go('shop'); }); await W(700); }
 if(k===0) await S('prep'); if(d.closed){ console.log(d.day,'쉼',await txt()); await cl('하루 푹 쉬기'); }
 else { if(await has('영업 시작')) await btn(p,'영업 시작'); await W(300); await fast(); await W(600); 
  if(k===2){ await p.reload(); await W(1500); await cl('이어 하기'); await W(900); console.log('  저녁 뒤 껐다 켜기',await E(()=>GB.currentName+' '+GB.state.get().today.eveDone),await txt()); }
  if(await has('이야기하기')){ await btn(p,'이야기하기'); await W(900); await S('story_'+d.day); await cl('건너뛰기'); await W(700); for(let i=0;i<4;i++) await E(()=>{const b=[...document.querySelectorAll('.reg-box button,.balloon button')].pop(); b&&b.click()}).then(()=>W(300)); await W(700); console.log('  이야기 뒤',await E(()=>GB.currentName),await txt()); }
  if(await has('심야영업 정하기')&&(d.day%2||d.day===9)){ await btn(p,'심야영업 정하기'); await W(500); if(d.day===9) await S('warn'); await cl('재료 사기'); if(await has('불 켜기')){ await btn(p,'불 켜기'); await W(500); lates++; if(lates===2){ await E(()=>{for(let i=0;i<300;i++)GB.shopApi.tick(.08)}); await S('late'); await p.reload(); await W(1500); await cl('이어 하기'); await W(900); console.log('  심야 중 껐다 켜기',await E(()=>GB.currentName+' '+JSON.stringify(GB.state.get().today.late)),await txt()); } else await fast(); await W(500);} }
  await cl('지점장 보고 듣기'); }
 await W(500); const T=await E(()=>{const s=GB.state.get(),t=s.today;return JSON.stringify({매출:t.sales,심야:t.late&&t.late.sales,손님:t.served,돈:s.cash,피로:GB.crew.cond('owner').fat,rep:s.rep,sc:GB.currentName})}); console.log(d.day,T);
 for(let i=0;i<12&&(await E(()=>GB.currentName))==='settle';i++){ if(await cl('건너뛰기')) continue; await E(()=>{const b=[...document.querySelectorAll('.balloon button, #panel button')].filter(b=>b.offsetWidth&&/다음 날|하루 마|계속|닫기|확인|좋아|알겠|내일|마치|다음/.test(b.textContent)); const x=b.pop(); x&&x.click()}); await W(500);} await W(600); }
console.log('심야',lates,'쉰 날',rests,'끝',await E(()=>GB.currentName+GB.state.get().day),'ERR',errs.slice(0,4)); await S('end'); await close();
