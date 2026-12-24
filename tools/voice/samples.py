"""지점장 보고를 한국어 TTS(Supertonic 3)로 읽힌 뒤 뭉갠 견본 만들기. 사용자 맥에서 한 번 돌려요
준비: 새 폴더에서  python3 -m venv .venv && .venv/bin/pip install supertonic==1.3.1 numpy   (처음 돌릴 때 모델 400MB 를 허깅페이스에서 받아요)
쓰기: .venv/bin/python samples.py 나올폴더
조건: 모델 BigScience Open RAIL-M(2022-08-18). 만든 소리에는 권리를 주장하지 않아요(6조). 다만 기계로 만든 목소리라고 밝혀야 해서(첨부 A의 e) 게임 설정에 한 줄 적어야 해요
기본 목소리만 쓰고, 녹음을 넣어 목소리를 본뜨는 기능(Voice Builder)은 쓰지 않아요"""
import os, sys
import numpy as np
from supertonic import TTS
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import mash as M
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
TEXT = ["주인님, 십이일차 보고드려요. 손님 스물세 명이 드시고 가셨고, 육백사십 크레딧 벌었어요!", "오늘 막힌 곳은 기다림이에요. 세 명이 음식을 기다리다 화가 나서 그냥 가셨어요.", "손님이 몰릴 때 같이 만들어 주시면 훨씬 빨라져요."]
PLAN = [("1", "F1", 1), ("2", "F1", 2), ("3", "F1", 3), ("4", "F1", 4), ("5", "F3", 3), ("6", "F5", 3)]      # 번호, 목소리, 단계
tts = TTS(auto_download=True); raw = {}
for v in sorted({p[1] for p in PLAN}):
    st = tts.get_voice_style(voice_name=v); raw[v] = []
    for i, t in enumerate(TEXT):
        w, _ = tts.synthesize(t, voice_style=st, total_steps=10, speed=1.05, lang="ko"); raw[v].append(np.asarray(w, dtype=float).reshape(-1)); M.write(f"{OUT}/raw_{v}_{i + 1}.wav", raw[v][-1], tts.sample_rate)
gap = np.zeros(int(tts.sample_rate * 0.35))
for n, v, lv in PLAN: M.write(f"{OUT}/voice_{n}_{v}_level{lv}.wav", np.concatenate([x for i, d in enumerate(raw[v]) for x in (M.mash(d, tts.sample_rate, lv, i + 1), gap)]), tts.sample_rate)
print("다 됐어요:", sorted(os.listdir(OUT)))
