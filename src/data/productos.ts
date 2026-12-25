// ESTE ES EL ÚNICO ARCHIVO QUE HAY QUE EDITAR.
export interface Producto {
  titulo: string;
  /** Nombre del archivo dentro de src/assets/productos, p. ej. "perfume.jpg". Sin foto se muestra un regalo. */
  imagen?: string;
}

export const titulo = "La ruleta de Chiquis";
export const mensajeFinal = "¡Todo esto es tuyo, Chiquis!";

// TEXTOS: avanzas las frases una por una mientras hablas.
// {total}, {premios} y {quedan} se completan solos. Lo que va entre *asteriscos* sale en amarillo.

/** Antes del primer giro. */
export const historia = [
  "Feliz Navidad, Chiquis",
  "¿Creíste que venía con las manos vacías?",
  "Pero tu hombre resuelve",
  "{total} regalos… *y solo {premios} serán tuyos*",
  "Que la suerte decida",
];
/** Antes de cada giro intermedio: breve, pasa directo a la ruleta sin volver a mostrar los productos. */
export const entrePremios = ["¿Pensaste que eso era todo, Chiquis?"];
/** Antes del último giro. */
export const antesDelUltimo = ["Respira, Chiquis…", "Ya solo queda un regalo", "El último giro", "Cruza los dedos"];
/** Telón antes de revelar el último premio. */
export const telonFinal = "Y tu último regalo es…";

export const titulosVitrina = { primero: "¿Cuáles te tocarán?", intermedio: "¿Cuál será el próximo?", ultimo: "¿Cuál será el último?" };

/** Productos donde se detiene la ruleta, en orden de salida (el 1 es el primero de la lista). */
export const ganadores: number[] = [5, 14, 10];

export const productos: Producto[] = [
  { titulo: "AirPods Pro 3", imagen: "airpods-pro-3.jpg" },
  { titulo: "Tote Leslie Crepier", imagen: "tote-leslie-crepier.jpg" },
  { titulo: "Aceite capilar Kérastase", imagen: "aceite-kerastase.jpg" },
  { titulo: "Converse Chuck 70 negras", imagen: "converse-chuck-70.jpg" },
  { titulo: "Gift Card Aruma", imagen: "gift-card-aruma.jpg" },
  { titulo: "Cartera Aldo City Winta", imagen: "cartera-aldo.jpg" },
  { titulo: "Calendario Bioderma", imagen: "calendario-bioderma.jpg" },
  { titulo: "Tote Cayetana Crepier", imagen: "tote-cayetana-crepier.jpg" },
  { titulo: "Lentes de sol Aldo", imagen: "lentes-aldo.jpg" },
  { titulo: "Converse All Star blancas", imagen: "zapatillas-converse.jpg" },
  { titulo: "Labial MAC Lustreglass", imagen: "labial-mac.jpg" },
  { titulo: "Crossbody Millie Crepier", imagen: "crossbody-millie-crepier.jpg" },
  { titulo: "Portacosmético Andara", imagen: "portacosmetico-andara.jpg" },
  { titulo: "Botella Germ x Coca-Cola", imagen: "botella-germ-coca-cola.jpg" },
  { titulo: "Sandalias Viale", imagen: "sandalias-viale.jpg" },
  { titulo: "Tote Alma Crepier", imagen: "tote-alma-crepier.jpg" },
];
