import sys; from wd import WD; import time,json
w,h,port,tag=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
d=WD(port,port-4450,w,h,'http://127.0.0.1:8099/?try=9','')
d.js('''window.ERR=[];addEventListener("error",e=>ERR.push(e.message+" "+e.filename+":"+e.lineno));
window.PT=(el,ty,x,y,b)=>el.dispatchEvent(new PointerEvent(ty,{clientX:x,clientY:y,bubbles:true,cancelable:true,pointerId:7,pointerType:"touch",isPrimary:true,buttons:b,button:0}));
Element.prototype.setPointerCapture=()=>{};''')
if tag=='duo': d.js('GB.layout.settings().hole="on";GB.layout.apply()')
time.sleep(1.5)
S=lambda n:(d.shot('/tmp/gbtest/s_%s_%s.png'%(tag,n)))
def go(n,p='{}'): d.js('GB.go("%s",%s)'%(n,p)); time.sleep(1.0)
back=lambda:d.js('var b=document.getElementById("btn-back").getBoundingClientRect(),p=document.getElementById("panel").getBoundingClientRect(),s=[...document.querySelectorAll("#hud>*")].filter(e=>e.offsetWidth).map(e=>e.getBoundingClientRect());return [GB.currentName,Math.round(b.left),Math.round(b.top),Math.round(b.width),"hudR",Math.round(Math.max(...s.map(r=>r.right))),"panelL",Math.round(p.left)]')
go('market'); print(back()); S('market')
# 짧게: 사기
c=d.js('var m=GB.scenes.market,c=m.cells[0],r=GB.stage.region(),S=GB.layout.safe();return [c.x+r.x+S.x,c.y+r.y+S.y,GB.state.get().stock.ing_star_rice,GB.state.get().cash]')
d.js('var s=document.getElementById("stage");PT(s,"pointerdown",arguments[0],arguments[1],1);setTimeout(()=>PT(s,"pointerup",arguments[0],arguments[1],0),120)',*c[:2]); time.sleep(.4)
print('short',c, d.js('return [GB.state.get().stock.ing_star_rice,GB.state.get().cash,document.querySelectorAll(".balloon").length]'))
# 밀기
d.js('var s=document.getElementById("stage"),a=arguments;PT(s,"pointerdown",a[0],a[1],1);setTimeout(()=>PT(s,"pointermove",a[0]+30,a[1],1),100);setTimeout(()=>PT(s,"pointerup",a[0]+30,a[1],0),700)',*c[:2]); time.sleep(.9)
print('drag', d.js('return [GB.state.get().stock.ing_star_rice,document.querySelectorAll(".balloon").length]'))
# 꾹
d.js('var s=document.getElementById("stage"),a=arguments;PT(s,"pointerdown",a[0],a[1],1);setTimeout(()=>PT(s,"pointerup",a[0],a[1],0),700)',*c[:2]); time.sleep(.33); S('ring'); time.sleep(1)
print('hold', d.js('return [GB.state.get().stock.ing_star_rice,document.querySelectorAll(".balloon").length,document.querySelector(".b-title").textContent, JSON.stringify(document.querySelector(".balloon").getBoundingClientRect())]')); S('hold')
d.js('GB.ui.closeAll()'); time.sleep(.4)
# 줄 꾹
r=d.js('var e=document.querySelectorAll(".holdable")[4];e.scrollIntoView({block:"center"});var b=e.getBoundingClientRect();return [b.left+60,b.top+b.height/2]')
d.js('var a=arguments,e=document.elementFromPoint(a[0],a[1]);PT(e,"pointerdown",a[0],a[1],1);setTimeout(()=>PT(e,"pointerup",a[0],a[1],0),700)',*r); time.sleep(1.2)
print('row', d.js('return [document.querySelectorAll(".balloon").length,document.querySelector(".b-title")&&document.querySelector(".b-title").textContent]')); S('row')
d.js('GB.ui.closeAll()'); time.sleep(.4)
r=d.js('var e=document.querySelectorAll(".holdable")[4].querySelector("button");var b=e.getBoundingClientRect();return [b.left+10,b.top+b.height/2]')
d.js('var a=arguments,e=document.elementFromPoint(a[0],a[1]);PT(e,"pointerdown",a[0],a[1],1);setTimeout(()=>PT(e,"pointerup",a[0],a[1],0),700)',*r); time.sleep(.8); print('btn',d.js('return document.querySelectorAll(".balloon").length'))
d.js('document.getElementById("btn-back").click()'); time.sleep(1); print(d.js('return [GB.currentName,GB.state.get().today.dayAction,getComputedStyle(document.getElementById("btn-back")).display]'))
for n in ('tools','potion','gear','hire','hunt'):
  go(n); print(back()); S(n); 
  if n=='gear': d.js('var p=document.getElementById("panel");p.scrollTop=9999'); time.sleep(.2); S('gear_end')
  d.js('document.getElementById("btn-back").click()'); time.sleep(.8); print('  ->',d.js('return GB.currentName'))
print(d.js('return ERR')); d.close()
