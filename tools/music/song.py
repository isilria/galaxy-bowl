"""악보를 읽어 소리로. 곡은 songs.py 에 있어요
가락: "e5:1.5 r:.5 | d5:2" (음:박, r 은 쉼, | 는 마디). 코드: "Fmaj9 | Em7b5 A7b9 | ..." (한 마디에 둘이면 반씩)"""
import re, numpy as np, synth as S
SR = S.SR
PC = {"c": 0, "d": 2, "e": 4, "f": 5, "g": 7, "a": 9, "b": 11}
QUAL = {"": (0, 4, 7), "m": (0, 3, 7), "6": (0, 4, 7, 9), "69": (0, 4, 7, 9, 2), "maj7": (0, 4, 7, 11), "maj9": (0, 4, 7, 11, 2), "m7": (0, 3, 7, 10), "m9": (0, 3, 7, 10, 2), "m6": (0, 3, 7, 9),
        "7": (0, 4, 7, 10), "9": (0, 4, 7, 10, 2), "13": (0, 4, 10, 2, 9), "7b9": (0, 4, 7, 10, 1), "dim7": (0, 3, 6, 9), "m7b5": (0, 3, 6, 10), "sus": (0, 5, 7, 10, 2), "sus4": (0, 5, 7)}
def pitch(s):
    m = re.fullmatch(r"([a-g])([#b]?)(\d)", s); return PC[m[1]] + {"#": 1, "b": -1, "": 0}[m[2]] + 12 * (int(m[3]) + 1)
def chord(s):
    """(밑음, 쌓는 음, 이름, 베이스). C/E 처럼 쓰면 베이스가 E"""
    a, _, sl = s.partition("/"); m = re.fullmatch(r"([A-G])([#b]?)(.*)", a); f = lambda x: (PC[x[0].lower()] + x[1:].count("#") - x[1:].count("b")) % 12; r = f(m[1] + m[2]); return r, QUAL[m[3]], s, f(sl) if sl else r
def bars(text): return [b.split() for b in text.replace("\n", " ").split("|") if b.strip()]

class Song:
    def __init__(s, name, bpm, beats=4, swing=0.5, sub=1.0, seed=1, lufs=-19, tail=3.0, verb=(1.4, 4200)):
        s.name, s.bpm, s.beats, s.swing, s.sub, s.lufs, s.tail, s.verb = name, bpm, beats, swing, sub, lufs, tail, verb
        s.r = np.random.default_rng(seed); s.ch = []; s.ev = {}; s.mix = {}; s.mel = []; s.cache = {}; s.trim = {}
    # ── 시간: 마디, 박 → 초. swing 은 sub(박) 안의 가운데가 밀리는 자리
    def t(s, bar, beat=0.0):
        k = np.floor(beat / s.sub + 1e-6); u = beat / s.sub - k; w = s.swing; u = u * 2 * w if u <= 0.5 else w + (u - 0.5) * 2 * (1 - w)
        return (bar * s.beats + (k + u) * s.sub) * 60 / s.bpm
    def add_chords(s, text):
        at = len(s.ch); s.ch += [[chord(c) for c in b] for b in bars(text)]; return at
    def at(s, bar, beat):
        """그 자리의 코드. 마디 끝에서 당겨 치면 다음 마디 코드"""
        if beat >= s.beats: bar, beat = bar + 1, beat - s.beats
        c = s.ch[min(bar, len(s.ch) - 1)]; return c[min(len(c) - 1, int(beat / s.beats * len(c)))]
    # ── 음 넣기
    def track(s, name, inst, gain=0.0, pan=0.0, send=0.15, kind=None, hp=None, lp=None): s.mix[name] = dict(inst=inst, gain=gain, pan=pan, send=send, kind=kind, hp=hp, lp=lp); s.ev[name] = []
    def n(s, tr, bar, beat, dur, m, v=0.7, push=0.0, human=1.0):
        t0 = s.t(bar, beat); t1 = s.t(bar, beat + dur); s.ev[tr].append((max(0, t0 + push + s.r.normal(0, 0.004) * human), t1 - t0, m, float(np.clip(v * (1 + s.r.normal(0, 0.06) * human), 0.05, 1))))
    def d(s, tr, bar, beat, name, v=0.7): s.ev[tr].append((max(0, s.t(bar, beat) + s.r.normal(0, 0.003)), 0, name, float(np.clip(v * (1 + s.r.normal(0, 0.08)), 0.03, 1))))
    def melody(s, tr, bar, text, v=0.75, oct=0, legato=0.96, check=True, third=None, third_tr=None):
        for i, b in enumerate(bars(text)):
            beat = 0.0
            for tok in b:
                p, d = tok.split(":"); d = float(d)
                if p != "r":
                    m = pitch(p) + 12 * oct; acc = 1.08 if beat % 1 == 0 else 0.96
                    s.n(tr, bar + i, beat, d * legato, m, v * acc, human=0.8)
                    if check: s.mel.append((tr, bar + i, beat, d, m))
                    if third: q = s.below(m, bar + i, beat, third); s.n(third_tr or tr, bar + i, beat, d * legato, q, v * acc * 0.75, human=0.8)
                beat += d
            assert abs(beat - s.beats) < 1e-6, (s.name, tr, i + 1, beat, b)
    def below(s, m, bar, beat, lo=3):
        """가락 아래로 lo 반음 넘게 떨어진 첫 코드 음"""
        r, q = s.at(bar, beat)[:2]; return next(m - k for k in range(lo, lo + 12) if (m - k - r) % 12 in q)
    # ── 화음 자리: 앞 화음에서 가장 적게 움직이는 자리
    def voice(s, c, lo=52, hi=72, size=4, prev=None, root=False):
        r, q = c[:2]; tones = [x for x in q if root or len(q) <= 3 or x != 0]; tones = sorted(tones, key=lambda x: {3: 0, 4: 0, 10: 1, 11: 1, 9: 2, 2: 3, 1: 3, 6: 2, 5: 0, 7: 4, 0: 5}[x])[:size]
        best = None
        for base in range(lo, hi - 3):
            if (base - r) % 12 not in tones: continue
            v = [base]
            while len(v) < min(size, len(tones)): v.append(next(k for k in range(v[-1] + 1, v[-1] + 13) if (k - r) % 12 in tones and all((k - o) % 12 for o in v)))
            opts = [v] + ([sorted(v[:-2] + [v[-2] - 12] + v[-1:])] if len(v) == 4 else [])
            for o in opts:
                if o[0] < lo or o[-1] > hi: continue
                cost = sum(abs(a - b) for a, b in zip(o, prev)) if prev else abs(np.mean(o) - (lo + hi) / 2) * 2
                cost += 60 * sum(1 for a, b in zip(o, o[1:]) if b - a == 1) + (4 if o[0] < 55 and o[1] - o[0] < 4 else 0)
                if best is None or cost < best[0]: best = (cost, o)
        v = list(best[1]); v += [v[0] + 12] if len(v) < size else []; return v      # 음이 셋뿐인 화음은 맨 아래 음을 위에 한 번 더
    def voices(s, a, b, **k):
        """a..b 마디의 화음 자리 {(마디, 몇째)}"""
        out, prev = {}, None
        for bar in range(a, b):
            for i, c in enumerate(s.ch[bar]): prev = out[bar, i] = s.voice(c, prev=prev, **k)
        return out
    def comp(s, tr, a, b, pat, v=0.5, strum=0.012, stop=None, **k):
        """pat: 마디마다 도는 [(박, 길이, 세기)]"""
        vs = s.voices(a, min(b + 1, len(s.ch)), **k)
        for bar in range(a, b):
            for beat, d, w in pat[(bar - a) % len(pat)]:
                B, u = (bar + 1, beat - s.beats) if beat >= s.beats - 0.5 and d > 0.5 and bar + 1 < min(b + 1, len(s.ch)) else (bar, beat); c = s.ch[B]; u = max(0, u) if B > bar else u
                o = vs[B, min(len(c) - 1, int(u / s.beats * len(c)))]; up = s.r.random() < 0.25
                for i, m in enumerate(o[::-1] if up else o): s.n(tr, bar, beat, d, m, v * w * (0.92 if i else 1), push=i * strum, human=0.5)
    def groove(s, tr, a, b, **parts):
        """parts: 이름="x...o..." 한 마디를 나눈 자리. x 셈 o 보통 . 쉼 - 아주 여림. 여러 마디는 | 로"""
        for name, p in parts.items():
            ps = p.replace(" ", "").split("|")
            for bar in range(a, b):
                q = ps[(bar - a) % len(ps)]
                for i, c in enumerate(q):
                    if c in "xo-": s.d(tr, bar, i * s.beats / len(q), name.rstrip("_"), {"x": .9, "o": .6, "-": .3}[c])
    def root(s, bar, beat=0, lo=31): r = s.at(bar, beat)[3]; return lo + (r - lo) % 12
    def fifth(s, bar, beat=0, lo=31):
        r, q, _, bs = s.at(bar, beat); f = (r + (7 if 7 in q or 4 in q or 6 not in q else 6) - bs) % 12 or 12; m = s.root(bar, beat, lo) + f; return m - 12 if m > lo + 14 else m
    def approach(s, bar, lo=31):
        """다음 마디 밑음의 바로 옆 음"""
        n = s.root(min(bar + 1, len(s.ch) - 1), 0, lo); return n - 1 if n - 1 >= 28 and s.r.random() < 0.6 else n + 1

    # ── 소리로
    def render(s, stems=False):
        T = s.t(len(s.ch)); N = int((T + s.tail) * SR); L = np.zeros((2, N)); W = np.zeros((2, N)); st = {}
        for name, q in s.mix.items():
            ev = s.ev[name]; q["gain"] += s.trim.get(name, 0); g = 10 ** (q["gain"] / 20); bus = np.zeros((2, N))
            if not ev: continue
            if q["kind"]: x = S.line(q["kind"], ev, T + s.tail, seed=len(name)); x = x[:N]; bus[:, : len(x)] += x * pan(q["pan"])
            else:
                for i, (t, d, m, v) in enumerate(ev):
                    vq = round(v * 12) / 12 or 0.08; key = (name, m, round(d, 2), vq, i % 3)
                    if key not in s.cache: s.cache[key] = S.drum(m, 1.0, i % 3) if q["inst"] == "drum" else getattr(S, q["inst"])(m, d, vq, i % 3)
                    x = s.cache[key]; a = int(t * SR)
                    if q["inst"] == "drum": x = x * v * pan(DPAN.get(m, 0))
                    elif x.ndim == 1: x = x * pan(q["pan"] + (m - 64) * 0.006 * (q["inst"] in ("piano", "felt", "vibes", "marimba", "mbox", "celesta", "harp", "harps")) if isinstance(m, int) else q["pan"])
                    k = min(x.shape[1], N - a); bus[:, a : a + k] += x[:, :k]
            if q["kind"] in S.BOW: bus = S.body(bus, q["kind"])
            if q["inst"] == "rhodes": tt = np.arange(N) / SR; w = 0.22 * np.sin(2 * np.pi * 3.6 * tt); bus = bus * np.stack([1 + w, 1 - w])
            if q["hp"]: bus = S.filt(bus, "high", q["hp"], 1)
            if q["lp"]: bus = S.filt(bus, "low", q["lp"], 1)
            L += bus * g; W += bus * g * q["send"]; st[name] = bus * g
        wet = S.reverb(S.filt(W, "high", 220, 1), S.room(*s.verb)); mix = L + wet * 1.6
        s.cache = {}; return master(mix, s), st, T
DPAN = {"hat": .25, "ohat": .25, "shaker": -.35, "ride": .3, "tamb": .3, "congaH": -.3, "congaL": -.2, "bongo": -.35, "wood": .35, "woodL": .28, "tri": .4, "rim": .12, "snap": -.15, "swirl": -.1, "anvil": .3, "clink": .35}
def pan(p): a = (np.clip(p, -1, 1) + 1) * np.pi / 4; return np.array([[np.cos(a)], [np.sin(a)]]) * 1.2
def master(x, s):
    """마무리: 낮은 웅웅거림 빼기, 아주 가볍게 누르기, 높은 쪽 부드럽게, 크기 맞추기"""
    x = S.filt(x, "high", 45, 2); x = x - 0.25 * S.filt(x, "bandpass", [180, 380], 1); hi = S.filt(x, "high", 7500, 1); x = x - 0.30 * hi
    x *= 10 ** ((s.lufs - lufs(x)) / 20); e = np.sqrt(S._smooth(np.mean(x * x, 0), np.exp(-1 / (0.12 * SR)))) + 1e-9; th = 10 ** ((s.lufs + 5) / 20)
    x = x * np.minimum(1, (th / e) ** 0.45); x *= 10 ** ((s.lufs - lufs(x)) / 20); c = 0.62; a = np.abs(x); x = np.where(a > c, np.sign(x) * (c + (0.86 - c) * np.tanh((a - c) / (0.86 - c))), x)
    k = int(0.004 * SR); x[:, :k] *= np.linspace(0, 1, k); k = int(0.8 * SR); x[:, -k:] *= np.linspace(1, 0, k) ** 1.5; return x
def lufs(x):
    """사람 귀에 맞춘 크기 (BS.1770, 조용한 곳 빼기)"""
    from scipy.signal import lfilter
    y = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585], x); y = lfilter([1, -2, 1], [1, -1.99004745483398, 0.99007225036621], y)
    p = np.sum(y * y, 0); w = int(0.4 * SR); h = w // 4; c = np.concatenate([[0], np.cumsum(p)]); i = np.arange(0, len(p) - w, h); z = (c[i + w] - c[i]) / w + 1e-12; l = -0.691 + 10 * np.log10(z)
    z = z[l > -70]; z = z[-0.691 + 10 * np.log10(z) > -0.691 + 10 * np.log10(z.mean()) - 10]; return -0.691 + 10 * np.log10(z.mean())
