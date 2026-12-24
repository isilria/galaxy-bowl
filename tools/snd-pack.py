#!/usr/bin/env python3
"""맥에서 뽑은 효과음 견본(mp3) 18개와 광선검(21번)을 게임용 한 파일로 묶기 (0.8.23, 인계서 0-44)
   python3 tools/snd-pack.py <견본 폴더> : assets/snd/real.mp3 를 만들고 js/snd/real.js 의 MAP 줄을 고쳐요. ffmpeg 와 numpy 필요
   여기서는 자르기와 고르기만 하고, 크기와 세기는 js/snd/real.js 가 틀 때 맞춰요"""
import sys, os, re, glob, subprocess, numpy as np
R = 44100; src = sys.argv[1]; root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
def load(n):
    f = glob.glob(os.path.join(src, "%02d_*" % n))[0]
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ac", "1", "-ar", str(R), "-f", "f32le", "-"], capture_output=True, check=True).stdout, "<f4").copy()
def eq(d, pts):      # pts: [(Hz, dB)...] 사이는 비스듬히
    n = len(d); f = np.maximum(np.fft.rfftfreq(2 * n, 1 / R), 1); g = np.interp(np.log(f), np.log([p[0] for p in pts]), [p[1] for p in pts])
    return np.fft.irfft(np.fft.rfft(d, 2 * n) * 10 ** (g / 20), 2 * n)[:n]
def even(d, win, k):      # 크기를 고르게: 느린 크기를 k 만큼 지움
    w = int(win * R); p = np.concatenate([np.full(w, d[:w].std() ** 2), d * d, np.full(w, d[-w:].std() ** 2)]); m = np.sqrt(np.convolve(p, np.hanning(w) / np.hanning(w).sum(), "same")[w:-w]) + 1e-3
    return d * (m / m.mean()) ** -k
def cut(d, t, n, a=0.002, z=0.03):
    d = d[int(t * R):int((t + n) * R)].copy(); i, o = int(a * R), int(z * R); d[:i] *= np.linspace(0, 1, i); d[-o:] *= np.linspace(1, 0, o); return d
C = []
for i, n in enumerate((1, 2, 3)): C.append(("pan%d" % i, cut(eq(load(n), [(150, -30), (260, 0), (5000, 0), (9000, -4), (15000, -9)]), 1.2, 2.65)))      # 고기 굽기: 고른 가운데 부분. 너무 쨍한 위를 조금 눌러요
CH = [(4, 0.514), (4, 1.412), (4, 2.060), (5, 0.025), (5, 1.726), (5, 2.060), (6, 0.349), (6, 1.801), (6, 2.315)]                                       # 대파: 한 번 써는 소리를 셋씩
for i, (n, t) in enumerate(CH): C.append(("chop%d" % i, cut(eq(load(n), [(1400, 0), (3000, 5), (9000, 6)]), t - 0.004, 0.17, 0.001, 0.05)))
for i, (n, t) in enumerate(((7, 0.25), (8, 0.3), (9, 0.15))): C.append(("ship%d" % i, cut(even(eq(load(n), [(120, -40), (300, -16), (600, 0), (1200, 5), (4000, 7), (12000, 3)])[int(t * R):], 0.5, 0.8), 0, 2.75)))      # 우주선: 폰 스피커가 못 내는 낮은 데를 덜고 위를 올려요
for i, (n, t) in enumerate(((10, 0.695), (11, 0.638), (12, 0.555))): C.append(("egg%d" % i, cut(load(n), t, 0.5, 0.002, 0.12)))                          # 계란: 톡, 빠지직
for i, (n, t) in enumerate(((13, 0.42), (14, 0.40), (15, 0.42))): C.append(("milk%d" % i, cut(even(eq(load(n), [(200, -12), (420, 0), (9000, 0), (15000, -6)]), 0.6, 0.85), t, 2.65)))      # 우유: 뒤로 갈수록 작아지는 것을 고르게
for i, (n, t, z) in enumerate(((16, 0.028, .31), (16, 0.60, .3), (17, 0.075, .3), (17, 0.665, .27), (18, 0.072, .32), (18, 0.655, .3))): C.append(("tube%d" % i, cut(load(n), t, z, 0.002, 0.06)))
C.append(("saber0", cut(eq(load(21), [(70, -20), (130, -12), (300, 0), (600, 6), (1200, 10), (3000, 11), (6000, 6), (12000, 0)]), 0.12, 1.42, 0.02, 0.35)))      # 광선검: 낮은 웅 소리가 폰에서 안 들려서 위를 올려요. 가장 센 때가 여기서 0.37초
gap = np.zeros(int(0.06 * R)); mark = 0.9 * np.sin(2 * np.pi * 1000 * np.arange(441) / R); out = [np.zeros(4410), mark, gap]; at = 441 + len(gap); MAP = {}      # 맨 앞의 삐 는 자리 맞추기용 (mp3 는 풀 때마다 앞에 빈 데가 붙어요)
for k, d in C:
    d = d / abs(d).max() * 0.8; q = MAP.setdefault(re.sub(r"\d+$", "", k), []); q.append([at, len(d)]); out += [d, gap]; at += len(d) + len(gap)
x = np.concatenate(out + [np.zeros(2205)]).astype("<f4"); f = os.path.join(root, "assets/snd/real.mp3")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(R), "-ac", "1", "-i", "-", "-c:a", "libmp3lame", "-b:a", "72k", "-map_metadata", "-1", f], input=x.tobytes(), check=True)
j = os.path.join(root, "js/snd/real.js"); s = open(j, encoding="utf8").read(); s = re.sub(r"(?m)^  var MAP = .*$", "  var MAP = " + "{ " + ", ".join(k + ": " + str(v).replace(" ", "") for k, v in MAP.items()) + " };", s); open(j, "w", encoding="utf8").write(s)
print("길이 %.1f초, %d KB" % (len(x) / R, os.path.getsize(f) // 1024))
