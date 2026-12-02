// Fase 3 · pruebas en navegador real: esqueletos sin CLS, sin ocultar contenido, movimiento reducido, admin con error/timeout.
//   XHOCK_STATUS=open npm run build && CHROME_PATH=/usr/bin/google-chrome node functions/test/browser-skeletons.mjs
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import assert from 'node:assert/strict';

const root = process.env.SITE_DIR || '_site';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  let p = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
  if (!existsSync(p)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }).end(readFileSync(p));
}).listen(8803);
const B = 'http://localhost:8803/';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const ok = m => console.log('ok  ' + m);
const mk = async (opts = {}) => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...opts });
  await ctx.route(/googletagmanager|facebook|challenges\.cloudflare/, r => r.abort());
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  return { ctx, page, errors };
};

try {
  // 1. tickets: esqueleto con JS y sin CLS al sustituirlo por el bloque real
  let { ctx, page, errors } = await mk();
  await page.addInitScript(() => {
    window.__cls = 0;
    new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput) window.__cls += e.value; })).observe({ type: 'layout-shift', buffered: true });
  });
  await page.goto(B + 'tickets.html', { waitUntil: 'load' });
  await page.waitForTimeout(800);
  assert.equal(await page.$$eval('#tmPlayers [data-skeleton]', e => e.length), 0); ok('tickets: el esqueleto se reemplaza por el jugador real');
  assert.equal(await page.getAttribute('#tmPlayers', 'aria-busy'), 'false'); ok('tickets: aria-busy=false al terminar');
  assert.equal(await page.$$eval('#tmPlayers [data-player-index]', e => e.length), 1);
  const cls = await page.evaluate(() => window.__cls);
  assert.ok(cls < 0.02, 'CLS ' + cls); ok('tickets: CLS ' + cls.toFixed(4) + ' (< 0.02)');
  assert.deepEqual(errors, []); await ctx.close();

  // 2. tickets sin JS: el esqueleto no se pinta y el formulario sigue ahí
  ctx = await browser.newContext({ javaScriptEnabled: false }); page = await ctx.newPage();
  await page.goto(B + 'tickets.html');
  assert.equal(await page.$eval('.skel-player', e => getComputedStyle(e).display), 'none'); ok('sin JS: esqueleto de jugador no se pinta');
  assert.equal(await page.$eval('#ticketForm', e => getComputedStyle(e).display !== 'none'), true); ok('sin JS: el formulario es visible');
  await ctx.close();

  // 3. altura del esqueleto == altura del bloque real (CLS 0 por diseño)
  ({ ctx, page } = await mk());
  await page.route('**/assets/js/script.js', r => r.abort());
  await page.goto(B + 'tickets.html');
  const skelH = await page.$eval('.skel-player', e => e.getBoundingClientRect().height);
  await ctx.close();
  ({ ctx, page } = await mk());
  await page.goto(B + 'tickets.html'); await page.waitForTimeout(600);
  const realH = await page.$eval('[data-player-index]', e => e.getBoundingClientRect().height);
  assert.ok(Math.abs(skelH - realH) <= 4, `esqueleto ${skelH} vs real ${realH}`); ok(`altura esqueleto ${skelH.toFixed(1)} px ≈ real ${realH.toFixed(1)} px`);
  await ctx.close();

  // 4. index: fotos con esqueleto terminan marcadas; contenido principal nunca con opacity 0 por el esqueleto
  ({ ctx, page, errors } = await mk());
  await page.goto(B + 'index.html', { waitUntil: 'load' }); await page.waitForTimeout(600);
  for (let y = 0; y < 9000; y += 700) { await page.evaluate(v => scrollTo(0, v), y); await page.waitForTimeout(80); }
  await page.waitForTimeout(500);
  const pending = await page.$$eval('img[data-skel-img]:not(.is-loaded)', e => e.length);
  assert.equal(pending, 0); ok('index: todas las fotos con esqueleto quedaron cargadas');
  const h1op = await page.$eval('h1', e => getComputedStyle(e).opacity); assert.equal(h1op, '1'); ok('index: el título principal está visible');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), false); ok('index: sin desborde horizontal');
  assert.deepEqual(errors, []); await ctx.close();

  // 5. index: foto lenta muestra el brillo; con movimiento reducido es estático
  for (const rm of [false, true]) {
    ({ ctx, page } = await mk({ reducedMotion: rm ? 'reduce' : 'no-preference' }));
    await page.route('**/assets/img/team-ice-480.webp', async r => { await new Promise(s => setTimeout(s, 2500)); r.continue(); });
    await page.goto(B + 'index.html', { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(500);
    const an = await page.$eval('img[src*="team-ice-480"]', e => getComputedStyle(e).animationName);
    const bg = await page.$eval('img[src*="team-ice-480"]', e => getComputedStyle(e).backgroundImage);
    assert.match(bg, /linear-gradient/);
    assert.equal(an, rm ? 'none' : 'skel-bg'); ok(`index: foto lenta con esqueleto (${rm ? 'movimiento reducido: estático' : 'animado'})`);
    await ctx.close();
  }

  // 6. páginas estáticas: sin esqueleto que tape texto; velo de traducción se retira
  for (const pg of ['terms.html', 'privacy.html', 'success.html']) {
    ({ ctx, page, errors } = await mk());
    await page.goto(B + pg + '?lang=es', { waitUntil: 'load' }); await page.waitForTimeout(700);
    assert.equal(await page.evaluate(() => document.documentElement.classList.contains('i18n-loading')), false);
    assert.equal(await page.evaluate(() => document.documentElement.lang), 'es');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), false);
    assert.deepEqual(errors, []); ok(pg + ': i18n español intacto y sin velo residual'); await ctx.close();
  }
  // diccionario caído: no se queda cargando y el texto sigue visible
  ({ ctx, page } = await mk());
  await page.route('**/assets/i18n-es.json', r => r.abort());
  await page.goto(B + 'terms.html?lang=es', { waitUntil: 'load' }); await page.waitForTimeout(700);
  assert.equal(await page.evaluate(() => document.documentElement.classList.contains('i18n-loading')), false);
  assert.ok((await page.innerText('main')).length > 200); ok('terms: si falla el diccionario el velo se retira y el texto queda visible');
  await ctx.close();

  // 7. admin: esqueleto durante la carga, error por fallo y por timeout (reloj acelerado)
  ({ ctx, page, errors } = await mk());
  let release;
  await page.route('**/api/admin/registrations*', r => new Promise(res => { release = () => { r.fulfill({ status: 500, body: '{}' }); res(); }; }));
  await page.goto(B + 'admin/index.html');
  await page.fill('#adm-token', 'x'); await page.click('#adm-form button[type=submit]');
  await page.waitForSelector('.skel-rows [class*=skel]');
  assert.equal(await page.getAttribute('.adm__wrap', 'aria-busy'), 'true');
  assert.equal(await page.$eval('.skel-rows', e => e.getAttribute('aria-hidden')), 'true'); ok('admin: esqueleto de tabla aria-hidden con contenedor aria-busy');
  assert.ok(await page.$('.skel-cards')); ok('admin: esqueleto de tarjetas');
  release(); await page.waitForTimeout(300);
  assert.equal(await page.$$eval('[data-skeleton]', e => e.length), 0);
  assert.match(await page.textContent('#adm-error'), /Something went wrong \(500\)/); ok('admin: error HTTP claro y esqueleto retirado');
  assert.equal(await page.$('#adm-table') !== null, true);
  await page.unroute('**/api/admin/registrations*');
  await page.route('**/api/admin/registrations*', r => r.abort());
  await page.click('#adm-form button[type=submit]'); await page.waitForTimeout(300);
  assert.match(await page.textContent('#adm-error'), /Network error/); ok('admin: error de red claro');
  await ctx.close();

  ({ ctx, page } = await mk());
  await page.clock.install();
  await page.route('**/api/admin/registrations*', () => {});
  await page.goto(B + 'admin/index.html');
  await page.fill('#adm-token', 'x'); await page.click('#adm-form button[type=submit]');
  await page.clock.fastForward(16000); await page.waitForTimeout(200);
  assert.match(await page.textContent('#adm-error'), /took too long/);
  assert.equal(await page.$$eval('[data-skeleton]', e => e.length), 0); ok('admin: tras 15 s sin respuesta, error de tiempo y sin esqueleto');
  await ctx.close();
} finally { await browser.close(); server.close(); }
