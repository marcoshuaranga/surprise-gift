const $ = (id: string) => document.getElementById(id)!;
const frases = document.querySelectorAll<HTMLElement>(".frase");
let actual = -1; // -1: portada

function pintar() {
  $("portada").hidden = actual >= 0;
  $("pista").hidden = actual < 0;
  frases.forEach((f, i) => (f.hidden = i !== actual));
}

/** Pasa a la siguiente frase; devuelve false cuando ya no quedan. */
export function siguienteFrase(): boolean {
  if (actual + 1 >= frases.length) return false;
  actual++;
  pintar();
  return true;
}

export function mostrarPortada() {
  actual = -1;
  pintar();
  $("historia").hidden = false;
}

export function ocultarHistoria() {
  $("historia").hidden = true;
}
