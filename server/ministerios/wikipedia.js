// Leitura da Wikipédia em português: lista do gabinete (titulares e secretários-executivos)
// e infobox biográfica de cada pessoa (partido, formação, naturalidade, profissão, mandatos).
import { semTags, norm } from '../monitor/util.js';

const API = 'https://pt.wikipedia.org/w/api.php';
const UA = { 'User-Agent': 'SIEC/1.0 (sistema de inteligencia estrategica da conjuntura; https://github.com/Jefersonunb/brasil-1989-2030)' };
export const PAGINA_GABINETE = 'Lista de membros do gabinete de Lula (2023–presente)';

export async function wikitexto(titulo) {
  const u = `${API}?action=parse&page=${encodeURIComponent(titulo)}&prop=wikitext|revid&redirects=1&format=json&formatversion=2`;
  const r = await fetch(u, { headers: UA }); if (!r.ok) throw new Error('Wikipédia HTTP ' + r.status);
  const j = await r.json(); if (j.error) return null;
  return { texto: j.parse.wikitext, titulo: j.parse.title, revid: j.parse.revid };
}
const limpa = x => semTags(String(x || '')
  .replace(/<ref[^>]*\/>|<ref[^>]*>[\s\S]*?<\/ref>/g, '')
  .replace(/\[\[(?:Ficheiro|File|Imagem):[^\]]*\]\]/gi, '')
  .replace(/\[\[([^\]|]*\|)?([^\]]*)\]\]/g, '$2')
  .replace(/\{\{N\/A\|([^}]*)\}\}/gi, '$1')
  .replace(/\{\{(?:nowrap|small)\|([^}]*)\}\}/gi, '$1')
  .replace(/\{\{[^}]*\}\}/g, '').replace(/'''?/g, '').replace(/<br\s*\/?>/gi, ' '));
const linkDe = x => { const m = String(x || '').match(/\[\[([^\]|#]+)(?:\|[^\]]*)?\]\]/); return m ? m[1].trim() : null; };

// titulares em exercício, por pasta
export function parseGabinete(t) {
  const a = t.indexOf('{| class="wikitable sortable"'); const b = t.indexOf('\n|}', a);
  const tab = t.slice(a, b); const out = []; let pasta = null, pastaLink = null;
  for (const bloco of tab.split(/\n\|-/)) {
    const cells = bloco.split('\n').filter(l => l.startsWith('|') && !l.startsWith('|}')).map(l => l.slice(1));
    if (!cells.length) continue;
    let c = cells;
    if (/^\s*rowspan/.test(c[0]) || (c.length >= 6 && !/Ficheiro/.test(c[0]))) {
      const c0 = /^\s*rowspan/.test(c[0]) ? c[0].split('|').slice(1).join('|') : c[0];
      if (!/Ficheiro/.test(c0)) { pasta = limpa(c0); pastaLink = linkDe(c0); c = c.slice(1); }
    }
    const brutas = c.filter(x => limpa(x) !== '' || /\[\[/.test(x));
    const nomeCel = brutas.find(x => /\[\[(?!Ficheiro)/.test(x) && !/Partido|partido|Político sem/.test(x)) || brutas.find(x => limpa(x) && !/Ficheiro/.test(x));
    const vals = c.map(limpa).filter(Boolean);
    if (!vals.some(v => /exerc[ií]cio/i.test(v))) continue;
    const nome = limpa(nomeCel), partidoUF = vals.find(v => /\/[A-Z]{2}$|Sem partido|^[A-Z][A-Za-z]+$/.test(v) && v !== nome) || '';
    const [partido, uf] = partidoUF.split('/');
    out.push({ pasta, pastaWiki: pastaLink, nome, wiki: linkDe(nomeCel), partido: partido || null, uf: uf || null, desde: vals.find(v => /\d{4}$/.test(v) && !/exerc/i.test(v)) || null });
  }
  return out;
}
// último ocupante de cada Secretaria-Executiva
export function parseSecretarias(t) {
  const linhas = t.split('\n'), out = {};
  for (let i = 0; i < linhas.length; i++) {
    const m = linhas[i].match(/^\|(?: rowspan="(\d)" \|)?(Secretaria-Executiva d.*)$/); if (!m) continue;
    const org = limpa(m[2]), n = +(m[1] || 1); const pessoas = []; let j = i + 1;
    for (let k = 0; k < n && j < linhas.length; k++) {
      const cel = []; while (j < linhas.length && !linhas[j].startsWith('|-')) { if (linhas[j].startsWith('|')) cel.push(linhas[j].slice(1)); j++; } j++;
      pessoas.push({ nome: limpa(cel[0]), wiki: linkDe(cel[0]), partido: limpa(cel[1]) || null, desde: limpa(cel[2]) || null });
    }
    out[org] = pessoas.at(-1);
  }
  return out;
}

// infobox biográfica
const UFS = { 'Acre': 'AC', 'Alagoas': 'AL', 'Amapá': 'AP', 'Amazonas': 'AM', 'Bahia': 'BA', 'Ceará': 'CE', 'Distrito Federal': 'DF', 'Brasília': 'DF', 'Espírito Santo': 'ES', 'Goiás': 'GO', 'Maranhão': 'MA', 'Mato Grosso do Sul': 'MS', 'Mato Grosso': 'MT', 'Minas Gerais': 'MG', 'Pará': 'PA', 'Paraíba': 'PB', 'Paraná': 'PR', 'Pernambuco': 'PE', 'Piauí': 'PI', 'Rio de Janeiro': 'RJ', 'Rio Grande do Norte': 'RN', 'Rio Grande do Sul': 'RS', 'Rondônia': 'RO', 'Roraima': 'RR', 'Santa Catarina': 'SC', 'São Paulo': 'SP', 'Sergipe': 'SE', 'Tocantins': 'TO' };
export function ufDe(local) { const s = String(local || ''); for (const [n, uf] of Object.entries(UFS)) if (s.includes(n)) return uf; const m = s.match(/\b([A-Z]{2})\b/); return m && Object.values(UFS).includes(m[1]) ? m[1] : null; }
function campo(info, ...nomes) { for (const n of nomes) { const m = info.match(new RegExp(`\\|\\s*${n}\\s*=([^\\n]*(?:\\n(?!\\s*\\|)[^\\n]*)*)`, 'i')); if (m && limpa(m[1])) return { txt: limpa(m[1]), bruto: m[1] }; } return null; }
const ELETIVO = /deputad|senador|governador|prefeit|vereador|vice-presidente|presidente da rep|vice-governador|vice-prefeit/i;
export async function biografia(titulo) {
  const w = await wikitexto(titulo); if (!w) return null;
  const t = w.texto; const ini = t.search(/\{\{\s*Info\//i); let info = '';
  if (ini >= 0) { let d = 0, k = ini; for (; k < t.length; k++) { if (t.startsWith('{{', k)) { d++; k++; } else if (t.startsWith('}}', k)) { d--; k++; if (!d) break; } } info = t.slice(ini, k + 1); }
  const nasc = campo(info, 'local_nascimento', 'nascimento_local', 'local de nascimento');
  const form = campo(info, 'alma_mater', 'alma mater', 'educação', 'formação');
  const prof = campo(info, 'profissão', 'ocupação');
  const part = campo(info, 'partido');
  const cargos = []; for (const m of info.matchAll(/\|\s*(?:cargo|título)(\d*)\s*=([^\n]*)/gi)) { const c = limpa(m[2]); const per = campo(info, `mandato${m[1]}`, `período${m[1]}`); const est = campo(info, `estado${m[1]}`, `circunscrição${m[1]}`); if (c) cargos.push(`${c}${est ? ' (' + est.txt + ')' : ''}${per ? ' · ' + per.txt.replace(/\s+/g, ' ') : ''}`); }
  const resumo = limpa(t.replace(/\{\{[\s\S]*?\}\}/g, '').split('\n').find(l => /^'''/.test(l)) || '').slice(0, 500);
  return { wiki: w.titulo, url: 'https://pt.wikipedia.org/wiki/' + encodeURIComponent(w.titulo.replace(/ /g, '_')), naturalidade: nasc?.txt || null, uf: ufDe(nasc?.txt), formacao: form?.txt || null, profissao: prof?.txt || null, partido: part ? limpa(part.bruto.split(/<br|\(|\n/)[0]) : null, mandatos: cargos.filter(c => ELETIVO.test(c)).slice(0, 6), cargos: cargos.slice(0, 8), resumo };
}
