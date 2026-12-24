import sys; from wd import WD; import time,json
w,h,port,tag,lv,dish,step=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),sys.argv[4],int(sys.argv[5]),sys.argv[6],int(sys.argv[7])
d=WD(port,port-4450,w,h,'http://127.0.0.1:8099/?try=9','')
d.js('''window.ERR=[];addEventListener("error",e=>ERR.push(e.message+" "+e.filename+":"+e.lineno));Element.prototype.setPointerCapture=()=>{};
window.PT=(ty,x,y)=>document.getElementById("stage").dispatchEvent(new PointerEvent(ty,{clientX:x,clientY:y,bubbles:true,cancelable:true,pointerId:7,pointerType:"touch",isPrimary:true,buttons:ty=="pointerup"?0:1,button:0}));
window.DRAG=(a,b,ms)=>{var K=GB.cookKit,p=K.toView(a[0],a[1]),q=K.toView(b[0],b[1]),t0=performance.now();PT("pointerdown",p.x,p.y);(function f(){var u=Math.min(1,(performance.now()-t0)/ms);PT("pointermove",p.x+(q.x-p.x)*u,p.y+(q.y-p.y)*u);if(u<1)requestAnimationFrame(f);else setTimeout(()=>PT("pointerup",q.x,q.y),120)})()};
window.TAP=(a)=>{var p=GB.cookKit.toView(a[0],a[1]);PT("pointerdown",p.x,p.y);setTimeout(()=>PT("pointerup",p.x,p.y),60)};''')
if tag=='duo': d.js('GB.layout.settings().hole="on";GB.layout.apply()')
time.sleep(1); n=[0]
def S(x): d.shot('/tmp/gbtest/p_%s_%s_%s.png'%(tag,dish[5:],x))
info=lambda:d.js('var s=GB.scenes.cook._st(),X=s.X,m=X.m;return {i:s.i,k:m.kind,hint:m.hint(),gate:!!m.gate,lever:!!m.lever,lit:X.lit||0,fire:+(X.fire||0).toFixed(2),bg:X.b.bg&&X.b.bg.st,items:X.items.map(o=>[Math.round(o.x),Math.round(o.y)]),v:X.b.vessel&&[X.b.vessel.kind,X.b.vessel.P.length],done:!!m.done}')
d.js('GB.go("cook",{dish:arguments[0],lv:{burner:arguments[1],oven:1,cold:1}})',dish,lv); time.sleep(1.3)
if step: d.js('var s=GB.scenes.cook._st();s.results=s.steps.slice(0,arguments[0]).map(()=>"좋음");s.i=arguments[0];GB.cookEngine.start(s.X,s.steps[s.i])',step); time.sleep(.5)
S('0'); print(info())
lev=lambda k:d.js('var q=GB.cookLever.spot(arguments[0]);TAP([q.x,q.y]);',k)
c=d.js('return [GB.cookKit.S.x,GB.cookKit.S.y]')
if dish=='dish_station_set':
  i=info(); sm=d.js('var s=GB.cookKit.small(arguments[0])[0];return [s.x,s.y]',lv)
  d.js('DRAG(arguments[0],arguments[1],400)',i['items'][0],sm); time.sleep(1); S('1'); print(info())
  d.size(w-40,h-20); time.sleep(.7); print('resized',info()); S('1r'); d.size(w,h); time.sleep(.7); print('back',info())
  if not info()['gate'] and info()['items']: d.js('DRAG(arguments[0],arguments[1],400)',info()['items'][0],sm); time.sleep(1); print('again',info())
  lev('small'); time.sleep(.25); S('2'); time.sleep(.5); S('3'); print(info()); time.sleep(1.5); print(info()); S('4')
else:
  lev('main'); time.sleep(.3); print('early',info())
  for r in range(6):
    it=info()['items']
    if not it: break
    d.js('DRAG(arguments[0],arguments[1],300)',it[r%len(it)],c); time.sleep(.75)
    if r==0: S('1')
  print(info()); S('2'); lev('main'); time.sleep(.3); S('3'); time.sleep(.4); S('4'); print(info()); time.sleep(1.8); print(info()); S('5')
print(d.js('return ERR')); d.close()
