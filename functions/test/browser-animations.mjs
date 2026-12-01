// Fase 2 · pruebas en navegador real: animaciones activas, apagadas con movimiento reducido y sin desbordes.
//   XHOCK_STATUS=open npm run build && CHROME_PATH=/usr/bin/google-chrome node functions/test/browser-animations.mjs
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
}).listen(8802);

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const ok = m => console.log('ok  ' + m);
const open = async (opts = {}) => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...opts });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/googletagmanager|facebook|challenges\.cloudflare/, r => r.abort());
  await page.goto('http://localhost:8802/index.html');
  await page.waitForTimeout(500);
  return { ctx, page, errors };
};

try {
  // 1. Movimiento normal
  let { ctx, page, errors } = await open();
  const petal = await page.$eval('.petals span', el => ({ name: getComputedStyle(el).animationName, pe: getComputedStyle(el.parentElement).pointerEvents }));
  assert.equal(petal.name, 'petal-fall'); assert.equal(petal.pe, 'none'); ok('pétalos animados y sin capturar clics');
  const shimmer = await page.$eval('.hero .line--accent', el => getComputedStyle(el).animationName);
  assert.equal(shimmer, 'accent-shimmer'); ok('brillo de acento activo en el hero');
  await page.hover('.nav__links a');
  await page.waitForTimeout(450);
  const underline = await page.$eval('.nav__links a', el => getComputedStyle(el, '::after').transform);
  assert.notEqual(underline, 'none'); assert.ok(underline !== 'matrix(0, 0, 0, 1, 0, 0)', 'el subrayado debe crecer'); ok('subrayado del menú al pasar el cursor');
  const dirs = await page.$$eval('.stat-card.fade-up', els => els.map(e => e.style.getPropertyValue('--enter-dir')));
  assert.ok(dirs.length >= 3 && dirs.includes('1') && dirs.includes('-1')); ok(`entrada alternada por lado (${dirs.join(',')})`);
  for (let y = 0; y < 9000; y += 600) { await page.evaluate(v => scrollTo(0, v), y); await page.waitForTimeout(90); }
  await page.waitForTimeout(700);
  const hidden = await page.$$eval('.fade-up', els => els.filter(e => getComputedStyle(e).opacity < 0.99).length);
  assert.equal(hidden, 0); ok('al recorrer la página todos los bloques terminan visibles');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  assert.equal(overflow, false); ok('sin desplazamiento horizontal a 1280 px');
  assert.deepEqual(errors, []); ok('sin errores de JavaScript'); await ctx.close();

  // 2. Móvil: sin desbordes y menos pétalos
  ({ ctx, page, errors } = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }));
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), false); ok('sin desplazamiento horizontal a 390 px');
  const shown = await page.$$eval('.petals span', els => els.filter(e => getComputedStyle(e).display !== 'none').length);
  assert.equal(shown, 5); ok('en móvil solo se muestran 5 pétalos');
  assert.deepEqual(errors, []); await ctx.close();

  // 3. Movimiento reducido
  ({ ctx, page, errors } = await open({ reducedMotion: 'reduce' }));
  assert.equal(await page.$eval('.petals', el => getComputedStyle(el).display), 'none'); ok('movimiento reducido: sin pétalos');
  assert.equal(await page.$eval('.hero .line--accent', el => getComputedStyle(el).animationName), 'none'); ok('movimiento reducido: sin brillo');
  const dirsRm = await page.$$eval('.stat-card.fade-up', els => els.map(e => e.style.getPropertyValue('--enter-dir')).filter(Boolean));
  assert.equal(dirsRm.length, 0); ok('movimiento reducido: sin entrada alternada');
  const hiddenRm = await page.$$eval('.fade-up', els => els.filter(e => getComputedStyle(e).opacity < 0.99).length);
  assert.equal(hiddenRm, 0); ok('movimiento reducido: todo visible de inmediato');
  assert.deepEqual(errors, []); await ctx.close();
} finally { await browser.close(); server.close(); }
