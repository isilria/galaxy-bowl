# 진짜 영업을 끝까지 돌리며 그리기: 가게 넓이 높이 포트 이름 [late]
import sys,time,json; from wd import WD
n,w,h,port,tag=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),sys.argv[5]; late='late' in sys.argv
d=WD(port,port-4450,w,h,'http://127.0.0.1:8099/',''); d.js('window.ERR=[];addEventListener("error",e=>ERR.push(e.message+" "+e.filename+":"+e.lineno));'); time.sleep(.6)
d.js('''GB.state.reset();var s=GB.state.get(),n=arguments[0];Object.assign(s,{day:12,shopStage:n,cash:1840,repaid:1200});if(n==3){s.cold=1;s.burners=4}Object.keys(GB.data.ING).forEach(i=>s.stock[i]=99);if(n>1)["nari","rock","ciel"].forEach(k=>GB.crew.hire(k));GB.state.save();GB.go("shop");''',n); time.sleep(4)
r=d.js('''var D=GB.scenes.shop._debug,c=document.getElementById("stage"),seen={},eat=0,plates=0,frames={},ks={};if(arguments[0])D.openLate();else D.open();var rt=D.rt(),L=GB.shopApi.len();rt.speed=0;
var S0=GB.spr.draw;GB.spr.draw=function(x,who,set,f){if(set=="k"||/^e_|^s_/.test(f))frames[set+":"+f.replace(/_\\d$/,"")]=(frames[set+":"+f.replace(/_\\d$/,"")]||0)+1;return S0.apply(this,arguments)};
var M=GB.meal.dish;GB.meal.dish=function(x,id,X,Y,u,k,t){ks[Math.floor(k*5)/5]=(ks[Math.floor(k*5)/5]||0)+1;plates++;return M.apply(this,arguments)};
var cc=document.createElement("canvas");cc.width=innerWidth;cc.height=innerHeight;var x=cc.getContext("2d"),i=0,t0=performance.now();
try{while(rt.phase=="open"&&i<6000){GB.shopApi.tick(0.1);i++;if(i%5==0){GB.scenes.shop.draw(x,innerWidth,innerHeight,i*0.1);eat+=rt.guests.filter(g=>g.state=="eating").length}}}catch(e){ERR.push(e.stack)}
GB.spr.draw=S0;GB.meal.dish=M;var q=GB.state.get().today;return {phase:rt.phase,i:i,eat:eat,plates:plates,frames:frames,ks:ks,served:q.served,late:q.late,left:rt.left,ms:Math.round(performance.now()-t0),err:ERR}''',late)
print(tag,json.dumps(r,ensure_ascii=False)[:900]); d.close()
