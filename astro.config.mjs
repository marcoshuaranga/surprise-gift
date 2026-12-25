import { defineConfig } from "astro/config";

// "site" y "base" los pasa el workflow de GitHub Pages según el repositorio.
export default defineConfig({ 
  devToolbar: { enabled: false },
  // Navegadores de TV y proyectores suelen ir varias versiones atrás.
  vite: { build: { target: "chrome87", cssTarget: "chrome87" } },
});
