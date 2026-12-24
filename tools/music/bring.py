"""밖에서 만든 곡(맥의 ACE-Step mp3)을 게임에 맞게 다듬기
  python3 tools/music/bring.py 폴더          폴더 안의 23_*.mp3 … 33_*.mp3 를 모두 (번호 → 이름은 아래 NAME)
  python3 tools/music/bring.py 곡.mp3 이름   하나만
앞뒤 조용한 곳 자르기 → 되풀이 자리 찾기 → 크기 맞추기 → assets/bgm/이름.mp3 (128kbps) → js/bgm.js 의 LOOP 고쳐 적기
되풀이: 곡 끝쪽에서 처음 몇 초와 박자(소리가 튀는 때)와 화음(열두 음)이 가장 닮은 자리를 찾아요. 거기서 처음을 겹쳐 틀고, 끝은 그 1초 전부터 줄어들어요.
PLAN: 사람이 골라 둔 자리. tools/music/repeat.py 로 곡 안에서 같은 대목이 다시 나오는 곳을 찾아 적어요. [(처음, 끝), …, (다시, 끝)] 은 원래 곡의 초. 마지막 끝에서 처음으로 돌아가요
곡이 스스로 잦아들며 끝나면 다 잦아들 때쯤 처음을 겹쳐요. mp3 앞뒤에 붙는 짧은 빈틈은 <audio> 둘을 겹쳐 틀어서(js/bgm.js) 안 들려요"""
import sys, os, re, glob, subprocess, numpy as np
from concurrent.futures import ProcessPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import song as G, synth as S
NAME = {23: "title", 24: "report", 25: "evening", 26: "day", 27: "market", 28: "tools", 29: "gear", 30: "potion", 31: "hire", 32: "late", 33: "battle"}
LU = {"battle": -18.5, "late": -20.0, "report": -20.0}      # 나머지는 -19.5
# 앞의 둘 이상 토막은 같은 대목끼리 이은 것 (더 길게). 세 번째 값은 닮은 대목이 있는 자리(돌아간 뒤 몇 초)
PLAN = {"title": ([(0, 90.76), (13.48, 69.48)], 0.5), "report": ([(0, 83.16)], 2.6), "evening": ([(0, 71.96)], 8.4), "day": ([(0, 67.20)], 2.1), "tools": ([(0, 62.24)], 10.6), "battle": ([(0, 61.16), (23.76, 49.88)], 2.9)}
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
def flux(z, n=1024, h=110):
    """0.0025초마다 소리가 튀는 정도 (0.02초쯤 뭉갬)"""
    k = (len(z) - n) // h; X = np.log1p(200 * np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(z, n)[:: h][:k] * np.hanning(n), axis=1)) / n * 4); f = np.maximum(0, X[4:] - X[:-4]).sum(1); w = np.hanning(11); return np.convolve(f, w / w.sum(), "same")
def fine(m, p, q, w=6.0):
    """p초와 q초의 6초가 가장 잘 겹치게 q 를 0.0025초까지. 앞뒤 0.09초 안에서"""
    s = 110 / SR; n = int(w * SR); r = int(.09 * SR); p, q = int(p * SR), int(q * SR); a = flux(m[p: p + n]); v = flux(m[max(0, q - r): q + n + r]); b = max(0, q - r); c = [(np.corrcoef(a[: min(len(a), len(v) - d)], v[d: d + min(len(a), len(v) - d)])[0, 1], d) for d in range(0, int(2 * r / 110) + 1) if len(v) - d > 600]
    return (b + max(c)[1] * 110) / SR, max(c)[0]
def plan(x, segs, at):
    """토막을 이은 곡과 한 바퀴 길이. 잇는 곳은 앞뒤가 닮은 5초 가운데 가장 조용한 데서 0.09초 겹쳐요"""
    m = x.mean(0); segs = [list(s) for s in segs]; d, r = fine(m, at, segs[-1][1] + at); segs[-1][1] = d - at; note = ["닫는 곳 %.3f초, 맞음 %.2f" % (segs[-1][1], r)]; out = x[:, : int(segs[0][1] * SR)]; e = env(x, .02)
    for i in range(1, len(segs)):
        b, a = segs[i - 1][1], segs[i][0]; a, r = fine(m, b, a); ib, ia = int(b / .02), int(a / .02); o = int(np.argmin(e[ib + 5: ib + 240] + e[ia + 5: ia + 240])) + 5; o = o * .02; b += o; a += o; n = int(.09 * SR); g = np.linspace(0, np.pi / 2, n); start = int(segs[i - 1][0] * SR) if i == 1 else None
        A = x[:, start: int(b * SR)].copy() if i == 1 else out; f = x[:, int(b * SR): int(b * SR) + n] * np.cos(g) + x[:, int(a * SR): int(a * SR) + n] * np.sin(g); out = np.concatenate([A, f, x[:, int(a * SR) + n:]], 1); L = A.shape[1] / SR + segs[-1][1] - a; note.append("%.2f → %.2f 이음, 맞음 %.2f" % (b, a, r))
    return (out, L, " · ".join(note)) if len(segs) > 1 else (x, segs[-1][1], note[0])
def shape(src, name):
    """게임에 넣을 소리까지 다듬기 (압축 앞까지). tools/music/carol.py 도 이 자리에서 시작해요"""
    x = load(src); fix = None
    if name in PLAN: x, fix, note0 = plan(x, *PLAN[name])
    e = env(x); top = np.percentile(e, 90); on = np.where(e > top - 42)[0]; x = x[:, max(0, int((on[0] * .05 - .02) * SR)): int((on[-1] + 1) * .05 * SR)]; T = x.shape[1] / SR; e = env(x); note = ""
    if fix or e[-8:].mean() >= top - 20:
        if fix: loop, how, note = fix, "정해 둔 자리", note0
        else: loop, r, h = seam(x); how = "겹쳐 잇기"; note = "박자 닮음 %.2f, 화음 닮음 %.2f" % (r, h)
        end = min(x.shape[1], int((loop + 2.6) * SR)); x = x[:, :end]; t = np.arange(end) / SR - (loop - 1.0); u = np.clip(t / (end / SR - loop + 1.0), 0, 1); x = x * np.cos(u * np.pi / 2) ** 1.6
    else: loop = min(T - .2, np.where(e > top - 18)[0][-1] * .05 + .35); how = "스스로 끝남"
    k = int(.012 * SR); x[:, :k] *= np.linspace(0, 1, k); x[:, -k:] *= np.linspace(1, 0, k); x = S.filt(x, "high", 35, 2); lu = LU.get(name, -19.5); x *= 10 ** ((lu - G.lufs(x)) / 20); c = .7; m = np.abs(x); x = np.where(m > c, np.sign(x) * (c + (.9 - c) * np.tanh((m - c) / (.9 - c))), x)
    return x, loop, T, how, note
def pack(x, p): subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "libmp3lame", "-b:a", "128k", "-joint_stereo", "1", "-write_xing", "0", "-id3v2_version", "0", p], input=(np.clip(x.T, -1, 1) * 32767).astype("<i2").tobytes(), check=True)
def one(job):
    src, name = job; x, loop, T, how, note = shape(src, name); p = os.path.join(OUT, name + ".mp3"); pack(x, p)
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
