const huecos = document.querySelectorAll<HTMLElement>("#bandeja .hueco");

function marcar(hueco: HTMLElement | undefined, lleno: boolean) {
  if (!hueco) return;
  hueco.classList.toggle("lleno", lleno);
  hueco.querySelector<HTMLElement>(".numero")!.hidden = lleno;
  hueco.querySelector<HTMLElement>(".mini")!.hidden = !lleno;
}

export const llenarHueco = (ronda: number) => marcar(huecos[ronda], true);
export const limpiarBandeja = () => huecos.forEach((h) => marcar(h, false));
