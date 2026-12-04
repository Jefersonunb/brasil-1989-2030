import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server/app.js';

let server, base;
before(() => new Promise(r => { server = createApp().listen(0, () => { base = `http://127.0.0.1:${server.address().port}`; r(); }); }));
after(() => new Promise(r => server.close(r)));

const get = async (p) => { const r = await fetch(base + p); return { status: r.status, type: r.headers.get('content-type') || '', body: r.headers.get('content-type')?.includes('json') ? await r.json() : await r.text() }; };

test('saúde e versão', async () => {
  const h = await get('/api/health'); assert.equal(h.status, 200); assert.equal(h.body.status, 'ok');
  const v = await get('/api/version'); assert.equal(v.status, 200); assert.ok(v.body.version);
});
test('dados do manual', async () => {
  const d = await get('/api/data'); assert.equal(d.status, 200); assert.ok(d.body.resultado);
  const k = await get('/api/data/resultado'); assert.equal(k.status, 200); assert.ok(k.body.turno2);
  assert.equal((await get('/api/data/inexistente')).status, 404);
});
test('sumário, seção e busca', async () => {
  const m = await get('/api/manual'); assert.equal(m.status, 200); assert.ok(m.body.parts.length > 10);
  const id = m.body.parts[1].sections[0].id;
  const s = await get('/api/manual/secoes/' + id); assert.equal(s.status, 200); assert.ok(s.body.html.length > 100);
  const b = await get('/api/busca?q=' + encodeURIComponent('Doutrina Monroe')); assert.equal(b.status, 200); assert.ok(b.body.total > 0);
  assert.equal((await get('/api/busca?q=a')).status, 400);
});
test('front-end e documentos', async () => {
  const i = await get('/'); assert.equal(i.status, 200); assert.match(i.body, /estados e dos municípios/);
  const pdf = await fetch(base + '/docs/Brasil_1989-2030_manual.pdf', { method: 'HEAD' }); assert.equal(pdf.status, 200);
  assert.equal((await get('/api/nada')).status, 404);
});

test('aplicativo instalável: manifest, ícones e service worker', async () => {
  const m = await get('/manifest.webmanifest'); assert.equal(m.status, 200);
  const man = JSON.parse(typeof m.body === 'string' ? m.body : JSON.stringify(m.body));
  assert.equal(man.display, 'standalone'); assert.ok(man.icons.some(i => i.sizes === '512x512'));
  for (const i of man.icons) assert.equal((await fetch(base + '/' + i.src, { method: 'HEAD' })).status, 200);
  const sw = await fetch(base + '/sw.js'); assert.equal(sw.status, 200);
  const src = await sw.text(); assert.ok(!src.includes('__BUILD__')); assert.equal(sw.headers.get('cache-control'), 'no-cache');
  // todos os arquivos pré-carregados pelo service worker existem
  const list = JSON.parse(src.match(/SHELL_FILES = (\[[\s\S]*?\]);/)[1].replace(/'/g, '"').replace(/,\s*\]/, ']'));
  for (const f of list) assert.equal((await fetch(base + '/' + f.replace(/^\.\//, ''))).status, 200, f);
});
