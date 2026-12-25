const lienzo = document.getElementById("nieve") as HTMLCanvasElement;
const ctx = lienzo.getContext("2d")!;
const suave = matchMedia("(prefers-reduced-motion: reduce)").matches;
// Durante el giro y los premios se apaga para dejarles toda la fluidez.
const sinNieve = new Set(["girando", "revelando", "premio"]);
const copos = Array.from({ length: suave ? 20 : 70 }, () => ({
  x: Math.random(), y: Math.random(), z: 0.4 + Math.random() * 0.6, fase: Math.random() * 7,
}));
let viento = 0;
let limpio = true;

const medir = () => { lienzo.width = innerWidth; lienzo.height = innerHeight; };
addEventListener("resize", medir);
medir();

/** Soplo de viento al cambiar de frase. */
export function rafaga() {
  if (!suave) viento = Math.random() < 0.5 ? -1 : 1;
}

let antes = performance.now();
function cuadro(ahora: number) {
  const dt = Math.min(0.05, Math.max(0, (ahora - antes) / 1000));
  antes = ahora;
  requestAnimationFrame(cuadro);
  if (sinNieve.has(document.body.dataset.estado ?? "")) {
    if (!limpio) ctx.clearRect(0, 0, lienzo.width, lienzo.height);
    limpio = true;
    return;
  }
  limpio = false;
  const { width: W, height: H } = lienzo;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#fff";
  viento *= Math.exp(-dt * 1.3);
  for (const c of copos) {
    c.y += dt * c.z * (0.09 + Math.abs(viento) * 0.25);
    c.x += dt * (Math.sin(ahora / 1400 + c.fase) * 0.012 + viento * c.z * 0.9);
    if (c.y > 1.02) { c.y = -0.02; c.x = Math.random(); }
    c.x -= Math.floor(c.x);
    ctx.globalAlpha = c.z * 0.75;
    ctx.beginPath();
    ctx.arc(c.x * W, c.y * H, c.z * H * 0.0055, 0, 7);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
requestAnimationFrame(cuadro);
