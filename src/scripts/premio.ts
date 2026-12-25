const $ = (id: string) => document.getElementById(id)!;
const cartas = document.querySelectorAll<HTMLElement>("#premio-cartas .premiada");

// Al quitar "hidden", el navegador reinicia solo todas las animaciones CSS.
export function mostrarPremio(ronda: number) {
  $("premio").hidden = $("destello").hidden = false;
  $("premio-num").textContent = cartas.length === 1 ? "¡Premio!" : ronda + 1 < cartas.length ? `¡Premio ${ronda + 1}!` : "¡El último premio!";
  cartas.forEach((c, i) => (c.hidden = i !== ronda));
  $("seguir").textContent = ronda + 1 < cartas.length ? "Hay más…" : "Ver todos los premios";
}

/** Oscurece todo unos segundos antes de revelar el último premio. */
export async function telon(): Promise<void> {
  $("telon").hidden = false;
  await new Promise((r) => setTimeout(r, 3600));
  $("telon").hidden = true;
}

export function ocultarPremio() {
  $("premio").hidden = $("destello").hidden = true;
}
