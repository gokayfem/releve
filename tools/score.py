"""An original miniature for felt piano, tuned metal and strings."""

import numpy as np
from scipy import signal
from scipy.io.wavfile import write

rng = np.random.default_rng(894)
sr = 48000
N = 20 * sr
out = np.zeros((N, 2))


def add(t, x, p):
    i = round(sr * t)
    L = min(len(x), N - i)
    if L > 0:
        out[i : i + L] += x[:L, None] * np.sqrt([1 - p, p])


def hz(k):
    return 440 * 2 ** ((k - 69) / 12)


def note(t, k, vel=1, pan=0.45):
    x = np.arange(sr * 6) / sr
    f = hz(k)
    a = np.zeros_like(x)
    for n, g in enumerate([1, 0.47, 0.19, 0.095, 0.057, 0.036, 0.017, 0.014], 1):
        phase = 2 * np.pi * n * f * (1 + 0.000055 * n * n) * x
        a += (
            g
            * (np.sin(phase) + 0.44 * np.sin(phase * 1.00091 + 0.16))
            * np.exp(-x * (0.64 + 0.44 * n + 0.001 * f))
        )
    a *= 1 - np.exp(-x * 260)
    a += (
        0.073
        * signal.sosfilt(
            signal.butter(2, 1910, fs=sr, output="sos"), rng.normal(size=len(x))
        )
        * np.exp(-x * 56)
    )
    add(t, a * vel, pan)


def bow(t, k, length, amp, pan):
    x = np.arange(int(length * sr)) / sr
    z = x / length
    f = hz(k)
    env = np.sin(np.pi * z) ** 1.14
    w = 2 * np.pi * f * x + 0.12 * np.sin(x * 31 + pan) + 0.18 * np.sin(7 * x + 0.6)
    y = np.zeros(len(x))
    for n in range(1, 9):
        y += np.sin(n * w + 0.5 * n) * n**-1.47
    add(t, amp * env * y, pan)


# Three beats per measure. The first beat lands on each material change.
bars = [
    (38, [57, 62, 65, 69], [76, 77, 81]),
    (34, [53, 58, 62, 65], [77, None, 74]),
    (41, [53, 57, 60, 65], [72, 69, 72]),
    (36, [52, 55, 60, 62], [76, None, 74]),
    (31, [53, 55, 58, 62], [70, 74, 77]),
    (38, [53, 57, 62, 65], [81, 77, 76]),
    (34, [53, 58, 62, 65], [74, 72, 69]),
    (36, [52, 55, 60, 64], [67, 72, 76]),
    (33, [52, 57, 61, 64], [73, 76, 79]),
    (38, [53, 57, 62, 65], [74, None, None]),
]
for bar, (bass, chord, melody) in enumerate(bars):
    start = bar * 2.0
    for drift, pan in [(-0.063, 0.24), (0.048, 0.76)]:
        bow(max(0.0, start - 0.58), bass + drift, 3.39, 0.28, pan)
        for k, voice in enumerate(chord):
            bow(max(0.0, start - 0.53) + 0.039 * k, voice + drift, 3.27, 0.062, 1 - pan)
    note(start, bass + 12, 0.37, 0.39)
    for j, k in enumerate(melody):
        if k is not None:
            note(start + 0.021 + j * 2 / 3, k, [0.47, 0.27, 0.25][j], 0.56)
        if bar < 9:
            note(
                start + 0.335 + j * 2 / 3,
                chord[j],
                0.134 + 0.031 * (j == 1),
                0.31 + j * 0.165,
            )
note(18.17, 81, 0.143, 0.72)
note(18.29, 86, 0.084, 0.79)
for c in range(2):
    x = np.arange(int(4.1 * sr)) / sr
    ir = rng.normal(size=len(x)) * np.exp(-x * 1.75) * (1 - np.exp(-x * 12))
    ir = signal.sosfilt(signal.butter(2, 5800, fs=sr, output="sos"), ir)
    ir *= 0.53 / np.sqrt(np.dot(ir, ir))
    out[:, c] += signal.fftconvolve(out[:, c], ir)[:N]
out *= np.minimum(1, (N - 1 - np.arange(N))[:, None] / (1.25 * sr))
out = np.tanh(out * 0.53)
write("cache/score.wav", sr, (out * 29000).astype("int16"))
