# 진짜 누르기로: 창고 바닥·창고 표시·단추, 꾹 누르기, 주문, 조리 화면에 있는 동안 배달, 심야. 저장소에서 http-server -p 8099 를 켜고
#   PYTHONPATH=tests/webkit python3 tests/cargo/tap.py 가게 넓이 높이 포트 이름(duo 면 카메라 구멍)
import sys,time,json; from wd import WD
n,w,h,port,tag=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),sys.argv[5]
d=WD(port,port-4450,w,h,'http://127.0.0.1:8099/',''); import atexit; atexit.register(d.close); d.js('''window.ERR=[];addEventListener("error",e=>ERR.push(e.message+" "+e.filename+":"+e.lineno));Element.prototype.setPointerCapture=()=>{};
window.PT=(el,ty,x,y)=>el.dispatchEvent(new PointerEvent(ty,{clientX:x,clientY:y,bubbles:true,cancelable:true,pointerId:7,pointerType:"touch",isPrimary:true,buttons:ty=="pointerup"?0:1,button:0}));
window.TAP=(x,y,ms)=>{var e=document.elementFromPoint(x,y);PT(e,"pointerdown",x,y);setTimeout(()=>{PT(e,"pointerup",x,y);if(e.id!="stage"&&!ms)(e.closest("button")||e).click()},ms||60);return e.id||(e.closest("button")||e).textContent};
window.TT=()=>{var b=document.querySelector(".balloon.show .b-title");return b?b.textContent:null};
window.BTN=t=>{var b=[...document.querySelectorAll("button")].filter(e=>e.offsetWidth&&e.textContent.includes(t)).pop();if(!b)return null;b.scrollIntoView({block:"nearest"});var r=b.getBoundingClientRect();return TAP(r.left+r.width/2,r.top+r.height/2)};'''); time.sleep(.4)
if 'duo' in tag: d.js('GB.layout.settings().hole="on";GB.layout.apply()')
S=lambda x:d.shot('/tmp/gbtest/k_%s_%s.png'%(tag,x)); out=[]
def tt():
  for i in range(12):
    v=d.js('return TT()')
    if v: return v
    time.sleep(.15)
def say(k,v): print(tag,k,json.dumps(v,ensure_ascii=False),flush=True)
d.js('''GB.state.reset();var s=GB.state.get(),n=arguments[0];Object.assign(s,{day:9,shopStage:n,cash:900,repaid:400});if(n==3)s.cold=1;if(n>1)["nari","rock"].forEach(k=>GB.crew.hire(k));GB.state.save();GB.go("shop");''',n)
for i in range(40):
  time.sleep(.5)
  if d.js('return GB.cargo._tag().on'): break
else: print(tag,'표시가 안 나와요',d.js('return [GB.currentName,ERR,GB.cargo.ready()]')); S('fail'); sys.exit(1)
time.sleep(.5)
cell=d.js('var D=GB.scenes.shop._debug,q=GB.shops.get(),t=GB.cargo._tag();return [t.x,t.y,t.r]'); say('표시 자리',[round(v) for v in cell])
# 창고 바닥과 선반: 표시에서 조금 아래, 왼쪽 위
for dx,dy in ((0,0),(0,cell[2]*2.1),(-cell[2]*1.9,0)):
  e=d.js('return TAP(arguments[0],arguments[1])',cell[0]+dx,cell[1]+dy); say('누르기 %d,%d'%(dx,dy),[e,tt()]); d.js('GB.ui.closeAll()'); time.sleep(.35)
say('준비 판 단추',[d.js('return BTN("창고 보기")')]); time.sleep(.55); say(' ',tt()); d.js('GB.ui.closeAll()'); time.sleep(.35)
d.js('BTN("영업 시작")'); time.sleep(.6); say('영업 중 창고 단추',[d.js('return BTN("창고")')]); time.sleep(.55); say(' ',tt()); S('open')
r=d.js('var e=document.querySelector(".pan-cell").getBoundingClientRect();return [e.left+e.width/2,e.top+e.height/2]'); d.js('TAP(arguments[0],arguments[1],650)',*r); time.sleep(1.1); say('재료 꾹',d.js('return [...document.querySelectorAll(".b-title")].map(e=>e.textContent)')); S('hold'); d.js('BTN("닫기")'); time.sleep(.4)
t0=d.js('return GB.scenes.shop._debug.rt().t'); time.sleep(1.5); say('창을 보는 1.5초 동안 가게 시간',round(d.js('return GB.scenes.shop._debug.rt().t')-t0,2))
d.js('BTN("배달 주문하기")'); time.sleep(.3)
for i in range(2): d.js('BTN("+5")'); time.sleep(.12)
b=d.js('return document.querySelector(".pan-foot .btn.primary").textContent'); d.js('BTN("배달 시키기")'); time.sleep(.5); say('주문',[b,d.js('return JSON.stringify(GB.state.get().ship)'),d.js('return document.querySelector(".toast").textContent'),d.js('return !!document.querySelector(".balloon.show")')])
# 직접 조리하는 동안에도 와요
d.js('var i=0;while(!GB.shopApi.tickets().length&&i++<400)GB.shopApi.tick(.1)'); q=d.js('var t=GB.shopApi.tickets()[0];if(!t)return null;BTN("직접 조리");return t.name'); time.sleep(1.6); say('조리 화면',[q,d.js('return GB.currentName||GB.current&&GB.current.name||[...document.querySelectorAll("button")].filter(e=>e.offsetWidth).map(e=>e.textContent).slice(0,8)')])
d.js('for(var i=0;i<900&&(GB.state.get().ship||GB.cargo._st());i++)GB.shopApi.tick(.1)'); say('조리하는 동안 도착',d.js('return [GB.state.get().ship,GB.state.get().stock]')); time.sleep(.3); S('cook')
d.js('GB.go("shop",{cancelCook:GB.scenes.cook._st&&GB.scenes.cook._st()?GB.scenes.cook._st().uid:0})'); time.sleep(1.2)
if n>1:
  d.js('var rt=GB.scenes.shop._debug.rt(),i=0;rt.t=400;while(rt.phase=="open"&&i++<4000)GB.shopApi.tick(.1);GB.state.get().stock.ing_rice_wine=6;GB.scenes.shop._debug.openLate(["owner"]);GB.cargo.order({ing_star_rice:9,ing_rice_wine:9,ing_lava_wine:12,ing_meat:5});for(i=0;i<166;i++)GB.shopApi.tick(.1);GB.scenes.shop._debug.rt().speed=0'); time.sleep(.6); S('late')
say('오류',d.js('return ERR'))
