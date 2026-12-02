// Monitores do Congresso: composição das casas, mudanças partidárias, titulares e suplentes,
// sessões, comissões, pautas, votações e proposições em tramitação.
import { getJSON, pool, hojeBR, norm, corta, semTags } from './util.js';

const CD = 'https://dadosabertos.camara.leg.br/api/v2';
const SF = 'https://legis.senado.leg.br/dadosabertos';
const arr = x => x == null ? [] : Array.isArray(x) ? x : [x];
export const BLOCO = { PT: 'Esquerda', PCDOB: 'Esquerda', PV: 'Esquerda', PSB: 'Esquerda', PSOL: 'Esquerda', REDE: 'Esquerda', PDT: 'Esquerda', PL: 'Direita ideológica', NOVO: 'Direita ideológica', MISSAO: 'Direita ideológica', PRTB: 'Direita ideológica' };
const bloco = sg => BLOCO[norm(sg).toUpperCase().replace(/[^A-Z]/g, '')] || (sg ? 'Centro' : 'Sem partido');

/* ------------------------------ Câmara ------------------------------ */
async function camaraComposicao(estado) {
  const leg = (await getJSON(`${CD}/legislaturas?itens=1&ordem=DESC&ordenarPor=id`)).dados[0];
  const atuais = (await getJSON(`${CD}/deputados?itens=1000&ordem=ASC&ordenarPor=nome`)).dados;
  const membros = atuais.map(d => ({ id: d.id, nome: d.nome, partido: d.siglaPartido, uf: d.siglaUf, bloco: bloco(d.siglaPartido), foto: d.urlFoto }));
  // histórico completo da legislatura, renovado uma vez por dia (cerca de 600 consultas)
  let hist = estado.historico;
  const velho = !hist || hist.legislatura !== leg.id || Date.now() - hist.em > 20 * 3600e3;
  if (velho) {
    const todos = (await getJSON(`${CD}/deputados?idLegislatura=${leg.id}&itens=1000`)).dados;
    const ids = [...new Map(todos.map(d => [d.id, d])).values()];
    const eventos = [];
    await pool(ids, 8, async d => {
      const h = (await getJSON(`${CD}/deputados/${d.id}/historico`)).dados.filter(x => x.idLegislatura === leg.id).sort((a, b) => a.dataHora.localeCompare(b.dataHora));
      let antes = null;
      for (const x of h) {
        const st = x.descricaoStatus || '';
        if (/Alteração de partido/i.test(st) && antes && antes !== x.siglaPartido) eventos.push({ casa: 'Câmara', tipo: 'partido', data: x.dataHora, id: d.id, nome: x.nomeEleitoral || d.nome, uf: x.siglaUf || d.siglaUf, de: antes, para: x.siglaPartido });
        else if (/^Entrada/i.test(st) && !/Posse de Eleito Titular - Posse na Sessão Preparatória/i.test(st)) eventos.push({ casa: 'Câmara', tipo: 'entrada', data: x.dataHora, id: d.id, nome: x.nomeEleitoral || d.nome, uf: x.siglaUf || d.siglaUf, partido: x.siglaPartido, condicao: x.condicaoEleitoral, motivo: st.replace(/^Entrada - /, '') });
        else if (/^Saída/i.test(st) && !/Término da Legislatura/i.test(st)) eventos.push({ casa: 'Câmara', tipo: 'saida', data: x.dataHora, id: d.id, nome: x.nomeEleitoral || d.nome, uf: x.siglaUf || d.siglaUf, partido: x.siglaPartido, condicao: x.condicaoEleitoral, motivo: st.replace(/^Saída - /, '') });
        if (x.siglaPartido) antes = x.siglaPartido;
      }
    });
    hist = { legislatura: leg.id, em: Date.now(), eventos: eventos.sort((a, b) => b.data.localeCompare(a.data)) };
  }
  // partido no início da legislatura (para medir o saldo das trocas)
  const condicao = {}; for (const e of hist.eventos) if (e.condicao && !condicao[e.id]) condicao[e.id] = e.condicao;
  membros.forEach(m => { m.condicao = condicao[m.id] === 'Suplente' ? 'Suplente' : 'Titular'; });
  return { legislatura: { id: leg.id, inicio: leg.dataInicio, fim: leg.dataFim }, total: 513, membros, historico: hist };
}

/* ------------------------------ Senado ------------------------------ */
async function senadoComposicao(estado) {
  const atual = arr((await getJSON(`${SF}/senador/lista/atual.json`)).ListaParlamentarEmExercicio.Parlamentares.Parlamentar);
  const afast = arr((await getJSON(`${SF}/senador/afastados.json`)).AfastamentoAtual?.Parlamentares?.Parlamentar);
  const membros = atual.map(p => {
    const i = p.IdentificacaoParlamentar, m = p.Mandato || {};
    const ex = arr(m.Exercicios?.Exercicio).sort((a, b) => String(b.DataInicio).localeCompare(a.DataInicio))[0] || {};
    return { id: i.CodigoParlamentar, nome: i.NomeParlamentar, partido: i.SiglaPartidoParlamentar || 'S/Partido', uf: i.UfParlamentar, bloco: bloco(i.SiglaPartidoParlamentar), foto: i.UrlFotoParlamentar, condicao: /suplente/i.test(m.DescricaoParticipacao) ? m.DescricaoParticipacao : 'Titular', titular: m.Titular?.NomeParlamentar || null, desde: ex.DataInicio || null, blocoParlamentar: i.Bloco?.NomeApelido || null };
  });
  const afastados = afast.map(p => {
    const i = p.IdentificacaoParlamentar, m = p.Mandato || {};
    const ex = arr(m.Exercicios?.Exercicio).filter(e => e.DataFim).sort((a, b) => String(b.DataFim).localeCompare(a.DataFim))[0] || {};
    return { id: i.CodigoParlamentar, nome: i.NomeParlamentar, partido: i.SiglaPartidoParlamentar, uf: m.UfParlamentar, condicao: m.DescricaoParticipacao, desde: ex.DataFim || null, causa: ex.DescricaoCausaAfastamento || '', titular: m.Titular?.NomeParlamentar || null };
  });
  const eventos = [];
  // suplentes em exercício e afastamentos recentes
  membros.filter(m => m.condicao !== 'Titular').forEach(m => eventos.push({ casa: 'Senado', tipo: 'entrada', data: m.desde, id: m.id, nome: m.nome, uf: m.uf, partido: m.partido, condicao: m.condicao, motivo: `Em exercício no lugar de ${m.titular || 'titular'}` }));
  afastados.filter(a => /titular/i.test(a.condicao) && a.desde && a.desde >= '2023-02-01').forEach(a => eventos.push({ casa: 'Senado', tipo: 'saida', data: a.desde, id: a.id, nome: a.nome, uf: a.uf, partido: a.partido, condicao: 'Titular', motivo: a.causa || 'Afastamento' }));
  // filiações (trocas de partido desde o início da legislatura), renovadas uma vez por dia
  let fil = estado.filiacoes;
  if (!fil || Date.now() - fil.em > 20 * 3600e3) {
    const trocas = [];
    await pool(membros, 6, async m => {
      const f = arr((await getJSON(`${SF}/senador/${m.id}/filiacoes.json`)).FiliacaoParlamentar?.Parlamentar?.Filiacoes?.Filiacao).sort((a, b) => a.DataFiliacao.localeCompare(b.DataFiliacao));
      for (let k = 1; k < f.length; k++) if (f[k].DataFiliacao >= '2023-02-01') trocas.push({ casa: 'Senado', tipo: 'partido', data: f[k].DataFiliacao, id: m.id, nome: m.nome, uf: m.uf, de: f[k - 1].Partido.SiglaPartido, para: f[k].Partido.SiglaPartido });
    });
    fil = { em: Date.now(), trocas };
  }
  return { total: 81, membros, afastados, eventos: [...eventos, ...fil.trocas].sort((a, b) => String(b.data).localeCompare(String(a.data))), filiacoes: fil };
}

/* --------------------------- agenda e tramitação --------------------------- */
const deliberativa = t => /deliberativ/i.test(t);
async function camaraAgenda() {
  const ini = hojeBR(-2), fim = hojeBR(8);
  let eventos = [];
  for (let p = 1; p <= 4; p++) { const r = (await getJSON(`${CD}/eventos?dataInicio=${ini}&dataFim=${fim}&itens=100&pagina=${p}&ordem=ASC&ordenarPor=dataHoraInicio`)).dados; eventos = eventos.concat(r); if (r.length < 100) break; }
  const ev = eventos.map(e => ({ casa: 'Câmara', id: e.id, inicio: e.dataHoraInicio, fim: e.dataHoraFim, situacao: e.situacao, tipo: e.descricaoTipo, descricao: corta(semTags(e.descricao), 500), orgaos: e.orgaos.map(o => ({ sigla: o.sigla, nome: o.nomeResumido || o.apelido || o.nome, tipo: o.tipoOrgao })), local: e.localCamara?.nome || e.localExterno || '', url: `https://www.camara.leg.br/evento-legislativo/${e.id}`, pauta: [] }));
  const comPauta = ev.filter(e => deliberativa(e.tipo) && e.situacao !== 'Cancelada' && e.inicio >= hojeBR(-1)).slice(0, 40);
  await pool(comPauta, 6, async e => {
    const p = (await getJSON(`${CD}/eventos/${e.id}/pauta`)).dados;
    e.pauta = p.map(i => ({ titulo: i.titulo, ementa: corta(i.proposicao_?.ementa || '', 360), regime: i.regime, topico: i.topico, relator: i.relator ? `${i.relator.nome}` : null, situacao: i.situacaoItem || null, url: i.proposicao_ ? `https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=${i.proposicao_.id}` : null }));
  });
  const vot = (await getJSON(`${CD}/votacoes?dataInicio=${hojeBR(-10)}&dataFim=${hojeBR()}&itens=200&ordem=DESC&ordenarPor=dataHoraRegistro`)).dados
    .map(v => ({ casa: 'Câmara', id: v.id, data: v.dataHoraRegistro || v.data, orgao: v.siglaOrgao, descricao: v.descricao, aprovada: v.aprovacao === 1 ? true : v.aprovacao === 0 ? false : null, url: v.uriEvento ? `https://www.camara.leg.br/evento-legislativo/${v.uriEvento.split('/').pop()}` : null }));
  // proposições com tramitação recente (PEC, PLP, PL, MPV) e onde estão agora
  const props = (await getJSON(`${CD}/proposicoes?siglaTipo=PEC&siglaTipo=PLP&siglaTipo=PL&siglaTipo=MPV&dataInicio=${hojeBR(-4)}&dataFim=${hojeBR()}&itens=100&ordem=DESC&ordenarPor=id`)).dados;
  const det = await pool(props.slice(0, 70), 8, async p => {
    const d = (await getJSON(`${CD}/proposicoes/${p.id}`)).dados, s = d.statusProposicao || {};
    return { casa: 'Câmara', id: p.id, sigla: `${p.siglaTipo} ${p.numero}/${p.ano}`, ementa: corta(p.ementa, 400), orgao: s.siglaOrgao, situacao: s.descricaoSituacao, tramitacao: s.descricaoTramitacao, despacho: corta(s.despacho || '', 240), regime: s.regime, data: s.dataHora, apreciacao: s.apreciacao, url: `https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=${p.id}` };
  });
  return { eventos: ev, votacoes: vot, proposicoes: det.filter(x => x && !x.erro) };
}
async function senadoAgenda() {
  const ini = hojeBR(-2), fim = hojeBR(8), meses = [...new Set([ini.slice(0, 7), fim.slice(0, 7)])];
  const ev = [];
  for (const m of meses) {
    const s = arr((await getJSON(`${SF}/plenario/agenda/mes/${m.replace('-', '')}01.json`)).AgendaPlenario?.Sessoes?.Sessao);
    for (const x of s) if (x.Data >= ini && x.Data <= fim) ev.push({ casa: 'Senado', id: 'sf-' + x.CodigoSessao, inicio: `${x.Data}T${x.Hora || '00:00'}`, situacao: x.SituacaoSessao, tipo: String(x.TipoSessao || '').trim().toLowerCase().replace(/^./, c => c.toUpperCase()), descricao: semTags(x.Comunicado || ''), orgaos: [{ sigla: x.Casa === 'CN' ? 'CN' : 'PLEN', nome: x.Casa === 'CN' ? 'Congresso Nacional' : 'Plenário do Senado', tipo: 'Plenário' }], local: x.LocalSessao, url: `https://www25.senado.leg.br/web/atividade/sessao-plenaria/-/pauta/${x.CodigoSessao}`, pauta: arr(x.Materias?.Materia).map(i => ({ titulo: i.DescricaoIdentificacaoMateria, ementa: corta(i.Ementa, 360), regime: i.Apreciacao, relator: null, url: `https://www25.senado.leg.br/web/atividade/materias/-/materia/${i.CodigoMateria}` })) });
  }
  const r = arr((await getJSON(`${SF}/comissao/agenda/${ini.replace(/-/g, '')}/${fim.replace(/-/g, '')}.json`)).AgendaReuniao?.reunioes?.reuniao);
  for (const x of r) {
    const partes = arr(x.partes?.parte ?? x.partes);
    const itens = partes.flatMap(p => arr(p.itens?.item ?? p.itens)).filter(i => i && i.nome).map(i => ({ titulo: i.nome, ementa: corta(i.doma?.ementa || '', 360), regime: i.isTerminativo === 'true' ? 'Terminativo' : null, relator: i.relator?.nome || null, url: i.doma?.idProcesso ? `https://www25.senado.leg.br/web/atividade/materias/-/materia/${i.doma.idProcesso}` : null }));
    ev.push({ casa: 'Senado', id: 'sfc-' + x.codigo, inicio: String(x.dataInicio).slice(0, 16), situacao: x.situacao, tipo: partes.some(p => p.isDeliberativa === 'true') ? 'Reunião deliberativa' : (x.tipo?.descricao || 'Reunião'), descricao: corta(semTags(partes.map(p => p.finalidade || p.evento?.finalidade || '').filter(Boolean).join(' · ')), 500), orgaos: [{ sigla: x.colegiadoCriador?.sigla, nome: x.colegiadoCriador?.nome, tipo: x.colegiadoCriador?.descricaoTipo }], local: x.local, url: `https://legis.senado.leg.br/comissoes/reuniao?reuniao=${x.codigo}`, pauta: itens });
  }
  let vot = [];
  try { vot = arr(await getJSON(`${SF}/votacao?dataInicio=${hojeBR(-10)}&dataFim=${hojeBR()}`)).map(v => ({ casa: 'Senado', id: 'sf-' + v.codigoSessaoVotacao, data: v.dataSessao, orgao: 'PLEN', descricao: `${v.identificacao} · ${v.descricaoVotacao}`, aprovada: v.resultadoVotacao === 'A' ? true : v.resultadoVotacao === 'R' ? false : null, url: v.codigoMateria ? `https://www25.senado.leg.br/web/atividade/materias/-/materia/${v.codigoMateria}` : null })); } catch {}
  return { eventos: ev.sort((a, b) => a.inicio.localeCompare(b.inicio)), votacoes: vot };
}

export async function coletarComposicao(estado = {}) {
  const status = [], out = { camara: null, senado: null };
  try { out.camara = await camaraComposicao(estado.camara || {}); status.push({ id: 'cd-comp', nome: 'Câmara · deputados em exercício e histórico', ok: true, itens: out.camara.membros.length }); }
  catch (e) { out.camara = estado.camara || null; status.push({ id: 'cd-comp', nome: 'Câmara · deputados em exercício e histórico', ok: false, erro: String(e.message || e) }); }
  try { out.senado = await senadoComposicao(estado.senado || {}); status.push({ id: 'sf-comp', nome: 'Senado · senadores em exercício, afastados e filiações', ok: true, itens: out.senado.membros.length }); }
  catch (e) { out.senado = estado.senado || null; status.push({ id: 'sf-comp', nome: 'Senado · senadores em exercício, afastados e filiações', ok: false, erro: String(e.message || e) }); }
  // diferenças desde a última leitura (entradas, saídas e trocas que ainda não aparecem no histórico oficial)
  const detectadas = [...(estado.detectadas || [])];
  for (const casa of ['camara', 'senado']) {
    const antes = estado[casa]?.membros, agora = out[casa]?.membros; if (!antes || !agora || estado[casa] === out[casa]) continue;
    const A = new Map(antes.map(m => [String(m.id), m])), B = new Map(agora.map(m => [String(m.id), m])), quando = new Date().toISOString(), nomeCasa = casa === 'camara' ? 'Câmara' : 'Senado';
    for (const [id, m] of B) { const a = A.get(id); if (!a) detectadas.push({ casa: nomeCasa, tipo: 'entrada', data: quando, id, nome: m.nome, uf: m.uf, partido: m.partido, condicao: m.condicao, motivo: 'Passou a constar entre os parlamentares em exercício', detectado: true }); else if (a.partido !== m.partido) detectadas.push({ casa: nomeCasa, tipo: 'partido', data: quando, id, nome: m.nome, uf: m.uf, de: a.partido, para: m.partido, detectado: true }); }
    for (const [id, m] of A) if (!B.has(id)) detectadas.push({ casa: nomeCasa, tipo: 'saida', data: quando, id, nome: m.nome, uf: m.uf, partido: m.partido, condicao: m.condicao, motivo: 'Deixou de constar entre os parlamentares em exercício', detectado: true });
  }
  out.detectadas = detectadas.slice(-300);
  return { ...out, status };
}
export async function coletarAgenda() {
  const status = [], out = { eventos: [], votacoes: [], proposicoes: [] };
  try { const c = await camaraAgenda(); out.eventos.push(...c.eventos); out.votacoes.push(...c.votacoes); out.proposicoes.push(...c.proposicoes); status.push({ id: 'cd-agenda', nome: 'Câmara · eventos, pautas, votações e proposições', ok: true, itens: c.eventos.length }); }
  catch (e) { status.push({ id: 'cd-agenda', nome: 'Câmara · eventos, pautas, votações e proposições', ok: false, erro: String(e.message || e) }); }
  try { const s = await senadoAgenda(); out.eventos.push(...s.eventos); out.votacoes.push(...s.votacoes); status.push({ id: 'sf-agenda', nome: 'Senado · plenário, comissões e votações', ok: true, itens: s.eventos.length }); }
  catch (e) { status.push({ id: 'sf-agenda', nome: 'Senado · plenário, comissões e votações', ok: false, erro: String(e.message || e) }); }
  out.eventos.sort((a, b) => String(a.inicio).localeCompare(String(b.inicio)));
  out.votacoes.sort((a, b) => String(b.data).localeCompare(String(a.data)));
  return { ...out, status };
}

/* ---------------- votações nominais no plenário da Câmara e orientação do governo ---------------- */
// Vitória do governo: orientou Sim e o resultado foi aprovado, ou orientou Não e foi rejeitado.
export async function coletarVotosGoverno(cache = {}) {
  const dias = Object.keys(cache).length ? 12 : 45;
  const vs = (await getJSON(`${CD}/votacoes?idOrgao=180&dataInicio=${hojeBR(-dias)}&dataFim=${hojeBR()}&itens=200&ordem=DESC&ordenarPor=dataHoraRegistro`)).dados;
  const novos = vs.filter(v => !cache[v.id]);
  await pool(novos, 4, async v => {
    const o = (await getJSON(`${CD}/votacoes/${v.id}/orientacoes`)).dados || [];
    const gov = o.find(x => /^governo$/i.test(String(x.siglaPartidoBloco).trim()));
    const m = String(v.descricao || '').match(/Sim:\s*(\d+);\s*N[ãa]o:\s*(\d+)/i);
    const resultado = v.aprovacao === 1 ? true : v.aprovacao === 0 ? false : m ? +m[1] > +m[2] : null;
    const orient = gov ? String(gov.orientacaoVoto || '').trim() : '';
    let vitoria = null;
    if (resultado !== null && /^sim$/i.test(orient)) vitoria = resultado; else if (resultado !== null && /^n[ãa]o$/i.test(orient)) vitoria = !resultado;
    cache[v.id] = { id: v.id, data: v.dataHoraRegistro || v.data, descricao: corta(v.descricao, 240), nominal: o.length > 0, orient, resultado, vitoria, placar: m ? `${m[1]} x ${m[2]}` : null };
  });
  const lim = hojeBR(-400);
  for (const k of Object.keys(cache)) if (String(cache[k].data).slice(0, 10) < lim) delete cache[k];
  return cache;
}
