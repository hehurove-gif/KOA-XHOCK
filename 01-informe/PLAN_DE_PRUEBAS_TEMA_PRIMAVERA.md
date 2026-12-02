# Plan de pruebas · Tema primavera (evento 23–26 abril 2027)

Se ejecuta por fases. Al terminar una fase nueva se re-ejecutan **todas** las anteriores (no se reescriben) y luego las nuevas.

## Cómo ejecutarlo

```bash
npm install
npm test                                  # unitarias + spring-theme (Fase 1) + animations (Fase 2)
CHROME_PATH=/usr/bin/google-chrome npm run test:animations   # Fase 2 en navegador
CHROME_PATH=/usr/bin/google-chrome npm run test:i18n         # traducciones y selector EN/ES
CHROME_PATH=/usr/bin/google-chrome npm run test:validation   # formulario real vs. servidor
```

## Fase 1 · Paleta y textos (`functions/test/spring-theme.test.js`)

| ID | Qué comprueba | Cómo |
|----|---------------|------|
| T1.1 | Los tokens `:root` son los de primavera (`#b6e85a`, `#c23a72`, `#3fb8d0`, `#f3f8ea`, `#06120d`) | Automática |
| T1.2 | No quedan colores de la paleta anterior (amarillo, naranja, rojo de marca) en CSS, JS, admin ni `theme-color` | Automática |
| T1.3 | Los errores de formulario siguen en rojo (no se tiñen de la paleta) | Automática |
| T1.4 | Contraste AA en los pares principales (acento/oscuro, texto del botón, eyebrow, texto atenuado) | Automática |
| T1.5 | Ya no hay textos de Día de Muertos / Halloween | Automática (grep sobre `src`) |
| T1.6 | Los textos nuevos de primavera tienen traducción al español | Automática |
| T1.7 | Sin entradas duplicadas en `translations.json` | Automática |
| T1.8 | `test:i18n`: toda frase visible está traducida y el inglés vuelve idéntico | Navegador |
| T1.9 | `test:validation`: el formulario sigue igual que el servidor | Navegador |
| T1.10 | Revisión visual a 1440 y 390 px: títulos, botones, tarjetas y pie legibles | Manual (capturas) |

## Fase 2 · Animaciones (`functions/test/animations.test.js`)

| ID | Qué comprueba | Cómo |
|----|---------------|------|
| T2.1 | El hero tiene 9 pétalos con `aria-hidden` | Automática |
| T2.2 | Existen los `@keyframes` y cada pétalo define posición/tamaño/duración | Automática |
| T2.3 | Los pétalos no capturan clics (`pointer-events:none`) ni tapan el contenido | Automática |
| T2.4 | `prefers-reduced-motion` apaga pétalos y brillo | Automática |
| T2.5 | La entrada alternada solo se activa sin movimiento reducido y con hermanos | Automática |
| T2.6 | Sin JavaScript el contenido sigue visible | Automática |
| T2.7 | En navegador: pétalos y brillo animados, subrayado del menú, entrada alternada, todo visible tras recorrer la página | `npm run test:animations` |
| T2.8 | Sin desplazamiento horizontal a 1280 y 390 px; en móvil solo 5 pétalos | `npm run test:animations` |
| T2.9 | Con movimiento reducido: sin pétalos, sin brillo, todo visible de inmediato | `npm run test:animations` |
| T2.10 | Sin errores de JavaScript | `npm run test:animations` |

Para volver a correr todo después de la Fase 2: Fase 1 (T1.x) + Fase 2 (T2.x). `npm test` ya incluye las automáticas de ambas.

## Fase 3 · Esqueletos de carga (`functions/test/skeletons.test.js` y `browser-skeletons.mjs`)

Cobertura por página (solo donde hay contenido realmente asíncrono; el contenido principal nunca se oculta):
index (fotos hero/tira/galería), tickets (bloque de jugador, botón de envío, fotos), terms / privacy / success (velo ligero durante la descarga del diccionario ES, con tope de 8 s), admin (tarjetas y tabla mientras responde la API, tope de 15 s, error claro). Los precios no vienen de una API (se calculan en el cliente con `data-pricing`), por lo que no llevan esqueleto.

| ID | Qué comprueba | Cómo |
|----|---------------|------|
| T3.1 | Macro `skeleton` con todos sus tipos `aria-hidden` | Automática |
| T3.2 | tickets: esqueleto de jugador solo con JS (`.js-only`), `aria-busy` true→false | Automática |
| T3.3 | Todas las fotos de index llevan `data-skel-img`; JS las marca cargadas, tope 10 s | Automática |
| T3.4 | El CSS de esqueletos no usa `opacity:0` ni `visibility:hidden` | Automática |
| T3.5 | Brillo con transform/background-position; apagado con movimiento reducido | Automática |
| T3.6 | admin: esqueletos, `aria-busy`, tope 15 s, mensajes de error | Automática |
| T3.7 | i18n: velo con tope 8 s que siempre se retira | Automática |
| T3.8 | Páginas públicas cargan `i18n.js` | Automática |
| T3.9 | Botón de envío con brillo mientras se contacta al proveedor | Automática |
| T3.10 | tickets: CLS < 0.02, esqueleto reemplazado, altura esqueleto ≈ bloque real | `npm run test:skeletons` |
| T3.11 | Sin JS: esqueleto no se pinta y el formulario es visible | `npm run test:skeletons` |
| T3.12 | index: fotos lentas con brillo; con movimiento reducido estático; título visible | `npm run test:skeletons` |
| T3.13 | terms/privacy/success en ES sin velo residual; diccionario caído no deja cargando | `npm run test:skeletons` |
| T3.14 | admin: esqueleto durante la carga, error HTTP, error de red y timeout de 15 s | `npm run test:skeletons` |

Regresión: correr Fase 1 + Fase 2 + Fase 3 (`npm test` y los `test:*` de navegador).
