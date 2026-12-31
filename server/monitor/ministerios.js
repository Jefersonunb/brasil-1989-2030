// Monitor dos ministérios: titulares (página oficial do Planalto e "Quem é Quem" de cada pasta),
// secretários-executivos (o segundo em comando) e anúncios de ministros para o próximo mandato.
import { getText, pool, semTags, norm, corta } from './util.js';

export const PASTAS_GOV = [
  ['casacivil', 'Casa Civil da Presidência da República', 'Casa Civil', 'Presidência'], ['secretariageral', 'Secretaria-Geral da Presidência da República', 'Secretaria-Geral', 'Presidência'],
  ['sri', 'Secretaria de Relações Institucionais', 'Relações Institucionais', 'Presidência'], ['secom', 'Secretaria de Comunicação Social', 'Comunicação Social', 'Presidência'],
  ['gsi', 'Gabinete de Segurança Institucional', 'Segurança Institucional', 'Presidência'], ['agu', 'Advocacia-Geral da União', 'Advocacia-Geral da União', 'Status de ministério'],
  ['cgu', 'Controladoria-Geral da União', 'Controladoria-Geral da União', 'Status de ministério'], ['agricultura', 'Ministério da Agricultura e Pecuária', 'Agricultura e Pecuária', 'Economia e produção'],
  ['cidades', 'Ministério das Cidades', 'Cidades', 'Infraestrutura'], ['mcti', 'Ministério da Ciência, Tecnologia e Inovação', 'Ciência, Tecnologia e Inovação', 'Economia e produção'],
  ['mcom', 'Ministério das Comunicações', 'Comunicações', 'Infraestrutura'], ['cultura', 'Ministério da Cultura', 'Cultura', 'Social'],
  ['defesa', 'Ministério da Defesa', 'Defesa', 'Estado e soberania'], ['mda', 'Ministério do Desenvolvimento Agrário e Agricultura Familiar', 'Desenvolvimento Agrário', 'Economia e produção'],
  ['mds', 'Ministério do Desenvolvimento e Assistência Social, Família e Combate à Fome', 'Desenvolvimento e Assistência Social', 'Social'], ['mdic', 'Ministério do Desenvolvimento, Indústria, Comércio e Serviços', 'Desenvolvimento, Indústria e Comércio', 'Economia e produção'],
  ['mdh', 'Ministério dos Direitos Humanos e da Cidadania', 'Direitos Humanos e Cidadania', 'Social'], ['mec', 'Ministério da Educação', 'Educação', 'Social'],
  ['empreendedorismo', 'Ministério do Empreendedorismo, da Microempresa e da Empresa de Pequeno Porte', 'Empreendedorismo', 'Economia e produção'], ['esporte', 'Ministério do Esporte', 'Esporte', 'Social'],
  ['fazenda', 'Ministério da Fazenda', 'Fazenda', 'Economia e produção'], ['gestao', 'Ministério da Gestão e da Inovação em Serviços Públicos', 'Gestão e Inovação', 'Estado e soberania'],
  ['igualdaderacial', 'Ministério da Igualdade Racial', 'Igualdade Racial', 'Social'], ['mdr', 'Ministério da Integração e do Desenvolvimento Regional', 'Integração e Desenvolvimento Regional', 'Infraestrutura'],
  ['mj', 'Ministério da Justiça e Segurança Pública', 'Justiça e Segurança Pública', 'Estado e soberania'], ['mma', 'Ministério do Meio Ambiente e Mudança do Clima', 'Meio Ambiente e Mudança do Clima', 'Infraestrutura'],
  ['mme', 'Ministério de Minas e Energia', 'Minas e Energia', 'Infraestrutura'], ['mulheres', 'Ministério das Mulheres', 'Mulheres', 'Social'],
  ['mpa', 'Ministério da Pesca e Aquicultura', 'Pesca e Aquicultura', 'Economia e produção'], ['planejamento', 'Ministério do Planejamento e Orçamento', 'Planejamento e Orçamento', 'Economia e produção'],
  ['portos-e-aeroportos', 'Ministério de Portos e Aeroportos', 'Portos e Aeroportos', 'Infraestrutura'], ['povosindigenas', 'Ministério dos Povos Indígenas', 'Povos Indígenas', 'Social'],
  ['previdencia', 'Ministério da Previdência Social', 'Previdência Social', 'Social'], ['mre', 'Ministério das Relações Exteriores', 'Relações Exteriores', 'Estado e soberania'],
  ['saude', 'Ministério da Saúde', 'Saúde', 'Social'], ['trabalho-e-emprego', 'Ministério do Trabalho e Emprego', 'Trabalho e Emprego', 'Economia e produção'],
  ['transportes', 'Ministério dos Transportes', 'Transportes', 'Infraestrutura'], ['turismo', 'Ministério do Turismo', 'Turismo', 'Economia e produção'],
];
const titulo = s => String(s || '').toLowerCase().replace(/(^|[\s(-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).replace(/\s(D[aeo]s?|E)\s/g, m => m.toLowerCase());
const NOME_OFICIAL = {}; // pasta -> rótulo do cargo na página do Planalto
// casa o nome da pasta pela expressão mais longa, com limite de palavra ("Cultura" não pode casar com "Aquicultura")
const chavePasta = rot => {
  const n = ' ' + norm(rot).replace(/[^\w\s-]/g, ' ').replace(/\s+/g, ' ') + ' ';
  let melhor = null, tam = 0;
  for (const [slug, nome, curto] of PASTAS_GOV) for (const v of [curto, nome.replace(/^Ministério d[aeo]s? /, '')]) { const k = ' ' + norm(v).replace(/[^\w\s-]/g, ' ').replace(/\s+/g, ' ') + ' '; if (n.includes(k) && k.length > tam) { melhor = slug; tam = k.length; } }
  return melhor;
};

// 1) titulares: página oficial "Ministros e Ministras"
export async function titularesPlanalto() {
  const html = await getText('https://www.gov.br/planalto/pt-br/conheca-a-presidencia/ministros-e-ministras', { timeout: 30000 });
  const ini = html.indexOf('id="content"'); if (ini < 0) throw new Error('formato inesperado da página de ministros');
  const linhas = semTags(html.slice(ini).replace(/<(br|\/p|\/li|\/h\d|\/div|\/strong)[^>]*>/g, '\n¶')).split('¶').map(x => x.trim()).filter(Boolean);
  const atualizado = (html.match(/Atualizado em\s*<\/span>\s*<span class="value">([^<]+)/) || [])[1] || null;
  const out = {};
  for (let i = 0; i < linhas.length - 1; i++) {
    const l = linhas[i];
    if (!/^(Ministr[oa] de Estado|Advocacia-Geral|Controladoria-Geral)/.test(l)) continue;
    const k = /Advocacia-Geral/.test(l) ? 'agu' : /Controladoria-Geral/.test(l) ? 'cgu' : /Seguran[cç]a Institucional/.test(l) ? 'gsi' : chavePasta(l.replace(/^Ministr[oa] de Estado( Chefe)? d[aoe]s? /, ''));
    if (k && !out[k]) out[k] = { nome: linhas[i + 1], cargo: l };
  }
  if (Object.keys(out).length < 25) throw new Error('lista de ministros incompleta na página oficial');
  return { titulares: out, atualizado };
}

// 2) "Quem é Quem" de cada pasta (componente padrão do gov.br: lista-pessoas)
function pessoas(html) {
  const out = [];
  for (const m of html.matchAll(/<p class="nome">\s*(?:<a[^>]*href="([^"]+)"[^>]*>)?\s*([^<]+?)\s*(?:<\/a>)?\s*<\/p>\s*<p class="cargo">\s*([^<]+?)\s*<\/p>/g)) out.push({ nome: titulo(semTags(m[2])), cargo: semTags(m[3]), url: m[1] || null, curriculo: m[1] ? m[1] + '/@@download' : null });
  return out;
}
export async function quemEQuem(slug) {
  const base = `https://www.gov.br/${slug}/pt-br`;
  const cands = [`${base}/composicao/secretaria-executiva/quem-e-quem`, `${base}/composicao/quem-e-quem`, `${base}/acesso-a-informacao/institucional/quem-e-quem`, `${base}/composicao/ministro/quem-e-quem`, `${base}/composicao/gabinete-do-ministro/quem-e-quem`];
  // abas carregadas sob demanda (data-url) nas páginas de composição
  for (const p of [`${base}/composicao/secretaria-executiva`, `${base}/composicao`]) { try { const h = await getText(p, { timeout: 20000, tentativas: 1 }); for (const m of h.matchAll(/data-url="([^"]+quem-e-quem[^"]*)"/g)) cands.unshift(m[1]); } catch {} }
  const achados = []; const vistos = new Set();
  for (const u of [...new Set(cands)]) {
    try { const h = await getText(u, { timeout: 20000, tentativas: 1 }); for (const p of pessoas(h)) { const k = p.nome + p.cargo; if (!vistos.has(k)) { vistos.add(k); achados.push({ ...p, fonte: u }); } } } catch {}
    if (achados.some(p => ehExecutivo(p.cargo))) break;
  }
  return achados;
}
export const ehExecutivo = c => /^SECRET[ÁA]RI[OA]\s*\(?A?\)?\s*-?\s*EXECUTIV[OA](?!.*(ADJUNT|SUBSTITUT|DO CONSELHO|DA COMISS|DO CDES|DO FUNDO))/i.test(norm(c).toUpperCase().replace(/SECRETARI/,'SECRETÁRI')) || /^secretari[oa][\s(a)-]*executiv[oa](?!.*(adjunt|substitut|do conselho|da comiss|do cdes|do fundo))/.test(norm(c));
const ehMinistro = c => /^ministr[oa]\s*(\(a\)\s*)?(de estado|chefe)|^advogad[oa]-geral da uniao$|^ministr[oa] de estado/.test(norm(c));

// 3) anúncios de ministros para o próximo mandato, lidos no acervo de notícias e falas
const RE_ANUNCIO = [
  /\b(anuncia|anunciou|confirma|confirmou|escolhe|escolheu|indica|indicou|define|definiu|nomeia|convida|convidou)\b[^.]{0,80}?\b([A-ZÁÉÍÓÚÂÊÔÃÕ][\wÀ-ú]+(?:\s+(?:d[aeo]s?\s+)?[A-ZÁÉÍÓÚÂÊÔÃÕ][\wÀ-ú]+){0,3})\b[^.]{0,40}?\b(?:para|no|na|como)\s+(?:o\s+|a\s+)?(?:nov[oa]\s+|futur[oa]\s+|próxim[oa]\s+)?(?:[Cc]omando\s+d[oa]\s+|[Mm]inistr[oa]\s+d[aoe]s?\s+|[Mm]inist[ée]rio\s+d[aoe]s?\s+)?([A-ZÁÉÍÓÚ][\wÀ-ú ,]{3,60})/,
  /\b([A-ZÁÉÍÓÚÂÊÔÃÕ][\wÀ-ú]+(?:\s+(?:d[aeo]s?\s+)?[A-ZÁÉÍÓÚÂÊÔÃÕ][\wÀ-ú]+){0,3})\s+(?:ser[áa]|vai ser|assume|assumir[áa]|vai comandar|comandar[áa]|vai assumir)\s+(?:o\s+|a\s+)?(?:novo\s+|nova\s+)?(?:[Mm]inistr[oa]\s+d[aoe]s?\s+|[Mm]inist[ée]rio\s+d[aoe]s?\s+|[Cc]omando\s+d[oa]\s+(?:[Mm]inist[ée]rio\s+d[aoe]s?\s+)?|[Pp]asta\s+d[aoe]s?\s+)([A-ZÁÉÍÓÚ][\wÀ-ú ,]{3,60})/,
  /\b(?:[Nn]ov[oa]|[Ff]utur[oa]|[Pp]róxim[oa])\s+[Mm]inistr[oa]\s+d[aoe]s?\s+([A-ZÁÉÍÓÚ][\wÀ-ú ,]{3,40}?),?\s+([A-ZÁÉÍÓÚÂÊÔÃÕ][\wÀ-ú]+(?:\s+(?:d[aeo]s?\s+)?[A-ZÁÉÍÓÚÂÊÔÃÕ][\wÀ-ú]+){1,3})/,
];
const NAO_NOME = /^(Lula|Governo|Presidente|Planalto|Ministério|Ministro|Ministra|O|A|Os|As|Em|No|Na|Brasil|PT|Senado|Câmara|STF|Congresso|Plano|Programa|Projeto|Investimento|Investimentos|Recursos|Pacote|Medida|Novo|Nova|Novos|Novas|Edital|Concurso|Lei|Decreto|PEC|Fundo|Política|Mais|Bolsa|Pé|Minha|Desenrola|Agora|Brasília|Estados|Governadores|Prefeitos|COP|BRICS|Mercosul|PAC)$/;
export function detectarAnuncios(docs, desde = '2026-10-26') {
  const out = [];
  for (const d of docs) {
    if (String(d.data).slice(0, 10) < desde) continue;
    const t = `${d.titulo}`;
    if (!/ministr|minist[ée]rio|pasta|esplanada|comandar|primeiro escal|\b(anuncia|anunciou|confirma|confirmou|escolhe|escolheu|indica|indicou|nomeia|convida|convidou)\b/i.test(t)) continue;
    for (const [k, re] of RE_ANUNCIO.entries()) {
      const m = t.match(re); if (!m) continue;
      const nome = (k === 2 ? m[2] : k === 0 ? m[2] : m[1]).trim(), pastaTxt = (k === 2 ? m[1] : k === 0 ? m[3] : m[2]).trim();
      if (NAO_NOME.test(nome.split(' ')[0]) || nome.split(' ').length > 5) continue;
      const pasta = /^seguran[çc]a p[úu]blica/i.test(pastaTxt) ? 'seguranca-publica' : chavePasta(pastaTxt.replace(/\s+(em|a partir de|no|na|para)\s.*$/i, ''));
      if (!pasta) continue;
      out.push({ nome, pasta, titulo: d.titulo, url: d.url, data: d.data, fonte: d.fonteNome || d.fonte, padrao: k });
      break;
    }
  }
  return out;
}

/* ---------- e-Agendas (CGU): ministro e segundo em comando de cada pasta, com data de posse ---------- */
const EA = 'https://eagendas.cgu.gov.br';
const EAH = { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' };
export async function orgaosEAgendas() {
  const html = await getText(EA + '/', { timeout: 40000 });
  const m = html.match(/ng-init="orgaos=([^"]+)"/); if (!m) throw new Error('o e-Agendas da CGU mudou de formato e passou a limitar consultas automáticas; ministros e posses seguem vindo da lista oficial do Planalto e das páginas dos ministérios');
  const orgaos = JSON.parse(m[1].replace(/&quot;/g, '"'));
  const mapa = {};
  for (const [slug, nome] of PASTAS_GOV) {
    const alvo = norm(nome).replace(/ da presidencia da republica$/, '');
    const o = orgaos.find(x => norm(x.nombre) === norm(nome)) || orgaos.find(x => norm(x.nombre).startsWith(alvo)) || orgaos.find(x => slug === 'mma' && /^ministerio do meio ambiente/.test(norm(x.nombre))) || orgaos.find(x => slug === 'gsi' && /^gabinete de seguranca institucional/.test(norm(x.nombre)));
    if (o) mapa[slug] = o.id;
  }
  return mapa;
}
const ehSegundo = c => { const n = norm(c).replace(/\(a\)|\(o\)/g, '').replace(/\s+/g, ' ').trim(); if (/adjunt|substitut|conselho|comissao|fundo|cdes|chefe de gabinete|assessor/.test(n)) return false; return /^secretari[oa] ?-? ?executiv[oa]/.test(n) || /^secretari[oa] ?-? ?geral( das relacoes exteriores| do ministerio)?$/.test(n); };
const rotuloCargo = c => { const n = norm(c); if (/^ministr/.test(n)) return 'Ministro(a) de Estado'; if (/advogad/.test(n)) return 'Advogado(a)-Geral da União'; if (/geral das relacoes exteriores/.test(n)) return 'Secretário(a)-Geral das Relações Exteriores'; if (/^secretari[oa]\W*(\(a\))?\W*geral/.test(n)) return 'Secretário(a)-Geral'; if (/executiv/.test(n)) return 'Secretário(a)-Executivo(a)'; return titulo(c); };
const ehTitularMax = a => a.cargo_confianca?.autoridade_maxima_orgao === 1 || /^(ministr[oa]|advogad[oa]-geral)/.test(norm(a.cargo));
export async function autoridadesEAgendas(id) {
  const txt = await getText(`${EA}/pesquisa/agentes-publicos-obrigados-por-orgao/orgao/${id}/ativo/true`, { timeout: 40000, headers: EAH });
  const L = JSON.parse(txt).filter(a => a.tipo_exercicio === 'Titular');
  const pessoa = a => a && { nome: titulo(a.nome), cargo: rotuloCargo(a.descricao_cargo || a.cargo), desde: (a.fecha_inicio || '').split('-').reverse().join('-') };
  return { ministro: pessoa(L.find(ehTitularMax)), segundo: pessoa(L.find(a => ehSegundo(a.cargo))) };
}

/* ---------- perfis: Wikipédia (casamento estrito de nome), Câmara e Senado, curadoria ---------- */
const UF = { acre: 'AC', alagoas: 'AL', amapa: 'AP', amazonas: 'AM', bahia: 'BA', ceara: 'CE', 'distrito federal': 'DF', 'espirito santo': 'ES', goias: 'GO', maranhao: 'MA', 'mato grosso do sul': 'MS', 'mato grosso': 'MT', 'minas gerais': 'MG', para: 'PA', paraiba: 'PB', parana: 'PR', pernambuco: 'PE', piaui: 'PI', 'rio de janeiro': 'RJ', 'rio grande do norte': 'RN', 'rio grande do sul': 'RS', rondonia: 'RO', roraima: 'RR', 'santa catarina': 'SC', 'sao paulo': 'SP', sergipe: 'SE', tocantins: 'TO', brasilia: 'DF' };
function ufDe(local) {
  const n = norm(local); if (!n) return null;
  const sig = String(local).match(/\b(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)\b/); if (sig) return sig[1];
  for (const [k, v] of Object.entries(UF).sort((a, b) => b[0].length - a[0].length)) if (new RegExp('\\b' + k + '\\b').test(n)) return v;
  const pais = (String(local).match(/\b(Paraguai|Argentina|Uruguai|Portugal|Chile|Bolívia|Peru|Itália|Espanha|Alemanha|França|Japão|Líbano|Estados Unidos)\b/) || [])[1];
  return pais ? `Nascido no exterior (${pais})` : null;
}
function limpa(s) {
  return String(s || '').replace(/<ref[\s\S]*?(<\/ref>|\/>)/g, '').replace(/\{\{(?:nowrap|small|lista horizontal|hlist|ubl|plainlist)\|?/gi, '').replace(/\{\{[^}]*\}\}/g, '')
    .replace(/\}\}/g, '').replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, '$1').replace(/<br\s*\/?>/gi, '; ').replace(/<[^>]+>/g, ' ').replace(/'{2,3}/g, '').replace(/^\*\s*/gm, '')
    .replace(/\s+/g, ' ').replace(/^[;,\s]+|[;,\s]+$/g, '').trim();
}
function campo(wt, ...nomes) { for (const c of nomes) { const m = wt.match(new RegExp('\\|\\s*' + c + '\\s*=\\s*([^\\n]*)', 'i')); const v = m && limpa(m[1]); if (v && !/^\|/.test(v)) return v; } return ''; }
function partidoDe(p) {
  if (!p) return null;
  if (/independente|sem partido/i.test(p)) return 'Sem partido';
  const sig = [...p.matchAll(/\(([A-Za-zÀ-ú]{2,14})\)|\b([A-Z][A-Za-z]{1,13})\b/g)].map(m => m[1] || m[2]).filter(x => !/^(De|Do|Da|Dos|Partido|Social|Democr|Trabalhadores)$/.test(x));
  if (/\(\s*\d{4}\s*[–-]\s*\d{4}\s*\)\s*\.?$/.test(p) && sig.length === 1) return `Sem partido (ex-${sig[0]})`;
  return sig.length ? sig[sig.length - 1] : null;
}
// se a Wikipédia não responde desta rede, desiste nesta coleta em vez de esperar pessoa por pessoa
let wikiFalhas = 0;
async function wikiJSON(u) { if (wikiFalhas >= 3) throw new Error('Wikipédia indisponível'); for (let k = 0; k < 3; k++) { try { const j = JSON.parse(await getText(u, { timeout: 20000, tentativas: 1 })); wikiFalhas = 0; return j; } catch { await new Promise(r => setTimeout(r, 3000 * (k + 1))); } } wikiFalhas++; throw new Error('Wikipédia indisponível'); }
const PART = ['dos', 'das', 'de', 'da', 'do', 'e'];
export async function perfilWikipedia(nome) {
  const toks = norm(nome).split(/\s+/).filter(t => t.length > 2 && !PART.includes(t));
  const s = await wikiJSON(`https://pt.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(nome)}&srlimit=5&format=json`);
  // a página só vale se todas as palavras do título estiverem no nome completo (evita homônimos)
  const hit = (s?.query?.search || []).map(x => x.title).find(t => { const tt = norm(t).replace(/\(.*\)/, '').split(/\s+/).filter(x => x.length > 2 && !PART.includes(x)); return tt.length >= 2 && tt.every(x => toks.includes(x)); });
  if (!hit) return null;
  await new Promise(r => setTimeout(r, 800));
  const w = await wikiJSON(`https://pt.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(hit)}&prop=wikitext&section=0&format=json`);
  const wt = w?.parse?.wikitext?.['*'] || ''; if (!/\{\{\s*Info/i.test(wt)) return { pagina: hit };
  const prof = campo(wt, 'profissão', 'ocupação'), alma = campo(wt, 'alma_mater', 'alma mater', 'educação');
  return { pagina: hit, url: `https://pt.wikipedia.org/wiki/${encodeURIComponent(hit.replace(/ /g, '_'))}`, partido: partidoDe(campo(wt, 'partido')), formacao: [prof, alma].filter(Boolean).join(' · ').slice(0, 160) || null, uf: ufDe(campo(wt, 'local_nascimento', 'nascimento_local', 'local de nascimento')) };
}
// mandato: quem saiu da Câmara ou do Senado para ser ministro aparece nos dados das casas
const tokensNome = s => norm(s).split(/\s+/).filter(t => t.length > 3);
function mandatoCongresso(nome, comp) {
  const toks = tokensNome(nome);
  const cabe = n => { const t = tokensNome(n); return t.length >= 2 && t.every(x => toks.includes(x)); };
  const cd = (comp?.camara?.historico?.eventos || []).find(e => e.tipo === 'saida' && cabe(e.nome) && /ministr|secretari/.test(norm(e.motivo || '')));
  if (cd) return { mandato: `Deputado(a) federal por ${cd.uf}, licenciado(a)`, partido: cd.partido, uf: cd.uf };
  const sf = (comp?.senado?.afastados || []).find(a => cabe(a.nome) && /ministr|secretari|cargo/.test(norm(a.causa || '')));
  if (sf) return { mandato: `Senador(a) por ${sf.uf}, licenciado(a)`, partido: sf.partido, uf: sf.uf };
  return null;
}

export async function coletarMinisterios(estado = {}, docs = [], comp = {}, curadoria = {}, reserva = []) {
  // reserva: última lista publicada (GitHub Pages ou semente da imagem), usada quando as fontes oficiais não respondem desta rede
  const res = Object.fromEntries((reserva || []).map(p => [p.slug, p]));
  const status = []; wikiFalhas = 0;
  let planalto = estado.planalto || {};
  try { const r = await titularesPlanalto(); planalto = { titulares: r.titulares, atualizado: r.atualizado }; status.push({ id: 'min-planalto', nome: 'Planalto · Ministros e Ministras', ok: true, itens: Object.keys(r.titulares).length }); }
  catch (e) { status.push({ id: 'min-planalto', nome: 'Planalto · Ministros e Ministras', ok: false, erro: String(e.message || e) }); }
  // e-Agendas e Wikipédia: uma vez por dia
  let ea = estado.eagendas || {}, eaEm = estado.eagendasEm || 0;
  if (!eaEm || Date.now() - eaEm > 20 * 3600e3 || !Object.keys(ea).length) {
    try {
      const ids = await orgaosEAgendas(); const novo = {};
      await pool(Object.entries(ids), 4, async ([slug, id]) => { try { novo[slug] = await autoridadesEAgendas(id); } catch {} });
      if (Object.keys(novo).length > 20) { ea = novo; eaEm = Date.now(); }
      status.push({ id: 'min-eagendas', nome: 'CGU · e-Agendas (ministros e secretários-executivos)', ok: Object.keys(novo).length > 20, itens: Object.keys(novo).length });
    } catch (e) { status.push({ id: 'min-eagendas', nome: 'CGU · e-Agendas (ministros e secretários-executivos)', ok: false, erro: String(e.message || e) }); }
  }
  const pastas = PASTAS_GOV.map(([slug, nome, curto, grupo]) => {
    const p = planalto.titulares?.[slug], e = ea[slug] || {};
    // titular: o e-Agendas é atualizado pela própria pasta; o nome com acentos vem do Planalto quando é a mesma pessoa
    let tit = e.ministro || (p && { nome: p.nome, cargo: p.cargo, desde: null });
    const mesma = (a, b) => tokensNome(a).filter(x => tokensNome(b).includes(x)).length >= 2;
    if (tit && p && mesma(p.nome, tit.nome)) tit = { ...tit, nomeCompleto: tit.nome, nome: p.nome };
    const r = res[slug] || {}, limpa = x => x && { ...x };
    if (!tit && r.titular) tit = { ...limpa(r.titular), reserva: true };
    return { slug, nome, curto, grupo, site: `https://www.gov.br/${slug}`, titular: tit || null, segundo: e.segundo || (r.segundo ? { ...limpa(r.segundo), reserva: true } : null), divergencia: p && tit && !mesma(p.nome, tit.nome) ? `A página do Planalto ainda informa ${p.nome}` : null };
  });
  for (const nova of curadoria.pastasNovas || []) pastas.push({ slug: nova.slug, nome: nova.nome, curto: nova.curto, grupo: nova.grupo, nova: true, nota: nova.nota, titular: null, segundo: null });
  // perfis (Wikipédia relida a cada 7 dias por pessoa, no máximo 40 consultas por coleta)
  const wiki = { ...(estado.wiki || {}) };
  const pessoas = pastas.flatMap(p => [p.titular, p.segundo]).filter(Boolean);
  const faltam = pessoas.filter(x => !wiki[norm(x.nome)] || Date.now() - (wiki[norm(x.nome)].em || 0) > 7 * 864e5);
  for (const x of faltam.slice(0, 40)) { try { wiki[norm(x.nome)] = { em: Date.now(), ...((await perfilWikipedia(x.nome)) || {}) }; } catch {} await new Promise(r => setTimeout(r, 600)); }
  const cur = curadoria.perfis || {};
  const perfil = x => {
    if (!x) return x; const ks = [x.nomeCompleto, x.nome].filter(Boolean).map(norm);
    const k = ks.find(q => cur[q]) || ks[0], w = ks.map(q => wiki[q]).find(o => o && o.pagina) || wiki[ks[0]] || {}, c = cur[k] || {}, m = mandatoCongresso(x.nomeCompleto || x.nome, comp) || {};
    const v = f => c[f] ?? m[f] ?? w[f] ?? (x.reserva ? x[f] : null) ?? null;
    return { ...x, partido: v('partido'), formacao: v('formacao'), uf: v('uf'), origem: c.origem ?? (x.reserva ? x.origem : null) ?? null, mandato: c.mandato ?? m.mandato ?? (x.reserva ? x.mandato : null) ?? null, wikipedia: w.url || (x.reserva ? x.wikipedia : null) || null, curado: Boolean(cur[k]) };
  };
  pastas.forEach(p => { p.titular = perfil(p.titular); p.segundo = perfil(p.segundo); });
  // próximo mandato: anúncios curados (confirmados) + detectados no noticiário
  const anuncios = detectarAnuncios(docs);
  const proximo = {};
  for (const a of curadoria.proximoMandato || []) proximo[a.pasta] = { ...a, origemDado: 'curadoria' };
  for (const a of anuncios) {
    if (Object.values(proximo).some(x => tokensNome(a.nome).every(t => tokensNome(x.nome).includes(t)))) continue;
    if (proximo[a.pasta] && proximo[a.pasta].origemDado === 'curadoria') continue;
    if (!proximo[a.pasta] || a.data > proximo[a.pasta].anunciadoEm) proximo[a.pasta] = { pasta: a.pasta, nome: a.nome, anunciadoEm: String(a.data).slice(0, 10), fonte: a.fonte, url: a.url, titulo: a.titulo, situacao: 'detectado no noticiário (a confirmar)', origemDado: 'deteccao' };
  }
  pastas.forEach(p => { if (proximo[p.slug]) p.proximo = proximo[p.slug]; });
  status.push({ id: 'min-anuncios', nome: 'Anúncios de ministros para 2027 (noticiário)', ok: true, itens: anuncios.length });
  return { pastas, planaltoAtualizado: planalto.atualizado || null, eagendasEm: eaEm ? new Date(eaEm).toISOString() : null, estado: { planalto, eagendas: ea, eagendasEm: eaEm, wiki }, anuncios, status };
}
