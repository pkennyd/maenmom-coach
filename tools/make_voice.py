# -*- coding: utf-8 -*-
"""음성 조각(tools/voice-segs.json)을 Edge-TTS 신경망 음성으로 만들어 voice/<목소리>/ 에 저장한다.
앞뒤 무음을 자르고 소리 크기를 맞춘 뒤 mp3(24kHz 모노)로 저장하고, 길이를 index.json에 적는다.
  python tools/make_voice.py            # 전체(이미 만든 것은 건너뜀)
  python tools/make_voice.py injoon     # 한 목소리만
필요: pip install edge-tts numpy, ffmpeg"""
import sys, os, json, hashlib, asyncio, subprocess, tempfile
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
CACHE = Path(os.environ.get("MMC_TTS_CACHE", Path.home() / "Documents" / "maenmom-assets" / "tts_cache"))
VOICES = {
    "injoon": ("ko-KR-InJoonNeural", "+4%"),
    "sunhi": ("ko-KR-SunHiNeural", "+0%"),
}
SR = 24000

def fid(text):
    return hashlib.sha1(text.encode("utf-8")).hexdigest()[:12]

async def synth(text, voice, rate, out, sem):
    import edge_tts
    async with sem:
        for attempt in range(5):
            try:
                tmp = out.with_suffix(".part")
                await edge_tts.Communicate(text, voice, rate=rate).save(str(tmp))
                if tmp.stat().st_size < 500: raise RuntimeError("빈 파일")
                tmp.replace(out)
                await asyncio.sleep(float(os.environ.get("MMC_TTS_GAP", "0.3")))
                return True
            except Exception as e:
                await asyncio.sleep(4 * (attempt + 1))
        print("  실패:", text[:40], flush=True)
        return False

def decode(mp3):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(mp3), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True)
    return np.frombuffer(r.stdout, dtype=np.float32).copy()

def process(a):
    """앞뒤 무음 자르기 + 크기 맞추기."""
    if len(a) == 0: return a
    fr = int(SR * 0.01)
    n = len(a) // fr
    rms = np.sqrt(np.mean(a[:n * fr].reshape(n, fr) ** 2, axis=1) + 1e-12)
    db = 20 * np.log10(rms)
    on = np.where(db > max(-48, db.max() - 40))[0]
    if len(on):
        s = max(0, on[0] * fr - int(SR * 0.012)); e = min(len(a), (on[-1] + 1) * fr + int(SR * 0.06))
        a = a[s:e]
    # 말소리 구간의 RMS를 -19 dBFS로, 최대값은 -1.5 dBFS 이하
    n = len(a) // fr
    if n:
        rr = np.sqrt(np.mean(a[:n * fr].reshape(n, fr) ** 2, axis=1))
        sp = rr[rr > rr.max() * 0.1]
        cur = np.sqrt(np.mean(sp ** 2)) if len(sp) else rr.max()
        g = (10 ** (-19 / 20)) / max(cur, 1e-6)
        pk = np.abs(a).max() * g
        if pk > 0.84: g *= 0.84 / pk
        a = a * g
    fade = int(SR * 0.006)
    if len(a) > 2 * fade:
        a[:fade] *= np.linspace(0, 1, fade); a[-fade:] *= np.linspace(1, 0, fade)
    return a.astype(np.float32)

def encode(a, out):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
                    "-c:a", "libmp3lame", "-b:a", "40k", str(out)], input=a.tobytes(), check=True)

def main():
    data = json.loads((ROOT / "tools" / "voice-segs.json").read_text(encoding="utf-8"))
    texts = list(dict.fromkeys(data["segs"] + list(data["long"].keys())))
    only = sys.argv[1:] or list(VOICES)
    for vid in only:
        voice, rate = VOICES[vid]
        cdir = CACHE / vid; cdir.mkdir(parents=True, exist_ok=True)
        odir = ROOT / "voice" / vid; odir.mkdir(parents=True, exist_ok=True)
        todo = [t for t in texts if not (cdir / f"{fid(t)}.mp3").exists()]
        print(f"[{vid}] 합성 {len(todo)}/{len(texts)}", flush=True)
        async def run():
            sem = asyncio.Semaphore(int(os.environ.get("MMC_TTS_CONC", "2")))
            await asyncio.gather(*[synth(t, voice, rate, cdir / f"{fid(t)}.mp3", sem) for t in todo])
        if todo: asyncio.run(run())
        man = {"v": 1, "voice": vid, "c": {}}
        old = {}
        mp = odir / "index.json"
        if mp.exists():
            try: old = json.loads(mp.read_text(encoding="utf-8"))["c"]
            except Exception: old = {}
        made = 0
        for i, t in enumerate(texts):
            k = fid(t); src = cdir / f"{k}.mp3"; out = odir / f"{k}.mp3"
            if not src.exists(): continue
            if out.exists() and t in old:
                man["c"][t] = old[t]; continue
            a = process(decode(src))
            encode(a, out)
            man["c"][t] = [k, round(len(a) / SR, 3)]
            made += 1
            if made % 200 == 0: print(f"  처리 {made}", flush=True)
        # 목록에 없는 옛 파일 정리
        keep = {v[0] for v in man["c"].values()}
        for f in odir.glob("*.mp3"):
            if f.stem not in keep: f.unlink()
        mp.write_text(json.dumps(man, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        size = sum(f.stat().st_size for f in odir.glob("*.mp3"))
        print(f"[{vid}] 완료: {len(man['c'])}개, {size / 1e6:.1f}MB (새로 {made})", flush=True)

if __name__ == "__main__":
    main()
