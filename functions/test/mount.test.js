import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../../worker/index.js';

// Assets simulado: responde con la ruta que recibió y redirige .html como Cloudflare.
const env = {
  ASSETS: {
    fetch: async request => {
      const { pathname } = new URL(request.url);
      if (pathname === '/terms.html') return new Response(null, { status: 307, headers: { Location: '/terms' } });
      return new Response(pathname);
    }
  }
};
const get = path => worker.fetch(new Request(`https://koa-hub.com${path}`), env, {});

test('sin diagonal redirige a /Xhock/ conservando la consulta', async () => {
  for (const path of ['/Xhock', '/xhock']) {
    const response = await get(`${path}?lang=es`);
    assert.equal(response.status, 301);
    assert.equal(response.headers.get('Location'), 'https://koa-hub.com/Xhock/?lang=es');
  }
});

test('quita el prefijo antes de pedir los archivos', async () => {
  assert.equal(await (await get('/Xhock/assets/css/styles.css')).text(), '/assets/css/styles.css');
  assert.equal(await (await get('/xhock/')).text(), '/');
});

test('las redirecciones conservan el prefijo', async () => {
  assert.equal((await get('/Xhock/terms.html')).headers.get('Location'), '/Xhock/terms');
});

test('la API y las variantes internas siguen igual bajo el prefijo', async () => {
  const api = await get('/Xhock/api/no-existe');
  assert.equal(api.status, 404);
  assert.match(api.headers.get('Content-Type'), /json/);
  assert.equal((await get('/Xhock/_v/open/')).status, 404);
});

test('fuera del prefijo no cambia nada', async () => {
  assert.equal(await (await get('/xhockey')).text(), '/xhockey');
  assert.equal(await (await get('/terms')).text(), '/terms');
});
