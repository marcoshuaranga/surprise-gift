# PRD: Ruleta de regalos

## Objetivo
Sorprender a una persona proyectando en la pared una ruleta de productos que parece un sorteo, pero se detiene en productos elegidos de antemano.

## Usuarios
- **Quien presenta:** configura productos y ganadores, y maneja la ruleta con teclado, clic o control remoto.
- **Quien recibe:** solo mira la proyección. Nada en pantalla debe revelar que el resultado está definido.

## Requisitos funcionales
0. Presentar la sorpresa como una historia: portada, frases que avanza quien presenta y vitrina donde todos los productos se destapan uno a uno. Recién entonces se activa la ruleta.
   Los giros intermedios son breves: una frase y directo a la ruleta. El último repite la antesala completa, con los productos ya ganados marcados.
   El último giro tiene su propia secuencia: escenario a oscuras, giro más largo que amaga con otra carta, y telón con redoble.
   Ambientación navideña: nieve, guirnalda, fuegos artificiales en los premios y una transición temática en cada cambio de escena (`Navidad.astro`, `scripts/{cortina,nieve,fuegos}.ts`).
   Música original de concurso distinta en cada momento (compuesta en `herramientas/componer.py`, reproducida por `scripts/musica.ts`); va de menos a más, de villancico a concurso. Suena desde la primera pulsación, una sola pista a la vez, a bajo volumen, y cede cuando suena un efecto.
1. Mostrar de 10 a 15 productos (admite otras cantidades) como cartas con título e imagen.
2. Definir en un solo archivo los productos y los ganadores, en orden de salida.
3. Hacer un giro por ganador: 3 ganadores, 3 giros.
4. Detenerse siempre en el ganador que toca, con frenado gradual y suspenso.
5. Revelar cada premio con destello, confeti, sonido y la carta en grande.
6. Mostrar al final todos los premios juntos, y solo esos.
7. Poder reiniciar para ensayar.

## Requisitos no funcionales
- Sitio estático en Astro, público en GitHub Pages; cada push a `main` publica.
- Se maneja entero con el botón OK del control remoto, y el contenido deja aire alrededor.
- Legible en proyector 16:9: fondo oscuro, texto grande, alto contraste. Utilizable en móvil.
- Tras cargar, no depende de servicios externos.
- Un ganador inválido o una foto inexistente detiene la publicación; la versión anterior sigue en línea.

## Fuera de alcance
Sorteo aleatorio, cuentas, panel de administración y base de datos.

## Riesgo aceptado
El repositorio y el sitio son públicos: quien tenga el enlace puede ver los productos y encontrar los ganadores en el código. Se pide a los buscadores no indexar el sitio.

## Arquitectura y reparto
Desarrollo directo sobre `main`. Cada módulo tiene un único responsable; nadie edita archivos ajenos.

| Responsable | Archivos | Contrato exportado |
|---|---|---|
| Integración | `pages/`, `data/`, `lib/`, `styles/`, `Carta.astro`, `Foto.astro`, `Historia.astro`, `Vitrina.astro`, `scripts/{juego,historia,vitrina}.ts`, CI | Máquina de estados: historia → vitrina → entrando → espera → girando → revelando → premio → final |
| A: Rueda | `components/Rueda.astro`, `scripts/rueda.ts` | `girarHasta(indice): Promise<void>`, `marcarGanada(indice)`, `limpiarGanadas()`, `permitirGiro(si: boolean)`, `alPasarCarta(cb: () => void)`; botón `#girar` |
| B: Premios | `components/{Encabezado,Premio,Final}.astro`, `scripts/{bandeja,premio,final}.ts` | `llenarHueco(ronda)`, `limpiarBandeja()`, `mostrarPremio(ronda)`, `ocultarPremio()`, `mostrarFinal()`, `ocultarFinal()`; botones `#seguir` y `#reiniciar` |
| C: Efectos | `components/Confeti.astro`, `scripts/{confeti,sonido,musica}.ts` | `explosion()`, `limpiarConfeti()`, `iniciarAudio()`, `ponerMusica()`, `fanfarria()`, `alternarSilencio()` |

`indice` y `ronda` empiezan en 0.

## Plan
1. Base en Astro, contratos y flujo de publicación.
2. Módulos A, B y C en paralelo.
3. Integración y pruebas del recorrido completo.
4. Publicar el prototipo y compartir el enlace.
5. Cargar fotos, títulos y ganadores reales; ensayar en el proyector.
