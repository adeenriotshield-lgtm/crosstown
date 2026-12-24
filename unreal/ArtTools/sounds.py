"""Makes every sound from scratch. python sounds.py  writes Art/Sounds/S_*.wav (44.1 kHz, mono)."""
import os, wave
import numpy as np
R = 44100; OUT = os.path.dirname(os.path.abspath(__file__)) + '/../Art/Sounds'; rng = np.random.default_rng(4)
t = lambda d: np.arange(int(R * d)) / R
def save(name, x, peak=.8):
    x = x / (np.abs(x).max() + 1e-9) * peak; os.makedirs(OUT, exist_ok=True)
    with wave.open(f'{OUT}/S_{name}.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((x * 32767).astype('<i2').tobytes())
def noise(d, lo, hi, tilt=0.):   # filtered noise that repeats without a seam
    n = int(R * d); f = np.fft.rfftfreq(n, 1 / R); a = (1 / (1 + (lo / np.maximum(f, 1)) ** 6)) * (1 / (1 + (f / hi) ** 6)) * np.maximum(f, 20) ** tilt
    x = np.fft.irfft(a * np.exp(1j * rng.uniform(0, 2 * np.pi, len(f))), n); return x / x.std()
def tune(name, notes, peak=.45):
    out = np.zeros(int(R * (sum(d for _, d in notes) * .8 + .5))); at = 0
    for f, d in notes:
        n = t(d + .3); e = np.minimum(n / .004, 1) * np.exp(-n * 4.2 / d); x = (np.sin(2 * np.pi * f * n) + .28 * np.sin(4 * np.pi * f * n) + .1 * np.sin(6 * np.pi * f * n)) * e; i = int(at * R); out[i:i + len(x)] += x[:len(out) - i]; at += d * .8
    save(name, out, peak)
tune('tap', [(520, .04)], .25); tune('buy', [(330, .06), (440, .09)]); tune('sell', [(660, .06), (880, .07), (1175, .14)]); tune('bad', [(200, .14), (140, .25)]); tune('good', [(523, .09), (784, .16)]); tune('ride', [(784, .3), (622, .5)]); tune('end', [(392, .16), (523, .16), (659, .16), (784, .5)])
n = t(1.3); clicks = np.zeros(len(n))   # the casino ball slowing down
for k in np.cumsum(np.linspace(.03, .16, 14)): i = int(k * R); c = np.exp(-t(.03) * 220) * np.sin(2 * np.pi * 2100 * t(.03)); clicks[i:i + len(c)] += c[:len(clicks) - i]
save('spin', clicks, .4)
n = t(.9); save('shot', noise(.9, 60, 9000) * (np.exp(-n * 60) + .16 * np.exp(-n * 7)) + 2.4 * np.sin(2 * np.pi * (45 + 90 * np.exp(-n * 30)) * n) * np.exp(-n * 18), .95)
n = t(.25); save('punch', noise(.25, 80, 1500) * np.exp(-n * 45) + 2 * np.sin(2 * np.pi * 85 * n) * np.exp(-n * 28), .8); save('hurt', noise(.25, 100, 700) * np.exp(-n * 25) + 2 * np.sin(2 * np.pi * 70 * n) * np.exp(-n * 20), .7)
n = t(.16); heel = noise(.16, 150, 2600) * np.exp(-n * 70) + .5 * noise(.16, 1500, 7000) * np.exp(-((n - .045) / .018) ** 2); save('step', heel, .5)
x = np.zeros(int(R * 1.3))
for k in range(6): i = int((.02 + k * .19) * R); x[i:i + len(heel)] += heel * (.8 + .2 * (k % 2))
save('steps', x, .6)
x = np.zeros(int(R * 1.5))
for at, f, d in ((.05, 1900, .04), (.45, 900, .06), (.9, 1500, .05), (1.1, 2300, .05)): c = noise(.12, f * .6, f * 2) * np.exp(-t(.12) / d * 3); i = int(at * R); x[i:i + len(c)] += c
save('reload', x, .45)
n = t(1.2); save('crash', noise(1.2, 60, 5000, -.3) * np.exp(-n * 9) + sum(np.sin(2 * np.pi * f * n + f) * np.exp(-n * d) for f, d in ((310, 8), (523, 11), (871, 9), (1430, 14), (2210, 17))) * .35 + .3 * noise(1.2, 3000, 12000) * np.exp(-((n - .16) / .1) ** 2), .9)
n = t(.5); save('door', noise(.5, 60, 900) * np.exp(-n * 30) + noise(.5, 60, 1800) * np.exp(-np.maximum(0, n - .13) * 40) * (n > .13), .6)
n = t(3.4); swell = np.sin(np.pi * n / 3.4) ** 1.5; clack = sum(np.exp(-np.maximum(0, n - k) * 60) * (n > k) for k in np.sort(np.r_[np.arange(.5, 3, .52), np.arange(.62, 3, .52)])); save('train', swell * (noise(3.4, 40, 500, -.4) * .8 + .12 * noise(3.4, 1500, 5000)) + .5 * swell * clack * noise(3.4, 200, 1800), .6)
# loops
n = t(2); f = 46.; x = sum(np.sin(2 * np.pi * f * h * n + h * h) * a for h, a in ((.5, .5), (1, 1), (1.5, .5), (2, .9), (3, .55), (4, .6), (5, .25), (6, .3), (8, .16), (10, .1), (12, .08))); pulse = .75 + .25 * np.sin(2 * np.pi * f * n) ; save('engine', np.tanh((x + .35 * noise(2, 80, 900) * pulse) * .6), .6)
n = t(2); save('skid', noise(2, 700, 2600) * .5 + noise(2, 900, 1300) * (1 + .4 * np.sin(2 * np.pi * 13 * n)) + .5 * np.sin(2 * np.pi * 1040 * n + 2 * np.sin(2 * np.pi * 9 * n)), .6)
n = t(4); up = .5 - .5 * np.cos(2 * np.pi * n / 4); hz = 650 + 850 * up; ph = np.cumsum(hz) / R; ph *= round(ph[-1]) / ph[-1]; s = np.sin(2 * np.pi * ph); save('siren', np.tanh(2 * s) + .2 * np.sin(6 * np.pi * ph), .55)
n = t(16); x = noise(16, 30, 420, -.7) * 1. + .18 * noise(16, 500, 2500, -.5)
for k in range(7):   # cars passing, a distant horn or two
    c = rng.uniform(0, 16); d = (n - c + 8) % 16 - 8; x += .9 * np.exp(-(d / rng.uniform(.7, 1.6)) ** 2) * noise(16, 90, 1100, -.4)
for c in (4.3, 11.2): d = (n - c) % 16; x += .16 * (np.sin(2 * np.pi * 415 * n) + np.sin(2 * np.pi * 523 * n)) * (d < .35) * np.minimum(1, np.minimum(d, .35 - np.minimum(d, .35)) / .03)
save('city', x, .6)
n = t(18); x = .35 * noise(18, 60, 700, -.4)
for c, w in ((3, 2.1), (8.6, 2.6), (14.4, 2.2)): d = (n - c + 9) % 18 - 9; e = np.where(d < 0, np.exp(-(d / (w * .55)) ** 2), np.exp(-(d / w) ** 2)); x += e * (noise(18, 120, 2200, -.35) + .3 * noise(18, 2500, 9000, -.2) * (d > -.2))
save('waves', x, .65)
n = t(6); x = .05 * noise(6, 200, 3000, -.3)
for f, r, p in ((4310, 3, 0), (4720, 2.5, .4), (3980, 3.5, .7)): g = np.maximum(0, np.sin(2 * np.pi * (r * n + p))) ** .5 * (np.sin(2 * np.pi * 32 * n) > 0); x += .3 * np.sin(2 * np.pi * f * n) * np.convolve(g, np.ones(300) / 300, 'same')
save('night', x, .35); print('ok')
