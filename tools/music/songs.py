"""은하 한 그릇의 곡들 (12-24 사용자: "아늑하게 좀 클래식 느낌 나게", "전투는 좀 박진감 있고 상점도 각각 다")
가락과 화음은 모두 새로 지었어요. 열두 곡이 같은 네 음 머리(3도 5도 9도 1도로 뛰는 '별 머리')를 나눠 써서 한 게임의 음악으로 묶여요.
마지막 마디는 리듬이 쉬고 화음만 울려요: 처음으로 돌아갈 때 조금 어긋나도 티가 안 나게"""
from song import Song
B3 = [[(1, .55, .85), (2, .55, .75)]]                                  # 왈츠의 '짝짝'
OOM = [[(1, .4, .9), (3, .4, .85)]]                                    # 쿵'짝' 쿵'짝'

def arp(s, tr, a, b, pat, v=.45, step=.5, d=1.0, lo=52, hi=72, size=4, off=0.0):
    """화음을 하나씩 풀어서. pat: 몇째 음을 칠지"""
    vs = s.voices(a, b, lo=lo, hi=hi, size=size)
    for bar in range(a, b):
        n = len(s.ch[bar])
        for k, q in enumerate(pat):
            beat = off + k * step
            if beat < s.beats and q is not None: o = vs[bar, min(n - 1, int(beat / s.beats * n))]; L = s.beats / n; s.n(tr, bar, beat, min(d, L - beat % L + .04), o[q % len(o)] + 12 * (q // len(o)), v * (1.1 if k == 0 else .92), human=.6)
def held(s, tr, a, b, v=.5, lo=55, hi=74, size=3):
    vs = s.voices(a, b, lo=lo, hi=hi, size=size)
    for (bar, i), o in vs.items(): L = s.beats / len(s.ch[bar]); [s.n(tr, bar, i * L, L * .98, m, v, human=.3) for m in o]
def low(s, tr, a, b, pat, v=.7, lo=31):
    """베이스. pat: 마디마다 도는 [(박, 길이, 'r'밑음 'f'5도 'u'옥타브 위 'a'다음 음 옆, 세기)]"""
    for bar in range(a, b):
        for beat, d, w, g in pat[(bar - a) % len(pat)]:
            r = s.root(bar, beat, lo); m = {"r": r, "u": r + 12, "f": s.fifth(bar, beat, lo) if len(s.ch[bar]) < 2 else r, "a": s.approach(bar, lo)}[w]; s.n(tr, bar, beat, d, m, v * g)
def ring(s, tr, v=.5, lo=52, hi=74, roll=.05):
    """끝 마디: 화음 하나를 굴려 울리게"""
    e = len(s.ch) - 1; [s.n(tr, e, 0, s.beats * .97, m, v, push=k * roll) for k, m in enumerate(s.voice(s.ch[e][0], lo, hi, 4, root=True))]

# 1. 저녁 영업 가: 피아노 왈츠 ───────────────────────────────────────────
def eve_waltz():
    s = Song("eve-waltz", 138, beats=3, seed=11, lufs=-19.5, verb=(1.5, 4200), tail=4)
    A = "F | Dm | Gm7 | C7 | Am | Dm | G7 | C7 | F | F7/Eb | Bb/D | Bbm/Db | F/C | C7 | F | C7"; B = "Bb | F/A | Gm | D7 | Gm | Gm/F | C7/E | C7 | F | A7 | Dm | Bb | Gm7 | C7 | F | C7"
    i0 = s.add_chords("F | Dm | Gm7 | C7"); a1 = s.add_chords(A); a2 = s.add_chords(A); b = s.add_chords(B); a3 = s.add_chords(A.rsplit("|", 1)[0] + "| F"); end = len(s.ch)
    s.track("pno", "piano", -5, .05, .22, lp=6500); s.track("lh", "felt", -7, -.15, .2); s.track("clar", None, -12, -.2, .3, kind="clar"); s.track("vln", None, -13, .2, .35, kind="violin", lp=6000); s.track("str", "strings", -6.5, 0, .35); s.track("bass", "upright", -7, 0, .06); s.track("cel", None, -14, -.25, .3, kind="cello"); s.track("glk", "glock", -17, .3, .4); s.track("drum", "drum", -17, 0, .2)
    mA = """a4:1 c5:1 g5:1 | f5:2 d5:1 | bb4:1 d5:1 a5:1 | g5:2 e5:1 | c5:1 e5:1 b5:1 | a5:1.5 g5:.5 f5:1 | d5:1 f5:1 b4:1 | c5:2 r:1 |
            a4:1 c5:1 g5:1 | f5:1.5 eb5:.5 c5:1 | d5:1 f5:1 bb5:1 | bb5:1.5 f5:.5 db5:1 | c5:1 a5:1 f5:1 | e5:1 g5:1 bb4:1 | f5:2 r:1 | r:3"""
    mA2 = """a4:.5 c5:.5 f5:.5 a5:.5 g5:1 | f5:1 a5:.5 f5:.5 d5:1 | bb4:.5 d5:.5 g5:.5 bb5:.5 a5:1 | g5:1 bb5:.5 g5:.5 e5:1 | c5:.5 e5:.5 a5:.5 c6:.5 b5:1 | a5:1.5 g5:.5 f5:1 | d5:.5 g5:.5 f5:.5 d5:.5 b4:1 | c5:1 e5:.5 g5:.5 bb5:1 |
             a5:.5 c6:.5 a5:.5 f5:.5 g5:1 | f5:.5 a5:.5 eb5:1 c5:1 | d5:.5 f5:.5 bb5:1 d6:1 | db6:1 bb5:.5 f5:.5 db5:1 | c5:.5 f5:.5 a5:1 f5:1 | e5:.5 g5:.5 bb5:1 e5:1 | f5:2 r:1 | r:3"""
    mB = "d5:2 f5:1 | c5:2 a4:1 | bb4:1 d5:1 g5:1 | f#5:2 d5:1 | bb5:2 a5:1 | g5:1 d5:1 bb4:1 | c5:1 e5:1 g5:1 | bb5:2 g5:1 | a5:2 g5:1 | e5:1 g5:1 c#5:1 | d5:1 f5:1 a5:1 | bb5:2 f5:1 | a5:1 g5:1 d5:1 | e5:1.5 d5:.5 bb4:1 | a4:3 | r:3"
    s.melody("pno", i0, "c5:1 f5:1 a5:1 | r:3 | d5:1 g5:1 bb5:1 | r:3", .45); s.melody("pno", a1, mA, .7); s.melody("pno", a2, mA2, .68); s.melody("clar", a2, mA, .5, oct=-1, check=False); s.melody("vln", b, mB, .72); s.melody("cel", b, mB, .5, oct=-1, check=False)
    s.melody("pno", b, "r:3 | r:1 c6:.5 a5:.5 f5:1 | r:3 | r:1 a5:.5 d6:.5 c6:1 | r:3 | r:1 bb5:.5 g5:.5 d5:1 | r:3 | r:1 c6:.5 bb5:.5 e5:1 | r:3 | r:1 a5:.5 g5:.5 e5:1 | r:3 | r:1 d6:.5 bb5:.5 f5:1 | r:3 | r:1 bb5:.5 g5:.5 e5:1 | r:1 c5:.5 f5:.5 a5:1 | c6:1 bb5:.5 g5:.5 e5:1", .5)
    s.melody("pno", a3, mA2.rsplit("|", 1)[0] + "| r:3", .72); s.melody("vln", a3, mA, .62, check=False); s.melody("clar", a3, mA, .45, oct=-1, check=False)
    s.comp("lh", i0, end - 1, B3, .5, .006, lo=53, hi=69, size=3); low(s, "lh", i0, end - 1, [[(0, 1, "r", 1)]], .6, 41); low(s, "bass", a1 + 8, end - 1, [[(0, 2, "r", 1)]], .62); held(s, "str", a2, end, .36, 55, 72)
    for x in (a2, b, a3): s.n("glk", x, 0, 2, 84, .5)
    s.groove("drum", a2, end - 1, brush="..-.-."); ring(s, "pno", .5); s.n("bass", end - 1, 0, 2.8, s.root(end - 1), .6); return s

# 2. 저녁 영업 나: 작은 실내악. 클라리넷, 플루트, 피치카토, 첼로 ─────────────────
def eve_chamber():
    s = Song("eve-chamber", 114, seed=22, lufs=-19.5, verb=(1.3, 4400), tail=4)
    A = "G | D/F# | Em | G/D | C | G/B | Am D7 | G"; B = "D | G/D | A7/C# | D | Em | B7 | Em A7 | D7"; C = "Em | Am | D7 | G | C | Am | B7 | B7"
    i0 = s.add_chords("G | D/F# | Am | D7"); a1 = s.add_chords(A); a2 = s.add_chords(A); b = s.add_chords(B); a3 = s.add_chords(A); c = s.add_chords(C); a4 = s.add_chords(A + "| G"); end = len(s.ch)
    s.track("clar", None, -11, -.2, .25, kind="clar"); s.track("fl", None, -12.5, .2, .3, kind="flute"); s.track("pizz", "pizz", -5, .3, .22); s.track("pizb", "pizz", -4, -.1, .15); s.track("cel", None, -13, -.25, .3, kind="cello"); s.track("bsn", None, -14, -.1, .22, kind="bassoon"); s.track("str", "strings", -7, 0, .35); s.track("glk", "glock", -16, .3, .4); s.track("drum", "drum", -16, 0, .2)
    m1 = """b4:.5 d5:.5 a5:1 g5:1 d5:1 | f#5:.5 d5:.5 a4:1 a5:.5 f#5:.5 d5:1 | g5:.5 f#5:.5 e5:.5 g5:.5 b4:1 r:1 | d5:.5 c5:.5 b4:.5 d5:.5 g4:1 r:1 | e5:.5 g5:.5 c6:1 b5:.5 a5:.5 g5:1 | d5:.5 g5:.5 b5:1 a5:.5 g5:.5 d5:1 | c5:.5 e5:.5 a5:1 f#5:.5 a5:.5 c5:1 | """
    e1, e2 = "b4:1 g4:1 r:2", "b4:.5 d5:.5 g5:1 r:2"
    mB = "f#5:1 d5:.5 e5:.5 f#5:.5 g5:.5 a5:1 | b5:1 a5:.5 g5:.5 d5:1 r:1 | c#5:.5 e5:.5 a5:1 g5:.5 e5:.5 c#5:1 | d5:.5 f#5:.5 a5:1 f#5:1 r:1 | g5:1 e5:.5 f#5:.5 g5:.5 a5:.5 b5:1 | a5:.5 f#5:.5 d#5:1 b4:1 r:1 | e5:.5 g5:.5 b5:1 a5:.5 g5:.5 c#5:1 | d5:1 c5:.5 b4:.5 a4:1 r:1"
    mC = "g4:2 b4:1 e5:1 | e5:2 c5:1 a4:1 | f#4:1 a4:1 d5:2 | b4:3 g4:1 | c5:2 e5:1 g5:1 | e5:2 c5:1 a4:1 | b4:1 d#5:1 f#5:1 a5:1 | f#5:2 d#5:1 r:1"
    s.melody("clar", a1, m1 + e1, .72, legato=.9); s.melody("fl", a2, m1 + e2, .7, legato=.9); s.melody("clar", a2, m1 + e2, .5, oct=-1, legato=.85, check=False); s.melody("fl", b, mB, .74, legato=.9); s.melody("clar", a3, m1 + e1, .72, legato=.9); s.melody("cel", c, mC, .78); s.melody("fl", a4, m1 + e2 + "| r:4", .74, legato=.9); s.melody("clar", a4, m1 + e2 + "| r:4", .55, oct=-1, legato=.9, check=False)
    s.melody("clar", b, "a4:1 r:3 | r:2 g4:.5 b4:.5 d5:1 | a4:1 r:3 | r:2 a4:.5 d5:.5 f#5:1 | b4:1 r:3 | r:2 b4:.5 a4:.5 f#4:1 | g4:1 r:3 | r:3 f#4:.5 a4:.5", .5, legato=.85)
    s.melody("fl", a3 + 2, "r:2 b5:.5 g5:.5 e5:1 | r:2 g5:.5 b5:.5 d6:1 | r:4 | r:4 | r:4 | r:2 d6:.5 b5:.5 g5:1", .45, legato=.85); s.melody("fl", c, "r:2 e5:.5 g5:.5 b5:1 | r:2 a5:.5 c6:.5 e5:1 | r:2 a5:.5 f#5:.5 d5:1 | r:2 g5:.5 b5:.5 d6:1 | r:2 g5:.5 e5:.5 c5:1 | r:2 c6:.5 a5:.5 e5:1 | r:4 | r:2 b5:.5 a5:.5 f#5:1", .42, legato=.85)
    s.melody("pizz", i0, "g4:.5 b4:.5 d5:1 r:2 | f#4:.5 a4:.5 d5:1 r:2 | a4:.5 c5:.5 e5:1 r:2 | f#4:.5 a4:.5 c5:.5 a4:.5 d5:1 r:1", .7)
    s.comp("pizz", a1, c, OOM, .55, .004, lo=57, hi=74, size=3); arp(s, "pizz", c, a4, (0, 1, 2, 1, 0, 1, 2, 1), .45, .5, .4, 57, 74, 3); s.comp("pizz", a4, end - 1, [[(1, .4, .9), (1.5, .3, .5), (3, .4, .85), (3.5, .3, .5)]], .55, .004, lo=57, hi=74, size=3)
    low(s, "pizb", i0, end - 1, [[(0, .8, "r", 1), (2, .8, "f", .85)]], .72, 38); s.ev["bsn"] = []
    s.melody("bsn", a2, "g3:.5 r:.5 b3:.5 r:.5 d4:.5 r:.5 b3:.5 r:.5 | f#3:.5 r:.5 a3:.5 r:.5 d4:.5 r:.5 a3:.5 r:.5 | e3:.5 r:.5 g3:.5 r:.5 b3:.5 r:.5 g3:.5 r:.5 | d3:.5 r:.5 g3:.5 r:.5 b3:.5 r:.5 g3:.5 r:.5 | c4:.5 r:.5 g3:.5 r:.5 e3:.5 r:.5 g3:.5 r:.5 | b3:.5 r:.5 g3:.5 r:.5 d3:.5 r:.5 g3:.5 r:.5 | a3:.5 r:.5 e3:.5 r:.5 d3:.5 r:.5 f#3:.5 r:.5 | g3:1 d3:1 g3:1 r:1", .6, legato=.8)
    held(s, "str", b, a3, .32); held(s, "str", c, end, .34)
    s.groove("drum", a2, a3, tri="o.......|........"); s.groove("drum", a4, end - 1, tri="-...-...", tamb="..-...-.")
    for x in (a2, b, a3, a4): s.n("glk", x, 0, 2, 79 if x != b else 81, .5)
    ring(s, "pizz", .6); s.n("cel", end - 1, 0, 3.6, 43, .5); s.n("pizb", end - 1, 0, 3, 43, .7); return s

# 3. 저녁 영업 다: 창가의 세레나데. 클래식 기타, 첼로, 플루트 ───────────────────
def eve_serenade():
    s = Song("eve-serenade", 86, seed=33, lufs=-19.5, verb=(1.9, 4000), tail=4.5)
    A = "D | A/C# | Bm7 | G | Em | A7 | F#m Bm | Em A7"; B = "G | Gm6 | D/F# | B7 | Em | Em/D | A7/C# | A7"
    i0 = s.add_chords("D | A/C# | G | A7"); a1 = s.add_chords(A); a2 = s.add_chords(A); b = s.add_chords(B); a3 = s.add_chords(A); o = s.add_chords("G | Gm6 | D | D"); end = len(s.ch)
    s.track("gtr", "nylon", -2.5, -.1, .2); s.track("cel", None, -10, -.25, .32, kind="cello"); s.track("fl", None, -12.5, .22, .36, kind="flute"); s.track("str", "strings", -6.5, 0, .4); s.track("harp", "harp", -8, .3, .35); s.track("bass", "upright", -8, 0, .06); s.track("glk", "celesta", -13, .3, .4)
    m1 = "r:1 f#4:.5 a4:.5 e5:1.5 d5:.5 | c#5:1 a4:3 | r:1 b4:.5 d5:.5 a5:1.5 f#5:.5 | g5:1 d5:2 b4:1 | e5:1.5 f#5:.5 g5:1 b4:1 | c#5:1.5 d5:.5 e5:1 g4:1 | a4:1 c#5:1 d5:1 f#5:1 | e5:2 c#5:1 r:1"
    mB = "b5:2 a5:1 g5:1 | bb5:2 g5:1 e5:1 | a5:3 f#5:1 | d#5:1 f#5:1 b5:1 a5:1 | g5:2 b5:1 g5:1 | e5:3 g5:1 | e5:1 g5:1 a5:1 c#6:1 | a5:2 e5:1 r:1"
    cn = "d4:2 b3:2 | d4:2 bb3:2 | a3:2 d4:2 | f#4:2 d#4:2 | e4:3 b3:1 | g3:2 b3:2 | c#4:2 e4:2 | g4:2 e4:1 r:1"
    s.melody("cel", a1, m1, .74, oct=-1); s.melody("fl", a2, m1, .72); s.melody("cel", a2, "f#3:4 | a3:4 | d4:2 b3:2 | b3:4 | g3:2 b3:2 | e4:2 c#4:2 | c#4:2 b3:2 | g3:2 a3:1 r:1", .5); s.melody("fl", b, mB, .74); s.melody("cel", b, cn, .62)
    s.melody("fl", a3, m1, .74); s.melody("cel", a3, m1, .62, oct=-1, check=False); s.melody("fl", o, "r:1 b4:.5 d5:.5 a5:1.5 g5:.5 | bb5:1.5 g5:.5 e5:2 | f#5:4 | r:4", .6); s.melody("cel", o, "g3:4 | bb3:4 | a3:4 | r:4", .55)
    arp(s, "gtr", i0, end - 1, (0, 2, 1, 3, 2, 1, 3, 2), .55, .5, 1.3, 50, 69); low(s, "gtr", i0, end - 1, [[(0, 2, "r", 1), (2, 1.8, "f", .7)]], .62, 40); low(s, "bass", a2, end - 1, [[(0, 2, "r", 1), (2, 1.8, "f", .7)]], .55)
    held(s, "str", b, end, .36); arp(s, "harp", b, a3, (0, 1, 2, 3, 4, 5, 6, 7), .42, .25, 1.5, 57, 74); arp(s, "glk", a3, o, (4, None, 3, None), .3, .5, 1, 60, 78, off=2); ring(s, "gtr", .55, 50, 72, .08); ring(s, "harp", .4, 62, 84, .1); s.n("bass", end - 1, 0, 3.8, s.root(end - 1), .55); return s

# 4. 시작 화면: 별 아래 작은 가게. 오르골 왈츠 ────────────────────────────────
def title():
    s = Song("title", 96, beats=3, seed=44, lufs=-20, verb=(2.2, 4200), tail=4.5)
    A = "Dmaj9 | Dmaj9 | Bm7 | F#m7 | Gmaj7 | F#m7 | Em7 | A13 | Dmaj9 | F#7b9 | Bm7 | D7 | Gmaj7 | Gm6 | D69 | A13"
    B = "Gmaj7 | A13 | F#m7 | Bm7 | Em7 | A13 | Dmaj9 | D7 | Gmaj7 | Gm6 | F#m7 | B7b9 | Em7 | A13 | D69 | A13"
    a1 = s.add_chords(A); b = s.add_chords(B); a2 = s.add_chords(A.rsplit("|", 1)[0] + "| D69"); end = len(s.ch)
    s.track("box", "mbox", -7.5, .12, .4); s.track("pno", "felt", -4, -.1, .28); s.track("flute", None, -11.5, -.1, .4, kind="flute"); s.track("str", "strings", -7.5, 0, .4); s.track("bass", "upright", -7, 0, .06); s.track("drum", "drum", -14, 0, .2)
    mA = """f#5:1 a5:1 e6:1 | d6:2 a5:1 | b5:1 d6:1 c#6:1 | a5:2 f#5:1 | g5:1 b5:1 f#6:1 | e6:1 c#6:1 a5:1 | b5:1 g5:1 f#5:1 | e5:2 r:1 |
            f#5:1 a5:1 e6:1 | c#6:1 a#5:1 g5:1 | f#5:1 d6:1 c#6:1 | b5:1 c6:1 a5:1 | b5:2 a5:1 | bb5:1 g5:1 e5:1 | d5:1 f#5:2 | r:3"""
    mB = "b5:2 a5:1 | g5:1 e5:1 c#5:1 | a5:2 e5:1 | f#5:2 d5:1 | g5:2 f#5:1 | e5:1 c#5:1 b4:1 | d5:1 e5:1 f#5:1 | a5:2 c6:1 | b5:2 d6:1 | bb5:2 g5:1 | a5:1 e5:1 c#5:1 | d#5:1 f#5:1 a5:1 | g5:2 b5:1 | a5:1 f#5:1 e5:1 | f#5:3 | r:3"
    s.melody("box", a1, mA, .62); s.melody("flute", b, mB, .72); s.melody("box", a2, mA, .62); s.melody("flute", a2, mA, .5, oct=-1, check=False, third=None)
    s.melody("box", b + 6, "r:1 a5:.5 d6:.5 e6:.5 f#6:.5 | r:3", .35); s.melody("box", b + 14, "a5:.5 d6:.5 e6:.5 f#6:.5 a6:1 | g6:1 e6:1 c#6:1", .4)
    for bar in range(end):
        v = s.voice(s.ch[bar][0], 54, 72, 4); last = bar == end - 1
        if last: [s.n("pno", bar, 0, 2.9, m, .5, push=k * .05) for k, m in enumerate(v)]
        elif b <= bar < a2 or bar >= a2 + 8: [s.n("pno", bar, k * .5 + .5, .9, v[q], .42 - .04 * (k % 2)) for k, q in enumerate((0, 1, 2, 3, 2))]
        else: [s.n("pno", bar, k, .8, m, .4, push=i * .008) for k in (1, 2) for i, m in enumerate(v[1:])]
        s.n("pno", bar, 0, 2.8, s.root(bar, 0, 38), .5)
        if bar >= 8: s.n("bass", bar, 0, 2.6 if not last else 2.9, s.root(bar), .6)
        if bar >= 8: [s.n("str", bar, 0, 2.95, m, .5 if b <= bar < b + 14 or bar >= a2 + 8 else .32, human=.3) for m in s.voice(s.ch[bar][0], 55, 76, 3)]
    s.groove("drum", b, end - 1, swirl="o....."); s.groove("drum", b, end - 1, brush="..-.o.")
    for x in (0, 8, b, a2, end - 1): s.d("drum", x, 0, "tri", .7)
    return s

# 5. 낮 정거장: 산책. 플루트, 클라리넷, 피치카토, 실로폰 같은 종 ─────────────────
def day():
    s = Song("day", 112, seed=55, verb=(1.3, 4600), lufs=-19.5, tail=4)
    A = "Fmaj7 | G | Em7 | Am | Dm7 | G7 | C | C7"; B = "F | Fm6 | C/E | A7 | Dm7 | G7 | C | G7"; C = "Am | Em/G | F | C/E | Dm | A7/C# | Dm7 | G7"
    i0 = s.add_chords("C | C | Dm7 | G7"); a1 = s.add_chords(A); a2 = s.add_chords(A); b = s.add_chords(B); c = s.add_chords(C); a3 = s.add_chords(A.rsplit("|", 2)[0] + "| C | C"); end = len(s.ch)
    s.track("fl", None, -12, -.12, .3, kind="flute"); s.track("clar", None, -11.5, .2, .25, kind="clar"); s.track("ob", None, -13, .1, .28, kind="oboe"); s.track("pizz", "pizz", -5.5, -.3, .2); s.track("harp", "harp", -9, .35, .25); s.track("glk", "glock", -13, .3, .35); s.track("bass", "pizz", -4, 0, .1); s.track("bsn", None, -14, -.15, .2, kind="bassoon"); s.track("str", "strings", -7.5, 0, .35); s.track("drum", "drum", -15, 0, .18)
    m1 = """r:.5 e5:.5 g5:.5 d6:1 c6:.5 a5:1 | b5:1 a5:.5 g5:.5 d5:1 r:1 | r:.5 g5:.5 b5:.5 d6:1 b5:.5 g5:1 | c6:1 b5:.5 a5:.5 e5:1 r:1 | r:.5 a5:.5 c6:.5 e6:1 d6:.5 c6:1 | b5:.5 d6:.5 b5:.5 a5:.5 g5:1 r:1 | e5:.5 g5:.5 r:.5 d6:.5 c6:1 r:1 | """
    e1, e2, e3 = "bb5:.5 a5:.5 g5:1 r:2", "r:.5 g5:.5 bb5:.5 a5:.5 g5:1 e5:1", "c6:1 r:3"
    mB = "a5:1.5 g5:.5 f5:1 c5:1 | ab5:1.5 f5:.5 d5:1 c5:1 | g5:1.5 e5:.5 c5:1 g4:1 | c#5:1 e5:1 g5:2 | f5:.5 a5:.5 c6:1 a5:1 f5:1 | d5:.5 g5:.5 b5:1 a5:1 g5:1 | e5:2 g5:1 c5:1 | d5:1 r:3"
    mC = "c5:.5 e5:.5 b5:1 a5:1 e5:1 | g5:1 e5:.5 g5:.5 b4:1 r:1 | a4:.5 c5:.5 g5:1 f5:1 c5:1 | e5:1 c5:.5 e5:.5 g4:1 r:1 | d5:.5 f5:.5 e5:.5 f5:.5 a5:1 d5:1 | e5:.5 g5:.5 e5:.5 c#5:.5 a4:1 r:1 | f5:1 a5:.5 f5:.5 d5:1 c5:1 | b4:.5 d5:.5 f5:1 g5:1 r:1"
    s.melody("glk", i0, "e5:.5 g5:.5 d6:1 c6:1 r:1 | r:4 | f5:.5 a5:.5 e6:1 d6:1 r:1 | r:4", .5); s.melody("fl", a1, m1 + e1, .72, legato=.9); s.melody("fl", a2, m1 + e2, .74, legato=.9); s.melody("clar", a2, m1 + e2, .55, oct=-1, legato=.88, check=False); s.melody("ob", b, mB, .7); s.melody("clar", c, mC, .72, legato=.9); s.melody("fl", a3, m1 + e3, .76, legato=.9); s.melody("ob", a3, m1 + e3, .5, oct=-1, legato=.9, check=False); s.melody("glk", a3, m1 + e3, .32, check=False)
    s.melody("fl", c, "r:2 c6:.5 b5:.5 a5:1 | r:2 g5:.5 b5:.5 e5:1 | r:2 a5:.5 g5:.5 f5:1 | r:2 g5:.5 c6:.5 e5:1 | r:2 a5:.5 f5:.5 d5:1 | r:2 g5:.5 a5:.5 c#6:1 | r:4 | r:2 d6:.5 b5:.5 g5:1", .42, legato=.85); s.melody("clar", b, "r:3 f4:.5 a4:.5 | r:3 f4:.5 ab4:.5 | r:3 e4:.5 g4:.5 | r:3 a4:.5 c#5:.5 | r:3 a4:.5 f4:.5 | r:3 b4:.5 g4:.5 | r:3 e4:.5 g4:.5 | r:2 b4:.5 a4:.5 g4:1", .5)
    s.comp("pizz", 0, end - 1, [[(1, .4, .9), (3, .4, .8), (3.5, .3, .5)], [(1, .4, .9), (2.5, .3, .55), (3, .4, .85)]], .55, .004, lo=57, hi=74, size=3); low(s, "bass", 0, end - 1, [[(0, .9, "r", 1), (2, .9, "f", .85)], [(0, .9, "r", 1), (2, .5, "f", .8), (3.5, .4, "a", .6)]], .75, 38)
    arp(s, "harp", b, c, (0, 1, 2, 3, 4, 3, 2, 1), .42, .5, 1.2, 55, 72); held(s, "str", b, c, .32); held(s, "str", a3, end, .34); s.melody("bsn", c, "a3:1 r:1 e4:1 r:1 | g3:1 r:1 b3:1 r:1 | f3:1 r:1 c4:1 r:1 | e3:1 r:1 g3:1 r:1 | d3:1 r:1 a3:1 r:1 | c#3:1 r:1 e3:1 r:1 | d3:1 r:1 a3:1 r:1 | g3:1 f3:1 d3:1 r:1", .6, check=False)
    s.groove("drum", a1, end - 1, brush="o.-.o.--", tri="o.......|........"); s.groove("drum", a2, end - 1, wood="....-...|....-.-."); s.groove("drum", a3, end - 1, tamb="..o...o.")
    ring(s, "harp", .5, 55, 79, .07); s.n("bass", end - 1, 0, 2, 48, .75); s.n("glk", end - 1, 0, 3, 84, .4); return s

# 6. 시장: 북적북적. 바이올린 춤곡과 탬버린 ───────────────────────────────────
def market():
    s = Song("market", 136, seed=61, verb=(1.1, 4600), lufs=-19.5, tail=3.5)
    A = "D | D | G | A7 | D | Bm | Em A7 | D"; B = "G | D/F# | Em | A7 | G | D/F# | E7 | A7"
    a1 = s.add_chords(A); a2 = s.add_chords(A); b = s.add_chords(B); a3 = s.add_chords(A + "| D"); end = len(s.ch)
    s.track("vln", None, -11, -.15, .24, kind="violin"); s.track("ob", None, -12.5, .2, .26, kind="oboe"); s.track("pizz", "pizz", -5.5, .3, .18); s.track("acc", "accord", -9, -.3, .2); s.track("bass", "upright", -5, 0, .05); s.track("drum", "drum", -11, 0, .12); s.track("spic", "spic", -6, .25, .2); s.track("fl", None, -14, .3, .3, kind="flute")
    m1 = """f#5:.5 a5:.5 e5:.5 f#5:.5 d5:1 a4:1 | d5:.5 e5:.5 f#5:.5 g5:.5 a5:1 r:1 | b5:.5 g5:.5 d5:.5 g5:.5 b5:1 a5:.5 g5:.5 | e5:.5 g5:.5 c#5:.5 e5:.5 a5:1 r:1 | f#5:.5 a5:.5 e5:.5 f#5:.5 d5:1 a4:1 | b4:.5 d5:.5 f#5:.5 b5:.5 a5:.5 f#5:.5 d5:1 | g5:.5 e5:.5 b4:.5 e5:.5 c#5:.5 e5:.5 g5:.5 e5:.5 | d5:1 f#5:.5 a5:.5 d5:1 r:1"""
    mB = "d5:1 b4:.5 d5:.5 g5:1 b5:1 | a5:1 f#5:.5 a5:.5 d5:1 r:1 | e5:1 g5:.5 f#5:.5 e5:1 b4:1 | c#5:.5 d5:.5 e5:.5 g5:.5 a5:1 r:1 | b5:1 a5:.5 g5:.5 d5:1 g5:1 | f#5:1 e5:.5 d5:.5 a4:1 d5:1 | g#5:1 e5:.5 g#5:.5 b5:1 d5:1 | c#5:1 e5:1 a5:1 r:1"
    s.melody("vln", a1, m1, .74, legato=.8); s.melody("ob", a2, m1, .72, legato=.8); s.melody("vln", a2, m1, .5, legato=.75, third=3, third_tr="fl", check=False); s.melody("ob", b, mB, .74); s.melody("vln", b, "r:2 b5:.5 g5:.5 d5:1 | r:2 a5:.5 f#5:.5 d5:1 | r:2 g5:.5 e5:.5 b4:1 | r:2 e5:.5 c#5:.5 a4:1 | r:2 b5:.5 g5:.5 d5:1 | r:2 d5:.5 f#5:.5 a5:1 | r:2 e5:.5 d5:.5 b4:1 | r:4", .42, legato=.75); s.melody("vln", a3, m1 + "| r:4", .78, legato=.8); s.melody("fl", a3, m1 + "| r:4", .6, legato=.8, check=False)
    s.comp("pizz", 0, end - 1, OOM, .6, .004, lo=57, hi=74, size=3); s.comp("acc", 0, end - 1, [[(1, .35, .9), (3, .35, .8)], [(1, .35, .9), (2.5, .2, .6), (3, .35, .8)]], .55, 0, lo=55, hi=72, size=3); s.comp("spic", a3, end - 1, [[(.5, .2, .7), (1.5, .2, .8), (2.5, .2, .7), (3.5, .2, .8)]], .5, 0, lo=62, hi=79, size=3)
    low(s, "bass", 0, end - 1, [[(0, .8, "r", 1), (2, .8, "f", .85)], [(0, .8, "r", 1), (2, .8, "f", .85), (3.5, .4, "a", .6)]], .78)
    s.groove("drum", 0, end - 1, tamb="o.x.o.x."); s.groove("drum", a2, end - 1, congaL="x.......", bongo="..o..oo."); s.groove("drum", b, a3, wood="o..o..o."); ring(s, "acc", .4, 55, 74, 0); ring(s, "pizz", .6); s.n("bass", end - 1, 0, 2.5, 38, .8); s.d("drum", end - 1, 0, "tamb", .8); return s

# 7. 조리도구 가게: 달그락 태엽. 하프시코드, 바순, 냄비 소리 ─────────────────────
def tools():
    s = Song("tools", 118, seed=71, verb=(1.0, 4600), lufs=-19.5, tail=3.5)
    A = "C | C | F | G7 | Am | D7 | G | G7"; B = "Am | Em | F | C/E | Dm | A7 | Dm | G7"
    a1 = s.add_chords(A); b = s.add_chords(B); a2 = s.add_chords(A + "| C"); end = len(s.ch)
    s.track("hps", "harps", -7, .1, .2, lp=4200); s.track("hpl", "harps", -13, -.2, .2, lp=4200); s.track("bsn", None, -10.5, -.2, .22, kind="bassoon"); s.track("pizz", "pizz", -6, .3, .18); s.track("bass", "pizz", -5, 0, .1); s.track("clar", None, -14, .25, .25, kind="clar"); s.track("drum", "drum", -12, 0, .15)
    m1 = """e5:.5 g5:.5 d5:.5 c5:.5 e5:.5 c5:.5 g4:1 | c5:.25 d5:.25 e5:.5 c5:.5 g5:.5 e5:1 r:1 | a5:.5 f5:.5 c5:.5 f5:.5 a5:.5 g5:.5 f5:1 | d5:.5 f5:.5 b4:.5 d5:.5 g5:1 r:1 | c5:.5 e5:.5 b5:.5 a5:.5 c6:.5 a5:.5 e5:1 | f#5:.5 a5:.5 d5:.5 f#5:.5 c6:.5 a5:.5 f#5:1 | b5:.5 g5:.5 d5:.5 g5:.5 b4:.5 d5:.5 g5:1 | f5:.25 e5:.25 d5:.5 b4:.5 d5:.5 g4:1 r:1"""
    mB = "c5:1 b4:.5 a4:.5 e5:2 | b4:1 g4:.5 b4:.5 e5:1 r:1 | a4:1 c5:.5 a4:.5 f5:2 | e5:1 c5:.5 e5:.5 g4:1 r:1 | d5:1 f5:.5 e5:.5 d5:1 a4:1 | c#5:1 e5:1 g5:1 r:1 | f5:1 e5:.5 d5:.5 a4:1 f4:1 | g4:1 b4:1 d5:1 r:1"
    s.melody("hps", a1, m1, .7, legato=.85); s.melody("bsn", b, mB, .78, oct=-1); s.melody("hps", b, "r:2 e5:.5 c5:.5 a4:1 | r:2 g5:.5 e5:.5 b4:1 | r:2 c6:.5 a5:.5 f5:1 | r:2 g5:.5 e5:.5 c5:1 | r:2 a5:.5 f5:.5 d5:1 | r:2 g5:.5 e5:.5 c#5:1 | r:2 f5:.5 a5:.5 d6:1 | r:2 b5:.5 g5:.5 f5:1", .55, legato=.85)
    s.melody("hps", a2, m1.rsplit("|", 1)[0] + "| f5:.25 e5:.25 d5:.5 b4:.5 d5:.5 g5:1 r:1 | r:4", .72, legato=.85); s.melody("bsn", a2, "c4:1 r:1 e4:1 r:1 | c4:1 g3:1 c4:1 r:1 | f3:1 a3:1 c4:1 a3:1 | g3:1 b3:1 d4:1 r:1 | a3:1 c4:1 e4:1 c4:1 | f#3:1 a3:1 c4:1 a3:1 | g3:1 b3:1 d4:1 b3:1 | g3:1 f3:1 d3:1 r:1 | r:4", .6, legato=.8, check=False); s.melody("clar", a2, m1 + "| r:4", .5, oct=-1, legato=.8, check=False)
    s.comp("hpl", b, a2, OOM, .5, .006, lo=55, hi=72, size=3); s.comp("pizz", 0, end - 1, [[(.5, .3, .6), (1, .3, .9), (2.5, .3, .6), (3, .3, .9)]], .55, .003, lo=57, hi=74, size=3); low(s, "bass", 0, end - 1, [[(0, .8, "r", 1), (2, .8, "f", .85)]], .76, 38)
    s.groove("drum", 0, end - 1, woodL="o...o...", wood="..-...-o", clink="......-.|..o....."); s.groove("drum", a2, end - 1, clink_="...-...o"); ring(s, "hps", .55, 55, 79, .06); ring(s, "pizz", .5); s.n("bsn", end - 1, 0, 3.6, 48, .5); s.n("bass", end - 1, 0, 2.5, 48, .8); s.d("drum", end - 1, 0, "clink", .7); s.d("drum", end - 1, 0, "tri", .4); return s

# 8. 장비 공방: 뚝딱 행진. 호른, 첼로, 팀파니, 모루 ───────────────────────────
def gear():
    s = Song("gear", 106, seed=81, verb=(1.5, 4200), lufs=-19.5, tail=4)
    A = "Dm | Dm | Bb | C | Dm | Gm | A7 | Dm"; B = "F | C/E | Dm | Am | Bb | F/A | Gm | A7"
    a1 = s.add_chords(A); b = s.add_chords(B); a2 = s.add_chords(A + "| Dm"); end = len(s.ch)
    s.track("horn", None, -9.5, -.1, .3, kind="horn"); s.track("cel", None, -11, .2, .28, kind="cello"); s.track("clar", None, -13, .25, .28, kind="clar"); s.track("spic", "spic", -6, -.25, .18); s.track("low", "spic", -5, .1, .12); s.track("timp", "timp", -8, 0, .25); s.track("str", "strings", -7.5, 0, .35); s.track("bass", "upright", -8, 0, .05); s.track("drum", "drum", -11, 0, .18)
    m1 = "f4:.5 a4:.5 e5:1 d5:1 a4:1 | d5:.75 e5:.25 f5:1 d5:1 r:1 | d5:.75 c5:.25 bb4:1 f4:1 bb4:1 | c5:.75 d5:.25 e5:1 g4:1 r:1 | f4:.5 a4:.5 e5:1 f5:1 d5:1 | g5:.75 f5:.25 d5:1 bb4:1 d5:1 | c#5:1 e5:.5 g5:.5 e5:1 c#5:1 | d5:2 r:2"
    mB = "a4:1.5 c5:.5 f5:2 | e5:1.5 d5:.5 c5:1 g4:1 | f5:1.5 e5:.5 d5:2 | e5:1 c5:1 a4:2 | d5:1.5 f5:.5 bb5:2 | a5:1 f5:1 c5:2 | bb4:1 d5:1 g5:1 d5:1 | c#5:1 e5:1 a4:1 r:1"
    s.melody("horn", a1, m1, .74, legato=.88); s.melody("clar", b, mB, .74); s.melody("cel", b, mB, .7, oct=-1, check=False); s.melody("horn", b, "r:4 | r:2 g4:.5 c5:.5 e5:1 | r:4 | r:2 a4:.5 c5:.5 e5:1 | r:4 | r:2 f4:.5 a4:.5 c5:1 | r:4 | r:2 e4:.5 g4:.5 a4:1", .45); s.melody("horn", a2, m1 + "| r:4", .78, legato=.88); s.melody("cel", a2, m1 + "| r:4", .6, oct=-1, check=False); s.melody("clar", a2, m1 + "| r:4", .5, legato=.88, check=False)
    s.comp("spic", 0, end - 1, [[(.5, .2, .7), (1, .2, .9), (1.5, .2, .7), (2.5, .2, .7), (3, .2, .9), (3.5, .2, .7)]], .55, 0, lo=57, hi=72, size=3); low(s, "low", 0, end - 1, [[(0, .2, "r", 1), (1, .2, "r", .7), (2, .2, "f", .9), (3, .2, "r", .7)]], .75, 38); low(s, "bass", 0, end - 1, [[(0, .8, "r", 1), (2, .8, "f", .85)]], .7)
    for bar in range(end - 1): r = s.root(bar, 0, 40); s.n("timp", bar, 0, 1, r, .6); bar % 4 == 3 and [s.n("timp", bar, k, .5, r, .45) for k in (3, 3.5)]
    held(s, "str", b, end, .34); s.groove("drum", 0, end - 1, anvil="....o.......o...|....o.......o.-.", snare="..-...-...-..---"); s.groove("drum", a2, end - 1, tamb="..o...o."); s.n("timp", end - 1, 0, 3, 50, .7); s.n("bass", end - 1, 0, 3.5, 38, .7); s.d("drum", end - 1, 0, "anvil", .5); ring(s, "low", .5, 50, 70, 0); return s

# 9. 물약 공방: 보글보글 비밀. 첼레스타, 하프, 낮은 클라리넷 ─────────────────────
def potion():
    s = Song("potion", 116, beats=3, seed=91, verb=(2.3, 4000), lufs=-20, tail=4.5)
    A = "Am | G#dim7 | C/G | F#m7b5 | F | Dm6 | E7b9 | E7 | Am | G#dim7 | C/G | F#m7b5 | F | E7b9 | Am | E7"; B = "F | G | Em7 | Am | Dm | E7 | Am | A7 | Dm | G7 | C | F | Bm7b5 | E7 | Am | E7"
    a1 = s.add_chords(A); b = s.add_chords(B); a2 = s.add_chords(A.rsplit("|", 1)[0] + "| Am"); end = len(s.ch)
    s.track("cele", "celesta", -6, .12, .4); s.track("harp", "harp", -6.5, -.25, .35); s.track("clar", None, -11, -.1, .4, kind="clar"); s.track("fl", None, -14, .25, .45, kind="flute"); s.track("str", "strings", -7, 0, .45); s.track("bass", "pizz", -6, 0, .2); s.track("glk", "glock", -16, .35, .5); s.track("drum", "drum", -15, 0, .35)
    mA = "c5:1 e5:1 b5:1 | d5:1 f5:1 b5:1 | e5:1 g5:1 c6:1 | a5:1 e5:1 c5:1 | a4:1 c5:1 g5:1 | f5:1 d5:1 b4:1 | g#4:1 b4:1 f5:1 | e5:2 r:1 | c5:1 e5:1 b5:1 | d5:1 b5:1 f5:1 | g5:1 e5:1 d5:1 | c5:1 e5:1 a5:1 | c6:1 a5:1 f5:1 | e5:1 g#5:1 b5:1 | a5:3 | r:3"
    mB = "c5:2 a4:1 | b4:2 d5:1 | g5:2 e5:1 | c5:1 b4:1 a4:1 | d5:1 f5:1 a5:1 | g#5:2 e5:1 | c5:1 e5:1 a5:1 | g5:2 c#5:1 | f5:2 d5:1 | b4:1 d5:1 f5:1 | e5:2 g5:1 | a5:1 g5:1 c5:1 | d5:1 f5:1 a5:1 | g#5:1 e5:1 d5:1 | c5:1 a4:2 | r:3"
    s.melody("cele", a1, mA, .68, oct=0); s.melody("clar", b, mB, .74, oct=-1); s.melody("fl", b + 8, "|".join(mB.split("|")[8:]), .55, check=False); s.melody("cele", b, "r:1 f5:.5 a5:.5 c6:1 | r:3 | r:1 e5:.5 g5:.5 b5:1 | r:3 | r:1 a5:.5 f5:.5 d5:1 | r:3 | r:1 e5:.5 a5:.5 c6:1 | r:3 | r:1 d5:.5 f5:.5 a5:1 | r:3 | r:1 g5:.5 e5:.5 c5:1 | r:3 | r:1 d5:.5 f5:.5 b5:1 | r:3 | r:1 e5:.5 a5:.5 c6:1 | b5:1 g#5:1 e5:1", .45); s.melody("cele", a2, mA, .7); s.melody("clar", a2, mA, .5, oct=-1, check=False)
    arp(s, "harp", a1, end - 1, (0, 1, 2, 3, 2, 1), .46, .5, 1.2, 52, 71); low(s, "bass", a1, end - 1, [[(0, 1.5, "r", 1)]], .68, 38); held(s, "str", a1 + 8, end, .32, 55, 74)
    [s.n("glk", bar, 2.5, 1, 88 if bar % 8 == 3 else 83, .3) for bar in range(3, end - 1, 4)]; s.groove("drum", a1, end - 1, wood=".....-|......", tri="-.....|......|......|......"); ring(s, "harp", .5, 57, 81, .09); s.n("bass", end - 1, 0, 2.5, 45, .65); return s

# 10. 고용 게시판: 반가워요. 피아노 위의 클라리넷과 플루트 대화 ────────────────────
def hire():
    s = Song("hire", 104, seed=101, verb=(1.3, 4400), lufs=-19.5, tail=4)
    A = "Bb | Gm | Eb | F7 | Bb/D | Gm | Cm7 F7 | Bb"; B = "Eb | Bb/D | Cm7 | F7 | Dm7 | G7 | Cm7 | F7"
    a1 = s.add_chords(A); b = s.add_chords(B); a2 = s.add_chords(A + "| Bb"); end = len(s.ch)
    s.track("clar", None, -11, -.25, .26, kind="clar"); s.track("fl", None, -12, .25, .3, kind="flute"); s.track("pno", "felt", -3.5, 0, .22); s.track("str", "strings", -7.5, 0, .35); s.track("bass", "pizz", -5, 0, .1); s.track("bsn", None, -14, -.1, .22, kind="bassoon"); s.track("drum", "drum", -15, 0, .2)
    q = "d5:.5 f5:.5 c6:1 bb5:1 r:1 | {r} | g5:.5 bb5:.5 f5:1 eb5:1 r:1 | {r} | d5:.5 f5:.5 bb5:1 a5:.5 g5:.5 f5:1 | {r} | eb5:.5 g5:.5 bb5:1 a5:.5 f5:.5 c5:1 | {r}".replace("{r}", "r:4"); w = "r:4 | g5:.5 a5:.5 bb5:.5 d5:.5 g5:1 r:1 | r:4 | a5:.5 g5:.5 f5:.5 eb5:.5 c5:1 r:1 | r:4 | g5:.5 f5:.5 d5:1 bb4:1 d5:1 | r:4 | bb4:.5 d5:.5 f5:.5 d5:.5 bb4:1 r:1"
    mB = "bb5:1.5 g5:.5 eb5:1 g5:1 | f5:1.5 d5:.5 bb4:2 | c5:1 eb5:1 g5:1 bb5:1 | a5:2 f5:1 r:1 | a5:1 f5:1 d5:1 c5:1 | b4:1 d5:1 f5:1 g5:1 | eb5:1.5 d5:.5 c5:1 g5:1 | f5:1 eb5:1 c5:1 r:1"
    s.melody("clar", a1, q, .74, legato=.9); s.melody("fl", a1, w, .7, legato=.9); s.melody("fl", b, mB, .72); s.melody("clar", b, mB, .5, oct=-1, check=False); s.melody("fl", a2, q + "| r:4", .72, legato=.9); s.melody("clar", a2, w + "| r:4", .74, legato=.9); s.melody("bsn", a2, "bb3:1 r:1 d4:1 r:1 | g3:1 r:1 bb3:1 r:1 | eb3:1 r:1 g3:1 r:1 | f3:1 r:1 a3:1 r:1 | d3:1 r:1 f3:1 r:1 | g3:1 r:1 bb3:1 r:1 | c3:1 r:1 f3:1 r:1 | bb3:1 f3:1 bb3:1 r:1 | r:4", .55, legato=.85, check=False)
    arp(s, "pno", 0, end - 1, (0, 2, 1, 2, 0, 2, 1, 2), .46, .5, .55, 53, 70, 3); low(s, "pno", 0, end - 1, [[(0, 1.8, "r", 1), (2, 1.6, "f", .75)]], .5, 41); low(s, "bass", b, end - 1, [[(0, .9, "r", 1), (2, .9, "f", .85)]], .7, 38); held(s, "str", b, end, .32); s.groove("drum", b, end - 1, brush="..o...o.", tri="o.......|........"); ring(s, "pno", .5, 53, 77, .06); s.n("bass", end - 1, 0, 2.5, 46, .65); return s

# 11. 심야 이자카야: 심야등. 고토와 피아노, 첼로의 야상곡 ─────────────────────────
def night():
    s = Song("night", 76, swing=0.54, seed=66, lufs=-20, verb=(2.1, 3600), tail=5)
    A = "Am7 | Fmaj7 | Dm7 | E7b9 | Am7 | D7 | Bm7b5 E7b9 | Am"; B = "Dm7 | G7 | Cmaj7 | Fmaj7 | Bm7b5 | E7b9 | Am | A7"
    i0 = s.add_chords("Am7 | Fmaj7 | Bm7b5 | E7b9"); a1 = s.add_chords(A); a2 = s.add_chords(A); b = s.add_chords(B); a3 = s.add_chords(A + "| Am"); end = len(s.ch)
    s.track("koto", "koto", -5, .2, .32, lp=5000); s.track("pno", "felt", -2.5, -.15, .3); s.track("cel", None, -10, -.1, .4, kind="cello"); s.track("str", "pad", -8, 0, .45); s.track("bass", "upright", -5, 0, .05); s.track("drum", "drum", -13, 0, .3); s.track("fl", None, -14, .25, .45, kind="shaku")
    m1 = "r:.5 c5:.5 e5:.5 b5:1 a5:.5 r:1 | e5:1 c5:.5 a4:.5 r:2 | r:.5 f5:.5 a5:.5 e5:1 d5:.5 r:1 | f5:.5 e5:.5 d5:.5 b4:.5 g#4:1 r:1 | r:.5 c5:.5 e5:.5 b5:1 c6:.5 r:1 | b5:1 a5:.5 f#5:.5 r:2 | a5:.5 f5:.5 d5:1 g#4:.5 b4:.5 d5:1 | c5:1 a4:1 r:2"
    m2 = "e5:.5 g5:.5 e5:.5 c5:.5 b4:1 r:1 | r:.5 a4:.5 c5:.5 e5:.5 g5:1 e5:1 | f5:1 e5:.5 d5:.5 a4:1 r:1 | r:.5 g#4:.5 b4:.5 d5:.5 f5:1 e5:1 | c5:.5 e5:.5 a5:1 g5:.5 e5:.5 r:1 | f#5:.5 a5:.5 b5:1 a5:.5 f#5:.5 e5:1 | d5:.5 f5:.5 a5:1 g#5:.5 f5:.5 d5:1 | c5:.5 b4:.5 a4:1 r:2"
    mB = "f5:3 a5:.5 g5:.5 | f5:2 d5:2 | e5:1 g5:1 b4:2 | c5:2 a4:2 | d5:1 f5:1 a5:2 | g#5:2 f5:1 e5:1 | e5:3 r:1 | c#5:1 e5:1 g5:1 r:1"
    s.melody("koto", i0, "a4:.5 e5:.5 b5:1 r:2 | c5:.5 e5:.5 a5:1 r:2 | r:.5 b4:.5 d5:.5 f5:.5 a5:1 r:1 | g#5:.5 f5:.5 e5:.5 d5:.5 b4:1 r:1", .62); s.melody("koto", a1, m1, .72); s.melody("pno", a2, m2, .66); s.melody("cel", b, mB, .76, oct=-1); s.melody("koto", a3, m1 + "| r:4", .72); s.melody("cel", a3, "a3:2 c4:2 | a3:4 | f3:2 a3:2 | g#3:3 r:1 | a3:2 e4:2 | f#4:3 d4:1 | d4:2 b3:2 | c4:3 r:1 | r:4", .5)
    s.melody("koto", b + 1, "r:2 b5:.5 a5:.5 f5:.5 d5:.5 | r:4 | r:2 a5:.5 e5:.5 c5:1 | r:4 | r:2 f5:.5 e5:.5 d5:.5 b4:.5 | r:1 c5:.5 e5:.5 b5:1 a5:1 | r:4", .5); s.melody("fl", a3 + 1, "r:2 c5:1 e5:1 | r:4 | r:4 | r:4 | r:2 d5:1 f#5:1 | r:4 | r:2 e5:2 | r:4", .45)
    arp(s, "pno", i0, end - 1, (0, 1, 2, 3, 2, 1, 2, 1), .36, .5, 1.1, 52, 69); low(s, "pno", i0, end - 1, [[(0, 3.6, "r", 1)]], .45, 40); low(s, "bass", 2, end - 1, [[(0, 1.9, "r", 1), (2, 1.8, "f", .8)]], .62); held(s, "str", a2, end, .5, 55, 72)
    s.groove("drum", i0, end - 1, taiko="o.......|....-..."); s.groove("drum", a1, end - 1, wood="........|........|........|.....-.o"); [s.d("drum", x, 0, "tri", .5) for x in (a1, a2, b, a3, end - 1)]
    ring(s, "pno", .42, 52, 72, .08); [s.n("koto", end - 1, .5 + k * .5, 2.5, m, .5) for k, m in enumerate((69, 76, 83))]; s.n("bass", end - 1, 0, 3.8, 33, .6); return s

# 12. 원정 전투: 재료 사냥. 달리는 현악, 호른, 팀파니 ───────────────────────────
def battle():
    s = Song("battle", 158, seed=77, lufs=-18.5, verb=(1.5, 4600), tail=4)
    A = "Em | Em | C | D | Em | G | Am | B7"; B = "C | D | Bm | Em | C | D | B7 | B7"
    i0 = s.add_chords("Em | Em | C | B7"); a1 = s.add_chords(A); a2 = s.add_chords(A); b1 = s.add_chords(B); c = s.add_chords("Em | Em/D | Am/C | Am | F#m7b5 | F#m7b5 | B7 | B7"); a3 = s.add_chords(A); b2 = s.add_chords(B); o = s.add_chords("Em | C | B7 | Em"); end = len(s.ch)
    s.track("horn", None, -8.5, -.1, .28, kind="horn"); s.track("vln", "vlns", -4, .1, .28); s.track("spic", "spic", -5.5, -.3, .16); s.track("low", "spic", -3, .2, .1); s.track("run", "spic", -3.5, .3, .18); s.track("stab", "stab", -4, .05, .25); s.track("bass", "ebass", -8, 0, .02); s.track("timp", "timp", -6, 0, .22); s.track("drum", "drum", -5.5, 0, .14); s.track("fl", None, -15, .3, .3, kind="flute")
    m1 = "g4:.5 b4:.5 f#5:1.5 e5:.5 b4:1 | e5:.5 f#5:.5 g5:1 e5:1 r:1 | g5:.5 e5:.5 d5:1.5 c5:.5 e5:1 | f#5:.5 g5:.5 a5:1 f#5:1 r:1 | g4:.5 b4:.5 f#5:1.5 g5:.5 e5:1 | d5:.5 g5:.5 b5:1.5 a5:.5 g5:1 | e5:.5 a5:.5 c6:1.5 b5:.5 a5:1 | b5:.5 a5:.5 f#5:.5 d#5:.5 b4:1 r:1"
    mB = "e5:3 g5:1 | f#5:3 d5:1 | d5:1 f#5:1 b5:2 | g5:3 e5:1 | e5:1 g5:1 c6:2 | a5:2 d6:2 | b5:1 a5:1 f#5:1 d#5:1 | f#5:1 b5:2 r:1"
    s.melody("horn", a1, m1, .76, legato=.9); s.melody("horn", a2, m1, .78, legato=.9); s.melody("vln", a2, m1, .75, legato=.9, check=False); s.melody("vln", b1, mB, .85); s.melody("vln", b1, mB, .6, oct=-1, check=False); s.melody("horn", b1, "g4:4 | a4:4 | f#4:4 | b4:4 | g4:4 | a4:4 | d#5:4 | b4:3 r:1", .5)
    s.melody("horn", c, "r:4 | r:2 e4:.5 g4:.5 b4:1 | r:4 | r:2 e4:.5 a4:.5 c5:1 | r:4 | r:2 a4:.5 c5:.5 e5:1 | d#5:2 f#5:2 | a5:2 b5:1 r:1", .66); s.melody("horn", a3, m1, .8, legato=.9); s.melody("vln", a3, m1, .85, legato=.9, check=False); s.melody("fl", a3, m1, .6, legato=.9, check=False); s.melody("vln", b2, mB, .9); s.melody("horn", b2, mB, .72, oct=-1, check=False); s.melody("fl", b2, mB, .6, check=False); s.melody("horn", o, "g4:.5 b4:.5 f#5:1.5 e5:1.5 | g4:.5 c5:.5 g5:1.5 e5:1.5 | a5:.5 f#5:.5 d#5:.5 b4:.5 f#5:2 | e5:1 r:3", .8, legato=.92); s.melody("vln", o, "r:4 | r:4 | r:4 | e5:1 r:3", .8)
    acc = (1, .4, .4, .85, .4, .4, .9, .4, .5, .4, .85, .4, .8, .4, .6, .5); pt = (0, 0, 1, 0, 0, 1, 0, 0, 2, 0, 1, 0, 2, 1, 0, 1); vs = s.voices(0, end, lo=52, hi=69, size=3); v2 = s.voices(0, end, lo=64, hi=84, size=4)
    for bar in range(end - 1):
        v = vs[bar, 0]; [s.n("spic", bar, k * .25, .2, v[pt[k]], .72 * acc[k], human=.4) for k in range(16)]; r = s.root(bar, 0, 40)
        [s.n("low", bar, k * .5, .3, r if k != 5 else r + 12 if r < 46 else r - 12, .85 * (1 if k in (0, 3, 6) else .6)) for k in range(8)]
        if c <= bar < a3: u = v2[bar, 0]; [s.n("run", bar, k * .25, .2, u[(0, 1, 2, 3, 2, 1, 2, 3)[k % 8]] + (12 if bar >= c + 6 and k > 7 else 0), .5 + .3 * (bar - c) / 8 + .1 * (k % 4 == 0)) for k in range(16)]
        elif b1 <= bar < c or b2 <= bar < o: u = v2[bar, 0]; [s.n("run", bar, k * .5 + .25 * j, .2, u[(k + j) % 4], .5) for k in (1, 3, 5, 7) for j in (0, 1)]
    for x, y in ((a2, b1), (a3, b2), (o, end - 1)): s.comp("stab", x, y, [[(0, .4, .9), (1.5, .3, 1), (3, .3, .75)]], .7, 0, lo=57, hi=74, size=3)
    low(s, "bass", i0, end - 1, [[(0, 1.4, "r", 1), (1.5, 1.3, "r", .85), (3, .9, "f", .8)]], .8, 28)
    for bar in range(end - 1): r = s.root(bar, 0, 40); [s.n("timp", bar, k, .5, r, w) for k, w in ((0, .85), (1.5, .55), (3, .65))]; bar % 4 == 3 and [s.n("timp", bar, 3 + k * .25, .3, r, .4 + .12 * k) for k in range(1, 4)]
    s.groove("drum", i0, a1, taiko="x.....o.o.....o."); s.groove("drum", a1, c, snare="....x..-....x.--", taiko="x.....o.o......."); s.groove("drum", c, a3, taiko="x..x..x.x..x..x.", snare="--------|--------|----------------|--o---o---o---o-|----------------|--o---o---o---o-|-o-o-o-o-o-o-o-o|oooooooooxoxxxxx"); s.groove("drum", a3, end - 1, snare="..o.x..-..o.x.oo", taiko="x.....o.x.....o.", tamb="..o...o...o...o.")
    for x in (a1, a2, b1, c, a3, b2, o): s.groove("drum", x - 1, x, tom="........o.o.oxxx"); s.d("drum", x, 0, "crash", .6)
    e = end - 1; ring(s, "stab", .7, 52, 76, 0); s.n("bass", e, 0, 3, 28, .9); s.n("low", e, 0, .4, 40, 1); s.n("timp", e, 0, 2, 40, 1); [s.d("drum", e, 0, k, w) for k, w in (("taiko", 1), ("crash", .6))]; return s

# 번호 순서 = 듣기 화면의 번호 (바꾸지 말고 뒤에 붙이기)
ALL = [eve_waltz, eve_chamber, eve_serenade, title, day, market, tools, gear, potion, hire, night, battle]
