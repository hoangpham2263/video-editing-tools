"""Giọng đọc tiếng Việt (Edge TTS, miễn phí) kèm mốc thời gian từng từ – motion-build.mjs gọi.

Dùng: python3 scripts/extras/tts.py <lines.json> <thư mục ra> [giọng] [tốc độ]
lines.json: [{"id": "s01", "text": "câu nói", "voice"?, "rate"?, "pitch"?}, ...] (mỗi câu được có giọng/tốc độ/cao độ riêng)
Ra: <id>.mp3 và <id>.words.json ([{"text", "start", "end"}], giây).
"""
import asyncio
import json
import sys
from pathlib import Path

import edge_tts

lines = json.loads(Path(sys.argv[1]).read_text("utf8"))
out = Path(sys.argv[2])
voice = sys.argv[3] if len(sys.argv) > 3 else "vi-VN-NamMinhNeural"
rate = sys.argv[4] if len(sys.argv) > 4 else "+8%"
out.mkdir(parents=True, exist_ok=True)


async def one(item):
    for attempt in range(6):
        try:
            comm = edge_tts.Communicate(item["text"], item.get("voice") or voice, rate=item.get("rate") or rate, pitch=item.get("pitch") or "+0Hz", boundary="WordBoundary")
            audio, words = bytearray(), []
            async for chunk in comm.stream():
                if chunk["type"] == "audio":
                    audio.extend(chunk["data"])
                elif chunk["type"] == "WordBoundary":
                    s = chunk["offset"] / 1e7
                    words.append({"text": chunk["text"], "start": round(s, 3), "end": round(s + chunk["duration"] / 1e7, 3)})
            if not audio or not words:
                raise RuntimeError("empty audio or no word timings")
            (out / f"{item['id']}.mp3").write_bytes(bytes(audio))
            (out / f"{item['id']}.words.json").write_text(json.dumps(words, ensure_ascii=False), "utf8")
            return
        except Exception as e:  # noqa: BLE001 - mạng chập chờn: thử lại
            if attempt == 5:
                raise SystemExit(f"TTS lỗi ở {item['id']}: {e}")
            await asyncio.sleep(3 * (attempt + 1))


async def main():
    for item in lines:
        await one(item)
        await asyncio.sleep(0.6)  # giãn cách: dịch vụ hay từ chối khi gọi dồn
        print(f"  giọng {item['id']} xong")


asyncio.run(main())
