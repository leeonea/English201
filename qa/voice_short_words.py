import importlib.metadata
import tarfile
import tempfile
from pathlib import Path

import numpy as np
import sherpa_onnx

root = Path(__file__).resolve().parents[1]
archive = root / 'voice/vendor/vits-piper-en_US-ljspeech-medium.tar.bz2'
prefix = 'vits-piper-en_US-ljspeech-medium/'
words = ['the', 'of', 'to', 'a', 'in', 'and', 'for', 'on', 'is', 'as']
rates = [0.5, 0.75, 0.9, 1, 1.1, 1.25, 1.5]

with tempfile.TemporaryDirectory() as work:
    model_dir = Path(work) / 'model'
    model_dir.mkdir()
    with tarfile.open(archive, 'r:bz2') as source:
        members = source.getmembers()
        for name in [prefix + 'en_US-ljspeech-medium.onnx', prefix + 'tokens.txt']:
            member = source.getmember(name)
            source.extract(member, model_dir, filter='data')
        for member in members:
            if member.name.startswith(prefix + 'espeak-ng-data/'):
                source.extract(member, model_dir, filter='data')
    model_dir /= prefix.rstrip('/')
    vits = sherpa_onnx.OfflineTtsVitsModelConfig(
        model=str(model_dir / 'en_US-ljspeech-medium.onnx'),
        tokens=str(model_dir / 'tokens.txt'),
        data_dir=str(model_dir / 'espeak-ng-data'),
    )
    model = sherpa_onnx.OfflineTtsModelConfig(vits=vits, num_threads=2, provider='cpu')
    tts = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=model, max_num_sentences=1, silence_scale=0.2))
    print(f'sherpa-onnx {importlib.metadata.version("sherpa-onnx")} · {tts.sample_rate} Hz · {len(words)} 词 × {len(rates)} 档')
    for rate in rates:
        for word in words:
            prompt = {'of': 'Of.', 'the': 'The.', 'is': 'is!'}.get(word, word)
            audio = tts.generate(prompt, sid=0, speed=rate)
            samples = np.asarray(audio.samples, dtype=np.float32)
            raw_peak = float(np.max(np.abs(samples))) if samples.size else 0
            if 0 < raw_peak < 0.16:
                samples = samples * min(3, 0.16 / raw_peak)
            rms = float(np.sqrt(np.mean(samples * samples))) if samples.size else 0
            peak = float(np.max(np.abs(samples))) if samples.size else 0
            assert samples.size and rms > 0.006 and peak > 0.05, (word, rate, samples.size, rms, peak)
            print(f'通过 {word} · {rate:g} 倍 · {len(samples)} 帧 · {len(samples) / audio.sample_rate:.3f} 秒 · 原峰值 {raw_peak:.4f} · RMS {rms:.4f} · 峰值 {peak:.4f}')
