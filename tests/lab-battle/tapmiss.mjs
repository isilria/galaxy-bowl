// 갈 칸·칠 적을 손가락으로 눌렀을 때 몇 번이나 엉뚱하게 되나. node tapmiss.mjs <port> [w h]
import {open} from './shot.mjs'; const [port,w=678,h=466]=process.argv.slice(2).map(Number); const T=await open({w,h,port,wait:1500,dpr:1}),{p}=T,B=(f,x)=>p.evaluate(f,x); const sum={};
await B(()=>{const s=GB.layout.settings(); s.sound=false; s.btFx='off'; s.btSpeed=3; s.btAutoEnd=false; s.hole='on'; GB.layout.apply(); GB.state.get().tips.battle2=true; GB.scenes.labBattle._o.nx=true;});
for(let m=0;m<6;m++) for(const near of [0,1]){ await B(()=>GB.go('labBattle')); await p.waitForTimeout(250); await B(m=>{document.querySelectorAll('.lb-c button')[m].click()},m); await p.waitForTimeout(900);
 const r=await B(({near,m})=>{ const D=GB.scenes.battle2._debug,b=D.b(),R=GB.rules2,V=GB.b2view,S=b.S,sc=GB.scenes.battle2,out={}; let rnd=R.seeded(m*7+near+1); const add=(k,v)=>{out[k]=(out[k]||0)+(v==null?1:v)};
  if(near){ // 몬스터 무리 옆에 뭉쳐 싸우는 중
   const g=R.alive(S,1).filter(x=>x.grp===1); g.forEach(x=>x.awake=true); const free=[]; for(let x=0;x<24;x++)for(let y=0;y<18;y++){const c={x,y};if(S.cover[R.key(x,y)]||R.at(S,x,y)||R.ter(S,c)==='deep')continue;const d=Math.min(...g.map(q=>R.dist(q,c)));if(d>=1&&d<=3)free.push({x,y,d})} R.alive(S,0).forEach(u=>{const c=free.splice(Math.floor(rnd()*free.length),1)[0];u.x=c.x;u.y=c.y});}
  const gauss=()=>{let a=0;for(let i=0;i<6;i++)a+=rnd();return (a-3)/0.707};
  R.alive(S,0).forEach(u=>{ D.select(u); V.look(u.x,u.y); b.camT=null; const re=Object.assign({},b.reach);
   Object.keys(re).forEach(k=>{ if(!re[k].d||re[k].noStop) return; const q=R.un(k),c=V.xy(q.x,q.y),f=GB.layout.safe(); for(let j=0;j<3;j++){ const x=c.x+gauss()*7,y=c.y+gauss()*5; const px=f.rot?[(f.vw+f.H)/2-y,x+(f.vh-f.W)/2]:[x+f.x,y+f.y]; const el=document.elementFromPoint(px[0],px[1]); if(!el) continue; if(el.id!=='stage'){add('이동 단추에 가림');continue}
     b.pend=null;b.mode=null;b.menu=null; D.select(u); b.camT=null; sc.tap(x,y); const z=b.pend; add('이동 전체'); if(z&&z.kind==='move'){ if(z.k===k) add('이동 맞음'); else {const o=R.un(z.k); add(Math.abs(o.x-q.x)+Math.abs(o.y-q.y)<=1?'이동 옆 칸':'이동 딴 칸')} } else add('이동 안 됨 '+(b.menu?'원판':z?z.kind:b.sel!==u.uid?'다른 사람':'없음')); }});
   b.pend=null;b.mode=null;b.menu=null;
   // 공격: 닿는 적을 몸 가운데로 누르기
   R.alive(S,1).forEach(e=>{ const sp=R.weaponSpec(u); if(!R.inRange(S,u,e,sp)||u.ap<R.atkCost(u)) return; const c=V.xy(e.x,e.y); for(let j=0;j<9;j++){ const x=c.x+gauss()*7,y=c.y-V.g.s*0.3+gauss()*7; b.pend=null;b.mode=null;b.menu=null;D.select(u);b.camT=null; sc.tap(x,y); const z=b.pend; add('공격 전체'); add(z&&z.kind==='foe'&&z.t===e.uid?'공격 맞음':'공격 '+(z?z.kind+(z.t?' 다른 적':''):b.menu?'원판':'없음')); }});
  }); return out; },{near,m}); for(const k in r) sum[(near?'붙어서 ':'조용할 때 ')+k]=(sum[(near?'붙어서 ':'조용할 때 ')+k]||0)+r[k]; }
console.log(JSON.stringify(sum,null,1),T.errs.slice(0,2)); await T.close();
