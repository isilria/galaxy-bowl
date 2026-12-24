"""서로 다른 악기가 반음(1, 13)으로 부딪혀 0.3초 넘게 같이 울리는 곳. 화음에 원래 든 부딪힘(maj7, 7b9)은 빼요.  python3 tools/music/rub.py"""
import songs, song as G
for fn in songs.ALL:
    s = fn(); N = sorted((t, t + d, m, k) for k, v in s.ev.items() for t, d, m, w in v if s.mix[k]["inst"] != "drum"); out = {}; bl = s.beats * 60 / s.bpm
    for i, (a, b, m, k) in enumerate(N):
        for a2, b2, m2, k2 in N[i + 1:]:
            if a2 >= b: break
            ov = min(b, b2) - a2; iv = abs(m - m2)
            if iv in (1, 13) and ov > .3:
                bar = int((a2 + .02) / bl); beat = ((a2 + .02) - bar * bl) / 60 * s.bpm; r, q, nm = s.at(bar, beat)[:3]
                bad = [x for x in (m, m2) if (x - r) % 12 not in q]
                if bad or iv == 1: out.setdefault((bar + 1, nm), set()).add("%s %d - %s %d %.1f초%s" % (k, m, k2, m2, ov, " *화음 밖" if bad else ""))
    print("==", s.name, sum(map(len, out.values()))); [print("  %d마디 %s: %s" % (b, nm, "; ".join(sorted(v)))) for (b, nm), v in sorted(out.items())]
