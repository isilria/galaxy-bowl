import sys; from wd import WD; import time,json
w,h,port,tag,lv=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),sys.argv[4],int(sys.argv[5])
d=WD(port,port-4450,w,h,'http://127.0.0.1:8099/?try=9','')
d.js('window.ERR=[];addEventListener("error",e=>ERR.push(e.message+" "+e.filename+":"+e.lineno))')
if tag=='duo': d.js('GB.layout.settings().hole="on";GB.layout.apply()')
time.sleep(1)
r=d.ajs(r'''
var LV=arguments[0], K=GB.cookKit,E=GB.cookEngine,R=GB.cookRecipes, out=[], played=[], op=GB.sfx.play; GB.sfx.play=function(n,v){played.push(n);return op.apply(this,arguments)};
var ids=Object.keys(R.dishes).concat(Object.keys(R.brews)), S=GB.scenes.cook;
var cv=document.getElementById("stage"), C=document.createElement("canvas").getContext("2d");C.canvas.width=innerWidth;C.canvas.height=innerHeight;
function draw(){ S.draw(C,innerWidth,innerHeight,1.2) }
function one(id){
  GB.go("cook", R.brews[id]?{brew:id,lv:{burner:LV,oven:1,cold:1}}:{dish:id,lv:{burner:LV,oven:1,cold:1}});
  return new Promise(res=>{var tr=0;(function wait(){
    var st=S._st(); if(!st||st.dish!==id&&st.brew!==id||GB.currentName!=='cook'){ if(++tr>60){out.push(id+' nost');return res()} return setTimeout(wait,50)} st.pause=true; var row=[id,st.X.lv.burner];
    var lits=0; 
    for(var i=0;i<st.steps.length;i++){ try{
      var X=st.X; if(st.results.length>i) st.results.length=i; while(st.results.length<i) st.results.push("좋음");
      st.i=i; E.start(X,st.steps[i]); var m=X.m, k=st.steps[i].kind, t="";
      for(var f=0;f<4;f++){E.tick(X,1/60)} draw();
      if(m.gate){ lits++; var kind=m.gate.kind, sp=GB.cookLever.spot(kind), v0=K.toView(K.W*0.75,300), v=K.toView(sp.x,sp.y);
        E.ptr(X,"down",v0.x,v0.y);E.ptr(X,"up",v0.x,v0.y); if(m.gate.on) t+="!wrongstart";
        var ed=[v.x-sp.r*K.k>=0, v.y+sp.r*K.k<=innerHeight]; if(!ed[0]||!ed[1]) t+="!edge"+[Math.round(v.x),Math.round(v.y),Math.round(sp.r*K.k)];
        played.length=0; E.ptr(X,"down",v.x,v.y);E.ptr(X,"up",v.x,v.y); if(!m.gate.on) t+="!nostart";
        var n=0; while(m.gate&&n<120){E.tick(X,1/60);n++; if(n%8==0)draw()} t+=" "+kind+" "+n+"f "+played.join("/"); if(kind!="small"&&!X.lit)t+="!nolit"; 
        m.hint(); for(f=0;f<30;f++)E.tick(X,1/60); draw(); if(m.t>1) t+="!t";
      } else if(m.lever) t=" 붓기레버";
      else if(X.lit) t="·";
      row.push(k+t);
    }catch(e){ row.push(st.steps[i].kind+" ERR "+e.message+" "+(e.stack||"").split("\n")[0]) } }
    out.push(row.join(" | ")); res();
  })()});
}
ids=ids.filter((q,i)=>i%3===arguments[1]);var done=arguments[2];(async()=>{for(var id of ids) await one(id); GB.sfx.play=op; done(out)})();
''',lv,int(sys.argv[6]))
print('\n'.join(map(str,r))); print(d.js('return ERR')); d.close()
