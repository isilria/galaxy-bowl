"""은하 한 그릇 음악: 악기를 숫자로 빚어요 (녹음한 소리나 음색 묶음 없음)
줄 악기 = 줄의 떨림을 되먹임으로 흉내(카플러스-스트롱), 두드리는 악기 = 울림 몇 개의 합,
부는 악기 = 배음과 숨소리를 가락 한 줄로 이어서, 전기 피아노 = FM, 피아노 = 배음마다 다른 줄어듦"""
import numpy as np
from numba import njit
from scipy.signal import butter, sosfilt, fftconvolve

SR = 44100
def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def rng(*k): return np.random.default_rng(abs(hash(tuple(int(x * 100) for x in k))) % (2 ** 32))
def filt(x, kind, f, order=2):
    f = np.clip(np.atleast_1d(f), 20, SR * 0.47); f = f[0] if len(f) == 1 else f
    return sosfilt(butter(order, f, kind, fs=SR, output="sos"), x)
def fade(x, dur, rel):
    """손을 떼면 rel 초에 걸쳐 잦아들어요"""
    n = int(dur * SR)
    if n < len(x):
        x = x[: n + int(rel * SR * 5)].copy(); k = len(x) - n; x[n:] *= np.exp(-np.arange(k) / (rel * SR))
    m = min(len(x), 400); x[-m:] *= np.linspace(1, 0, m); return x

# ── 줄 ──
@njit(cache=True)
def _string(exc, n, f, t60, damp, sr):
    P = sr / f; g = 10 ** (-3.0 / (f * t60)); N = int(P - damp - 0.3); fr = P - damp - N; a = (1 - fr) / (1 + fr)
    line = np.zeros(N); y = np.zeros(n); i = 0; last = 0.0; px = 0.0; py = 0.0
    for k in range(n):
        o = line[i]; lp = g * ((1 - damp) * o + damp * last); last = o
        ap = a * lp + px - a * py; px = lp; py = ap
        v = ap + (exc[k] if k < len(exc) else 0.0); line[i] = v; y[k] = v; i += 1
        if i == N: i = 0
    return y
def string(m, dur, vel, seed=0, t60=3.0, damp=0.45, bright=2500, pick=0.18, rel=0.05, body=((110, 1.2), (205, 1.0), (410, 0.6)), knock=0.03, smooth=0.5, buzz=0):
    f = hz(m); r = rng(m, seed, bright); P = SR / f; n = int(min(dur + rel * 5, t60 * 1.3) * SR); L = int(P)
    x = r.uniform(-1, 1, L); tri = np.sin(np.linspace(0, 2 * np.pi, L)); x = x * (1 - smooth) + tri * smooth
    x = np.concatenate([x, np.zeros(L)]); k = max(1, int(P * pick)); y = x.copy(); y[k:] -= 0.85 * x[:-k]
    y = filt(y, "low", bright * (0.55 + 0.75 * vel), 2)
    s = _string(y, n, f, max(0.08, t60 * (hz(52) / f) ** 0.45), damp, SR)
    if buzz: s = s + buzz * filt(np.tanh(6 * s / (np.abs(s).max() + 1e-9)), "high", 1800) * np.exp(-np.arange(n) / SR * 5) * np.abs(s).max()
    out = s.copy()
    for fb, a in body: out += a * 0.35 * filt(s, "bandpass", [fb * 0.82, fb * 1.2], 1)
    if knock: kn = int(0.03 * SR); z = filt(r.normal(0, 1, kn), "low", 900) * np.exp(-np.arange(kn) / (0.006 * SR)); out[:kn] += z * knock * 6 * np.abs(s).max()
    out = filt(out, "high", 50); out *= vel / (np.sqrt(np.mean(out[: int(0.25 * SR)] ** 2)) + 1e-9) * 0.16
    return fade(out, dur, rel)
def nylon(m, d, v, s=0): return string(m, d, v, s, t60=3.2, damp=0.5, bright=2600, pick=0.22, smooth=0.45)
def steel(m, d, v, s=0): return string(m, d, v, s, t60=3.4, damp=0.28, bright=4800, pick=0.13, smooth=0.2, knock=0.02)
def uke(m, d, v, s=0): return string(m, d, v, s, t60=1.5, damp=0.45, bright=3400, pick=0.2, smooth=0.35, body=((260, 1.2), (480, 1.0), (800, 0.5)))
def pizz(m, d, v, s=0): return string(m, max(d, 0.3), v, s, t60=0.75, damp=0.5, bright=2600, pick=0.24, smooth=0.5, body=((280, 1.4), (460, 1.2), (900, 0.6)), knock=0.05, rel=0.08)
def koto(m, d, v, s=0): return string(m, max(d, 0.9), v, s, t60=3.0, damp=0.3, bright=4600, pick=0.09, smooth=0.25, body=((180, 0.8), (520, 1.1), (1100, 0.6)), knock=0.04, rel=0.3, buzz=0.05)
def clav(m, d, v, s=0): return string(m, d, v, s, t60=0.9, damp=0.35, bright=3600, pick=0.1, smooth=0.15, body=((700, 1.0),), rel=0.02)
def upright(m, d, v, s=0):
    """낮은 베이스. 폰 스피커에서도 들리게 위 배음을 조금 더해요"""
    x = string(m, d, v, s, t60=2.2, damp=0.55, bright=1500, pick=0.3, smooth=0.6, body=((90, 1.2), (180, 0.8)), knock=0.06, rel=0.05)
    h = filt(np.tanh(9 * x), "bandpass", [280, 1300], 1); return x * 0.95 + h * 0.30 * v
def ebass(m, d, v, s=0):
    x = string(m, d, v, s, t60=3.0, damp=0.42, bright=2200, pick=0.16, smooth=0.5, body=(), knock=0.0, rel=0.03)
    h = filt(np.tanh(8 * x), "bandpass", [280, 1700], 1); return x + h * 0.13 * v

# ── 두드리는 악기 (울림 몇 개의 합) ──
def modal(m, d, v, parts, rel=0.2, hit=0.0, hitf=2500, trem=0, seed=0, long=1.0):
    f = hz(m); T = min(d + rel * 5, max(p[2] for p in parts) * long * 1.4); n = int(T * SR); t = np.arange(n) / SR; x = np.zeros(n); r = rng(m, seed, v)
    for ratio, a, t60 in parts:
        if f * ratio > 15000: continue
        x += a * (v ** (0.3 * (ratio - 1) ** 0.5)) * np.sin(2 * np.pi * f * ratio * t + r.uniform(0, 0.3)) * np.exp(-6.9 * t / (t60 * long * (hz(72) / f) ** 0.4))
    if trem: x *= 1 - trem * 0.5 * (1 + np.sin(2 * np.pi * 5.1 * t + seed))
    x[:60] *= np.linspace(0, 1, 60)
    if hit: k = int(0.02 * SR); x[:k] += hit * v * filt(r.normal(0, 1, k), "low", hitf) * np.exp(-np.arange(k) / (0.003 * SR))
    return fade(x * v * 0.42, d, rel)
def vibes(m, d, v, s=0): return modal(m, max(d, 0.5), v, ((1, 1, 3.4), (4, 0.16, 1.2), (9.9, 0.05, 0.3)), rel=0.35, hit=0.12, hitf=1800, trem=0.32, seed=s)
def marimba(m, d, v, s=0): return modal(m, 2, v, ((1, 1, 0.75), (3.93, 0.28, 0.22), (9.3, 0.1, 0.07)), hit=0.35, hitf=2200, seed=s)
def kalimba(m, d, v, s=0): return modal(m, 2.5, v, ((1, 1, 1.5), (2.01, 0.1, 0.7), (5.6, 0.12, 0.18), (8.3, 0.05, 0.09)), hit=0.3, hitf=1500, seed=s)
def mbox(m, d, v, s=0): return modal(m, 3.5, v, ((1, 1, 2.0), (2.0, 0.22, 1.2), (3.01, 0.12, 0.8), (5.42, 0.10, 0.35), (8.9, 0.03, 0.12)), hit=0.16, hitf=5000, seed=s)

# ── 건반 ──
def rhodes(m, d, v, s=0):
    f = hz(m); n = int((d + 0.5) * SR); t = np.arange(n) / SR; k = (hz(60) / f) ** 0.5; w = 2 * np.pi * f * t
    body = np.sin(w + (0.25 + 1.1 * v * v) * k * np.exp(-t * 2.6) * np.sin(w * 1.0 + 0.2)); body2 = np.sin(w * 1.0012 + 0.5 * k * v * np.exp(-t * 1.4) * np.sin(2 * w))
    tine = np.sin(w + 0.55 * v * k * np.exp(-t * 14) * np.sin(14 * w)) if f * 14 < 15000 else np.sin(w)
    x = (0.5 * body + 0.3 * body2 + 0.25 * tine) * np.exp(-t * (0.75 + f / 900)); x = np.tanh(1.5 * x * (0.5 + v * 0.7)) * 0.42 * v ** 0.4
    x[:90] *= np.linspace(0, 1, 90); return fade(x * (0.35 + 0.65 * v), d, 0.07)
def piano(m, d, v, s=0, soft=0.0):
    f = hz(m); n = int(min(d + 0.6, 7) * SR); t = np.arange(n) / SR; x = np.zeros(n); r = rng(m, s); B = 0.00025 * (f / 261) ** 1.3
    K = int(min(34, 9500 / f)); cut = (900 + 4600 * v ** 1.4) * (1 - 0.6 * soft) * (0.7 + 0.3 * (f / 261) ** 0.5); slow = 9.0 * (hz(48) / f) ** 0.55
    for k in range(1, K + 1):
        fk = k * f * np.sqrt(1 + B * k * k); a = abs(np.sin(np.pi * k * 0.122)) / k ** 0.75 * np.exp(-fk / cut); a += 0.0
        if a < 3e-4: continue
        d1 = 6.9 / (slow * 0.28 / (1 + 0.10 * k)); d2 = 6.9 / (slow / (1 + 0.16 * k)); e = 0.72 * np.exp(-d1 * t) + 0.28 * np.exp(-d2 * t)
        for c in (-0.35, 0.3): x += 0.5 * a * e * np.sin(2 * np.pi * fk * 2 ** (c * (1 + 0.1 * r.normal()) / 1200) * t + r.uniform(0, 0.6))
    kn = int(0.05 * SR); x[:kn] += filt(r.normal(0, 1, kn), "bandpass", [70, 700 if soft else 1500]) * np.exp(-np.arange(kn) / (0.008 * SR)) * (0.05 + 0.05 * v)
    x[:50] *= np.linspace(0, 1, 50); x *= v / (np.sqrt(np.mean(x[: int(0.25 * SR)] ** 2)) + 1e-9) * 0.13; return fade(x, d, 0.09)
def felt(m, d, v, s=0): return piano(m, d, v, s, soft=0.75)

# ── 이어 부는 가락: 여러 음을 한 숨으로 ──
KINDS = {  # 배음 크기, 숨소리, 떨림 깊이(센트), 시작 빠르기, 미끄러짐
    "flute": ([1, .46, .22, .09, .05, .02], .055, 16, .045, .03), "whistle": ([1, .06, .03], .035, 24, .03, .04),
    "clar": ([1, .05, .52, .07, .26, .06, .13, .04, .06], .015, 7, .022, .018), "reed": ([.8, 1, .75, .55, .5, .35, .28, .2, .15, .1, .07], .02, 9, .035, .02),
    "horn": ([.9, 1, .85, .62, .42, .3, .2, .12, .08, .05], .012, 9, .028, .02), "star": ([1, .16, .10, .03], .0, 26, .07, .075), "oboe": ([.55, .95, 1, .62, .36, .30, .2, .12, .08, .05], .012, 13, .03, .02), "bassoon": ([.5, .95, 1, .75, .42, .25, .2, .16, .1, .07, .05], .014, 7, .028, .02),
    "violin": ([1, .8, .62, .5, .42, .3, .27, .22, .18, .14, .12, .1, .08, .06], .018, 19, .05, .03), "cello": ([.8, 1, .8, .62, .5, .4, .34, .28, .22, .18, .15, .12, .1, .08, .07, .05], .018, 17, .06, .035),
    "shaku": ([1, .34, .24, .09, .04], .06, 30, .06, .06)}
def line(kind, notes, total, seed=0):
    """notes: (시작초, 길이초, 음, 세기). 겹치면 이어 불러요"""
    H, br, vib, att, gl = KINDS[kind]; n = int(total * SR); f = np.zeros(n); e = np.zeros(n); vb = np.zeros(n); r = rng(seed, len(notes)); notes = sorted(notes); last = 0
    for i, (t, d, m, v) in enumerate(notes):
        a = int(t * SR); b = min(n, int((t + d) * SR)); f[last if i == 0 else a:] = m; e[a:b] = v
        k = np.arange(max(0, b - a)) / SR; e[a:b] *= 0.84 + 0.2 * np.sin(np.pi * np.minimum(1, k / d) ** 0.7); vb[a:b] = np.clip((k - 0.22) / 0.35, 0, 1)
        if i and t - notes[i - 1][0] - notes[i - 1][1] < 0.03: g = int(0.012 * SR); e[max(0, a - g): a] *= 0.55
    f[: int(notes[0][0] * SR)] = notes[0][2]
    one = lambda x, tc: _smooth(x, np.exp(-1 / (tc * SR)))
    fm = one(f, gl / 2.2); en = one(one(e, att / 2), att / 2.5); vb = one(vb, 0.05); drift = one(r.normal(0, 1, n), 0.3); drift *= 4 / (drift.std() + 1e-9)
    t = np.arange(n) / SR
    sc = np.zeros(n)
    for i, (t0, d, m, v) in enumerate(notes):      # 새 숨은 살짝 아래에서 올라와요
        if i == 0 or t0 - notes[i - 1][0] - notes[i - 1][1] > 0.05: a = int(t0 * SR); q = min(n - a, int(0.15 * SR)); sc[a:a + q] = -28 * np.exp(-np.arange(q) / (0.035 * SR))
    cents = sc + vib * vb * np.sin(2 * np.pi * (5.0 + 0.25 * np.sin(2 * np.pi * 0.13 * t)) * t) + drift
    fq = hz(fm + cents / 100); ph = 2 * np.pi * np.cumsum(fq) / SR; x = np.zeros(n)
    for k, a in enumerate(H, 1): x += a * en ** (1 + 0.28 * (k - 1)) * np.sin(k * ph + 0.4 * k) * np.clip((13000 - k * fq) / 3000, 0, 1)
    if br: nz = r.normal(0, 1, n); x += br * en * (filt(nz, "bandpass", [700, 3800], 1) * 1.6 + 0.6 * filt(nz, "bandpass", [350, 1200], 1)) * (1 + 0.5 * vb)
    x *= 1 + 0.10 * vb * np.sin(2 * np.pi * 5 * t); return x * 0.30 / np.sqrt(np.sum(np.square(H)))
BOW = {"violin": ((290, 3), (480, 4), (1050, 2.5), (2700, 4)), "cello": ((110, 3), (220, 4), (420, 3), (1300, 3), (2200, 3)), "oboe": ((1050, 5), (2900, 3)), "bassoon": ((480, 5), (1150, 2))}
def body(x, kind):
    """울림통: 악기 몸이 키워 주는 높이"""
    y = x * 0.75
    for f, d in BOW[kind]: y = y + (10 ** (d / 20) - 1) * filt(x, "bandpass", [f * 0.8, f * 1.25], 1)
    return y
@njit(cache=True)
def _smooth(x, a):
    y = np.zeros(len(x)); v = x[0]
    for i in range(len(x)): v = a * v + (1 - a) * x[i]; y[i] = v
    return y

# ── 고전 악기 ──
def harp(m, d, v, s=0): return string(m, max(d, 0.3), v, s, t60=3.4, damp=0.42, bright=3600, pick=0.32, smooth=0.5, body=((150, 0.8), (300, 1.0), (600, 0.5)), knock=0.02, rel=0.16)
def harps(m, d, v, s=0):
    """하프시코드: 뜯는 쇠줄 두 벌(한 벌은 한 옥타브 위)"""
    a = string(m, d, v, s, t60=2.4, damp=0.14, bright=7500, pick=0.11, smooth=0.12, body=((420, 0.6), (900, 0.5)), knock=0.05, rel=0.03); b = string(m + 12, d, v * 0.6, s, t60=1.8, damp=0.14, bright=8000, pick=0.13, smooth=0.1, body=(), knock=0.0, rel=0.03)
    n = max(len(a), len(b)); return np.pad(a, (0, n - len(a))) + 0.55 * np.pad(b, (0, n - len(b)))
def glock(m, d, v, s=0): return modal(m, 3, v, ((1, 1, 1.9), (2.76, 0.25, 0.7), (5.4, 0.12, 0.25)), hit=0.15, hitf=6000, seed=s)
def celesta(m, d, v, s=0): return modal(m, 3, v, ((1, 1, 1.5), (2.0, 0.10, 0.8), (3.98, 0.14, 0.35), (8.2, 0.03, 0.1)), hit=0.18, hitf=2500, seed=s)
def timp(m, d, v, s=0):
    x = modal(m, 2.5, v, ((1, 1, 0.75), (1.5, 0.62, 0.6), (1.98, 0.4, 0.45), (2.44, 0.24, 0.32), (2.9, 0.16, 0.25), (4.1, 0.1, 0.12)), hit=0.9, hitf=1600, seed=s); h = filt(np.tanh(7 * x), "bandpass", [380, 1500], 1) * np.exp(-np.arange(len(x)) / (0.14 * SR)); return x + 0.22 * v * h      # 폰에서도 '둥'이 들리게

# ── 깔개 ──
def saw(f, n, ph):
    dt = f / SR; p = (ph + np.cumsum(np.broadcast_to(dt, n))) % 1; y = 2 * p - 1
    a = p < dt; u = p / dt; y = np.where(a, y - (u + u - u * u - 1), y); b = p > 1 - dt; u = (p - 1) / dt; return np.where(b, y - (u * u + u + u + 1), y)
def strings(m, d, v, s=0, att=0.22, cut=2300, rel=0.35):
    """현악 여럿. (왼쪽, 오른쪽)"""
    n = int((d + rel * 4) * SR); r = rng(m, s); t = np.arange(n) / SR; out = []
    for ch in range(2):
        x = np.zeros(n)
        for q in range(4): x += saw(hz(m + (r.uniform(-9, 9) + 5 * np.sin(2 * np.pi * r.uniform(4.2, 5.8) * t + r.uniform(0, 6))) / 100), n, r.uniform())
        x = filt(filt(x, "low", cut * (0.6 + 0.6 * v), 2), "high", 180, 1); x *= np.minimum(1, t / att) ** 1.4; k = int(d * SR); x[k:] *= np.exp(-np.arange(n - k) / (rel * SR)); x[-400:] *= np.linspace(1, 0, 400); out.append(x * 0.055 * v)
    return np.stack(out)
def pad(m, d, v, s=0): return strings(m, d, v, s, att=0.9, cut=1300, rel=0.7)
def stab(m, d, v, s=0): return strings(m, d, v, s, att=0.03, cut=3000, rel=0.07)
def vlns(m, d, v, s=0): return strings(m, d, v, s, att=0.07, cut=3300, rel=0.12)
def spic(m, d, v, s=0):
    """통통 튀기는 활"""
    x = strings(m, min(d, 0.13), v, s, att=0.006, cut=3900, rel=0.045); k = min(x.shape[1], int(0.03 * SR)); r = rng(m, s, 3); x[:, :k] += filt(r.normal(0, 1, k), "bandpass", [900, 4500], 1) * np.exp(-np.arange(k) / (0.007 * SR)) * 0.10 * v; return x * 1.5
def accord(m, d, v, s=0):
    """아코디언: 살짝 어긋난 리드 둘"""
    n = int((d + 0.12) * SR); r = rng(m, s); x = saw(np.full(n, hz(m)), n, r.uniform()) + 0.8 * saw(np.full(n, hz(m + 0.09)), n, r.uniform()); x = filt(filt(x, "low", 2600, 1), "high", 250, 1)
    t = np.arange(n) / SR; x *= np.minimum(1, t / 0.03); return fade(x * 0.09 * v, d, 0.03)

# ── 북과 작은 타악기 ──
def _nz(r, T): return r.normal(0, 1, int(T * SR))
def drum(name, v=1.0, s=0):
    r = rng(len(name), sum(map(ord, name)), s); E = lambda n, tc: np.exp(-np.arange(n) / (tc * SR))
    def tones(T, L):
        n = int(T * SR); t = np.arange(n) / SR; x = np.zeros(n)
        for f0, f1, sw, a, tc in L: x += a * np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t / sw)) / SR) * np.exp(-t / tc)
        return x
    if name == "kick": x = tones(.35, ((165, 52, .022, 1, .10), (330, 104, .02, .28, .05))); x[:300] += .25 * filt(_nz(r, .1)[:300], "low", 3500) * E(300, .0015)
    elif name == "softkick": x = tones(.3, ((120, 55, .02, .9, .09), (240, 110, .02, .22, .05)))
    elif name == "snare": x = tones(.22, ((240, 185, .02, .55, .05), (420, 330, .02, .25, .03))) ; z = filt(_nz(r, .22), "bandpass", [1200, 6500], 1); x += .42 * z * E(len(z), .055)
    elif name == "brush": z = filt(_nz(r, .2), "bandpass", [900, 5200], 1); t = np.arange(len(z)) / SR; x = .5 * z * np.minimum(1, t / .006) * np.exp(-t / .045)
    elif name == "swirl": z = filt(_nz(r, .42), "bandpass", [1100, 4200], 1); t = np.arange(len(z)) / len(z); x = .3 * z * np.sin(np.pi * t) ** 1.5
    elif name == "rim": x = tones(.09, ((1720, 1700, .01, .5, .012), (820, 800, .01, .6, .016), (2650, 2600, .01, .2, .008)))
    elif name == "hat": z = filt(_nz(r, .07), "bandpass", [6000, 11500], 2); x = .5 * z * E(len(z), .014)
    elif name == "ohat": z = filt(_nz(r, .3), "bandpass", [5500, 11000], 2); x = .4 * z * E(len(z), .075)
    elif name == "ride":
        n = int(.9 * SR); t = np.arange(n) / SR; x = np.zeros(n); q = np.random.default_rng(5)
        for _ in range(26): x += q.uniform(.3, 1) * np.sin(2 * np.pi * q.uniform(2600, 8800) * t + q.uniform(0, 6)) * np.exp(-t / q.uniform(.08, .32))
        x = x * .035 + tones(.9, ((3100, 3100, 1, .10, .05),))
    elif name == "shaker": z = filt(_nz(r, .1), "bandpass", [4200, 9500], 1); t = np.arange(len(z)) / SR; x = .42 * z * np.minimum(1, t / .022) * np.exp(-np.maximum(0, t - .022) / .014)
    elif name == "tamb": z = filt(_nz(r, .2), "bandpass", [5200, 10500], 2); x = .4 * z * E(len(z), .04) + tones(.2, ((6700, 6700, 1, .06, .05), (8150, 8150, 1, .05, .04)))
    elif name == "clap":
        x = np.zeros(int(.22 * SR)); z = filt(_nz(r, .22), "bandpass", [900, 3600], 1)
        for o, a in ((0, .5), (.011, .6), (.021, .8)): k = int(o * SR); x[k:] += a * z[: len(x) - k] * E(len(x) - k, .009 if o < .02 else .05)
        x *= .6
    elif name == "snap": x = .5 * filt(_nz(r, .1), "bandpass", [1500, 3400], 1) * E(int(.1 * SR), .013) + tones(.1, ((2200, 2100, .01, .2, .01),))
    elif name in ("congaH", "congaL", "bongo"): f = {"congaH": 330, "congaL": 220, "bongo": 470}[name]; x = tones(.3, ((f * 1.14, f, .012, .8, .075), (f * 1.62, f * 1.55, .01, .22, .03))); z = filt(_nz(r, .02), "low", 3500); x[: len(z)] += .22 * z * E(len(z), .003)
    elif name in ("wood", "woodL"): f = 1050 if name == "wood" else 760; x = tones(.09, ((f, f, .01, .7, .016), (f * 2.5, f * 2.5, .01, .2, .007)))
    elif name == "tri": x = tones(1.2, ((4180, 4180, 1, .12, .35), (6350, 6350, 1, .07, .22), (8900, 8900, 1, .04, .12)))
    elif name in ("tom", "taiko"): f = 128 if name == "tom" else 82; x = tones(.55, ((f * 1.7, f, .03, .9, .14), (f * 3.2, f * 2.2, .02, .3, .06), (f * 4.6, f * 3.6, .02, .3, .045), (f * 7, f * 6, .02, .16, .03))); z = filt(_nz(r, .03), "low", 2600); x[: len(z)] += .3 * z * E(len(z), .004)
    elif name == "roll": n = int(.5 * SR); x = np.zeros(n); z = filt(_nz(r, .06), "bandpass", [900, 6000], 1) * E(int(.06 * SR), .012); [x.__setitem__(slice(a, a + len(z)), x[a:a + len(z)] + z * (.15 + .35 * a / n)) for a in range(0, n - len(z), int(.031 * SR))]
    elif name == "anvil": x = tones(.5, ((2350, 2350, 1, .22, .10), (3710, 3710, 1, .16, .07), (5480, 5480, 1, .10, .05), (820, 800, .01, .3, .02)))
    elif name == "clink": x = tones(.35, ((1870, 1870, 1, .22, .06), (3290, 3290, 1, .16, .05), (4650, 4650, 1, .08, .035)))
    elif name == "crash": z = filt(_nz(r, 1.6), "bandpass", [3200, 10500], 1); x = .3 * z * E(len(z), .33)
    else: raise KeyError(name)
    x = x.copy(); x[-60:] *= np.linspace(1, 0, 60); return x * v * 0.5

def room(T=1.4, bright=4200, pre=0.014, seed=3):
    """방 울림. (왼쪽, 오른쪽)"""
    n = int((T * 1.1 + pre) * SR); t = np.arange(n) / SR; out = []
    for ch in range(2):
        r = np.random.default_rng(seed + ch); x = np.zeros(n); q = r.normal(0, 1, n)
        for lo, hi, k in ((180, 700, 1.0), (700, 2200, .85), (2200, bright, .55)): x += filt(q, "bandpass", [lo, hi], 1) * np.exp(-6.9 * t / (T * k))
        x *= np.minimum(1, t / .02)
        for _ in range(7): x[int(r.uniform(.004, .045) * SR)] += r.uniform(-1, 1) * 2.2
        x = np.concatenate([np.zeros(int(pre * SR)), x])[:n]; out.append(x / np.sqrt(np.sum(x * x)))
    return np.stack(out)
def reverb(x, ir): return np.stack([fftconvolve(x[c], ir[c])[: x.shape[1]] for c in range(2)])
