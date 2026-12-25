const VOLUMEN = 0.9;
let audio: AudioContext | undefined;
let entrada: AudioNode;
let maestro: GainNode;
let fondo: GainNode; // por aquí pasa la música, que cede ante los efectos
let silencio = false;

/** Llamar desde un clic o una tecla: el navegador no permite sonar antes. */
export function iniciarAudio() {
  try {
    if (!audio) {
      const nuevo = new AudioContext();
      const limitador = new DynamicsCompressorNode(nuevo, {
        threshold: -12, knee: 6, ratio: 20, attack: 0.002, release: 0.15,
      });
      // La ganancia va después: el compresor sube el nivel por su cuenta.
      maestro = new GainNode(nuevo, { gain: silencio ? 0 : VOLUMEN });
      limitador.connect(maestro).connect(nuevo.destination);
      entrada = limitador;
      fondo = new GainNode(nuevo);
      fondo.connect(limitador);
      audio = nuevo;
    }
    if (audio.state !== "running") audio.resume().catch(() => {});
  } catch {
    // Sin audio disponible, la ruleta sigue en silencio.
  }
}

/** Salida común para la música; undefined mientras no se pueda sonar. */
export const mezcla = () => (audio?.state === "running" ? { ctx: audio, entrada: fondo } : undefined);

function nota(frecuencia: number, cuando: number, dura: number, tipo: OscillatorType, volumen: number, hasta = frecuencia) {
  if (audio?.state !== "running") return;
  const t = audio.currentTime + cuando;
  const oscilador = new OscillatorNode(audio, { type: tipo, frequency: frecuencia });
  const envolvente = new GainNode(audio, { gain: 0 });
  oscilador.frequency.setValueAtTime(frecuencia, t);
  oscilador.frequency.exponentialRampToValueAtTime(hasta, t + dura);
  envolvente.gain.setValueAtTime(0, t);
  envolvente.gain.linearRampToValueAtTime(volumen, t + 0.003);
  envolvente.gain.exponentialRampToValueAtTime(0.001, t + dura);
  oscilador.connect(envolvente).connect(entrada);
  oscilador.start(t);
  oscilador.stop(t + dura);
}

/** Baja la música a esa fracción mientras dura el efecto y luego la devuelve. */
function ceder(nivel: number, dura: number) {
  if (audio?.state !== "running") return;
  const t = audio.currentTime;
  fondo.gain.cancelScheduledValues(t);
  fondo.gain.setTargetAtTime(nivel, t, 0.05);
  fondo.gain.setTargetAtTime(1, t + dura, 0.12);
}

/** Una carta pasa bajo la flecha. */
export function tic() {
  ceder(0.75, 0.25);
  nota(1100, 0, 0.045, "triangle", 0.13);
}

/** Cascabeles al pasar una cortina; callan antes de que tape la pantalla (1,2 s). */
export function cascabeles() {
  ceder(0.4, 0.85);
  for (let i = 0; i < 7; i++) {
    const fuerte = i % 2 ? 0.025 : 0.045;
    nota(2637, i * 0.15, 0.12, "triangle", fuerte);
    nota(3520, i * 0.15 + 0.015, 0.1, "triangle", fuerte * 0.7);
  }
}

/** Fuego artificial lejano. */
export function estallido() {
  nota(110, 0, 0.4, "sine", 0.16, 36);
}

export function alternarSilencio() {
  silencio = !silencio;
  if (audio) maestro.gain.setTargetAtTime(silencio ? 0 : VOLUMEN, audio.currentTime, 0.01);
}
