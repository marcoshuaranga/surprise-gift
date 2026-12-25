// Reproduce la música grabada (compuesta en herramientas/componer.py).
import { mezcla } from "./sonido";

/** Duración exacta de cada bucle, en segundos: la imprime componer.py. */
const BUCLES = { intro: 17.142857, sala: 16, giro: 13.913043, ultimo: 17.142857, fiesta: 15.238095, villancico: 17.142857 };
const MARGEN = 0.25; // música repetida a cada lado, para que el empalme no se note
const VOLUMEN = 0.62;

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

let deseada: Escena | null = null;
let sonando: { escena: Escena; fuente: AudioBufferSourceNode; volumen: GainNode } | undefined;
let demora: number;

/** Pone al día lo que suena; se reintenta hasta que haya audio y la pista esté lista. */
function actualizar() {
  const m = mezcla();
  if (!m || deseada === (sonando?.escena ?? null)) return;
  const { ctx, entrada } = m;
  const buffer = deseada && pistas.get(deseada);
  if (deseada && !buffer) return;
  if (sonando) {
    sonando.volumen.gain.setTargetAtTime(0, ctx.currentTime, 0.06);
    sonando.fuente.stop(ctx.currentTime + 0.5);
    sonando = undefined;
  }
  if (!deseada || !buffer) return;
  const fuente = new AudioBufferSourceNode(ctx, { buffer, loop: true, loopStart: MARGEN, loopEnd: MARGEN + BUCLES[deseada] });
  const volumen = new GainNode(ctx, { gain: VOLUMEN });
  fuente.connect(volumen).connect(entrada);
  fuente.start(0, MARGEN);
  sonando = { escena: deseada, fuente, volumen };
}
setInterval(actualizar, 60);

/** Cambia la música; tras = ms de espera para dejar oír antes un toque. */
export function ponerMusica(escena: Escena | null, tras = 0) {
  clearTimeout(demora);
  deseada = tras ? null : escena;
  if (tras) demora = window.setTimeout(() => (deseada = escena), tras);
  actualizar();
}

function toque(pista: Pista, volumen: number) {
  const m = mezcla();
  const buffer = pistas.get(pista);
  if (!m || !buffer) return;
  const fuente = new AudioBufferSourceNode(m.ctx, { buffer });
  fuente.connect(new GainNode(m.ctx, { gain: volumen })).connect(m.entrada);
  fuente.start();
}
export const fanfarria = () => toque("fanfarria", 0.8);
export const redoble = () => toque("redoble", 0.9);
