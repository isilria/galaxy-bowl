# 요리마다 먹는 단계 네 장을 한 화면에 모아 보기 + 그림 없는 요리 찾기
import sys,time; from wd import WD
d=WD(4591,141,1300,900,'http://127.0.0.1:8099/',''); time.sleep(1)
print(d.js('return GB.data.DISHES.map(q=>q.id+(GB.assets.load(q.id).bad?"!":"")).join(" ")')); 
d.js('GB.data.DISHES.forEach(q=>GB.assets.load(q.id));["free_ck","free_sk"].forEach(q=>GB.assets.load(q))'); time.sleep(1.5)
print(d.js('''var L=GB.data.DISHES.map(q=>q.id).concat(["free_ck","free_sk"]),c=document.createElement("canvas");c.id="PP";c.width=1300;c.height=900;c.style.cssText="position:fixed;left:0;top:0;z-index:99999;background:#b98a5c";document.body.appendChild(c);var x=c.getContext("2d"),u=190;
L.forEach((id,i)=>{[0,.45,.75,.95].forEach((k,j)=>{GB.meal.dish(x,id,50+(i%4)*325+j*78,85+Math.floor(i/4)*98,u,k,1.3)})});return L.filter(q=>GB.assets.load(q).bad)''')); d.shot('/tmp/gbtest/prog.png'); d.close()
