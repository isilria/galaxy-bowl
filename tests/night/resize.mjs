import {open} from './shot.mjs';
const {p,errs,close}=await open({port:8950,q:'?lab=night',w:844,h:390,wait:1300});
await p.screenshot({path:'/tmp/w/s/menu844.png'});
for(const id of ['ck_galaxy','dr_honey','sk_meat']){ await p.setViewportSize({width:844,height:390}); await p.evaluate(id=>GB.go('night',{id}),id); await p.waitForTimeout(1200); await p.setViewportSize({width:951,height:669}); await p.waitForTimeout(700); await p.screenshot({path:`/tmp/w/s/rz_${id}_a.png`}); await p.setViewportSize({width:390,height:844}); await p.waitForTimeout(500); await p.screenshot({path:`/tmp/w/s/rz_${id}_p.png`}); }
await p.setViewportSize({width:951,height:669}); await p.evaluate(()=>GB.go('labNight')); await p.waitForTimeout(900); await p.screenshot({path:'/tmp/w/s/menu951.png'});
console.log('resize ERR',errs); await close();
