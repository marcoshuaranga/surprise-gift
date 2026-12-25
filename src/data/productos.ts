import productosPrueba from "./productos-prueba.json";

// ESTE ES EL ÚNICO ARCHIVO QUE HAY QUE EDITAR.
export interface Producto {
  titulo: string;
  /** Nombre del archivo dentro de src/assets/productos, p. ej. "perfume.jpg". Sin foto se muestra un regalo. */
  imagen?: string;
}

export const titulo = "La ruleta de Chiquis";
export const mensajeFinal = "¡Todo esto es tuyo, Chiquis!";

// TEXTOS: avanzas las frases una por una mientras hablas.
// {total}, {premios} y {quedan} se completan solos.

/** Antes del primer giro. */
export const historia = [
  "Chiquis…",
  "¿Creíste que venía con las manos vacías?",
  "Pero tu hombre resuelve",
  "Aquí tienes una sorpresa",
  "{total} regalos… y solo {premios} serán tuyos",
  "Que la suerte decida",
];
/** Antes de cada giro intermedio. */
export const entrePremios = ["¿Pensaste que eso era todo, Chiquis?", "Tu hombre todavía no termina", "Quedan {quedan} premios"];
/** Antes del último giro. */
export const antesDelUltimo = ["Respira, Chiquis…", "Solo falta uno", "Cruza los dedos"];

export const titulosVitrina = { primero: "¿Cuáles te tocarán?", intermedio: "¿Cuál será el próximo?", ultimo: "¿Cuál será el último?" };

/** Productos donde se detiene la ruleta, en orden de salida (el 1 es el primero de la lista). */
export const ganadores: number[] = [4, 11, 7];

// Datos de prueba (Faker). Al tener los reales, reemplazar por:
// [{ titulo: "Perfume", imagen: "perfume.jpg" }, ...]
export const productos: Producto[] = productosPrueba;
