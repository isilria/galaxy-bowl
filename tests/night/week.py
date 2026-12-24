# 7일 정책 비교: 지점장+직원 피로, 저녁/심야 벌이는 eve.mjs 잰 값(지침이면 낮은 값)
def sim(shop,late,exp=(),lateF=20,noheal=True,close100=True,weeks=4,d7=False,rate=1.0):
    E,Et,N,Nt={'2':(530,500,225,200),'3':(1780,1530,600,540)}[shop]
    f=0; money=0; closed=0; tiredDays=0; nights=0; peak=0
    for w in range(weeks):
        for d in range(1,8):
            if f>=100 and close100: closed+=1; f=max(0,f-40-15); continue
            if d in exp: f+=15
            t=f>=70; tiredDays+=t; money+=Et if t else E; f+=10
            L=d in late and not(d7 and d==7)
            if L: t=f>=70; money+=Nt if t else N; f+=lateF; nights+=1
            f=min(100,f); peak=max(peak,f)
            if not(L and noheal): f=max(0,f-15)
            if d==7: f=0
    return round(money/weeks),peak,tiredDays/weeks,closed/weeks,nights/weeks
P={'안 함':(), '주2':(2,5),'주3':(1,3,5),'주4':(1,2,4,6),'매일':(1,2,3,4,5,6,7)}
for shop in '23':
  for exn,ex in (('원정0',()),('원정3',(2,4,6))):
    b=sim(shop,(),ex)[0]
    for lf in (20,25):
      print(shop,exn,'피로+%d'%lf,' '.join('%s %d(%+d%%) 최고%d 지침%.1f 쉼%.1f |'%((n,)+(lambda r:(r[0],round((r[0]/b-1)*100),r[1],r[2],r[3]))(sim(shop,l,ex,lf,d7=True))) for n,l in P.items()))
