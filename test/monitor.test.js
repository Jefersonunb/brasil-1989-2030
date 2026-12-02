import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'node:http';
import { analisarTexto, analisar } from '../server/monitor/modelo.js';
import { falaNoTitulo, quemFala, aprendeMinistros } from '../server/monitor/falas.js';
import { tipoAto } from '../server/monitor/atos.js';
import { parseFeed, semTags } from '../server/monitor/util.js';
import { createApp } from '../server/app.js';

test('modelo: temas, sinais e limites de palavra', () => {
  const a = analisarTexto('Lula assina projeto de lei antifacção e anuncia parceria com governadores');
  assert.ok(a.temas.includes('seguranca'));
  assert.ok(a.sinais.janela.includes('assina'));
  assert.ok(a.sinais.parceria.includes('parceria'));
  assert.deepEqual(analisarTexto('Pacote de suspensão na Copa').temas, []);
  const r = analisar({ falas: [{ id: '1', titulo: 'Ministra anuncia programa de saúde com estados', data: new Date().toISOString(), atores: ['Ministro(a) · Saúde'], fonteNome: 'x', fonteTipo: 'oficial' }] });
  assert.equal(r.janelas.length, 1);
  assert.ok(r.temas.find(t => t.id === 'saude').n7 === 1);
});

test('falas: só entra da imprensa quando o integrante do governo fala no título', () => {
  assert.equal(falaNoTitulo('Lula pede desculpas por fala sobre FHC'), true);
  assert.equal(falaNoTitulo('Fila do INSS continua zerada, afirma ministro'), true);
  assert.equal(falaNoTitulo('Os índices de aprovação de Lula, segundo pesquisa'), false);
  assert.equal(falaNoTitulo('Alckmin é a melhor escolha possível para a Segurança Pública, diz coordenador'), false);
  assert.deepEqual(quemFala('Ministra da Saúde anuncia vacina'), ['Ministro(a) · Saúde']);
  const m = aprendeMinistros('Wolney Queiroz, ministro da Previdência Social, falou hoje', {});
  assert.equal(m['Wolney Queiroz'], 'Previdência Social');
});

test('atos e feeds', () => {
  assert.equal(tipoAto('PORTARIA Nº 12'), 'Portaria');
  assert.equal(tipoAto('Instrução Normativa SRF'), 'Instrução Normativa');
  assert.equal(tipoAto('Decreto Legislativo nº 3'), null);
  assert.equal(tipoAto('MEDIDA PROVISÓRIA Nº 1.400'), 'Medida Provisória');
  const f = parseFeed('<rss><channel><item><title><![CDATA[Título &amp; teste]]></title><link>https://x/1</link><pubDate>Wed, 02 Dec 2026 14:00:00 GMT</pubDate><description>&lt;p&gt;Resumo&lt;/p&gt;</description></item></channel></rss>');
  assert.equal(f[0].titulo, 'Título & teste'); assert.equal(f[0].resumo, 'Resumo'); assert.equal(f[0].data, '2026-12-02T14:00:00.000Z');
  assert.equal(semTags('<b>a</b>&nbsp;b'), 'a b');
});

test('API do monitor sem coleta ligada', async () => {
  const srv = createApp().listen(0); const port = srv.address().port;
  const get = (p, method = 'GET') => new Promise(res => { const r = request.request({ port, path: p, method }, x => { let b = ''; x.on('data', c => { b += c; }); x.on('end', () => res({ status: x.statusCode, body: b })); }); r.end(); });
  assert.deepEqual(JSON.parse((await get('/api/monitor/status')).body), { ativo: false });
  assert.equal((await get('/api/monitor/atualizar', 'POST')).status, 503);
  srv.close();
});

test('IA: material com evidências identificadas', async () => {
  const { montarMaterial } = await import('../server/monitor/ia.js');
  const agora = Date.now();
  const m = montarMaterial({ falas: [{ titulo: 'Lula anuncia programa', url: 'https://x/1', data: new Date(agora).toISOString(), atores: ['Presidente Lula'], tipo: 'Discurso', fonteNome: 'Planalto' }], atos: [{ titulo: 'Decreto nº 1', tipo: 'Decreto', orgao: 'Presidência', data: new Date(agora).toISOString().slice(0, 10), ementa: 'x' }] }, agora);
  assert.match(m.texto, /F1 \|.*Lula anuncia programa/);
  assert.match(m.texto, /A1 \|.*Decreto nº 1/);
  assert.equal(m.evidencias.F1.url, 'https://x/1');
});
