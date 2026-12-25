interface Papel {
  x: number; y: number; vx: number; vy: number;
  giro: number; vGiro: number; vuelco: number;
  lado: number; color: string; redondo: boolean;
}

const TONOS = ["#e8364f", "#ffc233", "#17b3b5", "#ff7a3d", "#a06bff", "#ff9ebb", "#fff4dc"];
const lienzo = document.getElementById("confeti") as HTMLCanvasElement;
const ctx = lienzo.getContext("2d")!;
const menosMovimiento = matchMedia("(prefers-reduced-motion: reduce)");

let papeles: Papel[] = [];
let finLluvia = 0;
let canones = 0;
let cuadro = 0; // 0 = bucle parado
let antes = 0;

function medir() {
  // Como mucho 1080 líneas: en una TV 4K dibujar más solo quita fluidez.
  const escala = Math.min(devicePixelRatio || 1, 2, Math.max(1, 1080 / innerHeight));
  const ancho = Math.round(innerWidth * escala);
  const alto = Math.round(innerHeight * escala);
  // Asignar el tamaño borra el lienzo: solo si cambió.
  if (lienzo.width !== ancho) lienzo.width = ancho;
  if (lienzo.height !== alto) lienzo.height = alto;
  ctx.setTransform(escala, 0, 0, escala, 0, 0);
}
addEventListener("resize", medir); // también salta al entrar o salir de pantalla completa

function lanzar(n: number, x: number, y: number, direccion: number, apertura: number, fuerza: number) {
  const alto = innerHeight;
  for (let i = 0; i < n; i++) {
    const a = direccion + (Math.random() - 0.5) * apertura;
    const v = alto * fuerza * (0.35 + Math.random() * 0.65);
    papeles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      giro: Math.random() * 7,
      vGiro: (Math.random() - 0.5) * 12,
      vuelco: Math.random() * 7,
      lado: alto * (0.009 + Math.random() * 0.012),
      color: TONOS[Math.floor(Math.random() * TONOS.length)]!,
      redondo: Math.random() < 0.25,
    });
  }
}

function dibujar(p: Papel) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.giro);
  ctx.scale(1, Math.cos(p.vuelco));
  ctx.fillStyle = p.color;
  if (p.redondo) {
    ctx.beginPath();
    ctx.arc(0, 0, p.lado / 2, 0, Math.PI * 2);
    ctx.fill();
  } else ctx.fillRect(-p.lado / 2, -p.lado / 3, p.lado, p.lado * 0.66);
  ctx.restore();
}

function bucle(ahora: number) {
  const dt = Math.min(0.05, Math.max(0, (ahora - antes) / 1000));
  antes = ahora;
  const alto = innerHeight;
  const suave = menosMovimiento.matches;
  const llueve = ahora < finLluvia;
  if (llueve && Math.random() < dt * (suave ? 10 : 70)) {
    lanzar(1, Math.random() * innerWidth, -20, Math.PI / 2, 1, suave ? 0.1 : 0.3);
  }

  const roce = Math.exp(-dt * 1.6);
  const gravedad = alto * (suave ? 0.25 : 0.75);
  const ritmo = suave ? 0.15 : 1; // giro y aleteo
  ctx.clearRect(0, 0, innerWidth, alto);
  papeles = papeles.filter((p) => p.y < alto + 40);
  for (const p of papeles) {
    p.vx *= roce;
    p.vy = p.vy * roce + gravedad * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.giro += p.vGiro * ritmo * dt;
    p.vuelco += 9 * ritmo * dt;
    dibujar(p);
  }
  cuadro = papeles.length || llueve ? requestAnimationFrame(bucle) : 0;
}

function arrancar() {
  if (cuadro) return;
  antes = performance.now();
  cuadro = requestAnimationFrame(bucle);
}

/** Con ligera, un solo estallido pequeño: deja el protagonismo a los fuegos artificiales. */
export function explosion(ligera = false) {
  medir();
  clearTimeout(canones);
  finLluvia = ligera ? 0 : performance.now() + 4500;
  if (!menosMovimiento.matches && ligera) {
    lanzar(60, innerWidth / 2, innerHeight / 2, 0, Math.PI * 2, 1.9);
  } else if (!menosMovimiento.matches) {
    lanzar(170, innerWidth / 2, innerHeight / 2, 0, Math.PI * 2, 1.9);
    canones = window.setTimeout(() => {
      lanzar(110, 0, innerHeight, -Math.PI / 3, 0.7, 2.6);
      lanzar(110, innerWidth, innerHeight, (-Math.PI * 2) / 3, 0.7, 2.6);
      arrancar();
    }, 350);
  }
  arrancar();
}

export function limpiarConfeti() {
  clearTimeout(canones);
  cancelAnimationFrame(cuadro);
  cuadro = finLluvia = 0;
  papeles = [];
  ctx.clearRect(0, 0, innerWidth, innerHeight);
}
