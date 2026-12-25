"""Compone y graba la música original de la ruleta.

Requiere: apt install fluidsynth fluid-soundfont-gm ffmpeg; pip install mido numpy
Uso: python3 herramientas/componer.py   (escribe src/assets/musica/*.mp3)

Una sola melodía (TEMA) recorre todo el viaje: empieza como un villancico y se vuelve
ritmo de concurso, con silbato y tambores, al llegar a la ruleta. Todas las partes se graban
juntas y luego se cortan, para conservar el equilibrio de volumen entre ellas.
"""
import random, subprocess, tempfile, wave
from pathlib import Path
import mido
import numpy as np

SF2 = "/usr/share/sounds/sf2/FluidR3_GM.sf2"
DESTINO = Path(__file__).resolve().parent.parent / "src/assets/musica"
SR, TPB, BPM = 44100, 480, 91.5
PASO = 60 / BPM / 4  # semicorchea, en segundos
MARGEN = 0.25  # música repetida a cada lado, para que el bucle no se note
HH, CRASH = 82, 49  # sacudidor y platillo del banco de sonidos
# nombre: (canal, programa, volumen, paneo, reverberación)
INSTR = {"bajo": (0, 38, 112, 64, 0), "celesta": (2, 8, 108, 50, 75), "arpa": (3, 46, 108, 40, 70),
         "cuerdas": (4, 48, 92, 64, 80), "bronce": (5, 61, 115, 55, 25), "piano": (6, 0, 112, 60, 70), "pizz": (7, 45, 108, 50, 45),
         "tpt": (8, 56, 110, 70, 25), "bateria": (9, 0, 118, 64, 12), "fantasia": (10, 88, 80, 64, 85), "xil": (11, 13, 112, 74, 20),
         "glock": (12, 9, 90, 84, 70), "corno": (13, 60, 98, 56, 75), "tremolo": (14, 44, 96, 64, 50), "timbal": (15, 47, 112, 64, 60)}
rng, azar = np.random.default_rng(3), random.Random(7)

# --- Percusión sintetizada ---
T = lambda d: np.arange(int(d * SR)) / SR
def filtro(x, lo, hi):
    X, f = np.fft.rfft(x), np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4), len(x))
ruido = lambda t, lo, hi: filtro(rng.normal(size=len(t)), lo, hi)
barre = lambda f: np.sin(2 * np.pi * np.cumsum(f) / SR)
def silbato(d):
    t = T(d); trino = np.sin(2 * np.pi * 64 * t)
    x = barre(2760 + 75 * trino - 260 * np.exp(-t * 60)) * (.72 + .28 * trino) + .1 * ruido(t, 2300, 4200)
    x *= np.minimum(1, t / .006) * np.minimum(1, (d - t) / .035)
    eco = np.zeros(len(x) + 5000); eco[:len(x)] = x
    for a, g in ((1300, .2), (2900, .12), (4700, .06)): eco[a:a + len(x)] += x * g
    return eco / abs(eco).max()
def bombo():
    t = T(.3); return np.tanh(barre(43 + 85 * np.exp(-t * 20)) * np.exp(-t * 7) * 2.4 + .25 * ruido(t, 800, 4000) * np.exp(-t * 160)) * np.minimum(1, (.3 - t) / .03)
def tambor():
    t = T(.17); return np.tanh(1.5 * (barre(188 * (1 + .35 * np.exp(-t * 90))) * np.exp(-t * 17) + .75 * ruido(t, 700, 11000) * np.exp(-t * 30)))
def conga():
    t = T(.13); return barre(525 - 70 * np.exp(-t * 40)) * np.exp(-t * 26)
def palmada():
    t = T(.25); x = ruido(t, 900, 6500) * sum(np.where(t >= a, np.exp(-(t - a) * (90 if a < .03 else 20)), 0) for a in (0, .011, .022, .033)); return x / abs(x).max()
def plato():
    t = T(.15); x = ruido(t, 7500, 16000) * np.exp(-t * 32); return x / abs(x).max()
CORTO, LARGO, BOMBO, TAMBOR, CONGA, PALMA, PLATO = silbato(.115), silbato(.29), bombo(), tambor(), conga(), palmada(), plato()


class Partitura:
    def __init__(self): self.notas, self.golpes, self.bombos, self.compases = [], [], [], 0
    def n(self, inst, c, q, notas, dur, vel):
        """c: compás; q y dur, en semicorcheas."""
        for x in notas if isinstance(notas, (list, tuple)) else [notas]:
            self.notas.append((c * 16 + q, INSTR[inst][0], x, max(1, min(127, int(vel + azar.uniform(-5, 5)))), dur))
    def g(self, c, pasos, son, vol, pan=0):
        self.golpes += [(c * 16 + q, son, vol, pan) for q in pasos]
        if son is BOMBO: self.bombos += [c * 16 + q for q in pasos]
    def d(self, c, pasos, pieza, vel):
        for q in pasos: self.n("bateria", c, q, pieza, .8, vel)

    def grabar(self, rms):
        mid = mido.MidiFile(ticks_per_beat=TPB); pista = mido.MidiTrack(); mid.tracks.append(pista)
        pista.append(mido.MetaMessage("set_tempo", tempo=mido.bpm2tempo(BPM)))
        for canal, prog, vol, pan, rev in INSTR.values():
            if canal != 9: pista.append(mido.Message("program_change", channel=canal, program=prog))
            for cc, val in ((7, vol), (10, pan), (91, rev), (93, 0)): pista.append(mido.Message("control_change", channel=canal, control=cc, value=val))
        ev = []
        for q, canal, nota, vel, dur in self.notas:
            ev += [(round(q * TPB / 4), 1, "note_on", canal, nota, vel), (round((q + dur) * TPB / 4), 0, "note_off", canal, nota, 0)]
        antes = 0
        for t, _, tipo, canal, nota, vel in sorted(ev):
            pista.append(mido.Message(tipo, channel=canal, note=nota, velocity=vel, time=t - antes)); antes = t
        with tempfile.TemporaryDirectory() as tmp:
            mid.save(f"{tmp}/a.mid")
            subprocess.run(["fluidsynth", "-ni", "-q", "-g", "0.5", "-r", str(SR), "-F", f"{tmp}/a.wav", SF2, f"{tmp}/a.mid"], check=True, capture_output=True)
            with wave.open(f"{tmp}/a.wav") as w: x = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2) / 32768
        total = int(self.compases * 16 * PASO * SR); y = np.zeros((total, 2)); y[:min(total, len(x))] = x[:total]
        y *= .1 / np.sqrt((y ** 2).mean())
        baja = np.ones(total)  # la armonía cede un poco en cada bombo
        for q in self.bombos:
            a = int(q * PASO * SR); b = min(total, a + int(.2 * SR)); baja[a:b] = np.minimum(baja[a:b], .8 + .2 * np.arange(b - a) / (.2 * SR))
        y *= baja[:, None]
        for q, son, vol, pan in self.golpes:
            a = int(q * PASO * SR); b = min(total, a + len(son))
            y[a:b] += np.stack([son * (1 - max(0, pan)), son * (1 + min(0, pan))], 1)[:b - a] * vol * .6
        f = np.fft.rfftfreq(total, 1 / SR)
        eq = (1 + .45 * np.exp(-((f - 75) / 55) ** 2) + .4 / (1 + np.exp(-(f - 5200) / 900))) / (1 + np.exp(-(f - 32) / 4))
        y = np.fft.irfft(np.fft.rfft(y, axis=0) * eq[:, None], total, axis=0)
        for _ in range(3): y = np.tanh(y * rms / np.sqrt((y ** 2).mean()))
        return y * min(1, .93 / abs(y).max())


# --- Tema y armonía: (bajo, acorde) por compás; melodía: (paso, nota, duración) ---
P = [(29, [57, 60, 64]), (31, [55, 59, 62]), (28, [55, 59, 64]), (33, [57, 60, 64]), (29, [57, 60, 64]), (31, [55, 59, 62]), (36, [55, 60, 64]), (36, [55, 60, 64])]
TEMA = [((0, 69, 3), (3, 72, 3), (6, 76, 6), (12, 74, 2), (14, 72, 2)), ((0, 74, 6), (6, 71, 2), (8, 67, 8)),
        ((0, 67, 3), (3, 71, 3), (6, 74, 6), (12, 72, 2), (14, 71, 2)), ((0, 72, 6), (6, 69, 2), (8, 76, 8)),
        ((0, 69, 3), (3, 72, 3), (6, 76, 6), (12, 74, 2), (14, 72, 2)), ((0, 74, 4), (4, 79, 4), (8, 77, 2), (10, 76, 2), (12, 74, 4)),
        ((0, 76, 8), (8, 72, 4), (12, 74, 4)), ((0, 72, 12),)]
CORCHEAS = range(0, 16, 2)

def tema(m, c, k, insts, vel, octava=0, dur=None):
    for q, n, d in TEMA[k % 8]:
        for i in insts: m.n(i, c, q, n + octava, dur or d, vel)
def arpegio(m, c, k, inst, vel, octava=12):
    a = P[k % 8][1]
    for i, n in enumerate((a[0], a[1], a[2], a[0] + 12, a[1] + 12, a[0] + 12, a[2], a[1])): m.n(inst, c, i * 2, n + octava, 3, vel - (0 if i % 4 == 0 else 12))
def colchon(m, c, k, vel, insts=("cuerdas", "fantasia")):
    b, a = P[k % 8]
    for i in insts: m.n(i, c, 0, [b + 12] + a, 16, vel)
def bajo(m, c, k, vel):
    for q, n in ((0, 0), (3, 0), (5, 12), (8, 0), (11, 7), (13, 12)): m.n("bajo", c, q, P[k % 8][0] + n, 1.4, vel)
def ritmo(m, c, bom=1., tam=1., sil=0., mad=.35, sac=0., pal=0.):
    m.g(c, (0, 5, 8, 13), BOMBO, 1.15 * bom); m.g(c, (2, 3, 6, 10, 11, 14), TAMBOR, .72 * tam); m.g(c, (0, 4, 8, 12), CONGA, mad, .3)
    m.g(c, range(0, 14, 2), CORTO, .36 * sil); m.g(c, (14,), LARGO, .36 * sil)
    if sac: m.d(c, range(16), HH, int(80 * sac)); m.g(c, CORCHEAS, PLATO, .14 * sac)
    if pal: m.g(c, (4, 12), PALMA, .6 * pal)
def ocho_golpes(m, c):
    for i, q in enumerate(CORCHEAS):
        a = ([[60, 64, 67]] * 3 + [[62, 65, 69]] * 2 + [[62, 67, 71]] * 2 + [[64, 67, 72]])[i]
        m.n("bronce", c, q, a, 1, 114); m.n("tpt", c, q, a[-1] + 12, 1, 110)
    m.g(c, CORCHEAS, PALMA, .45)

# --- Partes: cada función escribe el compás k de su bucle en el compás c ---
# Inicio: el mismo ritmo del TEMA, en do mayor, con aire de Navidad.
P_NAVIDAD = [(36, [60, 64, 67]), (33, [60, 64, 69]), (29, [60, 65, 69]), (31, [59, 62, 67]), (36, [60, 64, 67]), (29, [60, 65, 69]), (31, [59, 62, 67]), (36, [60, 64, 67])]
NAVIDAD = [((0, 76, 3), (3, 79, 3), (6, 84, 6), (12, 83, 2), (14, 84, 2)), ((0, 81, 6), (6, 79, 2), (8, 76, 8)),
           ((0, 77, 3), (3, 81, 3), (6, 84, 6), (12, 81, 2), (14, 77, 2)), ((0, 79, 6), (6, 77, 2), (8, 74, 8)),
           ((0, 76, 3), (3, 79, 3), (6, 84, 6), (12, 83, 2), (14, 84, 2)), ((0, 81, 4), (4, 84, 4), (8, 81, 2), (10, 79, 2), (12, 77, 4)),
           ((0, 79, 3), (3, 77, 3), (6, 74, 6), (12, 76, 2), (14, 74, 2)), ((0, 72, 10),)]
CASCABEL = 83
def intro(m, c, k):
    """Frases: villancico propio de piano y campanitas, con cascabeles de trineo."""
    b, a = P_NAVIDAD[k]
    m.n("piano", c, 0, [b, b + 12], 7, 70); m.n("piano", c, 8, b + 19 if k % 2 else b + 12, 6, 62)
    for q in (4, 12): m.n("piano", c, q, a, 3, 58)
    for q, n, d in NAVIDAD[k]: m.n("piano", c, q, n, d, 88); m.n("glock", c, q, n, d, 62)
    m.d(c, (0, 4, 8, 12), CASCABEL, 58); m.d(c, (2, 6, 10, 14), CASCABEL, 38)
    m.n("cuerdas", c, 0, a, 16, 42)
def sala(m, c, k):
    """Productos: el piano toma el tema y el ritmo del concurso ya se insinúa."""
    b, a = P[k]; s = k // 2
    colchon(m, c, k, 60 + 3 * s, ("cuerdas",)); tema(m, c, k, ("piano",), 100); tema(m, c, k, ("celesta",), 88, 12)
    for q in (0, 3, 6, 8, 11, 14): m.n("piano", c, q, [b + 12] if q in (0, 8) else a, 2, 74)
    for q in (0, 5, 8, 13): m.n("pizz", c, q, b + 12, 1.5, 96)
    ritmo(m, c, .26 + .05 * s, .12 + .05 * s, 0, .16, .35)
    m.d(c, (0, 4, 8, 12), CASCABEL, 50)
def concurso(m, c, k):
    """Ruleta lista para girar: aparecen el silbato y los tambores."""
    ritmo(m, c, .6, .5, .3, .3, .6); bajo(m, c, k, 78); tema(m, c, k, ("xil",), 84, 12, 1.3); colchon(m, c, k, 40, ("cuerdas",))
def giro(m, c, k):
    i = min(3, k + 1); g = .6 + .13 * i
    ritmo(m, c, g, g * .85, .3 + .15 * i, .3, .6, .25 * i); bajo(m, c, k, 78 + 8 * i); tema(m, c, k, ("xil",), 84 + 7 * i, 12, 1.3)
    colchon(m, c, k, 40 + 4 * i, ("cuerdas",))
    if i > 1: arpegio(m, c, k, "celesta", 66)
def fiesta(m, c, k):
    j = k + 4; ritmo(m, c, 1.05, 1, .75, .4, .8, .8); bajo(m, c, j, 110)
    if k == 2: return ocho_golpes(m, c)
    tema(m, c, j, ("tpt", "xil"), 108, 0, 1.6); arpegio(m, c, j, "glock", 74, 24)
def ultimo(m, c, k):
    """Último giro: misterio y latido."""
    a = ([57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 56, 59])[k]
    m.n("tremolo", c, 0, a, 15.8, 66 + 6 * k); m.n("cuerdas", c, 0, (45, 41, 38, 40)[k], 15.8, 72); m.g(c, (0, 3, 8, 11), BOMBO, .6 + .06 * k)
    for q, j in ((0, 0), (6, 2), (12, 1)): m.n("celesta", c, q, a[j] + 24, 3, 84)
    m.g(c, (14,), LARGO, .08 + .03 * k)
def final(m, c, k):
    ritmo(m, c, 1.1, 1, .65, .4, .85, .85); bajo(m, c, k, 112)
    if k == 7: return ocho_golpes(m, c)
    tema(m, c, k, ("tpt", "corno"), 114); tema(m, c, k, ("glock",), 88, 24); colchon(m, c, k, 62, ("cuerdas",)); arpegio(m, c, k, "xil", 84)
def fanfarria(m, c):
    """Premio: subida de nivel."""
    for i, n in enumerate((72, 76, 79, 84, 88, 91)): m.n("glock", c, i, n, 3, 112); m.n("celesta", c, i, n, 3, 112)
    for q, a, d in ((0, [60, 64, 67], 2), (3, [60, 65, 69], 2), (6, [62, 67, 71], 2), (8, [64, 67, 72], 8)): m.n("bronce", c, q, a, d, 110 + q)
    m.n("tpt", c, 8, 79, 8, 114); m.n("timbal", c, 0, 36, 3, 115); m.n("timbal", c, 8, 36, 6, 118); m.d(c, (0,), CRASH, 110); m.g(c, (0,), BOMBO, 1.25)
def redoble(m, c):
    for i in range(22): m.g(c, (i,), TAMBOR, .14 + .034 * i)
    m.n("tremolo", c, 0, [56, 59, 62, 64], 21.5, 96); m.g(c, (18,), LARGO, .32)

BUCLES = [(intro, 8), (sala, 8), (concurso, 4), (giro, 8), (fiesta, 4), (ultimo, 4), (final, 8)]
TOQUES = [(fanfarria, 16 * PASO + .5), (redoble, 22 * PASO)]

REALCE = {"intro": 2.4, "fanfarria": 1.3, "redoble": 1.35}  # partes con pocos sonidos, que quedan bajas

def exportar(nombre, x):
    x = np.clip(x * REALCE.get(nombre, 1), -.97, .97)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-", "-b:a", "160k", str(DESTINO / f"{nombre}.mp3")],
                   input=(x * 32767).astype("<i2").tobytes(), check=True)

if __name__ == "__main__":
    DESTINO.mkdir(parents=True, exist_ok=True)
    m, cortes, c = Partitura(), [], 0
    for parte, n in BUCLES:
        for k in range(-1, n + 1): parte(m, c + 1 + k, k % n)  # un compás de más a cada lado
        cortes.append((parte.__name__, c + 1, n)); c += n + 3
    toques = []
    for parte, dura in TOQUES: parte(m, c); toques.append((parte.__name__, c, dura)); c += 3
    m.compases = c
    y, compas, mar = m.grabar(.14), 16 * PASO * SR, round(MARGEN * SR)
    for nombre, c, n in cortes:
        a, largo = round(c * compas), round(n * compas)
        x, f = y[a:a + largo].copy(), np.linspace(0, 1, mar)[:, None]
        x[-mar:] = x[-mar:] * (1 - f) + y[a - mar:a] * f  # el final se funde con lo que precede al inicio
        exportar(nombre, np.concatenate([x[-mar:], x, x[:mar]])); print(nombre, n, "compases", round(20 * np.log10(np.sqrt((x ** 2).mean())), 1), "dB")
    for nombre, c, dura in toques:
        a, fin = round(c * compas), round(.4 * SR); x = y[a:a + round(dura * SR)].copy(); x[-fin:] *= np.linspace(1, 0, fin)[:, None]
        exportar(nombre, x); print(nombre, round(dura, 2), "s", round(20 * np.log10(np.sqrt((x ** 2).mean())), 1), "dB")
