# 사파리 계열(WebKitGTK MiniBrowser + WebKitWebDriver + Xvfb)로 게임을 열어 눌러 봐요. 먼저: mkdir -p /tmp/gbtest, 저장소에서 http-server -p 8099
# market.py/play.py 넓이 높이 포트 이름 …, lever.py 넓이 높이 포트 이름 화구(2 4 6) 조각(0~2), flow.py grill|exp|settle|market 넓이 높이 포트 이름 (이름이 duo 면 카메라 구멍)
import json,urllib.request,subprocess,time,base64,os,sys
class WD:
  def __init__(s,port,disp,w,h,url,http):
    env=dict(os.environ,DISPLAY=':%d'%disp,LIBGL_ALWAYS_SOFTWARE='1',WEBKIT_DISABLE_COMPOSITING_MODE='0',GDK_BACKEND='x11',no_proxy='*',HOME='/tmp/gbtest/home%d'%disp)
    for k in('http_proxy','https_proxy','HTTP_PROXY','HTTPS_PROXY'): env.pop(k,None)
    os.makedirs(env['HOME'],exist_ok=True)
    s.p=[subprocess.Popen(['Xvfb',':%d'%disp,'-screen','0','1400x1100x24'],stderr=subprocess.DEVNULL),]
    time.sleep(.7)
    s.p.append(subprocess.Popen(['WebKitWebDriver','--port=%d'%port],env=env,stderr=subprocess.DEVNULL)); time.sleep(.6)
    s.b='http://127.0.0.1:%d'%port
    r=s.q('POST','/session',{'capabilities':{'alwaysMatch':{'webkitgtk:browserOptions':{'binary':'/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser','args':['--automation']}}}})
    s.s='/session/'+r['sessionId']
    s.q('POST',s.s+'/timeouts',{'script':60000,'pageLoad':60000})
    s.size(w,h)
    s.q('POST',s.s+'/url',{'url':url})
  def q(s,m,p,d=None):
    op=urllib.request.build_opener(urllib.request.ProxyHandler({}))
    r=urllib.request.Request(s.b+p,json.dumps(d).encode() if d is not None else None,{'Content-Type':'application/json'},method=m)
    try: return json.loads(op.open(r,timeout=90).read())['value']
    except urllib.error.HTTPError as e: raise Exception(e.read().decode()[:1500])
  def js(s,c,*a): return s.q('POST',s.s+'/execute/sync',{'script':c,'args':list(a)})
  def ajs(s,c,*a): return s.q('POST',s.s+'/execute/async',{'script':c,'args':list(a)})
  def size(s,w,h):
    for i in range(3):
      s.q('POST',s.s+'/window/rect',{'width':w,'height':h}); time.sleep(.3)
      iw,ih=s.js('return [innerWidth,innerHeight]')
      if (iw,ih)==(s.__dict__.get('W',w),s.__dict__.get('H',h)): pass
      w2,h2=s.q('GET',s.s+'/window/rect')['width'],s.q('GET',s.s+'/window/rect')['height']
      s.dw,s.dh=w2-iw,h2-ih
      break
    s.q('POST',s.s+'/window/rect',{'width':w+s.dw,'height':h+s.dh}); time.sleep(.3)
  def shot(s,f): open(f,'wb').write(base64.b64decode(s.q('GET',s.s+'/screenshot')))
  def close(s):
    try: s.q('DELETE',s.s)
    except Exception: pass
    for p in s.p[::-1]: p.terminate()
