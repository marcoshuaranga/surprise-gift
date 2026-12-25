const VOLUMEN = 0.9;
let audio: AudioContext | undefined;
let entrada: AudioNode;
let maestro: GainNode;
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
      audio = nuevo;
    }
    if (audio.state !== "running") audio.resume().catch(() => {});
  } catch {
    // Sin audio disponible, la ruleta sigue en silencio.
  }
}

/** Salida común para la música; undefined mientras no se pueda sonar. */
export const mezcla = () => (audio?.state === "running" ? { ctx: audio, entrada } : undefined);

export function alternarSilencio() {
  silencio = !silencio;
  if (audio) maestro.gain.setTargetAtTime(silencio ? 0 : VOLUMEN, audio.currentTime, 0.01);
}
