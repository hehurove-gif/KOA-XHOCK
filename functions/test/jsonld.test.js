import { test } from 'node:test';
import assert from 'node:assert/strict';
import config from '../../eleventy.config.js';
import site from '../../src/_data/site.js';
import event from '../../src/_data/event.js';

// Toma el filtro real de Eleventy sin construir el sitio.
const filtros = {};
config({ addPassthroughCopy() {}, addFilter: (n, f) => { filtros[n] = f; } });
const ld = (extra) => JSON.parse(filtros.eventJsonLd({ ...event, ...extra }, site));
const estado = (s) => ({ isOpen: s === 'open', isSoon: s === 'soon', isClosed: s === 'closed' });

test('JSON-LD: declara performer en cualquier estado', () => {
  for (const s of ['open', 'soon', 'closed']) assert.ok(ld(estado(s)).performer.name);
});

test('JSON-LD: antes de la venta hay oferta con precio y PreOrder, sin validFrom inventado', () => {
  const { offers } = ld({ ...estado('soon'), salesOpensAt: '' });
  assert.equal(offers.price, String(event.price));
  assert.equal(offers.priceCurrency, event.currency);
  assert.equal(offers.availability, 'https://schema.org/PreOrder');
  assert.equal(offers.validFrom, undefined);
});

test('JSON-LD: venta abierta = InStock; validFrom en hora de Cancún', () => {
  const { offers } = ld({ ...estado('open'), salesOpensAt: '2027-01-15T10:00' });
  assert.equal(offers.availability, 'https://schema.org/InStock');
  assert.equal(offers.validFrom, '2027-01-15T10:00:00-05:00');
});

test('JSON-LD: venta cerrada no ofrece boletos', () => {
  assert.equal(ld(estado('closed')).offers, undefined);
});
