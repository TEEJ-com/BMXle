import sys, json, soundfile as sf
from kokoro_onnx import Kokoro
k = Kokoro("kokoro-v1.0.int8.onnx", "voices-v1.0.bin")
lines = json.load(open(sys.argv[1])); voice = sys.argv[2]; out = {}
for key, text in lines.items():
    a, sr = k.create(text, voice=voice, speed=1.08, lang="en-us")
    sf.write(f"vo_{key}.wav", a, sr); out[key] = round(len(a) / sr, 2)
print(json.dumps(out))
