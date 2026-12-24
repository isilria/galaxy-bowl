# 7일 정책 비교: late.mjs 로 잰 벌이(피로에 따라 이어서)로 한 주를 여러 방식으로 살아 봐요. 0.8.0 값
def ip(P,f):
    if f<=P[0][0]: return P[0][1]
    for (a,x),(b,y) in zip(P,P[1:]):
        if f<=b: return x+(y-x)*(f-a)/(b-a)
    return P[-1][1]
import sys
EV={'2':[(40,580),(50,540),(85,440)],'3':[(40,1800),(50,1747),(85,1464)]}
LT=eval(sys.argv[1]) if len(sys.argv)>1 else {'2':[(40,245),(80,205)],'3':[(40,640),(80,590)]}
def sim(shop,late,exp=(),weeks=8,lateF=20):
    f=0; money=0; closed=0; peak=0
    for w in range(weeks):
        for d in range(1,8):
            if f>=100: closed+=1; f=max(0,f-40); f=max(0,f-15); continue
            if d in exp: f+=15
            money+=ip(EV[shop],f); f+=10; L=d in late and d<7
            if L: money+=ip(LT[shop],f); f+=lateF
            f=min(100,f); peak=max(peak,f)
            if not L: f=max(0,f-15)
            if d==7: f=0
    return round(money/weeks),peak,closed/weeks
P={'안 함':(),'주1':(3,),'주2':(2,5),'주3':(1,3,5),'주3늦게':(4,5,6),'주4':(1,2,4,6),'매일':(1,2,3,4,5,6)}
for shop in '23':
  for exn,ex in (('원정0',()),('원정3',(2,4,6)),('원정5',(1,2,3,4,5))):
    b=sim(shop,(),ex)[0]
    print(shop,exn,' | '.join('%s %d(%+d%%) 최고%d 쉼%.1f'%((n,)+(lambda r:(r[0],round((r[0]/b-1)*100),r[1],r[2]))(sim(shop,l,ex))) for n,l in P.items()))
