export type Tipo = "trineo" | "baston" | "copos";
const cortina = document.getElementById("cortina")!;
const espera = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Cruza un panel navideño; llama a alCubrir cuando tapa toda la pantalla. */
export async function correrCortina(tipo: Tipo, alCubrir: () => void) {
  cortina.dataset.tipo = tipo;
  cortina.hidden = false;
  await espera(1200); // 57 % del recorrido de 2,1 s
  alCubrir();
  await espera(900);
  cortina.hidden = true;
}
