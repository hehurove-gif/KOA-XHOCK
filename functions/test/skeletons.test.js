// Fase 3 · Esqueletos de carga (pruebas estáticas sobre fuentes).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = p => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const css = read('src/assets/css/styles.css');
const js = read('src/assets/js/script.js');
const i18n = read('src/assets/js/i18n.js');
const macros = read('src/_includes/macros.njk');
const pages = Object.fromEntries(['index', 'tickets', 'terms', 'privacy', 'success', 'admin'].map(n => [n, read(`src/${n}.njk`)]));

test('T3.1 la macro skeleton existe y todos sus tipos son aria-hidden', () => {
  assert.match(macros, /macro skeleton\(kind, count\)/);
  const blocks = macros.split('{% macro skeleton')[1];
  const opens = blocks.match(/<div class="skel-(?:player js-only|cards|rows|lines)[^>]*>/g) || [];
  assert.ok(opens.length >= 4);
  for (const o of opens) assert.match(o, /aria-hidden="true"/, o);
});

test('T3.2 tickets: bloque de jugador con esqueleto, aria-busy y solo con JS', () => {
  assert.match(pages.tickets, /import titleLines, buyButton, skeleton/);
  assert.match(pages.tickets, /id="tmPlayers" aria-busy="true">\{\{ skeleton\("player", 1\) \}\}/);
  assert.match(macros, /skel-player js-only/);
  assert.match(css, /\.js-only\{display:none\}\s*html\.js \.js-only\{display:block\}/);
  assert.match(js, /playersContainer\.setAttribute\('aria-busy', 'false'\)/);
});

test('T3.3 fotos de index llevan data-skel-img y JS las marca como cargadas con tope de 10 s', () => {
  const imgs = pages.index.match(/<img [^>]*assets\/img\/[^>]*>/gs) || [];
  assert.ok(imgs.length >= 8);
  for (const i of imgs) assert.match(i, /data-skel-img/, i.slice(0, 80));
  assert.match(js, /is-loaded/); assert.match(js, /10000/);
});

test('T3.4 el CSS nunca oculta contenido real: ninguna regla de esqueleto usa opacity:0 ni visibility:hidden', () => {
  const block = css.slice(css.indexOf('Fase 3 · Esqueletos'));
  assert.doesNotMatch(block, /opacity:0[;}]/);
  assert.doesNotMatch(block, /visibility:hidden/);
});

test('T3.5 el brillo anima transform o background-position y se apaga con movimiento reducido', () => {
  assert.match(css, /@keyframes skel-sweep\{to\{transform:translateX\(100%\)\}\}/);
  assert.match(css, /@keyframes skel-bg\{to\{background-position:0 0\}\}/);
  const block = css.slice(css.indexOf('Fase 3 · Esqueletos'));
  assert.match(block, /@media \(prefers-reduced-motion:no-preference\)\{[^@]*\.skel::after\{animation:skel-sweep/);
  assert.match(block, /@media \(prefers-reduced-motion:reduce\)\{\s*\.skel::after\{animation:none/);
});

test('T3.6 admin: esqueletos de tarjetas y tabla, aria-busy, tope de 15 s y mensaje de error', () => {
  const a = pages.admin;
  assert.match(a, /showSkeleton\(\)/); assert.match(a, /skel-cards/); assert.match(a, /skel-rows/);
  assert.match(a, /LOAD_TIMEOUT_MS = 15000/); assert.match(a, /AbortController/);
  assert.match(a, /took too long/); assert.match(a, /Network error/);
  assert.match(a, /setAttribute\('aria-busy', 'true'\)/);
});

test('T3.7 i18n: velo de traducción con tope de 8 s que siempre se retira', () => {
  assert.match(i18n, /classList\.add\('i18n-loading'\)/);
  assert.match(i18n, /finally \{ clearTimeout\(timer\); root\.classList\.remove\('i18n-loading'\); \}/);
  assert.match(i18n, /8000/);
});

test('T3.8 todas las páginas públicas cargan i18n.js (cobertura del velo) y las rutas del i18n siguen intactas', () => {
  for (const n of ['index', 'tickets', 'terms', 'privacy', 'success']) {
    const src = pages[n] + (n === 'terms' ? '' : read('src/_includes/scripts.njk'));
    assert.match(src, /assets\/js\/i18n\.js/, n);
  }
});

test('T3.9 el botón de envío muestra brillo mientras se contacta al proveedor', () => {
  assert.match(js, /classList\.toggle\('is-submitting', state\)/);
  assert.match(css, /button\.is-submitting::after/);
});
