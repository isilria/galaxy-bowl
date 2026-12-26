#!/usr/bin/env python3
"""기합, 신음, 몬스터 소리 견본을 게임용 한 파일로 묶기 (0.8.45 인계서 0-62, 0.9.1 에 우리 편 목소리를 새 60종으로 인계서 0-72)
   python3 tools/cry-pack.py <몬스터 견본 폴더> <우리 편 음성 폴더> : assets/snd/cry.mp3 를 만들고 js/snd/cry.js 의 MAP 줄을 고쳐요. ffmpeg 와 numpy 필요
   몬스터 견본 폴더에는 56.mp3 ~ 71.mp3 (채널 파일 galaxy-bowl-assets/mac-sounds/battle-voices-1225)
   우리 편 음성 폴더에는 wav/<누구>_<attack|skill|hit|down|win>_01~03.wav (채널 파일 galaxy-bowl-assets/mac-sounds/voices-60-1226)
   사용자(12-26): 캐릭터마다 down_02 는 빼고 나머지는 같은 종류 안에서 랜덤으로 → SKIP
   여기서는 앞뒤의 조용한 데만 잘라요. 크기는 js/snd/cry.js 가 맞춰요. 번호를 빼려면 SKIP 에 적고 다시 돌려요"""
import sys, os, re, subprocess, numpy as np
R = 44100; src = sys.argv[1]; vsrc = sys.argv[2]; root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SKIP = ["owner_down_02", "nari_down_02", "rock_down_02", "ciel_down_02"]
KIND = {"a": "attack", "m": "skill", "h": "hit", "k": "down", "w": "win"}                              # a 평타, m 스킬·마법, h 맞음, k 쓰러짐, w 이김
L = [(k + "_" + a, ["@" + k + "_" + KIND[a] + "_%02d" % v for v in (1, 2, 3)]) for k in ("owner", "nari", "rock", "ciel") for a in "amhkw"]
L += [(k + "_" + a, [str(56 + i * 2 + j)]) for i, k in enumerate(("rat", "shroom", "snail", "toad", "crab", "dillo", "pepper", "rabbit")) for j, a in enumerate("ah")]
def load(n):
    f = os.path.join(vsrc, "wav", n[1:] + ".wav") if n[0] == "@" else os.path.join(src, n + ".mp3")
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ac", "1", "-ar", str(R), "-f", "f32le", "-"], capture_output=True, check=True).stdout, "<f4").copy()
def trim(d):      # 가장 큰 데보다 26dB 작은 데까지 남기고 자름
    w = 220; n = len(d) // w; e = np.sqrt((d[:n * w].reshape(n, w) ** 2).mean(1)); on = np.where(e > e.max() * 0.05)[0]; a = max(0, on[0] * w - 88); z = min(len(d), (on[-1] + 1) * w + 1300)
    d = d[a:z].copy(); i, o = 88, min(1300, len(d) // 4); d[:i] *= np.linspace(0, 1, i); d[-o:] *= np.linspace(1, 0, o); return d
gap = np.zeros(int(0.05 * R)); mark = 0.9 * np.sin(2 * np.pi * 1000 * np.arange(441) / R); out = [np.zeros(4410), mark, gap]; at = 441 + len(gap); MAP = {}      # 맨 앞의 삐 는 자리 맞추기용
for k, ns in L:
    for n in ns:
        if n.lstrip("@") in SKIP: continue
        d = trim(load(n)); d = d / abs(d).max() * 0.8; MAP.setdefault(k, []).append([at, len(d)]); out += [d, gap]; at += len(d) + len(gap)
x = np.concatenate(out + [np.zeros(2205)]).astype("<f4"); f = os.path.join(root, "assets/snd/cry.mp3")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(R), "-ac", "1", "-i", "-", "-c:a", "libmp3lame", "-b:a", "72k", "-map_metadata", "-1", f], input=x.tobytes(), check=True)
j = os.path.join(root, "js/snd/cry.js"); s = open(j, encoding="utf8").read(); s = re.sub(r"(?m)^  var MAP = .*$", "  var MAP = " + "{ " + ", ".join(k + ": " + str(v).replace(" ", "") for k, v in MAP.items()) + " };", s); open(j, "w", encoding="utf8").write(s)
print("길이 %.1f초, %d KB, %d개" % (len(x) / R, os.path.getsize(f) // 1024, sum(map(len, MAP.values()))))
