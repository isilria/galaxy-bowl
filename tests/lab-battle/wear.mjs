// 입는 옷 시험 (브라우저 없이): 능력치가 더해지는지, 옷 그림을 입은 사람 것만 받는지, 동작마다 그림이 있는지. node tests/lab-battle/wear.mjs
import fs from 'fs'; import vm from 'vm'; import path from 'path'; import {fileURLToPath} from 'url';
// 특정 옷만: node wear.mjs gown,qipao
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'), got=[], drawn=[]; let bad=0; const ok=(c,m)=>{ if(!c){bad++;console.log('틀림:',m)} };
class Img{ set src(v){ this._s=v; got.push(v); const f=v.split('?')[0]; this.ok=fs.existsSync(path.join(root,f)); setTimeout(()=>this.ok?this.onload&&this.onload():this.onerror&&this.onerror()); } get src(){return this._s} }
const noop=()=>{}, ctx=new Proxy({},{get:(t,k)=>k==='drawImage'?(im,...a)=>drawn.push([im._s,a]):k==='getTransform'?()=>({a:1,b:0,c:0,d:1,e:0,f:0,inverse(){return this}}):k in t?t[k]:noop,set:(t,k,v)=>{t[k]=v;return true}});
const gear=[], GB={config:{assetDir:'assets/',assetExt:['.png','.webp']},stage:{requestDraw:noop},assets:{load:()=>({ok:false}),roundRect:noop},state:{get:()=>({gear,staff:{rock:{hired:true},ciel:{hired:true}}})}};
const W={GB,Image:Img,setTimeout,console,fetch:u=>{got.push(u);const f=path.join(root,u.split('?')[0]);return Promise.resolve({ok:fs.existsSync(f),json:async()=>JSON.parse(fs.readFileSync(f,'utf8'))})}}; W.window=W; vm.createContext(W);
for(const f of ['js/battle/data.js','js/battle/wear.js','js/sprites-data.js','js/chapter/art3.js','js/sprites.js','js/battle2/data.js','js/battle2/dex.js','js/battle2/art-list.js','js/battle2/rules.js']) vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),W,{filename:f});
GB.crew={gearOf:k=>{const o={};gear.forEach(g=>{if(g.on===k)o[GB.bdata.GEAR[g.id].slot]=g});return o},weaponOf:()=>null};
const all=o=>Object.values(o).flatMap(v=>v&&typeof v==='object'?(Array.isArray(v.h)&&v.theme?[v]:all(v)):[]), map=all(GB.b2data)[0]; const enter=(rec)=>GB.rules2.create({map,party:[{key:'nari',rec}],week:1,seed:4}).units[0];
const wait=()=>new Promise(r=>setTimeout(r,30)), R=GB.rules2, B=GB.b2dex;
for(const k of GB.wear.LIST){ const id='gear_out_'+k, d=B.GEAR[id]; ok(d&&d.slot==='a'&&d.cost>0,id+' 목록'); ok(fs.existsSync(path.join(root,'assets',id+'.webp')),id+' 단추 그림');
  const a=R.heroStats('nari',{lv:3}), b=R.heroStats('nari',{lv:3,gear:{a:{id,lv:2}}}); ok(b.def-a.def===d.def+2,k+' 방어'); for(const [q,w] of [['max','hp'],['atk','atk'],['mag','mag'],['res','res'],['luk','luk'],['mv','mv']]) ok(b[q]-a[q]===(d[w]||0),k+' '+q);
  ok(enter({lv:3,gear:{a:{id,lv:0}}}).out===k,k+' 전투에 들고 가기'); }
ok(enter({lv:1,gear:{a:{id:'gear_vest',lv:0}}}).out===null,'조끼는 모습이 그대로');
const acts=[{},{k:'m',p:.4},{k:'a',p:.4},{k:'a',p:.4,c:.3},{k:'h',p:.2},{k:'t',p:.2},{k:'j',p:0},...['sword','whip','fist','gun','snipe','magic'].map(pose=>({k:'p',pose,p:.5}))];
let n=0; for(const who of (process.env.WHO||'owner,nari,rock,ciel').split(',')) for(const out of (process.argv[2]||GB.wear.LIST.join()).split(',')){ const u={key:who,uid:who,side:0,out}; got.length=0;
  const draw=(o)=>{drawn.length=0; return GB.spr.battle(ctx,u,0,0,100,1,Object.assign({vx:1,vy:0,iso:true,out,weapon:null},o))};
  draw({}); await wait(); await wait(); GB.spr.need(u,'w'); GB.spr.need(u,'p'); await wait();
  ok(got.filter(q=>/out\//.test(q)).every(q=>q.includes('/'+who+'_'+out)),who+' '+out+' 다른 옷을 받음');
  for(const [vx,vy] of [[1,0],[-1,0],[0,1],[0,-1]]) for(const a of [...acts,'sleep','tired','tiredwalk']){ const o=a==='sleep'?{sleep:true}:a==='tired'?{tired:true}:a==='tiredwalk'?{tired:true,act:{k:'m',p:.3}}:{act:a}; let r; try{r=draw({vx,vy,...o})}catch(e){r='오류 '+e.message} n++; const im=drawn.filter(q=>/spr\//.test(q[0]||'')); ok(r===true&&im.length&&im.every(q=>q[0].includes('spr/out/'+who+'_'+out+'_')&&q[1].every(Number.isFinite)),`${who} ${out} ${JSON.stringify(o)} ${r} ${im.map(q=>q[0])}`); }
}
gear.push({u:1,id:'gear_out_gown',on:'ciel',lv:0}); GB.spr.trim(); got.length=0; GB.spr.dressed('ciel','gown'); ok(!got.length,'입은 옷은 놓지 않음'); GB.spr.dressed('nari','gown'); ok(got.length===1,'안 입은 옷은 놓아줌');
console.log(bad?`틀린 것 ${bad}`:`모두 맞음 (그리기 ${n}번)`); process.exit(bad?1:0);
