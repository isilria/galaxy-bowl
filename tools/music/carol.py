"""크리스마스 편곡: 시작 화면 왈츠(title)와 저녁 영업 곡(evening)을 경쾌한 캐롤 느낌으로
  python3 tools/music/carol.py 원본폴더 [title|evening ...]   (원본폴더: 23_waltz_long.mp3, 25_evening.mp3 가 있는 곳)
  → assets/bgm/title-xmas.mp3, evening-xmas.mp3 와 js/bgm.js 의 LOOP
원래 녹음을 온음 하나 높고 1.12배 빠르게 돌리고(55/49. 테이프를 빨리 돌리는 것처럼이라 소리가 안 상해요), 그 위에
썰매 방울, 글로켄슈필과 첼레스타(원래 가락을 따라가요), 종, 뜯는 현악 반주, 콘트라베이스, 북과 말발굽 소리를 새로 얹어요.
가락, 박자 자리, 박자마다 울리는 음은 원래 녹음에서 받아 적은 것(carol-notes.json)이에요. 새로 얹는 음은 그 순간 원래 녹음에서 이미 울리고 있는 음에서만 골라서 부딪히지 않아요.
있는 캐롤 곡의 가락은 하나도 안 썼어요."""
import sys, os, re, json, numpy as np
from scipy.signal import resample_poly
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import song as G, synth as S, bring as B
SR = 44100; UP, DN = 49, 55; Q = DN / UP; UPS = 12 * np.log2(Q); HERE = os.path.dirname(os.path.abspath(__file__)); NOTES = json.load(open(os.path.join(HERE, "carol-notes.json")))
SRC = {"title": "23_waltz_long.mp3", "evening": "25_evening.mp3"}

# ── 새 악기 ──
def sleigh(v, s, long=0.0):
    """썰매 방울 한 번: 작은 방울 열여섯이 조금씩 엇갈려 찰랑. long 이면 그동안 흔들기"""
    r = S.rng(71, s % 6, long); n = int((.34 + long) * SR); out = np.zeros((2, n)); R = np.random.default_rng(12)
    for b in range(16):
        f = R.uniform(2700, 7600); a = R.uniform(.5, 1); pn = R.uniform(.2, .8); hits = [abs(r.normal(0, .010)), .028 + abs(r.normal(0, .012))] if not long else list(np.arange(0, long, .058) + r.uniform(0, .03, len(np.arange(0, long, .058))))
        for j, h in enumerate(hits):
            i = int(h * SR); m = min(n - i, int(.24 * SR)); t = np.arange(m) / SR; g = a * (1 if j == 0 else .55) * r.uniform(.6, 1) * (1 if not long else .35 + .65 * h / long)
            x = g * (np.sin(2 * np.pi * f * t) * np.exp(-t / .045) + .55 * np.sin(2 * np.pi * f * 1.51 * t + 1) * np.exp(-t / .028) + .25 * np.sin(2 * np.pi * f * 2.07 * t) * np.exp(-t / .016)); x[:30] *= np.linspace(0, 1, 30)
            out[0, i:i + m] += x * np.sqrt(1 - pn); out[1, i:i + m] += x * np.sqrt(pn)
    k = int(.02 * SR); out += np.stack([np.pad(S.filt(r.normal(0, 1, k), "high", 4500) * np.exp(-np.arange(k) / (.004 * SR)) * .5, (0, n - k)) for _ in "ab"]); out[:, -300:] *= np.linspace(1, 0, 300); return out * .05 * v
def chime(m, d, v, s=0): return S.modal(m, 6, v, ((1, .7, 4.2), (2.0, 1, 3.4), (3.0, .55, 2.4), (4.2, .38, 1.5), (5.4, .2, .9), (6.8, .1, .5)), hit=.25, hitf=4000, seed=s)      # 긴 종

class Mix:
    def __init__(o, T): o.n = int(T * SR); o.bus = {}
    def put(o, bus, x, t, pan=0.0, g=1.0):
        i = int(t * SR); y = o.bus.setdefault(bus, np.zeros((2, o.n)))
        if i < 0 or i >= o.n: return
        if x.ndim == 1: x = x * S_pan(pan)
        m = min(x.shape[1], o.n - i); y[:, i:i + m] += x[:, :m] * g
def S_pan(p): a = (np.clip(p, -1, 1) + 1) * np.pi / 4; return np.array([[np.cos(a)], [np.sin(a)]])
MEMO = {}
def play(f, m, d, v, s=0):
    k = (f.__name__, round(m, 2), round(d, 1), round(v, 1), s % 3)
    if k not in MEMO: MEMO[k] = f(m, max(.1, round(d, 1)), max(.1, round(v, 1)), s % 3)
    return MEMO[k]

class Tune:
    """받아 적은 것을 빨라진 시간으로. pcs(a, b): 칸 a~b 에서 정말 울리는 음들 (센 차례)"""
    def __init__(o, name):
        q = NOTES[name]; g = np.array(q["grid"]); w = np.convolve(np.pad(g, 2, mode="reflect", reflect_type="odd"), np.ones(5) / 5, "valid"); o.g = (.5 * g + .5 * w) / Q; o.loop = q["loop"] / Q; o.down = q["down"]; o.C = np.array(q["chroma"], float) / 99; o.C[(o.C > .6).sum(1) >= 4] = 0      # 잔향만 남아 음을 알 수 없는 칸은 비워 둬요 (거기에는 방울과 북만)
        o.bass = q["bass"]; o.tr = UPS + q["tune"] / 100; o.mel = [(t / Q, d / Q, p, v) for t, d, p, v in q["mel"]]; o.K = len(o.C)
    def pcs(o, a, b):
        v = o.C[a:min(b, o.K)].mean(0); best = None
        if v.max() < .15: return None, [], v
        v = v / v.max()
        for r in range(12):
            for iv in ((0, 4, 7), (0, 3, 7)):
                s = v[r] * 1.15 + v[(r + iv[1]) % 12] * .95 + v[(r + 7) % 12] + (.35 if any(o.bass[i] and o.bass[i] % 12 == r for i in range(a, min(b, o.K))) else 0)
                if best is None or s > best[0]: best = (s, r, [(r + i) % 12 for i in iv])
        r, tri = best[1], best[2]; ok = [p for p in tri if v[p] > .3 and not any(v[(p + e) % 12] > 1.9 * v[p] for e in (1, 11))]; return r, ok or [int(v.argmax())], v
    def stay(o, a, n):
        """긴 종이 울리는 동안(다음 n칸) 내내 어울리는 음"""
        r = [o.C[i:i + max(1, n // 4)].mean(0) for i in range(a, min(a + n, o.K - 1), max(1, n // 4))]; r = np.array([q / max(q.max(), .2) for q in r]); s = r.min(0) + .3 * r.mean(0); return int(np.argmax(s)) if s.max() > .3 else None
    def ring(o, i, p): return o.C[min(i, o.K - 1)][p % 12]      # 그 칸에서 이 음이 얼마나 울리나
    def busy(o, a, b): return [m for m in o.mel if a - .04 <= m[0] < b - .04]
def near(pc, c): return c + (pc - c + 6) % 12 - 6      # c 에 가장 가까운 그 이름의 음

def melody(o, M, sect):
    """원래 가락을 글로켄슈필과 첼레스타로. 뒤 대목은 화음 안의 아래 음도 같이"""
    for k, (t, d, p, v) in enumerate(o.mel):
        q = p + o.tr; w = min(1, .55 + .5 * v); hi = 12 if p < 79 else 0; M.put("bell", play(S.glock, q + hi, 2, w, k), t, .18, .62); M.put("bell", play(S.celesta, q + hi, 2, w, k), t, -.12, .75)
        if sect(t) >= 1:
            i = int(np.searchsorted(o.g, t + .05)) - 1; c = [p - e for e in (3, 4, 8, 9) if o.ring(max(i, 0), p - e) > .45]
            if c: M.put("bell", play(S.celesta, c[0] + o.tr + hi, 2, w * .7, k), t, -.3, .55)
        if sect(t) >= 2: M.put("str", S.vlns(round(q), min(max(d, .22), 1.4), .8, k % 3), t, 0, .85)
def fill(o, M, a, b, div, k):
    """가락이 쉬는 동안 화음을 타고 오르는 첼레스타"""
    r, tri, v = o.pcs(a, b)
    if not tri: return
    T = [near(p, 74) for p in tri]; T = sorted(T + [x + 12 for x in T]); seq = T if k % 2 == 0 else T[::-1]; j = 0
    for i in range(a, b):
        for e in range(div):
            t = o.g[i] + (o.g[i + 1] - o.g[i]) * e / div; p = seq[j % len(seq)]; j += 1
            if t < o.loop - .05 and o.ring(i, p) > .22: M.put("bell", play(S.celesta, p + o.tr, 1, .5, j), t, -.35 + .1 * (j % 7), .6)

def title(o, M):
    """3박 왈츠: 쿵-짝-짝 (베이스, 뜯는 현악), 방울은 박마다"""
    D = [i for i in o.down if o.g[i] < o.loop - .1]; first = o.g[0]
    sect = lambda t: (0 if t < 21 else 2 if t < 41 else 1 if t < 62 else 2 if t < 82 else 0 if t < 92 else 2 if t < 118 else 1); melody(o, M, sect)
    for i in range(D[0]): M.put("sleigh", sleigh(.6, i), o.g[i], 0, 1)
    for k, a in enumerate(D):
        b = D[k + 1] if k + 1 < len(D) else a + 3; b = min(b, len(o.g) - 1); r, tri, v = o.pcs(a, b); t0 = o.g[a]; s = sect(t0)
        root = o.bass[a] % 12 if o.bass[a] and v[o.bass[a] % 12] > .45 else r
        if root is not None: M.put("bass", play(S.upright, near(root, 40) + o.tr, .45, .9, k), t0, 0, .95)
        ch = [near(p, 62) for p in tri]
        for i in range(a, b):
            if o.g[i] >= o.loop - .03: break
            M.put("sleigh", sleigh(1 if i == a else .62, i), o.g[i], 0, 1)
            if i > a:
                for p in ch:
                    if o.ring(i, p) > .2: M.put("pizz", play(S.pizz, p + o.tr, .3, .7, i), o.g[i], .3 - .1 * (p % 5), .6)
                M.put("perc", S.drum("tamb", .35, i % 3), o.g[i], .4, .5)
            elif s: M.put("perc", S.drum("softkick", .8), o.g[i], 0, .8)
            if s == 2 and i == b - 1: h = (o.g[i] + o.g[i + 1]) / 2; M.put("sleigh", sleigh(.4, i + 1), h, 0, 1)
        if k % 4 == 0 and o.stay(a, 6) is not None: M.put("chime", play(chime, near(o.stay(a, 6), 62) + o.tr, 4, .8 if k % 8 == 0 else .6, 0), t0, .1, .55)
        if len(o.busy(t0 - .05, o.g[b])) <= 1 and b - a == 3: fill(o, M, a, b, 2, k)

def evening(o, M):
    """4박: 쿵-짝-쿵-짝, 방울은 여덟 칸, 사이사이 말발굽"""
    D = [i for i in o.down if o.g[i] < o.loop - .1]; sect = lambda t: (0 if t < 8 else 1 if t < 16.6 else 2 if t < 30 else 1 if t < 39 else 2); melody(o, M, sect)
    for i in range(D[0]): M.put("sleigh", sleigh(.8 if i % 2 == 0 else .4, i), o.g[i], 0, 1)
    for k, a in enumerate(D):
        b = D[k + 1] if k + 1 < len(D) else o.K - 1; odd = b - a == 9; s = sect(o.g[a]); stop = a + 5 if odd else b
        if odd: M.put("sleigh", sleigh(.9, 3, float(o.g[b] - o.g[stop]) - .02), o.g[stop], 0, .9); M.put("chime", play(chime, near(o.pcs(b, b + 4)[0] or 0, 72) + o.tr, 4, .5, 0), o.g[b], 0, .5)      # 원래 곡이 반 박 더 있는 마디: 방울을 흔들어 넘겨요
        for h in range(a, stop, 4):
            e = min(h + 4, stop); r, tri, v = o.pcs(h, max(e, h + 2)); nb = next((o.bass[i] for i in range(h, min(h + 2, o.K)) if o.bass[i]), 0); root = nb % 12 if nb and v[nb % 12] > .45 else r; fifth = None if root is None else (root + 7) % 12
            ch = [near(p, 62) for p in tri]
            for i in range(h, e):
                t = o.g[i]
                if t >= o.loop - .03: break
                j = i - h; M.put("sleigh", sleigh((1, .42, .8, .42)[j], i), t, 0, 1)
                if j == 0 and root is not None: M.put("bass", play(S.upright, near(root, 40) + o.tr, .35, .9, k), t, 0, .95)
                if j == 0: M.put("perc", S.drum("softkick", .9), t, 0, .8)
                if j == 2:
                    if fifth is not None and v[fifth] > .45 and (h - a) == 4: M.put("bass", play(S.upright, near(fifth, 40) + o.tr, .3, .6, k), t, 0, .8)
                    M.put("perc", S.drum("brush", .8, i % 3), t, -.1, .8)
                    for p in ch:
                        if o.ring(i, p) > .2: M.put("pizz", play(S.pizz, p + o.tr, .3, .8, i), t, .3 - .1 * (p % 5), .62)
                if s >= 1 and k % 2: M.put("perc", S.drum("wood" if j % 2 == 0 else "woodL", (.6, .35, .5, .35)[j]), t, .45, .55)      # 따각따각
        if k % 4 == 0 and not odd and o.stay(a, 8) is not None: M.put("chime", play(chime, near(o.stay(a, 8), 62) + o.tr, 4, .8 if k % 8 == 0 else .6, 0), o.g[a], .1, .5)
        for h in (a, a + 4):
            if h + 4 <= min(stop, o.K - 1) and len(o.busy(o.g[h], o.g[h + 4])) == 0: fill(o, M, h, h + 4, 1, k)

# 줄기마다의 크기(dB)와 울림. 폰 스피커에서 들리는 500Hz 위를 재서 맞춤
LEVEL = {"sleigh": (2.5, .22), "bell": (-12.0, .30), "chime": (-2.0, .4), "pizz": (-1.5, .16), "bass": (-2.5, .04), "str": (-3.0, .25), "perc": (0.0, .1)}
BASE = {"title": -3.0, "evening": -1.5}
def make(name, src, stems=False):
    x, loop, *_ = B.shape(os.path.join(src, SRC[name]), name); x = resample_poly(x, UP, DN, axis=1); o = Tune(name); assert abs(o.loop - loop / Q) < .01; T = x.shape[1] / SR; M = Mix(T); {"title": title, "evening": evening}[name](o, M)
    ir = S.room(2.0, 7000); out = x * 10 ** (BASE[name] / 20); add = np.zeros_like(x)
    for k, y in M.bus.items(): d, w = LEVEL[k]; d += 1.5 * (k == "sleigh" and name == "title"); y = y[:, :x.shape[1]] * 10 ** (d / 20); y = y + w * S.filt(S.reverb(y, ir), "high", 250); add += y
    # 새로 얹은 것은 한 바퀴 뒤로는 울림만 남으니 끝만 부드럽게
    k = int(.4 * SR); add[:, -k:] *= np.linspace(1, 0, k); y = out + add; y = S.filt(y, "high", 35, 2); y *= 10 ** ((-19.5 - G.lufs(y)) / 20); c = .6; m = np.abs(y); y = np.where(m > c, np.sign(y) * (c + (.89 - c) * np.tanh((m - c) / (.89 - c))), y)
    return (y, o.loop) + ((out, add, M, o) if stems else ())
if __name__ == "__main__":
    j = os.path.join(HERE, "../../js/bgm.js"); names = sys.argv[2:] or list(SRC)
    for n in names:
        y, L = make(n, sys.argv[1]); p = os.path.join(B.OUT, n + "-xmas.mp3"); B.pack(y, p); t = open(j).read(); t = re.sub(r', "%s-xmas": [\d.]+' % n, "", t); t = re.sub(r"(var LOOP = \{.*?)( \};)", lambda m: '%s, "%s-xmas": %.3f%s' % (m[1], n, L, m[2]), t, count=1); open(j, "w").write(t); print(n, "한 바퀴 %.3f초" % L, os.path.getsize(p) // 1024, "KB", "%.1f LUFS" % G.lufs(y), "봉우리 %.2f" % np.abs(y).max())
