// Secretariado dos estados e das capitais: pastas e titulares lidos das páginas oficiais de cada governo.
// Não existe base nacional estruturada; cada governo publica a equipe num formato. A lista de fontes
// (secretariados-fontes.json) diz onde ler e como: "pagina" (uma página com a equipe inteira) ou
// "links" (um índice de secretarias; o coletor abre a página de cada uma e procura o titular).
// A extração é por regras sobre o texto; cada titular lido traz a URL de onde saiu. Mudanças entre
// leituras ficam registradas, para o painel mostrar trocas no primeiro escalão.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getText, pool, decode } from './util.js';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
export async function fontes() { return JSON.parse(await readFile(path.join(AQUI, 'secretariados-fontes.json'), 'utf8')); }

// HTML -> linhas de texto (blocos viram quebras de linha; menus, rodapés e scripts saem)
export function linhas(html) {
  let h = String(html || '').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style|noscript|svg|nav|footer|form|select|button)\b[\s\S]*?<\/\1>/gi, ' ');
  h = h.replace(/<header\b[\s\S]*?<\/header>/gi, m => (m.length > 6000 ? m : ' ')); // cabeçalho do site (menus); cabeçalhos de artigo longos ficam
  h = h.replace(/<(br|\/p|\/div|\/li|\/h\d|\/tr|\/td|\/th|\/dt|\/dd|\/section|\/article|\/figcaption|\/strong|\/b|\/span|hr)\b[^>]*>/gi, '\n').replace(/<[^>]+>/g, ' ');
  return decode(decode(h)).split('\n').map(s => s.replace(/[\s ​]+/g, ' ').trim()).filter(Boolean);
}

const PARTICULA = /^(d[aeo]s?|e|di|du|van|von|del|la|y)$/i;
const NAO_NOME = /\b(secretari|prefeit|governo|governador|estado|munic[ií]pi|rua|avenida|av\.|pra[cç]a|telefone|fone|e-?mail|hor[aá]rio|endere[cç]o|cep|bairro|ramal|whatsapp|gabinete|assessoria|coordena|diretori|ger[eê]ncia|departamento|superintend|n[uú]cleo|servi[cç]os?|not[ií]cias?|agenda|contato|ouvidoria|transpar|portal|acesse|saiba|clique|leia|veja|confira|mais|in[ií]cio|home|menu|buscar|pesquisa|segunda|ter[cç]a|quarta|quinta|sexta|s[aá]bado|domingo|janeiro|fevereiro|mar[cç]o|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro|educa|sa[uú]de|cultura|fazenda|finan|planejamento|seguran|infraestrutura|meio ambiente|turismo|esporte|habita|obras|trabalho|assist|desenvolv|administra|comunica|justi[cç]a|agricult|mulher|juventude|ci[eê]ncia|tecnologia|inova|mobilidade|tr[aâ]nsito|transporte|procurador|controlador|casa civil|casa militar|vice|biografia|curr[ií]culo|perfil|equipe|organograma|compet[eê]ncia|atribui|miss[aã]o|vis[aã]o|valores|institucional|unidade|[oó]rg[aã]os?|funda[cç][aã]o|instituto|ag[eê]ncia|companhia|empresa|conselho|fundo|programa|projeto|plano|pol[ií]tica|sistema|rede|centro|escola|hospital|universidade|faculdade|pol[ií]cia|corpo de bombeiros|defesa civil|guarda|brasil|bras[ií]lia|em exerc[ií]cio|interin|titular|adjunt|executiv|chefe|mapa|site|estrutura|manual|navega|autarquia|feriado|links?|download|arquivo|lei|decreto|di[aá]rio|oficial|licita|edital|concurso|cidad[aã]o|empresa)\b/i;
// nome de pessoa: 2 a 7 palavras, iniciais maiúsculas (aceita partículas), sem dígitos
export function ehNome(s) {
  s = String(s || '').replace(/^(sr\.?|sra\.?|dr\.?|dra\.?|prof\.?|profa\.?|cel\.?|coronel|delegad[oa]|general|gen\.?|pastor|pastora|eng\.?)\s+/i, '').replace(/\s*\((?:em exerc[ií]cio|interin[oa])\)\s*$/i, '').trim();
  if (s.length < 7 || s.length > 60 || /\d|[:;|@/\\?!“”"]/.test(s) || NAO_NOME.test(s)) return null;
  const p = s.split(/\s+/); if (p.length < 2 || p.length > 7) return null;
  let maius = 0; for (const w of p) { if (PARTICULA.test(w)) continue; if (!/^[A-ZÁÉÍÓÚÂÊÔÃÕÇÜ][a-záéíóúâêôãõçüA-ZÁÉÍÓÚÂÊÔÃÕÇÜ'’.-]*$/.test(w)) return null; maius++; }
  if (maius < 2) return null;
  // nomes em CAIXA ALTA viram Título
  if (s === s.toUpperCase()) s = s.toLowerCase().replace(/(^|\s)([a-záéíóúâêôãõç])/g, (m, a, b) => a + b.toUpperCase()).replace(/\s(Da|De|Do|Das|Dos|E)\s/g, m => m.toLowerCase());
  return s;
}
const PASTA = /^(secretaria|secret[aá]ri[oa]|casa civil|casa militar|gabinete (?:do|da) (?:governador|prefeit)|chefe de gabinete|procuradori?a?-? ?geral|procurador[a]?-geral|controladori?a?-? ?geral|controlador[a]?-geral|vice-?governador|vice-?prefeit|ouvidori?a?-? ?geral|defensori?a?)/i;
const CARGO_SO = /^(secret[aá]ri[oa](?: municipal| de estado| estadual| especial| extraordin[aá]ri[oa]| executiv[oa]| adjunt[oa]| chefe)?(?: \(?(?:em exerc[ií]cio|interin[oa])\)?)?|titular|gestor(?:a)?|respons[aá]vel)\s*:?$/i;
export const limpaPasta = s => String(s || '').replace(/^secretaria d[ao] (secretaria\b)/i, '$1').replace(/\s*[-–—|:]\s*(prefeitura|governo|portal)\b.*$/i, '').replace(/\s*\((?:[A-Z]{2,}[A-Za-z]*)\)\s*$/, '').replace(/\s+[-–—]\s+[A-Z]{2,}[A-Za-z/]*$/, '').replace(/\s*:\s*$/, '').replace(/\s+/g, ' ').trim().slice(0, 110);
const GENERICA = /^(secretarias\b.*|secretari(?:a|ado|os)|[oó]rg[aã]os|secretarias e [oó]rg[aã]os)(?: municipal| municipais| de estado| estadua(?:l|is))?$/i;
const ehAdjunto = s => /\b(adjunt|executiv[oa]|sub-?secret|chefe de gabinete|assessor)/i.test(s);

// extrai pares [pasta, titular] de uma página com a equipe inteira
export function extrairPagina(html) {
  const L = linhas(html), out = [], visto = new Set();
  const add = (pasta, nome, extra = '') => { pasta = limpaPasta(pasta).replace(/\s+\(?(?:interin[oa]|em exerc[ií]cio)\)?(?=\s|$)/i, ''); if (!pasta || !nome || pasta.length < 5 || GENERICA.test(pasta) || /@|https?:/.test(pasta)) return; if (out.some(o => o[1] === nome && !/vice/i.test(pasta + o[0]))) return; const k = pasta.toLowerCase(); if (visto.has(k)) return; visto.add(k); out.push([pasta, nome, extra].filter((x, i) => i < 2 || x)); };
  for (let i = 0; i < L.length; i++) {
    const l = L[i];
    // "Secretaria da Fazenda: Fulano de Tal" / "Secretário de Saúde – Fulano"
    let m = l.match(/^((?:secretaria|secret[aá]ri[oa]|casa civil|casa militar|procuradori?a?-? ?geral|controladori?a?-? ?geral|vice-?governador[a]?|vice-?prefeit[oa])[^:–—|]{0,110}?)\s*[:–—|]\s*(.{5,70})$/i);
    if (m && !ehAdjunto(m[1])) { const n = ehNome(m[2].replace(/\s*\(.*\)$/, '')); if (n) { add(m[1], n); continue; } }
    // "Fulano de Tal – Secretário(a) de Saúde"
    m = l.match(/^(.{5,60}?)\s*[–—,|-]\s*(secret[aá]ri[oa][^\n]{3,110}|chefe da casa civil.*|procurador[a]?-geral.*|controlador[a]?-geral.*)$/i);
    if (m && !ehAdjunto(m[2])) { const n = ehNome(m[1]); if (n) { add(m[2].replace(/^secret[aá]ri[oa]\s+(municipal\s+|de estado\s+|estadual\s+)?/i, 'Secretaria $1'), n); continue; } }
    // linha de pasta seguida (ou precedida) de linha só com o nome
    if (PASTA.test(l) && l.length <= 130 && !ehAdjunto(l) && !/[.!?]$/.test(l)) {
      let n = null;
      for (let j = i + 1; j <= Math.min(i + 3, L.length - 1) && !n; j++) { if (PASTA.test(L[j]) && !CARGO_SO.test(L[j])) break; if (CARGO_SO.test(L[j])) continue; n = ehNome(L[j]); }
      if (!n && i > 0 && !PASTA.test(L[i - 1])) n = ehNome(L[i - 1]);
      if (n) add(/^secret[aá]ri[oa]\b/i.test(l) ? l.replace(/^secret[aá]ri[oa]\s+(municipal\s+|de estado\s+|estadual\s+)?/i, 'Secretaria $1') : l, n);
    }
  }
  return out;
}

// extrai o titular da página de UMA secretaria
export function extrairTitular(html) {
  const L = linhas(html);
  const t = (String(html).match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i) || String(html).match(/<title>([\s\S]*?)<\/title>/i) || [])[1];
  const pasta = limpaPasta(decode(String(t || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' '));
  for (let i = 0; i < L.length; i++) {
    const l = L[i];
    let m = l.match(/^(?:secret[aá]ri[oa]|titular|gestor[a]?|respons[aá]vel|presidente|procurador[a]?-geral|controlador[a]?-geral)(?:\s+(?:municipal|de estado|estadual|especial|extraordin[aá]ri[oa]|chefe))?(?:\s+(?:d[aeo]s?\s+)?[^:–—|]{0,90})?\s*(?:\((?:em exerc[ií]cio|interin[oa])\))?\s*[:–—|]\s*(.{5,70})$/i);
    if (m && !ehAdjunto(l.split(/[:–—|]/)[0])) { const n = ehNome(m[1]); if (n) return { pasta, titular: n, interino: /exerc[ií]cio|interin/i.test(l) }; }
    if (CARGO_SO.test(l) && !ehAdjunto(l)) { const n = ehNome(L[i + 1]) || ehNome(L[i - 1]); if (n) return { pasta, titular: n, interino: /exerc[ií]cio|interin/i.test(l + ' ' + (L[i + 1] || '')) }; }
    m = l.match(/^(.{5,60}?)\s*[–—,|-]\s*secret[aá]ri[oa](?! (?:adjunt|executiv))/i);
    if (m) { const n = ehNome(m[1]); if (n) return { pasta, titular: n, interino: /exerc[ií]cio|interin/i.test(l) }; }
  }
  return { pasta, titular: null };
}

// links das secretarias num índice
export function linksIndice(html, base, padrao) {
  const re = new RegExp(padrao, 'i'), vistos = new Set(), out = [];
  for (const [, href, txt] of String(html).matchAll(/<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    let u; try { u = new URL(decode(href), base).href.replace(/[?#].*$/, ''); } catch { continue; }
    if (!re.test(u) || vistos.has(u) || u === base) continue; vistos.add(u); out.push({ url: u, texto: decode(txt.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim() });
  }
  return out.slice(0, 60);
}

async function lerFonte(f) {
  if ((f.modo || 'pagina') === 'pagina') {
    const urls = [f.url, ...(f.mais || [])], res = [], visto = new Set();
    for (const u of urls) { let html; try { html = await getText(u, { timeout: 60000, tentativas: 2, headers: { 'user-agent': 'Mozilla/5.0 (SIEC monitor)' } }); } catch (e) { if (u === f.url) throw e; continue; }
      for (const [pasta, titular] of extrairPagina(html)) { const k = pasta.toLowerCase(); if (!visto.has(k)) { visto.add(k); res.push({ pasta, titular, url: u }); } } }
    return res;
  }
  const html = await getText(f.url, { timeout: 60000, tentativas: 2, headers: { 'user-agent': 'Mozilla/5.0 (SIEC monitor)' } });
  const links = linksIndice(html, f.url, f.padrao);
  const res = [];
  await pool(links, 4, async l => { try { const h = await getText(l.url, { timeout: 25000, headers: { 'user-agent': 'Mozilla/5.0 (SIEC monitor)' } }); const r = extrairTitular(h); if (r.titular) res.push({ pasta: limpaPasta(l.texto.length > 8 && !/^[A-Z]{2,8}$/.test(l.texto) ? l.texto : r.pasta), titular: r.titular, interino: r.interino || undefined, url: l.url }); } catch {} });
  return res.sort((a, b) => a.pasta.localeCompare(b.pasta));
}

// coleta todas as fontes; compara com a leitura anterior e registra trocas
export async function coletarSecretariados(anterior = {}, { gravar } = {}) {
  const F = await fontes(), agora = new Date().toISOString(), out = { atualizadoEm: agora, recortes: {} };
  await pool(Object.entries(F), 3, async ([id, f]) => {
    const ant = anterior.recortes?.[id];
    let pastas = [], erro = null;
    try { pastas = await lerFonte(f); } catch (e) { erro = String(e.message || e).slice(0, 120); }
    if (pastas.length < (f.minimo || 3)) { // leitura falhou ou veio pobre: mantém a anterior, marcada
      out.recortes[id] = ant ? { ...ant, falhaEm: agora, erro: erro || `só ${pastas.length} pastas lidas` } : { fonte: f.url, nomeFonte: f.nome, pastas: [], erro: erro || `só ${pastas.length} pastas lidas`, falhaEm: agora };
      return;
    }
    const trocas = [...(ant?.trocas || [])];
    if (ant?.pastas?.length) { const velho = Object.fromEntries(ant.pastas.map(p => [p.pasta.toLowerCase(), p.titular]));
      pastas.forEach(p => { const v = velho[p.pasta.toLowerCase()]; if (v && v !== p.titular) trocas.unshift({ data: agora, pasta: p.pasta, saiu: v, entrou: p.titular }); }); }
    out.recortes[id] = { fonte: f.url, nomeFonte: f.nome, lidoEm: agora, pastas, trocas: trocas.slice(0, 40) };
  });
  if (gravar) await gravar(out);
  return out;
}
