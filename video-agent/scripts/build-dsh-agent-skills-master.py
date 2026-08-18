#!/usr/bin/env python3
"""Build the unified Fish master for 2026-08-17_dsh-agent-skills_v1.

Measures true speech bounds per segment (RMS threshold), trims to
speechStart-0.12s .. speechEnd+0.38s (0.60s tail for the signoff),
concatenates, and reports per-segment offsets in master time.
"""
import json
import math
import os
import struct
import subprocess
import wave

ROOT = os.getcwd()
SEG_DIR = "assets/audio/dsh-agent-skills/fish-api-free"
RUN_DIR = "logs/runs/2026-08-17_dsh-agent-skills_v1"
SEGMENTS = [f"{i:02d}" for i in range(1, 16)]
WINDOW_S = 0.02
THRESH_DBFS = -42.0
HEAD_PAD = 0.12
TAIL_PAD = 0.38
FINAL_TAIL_PAD = 0.60


def rms_bounds(path):
    with wave.open(path, "rb") as w:
        rate, nchan, width = w.getframerate(), w.getnchannels(), w.getsampwidth()
        frames = w.readframes(w.getnframes())
    assert width == 2, f"expected 16-bit wav, got {width * 8}-bit"
    step = int(rate * WINDOW_S)
    total = len(frames) // (2 * nchan)
    samples = struct.unpack(f"<{total * nchan}h", frames)
    if nchan > 1:
        samples = samples[::nchan]
    first = last = None
    for i in range(0, total, step):
        chunk = samples[i:i + step]
        if not chunk:
            continue
        rms = math.sqrt(sum(s * s for s in chunk) / len(chunk))
        db = -120.0 if rms < 1 else 20 * math.log10(rms / 32768.0)
        if db > THRESH_DBFS:
            if first is None:
                first = i / rate
            last = (i + len(chunk)) / rate
    return first or 0.0, last or (total / rate), total / rate


def main():
    tmp_dir = os.path.join(SEG_DIR, "trimmed")
    os.makedirs(tmp_dir, exist_ok=True)
    offsets = []
    cursor = 0.0
    concat_lines = []
    for idx, nn in enumerate(SEGMENTS):
        src = os.path.join(SEG_DIR, f"segment-{nn}.wav")
        speech_start, speech_end, file_dur = rms_bounds(src)
        start = max(0.0, speech_start - HEAD_PAD)
        tail = FINAL_TAIL_PAD if nn == SEGMENTS[-1] else TAIL_PAD
        end = min(file_dur, speech_end + tail)
        out = os.path.join(tmp_dir, f"segment-{nn}-trim.wav")
        subprocess.run([
            "ffmpeg", "-y", "-v", "error", "-i", src,
            "-ss", f"{start:.6f}", "-to", f"{end:.6f}", "-c", "copy", out,
        ], check=True)
        probe = subprocess.run([
            "ffprobe", "-v", "error", "-show_entries", "format=duration",
            "-of", "csv=p=0", out,
        ], capture_output=True, text=True, check=True)
        dur = float(probe.stdout.strip())
        offsets.append({
            "segment": int(nn),
            "sourceFile": f"segment-{nn}.wav",
            "sourceSpeechStart": round(speech_start, 6),
            "sourceSpeechEnd": round(speech_end, 6),
            "trimStart": round(start, 6),
            "trimEnd": round(end, 6),
            "masterStart": round(cursor, 6),
            "masterEnd": round(cursor + dur, 6),
            "masterSpeechStart": round(cursor + (speech_start - start), 6),
            "masterSpeechEnd": round(cursor + (speech_end - start), 6),
            "durationSeconds": round(dur, 6),
        })
        cursor += dur
        concat_lines.append(f"file 'trimmed/segment-{nn}-trim.wav'")
    concat_path = os.path.join(SEG_DIR, "concat.txt")
    with open(concat_path, "w") as f:
        f.write("\n".join(concat_lines) + "\n")
    raw = os.path.join(SEG_DIR, "narration-fish-raw.wav")
    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0",
        "-i", concat_path, "-c", "copy", raw,
    ], check=True)
    final = os.path.join(SEG_DIR, "narration-fish-final.wav")
    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", raw,
        "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
        "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", final,
    ], check=True)
    probe = subprocess.run([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "csv=p=0", final,
    ], capture_output=True, text=True, check=True)
    final_dur = float(probe.stdout.strip())
    ratio = final_dur / cursor
    report = {
        "runId": "2026-08-17_dsh-agent-skills_v1",
        "rawDurationSeconds": round(cursor, 6),
        "finalDurationSeconds": round(final_dur, 6),
        "resampleRatio": round(ratio, 8),
        "segments": offsets,
    }
    out_path = os.path.join(RUN_DIR, "master-offsets.json")
    with open(out_path, "w") as f:
        json.dump(report, f, ensure_ascii=False, indent=2)
    print(json.dumps({
        "raw": round(cursor, 3),
        "final": round(final_dur, 3),
        "segments": len(offsets),
    }))


if __name__ == "__main__":
    main()
