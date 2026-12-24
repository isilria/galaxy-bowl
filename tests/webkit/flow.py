import sys; from wd import WD; import time,json
mode,w,h,port,tag=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),sys.argv[5]
d=WD(port,port-4450,w,h,'http://127.0.0.1:8099/?try=9','')
def init(): 
  d.js('''window.ERR=window.ERR||[];addEventListener("error",e=>ERR.push(e.message+" "+e.filename+":"+e.lineno));Element.prototype.setPointerCapture=()=>{};
window.PT=(ty,x,y)=>document.getElementById("stage").dispatchEvent(new PointerEvent(ty,{clientX:x,clientY:y,bubbles:true,cancelable:true,pointerId:7,pointerType:"touch",isPrimary:true,buttons:ty=="pointerup"?0:1,button:0}));
window.TAP=(a)=>{var p=GB.cookKit.toView(a[0],a[1]);PT("pointerdown",p.x,p.y);setTimeout(()=>PT("pointerup",p.x,p.y),60)};
window.TXT=()=>[GB.currentName,getComputedStyle(document.getElementById("btn-back")).display,[...document.querySelectorAll("#panel .btn,.balloon .btn,.acts .btn")].filter(e=>e.offsetWidth).map(e=>e.textContent.trim()).join("/").slice(0,300)];
window.BTN=(t)=>{var b=[...document.querySelectorAll("button")].filter(e=>e.offsetWidth&&e.textContent.includes(t))[0];if(b)b.click();return !!b};''')
  if tag=='duo': d.js('GB.layout.settings().hole="on";GB.layout.apply()')
init(); time.sleep(1)
S=lambda n:d.shot('/tmp/gbtest/r_%s_%s.png'%(tag,n))
T=lambda:d.js('return TXT()')
back=lambda:(d.js('var b=document.getElementById("btn-back"),r=b.getBoundingClientRect(),e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(b.contains(e))b.click();return b.contains(e)'))
if mode=='grill':
  d.js('GB.go("night",{id:"sk_meat"})'); time.sleep(1.2)
  d.js('''GB.nightArt; var s=GB.scenes.night._st(); s.X.st=s.X.st||[]; window.NS=s''')
  print(d.js('return [GB.scenes.night._st().plan,JSON.stringify(GB.scenes.night._st().X.st)]'))
  # 꼬치 채워서 굽기로
  r=d.js('''var s=GB.scenes.night._st(),X=s.X; X.st.forEach(q=>{ if(!q.p||!q.p.length) q.p=X.d.on.map(k=>k)}); s.m.finish&&s.m.finish(1); return JSON.stringify(X.st)'''); print(r)
  time.sleep(3.5); S('g0'); f=lambda:d.js('var s=GB.scenes.night._st();return [s.i,s.m.t,!!s.m.gate,s.X.lit,s.m.hint&&s.m.hint(),s.m.done]'); print(f())
  d.size(w-30,h-10); time.sleep(.6); print('resized',f()); d.size(w,h); time.sleep(.6); print(f())
  d.js('var q=GB.cookLever.spot("grill");TAP([q.x,q.y])'); time.sleep(.3); S('g1'); time.sleep(.5); S('g2'); print(f()); time.sleep(1.5); print(f()); S('g3')
if mode=='exp':
  d.js('GB.go("hunt")'); time.sleep(1); print(T()); print('start',d.js('return BTN("원정 출발")')); time.sleep(1.5); print(T(),d.js('return JSON.stringify(GB.state.get().exp||null).slice(0,160)'))
  time.sleep(1.5); print(T()); 
  e0=d.js('var e=GB.state.get().exp;return JSON.stringify([e.area,e.map,e.seed,e.party,e.bag])')
  d.js('GB.go("hunt")'); time.sleep(1); print(T()); S('exp'); print('back',back()); time.sleep(2); print(T()); S('exp_title')
  d.q('POST',d.s+'/url',{'url':'http://127.0.0.1:8099/?try=9'}); time.sleep(2); init()
  print('reload',T()); print(d.js('return BTN("이어")')); time.sleep(2); print(T(), e0==d.js('var e=GB.state.get().exp;return JSON.stringify([e.area,e.map,e.seed,e.party,e.bag])'))
if mode=='settle':
  d.js('var s=GB.state.get();s.today.eveDone=true;s.phase="영업 끝";GB.go("shop")'); time.sleep(1.2); print(T())
  d.js('GB.go("settle")'); time.sleep(1.3); c=d.js('return [GB.state.get().cash,GB.state.get().day,GB.state.get().settledDay]'); print(T(),c); S('settle')
  print('back',back()); time.sleep(1.2); print(T(),d.js('return document.getElementById("panel").innerText.slice(0,300)')); S('settle_back')
  print(d.js('return BTN("장부 다시")')); time.sleep(1.2); print(T(),d.js('return [GB.state.get().cash,GB.state.get().day,GB.state.get().settledDay]')==c)
  # 새로 고쳐도
  back(); time.sleep(1); d.js('GB.state.save()'); d.q('POST',d.s+'/url',{'url':'http://127.0.0.1:8099/?try=9'}); time.sleep(2); init(); print('reload',T()); d.js('BTN("이어")'); time.sleep(1.5); print(T(),d.js('return [GB.state.get().cash,GB.state.get().day,GB.state.get().settledDay]'))
  # 모자란 날 풍선
  d.js('var s=GB.state.get();s.day=14;s.settledDay=0;s.cash=10;s.today.eveDone=true;s.today.paid=null;GB.go("settle")'); time.sleep(1.5); print('short',T(),'back reachable',back()); time.sleep(.6); print(T())
if mode=='market':
  d.js('var s=GB.state.get();GB.go("day",{at:"market"})'); time.sleep(1); d.js('GB.state.get().today.dayAction="장보기";GB.go("market")'); time.sleep(1); back(); time.sleep(1); print(T(),d.js('return GB.state.get().today.dayAction'),d.js('return document.getElementById("app").className'))
  d.js('GB.go("market")'); time.sleep(1); S('market'); d.js('var m=GB.scenes.market,c=m.cells[0];m.hold(c.x,c.y)'); time.sleep(1); S('hold'); d.js('GB.ui.closeAll()'); time.sleep(.3)
  # 화면 밀기로 닫히지 않나, 화면 회전 중 풍선, 용기(마지막 재료)
  for id in d.js('return GB.scenes.market.cells.map(c=>c.g.id)'):
    d.js('var m=GB.scenes.market,c=m.cells.filter(c=>c.g.id===arguments[0])[0];m.hold(c.x,c.y)',id); time.sleep(.45)
    print(d.js('var b=document.querySelector(".balloon"),r=b.getBoundingClientRect();return [b.querySelector(".b-title").textContent,[...b.querySelectorAll(".sec")].map(e=>e.textContent).join(","),r.top>=0&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,[...b.querySelectorAll(".ing-why")].map(e=>e.textContent).filter((x,i,a)=>a.indexOf(x)==i).join(" · ")]'))
    d.js('GB.ui.closeAll()'); time.sleep(.3)
print(d.js('return ERR')); d.close()
