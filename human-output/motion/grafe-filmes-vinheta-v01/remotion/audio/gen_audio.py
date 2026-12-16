"""Trilha + SFX sintetizados para as vinhetas Grafê Filmes.
Sem voz humana (regra do Human Motion). Tempos em frames a 30 fps,
sincronizados com src/Teaser.tsx e src/Historia.tsx.
Uso: python3 audio/gen_audio.py public/audio
"""
import sys
import wave
import numpy as np

SR = 48000
FPS = 30
rng = np.random.default_rng(42)


def f2s(frame):
    return int(frame / FPS * SR)


def buf(seconds):
    return np.zeros((int(seconds * SR), 2))


def add(dst, sig, frame, gain=1.0, pan=0.0):
    s = f2s(frame)
    if sig.ndim == 1:
        l = sig * np.sqrt((1 - pan) / 2) * np.sqrt(2)
        r = sig * np.sqrt((1 + pan) / 2) * np.sqrt(2)
        sig = np.stack([l, r], 1)
    e = min(len(dst), s + len(sig))
    if e > s:
        dst[s:e] += sig[: e - s] * gain


def t(sec):
    return np.arange(int(sec * SR)) / SR


def env_exp(n_sec, decay):
    return np.exp(-t(n_sec) * decay)


def lowpass(x, cutoff):
    # one-pole lowpass, cutoff can be array
    a = np.exp(-2 * np.pi * np.asarray(cutoff) / SR) * np.ones(len(x))
    y = np.zeros_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = (1 - a[i]) * x[i] + a[i] * acc
        y[i] = acc
    return y


def highpass(x, cutoff):
    return x - lowpass(x, cutoff)


def kick(dur=0.6, f0=120, f1=40, decay=7):
    tt = t(dur)
    freq = f1 + (f0 - f1) * np.exp(-tt * 18)
    ph = 2 * np.pi * np.cumsum(freq) / SR
    return np.sin(ph) * env_exp(dur, decay)


def boom(dur=3.0):
    tt = t(dur)
    freq = 28 + 60 * np.exp(-tt * 6)
    ph = 2 * np.pi * np.cumsum(freq) / SR
    sub = np.sin(ph) * np.exp(-tt * 1.4)
    noise = lowpass(rng.normal(0, 1, len(tt)), 900) * np.exp(-tt * 5) * 0.6
    return np.tanh((sub + noise) * 1.6) * 0.9


def whoosh(dur=0.7, up=True):
    tt = t(dur)
    n = rng.normal(0, 1, len(tt))
    cut = np.linspace(400, 6000, len(tt)) if up else np.linspace(6000, 400, len(tt))
    shape = np.sin(np.pi * tt / dur) ** 2
    return highpass(lowpass(n, cut), 150) * shape * 0.5


def riser(dur=2.0):
    tt = t(dur)
    n = lowpass(rng.normal(0, 1, len(tt)), np.linspace(300, 9000, len(tt)))
    tone = np.sin(2 * np.pi * np.cumsum(np.linspace(110, 880, len(tt))) / SR) * 0.25
    return (n * 0.5 + tone) * (tt / dur) ** 2


def click(dur=0.03, f=2500):
    tt = t(dur)
    return np.sin(2 * np.pi * f * tt) * np.exp(-tt * 300) + rng.normal(0, 1, len(tt)) * np.exp(-tt * 500) * 0.4


def projector(dur, rate=24):
    out = np.zeros(int(dur * SR))
    step = SR / rate
    i = 0.0
    while i < len(out) - 2000:
        c = click(0.02, 1800 + rng.uniform(-200, 200)) * rng.uniform(0.6, 1.0)
        s = int(i)
        out[s : s + len(c)] += c
        i += step
    hum = np.sin(2 * np.pi * 50 * t(dur)) * 0.05 + lowpass(rng.normal(0, 1, len(out)), 500) * 0.08
    return out * 0.25 + hum


def beep(dur=0.12, f=1000):
    tt = t(dur)
    e = np.minimum(1, tt * 400) * np.minimum(1, (dur - tt) * 400)
    return np.sin(2 * np.pi * f * tt) * e * 0.5


def pluck(freq, dur=2.5, bright=1.0):
    """Nota estilo piano/celesta por soma de harmônicos."""
    tt = t(dur)
    s = np.zeros(len(tt))
    for k, amp in enumerate([1, 0.5 * bright, 0.25 * bright, 0.12 * bright, 0.06 * bright], 1):
        s += amp * np.sin(2 * np.pi * freq * k * tt) * np.exp(-tt * (1.6 + k * 0.9))
    attack = np.minimum(1, tt * 300)
    return s * attack * 0.35


def pad(freqs, dur, attack=1.0, release=1.5):
    tt = t(dur)
    s = np.zeros(len(tt))
    for f in freqs:
        for det in (-0.6, 0.6):
            s += np.sin(2 * np.pi * (f + det) * tt + rng.uniform(0, 6.28))
            s += 0.3 * np.sin(2 * np.pi * 2 * (f + det) * tt)
    e = np.minimum(1, tt / attack) * np.minimum(1, (dur - tt) / release)
    return s / (len(freqs) * 2.6) * e * 0.5


def paper(dur=0.25):
    tt = t(dur)
    n = highpass(rng.normal(0, 1, len(tt)), 1500)
    return n * np.exp(-tt * 18) * (1 + 0.6 * np.sin(2 * np.pi * 37 * tt)) * 0.3


def reverb(x, seconds=2.2, mix=0.25):
    ir_t = t(seconds)
    ir = rng.normal(0, 1, (len(ir_t), 2)) * np.exp(-ir_t * (6.9 / seconds))[:, None]
    ir[:, 0] = lowpass(ir[:, 0], 5000)
    ir[:, 1] = lowpass(ir[:, 1], 5000)
    n = len(x) + len(ir)
    nfft = 1 << (n - 1).bit_length()
    out = np.zeros_like(x)
    for c in range(2):
        y = np.fft.irfft(np.fft.rfft(x[:, c], nfft) * np.fft.rfft(ir[:, c], nfft), nfft)[: len(x)]
        out[:, c] = y
    out /= np.max(np.abs(out)) + 1e-9
    return x * (1 - mix) + out * mix * np.max(np.abs(x))


def save(path, x):
    x = x / (np.max(np.abs(x)) + 1e-9) * 0.89
    data = (x * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(data.tobytes())


def note(n):
    return 440 * 2 ** ((n - 69) / 12)


# ---------------------------------------------------------------- Opção 1
def teaser():
    out = buf(15.2)
    add(out, projector(2.6), 0, 0.5)
    for f, g in [(14, 0.5), (24, 0.55), (32, 0.6), (42, 0.5), (50, 0.55)]:
        add(out, kick(0.5, 150, 45, 9), f, g)
    add(out, boom(2.0), 58, 0.55)
    add(out, whoosh(0.6, False), 70, 0.5, -0.6)
    # pulso 120 BPM (15 frames) de 75 a 315, com build
    for i, f in enumerate(range(75, 320, 15)):
        g = 0.45 + 0.35 * (f - 75) / 245
        add(out, kick(0.45), f, g)
        if i % 2 == 1:
            add(out, highpass(rng.normal(0, 1, f2s(1) // 12), 4000) * env_exp(1 / 12, 40)[: f2s(1) // 12], f, 0.25 * g)
        add(out, highpass(rng.normal(0, 1, 1600), 7000) * np.exp(-np.arange(1600) / 200), f + 7, 0.12)
    # baixo pulsante em Ré
    bass_line = [38, 38, 41, 36]
    for i, f in enumerate(range(75, 320, 30)):
        tt = t(1.0)
        b = np.sin(2 * np.pi * note(bass_line[i % 4]) * tt) * np.exp(-tt * 3)
        add(out, np.tanh(b * 2) * 0.4, f, 0.7)
    for f in range(80, 165, 9):
        add(out, whoosh(0.35, True), f, 0.25, rng.uniform(-0.7, 0.7))
    add(out, riser(1.5), 120, 0.4)
    add(out, boom(1.6), 170, 0.5)
    for f in (188, 194, 200, 206, 212, 218):
        add(out, paper(), f, 0.6, rng.uniform(-0.5, 0.5))
    add(out, pad([note(62), note(66), note(69)], 3.0, 0.8, 1.0), 200, 0.35)
    add(out, whoosh(0.5, False), 245, 0.45, 0.6)
    for f in (255, 280, 305):
        add(out, beep(0.14, 1000), f, 0.6)
    add(out, projector(2.6), 250, 0.35)
    add(out, riser(0.4), 320, 0.6)
    add(out, boom(4.0), 332, 1.0)
    for i in range(5):
        add(out, click(0.04, 3200), 334 + i * 4, 0.3)
    add(out, kick(0.8, 90, 35, 4), 370, 0.6)
    for i in range(6):
        add(out, pluck(note(86 - i * 2), 0.8, 0.5), 380 + i * 3, 0.25, -0.5 + i * 0.2)
    add(out, pad([note(50), note(57), note(62), note(66), note(69)], 3.0, 0.4, 1.2), 380, 0.7)
    add(out, pluck(note(74), 2.5), 400, 0.35)
    add(out, pluck(note(78), 2.5), 404, 0.3)
    add(out, pluck(note(81), 2.5), 408, 0.3)
    return reverb(out, 2.4, 0.22)


# ---------------------------------------------------------------- Opção 2
HIST_INTRO = 90
HIST_STEP = 72
HIST_N = 7
HIST_FINAL = HIST_INTRO + HIST_STEP * HIST_N  # 594
HIST_TOTAL = 780


def historia():
    out = buf(HIST_TOTAL / FPS + 0.3)
    add(out, projector(HIST_TOTAL / FPS), 0, 0.28)
    # pad de base em progressão I–vi–IV–V (Ré maior)
    chords = [[50, 57, 62, 66], [47, 54, 59, 62], [43, 50, 55, 59], [45, 52, 57, 61]]
    f = 0
    i = 0
    while f < HIST_FINAL:
        add(out, pad([note(n) for n in chords[i % 4]], 2.4 * 2 + 0.5, 1.2, 1.4), f, 0.5)
        f += 144
        i += 1
    for k, fw in enumerate([10, 20, 34, 46]):
        add(out, pluck(note([74, 76, 78, 81][k]), 1.6, 0.6), fw, 0.35)
    melody = [62, 66, 69, 71, 74, 76, 78]
    for k in range(HIST_N):
        start = HIST_INTRO + k * HIST_STEP
        add(out, whoosh(0.8, True), start - 18, 0.35, -0.4)
        add(out, kick(0.7, 80, 38, 5), start, 0.35)
        add(out, pluck(note(melody[k]), 2.2), start + 2, 0.6, -0.3 + 0.1 * k)
        add(out, pluck(note(melody[k] + 7), 1.8, 0.5), start + 16, 0.3, 0.3)
        add(out, click(0.03, 2600), start + 24, 0.25)
    # final: 2026 chega em 594, logo monta em 650 (impacto), FILMES ~ 704
    add(out, kick(0.9, 70, 32, 3), HIST_FINAL, 0.4)
    add(out, pluck(note(81), 2.4), HIST_FINAL + 2, 0.5)
    add(out, riser(1.5), HIST_FINAL + 10, 0.45)
    add(out, boom(4.0), HIST_FINAL + 56, 0.9)
    add(out, kick(0.8, 90, 35, 4), HIST_FINAL + 56 + 38, 0.45)
    add(out, pad([note(50), note(57), note(62), note(66), note(69), note(74)], 4.2, 0.5, 2.0), HIST_FINAL + 56, 0.8)
    for k, n in enumerate([74, 78, 81, 86, 90, 93]):
        add(out, pluck(note(n), 2.0, 0.5), HIST_FINAL + 56 + 48 + k * 3, 0.25, -0.5 + k * 0.2)
    return reverb(out, 2.8, 0.28)


if __name__ == "__main__":
    dst = sys.argv[1]
    save(f"{dst}/teaser.wav", teaser())
    save(f"{dst}/historia.wav", historia())
    print("ok")
