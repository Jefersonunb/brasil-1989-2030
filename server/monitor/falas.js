// Coleta de discursos, entrevistas e falas do presidente, do vice e dos ministros.
import { getText, parseFeed, semTags, norm, corta, idDe, pool } from './util.js';

const PLANALTO = 'https://www.gov.br/planalto/pt-br/acompanhe-o-planalto/discursos-e-pronunciamentos';
export const FONTES_FALAS = [
  { id: 'planalto', nome: 'Planalto · Discursos e pronunciamentos', tipo: 'oficial', url: PLANALTO, html: true },
  { id: 'canalgov', nome: 'CanalGov (YouTube)', tipo: 'oficial', url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCjaWLFTNqLkq3ZY2BJ4NYRg' },
  { id: 'lula-yt', nome: 'Lula (YouTube)', tipo: 'oficial', url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCvO2BExvkAbGMsTGnEnI_Ng' },
  { id: 'agenciagov', nome: 'Agência Gov', tipo: 'oficial', url: 'https://agenciagov.ebc.com.br/RSS' },
  { id: 'abr-politica', nome: 'Agência Brasil · Política', tipo: 'pública', url: 'https://agenciabrasil.ebc.com.br/rss/politica/feed.xml' },
  { id: 'abr-economia', nome: 'Agência Brasil · Economia', tipo: 'pública', url: 'https://agenciabrasil.ebc.com.br/rss/economia/feed.xml' },
  { id: 'abr-inter', nome: 'Agência Brasil · Internacional', tipo: 'pública', url: 'https://agenciabrasil.ebc.com.br/rss/internacional/feed.xml' },
  { id: 'g1', nome: 'g1 · Política', tipo: 'imprensa', url: 'https://g1.globo.com/rss/g1/politica/' },
  { id: 'folha', nome: 'Folha · Poder', tipo: 'imprensa', url: 'https://feeds.folha.uol.com.br/poder/rss091.xml' },
  { id: 'poder360', nome: 'Poder360', tipo: 'imprensa', url: 'https://www.poder360.com.br/feed/' },
  { id: 'metropoles', nome: 'Metrópoles · Política', tipo: 'imprensa', url: 'https://www.metropoles.com/politica/feed' },
  { id: 'carta', nome: 'CartaCapital · Política', tipo: 'imprensa', url: 'https://www.cartacapital.com.br/politica/feed/' },
  // só para o acervo de notícias usado pelas análises mensais (não entram como falas)
  { id: 'camara-not', nome: 'Agência Câmara', tipo: 'legislativo', url: 'https://www.camara.leg.br/noticias/rss/ultimas-noticias', soNoticia: true },
  { id: 'senado-not', nome: 'Agência Senado', tipo: 'legislativo', url: 'https://www12.senado.leg.br/noticias/rss', soNoticia: true },
];

// Pastas: rótulo e expressões que as identificam no texto (sem acentos, minúsculas).
export const PASTAS = [
  ['Casa Civil', ['casa civil']], ['Fazenda', ['da fazenda']], ['Planejamento e Orçamento', ['do planejamento', 'planejamento e orcamento']],
  ['Gestão e Inovação', ['da gestao', 'gestao e inovacao']], ['Relações Exteriores', ['relacoes exteriores', 'itamaraty', 'chanceler']],
  ['Defesa', ['da defesa']], ['Justiça e Segurança Pública', ['da justica', 'seguranca publica']], ['Saúde', ['da saude']],
  ['Educação', ['da educacao', ' do mec']], ['Trabalho e Emprego', ['do trabalho']], ['Previdência Social', ['da previdencia']],
  ['Desenvolvimento e Assistência Social', ['desenvolvimento social', 'assistencia social', ' mds']], ['Agricultura e Pecuária', ['da agricultura']],
  ['Desenvolvimento Agrário', ['desenvolvimento agrario']], ['Minas e Energia', ['minas e energia']], ['Meio Ambiente e Mudança do Clima', ['meio ambiente']],
  ['Desenvolvimento, Indústria, Comércio e Serviços', ['desenvolvimento, industria', ' mdic', 'industria, comercio']], ['Cidades', ['das cidades']],
  ['Transportes', ['dos transportes']], ['Portos e Aeroportos', ['portos e aeroportos']], ['Comunicações', ['das comunicacoes']],
  ['Ciência, Tecnologia e Inovação', ['ciencia, tecnologia', ' mcti']], ['Cultura', ['da cultura']], ['Esporte', ['do esporte']], ['Turismo', ['do turismo']],
  ['Mulheres', ['das mulheres']], ['Igualdade Racial', ['igualdade racial']], ['Direitos Humanos e Cidadania', ['direitos humanos']],
  ['Povos Indígenas', ['povos indigenas']], ['Integração e Desenvolvimento Regional', ['integracao e do desenvolvimento regional', 'desenvolvimento regional']],
  ['Pesca e Aquicultura', ['da pesca']], ['Empreendedorismo', ['empreendedorismo']], ['Relações Institucionais', ['relacoes institucionais', ' sri ']],
  ['Secom', ['secom', 'comunicacao social']], ['GSI', ['seguranca institucional', ' gsi']], ['AGU', ['advocacia-geral', ' agu ']], ['CGU', ['controladoria-geral', ' cgu ']],
];
const RE_PRES = /\blula\b|presidente da republica|presidente luiz inacio|\bpresidente\b(?! (da camara|do senado|do stf|do supremo|da comissao|do banco|do tse|do partido|nacional do|da petrobras|dos eua|americano|norte-americano|trump|milei))/;
const RE_VICE = /\balckmin\b|vice-presidente da republica/;
const RE_MIN = /\bministr[oa]s?\b/;
const RE_FALA = /\b(diz|disse|dizem|afirm\w*|declar\w*|defend\w*|anunci\w*|discurs\w*|fala\b|falou|critic\w*|avali\w*|promet\w*|rebat\w*|entrevista\w*|pronunciamento|coletiva|garant\w*|cobr\w*|aposta|reconhec\w*|propo\w*|sancion\w*|assina|assinou|lanc\w*|reag\w*|nega|negou|admite|alerta\w*|destac\w*|pede|pediu|comenta\w*|explic\w*|bom dia, ministro|podcast|live|participa)\b/;

const VERBOS = RE_FALA.source.slice(3, -3);
export function falaNoTitulo(titulo, ministros = {}) {
  const t = norm(titulo).replace(/por fala|a fala de|sobre fala/g, ' ');
  const nomes = Object.keys(ministros).map(norm).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const ator = `(lula|alckmin|presidente da republica|ministr[oa]s?(?: d[aoe]s? [a-z ]{3,40})?${nomes.length ? '|' + nomes.join('|') : ''})`;
  return new RegExp(`\\b${ator}\\b[^.?!]{0,45}?\\b(${VERBOS})`).test(t) || new RegExp(`\\b(${VERBOS}),? (o |a )?${ator}\\b`).test(t) || new RegExp(`(entrevista|discurso|pronunciamento)[^.]{0,30}${ator}`).test(t);
}
export function quemFala(txt, ministros = {}) {
  const n = ' ' + norm(txt) + ' ';
  const atores = [];
  for (const [nome, pasta] of Object.entries(ministros)) if (n.includes(' ' + norm(nome) + ' ') || n.includes(' ' + norm(nome) + ',')) atores.push('Ministro(a) · ' + pasta);
  if (RE_PRES.test(n)) atores.push('Presidente Lula');
  if (RE_VICE.test(n)) atores.push('Vice-presidente Alckmin');
  if (RE_MIN.test(n) || /bom dia, ministr/.test(n)) {
    const pastas = PASTAS.filter(([, ks]) => ks.some(k => n.includes(k))).map(([p]) => p);
    if (pastas.length) pastas.slice(0, 2).forEach(p => atores.push('Ministro(a) · ' + p)); else atores.push('Ministro(a)');
  }
  return [...new Set(atores)];
}
export function tipoFala(txt) {
  const n = norm(txt);
  if (/bom dia, ministr|entrevista|coletiva|podcast|sabatina/.test(n)) return 'Entrevista';
  if (/pronunciamento|cadeia nacional/.test(n)) return 'Pronunciamento';
  if (/discurso|discursa|discursou/.test(n)) return 'Discurso';
  if (/declaracao|declarou|afirmou|disse|diz /.test(n)) return 'Declaração';
  if (/cerimonia|participa|visita|reuniao|cupula|encontro|evento|ato /.test(n)) return 'Evento';
  return 'Fala';
}
// aprende nomes de ministros a partir dos textos oficiais ("Fulano de Tal, ministro da Saúde" / "ministro da Saúde, Fulano de Tal")
const NOME = '([A-ZÁ-Ú][a-zà-ú]+(?: (?:de |da |do |dos |das )?[A-ZÁ-Ú][a-zà-ú]+){1,3})';
export function aprendeMinistros(txt, mapa) {
  const res = [new RegExp(NOME + ',? (?:atual )?ministr[oa] (d[aoe]s? [^,.;:()]{3,60})', 'g'), new RegExp('ministr[oa] (d[aoe]s? [^,.;:()]{3,60}), ' + NOME, 'g')];
  for (const [k, re] of res.entries()) for (const m of txt.matchAll(re)) {
    const nome = k ? m[2] : m[1], cargo = ' ' + norm(k ? m[1] : m[2]) + ' ';
    const p = PASTAS.find(([, ks]) => ks.some(x => cargo.includes(x.trim() ? x : x)));
    if (p && !/^(O|A|Os|As|Ex|Segundo|Para|Com|Pelo|Pela)\b/.test(nome)) mapa[nome] = p[0];
  }
  return mapa;
}
function nomeMinistro(txt) {
  const m = txt.match(/Bom Dia, Ministr[oa]\s*[|:–-]\s*([A-ZÁ-Ú][\wÀ-ú.]+(?:\s+(?:de |da |do |dos |das )?[A-ZÁ-Ú][\wÀ-ú.]+){0,3})/) || txt.match(/\bministr[oa](?: d[aoe]s? [A-ZÁ-Ú][\wÀ-ú]+(?: (?:e|d[aoe]s?) [A-ZÁ-Ú][\wÀ-ú]+)*)?,? ([A-ZÁ-Ú][a-zà-ú]+ [A-ZÁ-Ú][a-zà-ú]+(?: [A-ZÁ-Ú][a-zà-ú]+)?)/);
  return m ? m[1].trim() : null;
}

async function planalto() {
  const out = [];
  for (const pag of [0, 30]) {
    const html = await getText(PLANALTO + (pag ? `?b_start:int=${pag}` : ''), { timeout: 30000 });
    if (!/tileItem/.test(html)) { if (pag) break; throw new Error(/bobcmn|TSPD|Request Rejected/i.test(html) ? 'bloqueado pela verificação de segurança do gov.br neste ambiente' : 'formato inesperado da página'); }
    for (const art of html.match(/<article class="tileItem[\s\S]*?<\/article>/g) || []) {
      const a = art.match(/<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/); if (!a) continue;
      const d = art.match(/icon-day"><\/i>\s*(\d{2})\/(\d{2})\/(\d{4})/), h = art.match(/icon-hour"><\/i>\s*(\d{2})h(\d{2})/);
      const data = d ? new Date(`${d[3]}-${d[2]}-${d[1]}T${h ? h[1] + ':' + h[2] : '12:00'}:00-03:00`).toISOString() : new Date().toISOString();
      out.push({ titulo: semTags(a[2]), url: a[1], data, resumo: semTags((art.match(/<span class="description">([\s\S]*?)<\/span>/) || [])[1] || '') });
    }
  }
  if (!out.length) throw new Error('nenhum discurso encontrado na página');
  return out;
}
async function textoDiscurso(url) {
  const html = await getText(url, { timeout: 25000, tentativas: 1 });
  const corpo = html.match(/<div[^>]+id="parent-fieldname-text"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/i) || html.match(/<div[^>]+property="rnews:articleBody"[^>]*>([\s\S]*?)<\/div>/i);
  return corpo ? semTags(corpo[1]) : '';
}

export async function coletarFalas(anteriores = [], ministros = {}, noticiasAnt = []) {
  const status = [], novos = [];
  // itens gravados com acentos corrompidos (decodificação antiga) são descartados para serem relidos da fonte
  const ok = x => !/\uFFFD/.test(`${x.titulo || ''}${x.resumo || ''}`);
  const acervo = new Map(noticiasAnt.filter(ok).map(x => [x.id, x]));
  const conhecidos = new Map(anteriores.filter(ok).map(x => [x.id, x]));
  await pool(FONTES_FALAS, 6, async f => {
    const t0 = Date.now();
    try {
      const itens = f.html ? await planalto() : parseFeed(await getText(f.url));
      let n = 0;
      for (const it of itens) {
        const txt = `${it.titulo}. ${it.resumo}`;
        const nid = idDe(it.url || it.titulo);
        if (!acervo.has(nid)) acervo.set(nid, { id: nid, titulo: it.titulo, url: it.url, data: it.data || new Date().toISOString(), resumo: corta(it.resumo, 300), fonte: f.id, fonteNome: f.nome });
        if (f.soNoticia) continue;
        const oficial = f.tipo === 'oficial';
        if (oficial) aprendeMinistros(`${it.titulo}. ${it.resumo}`, ministros);
        // na imprensa, o ator precisa estar no título e acompanhado de um verbo de fala
        if (!oficial && !falaNoTitulo(it.titulo, ministros)) continue;
        let atores = quemFala(oficial ? txt : it.titulo, ministros);
        if (f.id === 'planalto' || f.id === 'lula-yt') atores = atores.length ? atores : ['Presidente Lula'];
        if (!atores.length) continue;
        if (f.id === 'canalgov' && !/ministr|lula|presidente|alckmin/i.test(txt)) continue;
        const id = idDe(it.url || it.titulo);
        if (conhecidos.has(id)) { const v = conhecidos.get(id); v.fontes = [...new Set([...(v.fontes || []), f.id])]; continue; }
        const item = { id, titulo: it.titulo, url: it.url, data: it.data || new Date().toISOString(), resumo: it.resumo, fonte: f.id, fonteNome: f.nome, fonteTipo: f.tipo, atores, tipo: f.id === 'planalto' ? (/entrevista/i.test(it.titulo) ? 'Entrevista' : /declara/i.test(it.titulo) ? 'Declaração' : /pronunciamento/i.test(it.titulo) ? 'Pronunciamento' : 'Discurso') : tipoFala(txt), ministro: nomeMinistro(it.titulo) };
        conhecidos.set(id, item); novos.push(item); n++;
      }
      status.push({ id: f.id, nome: f.nome, ok: true, itens: itens.length, novos: n, ms: Date.now() - t0 });
    } catch (e) { status.push({ id: f.id, nome: f.nome, ok: false, erro: String(e.message || e), ms: Date.now() - t0 }); }
  });
  // texto integral dos discursos novos do Planalto (alimenta o modelo de análise)
  const semTexto = novos.filter(x => x.fonte === 'planalto' && !x.texto).slice(0, 6);
  await pool(semTexto, 3, async x => { try { const t = await textoDiscurso(x.url); if (t) { x.texto = corta(t, 12000); x.resumo = corta(t, 420); } } catch {} });
  const limite = Date.now() - 45 * 864e5;
  const todos = [...conhecidos.values()].filter(x => new Date(x.data).getTime() >= (x.fonte === 'planalto' ? limite - 135 * 864e5 : limite)).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 1200);
  const lim2 = Date.now() - 100 * 864e5;
  const noticias = [...acervo.values()].filter(x => new Date(x.data).getTime() >= lim2).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 20000);
  return { itens: todos, status, novos: novos.length, ministros, noticias };
}
