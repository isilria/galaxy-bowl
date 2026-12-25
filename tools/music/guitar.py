"""SG의 기타 곡 다듬기: python3 tools/music/guitar.py <이름=파일> ...   예) sg-waltz=88.mp3
되풀이하지 않고 끝까지 한 번 트는 곡이라 되풀이 자리는 안 찾아요. 앞뒤 조용한 곳 자르기 → 갑자기 끊긴 끝은 잦아들게 → 크기 -19.5 LUFS → assets/bgm/이름.mp3 (128kbps)
박자(bpm)와 첫 박(off)을 재서 알려 줘요. js/bgm.js 의 LOOP 에 길이를, js/sg-songs.js 에 bpm 과 off 를 적어요. numpy, scipy, ffmpeg 필요"""
import sys, os, re, subprocess, json, numpy as np
from scipy.signal import stft
SR = 44100; R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../..")
def load(p): return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, "f4").reshape(-1, 2).copy()
def lufs(p):
    t = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", p, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr; t = t[t.rindex("Summary"):]
    return float(re.search(r"I:\s+(-?[\d.]+)", t)[1]), float(re.search(r"Peak:\s+(-?[\d.]+)", t)[1])
def tempo(x):
    m = x.mean(1); f, t, Z = stft(m, SR, nperseg=2048, noverlap=2048-441); A = np.log1p(200*np.abs(Z)); o = np.maximum(0, np.diff(A, axis=1)).sum(0); o = o-np.convolve(o, np.ones(80)/80, "same"); o = np.maximum(o, 0); fps = SR/441
    best = []
    for bpm in np.arange(60, 160, .1):
        T = 60/bpm*fps; k = np.arange(0, len(o)-1, T); g = np.arange(0, T, 1.)
        s = [np.interp(k+q, np.arange(len(o)), np.convolve(o, np.ones(5)/5, "same")).mean() for q in g]; j = int(np.argmax(s)); best.append((s[j]/(np.mean(s)+1e-9)*np.exp(-.5*(np.log2(bpm/95)/.7)**2), bpm, g[j]/fps))
    best.sort(reverse=True); return best[:1]+[b for b in best[1:] if abs(b[1]-best[0][1]) > 3][:3]
for a in sys.argv[1:]:
    name, p = a.split("=", 1); x = load(p); n = int(.02*SR); e = 10*np.log10(np.array([np.mean(x[i:i+n]**2) for i in range(0, len(x)-n, n)])+1e-12); on = np.where(e > -52)[0]; s = max(0, on[0]*n-int(.04*SR)); z = min(len(x), on[-1]*n+int(.35*SR)); x = x[s:z]
    end = e[on[-1]-15:on[-1]+1].mean(); body = np.median(e[on]); hard = end > body-14; f = int((3.0 if hard else .25)*SR); x[-f:] *= (np.linspace(1, 0, f)**(1.6 if hard else 1))[:, None]; x[:int(.01*SR)] *= np.linspace(0, 1, int(.01*SR))[:, None]
    w = "/tmp/_g.wav"; wr = lambda y: subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", w], input=y.astype("f4").tobytes(), check=True)
    wr(x); I, pk = lufs(w); g = min(-19.5-I, -1.2-pk); wr(x*10**(g/20)); out = f"{R}/assets/bgm/{name}.mp3"; subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", w, "-map_metadata", "-1", "-b:a", "128k", "-joint_stereo", "1", out], check=True)
    L = len(load(out))/SR; print(json.dumps(dict(name=name, sec=round(L, 3), cut=[round(s/SR, 2), round((len(load(p))-z)/SR, 2)], hard=bool(hard), before=[I, pk], after=lufs(out), kb=os.path.getsize(out)//1024, bpm=[(round(b[1], 1), round(b[2], 2), round(b[0], 2)) for b in tempo(x)]), ensure_ascii=False))
