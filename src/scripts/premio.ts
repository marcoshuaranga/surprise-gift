const $ = (id: string) => document.getElementById(id)!;
const cartas = document.querySelectorAll<HTMLElement>("#premio-cartas .premiada");

// Al quitar "hidden", el navegador reinicia solo todas las animaciones CSS.
export function mostrarPremio(ronda: number) {
  $("premio").hidden = $("destello").hidden = false;
  $("premio-num").textContent = cartas.length > 1 ? `¡Premio ${ronda + 1}!` : "¡Premio!";
  cartas.forEach((c, i) => (c.hidden = i !== ronda));
  $("seguir").textContent = ronda + 1 < cartas.length ? "Siguiente giro" : "Ver todos los premios";
}

export function ocultarPremio() {
  $("premio").hidden = $("destello").hidden = true;
}
