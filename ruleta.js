"use strict";
const $ = id => document.getElementById(id);
const { productos, ganadores } = CONFIG;
const COLORES = [["#e8364f","#fff"],["#ffc233","#2a0716"],["#0f8b8d","#fff"],["#ff7a3d","#2a0716"],["#7a3fd1","#fff"],["#ff9ebb","#2a0716"],["#2563d9","#fff"]];
const REGALO = '<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="#e8364f" d="M12 46h76v46a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4z"/><path fill="#b81f3a" d="M6 30h88v18H6z"/><path fill="#ffc233" d="M43 30h14v66H43z"/><path fill="none" stroke="#ffc233" stroke-width="7" d="M50 29C34 29 22 22 27 12s21 2 23 17c2-15 18-27 23-17s-7 17-23 17z"/></svg>';

/* ---------- Validación ---------- */
const malos = ganadores.filter(g => !Number.isInteger(g) || !productos[g - 1]);
if (malos.length || !ganadores.length) {
  $("error").hidden = false;
  $("error").textContent = `Revisa "ganadores" en productos.js: usa números del 1 al ${productos.length}.` + (malos.length ? ` No existe: ${malos.join(", ")}.` : "");
  $("girar").disabled = true;
}

/* ---------- Construcción ---------- */
function foto(p) {
  const d = document.createElement("div");
  d.className = "foto";
  if (!p.imagen) { d.innerHTML = REGALO; return d; }
  const img = new Image();
  img.alt = p.titulo;
  img.onerror = () => { d.innerHTML = REGALO; console.warn("No se encontró la imagen:", p.imagen); };
  img.src = p.imagen;
  d.append(img);
  return d;
}
function carta(i) {
  const p = productos[i], el = document.createElement("div"), t = document.createElement("b");
  const [c, tinta] = COLORES[i % COLORES.length];
  el.className = "carta";
  el.style.setProperty("--c", c);
  el.style.setProperty("--t", tinta);
  t.textContent = p.titulo;
  if (p.titulo.length > 26) t.className = "largo";
  el.append(foto(p), t);
  return el;
}

// Con pocos productos se repite la lista para que la rueda se vea llena.
const vueltas = Math.max(1, Math.ceil(12 / productos.length));
const N = productos.length * vueltas, PASO = 360 / N;
const rueda = $("rueda"), cartas = [];
document.documentElement.style.setProperty("--k", 1.08 / (2 * Math.tan(Math.PI / N)));
rueda.style.setProperty("--paso", PASO + "deg");
for (let s = 0; s < N; s++) {
  const el = carta(s % productos.length), foco = document.createElement("i");
  el.style.setProperty("--a", s * PASO + "deg");
  foco.className = "foco";
  foco.style.setProperty("--a", (s + .5) * PASO + "deg");
  rueda.append(el, foco);
  cartas.push(el);
}
document.title = $("titulo").textContent = CONFIG.titulo;
$("final-titulo").textContent = CONFIG.mensajeFinal;
const pintarBandeja = () => $("bandeja").replaceChildren(...ganadores.map((_, i) => {
  const h = document.createElement("div");
  h.className = "hueco"; h.textContent = i + 1;
  return h;
}));
pintarBandeja();

/* ---------- Sonido (sintetizado, sin archivos) ---------- */
let audio, silencio = false;
function nota(f, cuando = 0, dura = .1, tipo = "triangle", vol = .2, hasta = f) {
  if (silencio || !audio) return;
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + cuando;
  o.type = tipo;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(hasta, t + dura);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(.001, t + dura);
  o.connect(g).connect(audio.destination);
  o.start(t); o.stop(t + dura);
}
function fanfarria() {
  nota(160, 0, .9, "sine", .8, 35);
  [523, 659, 784].forEach((f, i) => nota(f, .1 + i * .12, .22, "sawtooth", .09));
  [523, 659, 784, 1047].forEach(f => nota(f, .48, 1.4, "sawtooth", .06));
}

/* ---------- Giro ---------- */
let angulo = 0, estado = "espera", ronda = 0, centro = -1, golpe = 0;
const mod = (a, n) => ((a % n) + n) % n;
function pintar() {
  rueda.style.transform = `rotate(${angulo}deg)`;
  const c = mod(Math.round(-angulo / PASO), N);
  if (c === centro) return;
  cartas[centro]?.classList.remove("centro");
  cartas[centro = c].classList.add("centro");
  if (estado === "girando") { nota(1100, 0, .045, "square", .07); golpe = 1; }
}
function animar(ms, desde, hasta, curva) {
  return new Promise(fin => {
    const t0 = performance.now();
    (function cuadro(ahora) {
      const t = Math.min(1, Math.max(0, (ahora - t0) / ms));
      angulo = desde + (hasta - desde) * curva(t);
      pintar();
      t < 1 ? requestAnimationFrame(cuadro) : fin();
    })(t0);
  });
}
const pausa = ms => new Promise(r => setTimeout(r, ms));
const suave = t => t * t * (3 - 2 * t);

async function girar() {
  if (estado !== "espera" || $("girar").disabled) return;
  estado = "girando";
  $("girar").disabled = true;
  audio ??= new AudioContext();
  audio.resume();
  const indice = ganadores[ronda] - 1;
  // La rueda avanza en sentido horario y termina justo en el producto elegido.
  const inicio = angulo - PASO * .5;
  const destino = angulo + 360 * 4 + mod(-indice * PASO - angulo, 360);
  // Se queda casi en el borde de la carta y luego se acomoda: más suspenso.
  const casi = destino + PASO * .4 * (Math.random() < .5 ? -1 : 1);
  await animar(600, angulo, inicio, suave);
  await animar(9000, inicio, casi, t => 1 - (1 - t) ** 3.2);
  await pausa(350);
  await animar(600, casi, destino, suave);
  angulo = mod(destino, 360);
  cartas[centro].classList.add("parada");
  await pausa(800);
  mostrarPremio(indice);
}

function mostrarPremio(indice) {
  estado = "revelando";
  cartas[centro].classList.remove("parada");
  cartas.forEach((c, s) => s % productos.length === indice && c.classList.add("ganada"));
  $("premio-num").textContent = ganadores.length > 1 ? `¡Premio ${ronda + 1}!` : "¡Premio!";
  $("premio-carta").replaceChildren(carta(indice));
  $("seguir").textContent = ronda + 1 < ganadores.length ? "Siguiente giro" : "Ver todos los premios";
  $("premio").hidden = false;
  $("destello").classList.remove("ya"); void $("destello").offsetWidth; $("destello").classList.add("ya");
  fanfarria();
  explosion();
  setTimeout(() => { if (estado === "revelando") estado = "premio"; }, 1800);
}
function seguir() {
  if (estado !== "premio") return;
  $("premio").hidden = true;
  const h = $("bandeja").children[ronda];
  h.replaceChildren(foto(productos[ganadores[ronda] - 1]));
  h.classList.add("lleno");
  if (++ronda < ganadores.length) {
    estado = "espera";
    $("girar").disabled = false;
    return;
  }
  estado = "final";
  $("final-cartas").style.setProperty("--n", Math.min(ganadores.length, 5));
  $("final-cartas").replaceChildren(...ganadores.map((g, i) => {
    const c = carta(g - 1);
    c.style.setProperty("--i", i);
    return c;
  }));
  $("final").hidden = false;
  fanfarria();
  explosion();
}
function reiniciar() {
  if (estado === "girando" || estado === "revelando" || malos.length) return;
  $("premio").hidden = $("final").hidden = true;
  cartas.forEach(c => c.classList.remove("ganada"));
  pintarBandeja();
  papeles = []; lluvia = 0; ronda = 0; estado = "espera";
  $("girar").disabled = false;
}

/* ---------- Confeti ---------- */
const lienzo = $("confeti"), ctx = lienzo.getContext("2d");
const TONOS = ["#e8364f","#ffc233","#17b3b5","#ff7a3d","#a06bff","#ff9ebb","#fff4dc"];
let papeles = [], lluvia = 0;
const medir = () => { lienzo.width = innerWidth; lienzo.height = innerHeight; };
addEventListener("resize", medir); medir();
function lanzar(n, x, y, dir, abre, fuerza) {
  const H = innerHeight;
  for (let i = 0; i < n; i++) {
    const a = dir + (Math.random() - .5) * abre, v = H * fuerza * (.35 + Math.random() * .65);
    papeles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 7, vr: (Math.random() - .5) * 12,
      f: Math.random() * 7, t: H * (.009 + Math.random() * .012), c: TONOS[i % TONOS.length], redondo: Math.random() < .25 });
  }
}
function explosion() {
  const W = innerWidth, H = innerHeight;
  lanzar(170, W / 2, H / 2, 0, Math.PI * 2, 1.9);
  setTimeout(() => { lanzar(110, 0, H, -Math.PI / 3, .7, 2.6); lanzar(110, W, H, -Math.PI * 2 / 3, .7, 2.6); }, 350);
  lluvia = performance.now() + 4500;
}

/* ---------- Bucle de ambiente: deriva en espera, puntero y confeti ---------- */
let antes = performance.now();
requestAnimationFrame(function bucle(ahora) {
  const dt = Math.min(.05, Math.max(0, (ahora - antes) / 1000)); antes = ahora;
  if (estado === "espera") { angulo += dt * 2.5; pintar(); }
  golpe *= Math.exp(-dt * 14);
  $("puntero").style.transform = `rotate(${golpe * 16}deg)`;
  if (ahora < lluvia && Math.random() < dt * 70) lanzar(1, Math.random() * innerWidth, -20, Math.PI / 2, 1, .3);
  ctx.clearRect(0, 0, lienzo.width, lienzo.height);
  const roce = Math.exp(-dt * 1.6), H = innerHeight;
  papeles = papeles.filter(p => p.y < H + 40);
  for (const p of papeles) {
    p.vx *= roce; p.vy = p.vy * roce + H * .75 * dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.f += dt * 9;
    ctx.save();
    ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(1, Math.cos(p.f));
    ctx.fillStyle = p.c;
    if (p.redondo) { ctx.beginPath(); ctx.arc(0, 0, p.t / 2, 0, 7); ctx.fill(); }
    else ctx.fillRect(-p.t / 2, -p.t / 3, p.t, p.t * .66);
    ctx.restore();
  }
  requestAnimationFrame(bucle);
});

/* ---------- Controles ---------- */
$("girar").onclick = girar;
$("seguir").onclick = seguir;
$("reiniciar").onclick = reiniciar;
addEventListener("keydown", e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if ([" ", "enter", "arrowright", "pagedown"].includes(k)) {   // también controles de presentación
    if (estado === "final" && document.activeElement === $("reiniciar")) return;
    e.preventDefault();
    estado === "premio" ? seguir() : girar();
  } else if (k === "f") document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  else if (k === "m") silencio = !silencio;
  else if (k === "r") reiniciar();
});
let reloj;
addEventListener("mousemove", () => {
  document.body.classList.remove("quieto");
  clearTimeout(reloj);
  reloj = setTimeout(() => document.body.classList.add("quieto"), 2500);
});
