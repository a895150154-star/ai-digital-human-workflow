"""Report near-static stretches in a rendered video.

Usage: python3 motion_check.py <video.mp4> [freeze_dur=0.8] [noise=0.003] [--strict]

Static shots are legal in video-agent when they are intentional and readable, so the
default mode is diagnostic. Add --strict only when visual-direction.json explicitly
requires continuous motion for the reviewed interval.
"""
import re
import subprocess
import sys

video = sys.argv[1]
strict = "--strict" in sys.argv[2:]
positional = [arg for arg in sys.argv[2:] if arg != "--strict"]
dur = positional[0] if positional else "0.8"
noise = positional[1] if len(positional) > 1 else "0.003"

proc = subprocess.run(
    ["ffmpeg", "-hide_banner", "-i", video, "-vf", f"freezedetect=n={noise}:d={dur}", "-an", "-f", "null", "-"],
    capture_output=True,
    text=True,
)
log = proc.stderr
starts = re.findall(r"freeze_start: ([\d.]+)", log)
ends = re.findall(r"freeze_end: ([\d.]+)", log)

if not starts:
    print(f"PASS: no static stretch >= {dur}s (noise={noise})")
    sys.exit(0)

label = "FAIL" if strict else "REPORT"
print(f"{label}: {len(starts)} static stretch(es) >= {dur}s — review against visual-direction.json:")
for i, s in enumerate(starts):
    e = ends[i] if i < len(ends) else "(video end)"
    print(f"  - {float(s):7.2f}s -> {e}s")
sys.exit(1 if strict else 0)
