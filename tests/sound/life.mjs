// 아이폰에서 생기는 일을 흉내: 늦게 켜짐, interrupted, running인데 멈춤, 안 켜지는 resume, 끄기
import {open} from '../title/lib.mjs';
const init=`(()=>{ const R=window.AudioContext; window.__L=[]; window.__type=[]; const as={_t:'auto',get type(){return this._t},set type(v){this._t=v;__type.push(v)}}; Object.defineProperty(navigator,'audioSession',{value:as,configurable:true});
 window.__n=0; window.__heard=0; window.__delay=120; window.__dead=false; window.__gest=false;
 ['pointerup','touchend','click'].forEach(k=>window.addEventListener(k,()=>{__gest=true;setTimeout(()=>{__gest=false},50)},true));
 window.AudioContext=function(){ const r=new R(); __n++; let st='suspended', base=0, t0=0, froz=null; const me={
  get state(){return st}, get currentTime(){ return froz!=null?froz:r.currentTime }, onstatechange:null, sampleRate:r.sampleRate, destination:r.destination,
  _set(s){ if(st===s)return; st=s; __L.push(s); me.onstatechange&&me.onstatechange(); }, _freeze(){ froz=r.currentTime }, 
  resume(){ return new Promise((ok,no)=>{ if(__dead&&!me._new) return; if(!__gest&&!me._was){ no(new Error('gesture')); return; } setTimeout(()=>{ froz=me._hard?froz:null; me._was=1; me._set('running'); ok(); },__delay); }) },
  suspend(){ return new Promise(ok=>setTimeout(()=>{ me._set('suspended'); ok(); },60)) }, close(){ me._set('closed'); return Promise.resolve() } };
  ['createGain','createBuffer','createBufferSource','createOscillator','createBiquadFilter','createDynamicsCompressor'].forEach(k=>me[k]=function(){ if(k==='createOscillator'||k==='createBufferSource'){ if(st==='running') __heard++; } return r[k].apply(r,arguments) });
  me._new=__dead; window.__ac=me; return me; };
 window.__hid=false; Object.defineProperty(document,'hidden',{get:()=>__hid}); window.__hide=v=>{__hid=v;document.dispatchEvent(new Event('visibilitychange'))};
})()`;
const {p,E,W,errs,close}=await open({port:8412,init,w:678,h:466}); let bad=0;
const ok=(n,c,x)=>{ if(!c) bad++; console.log(c?'통과':'실패',n,x===undefined?'':JSON.stringify(x)); }, H=()=>E(()=>{const h=__heard;__heard=0;return h}), S=()=>E(()=>__ac&&__ac.state);
const tap=async s=>{ await p.locator(s).first().tap(); };
ok('누르기 전에는 만들지 않음',await E(()=>__n)===0);
await tap('#panel .btn.go'); await W(500); ok('첫 터치 소리가 늦게라도 남',await H()>0,await E(()=>__L)); ok('재생 방식',(await E(()=>navigator.audioSession.type))==='playback');
await W(800); const poke=async()=>{ await p.touchscreen.tap(300,200); };
await E(()=>__hide(true)); await W(200); ok('숨으면 잠듦',await S()==='suspended'); await E(()=>GB.sfx.play('ready')); ok('숨은 동안 조용',await H()===0);
await E(()=>__hide(false)); await W(300); ok('돌아오면 켜짐',await S()==='running'); await E(()=>GB.sfx.play('ready')); ok('돌아온 뒤 소리',await H()>0);
await E(()=>{__hide(true);__hide(false)}); await W(400); ok('바로 갔다 와도 켜짐',await S()==='running');
await E(()=>__ac._set('interrupted')); await poke(); await W(300); ok('끼어든 전화 뒤 눌러서 켜짐',await S()==='running'); await H();
await poke(); await W(400); await E(()=>__ac._freeze()); await W(400); await poke(); await W(350); await poke(); await W(500); const n1=await E(()=>__n); const t1=await E(()=>__ac.currentTime); await W(200); ok('멈춘 시계 되살림',await E(t=>__ac.currentTime>t,t1)&&await S()==='running',n1);
await poke(); await W(400); await E(()=>{__ac._hard=1;__ac._freeze()}); for(let i=0;i<8;i++){ await poke(); await W(350); } ok('재워도 안 되면 새로 만듦',await E(()=>__n)>n1&&await S()==='running',await E(()=>__n)); const t2=await E(()=>__ac.currentTime); await W(200); ok('새것은 시계가 감',await E(t=>__ac.currentTime>t,t2));
const n2=await E(()=>__n); for(let i=0;i<6;i++){ await poke(); await W(350); } ok('멀쩡할 때 다시 만들지 않음',await E(()=>__n)===n2);
await E(()=>{__dead=true;__ac._set('interrupted')}); for(let i=0;i<8;i++){ await poke(); await W(350); } ok('resume이 답이 없으면 새로 만듦',await E(()=>__n)===n2+1&&await S()==='running',await E(()=>__n)); await E(()=>{__dead=false});
await E(()=>GB.layout.openSettings()); await W(500); await H(); await p.getByText('소리 들어 보기').tap(); await W(900); ok('들어 보기',await H()>=4,await E(()=>document.querySelector('.snd-say').textContent)); await p.screenshot({path:'/tmp/set.png'});
await p.locator('.seg button').nth(0).tap(); await W(400); await H(); ok('끄면 잠들고 방식 돌려놓음',await S()==='suspended'&&await E(()=>navigator.audioSession.type)==='auto'); await p.getByText('소리 들어 보기').tap(); await W(700); await poke(); await E(()=>{GB.sfx.play('ready');GB.sfx.hum(300,.2)}); await W(300); await E(()=>{__hide(true);__hide(false)}); await W(300); ok('끈 뒤 아무 소리 없음',await H()===0&&await S()==='suspended',await E(()=>document.querySelector('.snd-say').textContent));
await p.locator('.seg button').nth(1).tap(); await W(400); ok('다시 켜면 소리',await H()>0&&await E(()=>navigator.audioSession.type)==='playback');
console.log('오류',errs,'실패',bad); await close();
