#!/usr/bin/env python3
"""Replace held mouth poses during known silent intervals with a tracked neutral mouth.

The source video and audio are never overwritten. The script uses MediaPipe face
landmarks to align only a small, feathered mouth patch from an authorized neutral
reference image. Video is re-encoded to H.264; the original audio stream is copied
bit-for-bit into the derived output.
"""

from __future__ import annotations

import argparse
import json
import math
import os
from pathlib import Path
import subprocess
import sys

import cv2
import mediapipe as mp
import numpy as np


ANCHOR_INDICES = [
    10, 152, 234, 454, 168, 1, 4,
    33, 133, 159, 145,
    263, 362, 386, 374,
]

MOUTH_INDICES = [
    61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291,
    375, 321, 405, 314, 17, 84, 181, 91, 146,
    78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308,
    324, 318, 402, 317, 14, 87, 178, 88, 95,
]


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--neutral-image", required=True, type=Path)
    parser.add_argument("--intervals", required=True, type=Path)
    parser.add_argument("--model", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--fade", type=float, default=0.10)
    parser.add_argument("--mask-width", type=float, default=1.35)
    parser.add_argument("--mask-height", type=float, default=1.90)
    parser.add_argument("--inner-width", type=float, default=1.16)
    parser.add_argument("--inner-height", type=float, default=1.62)
    parser.add_argument("--inner-strength", type=float, default=0.86)
    parser.add_argument("--crf", type=int, default=18)
    return parser.parse_args()


def require_file(path: Path, label: str) -> None:
    if not path.is_file():
        raise FileNotFoundError(f"{label} not found: {path}")


def load_intervals(path: Path) -> list[tuple[float, float]]:
    payload = json.loads(path.read_text(encoding="utf-8"))
    raw = payload.get("intervals", payload)
    intervals: list[tuple[float, float]] = []
    for item in raw:
        if isinstance(item, dict):
            start, end = float(item["start"]), float(item["end"])
        else:
            start, end = float(item[0]), float(item[1])
        if start < 0 or end <= start:
            raise ValueError(f"invalid interval: {item}")
        intervals.append((start, end))
    return sorted(intervals)


def detect_landmarks(detector: object, bgr: np.ndarray) -> np.ndarray | None:
    rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
    result = detector.process(rgb)
    if not result.multi_face_landmarks:
        return None
    h, w = bgr.shape[:2]
    return np.array(
        [(p.x * w, p.y * h) for p in result.multi_face_landmarks[0].landmark],
        dtype=np.float32,
    )


def ellipse_mask(shape: tuple[int, int, int], landmarks: np.ndarray, width_scale: float, height_scale: float) -> np.ndarray:
    points = landmarks[MOUTH_INDICES]
    center = np.mean(points, axis=0)
    mouth_w = max(float(np.ptp(points[:, 0])), 8.0)
    mouth_h = max(float(np.ptp(points[:, 1])), 5.0)
    mask = np.zeros(shape[:2], dtype=np.uint8)
    axes = (
        max(4, int(round(mouth_w * width_scale * 0.5))),
        max(4, int(round(mouth_h * height_scale * 0.5))),
    )
    cv2.ellipse(mask, tuple(np.round(center).astype(int)), axes, 0, 0, 360, 255, -1, cv2.LINE_AA)
    return mask


def interval_strength(t: float, start: float, end: float, fade: float) -> float:
    left = 1.0 if start <= 1e-6 else min(1.0, max(0.0, (t - start) / max(fade, 1e-3)))
    right = 1.0 if end - start <= fade else min(1.0, max(0.0, (end - t) / max(fade, 1e-3)))
    return min(left, right)


def color_match_patch(source: np.ndarray, target: np.ndarray, ring_mask: np.ndarray) -> np.ndarray:
    """Match the reference skin tone to the target without flattening lip detail."""
    sample = ring_mask > 96
    if int(np.count_nonzero(sample)) < 24:
        return source
    source_lab = cv2.cvtColor(source, cv2.COLOR_BGR2LAB).astype(np.float32)
    target_lab = cv2.cvtColor(target, cv2.COLOR_BGR2LAB).astype(np.float32)
    corrected = source_lab.copy()
    for channel in range(3):
        source_values = source_lab[:, :, channel][sample]
        target_values = target_lab[:, :, channel][sample]
        source_mean = float(np.mean(source_values))
        target_mean = float(np.mean(target_values))
        source_std = max(float(np.std(source_values)), 3.0)
        target_std = max(float(np.std(target_values)), 3.0)
        scale = min(1.35, max(0.74, target_std / source_std))
        corrected[:, :, channel] = (source_lab[:, :, channel] - source_mean) * scale + target_mean
    corrected = np.clip(corrected, 0, 255).astype(np.uint8)
    return cv2.cvtColor(corrected, cv2.COLOR_LAB2BGR)


def active_interval(t: float, intervals: list[tuple[float, float]]) -> tuple[float, float] | None:
    for start, end in intervals:
        if start <= t < end:
            return start, end
        if start > t:
            break
    return None


def main() -> int:
    args = parse_args()
    for path, label in [
        (args.input, "input video"),
        (args.neutral_image, "neutral image"),
        (args.intervals, "interval file"),
        (args.model, "face landmark model"),
    ]:
        require_file(path, label)
    if args.output.resolve() == args.input.resolve():
        raise ValueError("output must not overwrite input")

    intervals = load_intervals(args.intervals)
    neutral = cv2.imread(str(args.neutral_image), cv2.IMREAD_COLOR)
    if neutral is None:
        raise RuntimeError(f"cannot decode neutral image: {args.neutral_image}")

    cap = cv2.VideoCapture(str(args.input))
    if not cap.isOpened():
        raise RuntimeError(f"cannot open video: {args.input}")
    fps = float(cap.get(cv2.CAP_PROP_FPS))
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    if fps <= 0 or width <= 0 or height <= 0:
        raise RuntimeError("invalid video metadata")

    neutral = cv2.resize(neutral, (width, height), interpolation=cv2.INTER_LANCZOS4)
    with mp.solutions.face_mesh.FaceMesh(
        static_image_mode=True,
        max_num_faces=1,
        refine_landmarks=True,
        min_detection_confidence=0.45,
    ) as image_detector:
        neutral_landmarks = detect_landmarks(image_detector, neutral)
    if neutral_landmarks is None:
        raise RuntimeError("no face detected in neutral image")
    source_mask = ellipse_mask(neutral.shape, neutral_landmarks, args.mask_width, args.mask_height)
    source_inner_mask = ellipse_mask(neutral.shape, neutral_landmarks, args.inner_width, args.inner_height)

    args.output.parent.mkdir(parents=True, exist_ok=True)
    temp_video = args.output.with_suffix(".video-only.mp4")
    encode_command = [
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
        "-f", "rawvideo", "-pix_fmt", "bgr24",
        "-s", f"{width}x{height}", "-r", f"{fps:.8f}", "-i", "-",
        "-an", "-c:v", "libx264", "-crf", str(args.crf),
        "-preset", "medium", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
        str(temp_video),
    ]
    encoder = subprocess.Popen(encode_command, stdin=subprocess.PIPE)
    if encoder.stdin is None:
        raise RuntimeError("failed to open ffmpeg input pipe")

    processed = 0
    detection_failures = 0
    last_affine: np.ndarray | None = None
    last_interval: tuple[float, float] | None = None
    try:
        with mp.solutions.face_mesh.FaceMesh(
            static_image_mode=False,
            max_num_faces=1,
            refine_landmarks=True,
            min_detection_confidence=0.45,
            min_tracking_confidence=0.45,
        ) as video_detector:
            frame_index = 0
            while True:
                ok, frame = cap.read()
                if not ok:
                    break
                t = frame_index / fps
                interval = active_interval(t, intervals)
                output_frame = frame
                if interval is not None:
                    target_landmarks = detect_landmarks(video_detector, frame)
                    affine: np.ndarray | None = None
                    if target_landmarks is not None:
                        affine, _ = cv2.estimateAffinePartial2D(
                            neutral_landmarks[ANCHOR_INDICES],
                            target_landmarks[ANCHOR_INDICES],
                            method=cv2.LMEDS,
                        )
                        if affine is not None:
                            last_affine = affine
                            last_interval = interval
                    elif last_interval == interval:
                        affine = last_affine
                        detection_failures += 1

                    if affine is not None:
                        warped = cv2.warpAffine(
                            neutral,
                            affine,
                            (width, height),
                            flags=cv2.INTER_LANCZOS4,
                            borderMode=cv2.BORDER_REFLECT_101,
                        )
                        mask = cv2.warpAffine(
                            source_mask,
                            affine,
                            (width, height),
                            flags=cv2.INTER_LINEAR,
                            borderMode=cv2.BORDER_CONSTANT,
                            borderValue=0,
                        )
                        inner_mask = cv2.warpAffine(
                            source_inner_mask,
                            affine,
                            (width, height),
                            flags=cv2.INTER_LINEAR,
                            borderMode=cv2.BORDER_CONSTANT,
                            borderValue=0,
                        )
                        ring_mask = cv2.subtract(mask, inner_mask)
                        corrected = color_match_patch(warped, frame, ring_mask)
                        binary_mask = np.where(mask > 96, 255, 0).astype(np.uint8)
                        moments = cv2.moments(binary_mask)
                        if moments["m00"] > 0:
                            clone_center = (
                                int(round(moments["m10"] / moments["m00"])),
                                int(round(moments["m01"] / moments["m00"])),
                            )
                            cloned = cv2.seamlessClone(
                                corrected,
                                frame,
                                binary_mask,
                                clone_center,
                                cv2.NORMAL_CLONE,
                            )
                        else:
                            cloned = frame
                        blur_radius = max(5, int(round(width * 0.006)) | 1)
                        outer_alpha = cv2.GaussianBlur(mask, (blur_radius, blur_radius), 0).astype(np.float32) / 255.0
                        inner_blur = max(3, int(round(width * 0.0035)) | 1)
                        inner_alpha = cv2.GaussianBlur(inner_mask, (inner_blur, inner_blur), 0).astype(np.float32) / 255.0
                        strength = interval_strength(t, interval[0], interval[1], args.fade)
                        outer_alpha = (outer_alpha * strength)[:, :, None]
                        base = np.clip(
                            cloned.astype(np.float32) * outer_alpha + frame.astype(np.float32) * (1.0 - outer_alpha),
                            0,
                            255,
                        )
                        inner_alpha = (inner_alpha * strength * args.inner_strength)[:, :, None]
                        output_frame = np.clip(
                            corrected.astype(np.float32) * inner_alpha + base * (1.0 - inner_alpha),
                            0,
                            255,
                        ).astype(np.uint8)
                        processed += 1
                encoder.stdin.write(output_frame.tobytes())
                frame_index += 1
    finally:
        cap.release()
        encoder.stdin.close()
    return_code = encoder.wait()
    if return_code != 0:
        raise RuntimeError(f"ffmpeg video encoder failed with exit code {return_code}")

    mux_command = [
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
        "-i", str(temp_video), "-i", str(args.input),
        "-map", "0:v:0", "-map", "1:a:0?",
        "-c:v", "copy", "-c:a", "copy", "-movflags", "+faststart",
        str(args.output),
    ]
    subprocess.run(mux_command, check=True)
    temp_video.unlink(missing_ok=True)

    print(json.dumps({
        "input": str(args.input),
        "output": str(args.output),
        "fps": fps,
        "frames": frame_count,
        "intervals": len(intervals),
        "processedFrames": processed,
        "landmarkFallbackFrames": detection_failures,
    }, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as exc:
        print(f"repair failed: {exc}", file=sys.stderr)
        raise
