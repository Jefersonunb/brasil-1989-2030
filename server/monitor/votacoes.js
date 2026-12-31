// Votações nominais do plenário da Câmara e do Senado, voto a voto, a partir do dia seguinte ao 2º turno de 2026.
// Fontes: API de Dados Abertos da Câmara (votacoes, votos, orientacoes, blocos) e do Senado (votacao e
// plenario/votacao/orientacaoBancada). Votações simbólicas não têm registro individual; votações secretas só têm o placar.
import { getJSON, pool, corta, norm, hojeBR } from './util.js';

export const INICIO = '2026-10-26'; // segunda-feira seguinte ao 2º turno (25/10/2026)
const CD = 'https://dadosabertos.camara.leg.br/api/v2';
const SF = 'https://legis.senado.leg.br/dadosabertos';

// chave de partido comparável entre as duas Casas e as orientações
const ALIAS = { PROGRESSISTAS: 'PP', PODEMOS: 'PODE', UNIAOBRASIL: 'UNIAO', SOLIDARIEDADE: 'SOLIDARIEDADE', CIDADANIA: 'CIDADANIA' };
export const chaveP = s => { const k = norm(s).toUpperCase().replace(/[^A-Z]/g, ''); return ALIAS[k] || k; };
const codigo = t => {
  const k = norm(t).replace(/[^a-z0-9]/g, '');
  if (k === 'sim') return 'S'; if (k === 'nao') return 'N'; if (k.startsWith('absten')) return 'A'; if (k.startsWith('obstru')) return 'O';
  if (k.startsWith('artigo17') || k.startsWith('presidente')) return 'P'; if (k === 'pnrv') return 'R';
  if (k === 'livre' || k === 'liberado') return 'L'; return null;
};

// sessão deliberativa provável: terça a quinta, das 14h às 2h (horário de Brasília)
export function emSessao(agora = new Date()) {
  const d = new Date(agora.getTime() - 3 * 3600e3), dia = d.getUTCDay(), h = d.getUTCHours();
  return ([2, 3, 4].includes(dia) && h >= 14) || ([3, 4, 5].includes(dia) && h < 2);
}

/* ---------------- Câmara ---------------- */
async function blocosCamara() {
  const out = [];
  try {
    const b = (await getJSON(`${CD}/blocos?idLegislatura=57&itens=100`)).dados || [];
    for (const x of b) out.push(x.nome.replace(/Federa[çc][ãa]o/gi, '').split(/[,]/).flatMap(p => p.trim().split(/\s+/)).map(chaveP).filter(Boolean));
  } catch {}
  return out;
}
// orientação que vale para cada partido: a do próprio partido, senão a da federação, senão a do bloco
function orientacoesCamara(lista, blocos) {
  const partido = {}, fed = [], bl = [];
  let gov = null;
  for (const o of lista) {
    const sig = String(o.siglaPartidoBloco || '').trim(), c = codigo(o.orientacaoVoto); if (!c) continue;
    if (/^governo$/i.test(sig)) { gov = c; continue; }
    if (/^(maioria|minoria|oposi)/i.test(sig)) { partido[sig.toUpperCase()] = c; continue; }
    if (/^fdr\s/i.test(sig)) { fed.push([sig.replace(/^fdr\s+/i, '').split(/[-\s]+/).map(chaveP), c]); continue; }
    if (/^bl\s/i.test(sig)) { const ab = sig.replace(/^bl\s+/i, '').replace(/\.+$/, '').match(/[A-Z][a-z]*/g) || []; const alvo = blocos.find(ps => ab.every((t, i) => ps[i] && ps[i].startsWith(chaveP(t)))); if (alvo) bl.push([alvo, c]); continue; }
    partido[chaveP(sig)] = c;
  }
  const de = p => { const k = chaveP(p); if (partido[k]) return partido[k]; const f = fed.find(([ps]) => ps.includes(k)); if (f) return f[1]; const b = bl.find(([ps]) => ps.includes(k)); return b ? b[1] : null; };
  return { gov, partido, de, lideres: Object.fromEntries(lista.filter(o => codigo(o.orientacaoVoto)).map(o => [String(o.siglaPartidoBloco).trim(), codigo(o.orientacaoVoto)])) };
}
async function camara(cache, parl, reler) {
  const lista = []; let pag = 1;
  while (pag < 40) {
    const r = await getJSON(`${CD}/votacoes?idOrgao=180&dataInicio=${INICIO}&dataFim=${hojeBR(1)}&itens=100&pagina=${pag}&ordem=ASC&ordenarPor=dataHoraRegistro`);
    lista.push(...(r.dados || [])); if (!(r.links || []).some(l => l.rel === 'next') || (r.dados || []).length < 100) break; pag++;
  }
  const limiteSimb = hojeBR(-2), limiteNom = hojeBR(-reler);
  const fazer = lista.filter(v => { const c = cache[v.id]; if (!c) return true; const d = String(v.data || v.dataHoraRegistro).slice(0, 10); return c.nominal ? d >= limiteNom : d >= limiteSimb; });
  const blocos = fazer.length ? await blocosCamara() : [];
  let simb = 0;
  await pool(fazer, 4, async v => {
    let votos = [];
    try { votos = (await getJSON(`${CD}/votacoes/${v.id}/votos`, { tentativas: 1 })).dados || []; } catch (e) { if (!/HTTP 404/.test(e.message)) throw e; }
    if (!votos.length) { cache[v.id] = { id: v.id, nominal: false, data: v.dataHoraRegistro || v.data }; return; }
    const [det, ori] = await Promise.all([getJSON(`${CD}/votacoes/${v.id}`).then(r => r.dados).catch(() => ({})), getJSON(`${CD}/votacoes/${v.id}/orientacoes`).then(r => r.dados || []).catch(() => [])]);
    const O = orientacoesCamara(ori, blocos);
    const prop = (det.proposicoesAfetadas || [])[0] || (det.objetosPossiveis || [])[0];
    const vv = {}; const orientP = {};
    for (const x of votos) {
      const d = x.deputado_ || {}; const c = codigo(x.tipoVoto) || 'F'; vv[d.id] = c;
      parl[d.id] = [d.nome, d.siglaPartido, d.siglaUf];
      const k = chaveP(d.siglaPartido); if (!(k in orientP)) orientP[k] = O.de(d.siglaPartido);
    }
    const m = String(v.descricao || '').match(/Sim:\s*(\d+)[;,]?\s*N[ãa]o:\s*(\d+)/i);
    const res = v.aprovacao === 1 ? 'Aprovado' : v.aprovacao === 0 ? 'Rejeitado' : m ? (+m[1] > +m[2] ? 'Aprovado' : 'Rejeitado') : null;
    const idProp = String(v.id).split('-')[0];
    cache[v.id] = { id: v.id, casa: 'c', nominal: true, data: v.dataHoraRegistro || v.data,
      materia: prop ? `${prop.siglaTipo} ${prop.numero}/${prop.ano}` : null, ementa: corta(prop?.ementa || '', 260) || null,
      descricao: corta(v.descricao || det.descUltimaAberturaVotacao || '', 320), objeto: corta(det.descUltimaAberturaVotacao || '', 260) || null,
      resultado: res, gov: O.gov, orient: orientP, lideres: O.lideres, votos: vv,
      url: `https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=${idProp}` };
  });
  for (const v of Object.values(cache)) if (!v.nominal) simb++;
  return { total: lista.length, simbolicas: simb };
}

/* ---------------- Senado ---------------- */
async function senado(cache, parl, reler, desde) {
  // relê a janela habitual ou, se o monitor ficou parado mais tempo, desde a última coleta bem-sucedida
  let de = Object.keys(cache).length ? hojeBR(-reler) : INICIO;
  if (desde && desde < de) de = desde < INICIO ? INICIO : desde;
  const L = await getJSON(`${SF}/votacao?dataInicio=${de}&dataFim=${hojeBR(1)}`);
  const dias = [...new Set(L.map(v => v.dataSessao))];
  const ori = {};
  await pool(dias, 3, async d => { try { const r = await getJSON(`${SF}/plenario/votacao/orientacaoBancada/${d.replace(/-/g, '')}.json`); for (const v of r.votacoes || []) ori[v.sequencialVotacao] = v; } catch {} });
  for (const v of L) {
    const id = `sf-${v.codigoSessaoVotacao}`, o = ori[v.sequencialVotacao] || {};
    const secreta = v.votacaoSecreta === 'S';
    const vv = {};
    for (const x of v.votos || []) {
      const c = codigo(x.siglaVotoParlamentar) || ('F:' + x.siglaVotoParlamentar);
      vv[x.codigoParlamentar] = c; parl[x.codigoParlamentar] = [x.nomeParlamentar, x.siglaPartidoParlamentar, x.siglaUFParlamentar];
    }
    const lid = {}; let gov = null; const orientP = {};
    for (const x of o.orientacoesLideranca || []) { const c = codigo(x.voto); if (!c) continue; lid[x.partido] = c; if (/^governo$/i.test(x.partido)) gov = c; else orientP[chaveP(x.partido)] = c; }
    cache[id] = { id, casa: 's', nominal: !secreta, secreta, data: o.dataInicioVotacao || v.dataSessao,
      materia: v.identificacao, ementa: corta(v.ementa || '', 260), descricao: corta(v.descricaoVotacao || o.descricaoMateria || '', 320), objeto: o.descricaoMateria || null,
      resultado: v.resultadoVotacao === 'A' ? 'Aprovado' : v.resultadoVotacao === 'R' ? 'Rejeitado' : null,
      placarOficial: o.qtdVotosSim !== undefined ? { S: o.qtdVotosSim, N: o.qtdVotosNao, A: o.qtdVotosAbstencao } : null,
      gov, orient: orientP, lideres: lid, votos: secreta ? {} : vv,
      url: `https://www25.senado.leg.br/web/atividade/materias/-/materia/${v.codigoMateria}` };
  }
  return { total: L.length };
}

/* ---------------- índices ---------------- */
// governismo: % dos votos Sim/Não iguais à orientação do governo (Sim/Não) · fidelidade: idem à orientação do partido
// presença: votações nominais em que registrou voto, entre as que ocorreram desde a primeira vez que votou no período
// coesão (índice de Rice): |Sim − Não| / (Sim + Não) da bancada, média das votações
export function indices(vots, parl, membrosAtuais = []) {
  const P = {}, primeira = {};
  const ord = [...vots].sort((a, b) => String(a.data).localeCompare(String(b.data)));
  ord.forEach(v => Object.entries(v.votos).forEach(([id]) => { primeira[id] ??= v.data; }));
  const atuais = new Set(membrosAtuais.map(String));
  ord.forEach(v => {
    const ids = new Set([...Object.keys(v.votos), ...[...atuais].filter(id => primeira[id] && primeira[id] <= v.data)]);
    ids.forEach(id => {
      const p = (P[id] ||= { n: 0, pres: 0, g: 0, gn: 0, f: 0, fn: 0 }); p.n++;
      const c = (v.votos[id] || 'F')[0]; if (!['F', 'R'].includes(c)) p.pres++;
      if ((c === 'S' || c === 'N') && (v.gov === 'S' || v.gov === 'N')) { p.gn++; if (c === v.gov) p.g++; }
      const op = v.orient?.[chaveP(parl[id]?.[1])];
      if ((c === 'S' || c === 'N') && (op === 'S' || op === 'N')) { p.fn++; if (c === op) p.f++; }
    });
  });
  const pct = (a, b) => b ? Math.round(a / b * 1000) / 10 : null;
  const parlamentares = Object.fromEntries(Object.entries(P).map(([id, p]) => [id, { votacoes: p.n, presenca: pct(p.pres, p.n), governismo: pct(p.g, p.gn), baseGov: p.gn, fidelidade: pct(p.f, p.fn), baseFid: p.fn }]));
  const part = {};
  vots.forEach(v => { const by = {}; Object.entries(v.votos).forEach(([id, c]) => { const k = parl[id]?.[1]; if (!k) return; const b = (by[k] ||= { S: 0, N: 0 }); if (c === 'S') b.S++; if (c === 'N') b.N++; });
    Object.entries(by).forEach(([k, b]) => { if (b.S + b.N < 2) return; const x = (part[k] ||= { rice: [], g: 0, gn: 0 }); x.rice.push(Math.abs(b.S - b.N) / (b.S + b.N)); if (v.gov === 'S' || v.gov === 'N') { x.gn += b.S + b.N; x.g += v.gov === 'S' ? b.S : b.N; } }); });
  const membros = {}; Object.values(parl).forEach(([, p]) => { membros[p] = (membros[p] || 0) + 1; });
  const partidos = Object.entries(part).map(([p, x]) => ({ partido: p, membros: membros[p] || 0, votacoes: x.rice.length, coesao: Math.round(x.rice.reduce((a, b) => a + b, 0) / x.rice.length * 100), governismo: pct(x.g, x.gn) })).sort((a, b) => b.membros - a.membros);
  return { parlamentares, partidos };
}

export async function coletarVotacoes(estado = {}, comp = {}) {
  const status = []; const cache = { ...(estado.cache || {}) }, parl = { c: { ...(estado.parl?.c || {}) }, s: { ...(estado.parl?.s || {}) } };
  // releitura: a cada coleta, os dois últimos dias; uma vez por dia (a partir das 6h), os últimos 7
  const hoje = hojeBR(), hora = new Date(Date.now() - 3 * 3600e3).getUTCHours();
  const diaria = estado.reconciliadoEm !== hoje && hora >= 6, reler = diaria ? 7 : 2;
  const cc = {}, sc = {}; for (const [k, v] of Object.entries(cache)) (v.casa === 's' || k.startsWith('sf-') ? sc : cc)[k] = v;
  let infoC = {}, infoS = {};
  try { infoC = await camara(cc, parl.c, reler); status.push({ id: 'vt-camara', nome: 'Câmara · votos nominais e orientações do plenário', ok: true, itens: Object.values(cc).filter(v => v.nominal).length }); }
  catch (e) { status.push({ id: 'vt-camara', nome: 'Câmara · votos nominais e orientações do plenário', ok: false, erro: String(e.message || e) }); }
  const desdeS = estado.senadoEm ? String(estado.senadoEm).slice(0, 10) : null;
  let senadoOk = false;
  try { infoS = await senado(sc, parl.s, reler, desdeS); senadoOk = true; status.push({ id: 'vt-senado', nome: 'Senado · votos nominais e orientações do plenário', ok: true, itens: Object.values(sc).filter(v => v.nominal).length }); }
  catch (e) { status.push({ id: 'vt-senado', nome: 'Senado · votos nominais e orientações do plenário', ok: false, erro: String(e.message || e) }); }
  const novo = { ...cc, ...sc };
  const nomC = Object.values(cc).filter(v => v.nominal), nomS = Object.values(sc).filter(v => v.nominal || v.secreta);
  const publico = {
    atualizadoEm: new Date().toISOString(), inicio: INICIO,
    contagem: { camara: { votacoes: infoC.total ?? null, nominais: nomC.length, simbolicas: infoC.simbolicas ?? null }, senado: { nominais: nomS.filter(v => v.nominal).length, secretas: nomS.filter(v => v.secreta).length } },
    parlamentares: parl,
    votacoes: [...nomC, ...nomS].map(({ nominal, ...v }) => v).sort((a, b) => String(b.data).localeCompare(String(a.data))),
    indices: { c: indices(nomC, parl.c, (comp.camara?.membros || []).map(m => m.id)), s: indices(nomS.filter(v => v.nominal), parl.s, (comp.senado?.membros || []).map(m => m.id)) },
  };
  return { estado: { cache: novo, parl, reconciliadoEm: diaria ? hoje : estado.reconciliadoEm, senadoEm: senadoOk ? hojeBR(-1) : estado.senadoEm }, publico, status };
}
