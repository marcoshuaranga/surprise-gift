import productosPrueba from "./productos-prueba.json";

// ESTE ES EL ÚNICO ARCHIVO QUE HAY QUE EDITAR.
export interface Producto {
  titulo: string;
  /** Nombre del archivo dentro de src/assets/productos, p. ej. "perfume.jpg". Sin foto se muestra un regalo. */
  imagen?: string;
}

export const titulo = "La ruleta de los regalos";
export const mensajeFinal = "¡Todo esto es tuyo!";

/** Frases de la presentación: avanzas una por una mientras hablas. {total} y {premios} se completan solos. */
export const historia = [
  "Tengo una sorpresa para ti",
  "Elegí {total} regalos pensando en ti",
  "Pero solo {premios} serán tuyos…",
  "Que la suerte decida",
];
export const tituloVitrina = "¿Cuáles te tocarán?";

/** Productos donde se detiene la ruleta, en orden de salida (el 1 es el primero de la lista). */
export const ganadores: number[] = [4, 11, 7];

// Datos de prueba (Faker). Al tener los reales, reemplazar por:
// [{ titulo: "Perfume", imagen: "perfume.jpg" }, ...]
export const productos: Producto[] = productosPrueba;
