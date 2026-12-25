import { ganadores } from "../data/productos";
import { alPasarCarta, girarHasta, limpiarGanadas, marcarGanada, permitirGiro } from "./rueda";
import { limpiarBandeja, llenarHueco } from "./bandeja";
import { mostrarPremio, ocultarPremio, telon } from "./premio";
import { mostrarFinal, ocultarFinal } from "./final";
import { explosion, limpiarConfeti } from "./confeti";
import { mostrarHistoria, ocultarHistoria, siguienteFrase } from "./historia";
import { destaparTodo, mostrarVitrina, ocultarVitrina, recogerVitrina, vitrinaLista } from "./vitrina";
import { escucharControl } from "./control";
import { correrCortina, type Tipo } from "./cortina";
import { COMPAS, fanfarria, ponerMusica, redoble, type Escena } from "./musica";
import { fuegos, limpiarFuegos } from "./fuegos";
import { rafaga } from "./nieve";
import { alternarSilencio, barrido, cascabeles, iniciarAudio, tic } from "./sonido";

type Estado = "historia" | "vitrina" | "entrando" | "espera" | "girando" | "revelando" | "premio" | "final";
let ronda = 0;
let estado: Estado;
let finalListo = false;

/** Con un solo premio no hay secuencia especial. */
const esUltima = () => ganadores.length > 1 && ronda === ganadores.length - 1;

/** Cada momento tiene su música; "entrando" conserva la anterior. */
function sonarSegun(momento: Estado) {
  if (momento === "entrando") return;
  if (momento === "revelando") return ponerMusica(null);
  const escenas: Record<string, Escena> = {
    historia: "intro",
    vitrina: "sala",
    espera: esUltima() ? "ultimo" : "concurso",
    girando: esUltima() ? "ultimo" : "giro",
    premio: "fiesta",
    final: "final",
  };
  // La fanfarria dura un compás; en "premio" ya pasaron 1,8 s de ella.
  const tras = { premio: COMPAS * 1000 - 1800, final: COMPAS * 1000 }[momento as string] ?? 0;
  ponerMusica(escenas[momento]!, tras);
}

function pasarA(nuevo: Estado) {
  estado = document.body.dataset.estado = nuevo;
  document.body.classList.toggle("ultima", esUltima() && nuevo !== "final");
  permitirGiro(nuevo === "espera");
  sonarSegun(nuevo);
  // Muchas TV solo envían OK si hay algo enfocado.
  const foco = { historia: "historia", vitrina: "activar", espera: "girar", premio: "seguir", final: "reiniciar" }[nuevo as string];
  if (foco) document.getElementById(foco)?.focus({ preventScroll: true });
}

function transicion(tipo: Tipo, alCubrir: () => void) {
  cascabeles();
  return correrCortina(tipo, alCubrir);
}

async function avanzarHistoria() {
  if (estado !== "historia") return;
  iniciarAudio();
  if (siguienteFrase()) {
    return rafaga();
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
    // El telón cae a mitad del amago: la carta ganadora no se ve hasta el premio.
    let caida = Promise.resolve();
    await girarHasta(indice, () => {
      ponerMusica(null);
      redoble();
      caida = telon();
    });
    await caida;
  } else await girarHasta(indice);
  marcarGanada(indice);
  pasarA("revelando");
  mostrarPremio(ronda);
  fanfarria();
  explosion(!ultima);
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
    return pasarA("historia");
  }
  pasarA("final");
  fanfarria();
  explosion();
  fuegos(20000, true);
  // La espera evita reiniciar sin querer con una pulsación de más.
  finalListo = false;
  setTimeout(() => { finalListo = true; }, 5000);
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
/** Un solo botón para todo: hace lo que toque según el momento. */
escucharControl(() => {
  if (estado === "historia") avanzarHistoria();
  else if (estado === "vitrina") activarRuleta();
  else if (estado === "espera") girar();
  else if (estado === "premio") seguir();
  else if (estado === "final" && finalListo) reiniciar();
}, (tecla) => {
  if (tecla === "f") {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.()?.catch(() => {});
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
