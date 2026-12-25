const vitrina = document.getElementById("vitrina")!;
const activar = document.getElementById("activar") as HTMLButtonElement;
const fichas = [...document.querySelectorAll<HTMLElement>(".ficha")];
let relojes: number[] = [];
const luego = (f: () => void, ms: number) => relojes.push(window.setTimeout(f, ms));

fichas.forEach((f, i) => f.style.setProperty("--orden", String(i)));

function parar() {
  relojes.forEach(clearTimeout);
  relojes = [];
}

/** Reparte las cartas boca abajo y las destapa una a una. */
export function mostrarVitrina(alDestapar: () => void) {
  ocultarVitrina();
  vitrina.hidden = false;
  const inicio = fichas.length * 45 + 900;
  fichas.forEach((f, i) => luego(() => { f.classList.add("vista"); alDestapar(); }, inicio + i * 480));
  luego(() => (activar.disabled = false), inicio + fichas.length * 480 + 500);
}

export const vitrinaLista = () => !activar.disabled;

/** Destapa de una vez las que falten. */
export function destaparTodo() {
  parar();
  fichas.forEach((f) => f.classList.add("vista"));
  luego(() => (activar.disabled = false), 700);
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
