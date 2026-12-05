// Monitoramento local: governo e legislativo dos 27 estados (incluindo o DF) e das 26 capitais.
// Executivo: falas, agenda e secretariado a partir do noticiário (Google Notícias por recorte, com fontes oficiais e imprensa);
// atos: diários oficiais municipais pelo Querido Diário (capitais cobertas) e decretos noticiados (estados).
// Legislativo: composição eleita (TSE, em web/data/legislativos.json) e notícias da Assembleia ou da Câmara Municipal.
// Sessões e votações locais ficam fora por decisão de escopo.
import { readFile } from 'node:fs/promises';
import { getText, getJSON, pool, parseFeed, corta, norm, idDe, hojeBR } from './util.js';
import { analisarTexto, analisar } from './modelo.js';

const WEB = new URL('../../web/data/', import.meta.url);
const SIGLA_AL = { AC: 'Aleac', AL: 'ALE-AL', AP: 'Alap', AM: 'Aleam', BA: 'ALBA', CE: 'Alece', DF: 'CLDF', ES: 'Ales', GO: 'Alego', MA: 'Alema', MT: 'ALMT', MS: 'Alems', MG: 'ALMG', PA: 'Alepa', PB: 'ALPB', PR: 'Alep', PE: 'Alepe', PI: 'Alepi', RJ: 'Alerj', RN: 'ALRN', RS: 'ALRS', RO: 'Alero', RR: 'ALE-RR', SC: 'Alesc', SP: 'Alesp', SE: 'Alese', TO: 'Aleto' };
const NOME_UF = { AC: 'Acre', AL: 'Alagoas', AP: 'Amapá', AM: 'Amazonas', BA: 'Bahia', CE: 'Ceará', DF: 'Distrito Federal', ES: 'Espírito Santo', GO: 'Goiás', MA: 'Maranhão', MT: 'Mato Grosso', MS: 'Mato Grosso do Sul', MG: 'Minas Gerais', PA: 'Pará', PB: 'Paraíba', PR: 'Paraná', PE: 'Pernambuco', PI: 'Piauí', RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte', RS: 'Rio Grande do Sul', RO: 'Rondônia', RR: 'Roraima', SC: 'Santa Catarina', SP: 'São Paulo', SE: 'Sergipe', TO: 'Tocantins' };

export async function recortes() {
  const [D, M, L] = await Promise.all(['data.json', 'municipios.json', 'legislativos.json'].map(f => readFile(new URL(f, WEB), 'utf8').then(JSON.parse)));
  const gov = Object.fromEntries((D.estados || []).map(e => [e.uf, e]));
  const mun = new Map(M.municipios.map(m => [m[0], m]));
  const out = [];
  for (const uf of Object.keys(NOME_UF)) {
    const e = gov[uf] || {};
    const g22 = L.governadores2022?.[uf] || [];
    out.push({ id: `uf-${uf.toLowerCase()}`, tipo: 'estado', uf, nome: NOME_UF[uf], chefe: e.governador || null, partidoChefe: e.partidoGov || null, chefe2022: g22[0] || null, partido2022: g22[1] || null, cargo: 'governador', casa: uf === 'DF' ? 'Câmara Legislativa do DF' : `Assembleia Legislativa (${SIGLA_AL[uf]})`, sigla: SIGLA_AL[uf] });
  }
  for (const [uf, c] of Object.entries(L.capitais)) {
    const m = mun.get(c.ibge); const p = m?.[5];
    out.push({ id: `cap-${uf.toLowerCase()}`, tipo: 'capital', uf, ibge: c.ibge, nome: c.nome, chefe: p?.[0] || null, partidoChefe: p?.[1] || null, cargo: 'prefeito', casa: `Câmara Municipal de ${c.nome}` });
  }
  return out;
}

const gnews = q => `https://news.google.com/rss/search?q=${encodeURIComponent(q + ' when:14d')}&hl=pt-BR&gl=BR&ceid=BR:pt-419`;
function consultas(r) {
  const chefe = r.chefe ? `"${r.chefe.split(' ').slice(0, 2).join(' ')}"` : null, ant = r.chefe2022 && r.chefe2022 !== r.chefe ? `"${r.chefe2022.split(' ').slice(0, 2).join(' ')}"` : null;
  if (r.tipo === 'estado') return {
    executivo: [`(governador OR governadora OR "governo do estado") "${r.nome}"`, ...(chefe ? [`${chefe} governador`] : []), ...(ant ? [`${ant} governador`] : []), `(secretário OR secretária) estadual "${r.nome}"`],
    atos: [`decreto (governador OR "governo do estado") "${r.nome}"`],
    legislativo: [`("Assembleia Legislativa" OR ${r.sigla}) "${r.nome}"`] };
  return {
    executivo: [`(prefeito OR prefeita OR prefeitura) "${r.nome}"`, ...(chefe ? [`${chefe} prefeito`] : []), `(secretário OR secretária) municipal "${r.nome}"`],
    atos: [],
    legislativo: [`("Câmara Municipal de ${r.nome}" OR "Câmara de ${r.nome}") vereadores`] };
}

const FALA = /\b(diz|disse|afirma|afirmou|defende|defendeu|critica|criticou|anuncia|anunciou|declara|declarou|promete|prometeu|cobra|cobrou|rebate|rebateu|garante|garantiu|avalia|avaliou|comenta|comentou|pede|pediu)\b|["“”].{8,}["“”]/i;
const AGENDA = /\b(participa|participou|visita|visitou|inaugura|inaugurou|entrega|entregou|lança|lançou|reúne|reuniu|recebe|recebeu|agenda|cerimônia|assina|assinou|vistoria|anuncia investimento)\b/i;
const SEC = /secret[áa]ri[oa]/i;
export function classificar(x, r) {
  const t = `${x.titulo} ${x.resumo || ''}`, nomes = [r.chefe, r.chefe2022].filter(Boolean).map(c => norm(c.split(' ')[0]));
  const doChefe = nomes.some(c => c.length > 2 && norm(t).includes(c)) || new RegExp(`\\b${r.cargo === 'governador' ? 'governador[a]?' : 'prefeit[oa]'}\\b`, 'i').test(t);
  if (doChefe && FALA.test(x.titulo)) return 'fala';
  if (doChefe && AGENDA.test(x.titulo)) return 'agenda';
  if (SEC.test(t)) return 'secretariado';
  return 'noticia';
}
// "Fulano, secretário de Saúde" ou "secretária de Educação, Fulana de Tal"
const NOME = "([A-ZÁÉÍÓÚÂÊÔÃÕ][a-zà-ú]+(?:\\s(?:de|da|do|dos|das|e)?\\s?[A-ZÁÉÍÓÚÂÊÔÃÕ][a-zà-ú]+){1,3})";
const PASTA = "((?:[A-ZÁÉÍÓÚ][\\wà-ú]*|de|da|do|das|dos|e|,)(?:\\s(?:[A-ZÁÉÍÓÚ][\\wà-ú]*|de|da|do|das|dos|e))*?)";
const RE_SEC = [new RegExp(`${NOME},\\s+(?:o |a )?(?:atual |novo |nova )?secret[áa]ri[oa](?:-adjunt[oa])?\\s+(?:estadual |municipal )?(?:de|da|do|das|dos)\\s+${PASTA}(?=[,.;:\\-–]|\\s(?:do|da)\\s(?:estado|munic)|$)`, 'g'),
  new RegExp(`secret[áa]ri[oa]\\s+(?:estadual |municipal )?(?:de|da|do|das|dos)\\s+${PASTA},\\s+${NOME}`, 'g'),
  new RegExp(`secret[áa]ri[oa]\\s+(?:estadual |municipal )?(?:de|da|do|das|dos)\\s+((?:[A-ZÁÉÍÓÚ][\\wà-ú]+)(?:\\s(?:e|de)\\s[A-ZÁÉÍÓÚ][\\wà-ú]+)?)\\s+${NOME}`, 'g')];
export function secretarios(itens) {
  const m = new Map();
  for (const x of itens) {
    const t = `${x.titulo}. ${x.resumo || ''}`;
    RE_SEC.forEach((re, i) => { for (const g of t.matchAll(re)) {
      const nome = (i === 0 ? g[1] : g[2]).trim(), pasta = (i === 0 ? g[2] : g[1]).replace(/,.*$/, '').trim();
      if (/^(Estado|Município|Governo|Prefeitura)\b/.test(nome)) continue;
      if (pasta.length < 4 || pasta.length > 60 || /^(Estado|Município)$/i.test(pasta) || nome.split(' ').length < 2) continue;
      const k = norm(pasta); const o = m.get(k) || { pasta, nomes: {}, ultima: null };
      o.nomes[nome] = (o.nomes[nome] || 0) + 1; if (!o.ultima || x.data > o.ultima.data) o.ultima = { data: x.data, url: x.url, titulo: x.titulo }; m.set(k, o);
    } });
  }
  return [...m.values()].map(o => { const [nome, n] = Object.entries(o.nomes).sort((a, b) => b[1] - a[1])[0]; return { pasta: o.pasta, nome, mencoes: n, ultima: o.ultima }; }).sort((a, b) => b.mencoes - a.mencoes).slice(0, 30);
}
const fonteDe = t => { const i = t.lastIndexOf(' - '); return i > 0 ? [t.slice(0, i), t.slice(i + 3)] : [t, '']; };
async function buscar(q) {
  const xml = await getText(gnews(q), { timeout: 20000, tentativas: 2 });
  return parseFeed(xml).map(x => { const [titulo, fonte] = fonteDe(x.titulo); return { id: idDe(titulo.toLowerCase()), titulo, url: x.url, data: x.data, fonteNome: fonte, resumo: '' }; });
}

async function atosQD(r, desde) {
  const qs = `gazettes?territory_ids=${r.ibge}&published_since=${desde}&querystring=${encodeURIComponent('decreto OR nomear OR exonerar')}&excerpt_size=260&number_of_excerpts=2&size=15&sort_by=descending_date`;
  // endereço principal da API pública e, se não responder, o mesmo serviço pelo site do projeto
  let j, erro;
  for (const base of ['https://api.queridodiario.ok.org.br/', 'https://queridodiario.ok.org.br/api/']) { try { j = await getJSON(base + qs, { timeout: 25000, tentativas: 1 }); break; } catch (e) { erro = e; } }
  if (!j) throw erro;
  return (j.gazettes || []).map(g => ({ id: idDe(`${g.url}`), data: g.date, titulo: `Diário Oficial de ${r.nome}${g.edition ? `, edição ${g.edition}` : ''}${g.is_extra_edition ? ' (extra)' : ''}`, url: g.url, trechos: (g.excerpts || []).map(e => corta(String(e).replace(/\s+/g, ' '), 260)), fonte: 'Querido Diário' }));
}

// coleta de um recorte; `ant` é o estado anterior desse recorte (acervo de 45 dias)
async function coletarRecorte(r, ant = {}, agora = Date.now()) {
  const Q = consultas(r), cob = {}, erros = [];
  const juntar = async (lista) => { const out = new Map(); for (const q of lista) { try { (await buscar(q)).forEach(x => out.set(x.id, x)); } catch (e) { erros.push(`${q}: ${e.message}`); } await new Promise(s => setTimeout(s, 250)); } return [...out.values()]; };
  const exec = await juntar(Q.executivo), leg = await juntar(Q.legislativo), atosN = Q.atos.length ? await juntar(Q.atos) : [];
  const limite = agora - 45 * 864e5, recente = x => x.data && new Date(x.data).getTime() >= limite;
  const mesclar = (velhos = [], novos = []) => { const m = new Map(velhos.filter(recente).map(x => [x.id, x])); novos.filter(recente).forEach(x => m.set(x.id, { ...m.get(x.id), ...x })); return [...m.values()].sort((a, b) => String(b.data).localeCompare(String(a.data))).slice(0, 200); };
  const itens = mesclar(ant.itens, exec.map(x => ({ ...x, tipo: classificar(x, r), analise: analisarTexto(x.titulo), atores: [r.chefe, r.chefe2022].filter((c, i, a) => c && a.indexOf(c) === i && norm(x.titulo).includes(norm(c.split(' ')[0]))) })));
  const legislativo = mesclar(ant.legislativo, leg.map(x => ({ ...x, analise: analisarTexto(x.titulo) })));
  let atos = ant.atos || [], fonteAtos = r.tipo === 'capital' ? 'Querido Diário' : 'decretos noticiados';
  if (r.tipo === 'capital') {
    const dia = hojeBR();
    if (ant.atosEm !== dia) { try { atos = await atosQD(r, hojeBR(-30)); ant.atosEm = dia; cob.atos = atos.length ? 'diario' : 'sem-publicacoes'; } catch (e) { cob.atos = ant.cobAtos === 'diario' ? 'diario' : 'indisponivel'; erros.push(`Querido Diário: ${e.message}`); } }
    else cob.atos = ant.cobAtos || 'indisponivel';
  } else { atos = mesclar(ant.atos, atosN.map(x => ({ ...x, analise: analisarTexto(x.titulo) }))); cob.atos = atos.length ? 'noticiado' : 'sem-registro'; }
  const m = analisar({ falas: itens, atos: atos.map(a => ({ ...a, analise: a.analise || analisarTexto(a.titulo) })), noticias: legislativo });
  const D = 864e5, n = (xs, d, f = () => true) => xs.filter(x => agora - new Date(x.data).getTime() <= d * D && f(x)).length;
  // resumo do mês corrente
  const mes = hojeBR().slice(0, 7), doMes = itens.filter(x => String(x.data).slice(0, 7) === mes || new Date(new Date(x.data).getTime() - 3 * 3600e3).toISOString().slice(0, 7) === mes);
  const contaTemas = {}; doMes.forEach(x => (x.analise?.temas || []).forEach(t => { contaTemas[t] = (contaTemas[t] || 0) + 1; }));
  const resumoMes = { mes, noticias: doMes.length, falas: doMes.filter(x => x.tipo === 'fala').length, agenda: doMes.filter(x => x.tipo === 'agenda').length, sensiveis: doMes.filter(x => x.analise?.sinais?.sensivel).length,
    temas: Object.entries(contaTemas).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, q]) => ({ id, nome: m.temas.find(t => t.id === id)?.nome || id, n: q })), legislativo: legislativo.filter(x => String(x.data).slice(0, 7) === mes).length };
  const sec = secretarios([...itens, ...legislativo]);
  cob.noticias = itens.length ? 'ok' : 'sem-registro'; cob.legislativo = legislativo.length ? 'ok' : 'sem-registro'; cob.secretariado = sec.length ? 'extraido' : 'sem-registro';
  const sens7 = n(itens, 7, x => x.analise?.sinais?.sensivel), sensAnt = n(itens, 28, x => x.analise?.sinais?.sensivel) - sens7;
  const vol7 = n(itens, 7), volAnt = n(itens, 28) - vol7;
  const alertas = [], desde = ant.desde || agora, historico = agora - desde >= 21 * D;
  if (historico && vol7 >= 8 && vol7 > 1.6 * (volAnt / 3 || 0) + 2) alertas.push({ tipo: 'pico', texto: `Volume de notícias sobre o ${r.cargo === 'governador' ? 'governo do estado' : 'governo municipal'} acima do normal: ${vol7} nos últimos 7 dias contra média de ${Math.round(volAnt / 3)} por semana nas três anteriores.` });
  if (historico ? sens7 >= 3 && sens7 > (sensAnt / 3) * 1.5 : sens7 >= 5) alertas.push({ tipo: 'sensivel', texto: `${sens7} notícias com sinais sensíveis (crise, denúncia, conflito) nos últimos 7 dias.`, exemplos: m.sensiveis.slice(0, 3) });
  m.temas.filter(t => historico && t.tendencia === 'alta' && t.n7 >= 3).slice(0, 2).forEach(t => alertas.push({ tipo: 'tema', texto: `Tema em alta: ${t.nome} (${t.n7} menções em 7 dias).` }));
  return {
    estado: { itens, legislativo, atos, atosEm: ant.atosEm, cobAtos: cob.atos, coletadoEm: agora, desde },
    publico: { id: r.id, tipo: r.tipo, uf: r.uf, nome: r.nome, ibge: r.ibge || null, chefe: r.chefe, partidoChefe: r.partidoChefe, chefe2022: r.chefe2022 || null, partido2022: r.partido2022 || null, cargo: r.cargo, casa: r.casa, atualizadoEm: new Date(agora).toISOString(), historicoDesde: new Date(desde).toISOString(),
      cobertura: cob, fonteAtos, erros: erros.slice(0, 5), alertas, resumoMes,
      modelo: { temas: m.temas.filter(t => t.n28).slice(0, 10), emAlta: m.emAlta.slice(0, 12), janelas: m.janelas.slice(0, 8), sensiveis: m.sensiveis.slice(0, 8), parcerias: m.parcerias.slice(0, 8), atividade: m.atividade },
      itens: itens.slice(0, 200).map(({ analise, ...x }) => ({ ...x, temas: analise?.temas?.slice(0, 3) || [], sensivel: !!analise?.sinais?.sensivel })),
      legislativo: legislativo.slice(0, 60).map(({ analise, ...x }) => ({ ...x, temas: analise?.temas?.slice(0, 3) || [] })),
      atos: atos.slice(0, 40).map(({ analise, ...x }) => x), secretariado: sec },
    resumo: { id: r.id, tipo: r.tipo, uf: r.uf, nome: r.nome, chefe: r.chefe, n7: vol7, falas7: n(itens, 7, x => x.tipo === 'fala'), sensiveis7: sens7, leg7: n(legislativo, 7), alertas: alertas.length, ultimo: itens[0]?.data || null, cobertura: cob, atualizadoEm: new Date(agora).toISOString() },
  };
}

// coleta os recortes vencidos (por padrão, mais de 55 minutos desde a última coleta)
export async function coletarLocais(estado = {}, { idadeMin = 55, limite = 60, gravar } = {}) {
  const R = await recortes(), agora = Date.now();
  const venc = R.filter(r => !estado[r.id]?.coletadoEm || agora - estado[r.id].coletadoEm > idadeMin * 60e3).slice(0, limite);
  const resumos = { ...(estado.__resumos || {}) }; let ok = 0, falhas = 0;
  await pool(venc, 3, async r => {
    try { const x = await coletarRecorte(r, estado[r.id] || {}, agora); estado[r.id] = x.estado; resumos[r.id] = x.resumo; await gravar?.(`local-${r.id}.json`, x.publico); if (x.publico.itens.length) ok++; else falhas++; }
    catch (e) { falhas++; }
  });
  estado.__resumos = resumos;
  const indice = { atualizadoEm: new Date().toISOString(), recortes: R.map(r => resumos[r.id] || { id: r.id, tipo: r.tipo, uf: r.uf, nome: r.nome, chefe: r.chefe, n7: null }) };
  return { estado, indice, status: [{ id: 'locais', nome: `Estados e capitais · noticiário local (${venc.length} recortes nesta coleta)`, ok: ok > 0 || !venc.length, itens: ok, erro: falhas && !ok ? 'nenhum recorte retornou notícias' : undefined }] };
}
