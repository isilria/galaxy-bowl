// 물컵과 느낌표가 여럿일 때 모습과 누르기: node cup.js W H [hole]
const env=require("./env");(async()=>{const[, ,w,h,hole]=process.argv,T=await env(require("path").join(__dirname,"..",".."),{w:+w,h:+h}),GB=T.GB,E=GB.eve;if(hole){GB.layout.settings().hole="on";GB.layout.apply()}GB.state.startAt(20);const s=GB.state.get();Object.keys(GB.data.ING).forEach(i=>s.stock[i]=60);s.tips.smoke=s.tips.water=true;E.RULE.smokeBase=1;E.RULE.smoke=[1,1];
GB.go("shop");T.step(400);await T.load(60);const S=GB.scenes.shop;S._debug.open();const rt=S._debug.rt();
for(let i=0;i<5200;i++){T.step(16);if(i>1200&&rt.guests.filter(g=>g.state==="waiting"&&g.ticket.st!=="ready"&&g.ticket.st!=="carry").length>2&&rt.workers.some(E.smoking))break}
rt.guests.forEach(g=>{if(g.state==="waiting")g.patience=Math.min(g.patience,g.patienceMax*.45)});let cl,tw;const od=E.draw;E.draw=(c,r,a,b,t,k)=>{cl=a;tw=b;od(c,r,a,b,t,k)};T.step(16);await T.load(20);T.shot(`out/cup_${w}.png`);
let ok=0,n=0;rt.guests.filter(E.thirsty).forEach(g=>{const p=cl(g.gx,g.gy),b=g.patience;n++;T.ptr("down",p.x+tw*.46,p.y-tw);T.ptr("up",p.x+tw*.46,p.y-tw);if(g.patience>b)ok++;else console.log("X",g.state)});
console.log(w,h,"tw",tw.toFixed(0),"물",ok+"/"+n,"풍선",T.d.querySelectorAll(".balloon").length,T.errs.slice(0,2));process.exit()})()
