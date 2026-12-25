import { ganadores, productos } from "../data/productos";

const malos = ganadores.filter((g) => !Number.isInteger(g) || !productos[g - 1]);
if (!ganadores.length || malos.length) {
  throw new Error(`productos.ts: "ganadores" debe tener números del 1 al ${productos.length}. Revisa: ${malos.join(", ") || "lista vacía"}`);
}
if (new Set(ganadores).size !== ganadores.length) throw new Error('productos.ts: hay un ganador repetido');

/** Rellena {total} y {premios} en los textos. */
export const completar = (texto: string) =>
  texto.replaceAll("{total}", String(productos.length)).replaceAll("{premios}", String(ganadores.length));

const archivos = import.meta.glob<{ default: ImageMetadata }>("../assets/productos/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP}", { eager: true });

/** Foto de un producto; detiene la publicación si el archivo no existe. */
export function fotoDe(imagen?: string): ImageMetadata | undefined {
  if (!imagen) return undefined;
  const m = archivos[`../assets/productos/${imagen}`];
  if (!m) throw new Error(`No existe la foto "${imagen}" en src/assets/productos (revisa mayúsculas y extensión)`);
  return m.default;
}
