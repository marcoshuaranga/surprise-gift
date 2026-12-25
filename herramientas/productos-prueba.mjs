// Genera productos de prueba: títulos con Faker y fotos placeholder locales.
// Uso: npm run prueba:productos
import { writeFile } from "node:fs/promises";
import { fakerES as faker } from "@faker-js/faker";
import sharp from "sharp";

faker.seed(2026); // siempre los mismos productos
const raiz = new URL("../src/", import.meta.url);
const titulos = faker.helpers.uniqueArray(() => faker.commerce.productName(), 15);
const tamanos = [[800, 800], [900, 600], [600, 900]]; // cuadrada, horizontal y vertical, como fotos reales

const productos = await Promise.all(titulos.map(async (titulo, i) => {
  const [w, h] = tamanos[i % 3], tono = (i * 47) % 360, imagen = `prueba-${String(i + 1).padStart(2, "0")}.webp`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <rect width="100%" height="100%" fill="hsl(${tono},55%,82%)"/>
    <circle cx="50%" cy="50%" r="${Math.min(w, h) * .34}" fill="hsl(${tono},50%,42%)"/>
    <text x="50%" y="50%" dy=".35em" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="${Math.min(w, h) * .32}" fill="#fff">${i + 1}</text></svg>`;
  await sharp(Buffer.from(svg)).webp({ quality: 85 }).toFile(new URL(`assets/productos/${imagen}`, raiz).pathname);
  return { titulo, imagen };
}));
await writeFile(new URL("data/productos-prueba.json", raiz), JSON.stringify(productos, null, 2) + "\n");
console.log(productos.map((p, i) => `${i + 1}. ${p.titulo}`).join("\n"));
