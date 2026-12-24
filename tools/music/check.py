"""귀 대신 재 보기.  python3 tools/music/check.py 폴더 [곡]   (render.py --wav 폴더 뒤에)
악기마다 크기(온 대역 / 폰 스피커 대역 500Hz 위), 가락이 묻히는 마디, 구간별 크기, 높은 소리 몫, 이음매"""
import sys, os, numpy as np, songs, song as G, synth as S
MEL = {"eve-waltz": ("pno", "vln"), "eve-chamber": ("clar", "fl", "cel"), "eve-serenade": ("cel", "fl"), "title": ("box", "flute"), "day": ("fl", "ob", "clar", "glk"), "market": ("vln", "ob"), "tools": ("hps", "bsn"), "gear": ("horn", "clar", "cel"), "potion": ("cele", "clar"), "hire": ("clar", "fl"), "night": ("koto", "pno", "cel"), "battle": ("horn", "vln", "run")}
db = lambda x: 20 * np.log10(np.sqrt(np.mean(np.square(x, dtype="f8"))) + 1e-9)
def run(p):
    q = np.load(p); x = q["x"].astype("f8"); T = float(q["T"]); bar = 60 / float(q["bpm"]) * int(q["beats"]); name = os.path.basename(p)[:-4]; ph = lambda a: S.filt(a, "high", 500, 3); out = ["== %s  %.1f초" % (name, T)]
    st = {k[3:]: q[k].astype("f8") for k in q.files if k.startswith("st_")}; P = {k: ph(v) for k, v in st.items()}; tot = sum(st.values()); tp = sum(P.values())
    out.append("  악기 " + "  ".join("%s %.0f/%.0f" % (k, db(v[:, np.abs(v).max(0) > 1e-4]) - db(tot), db(P[k][:, np.abs(v).max(0) > 1e-4]) - db(tp)) for k, v in st.items()) + "   (온 대역/폰 대역, 울리는 동안)")
    out.append("  폰에서 줄어드는 크기 %.1f dB" % (db(ph(x)) - db(x)) + "   3~9kHz 몫 %.1f dB" % (db(S.filt(x, "bandpass", [3000, 9000], 2)) - db(x)))
    n = int(bar * S.SR); mel = sum(P[k] for k in MEL[name] if k in P); low = []; c = []
    for b in range(int(round(T / bar))):
        a = slice(b * n, b * n + n); m, r = db(mel[:, a]), db(tp[:, a] - mel[:, a]); c.append(db(x[:, a]))
        if m > -60 and m < r - 1: low.append("%d(%.0f)" % (b + 1, m - r))
    out.append("  가락이 묻히는 마디 " + (" ".join(low) or "없음")); out.append("  네 마디마다 크기 " + " ".join("%.0f" % np.mean(c[i: i + 4]) for i in range(0, len(c), 4)))
    k = int(T * S.SR); w = int(.25 * S.SR); out.append("  이음매: 끝 1초 %.0f, 끝난 뒤 꼬리 0.25초 %.0f / 1초 뒤 %.0f, 첫 0.25초 %.0f dB" % (db(x[:, k - S.SR: k]), db(x[:, k: k + w]), db(x[:, k + S.SR: k + S.SR + w]), db(x[:, :w])))
    return "\n".join(out)
if __name__ == "__main__":
    from concurrent.futures import ProcessPoolExecutor
    d = sys.argv[1]; L = [os.path.join(d, f) for f in sorted(os.listdir(d)) if f.endswith(".npz") and (len(sys.argv) < 3 or f[:-4] in sys.argv[2:])]
    with ProcessPoolExecutor(4) as ex: print("\n".join(ex.map(run, L)))
