// 합친 판: 가게 셋의 모자와 트리, 조리 벨, 원정. node all42.mjs 포트
import {open} from './shot.mjs'; const O='/home/claude/shots/A-'; const T=await open({w:951,h:669,port:+process.argv[2],q:'',wait:1500,dpr:1.5}),{p}=T,B=(f,x)=>p.evaluate(f,x),W=n=>p.waitForTimeout(n);
console.log('날',await B(()=>[GB.config.version,GB.xmas.on()])); await p.screenshot({path:O+'title.png'});
await B(()=>{GB.layout.settings().sound=false;GB.state.startAt(9);GB.go('shop')}); await W(3500); await p.screenshot({path:O+'shop.png'}); console.log(await B(()=>GB.currentName));
await B(()=>GB.go('station')).catch(()=>{}); await W(1500); await p.screenshot({path:O+'st.png'}); await B(()=>{GB.state.get().tips.battle2=true;GB.go('hunt')}); await W(1500); await p.screenshot({path:O+'hunt.png'});
console.log('오류',T.errs); await T.close();
