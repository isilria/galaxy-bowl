"""밖에서 만든 곡(맥의 ACE-Step 등)을 게임에 맞게.  python3 tools/music/bring.py 곡.wav 이름 [--end 초] [--cross 초] [--lufs -19.5]
앞뒤 조용한 곳 자르기 → 되풀이 자리 정하기 → 크기 맞추기 → assets/bgm/이름.mp3, 그리고 js/bgm.js 의 LOOP 에 한 줄
되풀이: 곡이 스스로 잦아들며 끝나면 거의 잦아든 때에 처음을 겹쳐요. 뚝 끊기면 끝 --cross 초를 부드럽게 줄이며 처음과 겹쳐요"""
import sys, os, re, subprocess, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import song as G, synth as S
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."); SR = 44100
def load(p): o = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout; return np.frombuffer(o, "f4").reshape(-1, 2).T.astype("f8")
def env(x, w=0.05): n = int(w * SR); p = np.mean(x * x, 0); k = len(p) // n; return 10 * np.log10(p[: k * n].reshape(k, n).mean(1) + 1e-12), w
def main():
    a = sys.argv[1:]; opt = lambda k, d: float(a[a.index(k) + 1]) if k in a else d; src, name = a[0], a[1]; x = load(src); e, w = env(x); top = np.percentile(e, 90); on = np.where(e > top - 42)[0]
    s = max(0, int((on[0] * w - 0.02) * SR)); z = min(x.shape[1], int((on[-1] + 1) * w * SR)); x = x[:, s:z]; end = opt("--end", 0); x = x[:, : int(end * SR)] if end else x; T = x.shape[1] / SR; e, w = env(x)
    last = e[-int(0.4 / w):].mean(); mode = "스스로 끝남" if last < top - 20 and not end else "겹쳐 잇기"
    if mode == "스스로 끝남": loud = np.where(e > top - 20)[0][-1] * w; loop = min(T - 0.2, loud + 0.35)
    else: c = opt("--cross", 3.0); n = int(c * SR); x[:, -n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 1.2; loop = T - c * 0.72
    k = int(0.012 * SR); x[:, :k] *= np.linspace(0, 1, k); x[:, -k:] *= np.linspace(1, 0, k); x = S.filt(x, "high", 35, 2); lu = opt("--lufs", -19.5); x *= 10 ** ((lu - G.lufs(x)) / 20); c = 0.7; m = np.abs(x); x = np.where(m > c, np.sign(x) * (c + (0.9 - c) * np.tanh((m - c) / (0.9 - c))), x)
    p = os.path.join(R, "assets/bgm", name + ".mp3"); subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "libmp3lame", "-b:a", "128k", "-joint_stereo", "1", "-write_xing", "0", "-id3v2_version", "0", p], input=(np.clip(x.T, -1, 1) * 32767).astype("<i2").tobytes(), check=True)
    j = os.path.join(R, "js/bgm.js"); t = open(j).read(); t = re.sub(r', "%s": [\d.]+' % re.escape(name), "", t); t = re.sub(r"(var LOOP = \{ .*?) \};", lambda q: q[1] + ', "%s": %.3f };' % (name, loop), t, count=1); open(j, "w").write(t)
    ph = S.filt(x, "high", 500, 3); r = lambda y: 10 * np.log10(np.mean(y * y)); q = e[: int(loop / w)]; hole = [round(i * w, 1) for i in np.where(q < top - 30)[0]]
    print(name, mode, "길이 %.1f초, 한 바퀴 %.2f초, %dKB, 크기 %.1f LUFS, 봉우리 %.2f, 폰 대역 %.1f dB" % (T, loop, os.path.getsize(p) // 1024, G.lufs(x), np.abs(x).max(), r(ph) - r(x))); print("  이을 때: 끝 %.0f dB 위에 처음 %.0f dB" % (e[min(len(e) - 1, int(loop / w))], e[: int(.3 / w)].max())); print("  조용한 곳(초):", hole[:12] or "없음", "  10초마다", " ".join("%.0f" % e[i: i + int(10 / w)].max() for i in range(0, len(e), int(10 / w))))
main()
