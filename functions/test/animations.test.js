// Fase 2 · Animaciones simples (pétalos, entrada alternada, brillo de acento, subrayado del menú).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = p => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const css = read('src/assets/css/styles.css');
const js = read('src/assets/js/script.js');
const index = read('src/index.njk');

test('T2.1 el hero tiene pétalos decorativos ocultos a lectores de pantalla', () => {
  const m = index.match(/<div class="petals" aria-hidden="true">((?:<span><\/span>)+)<\/div>/);
  assert.ok(m, 'falta el contenedor .petals');
  assert.equal((m[1].match(/<span>/g) || []).length, 9);
});

test('T2.2 existen los keyframes y cada pétalo define su posición', () => {
  assert.match(css, /@keyframes petal-fall/);
  assert.match(css, /@keyframes accent-shimmer/);
  for (let i = 1; i <= 9; i++) assert.match(css, new RegExp(`\\.petals span:nth-child\\(${i}\\)\\{`), `pétalo ${i}`);
});

test('T2.3 los pétalos no bloquean clics ni quedan sobre el contenido', () => {
  const rule = css.match(/\.petals\{[^}]+\}/)[0];
  assert.match(rule, /pointer-events:none/);
  assert.match(rule, /z-index:1/);
});

test('T2.4 prefers-reduced-motion apaga pétalos y brillo', () => {
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{\s*\.petals\{display:none\}/);
  // el brillo solo existe dentro de no-preference
  const shimmer = css.indexOf('animation:accent-shimmer');
  const before = css.lastIndexOf('@media', shimmer);
  assert.match(css.slice(before, before + 60), /prefers-reduced-motion:no-preference/);
});

test('T2.5 la entrada alternada solo se activa sin movimiento reducido y solo con hermanos', () => {
  assert.match(js, /--enter-dir/);
  assert.match(js, /if \(!reduceMotion\) \{\s*revealEls\.forEach/);
  assert.match(js, /parent\.children\.length < 2/);
  assert.match(css, /translate3d\(calc\(var\(--enter-dir,0\) \* 28px\),24px,0\)/);
});

test('T2.6 los elementos siguen visibles sin JavaScript (sin clase .js no hay estado oculto)', () => {
  const hidden = css.match(/\.js \.fade-up:not\(\.is-visible\)[^{]*\{[^}]*\}/g) || [];
  assert.ok(hidden.length >= 2);
  for (const rule of hidden) assert.match(rule, /^\.js /);
});
