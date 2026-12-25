import productosPrueba from "./productos-prueba.json";

// ESTE ES EL ÚNICO ARCHIVO QUE HAY QUE EDITAR.
export interface Producto {
  titulo: string;
  /** Nombre del archivo dentro de src/assets/productos, p. ej. "perfume.jpg". Sin foto se muestra un regalo. */
  imagen?: string;
}

export const titulo = "La ruleta de los regalos";
export const mensajeFinal = "¡Todo esto es tuyo!";

/** Productos donde se detiene la ruleta, en orden de salida (el 1 es el primero de la lista). */
export const ganadores: number[] = [4, 11, 7];

// Datos de prueba (Faker). Al tener los reales, reemplazar por:
// [{ titulo: "Perfume", imagen: "perfume.jpg" }, ...]
export const productos: Producto[] = productosPrueba;
