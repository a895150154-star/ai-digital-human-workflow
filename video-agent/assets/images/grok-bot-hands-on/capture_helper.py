#!/usr/bin/env python3
"""Click / paste / still helper for the local Grok Bot window."""
from __future__ import annotations

import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent
STILLS = ROOT / "stills"
RAW = ROOT / "raw"
STILLS.mkdir(exist_ok=True)
RAW.mkdir(exist_ok=True)
DESK_W, DESK_H = 1710, 1107


def run(args: list[str], check: bool = True) -> subprocess.CompletedProcess:
    return subprocess.run(args, text=True, capture_output=True, check=check)


def activate() -> None:
    run(["osascript", "-e", 'tell application "Grok Bot" to activate'])
    time.sleep(0.25)
    run(
        [
            "osascript",
            "-e",
            'tell application "System Events" to tell process "Grok Bot" to set frontmost to true',
        ]
    )
    time.sleep(0.15)


def bounds() -> tuple[int, int, int, int]:
    activate()
    out = run(
        [
            "osascript",
            "-e",
            'tell application "System Events" to tell process "Grok Bot" to get {position, size} of window 1',
        ]
    ).stdout
    nums = [int(x.strip()) for x in out.replace("{", "").replace("}", "").split(",") if x.strip()]
    return nums[0], nums[1], nums[2], nums[3]


def click_abs(x: int, y: int) -> None:
    activate()
    run(["osascript", "/tmp/grok-click.applescript", str(int(x)), str(int(y))])
    time.sleep(0.2)


def click_rel(rx: float, ry: float) -> tuple[int, int]:
    x, y, w, h = bounds()
    ax, ay = int(x + w * rx), int(y + h * ry)
    click_abs(ax, ay)
    return ax, ay


def paste_text(text: str) -> None:
    subprocess.run(["pbcopy"], input=text.encode("utf-8"), check=True)
    time.sleep(0.1)
    run(
        [
            "osascript",
            "-e",
            'tell application "System Events" to keystroke "v" using command down',
        ]
    )
    time.sleep(0.25)


def press_return() -> None:
    run(["osascript", "-e", "tell application \"System Events\" to key code 36"])
    time.sleep(0.2)


def still(name: str) -> Path:
    activate()
    src = RAW / f"_full_{name}.png"
    dest = STILLS / f"{name}.png"
    run(["screencapture", "-x", str(src)])
    info = run(["sips", "-g", "pixelWidth", "-g", "pixelHeight", str(src)]).stdout
    pw = int([l for l in info.splitlines() if "pixelWidth" in l][0].split()[-1])
    ph = int([l for l in info.splitlines() if "pixelHeight" in l][0].split()[-1])
    x, y, w, h = bounds()
    sx, sy = pw / DESK_W, ph / DESK_H
    cx, cy, cw, ch = int(x * sx), int(y * sy), int(w * sx), int(h * sy)
    run(
        [
            "sips",
            "--cropOffset",
            str(cy),
            str(cx),
            "--cropToHeightWidth",
            str(ch),
            str(cw),
            str(src),
            "--out",
            str(dest),
        ]
    )
    print(f"still {dest} from window {x},{y},{w},{h}")
    return dest


def main() -> None:
    cmd = sys.argv[1]
    if cmd == "bounds":
        print(",".join(map(str, bounds())))
    elif cmd == "click-rel":
        print(click_rel(float(sys.argv[2]), float(sys.argv[3])))
    elif cmd == "paste":
        paste_text(sys.argv[2])
    elif cmd == "return":
        press_return()
    elif cmd == "still":
        still(sys.argv[2])
    elif cmd == "send":
        # click composer, paste, return
        click_rel(0.58, 0.93)
        time.sleep(0.2)
        paste_text(sys.argv[2])
        time.sleep(0.2)
        press_return()
    else:
        raise SystemExit(f"unknown {cmd}")


if __name__ == "__main__":
    main()
