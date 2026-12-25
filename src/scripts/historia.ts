const $ = (id: string) => document.getElementById(id)!;
const rondas = [...document.querySelectorAll("#frases .ronda")].map((r) => [...r.querySelectorAll<HTMLElement>(".frase")]);
let ronda = 0;
let actual = -1; // -1: portada

function pintar() {
  $("portada").hidden = actual >= 0;
  $("pista").hidden = actual < 0;
  rondas.forEach((frases, r) => frases.forEach((f, i) => (f.hidden = r !== ronda || i !== actual)));
}

/** Pasa a la siguiente frase; devuelve false cuando ya no quedan. */
export function siguienteFrase(): boolean {
  if (actual + 1 >= rondas[ronda]!.length) return false;
  actual++;
  pintar();
  return true;
}

/** La primera ronda abre con la portada; las demás, directo con su primera frase. */
export function mostrarHistoria(nueva: number) {
  ronda = nueva;
  actual = ronda === 0 ? -1 : 0;
  pintar();
  $("historia").hidden = false;
}

export function ocultarHistoria() {
  $("historia").hidden = true;
}
