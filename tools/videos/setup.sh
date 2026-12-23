#!/bin/bash
# source tools/videos/setup.sh <empty work folder>   (outside the repo)
export VW="$(mkdir -p "$1" && cd "$1" && pwd)"; mkdir -p "$VW/tts"; H="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
[ -x "$VW/tts/venv/bin/python" ] || { python3 -m venv "$VW/tts/venv" && "$VW/tts/venv/bin/pip" -q install kokoro-onnx==0.6.1 soundfile; }
for f in kokoro-v1.0.int8.onnx voices-v1.0.bin; do [ -s "$VW/tts/$f" ] || curl -sfL -o "$VW/tts/$f" "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f"; done
cp "$H/vo.py" "$VW/tts/"; python3 "$H/makesite.py"; ls -la "$VW/tts" | grep -c 'onnx\|bin$'
