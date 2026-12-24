"""읽은 목소리를 빠르게 뭉개기 (numpy 만 씀). wav 하나 → 뭉갠 wav
쓰기: python3 mash.py 넣을.wav 나올.wav 단계(1~4)
  1 조금 들림   : 1.7배 빠르게, 반음 4 올림. 낱말이 띄엄띄엄 들려요
  2 들릴 듯 말 듯: 2.1배, 반음 5. 글자마다 끝을 덜어 내서 이어 붙여요
  3 거의 안 들림 : 2.4배, 반음 6. 글자를 더 짧게 자르고 이웃한 글자를 가끔 바꿔요
  4 솰랴솰랴    : 2.6배, 반음 7. 글자를 자주 바꾸고 가끔 거꾸로. 억양과 목소리 결만 남아요
말의 높낮이는 남아야 해서, 자리를 바꾼 글자는 원래 그 자리에 있던 글자의 높이로 옮겨요. 같은 목소리, 같은 단계면 늘 같은 소리예요"""
import sys, wave
import numpy as np
LEVEL = {1: dict(speed=1.7, semi=4, keep=1.0, swap=0.0, rev=0.0), 2: dict(speed=2.1, semi=5, keep=0.72, swap=0.0, rev=0.0),
         3: dict(speed=2.4, semi=6, keep=0.62, swap=0.35, rev=0.0), 4: dict(speed=2.6, semi=7, keep=0.56, swap=0.7, rev=0.25)}

def read(f):
    with wave.open(f) as w:
        assert w.getsampwidth() == 2, "16비트 wav 로 저장해 주세요"
        d = np.frombuffer(w.readframes(w.getnframes()), "<i2").reshape(-1, w.getnchannels()).mean(1) / 32768; return d, w.getframerate()
def write(f, d, r):
    with wave.open(f, "w") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(r); w.writeframes((np.clip(d, -0.98, 0.98) * 32767).astype("<i2").tobytes())

def resample(d, k):      # k 배 높게, k 배 짧게. 높은 데는 먼저 덜어서 안 지글거리게
    if k > 1:
        F = np.fft.rfft(d); F[int(len(F) / k):] = 0; d = np.fft.irfft(F, len(d))
    return np.interp(np.arange(0, len(d) - 1, k), np.arange(len(d)), d)
def stretch(d, k, r):    # 높이는 그대로 두고 길이를 k 배로 (물결 모양이 맞는 자리를 찾아 겹쳐 잇기)
    n = int(r * 0.03); h = n // 2; s = int(r * 0.009); win = np.hanning(n + 1)[:n]; out = np.zeros(int(len(d) * k) + n * 2); wt = out.copy(); d = np.pad(d, (s, n * 2 + s)); p = 0; o = 0; prev = None
    while o + n < len(out) and p + n + s < len(d) - n:
        c = int(p)
        if prev is not None:
            seg = d[c:c + n + 2 * s]; q = np.correlate(seg, prev, "valid"); e = np.sqrt(np.convolve(seg ** 2, np.ones(n), "valid")) + 1e-6; c += int(np.argmax(q / e))
        else: c += s
        out[o:o + n] += d[c:c + n] * win; wt[o:o + n] += win; prev = d[c + h:c + h + n]; o += h; p += h / k
    return (out / np.maximum(wt, 0.05))[:int(len(d) * k) - int((n * 2 + 2 * s) * k)]
def pitch(d, r):         # 가운데 높이(Hz). 못 찾으면 0
    n = min(len(d), int(r * 0.06)); a = (len(d) - n) // 2; x = d[a:a + n] * np.hanning(n)
    if n < r * 0.02 or np.sqrt((x ** 2).mean()) < 0.004: return 0
    F = np.abs(np.fft.rfft(x, 4 * n)) ** 2; ac = np.fft.irfft(F); lo, hi = int(r / 500), min(int(r / 70), n - 1); i = lo + int(np.argmax(ac[lo:hi])); return r / i if ac[i] > 0.35 * ac[0] else 0

def syllables(d, r):     # 크기 물결의 골짜기에서 글자를 나눠요. 조용한 데는 쉼
    hop = int(r * 0.005); e = np.sqrt(np.convolve(d ** 2, np.ones(hop * 4) / (hop * 4), "same")[::hop]); k = np.hanning(11); e = np.convolve(e, k / k.sum(), "same"); th = e.max() * 0.07; cut = [0]; i = 1
    for i in range(2, len(e) - 2):
        if e[i] <= e[i - 1] and e[i] < e[i + 1] and i - cut[-1] >= 16: cut.append(i)      # 80ms 보다 짧게는 안 나눠요
    cut.append(len(e)); L = []
    for a, b in zip(cut, cut[1:]):
        while b - a > 52: L.append((a, a + 34)); a += 34      # 길게 붙은 글자
        L.append((a, b))
    return [(a * hop, min(len(d), b * hop), e[a:b].max() > th) for a, b in L if b > a]

def mash(d, r, level=3, seed=1):
    o = LEVEL[level]; rnd = np.random.default_rng(seed); d = d - d.mean(); d = d / (np.abs(d).max() + 1e-9) * 0.7; on = np.flatnonzero(np.abs(d) > 0.02)
    if len(on): d = d[on[0]:on[-1] + 1]
    want = len(d) / o["speed"]; S = syllables(d, r); idx = list(range(len(S))); i = 0
    while i < len(S) - 1:
        if S[i][2] and S[i + 1][2] and rnd.random() < o["swap"]: idx[i], idx[i + 1] = idx[i + 1], idx[i]; i += 2
        else: i += 1
    parts = []
    for at, k in enumerate(idx):
        a, b, loud = S[k]; x = d[a:b]
        if not loud: parts.append(np.zeros(int(min((b - a), r * 0.12) * 0.5))); continue      # 쉼은 짧게
        if k != at:
            f0, f1 = pitch(x, r), pitch(d[S[at][0]:S[at][1]], r)
            if f0 and f1: x = resample(x, float(np.clip(f1 / f0, 0.75, 1.33)))
        n = max(int(r * 0.03), int(len(x) * o["keep"])); x = x[int((len(x) - n) * 0.3):][:n].copy()
        if rnd.random() < o["rev"]: x = x[::-1].copy()
        parts.append(x)
    f = int(r * 0.006); y = np.zeros(sum(len(x) for x in parts) + f); at = 0
    for x in parts:      # 6ms 씩 겹쳐 잇기
        m = min(f, len(x) // 2)
        if m: x[:m] *= np.linspace(0, 1, m); x[-m:] *= np.linspace(1, 0, m)
        y[at:at + len(x)] += x; at += len(x) - m
    y = resample(y[:at + f], 2 ** (o["semi"] / 12)); y = stretch(y, want / len(y), r); F = np.fft.rfft(y); hz = np.fft.rfftfreq(len(y), 1 / r)
    F *= 1 / (1 + (170 / np.maximum(hz, 1)) ** 4) / np.sqrt(1 + (hz / (7500 - 700 * level)) ** 6); y = np.fft.irfft(F, len(y))      # 폰이 못 내는 낮은 소리와 쇳소리 덜기
    y = np.tanh(y / (np.sqrt((y ** 2).mean()) + 1e-9) * 0.11 / 0.5) * 0.5; m = int(r * 0.008); y[:m] *= np.linspace(0, 1, m); y[-m:] *= np.linspace(1, 0, m); return y
if __name__ == "__main__":
    d, r = read(sys.argv[1]); write(sys.argv[2], mash(d, r, int(sys.argv[3])), r)
