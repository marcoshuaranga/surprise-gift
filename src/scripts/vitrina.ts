const vitrina = document.getElementById("vitrina")!;
const activar = document.getElementById("activar") as HTMLButtonElement;
const fichas = [...document.querySelectorAll<HTMLElement>(".ficha")];
const titulos = vitrina.querySelectorAll<HTMLElement>("h2");
let relojes: number[] = [];
const luego = (f: () => void, ms: number) => relojes.push(window.setTimeout(f, ms));

fichas.forEach((f, i) => f.style.setProperty("--orden", String(i)));

function habilitar() {
  activar.disabled = false;
  activar.focus({ preventScroll: true });
}

function parar() {
  relojes.forEach(clearTimeout);
  relojes = [];
}

/** Reparte las cartas boca abajo y las destapa una a una; las ya ganadas salen marcadas. */
export function mostrarVitrina(ronda: number, ganadas: number[], alDestapar: () => void) {
  ocultarVitrina();
  titulos.forEach((t, r) => (t.hidden = r !== ronda));
  fichas.forEach((f, i) => {
    f.classList.toggle("tuya", ganadas.includes(i));
    f.classList.toggle("vista", ganadas.includes(i));
  });
  // Después de la primera vez ya se conocen los productos: va más ágil.
  const ritmo = ronda === 0 ? 480 : 260;
  const porDestapar = fichas.filter((_, i) => !ganadas.includes(i));
  vitrina.hidden = false;
  const inicio = fichas.length * 45 + 900;
  porDestapar.forEach((f, i) => luego(() => { f.classList.add("vista"); alDestapar(); }, inicio + i * ritmo));
  luego(habilitar, inicio + porDestapar.length * ritmo + 500);
}

export const vitrinaLista = () => !activar.disabled;

/** Destapa de una vez las que falten. */
export function destaparTodo() {
  // Insistir con OK no debe reiniciar la espera.
  if (fichas.every((f) => f.classList.contains("vista"))) return;
  parar();
  fichas.forEach((f) => f.classList.add("vista"));
  luego(habilitar, 700);
}

/** Junta las cartas en el centro. */
export function recogerVitrina(): Promise<void> {
  activar.disabled = true;
  for (const f of fichas) {
    const r = f.getBoundingClientRect();
    f.style.setProperty("--dx", `${innerWidth / 2 - r.x - r.width / 2}px`);
    f.style.setProperty("--dy", `${innerHeight / 2 - r.y - r.height / 2}px`);
  }
  vitrina.classList.add("sale");
  return new Promise((r) => setTimeout(r, 850));
}

export function ocultarVitrina() {
  parar();
  vitrina.hidden = true;
  vitrina.classList.remove("sale");
  activar.disabled = true;
  fichas.forEach((f) => f.classList.remove("vista"));
}
