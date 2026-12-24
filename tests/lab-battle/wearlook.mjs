// 미리보기 칸(300×340)에 마흔 벌이 다 들어가는지: 실제 draw 의 배율을 받아 셈
import fs from 'fs'; import vm from 'vm'; import path from 'path'; import {fileURLToPath} from 'url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'); let T=[],cur=[1,0,0,1,0,0],st=[],box; class Img{set src(v){this._s=v;setTimeout(()=>this.onload&&this.onload())}get src(){return this._s}}
const mul=(a,b)=>[a[0]*b[0],0,0,a[3]*b[3],a[0]*b[4]+a[4],a[3]*b[5]+a[5]];
const c={save(){st.push(cur)},restore(){cur=st.pop()},translate(x,y){cur=mul(cur,[1,0,0,1,x,y])},scale(x,y){cur=mul(cur,[x,0,0,y,0,0])},drawImage(im,sx,sy,sw,sh,dx,dy,dw,dh){if(!/out\//.test(im._s||''))return;const X=[cur[0]*dx+cur[4],cur[0]*(dx+dw)+cur[4]].sort((a,b)=>a-b),Y=[cur[3]*dy+cur[5],cur[3]*(dy+dh)+cur[5]];box=[X[0],Y[0],X[1],Y[1]]}};
const ctx=new Proxy(c,{get:(t,k)=>k in t?t[k]:()=>({addColorStop(){}}),set:(t,k,v)=>{t[k]=v;return true}});
const GB={config:{assetDir:'assets/'},stage:{requestDraw(){}},assets:{load:()=>({ok:false}),roundRect(){}},state:{get:()=>({gear:[],staff:{}})},crew:{gearOf:()=>({})}},W={GB,Image:Img,setTimeout,console,fetch:u=>Promise.resolve({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(root,u.split('?')[0]),'utf8'))})};W.window=W;vm.createContext(W);
for(const f of ['js/battle/data.js','js/battle/wear.js','js/sprites-data.js','js/sprites.js','js/battle2/data.js','js/battle2/dex.js','js/battle2/art-list.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),W);
const wait=()=>new Promise(r=>setTimeout(r,10));let m=[1e9,1e9,-1e9,-1e9];
for(const w of ['owner','nari','rock','ciel'])for(const o of GB.wear.LIST){const u={id:w,key:w,side:0,out:o},d=()=>GB.spr.battle(ctx,u,150,302,232,1,{vx:0,vy:1,out:o,act:{bare:1}});d();await wait();d();await wait();box=null;d();if(!box){console.log('없음',w,o);continue}m=[Math.min(m[0],box[0]),Math.min(m[1],box[1]),Math.max(m[2],box[2]),Math.max(m[3],box[3])];if(box[0]<0||box[1]<0||box[2]>300||box[3]>340)console.log('넘침',w,o,box.map(Math.round))}
console.log('가장 넓은 자리',m.map(Math.round));
