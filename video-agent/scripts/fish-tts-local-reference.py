#!/usr/bin/env python3

import json
import os
import pathlib
import sys
import urllib.error
import urllib.request

from pip._vendor import msgpack


def parse_env(path: pathlib.Path) -> dict[str, str]:
    values: dict[str, str] = {}
    if not path.exists():
        return values
    for raw_line in path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        values[key.strip()] = value.strip().strip('"').strip("'")
    return values


if len(sys.argv) != 4:
    raise SystemExit(
        "Usage: fish-tts-local-reference.py <request.json> <output.wav> <reference.json>"
    )

root = pathlib.Path.cwd()
request_path = (root / sys.argv[1]).resolve()
output_path = (root / sys.argv[2]).resolve()
reference_path = (root / sys.argv[3]).resolve()

env = {**parse_env(root / ".env"), **os.environ}
api_key = env.get("FISH_API_KEY")
if not api_key:
    raise RuntimeError("FISH_API_KEY is missing from the local environment")

source = json.loads(request_path.read_text(encoding="utf-8"))
reference = json.loads(reference_path.read_text(encoding="utf-8"))
reference_audio_path = (root / reference["audioPath"]).resolve()

payload = {
    "text": source["text"],
    "references": [
        {
            "audio": reference_audio_path.read_bytes(),
            "text": reference["text"],
        }
    ],
    "temperature": source.get("temperature", 0.82),
    "top_p": source.get("top_p", 0.78),
    "prosody": source.get(
        "prosody",
        {"speed": 1.0, "volume": 0, "normalize_loudness": True},
    ),
    "chunk_length": source.get("chunk_length", 180),
    "normalize": source.get("normalize", True),
    "format": source.get("format", "wav"),
    "sample_rate": source.get("sample_rate", 44100),
    "latency": source.get("latency", "normal"),
    "max_new_tokens": source.get("max_new_tokens", 2048),
    "repetition_penalty": source.get("repetition_penalty", 1.18),
    "min_chunk_length": source.get("min_chunk_length", 40),
    "condition_on_previous_chunks": source.get("condition_on_previous_chunks", True),
    "early_stop_threshold": source.get("early_stop_threshold", 1),
}

request = urllib.request.Request(
    "https://api.fish.audio/v1/tts",
    data=msgpack.packb(payload, use_bin_type=True),
    headers={
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/msgpack",
        "model": env.get("FISH_MODEL", ""),
    },
    method="POST",
)

try:
    with urllib.request.urlopen(request, timeout=120) as response:
        audio = response.read()
except urllib.error.HTTPError as error:
    message = error.read().decode("utf-8", errors="replace")[:800]
    raise RuntimeError(f"Fish Audio TTS failed with HTTP {error.code}: {message}") from error

output_path.parent.mkdir(parents=True, exist_ok=True)
output_path.write_bytes(audio)
print(
    f"Fish Audio TTS succeeded: model={env.get('FISH_MODEL', '')}, "
    f"output={output_path.relative_to(root)}"
)
