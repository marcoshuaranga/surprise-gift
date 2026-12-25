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

function nota(
  frecuencia: number, cuando: number, dura: number,
  tipo: OscillatorType, volumen: number, hasta = frecuencia,
) {
  // Con el audio suspendido las notas se acumularían y sonarían de golpe.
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

export function tic() {
  nota(1100, 0, 0.045, "square", 0.12);
}

/** Latido grave para la presentación. */
export function latido() {
  nota(75, 0, 0.22, "sine", 0.9, 45);
  nota(65, 0.28, 0.3, "sine", 0.7, 38);
}

/** Cascabeles del trineo. */
export function cascabeles() {
  for (let i = 0; i < 12; i++) {
    const t = i * 0.15;
    const fuerte = i % 2 ? 0.05 : 0.09;
    nota(2637, t, 0.12, "triangle", fuerte);
    nota(3520, t + 0.015, 0.1, "triangle", fuerte * 0.7);
    nota(4435, t + 0.03, 0.08, "sine", fuerte * 0.5);
  }
}

export function cohete() {
  nota(500, 0, 0.7, "sine", 0.035, 1700);
}

export function estallido() {
  nota(120, 0, 0.5, "sine", 0.45, 32);
  for (let i = 0; i < 7; i++) nota(1500 + Math.random() * 2500, 0.08 + Math.random() * 0.5, 0.03, "square", 0.025);
}

/** Redoble que crece durante unos 3,4 s. */
export function redoble() {
  for (let t = 0; t < 3.4; t += 0.06) nota(150 + Math.random() * 30, t, 0.07, "triangle", 0.06 + t * 0.12, 90);
}

/** Barrido ascendente al aparecer la ruleta. */
export function barrido() {
  nota(120, 0, 0.85, "sawtooth", 0.12, 900);
  nota(160, 0.85, 0.9, "sine", 0.8, 35);
}

export function fanfarria() {
  nota(160, 0, 0.9, "sine", 0.8, 35); // golpe grave
  [523, 659, 784].forEach((f, i) => nota(f, 0.1 + i * 0.12, 0.22, "sawtooth", 0.09));
  [523, 659, 784, 1047].forEach((f) => nota(f, 0.48, 1.4, "sawtooth", 0.06));
}

export function alternarSilencio() {
  silencio = !silencio;
  if (audio) maestro.gain.setTargetAtTime(silencio ? 0 : VOLUMEN, audio.currentTime, 0.01);
}
