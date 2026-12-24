// 0.8.17부터 소리는 숫자로 빚은 것(REG)이라 이 파일은 옛 소리(떨림판) 재는 용도였어요. 이제는 node tests/snd/measure.js 를 쓰세요
// 소리마다 크기 재기: 폰 스피커가 잘 내는 400Hz 위만 따로 봄
import {open} from '../title/lib.mjs';
const {E,close}=await open({port:8411,wait:800});
const r=await E(async()=>{
  const src=await (await fetch('js/sound.js')).text(); const out={};
  const names=GB.sfx.names(); const real=window.AudioContext;
  for(const n of names){ const res=[];
    for(const hp of [0,400]){
      const off=new OfflineAudioContext(1,48000*1.8,48000); let dest=off.destination; if(hp){ const f=off.createBiquadFilter(); f.type='highpass'; f.frequency.value=hp; const f2=off.createBiquadFilter(); f2.type='highpass'; f2.frequency.value=hp; f.connect(f2); f2.connect(off.destination); dest=f; }
      const fake=new Proxy(off,{set(t,k,v){ if(k!=='onstatechange') t[k]=v; return true; },get(t,k){ if(k==='state')return 'running'; if(k==='destination')return dest; if(k==='currentTime')return 0.4; const v=t[k]; return typeof v==='function'?v.bind(t):v; }});
      window.AudioContext=function(){return fake}; const G=window.GB; const keep=G.sfx; const g=(0,eval)('(function(){'+src.replace(/document\.addEventListener/g,'(function(){})').replace(/window\.addEventListener/g,'(function(){})')+';return GB.sfx})()'); G.sfx=keep;
      g.play(n); const b=(await off.startRendering()).getChannelData(0); let pk=0,mx=0,sum=0; const w=2400; for(let i=0;i<b.length;i++){ pk=Math.max(pk,Math.abs(b[i])); sum+=b[i]*b[i]; if(i>=w) sum-=b[i-w]*b[i-w]; mx=Math.max(mx,sum/w); }
      res.push(+(20*Math.log10(pk+1e-9)).toFixed(0),+(10*Math.log10(mx+1e-12)).toFixed(0)); }
    out[n]=res; } window.AudioContext=real; return out; });
console.log('이름 | 봉우리dB 50ms크기dB | 400Hz위 봉우리 크기'); for(const [k,v] of Object.entries(r).sort((a,b)=>a[1][3]-b[1][3])) console.log(k.padEnd(9),v.join('  ')); await close();
