import { ganadores } from "../data/productos";
import { alPasarCarta, girarHasta, limpiarGanadas, marcarGanada, permitirGiro } from "./rueda";
import { limpiarBandeja, llenarHueco } from "./bandeja";
import { mostrarPremio, ocultarPremio } from "./premio";
import { mostrarFinal, ocultarFinal } from "./final";
import { explosion, limpiarConfeti } from "./confeti";
import { alternarSilencio, fanfarria, iniciarAudio, tic } from "./sonido";

type Estado = "espera" | "girando" | "revelando" | "premio" | "final";
let ronda = 0;
let estado: Estado;
let pidioPantalla = false;
const boton = (id: string) => document.getElementById(id) as HTMLButtonElement;

function pantallaCompleta() {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.()?.catch(() => {});
}

function pasarA(nuevo: Estado) {
  estado = document.body.dataset.estado = nuevo;
  permitirGiro(nuevo === "espera");
}

async function girar() {
  if (estado !== "espera") return;
  pasarA("girando");
  iniciarAudio();
  if (!pidioPantalla) {
    // En TV no hay tecla F: el primer giro intenta pasar a pantalla completa.
    pidioPantalla = true;
    pantallaCompleta();
  }
  const indice = ganadores[ronda]! - 1;
  await girarHasta(indice);
  marcarGanada(indice);
  pasarA("revelando");
  mostrarPremio(ronda);
  fanfarria();
  explosion();
  // Evita saltarse el premio con una pulsación de más.
  setTimeout(() => pasarA("premio"), 1800);
}

function seguir() {
  if (estado !== "premio") return;
  ocultarPremio();
  llenarHueco(ronda);
  if (++ronda < ganadores.length) return pasarA("espera");
  pasarA("final");
  mostrarFinal();
  fanfarria();
  explosion();
  // Con control remoto, OK reinicia; la espera evita hacerlo sin querer.
  setTimeout(() => { if (estado === "final") boton("reiniciar").focus(); }, 5000);
}

function reiniciar() {
  if (estado === "girando" || estado === "revelando") return;
  ocultarPremio();
  ocultarFinal();
  limpiarGanadas();
  limpiarBandeja();
  limpiarConfeti();
  ronda = 0;
  pasarA("espera");
}

alPasarCarta(tic);
boton("girar").onclick = girar;
boton("seguir").onclick = seguir;
boton("reiniciar").onclick = reiniciar;

addEventListener("keydown", (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  const tecla = e.key.toLowerCase();
  // Enter: botón OK de la TV. AvPág: controles de presentación.
  if ([" ", "enter", "pagedown"].includes(tecla)) {
    if (estado === "final" && document.activeElement === boton("reiniciar")) return;
    e.preventDefault();
    if (estado === "premio") seguir();
    else girar();
  } else if (tecla === "f") {
    if (document.fullscreenElement) document.exitFullscreen();
    else pantallaCompleta();
  } else if (tecla === "m") alternarSilencio();
  else if (tecla === "r") reiniciar();
});

let reloj: number;
addEventListener("mousemove", () => {
  document.body.classList.remove("quieto");
  clearTimeout(reloj);
  reloj = window.setTimeout(() => document.body.classList.add("quieto"), 2500);
});

pasarA("espera");
