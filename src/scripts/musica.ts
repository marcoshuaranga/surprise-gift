// Reproduce la música grabada (compuesta en herramientas/componer.py).
import { mezcla } from "./sonido";

/** Compases de cada bucle, igual que en componer.py. */
const BUCLES = { intro: 8, sala: 8, concurso: 4, giro: 8, fiesta: 4, ultimo: 4, final: 8 };
export const COMPAS = (60 / 91.5) * 4; // segundos
const MARGEN = 0.25; // música repetida a cada lado, para que el empalme no se note
/** Acompañamiento: sube con el viaje, pero nunca acapara. */
const VOLUMEN: Record<Pista, number> = {
  intro: 0.6, sala: 0.42, concurso: 0.46, giro: 0.44, ultimo: 0.42, fiesta: 0.26, final: 0.28, fanfarria: 0.36, redoble: 0.6,
};

export type Escena = keyof typeof BUCLES;
type Pista = Escena | "fanfarria" | "redoble";

const urls = import.meta.glob<string>("../assets/musica/*.mp3", { eager: true, query: "?url", import: "default" });
const pistas = new Map<Pista, AudioBuffer>();

// Se descarga y decodifica durante la portada; una pista que falle solo deja ese momento sin música.
async function cargar(ruta: string, url: string) {
  const datos = await (await fetch(url)).arrayBuffer();
  const buffer = await new OfflineAudioContext(2, 1, 44100).decodeAudioData(datos);
  pistas.set(ruta.split("/").pop()!.replace(".mp3", "") as Pista, buffer);
}
for (const [ruta, url] of Object.entries(urls)) cargar(ruta, url).catch(() => cargar(ruta, url).catch(() => {}));

/** Una sola pista a la vez. */
let sonando: { pista: Pista; fuente: AudioBufferSourceNode; volumen: GainNode; inicio: number } | undefined;
let deseada: Escena | null = null;
let demora: number;
const RELEVO = 0.2; // segundos: la pista anterior se apaga antes de que entre la nueva

function sonar(pista: Pista | null) {
  const m = mezcla();
  const buffer = pista && pistas.get(pista);
  if (!m || (pista && !buffer)) return;
  const { ctx, entrada } = m;
  const ahora = ctx.currentTime;
  const bucle = pista && pista in BUCLES ? BUCLES[pista as Escena] : 0;
  const cuando = ahora + (sonando ? RELEVO : 0);
  // "sala" entra desde su primer golpe, para marcar que empieza el juego.
  // Todas las partes van al mismo tempo: la nueva entra en el punto del compás donde iba la anterior.
  const fase = sonando && bucle && sonando.pista in BUCLES && pista !== "sala" ? (cuando - sonando.inicio) % COMPAS : 0;
  if (sonando) {
    sonando.volumen.gain.setTargetAtTime(0, ahora, RELEVO / 5);
    sonando.fuente.stop(cuando);
    sonando = undefined;
  }
  if (!pista || !buffer) return;
  const fuente = new AudioBufferSourceNode(ctx, { buffer, loop: bucle > 0, loopStart: MARGEN, loopEnd: MARGEN + bucle * COMPAS });
  const volumen = new GainNode(ctx, { gain: 0 });
  volumen.gain.setTargetAtTime(VOLUMEN[pista], cuando, pista === "intro" ? 0.4 : fase ? 0.06 : 0.004);
  fuente.connect(volumen).connect(entrada);
  fuente.start(cuando, bucle ? MARGEN + fase : 0);
  sonando = { pista, fuente, volumen, inicio: cuando - fase };
}

/** Se reintenta hasta que haya audio y la pista esté lista. */
function actualizar() {
  if (deseada && deseada !== sonando?.pista) sonar(deseada);
}
setInterval(actualizar, 60);

/** Cambia la música; tras = ms de espera para dejar terminar antes un toque. */
export function ponerMusica(escena: Escena | null, tras = 0) {
  clearTimeout(demora);
  deseada = tras ? null : escena;
  if (tras) demora = window.setTimeout(() => (deseada = escena), tras);
  if (!escena) sonar(null);
  else actualizar();
}

/** Toque único: ocupa el lugar de la música hasta que entre la siguiente. */
function toque(pista: Pista) {
  deseada = null;
  sonar(pista);
}
export const fanfarria = () => toque("fanfarria");
export const redoble = () => toque("redoble");
