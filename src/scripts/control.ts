// El botón OK llega distinto según la TV: como Enter, como otra tecla, sin nombre o como clic del puntero.
const TECLAS_OK = new Set(["enter", " ", "select", "accept", "ok", "execute", "pagedown", "arrowright", "mediaplaypause", "mediaplay"]);
// 13 Enter · 23 centro del D-pad · 32 espacio · 66 Enter de Android · 179/415/10252 reproducir · 195/29443 OK
const CODIGOS_OK = new Set([13, 23, 32, 66, 179, 195, 415, 10252, 29443]);

const esOk = (e: KeyboardEvent) => {
  const tecla = (e.key ?? "").toLowerCase();
  return TECLAS_OK.has(tecla) || CODIGOS_OK.has(e.keyCode) || ((tecla === "" || tecla === "unidentified") && !e.isComposing);
};

/** Llama a accion con OK, y a atajo con cualquier otra tecla. */
export function escucharControl(accion: () => void, atajo: (tecla: string) => void) {
  let ultima = -Infinity;
  let hayKeydown = false;
  // Una misma pulsación puede llegar como tecla y como clic: solo cuenta una vez.
  const unaVez = () => {
    const ahora = performance.now();
    if (ahora - ultima < 400) return;
    ultima = ahora;
    accion();
  };
  addEventListener("keydown", (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!esOk(e)) return atajo((e.key ?? "").toLowerCase());
    hayKeydown = true;
    e.preventDefault();
    unaVez();
  }, true);
  // Algunos navegadores de TV solo avisan al soltar.
  addEventListener("keyup", (e) => {
    if (esOk(e)) {
      e.preventDefault();
      if (!hayKeydown) unaVez();
    }
  }, true);
  // Con puntero, OK es un clic: vale en cualquier parte de la pantalla.
  addEventListener("click", unaVez, true);
}
