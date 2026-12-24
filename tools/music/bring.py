"""밖에서 만든 곡(맥의 ACE-Step mp3)을 게임에 맞게 다듬기
  python3 tools/music/bring.py 폴더          폴더 안의 23_*.mp3 … 33_*.mp3 를 모두 (번호 → 이름은 아래 NAME)
  python3 tools/music/bring.py 곡.mp3 이름   하나만
앞뒤 조용한 곳 자르기 → 되풀이 자리 찾기 → 크기 맞추기 → assets/bgm/이름.mp3 (128kbps) → js/bgm.js 의 LOOP 고쳐 적기
되풀이: 곡 끝쪽에서 처음 몇 초와 박자(소리가 튀는 때)와 화음(열두 음)이 가장 닮은 자리를 찾아요. 거기서 처음을 겹쳐 틀고, 끝은 그 1초 전부터 줄어들어요.
곡이 스스로 잦아들며 끝나면 다 잦아들 때쯤 처음을 겹쳐요. mp3 앞뒤에 붙는 짧은 빈틈은 <audio> 둘을 겹쳐 틀어서(js/bgm.js) 안 들려요"""
import sys, os, re, glob, subprocess, numpy as np
from concurrent.futures import ProcessPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import song as G, synth as S
NAME = {23: "title", 24: "report", 25: "evening", 26: "day", 27: "market", 28: "tools", 29: "gear", 30: "potion", 31: "hire", 32: "late", 33: "battle"}
LU = {"battle": -18.5, "late": -20.0, "report": -20.0}      # 나머지는 -19.5
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."); OUT = os.path.join(R, "assets/bgm"); SR = 44100; HOP = 441; C = 4.0
def load(p): o = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout; return np.frombuffer(o, "f4").reshape(-1, 2).T.astype("f8")
def env(x, w=0.05): n = int(w * SR); p = np.mean(x * x, 0); k = len(p) // n; return 10 * np.log10(p[: k * n].reshape(k, n).mean(1) + 1e-12)
def feats(m):
    """0.01초마다: 소리가 튀는 정도, 열두 음의 세기"""
    n = 4096; k = (len(m) - n) // HOP; w = np.hanning(n); X = np.abs(np.fft.rfft(np.stack([m[i * HOP: i * HOP + n] for i in range(k)]) * w, axis=1)); L = np.log1p(50 * X); on = np.maximum(0, np.diff(L, axis=0, prepend=L[:1])).sum(1); on = on - np.convolve(on, np.ones(41) / 41, "same")
    f = np.fft.rfftfreq(n, 1 / SR); b = np.where((f > 110) & (f < 2000))[0]; pc = np.round(12 * np.log2(f[b] / 440)).astype(int) % 12; ch = np.zeros((k, 12)); [ch.__setitem__((slice(None), q), X[:, b[pc == q]].sum(1)) for q in range(12)]; return on, ch / (np.linalg.norm(ch, axis=1, keepdims=True) + 1e-9)
def seam(x):
    m = x.mean(0); T = len(m) / SR; a = int(max(T * 0.7, T - 24)); on, ch = feats(m[a * SR:]); o0, c0 = feats(m[: int((C + 0.2) * SR)]); n = int(C * 100); n = min(n, len(o0)); o0 = o0[:n]; c0 = c0[:n]; best = []
    for i in range(0, len(on) - n):
        r = np.corrcoef(on[i: i + n], o0)[0, 1]; h = float((ch[i: i + n] * c0).sum(1).mean()); best.append((0.6 * r + h - 0.015 * (T - i / 100 - a), i / 100 + a, r, h))      # 비슷하면 뒤쪽을 (곡을 덜 버리게)
    if not best: return T - C, 0, 0
    b = max(best); return b[1], b[2], b[3]
def one(job):
    src, name = job; x = load(src); e = env(x); top = np.percentile(e, 90); on = np.where(e > top - 42)[0]; x = x[:, max(0, int((on[0] * .05 - .02) * SR)): int((on[-1] + 1) * .05 * SR)]; T = x.shape[1] / SR; e = env(x); note = ""
    if e[-8:].mean() < top - 20: loop = min(T - .2, np.where(e > top - 18)[0][-1] * .05 + .35); how = "스스로 끝남"
    else:
        loop, r, h = seam(x); how = "겹쳐 잇기"; note = "박자 닮음 %.2f, 화음 닮음 %.2f" % (r, h); end = min(x.shape[1], int((loop + 2.6) * SR)); x = x[:, :end]; t = np.arange(end) / SR - (loop - 1.0); u = np.clip(t / (end / SR - loop + 1.0), 0, 1); x = x * np.cos(u * np.pi / 2) ** 1.6
    k = int(.012 * SR); x[:, :k] *= np.linspace(0, 1, k); x[:, -k:] *= np.linspace(1, 0, k); x = S.filt(x, "high", 35, 2); lu = LU.get(name, -19.5); x *= 10 ** ((lu - G.lufs(x)) / 20); c = .7; m = np.abs(x); x = np.where(m > c, np.sign(x) * (c + (.9 - c) * np.tanh((m - c) / (.9 - c))), x)
    p = os.path.join(OUT, name + ".mp3"); subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "libmp3lame", "-b:a", "128k", "-joint_stereo", "1", "-write_xing", "0", "-id3v2_version", "0", p], input=(np.clip(x.T, -1, 1) * 32767).astype("<i2").tobytes(), check=True)
    y = np.concatenate([x[:, : int(loop * SR)], np.zeros((2, 6 * SR))], 1); a = int(loop * SR); q = x[:, a:]; y[:, a: a + q.shape[1]] += q; y[:, a: a + 6 * SR] += x[:, : 6 * SR]; ey = env(y); i = int(loop / .05); ph = S.filt(x, "high", 500, 3); rms = lambda z: 10 * np.log10(np.mean(z * z) + 1e-12)
    near, rest = ey[i - 60: i + 60], ey[20: i - 60]; mid = np.median(rest)
    def gap(z):
        b = m = 0.0
        for v in z: b = b + .05 if v < mid - 14 else 0.0; m = max(m, b)
        return m
    return name, loop, "%-8s %s · 원래 %.1f초 → 한 바퀴 %.2f초 · %dKB · %.1f LUFS 봉우리 %.2f · 폰 대역 %.1f dB · %s\n         이음매 앞뒤 3초: 비는 시간 %.2f초(다른 곳에서 가장 길 때 %.2f초), 가장 큰 곳 %.0f(다른 곳 %.0f) dB" % (name, how, T, loop, os.path.getsize(p) // 1024, G.lufs(x), np.abs(x).max(), rms(ph) - rms(x), note, gap(near), gap(rest), near.max(), rest.max())
if __name__ == "__main__":
    a = sys.argv[1:]; whole = os.path.isdir(a[0]); jobs = [(f, NAME[int(m[1])]) for f in sorted(glob.glob(os.path.join(a[0], "**/*.mp3"), recursive=True)) for m in [re.match(r"(\d+)", os.path.basename(f))] if m and int(m[1]) in NAME] if whole else [(a[0], a[1])]
    os.makedirs(OUT, exist_ok=True); j = os.path.join(R, "js/bgm.js"); t = open(j).read(); L = dict(re.findall(r'"([\w-]+)": ([\d.]+)', re.search(r"var LOOP = \{(.*?)\};", t)[1]))
    if whole: print("빠진 곡:", sorted(set(NAME.values()) - {n for _, n in jobs}) or "없음")
    with ProcessPoolExecutor(3) as ex:
        for n, loop, s in ex.map(one, jobs): L[n] = "%.3f" % loop; print(s, flush=True)
    t = re.sub(r"var LOOP = \{.*?\};", lambda _: "var LOOP = { " + ", ".join('"%s": %s' % q for q in L.items()) + " };", t, count=1); open(j, "w").write(t)
