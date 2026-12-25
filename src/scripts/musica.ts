// Música original de concurso, sintetizada paso a paso. Solo el villancico final (Jingle Bells, 1857) es ajeno y de dominio público.
import { mezcla } from "./sonido";

export type Escena = "misterio" | "sala" | "giro" | "ultimo" | "fiesta" | "villancico";
interface Banda { ctx: AudioContext; bus: GainNode; ruido: AudioBuffer }
type Paso = (b: Banda, t: number, paso: number, compas: number) => void;

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

function tono(b: Banda, midi: number, t: number, dura: number, vol: number, tipo: OscillatorType = "triangle", cae = 0) {
  const o = new OscillatorNode(b.ctx, { type: tipo, frequency: hz(midi) });
  const g = new GainNode(b.ctx, { gain: 0 });
  if (cae) o.frequency.exponentialRampToValueAtTime(cae, t + dura);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0008, t + dura);
  o.connect(g).connect(b.bus);
  o.start(t);
  o.stop(t + dura + 0.02);
}
function marimba(b: Banda, midi: number, t: number, vol: number) {
  tono(b, midi, t, 0.34, vol, "sine");
  tono(b, midi + 24, t, 0.08, vol * 0.35, "sine");
}
function campana(b: Banda, midi: number, t: number, vol: number, dura = 0.9) {
  tono(b, midi, t, dura, vol, "sine");
  tono(b, midi + 19, t, dura * 0.5, vol * 0.25, "sine");
}
const bombo = (b: Banda, t: number, vol = 0.5) => tono(b, 48, t, 0.2, vol, "sine", 42);
function golpe(b: Banda, t: number, vol: number, dura: number, corte: number) {
  const s = new AudioBufferSourceNode(b.ctx, { buffer: b.ruido });
  const f = new BiquadFilterNode(b.ctx, { type: "highpass", frequency: corte });
  const g = new GainNode(b.ctx, { gain: vol });
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0008, t + dura);
  s.connect(f).connect(g).connect(b.bus);
  s.start(t, Math.random() * 0.2, dura);
}
const plato = (b: Banda, t: number, vol = 0.07) => golpe(b, t, vol, 0.05, 7000);
const palmada = (b: Banda, t: number, vol = 0.16) => golpe(b, t, vol, 0.13, 1600);

const LAm = [57, 60, 64], FA = [53, 57, 60], REm = [50, 53, 57], MI = [52, 56, 59], DO = [48, 52, 55], SOL = [55, 59, 62];
const acorde = (serie: number[][], compas: number) => serie[compas % serie.length]!;

/** Intriga suave para las frases. */
const misterio: Paso = (b, t, p, c) => {
  const a = acorde([LAm, FA, REm, MI], c);
  if (p === 0 || p === 10) tono(b, a[0]! - 12, t, 0.9, 0.2);
  if (p % 2 === 0) campana(b, a[[0, 1, 2, 1, 0, 2, 1, 2][p / 2]!]! + 12 + (p === 8 ? 12 : 0), t, 0.075);
  if (p % 8 === 4) plato(b, t, 0.03);
};

/** Sala de espera de concurso, saltarina. */
const RIFF: (number | null)[][] = [
  [2, null, null, 1, null, 2, null, null, 3, null, 2, null, 1, null, null, null],
  [2, null, null, 1, null, 0, null, null, 1, null, null, 2, null, null, 3, null],
];
const sala: Paso = (b, t, p, c) => {
  const a = acorde([DO, LAm.map((n) => n - 12), FA, SOL.map((n) => n - 12)], c);
  if ([0, 3, 6, 8, 11, 14].includes(p)) tono(b, a[p === 6 || p === 14 ? 2 : 0]! - 12, t, 0.16, 0.26);
  const n = RIFF[c % 2]![p];
  if (n != null) marimba(b, (n === 3 ? a[0]! + 12 : a[n]!) + 24, t, 0.15);
  if (p % 8 === 0) bombo(b, t, 0.4);
  if (p % 8 === 4) palmada(b, t, 0.1);
  if (p % 4 === 2) plato(b, t);
};

/** Cuenta regresiva mientras gira; sube de intensidad. */
const giro: Paso = (b, t, p, c) => {
  const a = acorde([LAm, LAm, FA, SOL], c);
  if (p % 2 === 0) tono(b, a[0]! - 24 + (p % 4 === 2 ? 12 : 0), t, 0.13, 0.13, "sawtooth");
  if (p % 4 === 0) bombo(b, t, 0.45);
  if (p % 4 === 2) plato(b, t, 0.09);
  const sube = c >= 4 ? 12 : 0;
  if (c < 2 ? p % 4 === 0 : p % 2 === 0) marimba(b, a[(p >> 1) % 3]! + 12 + sube, t, 0.11);
  if (c >= 3 && p % 8 === 4) palmada(b, t, 0.12);
};

/** Último giro: latidos, reloj y un zumbido grave. */
const ultimo: Paso = (b, t, p, c) => {
  if (p === 0 || p === 8) tono(b, 45, t, 0.28, 0.7, "sine", 40);
  if (p === 3 || p === 11) tono(b, 43, t, 0.3, 0.5, "sine", 36);
  if (p % 4 === 0) tono(b, p % 8 ? 91 : 96, t, 0.04, 0.05, "square");
  if (p === 0) {
    tono(b, c % 2 ? 46 : 45, t, 2.1, 0.09, "sawtooth");
    campana(b, [69, 70, 72, 70][c % 4]!, t, 0.08, 1.8);
  }
};

/** Celebración entre premios. */
const fiesta: Paso = (b, t, p, c) => {
  const a = acorde([DO, FA, SOL.map((n) => n - 12), DO], c);
  if (p % 4 === 0) bombo(b, t, 0.42);
  if (p % 8 === 4) palmada(b, t);
  if (p % 4 === 2) plato(b, t, 0.08);
  if (p % 4 === 2) tono(b, a[0]! - 12, t, 0.15, 0.25);
  if ([0, 3, 6, 10, 12].includes(p)) a.forEach((n) => tono(b, n + 12, t, 0.14, 0.045, "sawtooth"));
  if ([0, 3, 6, 8, 12, 14].includes(p)) marimba(b, a[(p + c) % 3]! + 24, t, 0.13);
};

// Una casilla por corchea; 0 = se mantiene la nota.
const JINGLE = [
  [64, 0, 64, 0, 64, 0, 0, 0], [64, 0, 64, 0, 64, 0, 0, 0], [64, 0, 67, 0, 60, 0, 0, 62], [64, 0, 0, 0, 0, 0, 0, 0],
  [65, 0, 65, 0, 65, 0, 0, 65], [65, 0, 64, 0, 64, 0, 64, 64], [64, 0, 62, 0, 62, 0, 64, 0], [62, 0, 0, 0, 67, 0, 0, 0],
  [64, 0, 64, 0, 64, 0, 0, 0], [64, 0, 64, 0, 64, 0, 0, 0], [64, 0, 67, 0, 60, 0, 0, 62], [64, 0, 0, 0, 0, 0, 0, 0],
  [65, 0, 65, 0, 65, 0, 0, 65], [65, 0, 64, 0, 64, 0, 64, 64], [67, 0, 67, 0, 65, 0, 62, 0], [60, 0, 0, 0, 0, 0, 0, 0],
];
const BAJO = [48, 48, 48, 48, 53, 48, 50, 43, 48, 48, 48, 48, 53, 48, 43, 48];
const villancico: Paso = (b, t, p, c) => {
  const nota = JINGLE[c % 16]![p]!;
  const bajo = BAJO[c % 16]!;
  if (nota) {
    campana(b, nota + 12, t, 0.15, 0.6);
    marimba(b, nota, t, 0.12);
  }
  if (p === 0) tono(b, bajo - 12, t, 0.3, 0.28);
  if (p === 4) tono(b, bajo - 5, t, 0.3, 0.22);
  if (p % 4 === 0) bombo(b, t, 0.3);
  if (p % 4 === 2) palmada(b, t, 0.08);
  if (p % 2 === 0) plato(b, t, 0.1);
};

// [función, segundos por paso, pasos por compás, volumen]
const ESCENAS: Record<Escena, [Paso, number, number, number]> = {
  misterio: [misterio, 60 / 88 / 4, 16, 0.75],
  sala: [sala, 60 / 116 / 4, 16, 0.85],
  giro: [giro, 60 / 138 / 4, 16, 0.65],
  ultimo: [ultimo, 60 / 109 / 4, 16, 0.85],
  fiesta: [fiesta, 60 / 124 / 4, 16, 0.55],
  villancico: [villancico, 0.15, 8, 0.7],
};

let deseada: Escena | null = null;
let sonando: Escena | null = null;
let banda: Banda | undefined;
let ruido: AudioBuffer | undefined;
let paso = 0;
let proximo = 0;
let demora: number;

/** Cambia la música; tras = ms de espera para dejar oír antes un efecto. */
export function ponerMusica(escena: Escena | null, tras = 0) {
  clearTimeout(demora);
  if (!tras) {
    deseada = escena;
    return;
  }
  deseada = null;
  demora = window.setTimeout(() => (deseada = escena), tras);
}

function ruidoBlanco(ctx: AudioContext) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

setInterval(() => {
  const m = mezcla();
  if (!m) return;
  const { ctx, entrada } = m;
  if (deseada !== sonando) {
    if (banda) {
      const viejo = banda.bus;
      viejo.gain.setTargetAtTime(0, ctx.currentTime, 0.09);
      setTimeout(() => viejo.disconnect(), 700);
      banda = undefined;
    }
    sonando = deseada;
    if (sonando) {
      ruido ??= ruidoBlanco(ctx);
      const bus = new GainNode(ctx, { gain: ESCENAS[sonando][3] });
      bus.connect(entrada);
      banda = { ctx, bus, ruido };
      paso = 0;
      proximo = ctx.currentTime + 0.06;
    }
  }
  if (!banda || !sonando) return;
  const [tocar, dura, porCompas] = ESCENAS[sonando];
  // Tras una pausa larga (pestaña oculta) no se recuperan las notas perdidas.
  if (proximo < ctx.currentTime - 0.1) proximo = ctx.currentTime + 0.05;
  // Se programa por adelantado para que un tirón de la animación no corte la música.
  while (proximo < ctx.currentTime + 0.3 && !document.hidden) {
    tocar(banda, proximo, paso % porCompas, Math.floor(paso / porCompas));
    paso++;
    proximo += dura;
  }
}, 60);
