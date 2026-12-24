# 모든 자리에 손님을 앉히고 mode 상태로: eat, wow, sour, angry, wait, mix. 인자: 가게 너비 높이 포트 이름 mode [late duo zoom=1.6 dirty root=...]
import sys,time; from wd import WD
n,w,h,port,tag,mode=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),sys.argv[5],sys.argv[6]; X=dict((a.split('=')+['1'])[:2] for a in sys.argv[7:])
d=WD(port,port-4450,w,h,X.get('root','http://127.0.0.1:8099')+'/','')
d.js('window.ERR=[];addEventListener("error",e=>ERR.push(e.message+" "+e.filename+":"+e.lineno));')
if 'duo' in X: d.js('GB.layout.settings().hole="on";GB.layout.apply()')
time.sleep(.8)
d.js('''GB.state.reset();var s=GB.state.get(),n=arguments[0];Object.assign(s,{day:12,shopStage:n,cash:1840,repaid:1200});if(n==3){s.cold=1;s.burners=4}
Object.keys(GB.data.ING).forEach(i=>s.stock[i]=99); if(n>1)["nari","rock"].forEach(k=>GB.crew.hire(k)); GB.state.save(); GB.go("shop");''',n); time.sleep(.5)
d.js('''var D=GB.scenes.shop._debug; if(arguments[1])D.openLate(); else D.open(); var rt=D.rt(),mode=arguments[0],ids=[["terran","cus_terran_01"],["krag","cus_krag_01"],["lumina","cus_lumina_01"],["terran","cus_terran_02"],["krag","cus_krag_02"],["lumina","cus_lumina_03"],["terran","cus_terran_03"],["krag","cus_krag_03"],["lumina","cus_lumina_02"],["terran","cus_terran_04"]],
dishes=GB.data.DISHES.filter(q=>!q.kit&&(arguments[1]||!q.night)); rt.spawnList=[]; rt.speed=0; rt.guests=[];
D.SEATS.forEach((s,i)=>{ if(arguments[2]&&i%3==2){rt.dirtySeats[i]=true;return} var a=ids[i%10],m=mode=="mix"?["eat","wow","sour","angry","wait","eat","eat"][i%7]:mode,ds=dishes[(i*3+arguments[3])%dishes.length];
 rt.guests.push({uid:i+1,race:a[0],persona:"calm",id:a[1],who:a[1],gx:s.c.gx,gy:s.c.gy,seat:s,path:[],state:/angry|wait/.test(m)?"waiting":"eating",timer:5,patience:m=="angry"?10:90,patienceMax:100,bubble:null,phase:0,facing:1,wow:m=="wow"?1:0,yum:m=="sour"?{k:"knot"}:m=="wow"?{k:"wow"}:m=="eat"?{k:i%2?"yum":null}:null,ticket:{id:900+i,dish:ds,stars:2,st:/angry|wait/.test(m)?"queue":"served",guest:null}})}); rt.dirty=true;''',mode,'late' in X,'dirty' in X,int(X.get('off','0'))); time.sleep(1.2)
if 'zoom' in X: d.js('GB.scenes.shop.zoom&&GB.scenes.shop.zoom(+arguments[0],innerWidth*(+arguments[1]),innerHeight*(+arguments[2]))',X['zoom'],X.get('zx','.35'),X.get('zy','.55')); time.sleep(.4)
d.shot('/tmp/gbtest/%s.png'%tag); print(tag,d.js('return ERR'),d.js('return GB.config.version||GB.config.VERSION')); d.close()
