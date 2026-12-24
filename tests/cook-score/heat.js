// 다른 손질을 하는 중에 다 된 국, 찜통, 오븐의 불을 끌 수 있는지: node heat.js [사진 폴더] [W H]   ROOT=예전 소스면 못 끄는 걸 볼 수 있어요
const path=require("path"),env=require("../evening/env.js");(async()=>{const T=await env(process.env.ROOT||path.join(__dirname,"..",".."),{w:+process.argv[3]||932,h:+process.argv[4]||430}),GB=T.GB,K=GB.cookKit,shots=process.argv[2];T.w.fetch=T.w.fetch||(()=>Promise.reject(0));T.w.URL.createObjectURL=T.w.URL.createObjectURL||(()=>"");
await new Promise(r=>setTimeout(r,3000));const pt=(ty,x,y)=>GB.scenes.cook.pointer(ty,x,y);
for(const [id,busy] of [["dish_station_set","toss"],["dish_comet_dumpling","sauce"],["dish_crystal_tart","chop"],["dish_king_crab_steam","stir"]])for(const how of ["그림","글씨","레버"]){if(how==="레버"&&id==="dish_crystal_tart")continue;
GB.go("cook",{dish:id});T.step(700);const st=GB.scenes.cook._st(),P=require("./bot")(T,null,"perfect");P.noHeat=1;await P.play(s=>s.steps[s.i].kind===busy);const X=st.X,m=X.m,g=X.b.bg;if(!g){console.log(id,"올려 둔 게 없음",st.steps[st.i].kind);continue}
g.t=g.dur+.1;for(let i=0;i<50;i++)T.step(16);const S={soup:K.small(X.lv.burner)[0],steam:K.S,oven:{x:K.OV.mx,y:K.OV.my}}[g.st];if(shots&&how==="그림")T.shot(shots+"/heat-"+id+"-a.png");
let q;if(how==="글씨"){const p=GB.cookEarly&&GB.cookEarly._pill();q=p?{x:p.x,y:p.y}:{x:0,y:0}}else{const w=how==="레버"?GB.cookLever.spot(g.st==="soup"?"small":"main"):S;q=K.toView(w.x,w.y)}
pt("down",q.x,q.y);T.step(40);pt("up",q.x,q.y);T.step(300);if(shots&&how==="그림")T.shot(shots+"/heat-"+id+"-b.png");const off=!X.b.bg,on=q.x>0&&q.x<(+process.argv[3]||932)&&q.y>0&&q.y<(+process.argv[4]||430);const same=X.m===m||m.done;
const s=await P.play();const ci=s.steps.findIndex(z=>z.kind==="collect");console.log(id,busy+" 중",how,on?"화면 안":"화면 밖","불 꺼짐:",off,"하던 동작 그대로:",same,"| 끝까지:",s.finished,"내리기 점수:",s.results[ci],"별",s.sc)}
console.log("오류",T.errs.length,T.errs.slice(0,3).map(String));process.exit()})()
