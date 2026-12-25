import { ganadores } from "../data/productos";
import { alPasarCarta, girarHasta, limpiarGanadas, marcarGanada, permitirGiro } from "./rueda";
import { limpiarBandeja, llenarHueco } from "./bandeja";
import { mostrarPremio, ocultarPremio, telon } from "./premio";
import { mostrarFinal, ocultarFinal } from "./final";
import { explosion, limpiarConfeti } from "./confeti";
import { mostrarHistoria, ocultarHistoria, siguienteFrase } from "./historia";
import { destaparTodo, mostrarVitrina, ocultarVitrina, recogerVitrina, vitrinaLista } from "./vitrina";
import { correrCortina, type Tipo } from "./cortina";
import { fuegos, limpiarFuegos } from "./fuegos";
import { rafaga } from "./nieve";
import { alternarSilencio, barrido, cascabeles, fanfarria, iniciarAudio, latido, redoble, tic } from "./sonido";

type Estado = "historia" | "vitrina" | "entrando" | "espera" | "girando" | "revelando" | "premio" | "final";
let ronda = 0;
let estado: Estado;
let pidioPantalla = false;
const boton = (id: string) => document.getElementById(id) as HTMLButtonElement;

function pantallaCompleta() {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.()?.catch(() => {});
}

/** Con un solo premio no hay secuencia especial. */
const esUltima = () => ganadores.length > 1 && ronda === ganadores.length - 1;

function pasarA(nuevo: Estado) {
  estado = document.body.dataset.estado = nuevo;
  document.body.classList.toggle("ultima", esUltima() && nuevo !== "final");
  permitirGiro(nuevo === "espera");
}

function transicion(tipo: Tipo, alCubrir: () => void) {
  cascabeles();
  return correrCortina(tipo, alCubrir);
}

async function avanzarHistoria() {
  if (estado !== "historia") return;
  iniciarAudio();
  if (!pidioPantalla) {
    // En TV no hay tecla F: la primera pulsación intenta pasar a pantalla completa.
    pidioPantalla = true;
    pantallaCompleta();
  }
  if (siguienteFrase()) {
    rafaga();
    return latido();
  }
  pasarA("entrando");
  if (ronda > 0 && !esUltima()) {
    // Giro intermedio: sin vitrina, para no alargar la espera.
    barrido();
    ocultarHistoria();
    return entrarRuleta(1300);
  }
  await transicion("trineo", () => {
    mostrarVitrina(ronda, ganadores.slice(0, ronda).map((g) => g - 1), tic);
    ocultarHistoria();
  });
  pasarA("vitrina");
}

/** Sube la rueda y habilita el giro tras ms. */
function entrarRuleta(ms: number) {
  document.body.classList.add("entra");
  setTimeout(() => {
    document.body.classList.remove("entra");
    pasarA("espera");
  }, ms);
}

async function activarRuleta() {
  if (estado !== "vitrina") return;
  if (!vitrinaLista()) return destaparTodo();
  pasarA("entrando");
  barrido();
  await recogerVitrina();
  await transicion("baston", () => {
    ocultarVitrina();
    document.body.classList.add("entra");
  });
  entrarRuleta(450);
}

async function girar() {
  if (estado !== "espera") return;
  pasarA("girando");
  iniciarAudio();
  const indice = ganadores[ronda]! - 1;
  const ultima = esUltima();
  if (ultima) {
    const latir = setInterval(latido, 1100);
    // El telón cae a mitad del amago: la carta ganadora no se ve hasta el premio.
    let caida = Promise.resolve();
    await girarHasta(indice, () => {
      clearInterval(latir);
      redoble();
      caida = telon();
    });
    await caida;
  } else await girarHasta(indice);
  marcarGanada(indice);
  pasarA("revelando");
  mostrarPremio(ronda);
  fanfarria();
  explosion();
  fuegos(ultima ? 7000 : 4000);
  if (ultima) setTimeout(explosion, 1000);
  // Evita saltarse el premio con una pulsación de más.
  setTimeout(() => pasarA("premio"), 1800);
}

async function seguir() {
  if (estado !== "premio") return;
  pasarA("entrando");
  const quedan = ronda + 1 < ganadores.length;
  await transicion(quedan ? "copos" : "baston", () => {
    ocultarPremio();
    limpiarConfeti();
    limpiarFuegos();
    llenarHueco(ronda);
    ronda++;
    // Cada premio repite la antesala completa para recuperar el suspenso.
    if (quedan) mostrarHistoria(ronda);
    else mostrarFinal();
  });
  if (quedan) {
    latido();
    return pasarA("historia");
  }
  pasarA("final");
  fanfarria();
  explosion();
  fuegos(20000, true);
  // Con control remoto, OK reinicia; la espera evita hacerlo sin querer.
  setTimeout(() => { if (estado === "final") boton("reiniciar").focus(); }, 5000);
}

function reiniciar() {
  if (estado === "entrando" || estado === "girando" || estado === "revelando") return;
  ocultarPremio();
  ocultarFinal();
  limpiarGanadas();
  limpiarBandeja();
  limpiarConfeti();
  limpiarFuegos();
  ocultarVitrina();
  ronda = 0;
  mostrarHistoria(0);
  pasarA("historia");
}

// Deja las fotos decodificadas durante la portada: si no, una carta puede destaparse en blanco.
for (const img of document.images) img.decode().catch(() => {});

alPasarCarta(tic);
document.getElementById("historia")!.onclick = avanzarHistoria;
// Tocar en cualquier parte destapa lo que falte; activar requiere el botón.
document.getElementById("vitrina")!.onclick = (e) => {
  if (e.target === boton("activar") || !vitrinaLista()) activarRuleta();
};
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
    if (estado === "historia") avanzarHistoria();
    else if (estado === "vitrina") activarRuleta();
    else if (estado === "premio") seguir();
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

pasarA("historia");
