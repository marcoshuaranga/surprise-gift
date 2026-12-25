import { cohete, estallido } from "./sonido";

interface Chispa { x: number; y: number; vx: number; vy: number; vida: number; dura: number; color: string }
interface Cohete { x: number; desde: number; hasta: number; t: number }

const lienzo = document.getElementById("fuegos") as HTMLCanvasElement;
const ctx = lienzo.getContext("2d")!;
const suave = matchMedia("(prefers-reduced-motion: reduce)").matches;
const COLORES = ["#ff4d64", "#ffd15c", "#4be08d", "#6db8ff", "#fff4dc", "#ff9ed2"];
let chispas: Chispa[] = [];
let cohetes: Cohete[] = [];
let hasta = 0;
let proximo = 0;
let corazones = false;
let corriendo = false;
let antes = 0;

const medir = () => { lienzo.width = innerWidth; lienzo.height = innerHeight; };
addEventListener("resize", medir);
medir();

/** Lanza fuegos durante ms; con amor, muchos estallan en forma de corazón. */
export function fuegos(ms: number, amor = false) {
  if (suave) return;
  antes = performance.now();
  hasta = antes + ms;
  proximo = 0;
  corazones = amor;
  if (!corriendo) {
    corriendo = true;
    requestAnimationFrame(cuadro);
  }
}

export function limpiarFuegos() {
  hasta = 0;
  chispas = [];
  cohetes = [];
}

function reventar(x: number, y: number) {
  const H = innerHeight;
  const color = COLORES[Math.floor(Math.random() * COLORES.length)]!;
  const otro = COLORES[Math.floor(Math.random() * COLORES.length)]!;
  const corazon = corazones && Math.random() < 0.55;
  const n = 64;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    let vx: number, vy: number;
    if (corazon) {
      vx = (16 * Math.sin(a) ** 3) / 17;
      vy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17;
    } else {
      const f = i % 3 ? 1 : 0.55;
      vx = Math.cos(a) * f * (0.9 + Math.random() * 0.2);
      vy = Math.sin(a) * f * (0.9 + Math.random() * 0.2);
    }
    const fuerza = H * (corazon ? 0.42 : 0.5);
    chispas.push({ x, y, vx: vx * fuerza, vy: vy * fuerza, vida: 0, dura: 1.3 + Math.random() * 0.5, color: corazon ? "#ff4d64" : i % 3 ? color : otro });
  }
  estallido();
}

function cuadro(ahora: number) {
  const dt = Math.min(0.05, Math.max(0, (ahora - antes) / 1000));
  antes = ahora;
  const W = lienzo.width, H = lienzo.height;
  if (ahora < hasta && ahora >= proximo) {
    // A los lados, para no tapar el premio.
    const x = (Math.random() < 0.5 ? 0.08 + Math.random() * 0.2 : 0.72 + Math.random() * 0.2) * W;
    cohetes.push({ x, desde: H, hasta: H * (0.16 + Math.random() * 0.3), t: 0 });
    cohete();
    proximo = ahora + 380 + Math.random() * 420;
  }
  ctx.clearRect(0, 0, W, H);
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  ctx.lineWidth = Math.max(2, H * 0.005);
  for (const c of cohetes) {
    c.t += dt / 0.75;
    const y = c.desde + (c.hasta - c.desde) * (1 - (1 - Math.min(1, c.t)) ** 2);
    ctx.strokeStyle = "#ffe9a8";
    ctx.beginPath();
    ctx.moveTo(c.x, y);
    ctx.lineTo(c.x, y + H * 0.05 * (1 - Math.min(1, c.t)) + 2);
    ctx.stroke();
    if (c.t >= 1) reventar(c.x, c.hasta);
  }
  cohetes = cohetes.filter((c) => c.t < 1);
  const roce = Math.exp(-dt * 2.1);
  for (const p of chispas) {
    p.vida += dt;
    p.vx *= roce;
    p.vy = p.vy * roce + H * 0.12 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    ctx.globalAlpha = Math.max(0, 1 - (p.vida / p.dura) ** 2);
    ctx.strokeStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  chispas = chispas.filter((p) => p.vida < p.dura);
  corriendo = ahora < hasta || cohetes.length > 0 || chispas.length > 0;
  if (corriendo) requestAnimationFrame(cuadro);
  else ctx.clearRect(0, 0, W, H);
}
