// Fase 1 · Paleta primaveral y textos de primavera (evento de abril 2027).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const read = p => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const css = read('src/assets/css/styles.css');
const home = read('src/_data/cms/home.json');
const tr = JSON.parse(read('src/_data/cms/translations.json')).es;
const jsFiles = ['src/assets/js/script.js', 'src/assets/js/analytics.js', 'src/admin.njk', 'src/_includes/seo.njk'].map(read).join('\n');

const lum = hex => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const token = name => css.match(new RegExp(`--${name}:(#[0-9a-fA-F]{6})`))[1];

test('T1.1 tokens :root usan la paleta primaveral', () => {
  assert.equal(token('color-primary'), '#b6e85a');
  assert.equal(token('color-secondary'), '#c23a72');
  assert.equal(token('color-accent'), '#3fb8d0');
  assert.equal(token('color-bg'), '#f3f8ea');
  assert.equal(token('color-dark'), '#06120d');
});

test('T1.2 no quedan colores de la paleta otoñal (amarillo/naranja/rojo) fuera de los estados de error', () => {
  const legacy = /#ebe266|#ff7f19|#e20613|#f4f1e8|#fff38b|235,\s*226,\s*102|255,\s*127,\s*25/i;
  assert.ok(!legacy.test(jsFiles), 'JS/njk con colores viejos');
  const left = css.split('\n').filter(l => legacy.test(l));
  assert.deepEqual(left, [], 'CSS con colores viejos:\n' + left.join('\n'));
});

test('T1.3 los errores de formulario siguen en rojo', () => {
  assert.match(css, /#ff6b5e/);
  assert.match(css, /rgba\(226,6,19,\.14\)/);
});

test('T1.4 contraste AA de los pares principales', () => {
  const pairs = [
    [token('color-primary'), token('color-dark'), 4.5],       // acento sobre fondo oscuro
    ['#111111', token('color-primary'), 4.5],                  // texto del botón primario
    [token('color-secondary'), token('color-bg'), 4.5],        // eyebrow sobre claro
    [token('color-muted'), token('color-bg'), 4.5],            // texto atenuado sobre claro
    [token('color-text'), token('color-bg'), 7],
  ];
  for (const [fg, bg, min] of pairs) assert.ok(ratio(fg, bg) >= min, `${fg} sobre ${bg}: ${ratio(fg, bg).toFixed(2)}`);
});

test('T1.5 sin textos de Día de Muertos / Halloween en el contenido', () => {
  const hits = execSync(`grep -rniE "muertos|day of the dead|halloween|iconic celebration" src || true`).toString();
  assert.equal(hits.trim(), '');
});

test('T1.6 el contenido menciona primavera y cada fragmento nuevo tiene traducción al español', () => {
  assert.match(home, /springtime in Cancun/);
  const need = ['Springtime hockey in the Caribbean', 'springtime', 'springtime in Cancun', 'sunshine, sea breeze and spring energy', 'in Cancun.',
    'Join the challenge and enjoy hockey, sunshine and the Caribbean spring.',
    'and experience hockey with the Caribbean sun, sea and good vibes in the same trip.'];
  for (const en of need) assert.ok(tr.some(e => e.en === en && e.es), `falta traducción: ${en}`);
  assert.ok(tr.some(e => e.en.startsWith(', giving you the chance to enjoy hockey and the Caribbean sun')));
  assert.ok(tr.some(e => e.en.endsWith('live the tournament in') && e.es.endsWith('vive el torneo en')));
});

test('T1.7 sin entradas de traducción duplicadas', () => {
  const seen = new Set();
  for (const e of tr) { assert.ok(!seen.has(e.en), `duplicada: ${e.en}`); seen.add(e.en); }
});
