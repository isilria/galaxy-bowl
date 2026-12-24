"""숫자로 빚은 첫 열두 곡(0.8.18, 지금은 안 씀)을 /tmp/bgm-synth/ 에 mp3 로.  python3 tools/music/render.py [곡이름 …] [--wav 폴더]
numpy, scipy, numba, ffmpeg 가 있어야 해요. 곡마다 따로 돌려 한꺼번에 만들어요"""
import sys, os, json, subprocess, time, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import songs, song as G, synth as S
from concurrent.futures import ProcessPoolExecutor
OUT = "/tmp/bgm-synth"      # 숫자로 빚은 옛 곡은 게임에 안 써요. 맥에서 만든 곡(bring.py)을 덮지 않게 다른 곳에
def clashes(s):
    """가락이 화음 음의 반음 위에 길게 얹히는 곳 (7b9 처럼 일부러 그런 화음은 빼고)"""
    out = []
    for tr, bar, beat, d, m in s.mel:
        r, q, nm = s.at(bar, beat)[:3]; i = (m - r) % 12
        if d >= 1 and i not in q and ((i - 1) % 12 in q): out.append("%s %d마디 %.1f박 %s 위 %d도 %.2g박" % (tr, bar + 1, beat, nm, i, d))
    return out
def one(a):
    fn, wav = a; t0 = time.time(); s = getattr(songs, fn)(); x, st, T = s.render(); os.makedirs(OUT, exist_ok=True); p = os.path.join(OUT, s.name + ".mp3")
    raw = (np.clip(x.T, -1, 1) * 32767).astype("<i2").tobytes()
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", "44100", "-ac", "2", "-i", "-", "-c:a", "libmp3lame", "-b:a", "112k", "-joint_stereo", "1", "-write_xing", "0", "-id3v2_version", "0", p], input=raw, check=True)
    if wav: np.savez(os.path.join(wav, s.name + ".npz"), x=x.astype("f4"), T=T, bpm=s.bpm, beats=s.beats, **{"st_" + k: v.astype("f4") for k, v in st.items()})
    return dict(name=s.name, fn=fn, loop=round(T, 4), len=round(x.shape[1] / S.SR, 3), kb=os.path.getsize(p) // 1024, bars=len(s.ch), lufs=round(float(G.lufs(x)), 2), peak=round(float(np.abs(x).max()), 3), clash=clashes(s), sec=round(time.time() - t0, 1))
if __name__ == "__main__":
    a = sys.argv[1:]; wav = a[a.index("--wav") + 1] if "--wav" in a else None; pick = [x for x in a if x != "--wav" and x != wav] or [f.__name__ for f in songs.ALL]
    if wav: os.makedirs(wav, exist_ok=True)
    with ProcessPoolExecutor(4) as ex:
        for r in ex.map(one, [(f, wav) for f in pick]): print(json.dumps(r, ensure_ascii=False), flush=True)
