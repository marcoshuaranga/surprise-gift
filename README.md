# Ruleta de regalos

Ruleta de productos con resultado predefinido, hecha con Astro. Requisitos y arquitectura en [docs/PRD.md](docs/PRD.md).

1. Pon las fotos en `src/assets/productos/`.
2. Edita `src/data/productos.ts`: frases de la presentación, títulos, fotos y `ganadores` (en orden de salida).
3. Haz push a `main`; GitHub Pages se actualiza solo.

Teclas: **Espacio**, **Enter** u **OK** del control remoto: girar / continuar · **F** pantalla completa · **M** silenciar · **R** reiniciar

Desarrollo: `npm install`, `npm run dev`, `npm run check`, `npm run build`

## Música

Es original y se genera con `python3 herramientas/componer.py` (instrumentos: FluidR3 GM, licencia MIT).
El único tema ajeno es *Jingle Bells* (1857), de dominio público. Si cambias el tempo o los compases de
un bucle, copia la duración que imprime el script a `BUCLES` en `src/scripts/musica.ts`.
