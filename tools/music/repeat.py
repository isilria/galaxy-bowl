"""곡 안에서 같은 대목이 다시 나오는 곳 찾기 (bring.py 의 PLAN 을 고를 때). python3 tools/music/repeat.py 폴더"""
import sys, os, glob, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bring as B
from concurrent.futures import ProcessPoolExecutor
W=5.0; ST=4
def go(f):
    x=B.load(f); m=x.mean(0); T=len(m)/B.SR; on,ch=B.feats(m); on=np.convolve(on,[.25,.5,.25],'same'); n=int(W*100)
    I=np.arange(0,len(on)-n,ST); Z=np.stack([on[i:i+n] for i in I]); Z=(Z-Z.mean(1,keepdims=True))/(Z.std(1,keepdims=True)+1e-9)/np.sqrt(n); C=np.stack([ch[i:i+n:10].ravel() for i in I])/np.sqrt(n/10)
    O=(Z@Z.T).astype('f4'); H=(C@C.T).astype('f4'); Q=.5*O+.5*H; t=I/100; N=len(I)
    s="%s T=%.1f\n"%(os.path.basename(f),T)
    # closings: lag d, best over a in 0..9s
    cl=[]
    for d in range(int(38/.04),N):
        A=np.arange(0,min(int(9/.04),N-d)); q=Q[A,A+d]; j=int(np.argmax(q)); cl.append((float(q[j]),d*.04,j*.04,float(O[j,j+d]),float(H[j,j+d])))
    cl.sort(reverse=True); c2=[]
    for c in cl:
        if all(abs(c[1]-o[1])>.5 for o in c2): c2.append(c)
        if len(c2)==5: break
    for c in c2: s+="  닫기 %.2f→0 (맞는 곳 %.1f초 뒤) beat %.2f chord %.2f\n"%(c[1],c[2],c[3],c[4])
    # extra splice b(late)->a(mid)
    for d,off in [(c[1],c[2]) for c in c2[:2]]:
        lo=int(max(d+3, d)/.04); best=[]
        for b in range(int(min(d+5,T-6)/.04),N):
            am=int((d-6)/.04); q=Q[b,int(4/.04):am]; j=int(np.argmax(q)); a=j+int(4/.04); L=b*.04+d-a*.04; best.append((float(q[j])+.0012*L,L,b*.04,a*.04,float(O[b,a]),float(H[b,a])))
        best.sort(reverse=True); out=[]
        for r in best:
            if all(abs(r[1]-o[1])>1.5 for o in out): out.append(r)
            if len(out)==4: break
        for r in out: s+="    닫기 %.2f 에 더해 %.2f→%.2f : 한 바퀴 %.1f, beat %.2f chord %.2f\n"%(d,r[2],r[3],r[1],r[4],r[5])
    return s
if __name__=="__main__":
    fs=sorted(f for f in glob.glob(os.path.join(sys.argv[1], "[0-9]*.mp3")) if int(os.path.basename(f)[:2]) in B.NAME)
    with ProcessPoolExecutor(4) as ex:
        for s in ex.map(go,fs): print(s,flush=True)
