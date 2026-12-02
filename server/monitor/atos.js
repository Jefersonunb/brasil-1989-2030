// Monitor de atos normativos: decretos, medidas provisórias, portarias e instruções normativas
// de todos os ministérios e da Presidência. Fonte principal: Diário Oficial da União (seção 1),
// com complemento do Senado (legislação federal) e da Câmara (medidas provisórias em tramitação).
import { unzipSync, strFromU8 } from 'fflate';
import { getText, getJSON, semTags, norm, corta, idDe, hojeBR, decode } from './util.js';

const TIPOS = [
  ['Medida Provisória', /^medida provis/], ['Decreto', /^decreto(?! legislativo)/], ['Instrução Normativa', /^instru[cç][aã]o normativa/],
  ['Portaria', /^portaria/],
];
export const tipoAto = s => { const n = norm(s).trim(); const t = TIPOS.find(([, re]) => re.test(n)); return t ? t[0] : null; };
const orgaoRaiz = h => { const p = String(h || '').split('/').map(x => x.trim()).filter(Boolean); return p[0] === 'Atos do Poder Executivo' ? 'Presidência da República' : (p[0] || 'Não identificado'); };

async function dou(data, secao = 'do1') {
  const [a, m, d] = data.split('-');
  const html = await getText(`https://www.in.gov.br/leiturajornal?data=${d}-${m}-${a}&secao=${secao}`, { timeout: 45000 });
  const s = html.match(/<script[^>]+id="params"[^>]*>([\s\S]*?)<\/script>/i);
  if (!s) throw new Error(/Request Rejected|rejected/i.test(html) ? 'Imprensa Nacional recusou o acesso automatizado neste ambiente' : 'formato inesperado da página do DOU');
  const j = JSON.parse(s[1]);
  return (j.jsonArray || []).map(x => {
    const tipo = tipoAto(x.artType || x.title || '');
    if (!tipo) return null;
    const h = x.hierarchyStr || '';
    return { id: 'dou-' + idDe(x.urlTitle), fonte: 'DOU', tipo, titulo: semTags(x.title || x.titulo), ementa: corta(semTags(x.content), 600), orgao: orgaoRaiz(h), unidade: h.split('/').slice(1).join(' / '), data, edicao: x.editionNumber, pagina: x.numberPage, secao: x.pubName, url: `https://www.in.gov.br/web/dou/-/${x.urlTitle}` };
  }).filter(Boolean);
}

// INLABS: serviço oficial da Imprensa Nacional para acesso automatizado ao DOU (cadastro gratuito em inlabs.in.gov.br).
let cookieInlabs = null;
async function inlabsLogin() {
  const r = await fetch('https://inlabs.in.gov.br/logar.php', { method: 'POST', redirect: 'manual', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ email: process.env.INLABS_EMAIL, password: process.env.INLABS_SENHA }) });
  const c = (r.headers.getSetCookie?.() || [r.headers.get('set-cookie') || '']).join(';').match(/inlabs_session_cookie=([^;]+)/);
  if (!c) throw new Error('INLABS: login recusado (confira INLABS_EMAIL e INLABS_SENHA)');
  cookieInlabs = c[1];
}
async function inlabs(data, secao = 'DO1') {
  if (!cookieInlabs) await inlabsLogin();
  const r = await fetch(`https://inlabs.in.gov.br/index.php?p=${data}&dl=${data}-${secao}.zip`, { headers: { Cookie: 'inlabs_session_cookie=' + cookieInlabs, origem: '736372697074' } });
  if (r.status === 404) return [];
  const buf = new Uint8Array(await r.arrayBuffer());
  if (!r.ok || buf[0] !== 0x50) { cookieInlabs = null; if (!r.ok) throw new Error('INLABS HTTP ' + r.status); return []; }
  const arqs = unzipSync(buf); const out = [];
  for (const [nome, u8] of Object.entries(arqs)) {
    if (!nome.endsWith('.xml')) continue;
    const x = strFromU8(u8); const at = k => decode((x.match(new RegExp(`\\b${k}="([^"]*)"`)) || [])[1] || '');
    const tag = k => semTags((x.match(new RegExp(`<${k}>([\\s\\S]*?)<\\/${k}>`)) || [])[1] || '');
    const tipo = tipoAto(at('artType') || tag('Identifica')); if (!tipo) continue;
    const h = at('artCategory'), ident = tag('Identifica');
    out.push({ id: 'dou-' + (at('idMateria') || idDe(nome)), fonte: 'DOU (INLABS)', tipo, titulo: ident || at('name'), ementa: corta(tag('Ementa') || tag('Texto'), 600), orgao: orgaoRaiz(h), unidade: h.split('/').slice(1).join(' / '), data, edicao: at('editionNumber'), pagina: at('numberPage'), secao: at('pubName'), url: at('pdfPage') || `https://www.in.gov.br/consulta/-/buscar/dou?q=${encodeURIComponent('"' + ident + '"')}` });
  }
  return out;
}

async function senadoNormas(tipo, ano) {
  const j = await getJSON(`https://legis.senado.leg.br/dadosabertos/legislacao/lista.json?tipo=${tipo}&ano=${ano}`, { timeout: 45000 });
  const docs = j?.ListaDocumento?.documentos?.documento || [];
  const hoje = hojeBR(1);
  return (Array.isArray(docs) ? docs : [docs]).map(x => {
    const [dd, mm, aa] = String(x.dataassinatura || '').split('/');
    const data = aa ? `${aa}-${mm}-${dd}` : null;
    if (!data || data > hoje) return null;
    return { id: 'sf-' + x.id, fonte: 'Senado · Legislação', tipo: tipo === 'MPV' ? 'Medida Provisória' : 'Decreto', titulo: x.normaNome, ementa: x.ementa, orgao: 'Presidência da República', unidade: '', data, url: `https://legis.senado.leg.br/norma/${x.id}` };
  }).filter(Boolean);
}

async function camaraMPs(ano) {
  const j = await getJSON(`https://dadosabertos.camara.leg.br/api/v2/proposicoes?siglaTipo=MPV&ano=${ano}&itens=100&ordem=DESC&ordenarPor=id`);
  return j.dados.map(x => ({ id: 'cd-mpv-' + x.id, fonte: 'Câmara · Proposições', tipo: 'Medida Provisória', titulo: `Medida Provisória nº ${x.numero}/${x.ano}`, ementa: x.ementa, orgao: 'Presidência da República', unidade: '', data: String(x.dataApresentacao).slice(0, 10), url: `https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=${x.id}`, numero: x.numero }));
}

export async function coletarAtos(estado = {}) {
  const status = []; const mapa = new Map((estado.itens || []).map(x => [x.id, x]));
  const lidos = new Set(estado.diasLidos || []);
  // DOU: hoje, mais os dias recentes ainda não lidos (até 10 dias na primeira vez)
  const dias = []; for (let k = 0; k < 10; k++) { const d = hojeBR(-k); const wd = new Date(d + 'T12:00:00Z').getUTCDay(); if (wd === 0 || wd === 6) continue; if (k === 0 || !lidos.has(d)) dias.push(d); }
  let douOk = 0, douErro = '';
  for (const d of dias.slice(0, 6)) {
    for (const sec of ['do1', 'do1e']) {
      try { const r = process.env.INLABS_EMAIL ? await inlabs(d, sec.toUpperCase()) : await dou(d, sec); r.forEach(x => mapa.set(x.id, x)); if (sec === 'do1') { douOk++; if (d !== hojeBR() || r.length) lidos.add(d); } }
      catch (e) { if (sec === 'do1') { douErro = String(e.message || e); break; } }
    }
    if (douErro && !douOk) break;
  }
  if (!douOk && !process.env.INLABS_EMAIL) douErro += '. Para receber portarias e instruções normativas, configure o acesso gratuito do INLABS (veja o README).';
  status.push(douOk ? { id: 'dou', nome: 'Diário Oficial da União (seção 1 e extras)', ok: true, dias: douOk } : { id: 'dou', nome: 'Diário Oficial da União (seção 1 e extras)', ok: false, erro: douErro || 'sem dias para ler' });
  const ano = hojeBR().slice(0, 4);
  for (const [id, nome, fn] of [['sf-dec', 'Senado · decretos', () => senadoNormas('DEC', ano)], ['sf-mpv', 'Senado · medidas provisórias', () => senadoNormas('MPV', ano)], ['cd-mpv', 'Câmara · medidas provisórias', () => camaraMPs(ano)]]) {
    try {
      const r = await fn();
      // evita duplicar o que o DOU já trouxe (mesmo tipo e número)
      const numsDOU = new Set([...mapa.values()].filter(x => x.fonte === 'DOU').map(x => x.tipo + (norm(x.titulo).match(/n[ºo°]?\s*([\d.]+)/)?.[1] || '').replace(/\./g, '')));
      let n = 0; for (const x of r) { const k = x.tipo + (norm(x.titulo).match(/n[ºo°]?\s*([\d.]+)/)?.[1] || '').replace(/\./g, ''); if (numsDOU.has(k)) continue; if (!mapa.has(x.id)) n++; mapa.set(x.id, x); }
      status.push({ id, nome, ok: true, itens: r.length, novos: n });
    } catch (e) { status.push({ id, nome, ok: false, erro: String(e.message || e) }); }
  }
  // MPs: a Câmara e o Senado trazem a mesma MP; mantém uma por número
  const mpvVistas = new Set();
  const limite = hojeBR(-45);
  const itens = [...mapa.values()].filter(x => x.data >= limite).sort((a, b) => b.data.localeCompare(a.data) || a.tipo.localeCompare(b.tipo)).filter(x => {
    if (x.tipo !== 'Medida Provisória') return true; const n = (norm(x.titulo).match(/n[ºo°]?\s*([\d.]+)/)?.[1] || x.numero || '').toString().replace(/\./g, ''); if (mpvVistas.has(n)) return false; mpvVistas.add(n); return true;
  });
  return { itens: itens.slice(0, 4000), status, diasLidos: [...lidos].sort().slice(-30) };
}
