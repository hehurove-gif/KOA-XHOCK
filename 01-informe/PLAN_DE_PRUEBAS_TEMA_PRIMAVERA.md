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
