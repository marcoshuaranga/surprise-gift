"""Compone y graba la música original de la ruleta.

Requiere: apt install fluidsynth fluid-soundfont-gm ffmpeg; pip install mido numpy
Uso: python3 herramientas/componer.py   (escribe src/assets/musica/*.mp3)
Solo la melodía de "villancico" (Jingle Bells, 1857) es ajena, y es de dominio público.
"""
import random, subprocess, tempfile, wave
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import mido
import numpy as np

SF2 = "/usr/share/sounds/sf2/FluidR3_GM.sf2"
DESTINO = Path(__file__).resolve().parent.parent / "src/assets/musica"
SR, TPB, MARGEN = 44100, 480, 0.25  # MARGEN: música repetida a cada lado para que el bucle no se note
BOMBO, CAJA, PALMA, HH, HHA, CRASH, CENC, PAND, MARACA, CONGA, CONGAG, MADERA, MADERAG, CASC, TOMS = 36, 38, 39, 42, 46, 49, 56, 54, 70, 63, 64, 76, 77, 83, (50, 47, 45, 43)
# canal: (programa, volumen, paneo, reverberación)
INSTR = {"slap": (0, 36, 112, 64, 8), "sub": (1, 38, 100, 64, 0), "metal": (2, 61, 104, 50, 40), "trompeta": (3, 56, 100, 78, 45),
         "marimba": (4, 12, 116, 76, 30), "clav": (5, 7, 78, 38, 15), "pizz": (6, 45, 112, 58, 35), "golpe": (7, 55, 92, 64, 35),
         "timbal": (8, 47, 112, 64, 40), "bateria": (9, 0, 118, 64, 12), "cuerda": (10, 48, 84, 64, 55), "glock": (11, 9, 88, 84, 45),
         "steel": (12, 114, 104, 44, 30), "lead": (13, 81, 74, 64, 30), "tremolo": (14, 44, 96, 64, 50)}


class Tema:
    def __init__(self, bpm, compases):
        self.bpm, self.compases, self.ev = bpm, compases, []
        self.azar = random.Random(7)

    def n(self, inst, compas, paso, notas, dur=1.0, vel=100):
        """paso y dur en semicorcheas."""
        t = (compas * 16 + paso) * TPB / 4
        for nota in notas if isinstance(notas, (list, tuple)) else [notas]:
            v = max(1, min(127, int(vel + self.azar.uniform(-5, 5))))
            self.ev.append((t, INSTR[inst][0], nota, v, dur * TPB / 4))

    def d(self, compas, pasos, pieza, vel=100):
        for p in pasos:
            self.n("bateria", compas, p, pieza, 0.8, vel)

    @property
    def largo(self):
        return self.compases * 4 * 60 / self.bpm

    def grabar(self, vueltas):
        mid = mido.MidiFile(ticks_per_beat=TPB)
        pista = mido.MidiTrack(); mid.tracks.append(pista)
        pista.append(mido.MetaMessage("set_tempo", tempo=mido.bpm2tempo(self.bpm)))
        for c, prog, vol, pan, rev in INSTR.values():
            if c != 9: pista.append(mido.Message("program_change", channel=c, program=prog))
            for cc, val in ((7, vol), (10, pan), (91, rev), (93, 0)):
                pista.append(mido.Message("control_change", channel=c, control=cc, value=val))
        todo, total = [], self.compases * 4 * TPB
        for v in range(vueltas):
            for t, c, nota, vel, dur in self.ev:
                todo += [(round(t + v * total), 1, "note_on", c, nota, vel), (round(t + v * total + dur), 0, "note_off", c, nota, 0)]
        ahora = 0
        for t, _, tipo, c, nota, vel in sorted(todo):
            pista.append(mido.Message(tipo, channel=c, note=nota, velocity=vel, time=t - ahora)); ahora = t
        with tempfile.TemporaryDirectory() as tmp:
            mid.save(f"{tmp}/a.mid")
            subprocess.run(["fluidsynth", "-ni", "-q", "-g", "0.5", "-r", str(SR), "-F", f"{tmp}/a.wav", SF2, f"{tmp}/a.mid"], check=True, capture_output=True)
            with wave.open(f"{tmp}/a.wav") as w:
                return np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2) / 32768


def masterizar(x, rms):
    """Pegada: realce de graves y agudos, saturación suave y nivel parejo."""
    f = np.fft.rfftfreq(len(x), 1 / SR)
    ganancia = 1 + 0.45 * np.exp(-((f - 75) / 55) ** 2) + 0.4 / (1 + np.exp(-(f - 5200) / 900))
    ganancia *= 1 / (1 + np.exp(-(f - 32) / 4))
    x = np.fft.irfft(np.fft.rfft(x, axis=0) * ganancia[:, None], len(x), axis=0)
    for _ in range(3):
        x = np.tanh(x * rms / np.sqrt(np.mean(x ** 2)) * 1.0) if np.sqrt(np.mean(x ** 2)) else x
    return x * min(1, 0.93 / np.abs(x).max())


def exportar(nombre, x):
    pcm = (x * 32767).astype("<i2").tobytes()
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-", "-b:a", "160k", str(DESTINO / f"{nombre}.mp3")], input=pcm, check=True)


def bucle(nombre, tema, rms):
    x = tema.grabar(3)
    ini, m, largo = round(tema.largo * SR), round(MARGEN * SR), round(tema.largo * SR)
    x = masterizar(x, rms)
    vuelta, antes, f = x[ini:ini + largo].copy(), x[ini - m:ini], np.linspace(0, 1, m)[:, None]
    vuelta[-m:] = vuelta[-m:] * (1 - f) + antes * f  # el final se funde con lo que precede al inicio
    exportar(nombre, np.concatenate([vuelta[-m:], vuelta, vuelta[:m]]))
    return nombre, round(tema.largo, 6)


def toque(nombre, tema, rms, dura):
    x = tema.grabar(1)[: round(dura * SR)].copy()
    fin = round(0.4 * SR); x = masterizar(x, rms); x[-fin:] *= np.linspace(1, 0, fin)[:, None]
    exportar(nombre, x)
    return nombre, None


# Acordes: (bajo, notas)
AM, F, C, G, DM, E7 = (33, [57, 60, 64]), (29, [57, 60, 65]), (36, [55, 60, 64]), (31, [55, 59, 62]), (38, [57, 62, 65]), (28, [56, 59, 64])


def dembow(t, c, fuerte=1.0):
    t.d(c, (0, 4, 8, 12), BOMBO, 118 * fuerte)
    t.d(c, (3, 6, 11, 14), CAJA, 92 * fuerte)
    t.d(c, (3, 6, 11, 14), PALMA, 84 * fuerte)
    t.d(c, range(0, 16, 2), HH, 62 * fuerte)
    t.d(c, (1, 5, 9, 13), MARACA, 48 * fuerte)
    t.d(c, (2, 10), HHA, 58 * fuerte)


def redoble_fin(t, c):
    for i, p in enumerate((12, 13, 14, 15)): t.d(c, (p,), TOMS[i], 104 + i * 6)
    t.d(c, (12, 14), CAJA, 105)


def intro():
    """Frases: chasquidos, bajo juguetón y pizzicato; pícaro y con ritmo."""
    t = Tema(112, 8)
    for c, (b, a) in enumerate([AM, AM, F, E7] * 2):
        t.d(c, (0, 7, 10), BOMBO, 104); t.d(c, (4, 12), PALMA, 100); t.d(c, (4, 12), CAJA, 62)
        t.d(c, range(2, 16, 4), HH, 70); t.d(c, (3, 6, 11, 14), CONGA, 74); t.d(c, (7, 15), CONGAG, 80)
        for p, n, d in ((0, 0, 2), (3, 0, 1), (6, 12, 1), (7, 0, 2), (10, 7, 1.5), (12, 10, 1.5), (14, 12, 1.5)): t.n("slap", c, p, b + n, d, 108)
        for p, i in ((0, 2), (2, 1), (3, 2), (6, 0), (8, 1), (10, 2), (11, 1), (14, 0)): t.n("pizz", c, p, a[i] + 12, 1, 104)
        if c >= 4:
            for p, i in ((0, 2), (3, 2), (6, 1), (10, 0)): t.n("marimba", c, p, a[i] + 24, 1, 92)
        if c % 2: t.n("metal", c, 14, a, 1, 88)
    return t


# Estribillo original: cuatro golpes al pulso y respuesta sincopada.
GANCHO = {0: [(0, 76), (4, 76), (8, 79), (12, 76)], 1: [(0, 74), (3, 72), (6, 74), (10, 69), (14, 72)],
          2: [(0, 72), (4, 72), (8, 76), (12, 72)], 3: [(0, 74), (3, 74), (6, 76), (8, 79), (11, 76), (14, 74)]}


def sala():
    """Productos y espera: fiesta de concurso a ritmo de dembow."""
    t = Tema(120, 8)
    t.d(0, (0,), CRASH, 92)
    for c, (b, a) in enumerate([AM, F, C, G] * 2):
        dembow(t, c)
        for p, n in ((0, 0), (3, 0), (4, 12), (6, 7), (8, 0), (11, 0), (12, 12), (14, 10)): t.n("slap", c, p, b + n, 1.3, 112)
        t.n("sub", c, 0, b, 3, 90); t.n("sub", c, 8, b, 3, 90)
        for p, n in GANCHO[c % 4]:
            t.n("marimba", c, p, n, 1.5, 116); t.n("steel", c, p, n, 1.5, 96)
            if c >= 4: t.n("trompeta", c, p, n - 12, 1.3, 96)
        for p in (2, 6, 10, 14): t.n("clav", c, p, a, 0.8, 84)
        if c % 2 == 0: t.n("metal", c, 14, a, 1.2, 106)
        else: t.n("metal", c, 10, a, 1, 102); t.n("metal", c, 12, [x + 12 for x in a], 1.4, 110)
        t.d(c, (0, 3, 6, 10, 12), CENC, 52)
    redoble_fin(t, 7)
    return t


def giro():
    """Ruleta girando: crece compás a compás."""
    t = Tema(138, 8)
    t.d(0, (0,), CRASH, 104)
    for c, (b, a) in enumerate([AM, AM, F, F, DM, DM, E7, E7]):
        t.d(c, (0, 4, 8, 12), BOMBO, 120); t.d(c, (4, 12), CAJA, 104); t.d(c, (4, 12), PALMA, 100)
        t.d(c, range(16) if c >= 2 else range(0, 16, 2), HH, 66); t.d(c, (2, 6, 10, 14), HHA, 62 + c * 3)
        for p in range(0, 16, 2): t.n("slap", c, p, b + (12 if p % 4 else 0), 1.2, 110)
        for p in range(0, 16, 4): t.n("sub", c, p + 2, b, 1.5, 98)
        for p in range(16):
            if p % 4 != 3: t.n("marimba", c, p, a[p % 3] + 12 + (12 if c >= 4 else 0), 0.9, 84 + c * 4)
        for p in (0, 3, 6): t.n("metal", c, p, a, 0.9, 98 + c * 2)
        if c >= 4:
            for p in (8, 11, 14): t.n("metal", c, p, [x + 12 for x in a], 0.9, 104)
        t.n("tremolo", c, 0, [x + 12 for x in a], 15.5, 60 + c * 7)
    for p in range(16): t.d(6, (p,), CAJA, 50 + p * 2); t.d(7, (p,), CAJA, 82 + p * 2)
    return t


def ultimo():
    """Último giro: mismo pulso, más grave y tenso."""
    t = Tema(112, 8)
    for c, (b, a) in enumerate([AM, (34, [58, 62, 65]), AM, E7] * 2):
        t.d(c, (0, 3, 8, 11), BOMBO, 120); t.d(c, (12,), PALMA, 104); t.d(c, (12,), CAJA, 92)
        t.d(c, (0, 4, 8, 12), MADERA, 104); t.d(c, (2, 6, 10, 14), MADERAG, 84); t.d(c, (6, 14, 15), CONGA, 70)
        for p in (0, 3, 6, 8, 11, 14): t.n("sub", c, p, b, 1.4, 106)
        for p in (0, 3): t.n("timbal", c, p, b + 12, 3, 112)
        t.n("tremolo", c, 0, a, 15.8, 88); t.n("cuerda", c, 0, b + 12, 15.8, 92)
        for p, i in ((0, 0), (2, 1), (4, 2), (6, 1), (8, 0), (10, 1), (12, 2), (14, 1)): t.n("pizz", c, p, a[i] + 12, 1, 100)
        if c % 2: t.n("metal", c, 8, [x - 12 for x in a], 5, 104)
    return t


def fiesta():
    """Premio: celebración con metales."""
    t = Tema(126, 8)
    t.d(0, (0,), CRASH, 110); t.d(4, (0,), CRASH, 96)
    frase = {0: [(0, 79), (3, 79), (6, 76), (8, 79), (12, 84)], 1: [(0, 81), (3, 81), (6, 77), (8, 81), (12, 84)],
             2: [(0, 83), (3, 83), (6, 79), (8, 83), (12, 86)], 3: [(0, 84), (4, 79), (6, 76), (8, 72), (12, 79), (14, 83)]}
    for c, (b, a) in enumerate([C, F, G, C] * 2):
        dembow(t, c); t.d(c, range(0, 16, 2), PAND, 66); t.d(c, (0, 3, 6, 10, 12), CENC, 66)
        for p, n in ((0, 0), (3, 7), (4, 12), (6, 7), (8, 0), (11, 7), (12, 12), (14, 7)): t.n("slap", c, p, b + n, 1.3, 114)
        for p, n in frase[c % 4]:
            t.n("trompeta", c, p, n - 12, 1.8, 112); t.n("metal", c, p, n - 12, 1.6, 104); t.n("glock", c, p, n + 12, 1.5, 84)
        for p in (2, 6, 10, 14): t.n("clav", c, p, a, 0.8, 88); t.n("steel", c, p, [x + 12 for x in a], 0.8, 76)
    redoble_fin(t, 7)
    return t


JINGLE = [[64, 0, 64, 0, 64, 0, 0, 0], [64, 0, 64, 0, 64, 0, 0, 0], [64, 0, 67, 0, 60, 0, 0, 62], [64, 0, 0, 0, 0, 0, 0, 0],
          [65, 0, 65, 0, 65, 0, 0, 65], [65, 0, 64, 0, 64, 0, 64, 64], [64, 0, 62, 0, 62, 0, 64, 0], [62, 0, 0, 0, 67, 0, 0, 0],
          [64, 0, 64, 0, 64, 0, 0, 0], [64, 0, 64, 0, 64, 0, 0, 0], [64, 0, 67, 0, 60, 0, 0, 62], [64, 0, 0, 0, 0, 0, 0, 0],
          [65, 0, 65, 0, 65, 0, 0, 65], [65, 0, 64, 0, 64, 0, 64, 64], [67, 0, 67, 0, 65, 0, 62, 0], [60, 0, 0, 0, 0, 0, 0, 0]]


def villancico():
    """Final: Jingle Bells en versión fiesta (dos compases del original por cada uno de dembow)."""
    t = Tema(112, 8)
    t.d(0, (0,), CRASH, 110); t.d(4, (0,), CRASH, 96)
    armonia = [C, C, C, C, F, C, DM, G, C, C, C, C, F, C, G, C]
    for i, compas in enumerate(JINGLE):
        c, base = i // 2, (i % 2) * 8
        b, a = armonia[i]
        for j, nota in enumerate(compas):
            if nota:
                dur = next((k for k in range(1, 8 - j) if compas[j + k]), 8 - j)
                t.n("trompeta", c, base + j, nota + 12, dur * 0.85, 112); t.n("metal", c, base + j, nota, dur * 0.8, 106); t.n("glock", c, base + j, nota + 24, 1.5, 96)
        for p, n in ((0, 0), (3, 7), (4, 12), (6, 7)): t.n("slap", c, base + p, b + n, 1.3, 112)
        for p in (2, 6): t.n("clav", c, base + p, a, 0.8, 88)
    for c in range(8): dembow(t, c); t.d(c, range(0, 16, 2), CASC, 104); t.d(c, range(0, 16, 2), PAND, 74)
    redoble_fin(t, 7)
    return t


def fanfarria():
    t = Tema(126, 2)
    t.d(0, (0,), CRASH, 124); t.d(0, (0,), BOMBO, 127); t.n("golpe", 0, 0, [48, 60], 4, 120); t.n("timbal", 0, 0, 36, 6, 124)
    for p, notas in ((0, [60, 64, 67]), (3, [60, 64, 67]), (4, [60, 65, 69]), (6, [62, 67, 71])): t.n("metal", 0, p, notas, 1.2, 116); t.n("trompeta", 0, p, notas[2], 1.2, 116)
    t.n("metal", 0, 8, [60, 64, 67, 72], 10, 124); t.n("trompeta", 0, 8, [72, 76], 10, 120); t.n("glock", 0, 8, [84, 88, 91], 6, 108)
    t.d(0, (8,), CRASH, 124); t.d(0, (3, 4, 6, 8), CAJA, 116); t.n("timbal", 0, 8, 36, 8, 122)
    return t


def redoble():
    t = Tema(120, 2)
    for p in range(54): t.n("bateria", 0, p / 2, CAJA, 0.4, 38 + p * 1.6); t.n("timbal", 0, p / 2, 40, 0.5, 34 + p * 1.5)
    t.n("tremolo", 0, 0, [57, 60, 63], 27, 96)
    return t


if __name__ == "__main__":
    DESTINO.mkdir(parents=True, exist_ok=True)
    trabajos = [(bucle, n.__name__, n(), r) for n, r in ((intro, .17), (sala, .19), (giro, .20), (ultimo, .18), (fiesta, .20), (villancico, .18))]
    trabajos += [(toque, "fanfarria", fanfarria(), .17, 3.6), (toque, "redoble", redoble(), .15, 3.7)]
    with ThreadPoolExecutor(4) as ex:
        for r in ex.map(lambda j: j[0](*j[1:]), trabajos): print(*r)
