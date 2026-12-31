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

test('análises mensais: edições, fechamento e índice', async () => {
  const { mkdtemp, readFile } = await import('node:fs/promises');
  const os = await import('node:os'); const path = await import('node:path');
  process.env.ANALISES_SEMENTES = await mkdtemp(path.join(os.tmpdir(), 'sem-'));
  const { gerarAnalises } = await import('../server/analises/edicoes.js?t=' + Date.now());
  const dir = await mkdtemp(path.join(os.tmpdir(), 'anl-'));
  const hoje = new Date(Date.now() - 3 * 3600e3), iso = hoje.toISOString();
  const mesAnt = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 5).toISOString();
  const estado = {
    falas: { itens: [{ titulo: 'Lula anuncia programa contra o crime organizado', url: 'https://x/1', data: iso, atores: ['Presidente Lula'], fonteTipo: 'oficial', fonteNome: 'Planalto' }, { titulo: 'Ministro fala sobre petróleo e diesel', url: 'https://x/0', data: mesAnt, atores: ['Ministro(a)'], fonteTipo: 'oficial', fonteNome: 'Planalto' }] },
    noticias: { itens: [{ titulo: 'Copom mantém juros e Selic', url: 'https://x/2', data: iso, fonteNome: 'Agência' }, { titulo: 'Trump anuncia tarifa contra o Brasil', url: 'https://x/3', data: iso, fonteNome: 'Agência' }] },
    atos: { itens: [{ titulo: 'Decreto nº 1', tipo: 'Decreto', orgao: 'Presidência', data: iso.slice(0, 10), ementa: 'governo digital' }] },
    votosgov: { a: { id: 'a', data: iso, vitoria: true, orient: 'Sim', descricao: 'x' }, b: { id: 'b', data: iso, vitoria: false, orient: 'Não', descricao: 'y' } },
    composicao: { camara: { membros: [{ partido: 'PT' }, { partido: 'PL' }, { partido: 'MDB' }], historico: { eventos: [] } }, senado: { membros: [{ partido: 'PT' }], eventos: [] } },
  };
  await gerarAnalises(estado, dir);
  const idx = JSON.parse(await readFile(path.join(dir, 'analises', 'indice.json'), 'utf8'));
  for (const sub of ['historia', 'atores', 'foresight', 'geopolitica', 'teoria']) assert.ok(idx.subsecoes[sub].edicoes.length >= 1, sub);
  const id = iso.slice(0, 7);
  const fs = JSON.parse(await readFile(path.join(dir, 'analises', 'foresight', id + '.json'), 'utf8'));
  assert.equal(fs.status, 'parcial');
  assert.equal(fs.indicadores.find(i => /vitória/.test(i.rotulo)).valor, 50);
  assert.ok(fs.narrativa.sintese.length > 20);
  const geo = JSON.parse(await readFile(path.join(dir, 'analises', 'geopolitica', id + '.json'), 'utf8'));
  assert.ok(geo.blocos.find(b => b.id === 'pressao').linhas.length === 1);
  const hist = JSON.parse(await readFile(path.join(dir, 'analises', 'historia', id + '.json'), 'utf8'));
  assert.equal(hist.registro.ptCamara, 1);
  // o mês anterior foi acompanhado (há dados até o dia 15) e é fechado
  const ant = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 15).toISOString().slice(0, 7);
  const fechada = JSON.parse(await readFile(path.join(dir, 'analises', 'foresight', ant + '.json'), 'utf8'));
  assert.equal(fechada.status, 'fechada');
  delete process.env.ANALISES_SEMENTES;
});

test('edições de novembro de 2026 no repositório', async () => {
  const { readFile } = await import('node:fs/promises');
  for (const sub of ['historia', 'atores', 'foresight', 'geopolitica', 'teoria']) {
    const e = JSON.parse(await readFile(new URL(`../web/analises/${sub}/2026-11.json`, import.meta.url), 'utf8'));
    assert.equal(e.status, 'fechada'); assert.ok(e.narrativa.sintese.length > 100); assert.ok(e.blocos.length >= 2);
  }
});

test('integração com o GitHub exposta na API', async () => {
  const srv = createApp({ integracao: { estado: { repositorio: 'x/y', versao: { emDia: true }, sincronizacao: { ligada: false } }, verificarVersao: async () => {} } }).listen(0);
  const r = await fetch(`http://127.0.0.1:${srv.address().port}/api/integracao`).then(x => x.json());
  assert.equal(r.ativa, true); assert.equal(r.versao.emDia, true);
  srv.close();
});

test('ministérios: anúncios para 2027 e dados do Congresso eleito', async () => {
  const { detectarAnuncios } = await import('../server/monitor/ministerios.js');
  const a = detectarAnuncios([{ titulo: 'Geraldo Alckmin vai comandar o Ministério da Segurança Pública em 2027', data: '2026-12-01' }, { titulo: 'Lula anuncia Luiz Trabuco para a Fazenda', data: '2026-11-28' }, { titulo: 'Lula anuncia Plano Safra para a Agricultura', data: '2026-12-01' }, { titulo: 'Ministra da Cultura visita aquicultura', data: '2026-12-01' }]);
  assert.deepEqual(a.map(x => [x.nome, x.pasta]), [['Geraldo Alckmin', 'seguranca-publica'], ['Luiz Trabuco', 'fazenda']]);
  const { readFile } = await import('node:fs/promises');
  const c = JSON.parse(await readFile(new URL('../web/data/congresso2027.json', import.meta.url), 'utf8'));
  assert.equal(c.camara.length, 513); assert.equal(c.senado.length, 81);
  const cur = JSON.parse(await readFile(new URL('../web/data/ministerios-curadoria.json', import.meta.url), 'utf8'));
  assert.ok(cur.proximoMandato.some(p => p.pasta === 'fazenda'));
});

test('votações nominais: índices de governismo, fidelidade, presença e coesão', async () => {
  const { indices, emSessao, chaveP } = await import('../server/monitor/votacoes.js');
  const parl = { 1: ['A', 'PT', 'SP'], 2: ['B', 'PT', 'RJ'], 3: ['C', 'PL', 'MG'] };
  const vs = [
    { data: '2026-11-03T18:00', gov: 'S', orient: { PT: 'S', PL: 'N' }, votos: { 1: 'S', 2: 'S', 3: 'N' } },
    { data: '2026-11-04T18:00', gov: 'N', orient: { PT: 'N', PL: 'S' }, votos: { 1: 'N', 2: 'S', 3: 'S' } },
    { data: '2026-11-05T18:00', gov: null, orient: {}, votos: { 1: 'S', 3: 'F:MIS' } },
  ];
  const ix = indices(vs, parl, ['1', '2', '3']);
  assert.equal(ix.parlamentares[1].governismo, 100);
  assert.equal(ix.parlamentares[2].governismo, 50);
  assert.equal(ix.parlamentares[2].fidelidade, 50);
  assert.equal(ix.parlamentares[2].presenca, 66.7); // não votou na 3ª
  assert.equal(ix.parlamentares[3].presenca, 66.7); // ausente em missão
  assert.equal(ix.partidos.find(p => p.partido === 'PT').coesao, 50); // média de Rice: 1 e 0 (a 3ª, com 1 voto, não conta)
  assert.equal(chaveP('Progressistas'), 'PP'); assert.equal(chaveP('UNIÃO'), 'UNIAO');
  assert.equal(emSessao(new Date('2026-12-02T20:00:00Z')), true); // quarta, 17h em Brasília
  assert.equal(emSessao(new Date('2026-12-06T20:00:00Z')), false); // domingo
});

test('monitoramento local: 53 recortes, classificação e secretariado', async () => {
  const L = await import('../server/monitor/locais.js');
  const R = await L.recortes();
  assert.equal(R.length, 53); assert.equal(R.filter(r => r.tipo === 'estado').length, 27);
  const ba = R.find(r => r.id === 'cap-ba'); assert.equal(ba.nome, 'Salvador'); assert.ok(ba.chefe);
  const r = R.find(r => r.id === 'uf-ba');
  assert.equal(L.classificar({ titulo: 'Governador Jerônimo diz que obras seguem em 2027' }, r), 'fala');
  assert.equal(L.classificar({ titulo: 'Jerônimo inaugura hospital em Feira de Santana' }, r), 'agenda');
  const s = L.secretarios([{ titulo: 'Assista: entrevista com o secretário de Saúde José Bestene', data: '2026-12-01', url: 'x' }, { titulo: 'Maria Souza, secretária de Educação, anuncia concurso', data: '2026-12-02', url: 'y' }]);
  assert.deepEqual(s.map(x => [x.pasta, x.nome]).sort(), [['Educação', 'Maria Souza'], ['Saúde', 'José Bestene']]);
});

test('secretariado: extrai pastas e titulares de páginas oficiais', async () => {
  const { extrairPagina, extrairTitular, ehNome, fontes } = await import('../server/monitor/secretariados.js');
  const html = `<nav><a>Secretarias</a></nav><h2>Equipe de Governo</h2><p>Vice-Governador</p><p>Geraldo Júnior</p>
    <h3>Secretário da Fazenda</h3><p>Manoel Vitório</p><h3>Secretária da Saúde</h3><p>Roberta Santana</p>
    <p>Secretaria de Cultura: Bruno Monteiro</p><p>Secretaria da Educação (em exercício)</p><p>Marcius Gomes</p><p>Secretarias</p><p>Mapa do Site</p>`;
  const r = extrairPagina(html);
  assert.ok(r.find(x => /Fazenda/.test(x[0]) && x[1] === 'Manoel Vitório'));
  assert.ok(r.find(x => /Cultura/.test(x[0]) && x[1] === 'Bruno Monteiro'));
  assert.ok(r.find(x => /Educa/.test(x[0]) && x[1] === 'Marcius Gomes'));
  assert.ok(!r.find(x => x[1] === 'Mapa do Site'));
  assert.equal(ehNome('Secretaria de Saúde'), null);
  assert.equal(ehNome('JOÃO CARLOS DA SILVA'), 'João Carlos da Silva');
  assert.equal(extrairTitular('<h1>Secretaria Municipal de Educação</h1><p>Secretário: João Gilberto Folha</p>').titular, 'João Gilberto Folha');
  const F = await fontes(); assert.ok(Object.keys(F).length >= 5 && Object.values(F).every(f => /^https:\/\//.test(f.url)));
});

test('eleições por estado: arquivos de resultados e malhas para as 27 UFs', async () => {
  const { readFile } = await import('node:fs/promises');
  for (const uf of ['AC', 'BA', 'DF', 'SP', 'RS']) {
    const E = JSON.parse(await readFile(`web/data/eleicoes/${uf}.json`, 'utf8')), G = JSON.parse(await readFile(`web/data/malhas/${uf}.json`, 'utf8'));
    assert.ok(E.presidente.t2.length === 2 && E.governador.t1.length && E.senado.t1.length);
    const ids = Object.keys(E.municipios); assert.ok(ids.length >= 1);
    assert.ok(ids.every(id => G.paths[id]), `malha cobre ${uf}`);
  }
});

test('reserva: completa itens perdidos sem duplicar e só fora do GitHub Actions', async () => {
  const { juntar, reservaLigada } = await import('../server/monitor/reserva.js');
  const r = juntar([{ id: 'a', url: 'u1', data: '2026-12-20' }], [{ id: 'a', url: 'u1', data: '2026-12-20' }, { id: 'b', url: 'u2', data: '2026-12-25' }, { id: 'c', url: 'u1', data: '2026-12-26' }]);
  assert.equal(r.n, 1); assert.deepEqual(r.itens.map(x => x.id), ['b', 'a']);
  const ant = process.env.GITHUB_ACTIONS; process.env.GITHUB_ACTIONS = 'true'; assert.equal(reservaLigada(), false);
  if (ant === undefined) delete process.env.GITHUB_ACTIONS; else process.env.GITHUB_ACTIONS = ant;
});
