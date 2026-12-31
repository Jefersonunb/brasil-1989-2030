// Edições mensais das análises. A cada execução: refaz a edição parcial do mês corrente, fecha
// a do mês anterior (uma vez) e reconstrói o índice da biblioteca. Edições fechadas não mudam mais;
// as que estão no repositório (web/analises) têm prioridade sobre as geradas.
import { mkdir, readFile, writeFile, readdir, rename } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MODELOS, NOMES, prepararCorpus } from './modelos.js';
import { hojeBR, corta } from '../monitor/util.js';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const SEMENTES = process.env.ANALISES_SEMENTES || path.join(RAIZ, 'web', 'analises');
export const SUBS = Object.keys(MODELOS);
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const rotuloMes = id => { const [a, m] = id.split('-'); return `${MESES[+m - 1]} de ${a}`; };
const fimDoMes = id => { const [a, m] = id.split('-').map(Number); return new Date(Date.UTC(a, m, 0)).toISOString().slice(0, 10); };
const mesAnterior = id => { const [a, m] = id.split('-').map(Number); return m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, '0')}`; };
const lerJSON = async f => { try { return JSON.parse(await readFile(f, 'utf8')); } catch { return null; } };
const gravarJSON = async (f, o) => { await mkdir(path.dirname(f), { recursive: true }); await writeFile(f + '.tmp', JSON.stringify(o, null, 1)); await rename(f + '.tmp', f); };

async function listar(dir, sub) { try { return (await readdir(path.join(dir, sub))).filter(f => /^\d{4}-\d{2}\.json$/.test(f)).map(f => f.slice(0, 7)); } catch { return []; } }
// edição de um mês: a do repositório (se fechada) vale mais que a gerada
async function edicao(dirGer, sub, id) {
  const s = await lerJSON(path.join(SEMENTES, sub, id + '.json')), g = await lerJSON(path.join(dirGer, sub, id + '.json'));
  if (s && s.status === 'fechada') return s;
  return g || s;
}
async function todas(dirGer, sub) {
  const ids = [...new Set([...(await listar(SEMENTES, sub)), ...(await listar(dirGer, sub))])].sort();
  return (await Promise.all(ids.map(id => edicao(dirGer, sub, id)))).filter(Boolean);
}

/* ---------- narrativa por regras (sempre disponível) ---------- */
const lista = xs => xs.length <= 1 ? xs.join('') : xs.slice(0, -1).join(', ') + ' e ' + xs.at(-1);
const v = (n, s, p) => `${n} ${n === 1 ? s : p}`;
function narrativaRegras(sub, r, ed) {
  const f = r.fatos || {}, mes = rotuloMes(ed.id), parcial = ed.status === 'parcial' ? ` (até ${ed.periodo.ate.split('-').reverse().join('/')})` : '';
  if (sub === 'foresight') {
    const ac = f.acesos || [];
    return { sintese: `Em ${mes}${parcial}, ${ac.length ? `${v(ac.length, 'sinal de alerta do manual esteve em destaque', 'sinais de alerta do manual estiveram em destaque')} no noticiário: ${lista(ac.map(x => x.toLowerCase()))}` : 'nenhum sinal de alerta do manual ganhou destaque no noticiário'}. ${f.taxa !== null && f.taxa !== undefined ? `O governo venceu ${f.taxa}% das ${f.votacoes} votações nominais em que orientou a bancada na Câmara.` : 'Não houve votações nominais com orientação do governo no período.'} A força motriz mais presente no noticiário foi ${String(f.driver?.nome || '—').toLowerCase()}.`,
      leitura: (f.sinais || []).filter(s => s.mencoes).sort((a, b) => b.mencoes - a.mencoes).slice(0, 4).map(s => `${s.sinal}: ${v(s.mencoes, 'menção', 'menções')}${s.variacao !== null ? ` (${s.variacao > 0 ? '+' : ''}${s.variacao}% sobre o mês anterior)` : ''}${s.medida ? `; ${s.medida}` : ''}.`),
      implicacoes: [f.taxa !== null && f.taxa < 70 ? 'Taxa de vitória abaixo de 70%: se persistir por dois trimestres, o manual indica revisão da coalizão (cenário "Governo refém").' : f.taxa >= 75 ? 'Taxa de vitória acima da meta de 75%, compatível com o cenário de Reconstrução.' : 'Acompanhar a taxa de vitória: a meta do manual é ficar acima de 75%.', ...(ac.includes('Aprovação') ? ['Pesquisas de aprovação dominaram o noticiário: conferir se a avaliação se aproxima do limiar de 30%.'] : [])] };
  }
  if (sub === 'atores') {
    return { sintese: `Em ${mes}${parcial}, o ator mais presente no noticiário e nas falas foi ${f.maisVisto?.nome || '—'} (${v(f.maisVisto?.mencoes || 0, 'menção', 'menções')}). ${f.subiu ? `No índice ajustado, ${f.subiu.nome} foi quem mais ganhou peso (+${f.subiu.delta})` : 'Ainda não há edição anterior para comparar o índice'}${f.caiu ? ` e ${f.caiu.nome} quem mais perdeu (${f.caiu.delta}).` : '.'}`,
      leitura: [`No Congresso em exercício, a esquerda soma ${f.cd?.esquerda} deputados e ${f.sf?.esquerda} senadores; o centro, ${f.cd?.centro} e ${f.sf?.centro}; a direita ideológica, ${f.cd?.direita} e ${f.sf?.direita}.`, ...(f.redesL || []).map(rd => `Rede ${rd.rede}: ${rd.peso}% do poder estimado no mês (manual: ${rd.manual}%).`)],
      implicacoes: ['O índice do mês mede visibilidade, não força estrutural: subidas sustentadas por dois ou três meses merecem revisão da matriz de atores do manual.'] };
  }
  if (sub === 'historia') {
    const g = f.reg || {};
    return { sintese: `Registro de ${mes}${parcial}: ${f.taxa !== null && f.taxa !== undefined ? `o governo venceu ${f.taxa}% das ${f.nom} votações nominais em que orientou` : 'sem votações nominais com orientação do governo'}; a esquerda tem ${g.esqCamara} deputados e ${g.esqSenado} senadores em exercício; houve ${v(g.trocas, 'troca de partido', 'trocas de partido')} e ${v(g.movimentos, 'entrada ou saída', 'entradas ou saídas')} de titulares e suplentes.`,
      leitura: [`Base ampliada (esquerda, MDB e PSD) na Câmara: ${g.baseCamara} deputados, ${g.baseCamara >= 257 ? 'acima' : `${257 - g.baseCamara} abaixo`} da maioria absoluta.`, `PL na Câmara: ${g.plCamara} deputados em exercício.`, `Presidente: ${v(g.falasPresidente, 'fala registrada', 'falas registradas')}. Executivo: ${v(g.decretos, 'decreto', 'decretos')} e ${v(g.mps, 'medida provisória', 'medidas provisórias')}.`],
      implicacoes: ['Os registros mensais formam a série do mandato 2027–2030 e alimentam as metas do manual (Seção 11.5).'] };
  }
  if (sub === 'geopolitica') {
    const L = f.linhas || [];
    return { sintese: `Em ${mes}${parcial}, a frente externa mais presente foi ${L[0]?.nome || '—'} (${v(L[0]?.mencoes || 0, 'menção', 'menções')})${L[1] ? `, seguida de ${L[1].nome} (${L[1].mencoes})` : ''}. Houve ${v(f.press, 'notícia', 'notícias')} de pressão dos EUA e ${v(f.falasExt, 'fala', 'falas')} do governo sobre política externa.`,
      leitura: L.filter(l => l.mencoes).slice(0, 5).map(l => `${l.nome}: ${l.mencoes}${l.variacao !== null ? ` (${l.variacao > 0 ? '+' : ''}${l.variacao}%)` : ''}.`),
      implicacoes: [f.press ? 'Revisar as notícias de pressão listadas: atos formais dos EUA contra a eleição ou o governo são sinal de ruptura no manual (Seção 7.7).' : 'Sem pressão nova dos EUA no noticiário do mês.'] };
  }
  const L = f.linhas || [];
  return { sintese: `Em ${mes}${parcial}, o eixo mais presente foi ${String(L[0]?.nome || '—').toLowerCase()} (${v(L[0]?.mencoes || 0, 'menção', 'menções')})${L[1] ? `, seguido de ${String(L[1].nome).toLowerCase()} (${L[1].mencoes})` : ''}.`,
    leitura: L.filter(l => l.mencoes).map(l => `${l.nome}: ${l.mencoes}${l.variacao !== null ? ` (${l.variacao > 0 ? '+' : ''}${l.variacao}%)` : ''}.`),
    implicacoes: ['Emendas, cargos e integridade são o termômetro do patrimonialismo e do clientelismo descritos na Seção 3.8; plataformas e IA, da disputa descrita na Seção 5.9.'] };
}

/* ---------- narrativa por IA (opcional) ---------- */
async function narrativaIA(sub, r, ed, base) {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  const resumo = JSON.stringify({ indicadores: r.indicadores, blocos: r.blocos.map(b => ({ titulo: b.titulo, linhas: (b.linhas || []).slice(0, 14).map(l => Array.isArray(l) ? l : Object.fromEntries(Object.entries(l).filter(([k]) => k !== 'evidencias').slice(0, 9))) })), evidencias: r.blocos.flatMap(b => (b.linhas || []).flatMap(l => l.evidencias || (l.titulo ? [l] : []))).slice(0, 30).map(e => `${String(e.data).slice(0, 10)} · ${e.titulo}`) });
  const corpo = { model: process.env.IA_MODELO || 'claude-sonnet-5-5', max_tokens: 2000, system: `Você é analista do SIEC (Sistema de Inteligência Estratégica da Conjuntura), que acompanha a conjuntura política do Brasil, dos estados e dos municípios, e escreve a análise mensal da subseção "${NOMES[sub]}", usando como referência os quadros analíticos do diagnóstico nacional de 2026. Use apenas os dados fornecidos. Português do Brasil, frases curtas e diretas, sem adjetivos de propaganda. Responda só com JSON: {"sintese":"3 a 5 frases","leitura":["até 5 parágrafos curtos"],"implicacoes":["até 4 implicações práticas para a estratégia"]}`, messages: [{ role: 'user', content: `Edição: ${rotuloMes(ed.id)} (${ed.status}, de ${ed.periodo.de} a ${ed.periodo.ate}).\nBase do manual: ${base}\nResultados do modelo:\n${resumo}` }] };
  const res = await fetch(process.env.IA_URL || 'https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' }, body: JSON.stringify(corpo) });
  if (!res.ok) throw new Error(`IA ${res.status}`);
  const j = await res.json(); const t = (j.content || []).map(c => c.text || '').join(''); const o = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
  return { sintese: String(o.sintese || ''), leitura: (o.leitura || []).map(String).slice(0, 6), implicacoes: (o.implicacoes || []).map(String).slice(0, 5), autor: `IA (${j.model || corpo.model})` };
}

/* ---------- geração ---------- */
export async function gerarAnalises(estado, dir, { forcarIA = false, reserva = null } = {}) {
  const base = await lerJSON(path.join(RAIZ, 'web', 'data', 'data.json'));
  const raiz = path.join(dir, 'analises');
  const hoje = hojeBR(), atual = hoje.slice(0, 7), anterior = mesAnterior(atual);
  const falas = estado.falas?.itens || [], atos = estado.atos?.itens || [], noticias = estado.noticias?.itens || [];
  const votosT = Object.values(estado.votosgov || {});
  const nominaisT = Object.values(estado.votacoes?.cache || {}).filter(v => v.nominal);
  const parlT = estado.votacoes?.parl || { c: {}, s: {} };
  const comp = estado.composicao || {};
  const eventos = [...(comp.camara?.historico?.eventos || []), ...(comp.senado?.eventos || []), ...(comp.detectadas || [])];
  const primeiroDado = [...noticias, ...falas].map(x => String(x.data).slice(0, 10)).sort()[0] || hoje;
  const log = [];
  for (const id of [anterior, atual]) {
    const fechar = id !== atual;
    for (const sub of SUBS) {
      const existente = await edicao(raiz, sub, id);
      // reserva: edição publicada online, usada quando tem mais material que a local (contêiner desligado parte do mês)
      const online = reserva ? await reserva(sub, id).catch(() => null) : null;
      const docs = e => e?.base?.documentos || 0;
      if (fechar && existente?.status === 'fechada') {
        if (online?.status === 'fechada' && docs(online) > docs(existente)) { await gravarJSON(path.join(raiz, sub, id + '.json'), { ...online, origem: 'online' }); log.push(`${sub} ${id} fechada (versão online, ${docs(online)} docs)`); }
        continue;
      }
      if (fechar && !existente && primeiroDado > `${id}-15` && !online) continue; // fecha o mês anterior uma vez, se houver dados suficientes
      const de = `${id}-01`, ate = fechar ? fimDoMes(id) : hoje;
      const corpus = prepararCorpus({ noticias, falas, atos }, de, ate);
      const dentro = x => { const d = String(x.data || '').slice(0, 10); return d >= de && d <= ate; };
      const hist = (await todas(raiz, sub)).filter(e => e.id < id);
      const prev = hist.filter(e => e.status === 'fechada').at(-1) || hist.at(-1) || null;
      const ctx = { id, corpus, prev, base, comp, votos: votosT.filter(dentro), nominais: nominaisT.filter(dentro), parl: parlT, eventosMes: eventos.filter(dentro), falas: falas.filter(dentro), atosMes: atos.filter(dentro), registrosAnteriores: hist.map(e => e.registro).filter(Boolean) };
      const r = MODELOS[sub](ctx);
      const dias = Math.max(0, Math.round((new Date(ate) - new Date(de > primeiroDado ? de : primeiroDado)) / 864e5) + 1);
      const ed = { id, sub, titulo: `${NOMES[sub]} · ${rotuloMes(id)}`, status: fechar ? 'fechada' : 'parcial', periodo: { de, ate }, dias, geradoEm: new Date().toISOString(), base: { documentos: corpus.length, noticias: corpus.filter(d => d.tipoDoc === 'noticia').length, falas: corpus.filter(d => d.tipoDoc === 'fala').length, atos: ctx.atosMes.length, votacoes: ctx.votos.filter(v => v.vitoria !== null).length }, anterior: prev?.id || null, indicadores: r.indicadores, blocos: r.blocos, ...(r.registro ? { registro: r.registro } : {}) };
      let narr = narrativaRegras(sub, r, ed); narr.autor = 'Modelo do SIEC (regras)';
      // IA: no fechamento sempre; na parcial, no máximo uma vez por dia
      const ultimaIA = existente?.narrativa?.autor?.startsWith('IA') ? existente.narrativa.em : null;
      if (process.env.ANTHROPIC_API_KEY && (fechar || forcarIA || !ultimaIA || String(ultimaIA).slice(0, 10) !== hoje)) {
        try { const n = await narrativaIA(sub, r, ed, corta(JSON.stringify(base.politicas.map(p => p.num + ' ' + p.titulo)), 600)); if (n) narr = n; } catch (e) { log.push(`ia ${sub}: ${e.message}`); }
      } else if (ultimaIA && existente?.narrativa) narr = existente.narrativa;
      ed.narrativa = { em: narr.em || new Date().toISOString(), ...narr };
      if (online && docs(online) > docs(ed)) {
        // a versão online viu mais dias do mês: ela vale, com o status desta execução (fechada no fechamento)
        const o = { ...online, origem: 'online', geradoEmOnline: online.geradoEm };
        if (fechar) { o.status = 'fechada'; o.periodo = { de, ate }; o.titulo = ed.titulo; }
        await gravarJSON(path.join(raiz, sub, id + '.json'), o);
        log.push(`${sub} ${id} ${o.status} (versão online: ${docs(online)} docs; local: ${docs(ed)})`);
        continue;
      }
      await gravarJSON(path.join(raiz, sub, id + '.json'), ed);
      log.push(`${sub} ${id} ${ed.status} (${corpus.length} docs)`);
    }
  }
  await gravarJSON(path.join(raiz, 'indice.json'), await construirIndice(raiz));
  return log;
}

// biblioteca: lista de edições por subseção e a edição em destaque (a mais completa e atual)
export async function construirIndice(raiz) {
  const subs = {};
  for (const sub of SUBS) {
    const eds = (await todas(raiz, sub)).sort((a, b) => b.id.localeCompare(a.id));
    const fechada = eds.find(e => e.status === 'fechada'), parcial = eds.find(e => e.status === 'parcial');
    const destaque = parcial && (!fechada || (parcial.id > fechada.id && parcial.dias >= 10)) ? parcial : (fechada || parcial);
    subs[sub] = { nome: NOMES[sub], destaque: destaque?.id || null, edicoes: eds.map(e => ({ id: e.id, rotulo: rotuloMes(e.id), status: e.status, de: e.periodo.de, ate: e.periodo.ate, dias: e.dias, geradoEm: e.geradoEm, autor: e.narrativa?.autor || '', sintese: corta(e.narrativa?.sintese || '', 240), documentos: e.base?.documentos || 0 })) };
  }
  return { atualizadoEm: new Date().toISOString(), subsecoes: subs };
}
