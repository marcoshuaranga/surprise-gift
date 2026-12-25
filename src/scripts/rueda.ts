const $ = (id: string) => document.getElementById(id)!;
const rueda = $("rueda");
const puntero = $("puntero");
const boton = $("girar") as HTMLButtonElement;
const ranuras = [...rueda.querySelectorAll<HTMLElement>(".ranura")];
const N = ranuras.length;
const PASO = 360 / N;

let angulo = 0;
let centro = -1;
let golpe = 0;
let girando = false;
let enEspera = false;
let avisar = () => {};

const mod = (a: number, n: number) => ((a % n) + n) % n;
const pausa = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const suave = (t: number) => t * t * (3 - 2 * t);
const frenado = (t: number) => 1 - (1 - t) ** 3.2;

function pintar() {
  rueda.style.transform = `rotate(${angulo}deg)`;
  const nuevo = mod(Math.round(-angulo / PASO), N);
  if (nuevo === centro) return;
  ranuras[centro]?.classList.remove("centro");
  centro = nuevo;
  ranuras[centro]?.classList.add("centro");
  if (girando) {
    golpe = 1;
    avisar();
  }
}

function animar(ms: number, desde: number, hasta: number, curva: (t: number) => number) {
  return new Promise<void>((fin) => {
    const t0 = performance.now();
    const cuadro = (ahora: number) => {
      // El primer cuadro puede traer una hora anterior a t0.
      const t = Math.min(1, Math.max(0, (ahora - t0) / ms));
      angulo = desde + (hasta - desde) * curva(t);
      pintar();
      if (t < 1) requestAnimationFrame(cuadro);
      else fin();
    };
    requestAnimationFrame(cuadro);
  });
}

/**
 * Gira en sentido horario y se detiene en productos[indice]. Resuelve tras la pausa con brillo.
 * Con alSoltar (último giro), gira más tiempo, amaga con quedarse en la carta anterior
 * y avisa cuando empieza a moverse de nuevo, antes de que se vea la ganadora.
 */
export async function girarHasta(indice: number, alSoltar?: () => void): Promise<void> {
  girando = true;
  const inicio = angulo - PASO * 0.5;
  const destino = angulo + 360 * 4 + mod(-indice * PASO - angulo, 360);
  // Se queda casi en el borde de la carta y luego se acomoda: más suspenso.
  const casi = destino + PASO * 0.4 * (Math.random() < 0.5 ? -1 : 1);
  await animar(600, angulo, inicio, suave);
  if (alSoltar) {
    const amago = destino - PASO;
    await animar(12500, inicio, amago, frenado);
    await pausa(1700);
    setTimeout(alSoltar, 500);
    await animar(2400, amago, destino, suave);
  } else {
    await animar(9000, inicio, casi, frenado);
    await pausa(350);
    await animar(600, casi, destino, suave);
  }
  angulo = mod(destino, 360);
  girando = false;
  const ganadora = ranuras[indice];
  ganadora?.classList.add("parada");
  await pausa(800);
  ganadora?.classList.remove("parada");
}

/** Atenúa el producto en todas las ranuras donde se repite. */
export function marcarGanada(indice: number) {
  for (const r of ranuras) if (Number(r.dataset.indice) === indice) r.classList.add("ganada");
}

export function limpiarGanadas() {
  for (const r of ranuras) r.classList.remove("ganada");
}

export function permitirGiro(si: boolean) {
  enEspera = si;
  boton.disabled = !si;
  boton.textContent = document.body.classList.contains("ultima") ? "Último giro" : "Girar";
}

export function alPasarCarta(cb: () => void) {
  avisar = cb;
}

// Ambiente: deriva lenta en espera y rebote del puntero.
let antes = performance.now();
function ambiente(ahora: number) {
  const dt = Math.min(0.05, Math.max(0, (ahora - antes) / 1000));
  antes = ahora;
  if (enEspera && !girando) {
    angulo += dt * 2.5;
    pintar();
  }
  golpe *= Math.exp(-dt * 14);
  puntero.style.transform = `rotate(${golpe * 16}deg)`;
  requestAnimationFrame(ambiente);
}
pintar();
requestAnimationFrame(ambiente);
