// 심야 메뉴 그림 찍기: node icons.mjs → /tmp/w/ic/*.png
import {open} from './shot.mjs'; import fs from 'fs'; fs.mkdirSync('/tmp/w/ic',{recursive:true});
const {p,errs,close}=await open({port:8461,q:'?lab=night',w:900,h:420,wait:3500});
const out=await p.evaluate(async()=>{ const N=GB.night,D=N.data,A=N.art,O={},wait=ms=>new Promise(r=>setTimeout(r,ms)); const mk=(w,h,f)=>{const q=document.createElement('canvas');q.width=w;q.height=h;f(q.getContext('2d'));return q.toDataURL('image/png');};
 const cup=(d,free)=>c=>{ const X={kind:d.kind,glass:d.glass||'coupe',g:free?['star']:[d.g],fill:d.soda?.56:.82,top:d.soda?.28:0,foam:d.kind==='drink',col:free?'#d9b8ff':d.mix?d.col:{dr_fruit:'#8fe3cf',dr_honey:'#d3b3ee',dr_moss:'#a9d597',dr_rice:'#f3e8c8'}[d.id]}; N.cup(c,X,260,470,0,1.55); };
 const sk=(d,free)=>c=>{ c.translate(260,150); [0,1].forEach(j=>{ N.stick(c,{p:free?[['meat','leek','mushroom'],['potato','pepper','fruit']][j]:d.on,c:[.8,.8],up:0,sc:[1,1,1],sk:d.sauce||'tare'},-6,(j-.5)*120,{rot:-.12}); }); };
 for(let r=0;r<3;r++){ D.DRINK.concat(D.COCK).forEach(d=>O[d.id]=mk(520,520,cup(d))); D.SKEW.forEach(d=>O[d.id]=mk(520,300,sk(d))); O.free_ck=mk(520,520,cup({kind:'cocktail',glass:'coupe'},1)); O.free_sk=mk(520,300,sk({},1)); Object.keys(D.BOT).forEach(k=>{ O['bot_'+k]=mk(520,560,c=>A.put(c,'bt_'+k,260,540,{s:1})); }); await wait(900); } return O; });
for(const k in out) fs.writeFileSync('/tmp/w/ic/'+k+'.png',Buffer.from(out[k].split(',')[1],'base64')); console.log(Object.keys(out).length,errs.slice(0,3)); await close();
