// 다음 요리로 넘어갈 때 직원이 만들던 요리를 뺏지 않는지: node next.js [일차]   ROOT=예전 소스면 뺏기는 걸 볼 수 있어요
const path=require("path"),env=require("../evening/env.js");(async()=>{const T=await env(process.env.ROOT||path.join(__dirname,"..",".."),{w:932,h:430}),GB=T.GB,d=T.d;
const start=(day)=>{GB.ui.closeAll();GB.state.startAt(day);const s=GB.state.get();Object.keys(GB.data.ING).forEach(k=>s.stock[k]=40);if(s.staff.rock.hired)s.staff.rock.role="화덕";GB.go("shop");T.step(300);GB.scenes.shop._debug.open();T.step(500);return GB.scenes.shop._debug.rt()};
const big=()=>d.querySelector(".rb.big"),live=rt=>rt.tickets.filter(t=>!t.cancel);const cookOnly=rt=>live(rt).some(t=>t.st==="cook")&&!live(rt).some(t=>t.st==="queue"||t.st==="player");
const until=(rt,f)=>{let g=0;while(!f(rt)&&rt.phase==="open"&&g++<20000)GB.shopApi.tick(.05);T.step(500);return f(rt)};const who=t=>t.by?t.by.info.name:"-";
for(const day of [2,9,16]){
 let steal={},n=0,reserve=0,quick=0;for(let i=0;i<6;i++){let rt=start(day);if(!until(rt,cookOnly))continue;const before=live(rt).filter(t=>t.st==="cook").map(t=>[t,who(t)]);T.tap(big());T.step(60);
  before.forEach(([t,w])=>{if(t.st==="player")steal[w]=(steal[w]||0)+1});n++;if(GB.current===GB.scenes.shop){let g=0;while(GB.current===GB.scenes.shop&&rt.phase==="open"&&g++<3000)T.step(50);if(GB.current!==GB.scenes.shop){reserve++;const id=(GB.scenes.cook._st()||{}).uid;if(id&&!before.some(b=>b[0].id===id&&b[0].st==="player"))quick++}}GB.go("shop");T.step(100)}
 console.log(day+"일차, 직원이 만드는 주문뿐일 때 큰 단추:",n+"번 중 뺏음",JSON.stringify(steal),"| 다음 주문을 맡아 바로 시작",reserve,"그게 새 주문",quick);
 // 요리를 마친 뒤 '다음 주문 만들기'
 let ok=0,bad=0,shop=0;for(let i=0;i<6;i++){let rt=start(day);if(!until(rt,r=>live(r).filter(t=>t.st==="queue").length>=2&&live(r).some(t=>t.st==="cook")||live(r).filter(t=>t.st==="queue").length>=3))continue;T.tap(big());T.step(300);const st=GB.scenes.cook._st();if(!st||GB.current!==GB.scenes.cook)continue;while(st.steps.length>st.results.length+1)st.results.push("완벽");st.X.m.finish?st.X.m.finish(1):0;T.step(2500);const b=[...d.querySelectorAll(".balloon button")].find(x=>/다음 주문/.test(x.textContent));if(!b){shop++;continue}const cooking=live(rt).filter(t=>t.st==="cook");T.tap(b);T.step(200);if(cooking.some(t=>t.st==="player"))bad++;else ok++}
 console.log("   다음 주문 만들기: 안 뺏음",ok,"뺏음",bad,"기다리는 주문 없음",shop);
 // 위 주문표에서 직원이 만드는 것을 누르면 직접
 let rt=start(day);until(rt,cookOnly);T.step(600);const t=live(rt).find(x=>x.st==="cook"),tk=[...d.querySelectorAll(".rail .tk.cook")][0];if(tk){const c=live(rt).filter(x=>x.st==="cook");T.tap(tk);T.step(100);console.log("   주문표를 누르면 넘겨받음:",c.some(x=>x.st==="player"))}
 // 맡기고 나면 같은 요리로 되돌아오지 않는지
 rt=start(day);until(rt,r=>live(r).some(x=>x.st==="queue"));T.tap(big());T.step(300);const s0=GB.scenes.cook._st();if(s0&&GB.current===GB.scenes.cook){T.tap(d.querySelector(".cook-m"));T.step(200);const g=[...d.querySelectorAll(".balloon button")].find(x=>/맡기기/.test(x.textContent));T.tap(g);T.step(400);const s1=GB.current===GB.scenes.cook&&GB.scenes.cook._st();console.log("   맡기기 뒤:",!s1?"가게로":s1.uid===s0.uid?"같은 요리에 멈춤 (문제)":"다른 주문으로")}
}
console.log("오류",T.errs.length,T.errs.slice(0,3).map(e=>String(e).slice(0,300)));process.exit()})()
