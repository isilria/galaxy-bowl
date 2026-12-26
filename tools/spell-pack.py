#!/usr/bin/env python3
"""마법 소리 견본(사용자가 맥에서 고른 30개)을 게임용 한 파일로 묶기 (0.9.1, 인계서 0-72)
   python3 tools/spell-pack.py <견본 폴더> : assets/snd/spell.mp3 를 만들고 js/snd/spell.js 의 MAP 줄을 고쳐요. ffmpeg 와 numpy 필요
   견본 폴더에는 list.json 과 wav/<file>.wav 가 있어요 (채널 파일 galaxy-bowl-assets/mac-sounds/picked-spells-1226/picked-spells)
   list.json 의 spell(마법 id)과 part(시전/맞음)대로 이름을 붙여요: <마법>_c 시전, <마법>_h 맞음. plain_h 는 무속성 맞음
   여기서는 앞뒤의 조용한 데만 잘라요. 크기는 js/snd/spell.js 가 맞춰요"""
import sys, os, re, json, subprocess, numpy as np
R = 44100; src = sys.argv[1]; root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
L = json.load(open(os.path.join(src, "list.json"), encoding="utf8"))
def load(n):
    p = os.path.join(src, "wav", n + ".wav")
    if not os.path.exists(p): p = os.path.join(src, "mp3", n + ".mp3")
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-ac", "1", "-ar", str(R), "-f", "f32le", "-"], capture_output=True, check=True).stdout, "<f4").copy()
def trim(d):      # 가장 큰 데보다 30dB 작은 데까지 남기고 자름. 시작은 바로 앞 2ms 만 남겨 '부르면 바로' 들리게
    w = 220; n = len(d) // w; e = np.sqrt((d[:n * w].reshape(n, w) ** 2).mean(1)); on = np.where(e > e.max() * 0.032)[0]; a = max(0, on[0] * w - 88); z = min(len(d), (on[-1] + 1) * w + 2200)
    d = d[a:z].copy(); i, o = 88, min(2200, len(d) // 4); d[:i] *= np.linspace(0, 1, i); d[-o:] *= np.linspace(1, 0, o); return d
gap = np.zeros(int(0.05 * R)); mark = 0.9 * np.sin(2 * np.pi * 1000 * np.arange(441) / R); out = [np.zeros(4410), mark, gap]; at = 441 + len(gap); MAP = {}      # 맨 앞의 삐 는 자리 맞추기용
for q in L:
    k = q["spell"] + "_" + ("c" if q["part"] == "시전" else "h")
    d = trim(load(q["file"])); d = d / abs(d).max() * 0.8; MAP[k] = [at, len(d)]; out += [d, gap]; at += len(d) + len(gap)
    print("%-11s %-7s %.2f초" % (k, q["name"], len(d) / R))
x = np.concatenate(out + [np.zeros(2205)]).astype("<f4"); f = os.path.join(root, "assets/snd/spell.mp3")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(R), "-ac", "1", "-i", "-", "-c:a", "libmp3lame", "-b:a", "80k", "-map_metadata", "-1", f], input=x.tobytes(), check=True)
j = os.path.join(root, "js/snd/spell.js"); s = open(j, encoding="utf8").read(); s = re.sub(r"(?m)^  var MAP = .*$", "  var MAP = " + "{ " + ", ".join(k + ": " + str(v).replace(" ", "") for k, v in MAP.items()) + " };", s); open(j, "w", encoding="utf8").write(s)
print("길이 %.1f초, %d KB, %d개" % (len(x) / R, os.path.getsize(f) // 1024, len(MAP)))
