"""Giọng đọc VieNeu-TTS (miễn phí, chạy trên máy, có ngữ điệu) kèm mốc từng từ – motion-build.mjs gọi khi voice.engine = "vieneu".

Cài 1 lần: python3 -m venv ~/.venvs/vieneu && ~/.venvs/vieneu/bin/pip install vieneu   (lần chạy đầu tự tải mô hình)
Dùng: ~/.venvs/vieneu/bin/python scripts/extras/tts_vieneu.py <lines.json> <thư mục ra> [giọng]
lines.json: [{"id": "s01", "text": "câu nói", "voice"?}, ...]   giọng = tên preset (vd "Hải Đăng")
Ra: <id>.mp3 và <id>.words.json ([{"text", "start", "end"}], giây) – cùng định dạng với tts.py.

VieNeu không trả mốc từng từ: tìm chỗ ngừng trong âm thanh, khớp với dấu câu (mỗi cụm giữa 2 dấu câu = 1 đoạn nói),
trong mỗi đoạn chia thời gian theo độ dài chữ của từng từ.
"""
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from vieneu import Vieneu

lines = json.loads(Path(sys.argv[1]).read_text("utf8"))
out = Path(sys.argv[2])
default_voice = sys.argv[3] if len(sys.argv) > 3 else "Hải Đăng"
# Thấp hơn mặc định (0.8) để đọc đúng chữ ổn định hơn; cao hơn thì nhiều ngữ điệu nhưng dễ đọc sai.
TEMPERATURE = float(sys.argv[4]) if len(sys.argv) > 4 else 0.5
out.mkdir(parents=True, exist_ok=True)

tts = Vieneu()
SR = tts.sample_rate
voices = {name: tts.get_preset_voice(name) for _, name in tts.list_preset_voices()}
SAY = {k.lower(): v for k, v in json.loads((Path(__file__).with_name("vieneu_say.json")).read_text("utf8")).items() if k != "_"}


def say(text):
    """Lời đọc cho VieNeu: thay từ tiếng Anh/viết tắt bằng phiên âm (giữ dấu câu để ngắt nghỉ y nguyên)."""
    def one(m):
        w = m.group(0)
        return SAY.get(w.lower(), w)
    return re.sub(r"[A-Za-z][A-Za-z0-9-]*", one, text)


def speech_runs(wav, sr, min_gap=0.12):
    """Đoạn có tiếng [(đầu, cuối)] (giây): khung 10 ms, ngưỡng theo mức to của câu."""
    hop = int(sr * 0.01)
    n = len(wav) // hop
    rms = np.sqrt(np.mean(wav[: n * hop].reshape(n, hop) ** 2, axis=1) + 1e-12)
    loud = rms > max(np.percentile(rms, 95) * 0.06, 1e-4)
    runs, start, quiet = [], None, 0
    for i, on in enumerate(loud):
        if on:
            if start is None:
                start = i
            quiet = 0
        elif start is not None:
            quiet += 1
            if quiet * 0.01 >= min_gap:
                runs.append([start * 0.01, (i - quiet + 1) * 0.01])
                start, quiet = None, 0
    if start is not None:
        runs.append([start * 0.01, (n - quiet) * 0.01])
    return runs


def phrases(text):
    """Cụm từ giữa các dấu câu: [[từ, ...], ...] (từ giữ dấu câu như trong câu)."""
    groups, cur = [], []
    for tok in text.split():
        cur.append(tok)
        if re.search(r"[,.!?;:…]$", tok):
            groups.append(cur)
            cur = []
    if cur:
        groups.append(cur)
    return groups


def merge_runs(runs, k):
    """Gộp các đoạn có tiếng (ghép khoảng lặng ngắn nhất trước) cho tới khi còn k đoạn."""
    runs = [r[:] for r in runs]
    while len(runs) > k:
        gaps = [runs[i + 1][0] - runs[i][1] for i in range(len(runs) - 1)]
        i = int(np.argmin(gaps))
        runs[i][1] = runs[i + 1][1]
        del runs[i + 1]
    return runs


def weight(word):
    return max(1, len(re.sub(r"[^\w]", "", word)))


def time_words(text, wav, sr):
    groups = phrases(text)
    runs = speech_runs(wav, sr)
    if not runs:
        raise SystemExit("không nghe thấy tiếng")
    if len(runs) >= len(groups):
        spans = merge_runs(runs, len(groups))
    else:  # ít chỗ ngừng hơn dấu câu: chia cả câu theo độ dài
        spans = [[runs[0][0], runs[-1][1]]]
        groups = [[w for g in groups for w in g]]
    words = []
    for (a, b), g in zip(spans, groups):
        total = sum(weight(w) for w in g)
        t = a
        for w in g:
            d = (b - a) * weight(w) / total
            words.append({"text": re.sub(r"[,.!?;:…]+$", "", w), "start": round(t, 3), "end": round(t + d, 3)})
            t += d
    return words


for item in lines:
    name = item.get("voice") or default_voice
    if name not in voices:
        raise SystemExit(f"Không có giọng '{name}'. Có: {', '.join(voices)}")
    wav = tts.infer(say(item["text"]), voice=voices[name], temperature=item.get("temperature", TEMPERATURE))  # giữ watermark AI mặc định của VieNeu
    wav = np.asarray(wav, dtype=np.float32)
    wav = wav / max(1e-6, float(np.abs(wav).max())) * 0.89
    tmp = out / f"{item['id']}.wav"
    sf.write(tmp, wav, SR)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(tmp), "-ac", "1", "-ar", "48000", "-b:a", "192k", str(out / f"{item['id']}.mp3")], check=True)
    tmp.unlink()
    (out / f"{item['id']}.words.json").write_text(json.dumps(time_words(item["text"], wav, SR), ensure_ascii=False), "utf8")
    print(f"  giọng {item['id']} xong ({name})")
