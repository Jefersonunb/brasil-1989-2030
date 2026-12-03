// Briefing analítico por IA (opcional). Liga quando há ANTHROPIC_API_KEY no ambiente.
// Lê o material coletado (falas, pauta do Congresso, atos e mudanças na composição), cruza com
// as sete políticas prioritárias do manual e devolve tendências, janelas de oportunidade,
// questões sensíveis e parcerias, cada uma apontando para as evidências coletadas.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { corta } from './util.js';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const iaLigada = () => Boolean(process.env.ANTHROPIC_API_KEY);
export const IA_MODELO = () => process.env.IA_MODELO || 'claude-sonnet-5-5';
export const IA_INTERVALO_MIN = () => Number(process.env.IA_INTERVALO_MIN) || 120;
const URL_API = () => process.env.IA_URL || 'https://api.anthropic.com/v1/messages';

let politicasCache = null;
async function politicas() {
  if (politicasCache) return politicasCache;
  const d = JSON.parse(await readFile(path.join(RAIZ, 'web', 'data', 'data.json'), 'utf8'));
  politicasCache = d.politicas.map(p => `${p.num} ${p.titulo}: ${corta(p.objetivo.replace(/^Objetivo:\s*/, ''), 260)}`).join('\n');
  return politicasCache;
}

// monta o material com identificadores curtos (F = fala, P = pauta, A = ato, C = Congresso)
export function montarMaterial({ falas = [], atos = [], agenda = {}, composicao = {} }, agora = Date.now()) {
  const D = 864e5, ev = {};
  const recentes = falas.filter(f => agora - new Date(f.data) <= 10 * D).slice(0, 110);
  const linhasF = recentes.map((f, i) => { const id = 'F' + (i + 1); ev[id] = { tipo: 'fala', titulo: f.titulo, url: f.url, data: f.data, fonte: f.fonteNome }; return `${id} | ${String(f.data).slice(0, 10)} | ${f.atores.join(', ')} | ${f.tipo} | ${f.titulo}${f.resumo ? ' — ' + corta(f.resumo, 220) : ''}`; });
  const hoje = new Date(agora - 3 * 3600e3).toISOString().slice(0, 10);
  const pauta = (agenda.eventos || []).filter(e => String(e.inicio).slice(0, 10) >= hoje && !/cancel/i.test(e.situacao)).flatMap(e => e.pauta.map(i => ({ ...i, casa: e.casa, orgao: e.orgaos.map(o => o.sigla).join(','), quando: e.inicio })))
    .sort((a, b) => (b.analise?.temas?.length || 0) - (a.analise?.temas?.length || 0)).slice(0, 70);
  const linhasP = pauta.map((i, k) => { const id = 'P' + (k + 1); ev[id] = { tipo: 'pauta', titulo: `${i.titulo} (${i.casa}, ${i.orgao})`, url: i.url, data: i.quando }; return `${id} | ${String(i.quando).slice(0, 10)} | ${i.casa} ${i.orgao} | ${i.titulo} — ${corta(i.ementa, 200)}`; });
  const at = atos.filter(a => agora - new Date(a.data + 'T12:00:00') <= 10 * D).slice(0, 70);
  const linhasA = at.map((a, k) => { const id = 'A' + (k + 1); ev[id] = { tipo: 'ato', titulo: a.titulo, url: a.url, data: a.data, fonte: a.orgao }; return `${id} | ${a.data} | ${a.tipo} | ${a.orgao} | ${a.titulo} — ${corta(a.ementa, 200)}`; });
  const mud = [...(composicao.camara?.historico?.eventos || []), ...(composicao.senado?.eventos || [])].filter(e => e.data && agora - new Date(e.data) <= 30 * D).slice(0, 40);
  const linhasC = mud.map((e, k) => { const id = 'C' + (k + 1); ev[id] = { tipo: 'congresso', titulo: `${e.nome} (${e.casa})`, data: e.data }; return `${id} | ${String(e.data).slice(0, 10)} | ${e.casa} | ${e.nome}-${e.uf} | ${e.tipo === 'partido' ? `trocou ${e.de} por ${e.para}` : `${e.tipo === 'entrada' ? 'entrou' : 'saiu'}: ${e.motivo || ''}`}`; });
  const vot = (agenda.votacoes || []).slice(0, 30).map(v => `${String(v.data).slice(0, 10)} | ${v.casa} ${v.orgao} | ${v.aprovada === true ? 'aprovada' : v.aprovada === false ? 'rejeitada' : '—'} | ${corta(v.descricao, 160)}`);
  const texto = `FALAS DO GOVERNO (últimos 10 dias)\n${linhasF.join('\n') || '—'}\n\nPAUTA DO CONGRESSO (próximos dias)\n${linhasP.join('\n') || '—'}\n\nVOTAÇÕES RECENTES\n${vot.join('\n') || '—'}\n\nATOS NORMATIVOS (últimos 10 dias)\n${linhasA.join('\n') || '—'}\n\nMUDANÇAS NA COMPOSIÇÃO (30 dias)\n${linhasC.join('\n') || '—'}`;
  return { texto, evidencias: ev, contagem: { falas: linhasF.length, pauta: linhasP.length, atos: linhasA.length, congresso: linhasC.length } };
}

const INSTRUCOES = `Você é analista de conjuntura política federal do SIEC (Sistema de Inteligência Estratégica da Conjuntura), que acompanha o governo Lula (mandato 2027–2030) a partir do manual "Diagnóstico e estratégia para o campo democrático, 1989–2030". Leia o material coletado e escreva um briefing para a equipe de análise.

Regras:
- Use só o que está no material. Não invente fatos, números, nomes ou datas. Se a evidência for fraca, diga.
- Cada item deve citar os identificadores das evidências (F1, P3, A2, C4...) que o sustentam.
- Relacione com as políticas prioritárias do manual quando houver ligação clara (informe o número, como "10.3").
- Linguagem direta, em português do Brasil, frases curtas. Sem adjetivos de propaganda.
- Responda apenas com um objeto JSON válido, sem texto antes ou depois, neste formato:
{"sintese":"3 a 5 frases sobre o momento","tendencias":[{"tema":"","leitura":"","direcao":"alta|queda|estavel","evidencias":["F1"]}],"janelas":[{"titulo":"","politica":"10.x ou vazio","porque":"","acao":"o que fazer nos próximos 15 dias","evidencias":[]}],"sensiveis":[{"titulo":"","risco":"","gravidade":"alta|media|baixa","resposta":"","evidencias":[]}],"parcerias":[{"com_quem":"","tema":"","porque":"","primeiro_passo":"","evidencias":[]}],"vigiar":["sinal a acompanhar nos próximos dias"]}
- No máximo 5 itens em cada lista.`;

export async function gerarBriefing(dados) {
  const m = montarMaterial(dados);
  const corpo = { model: IA_MODELO(), max_tokens: 4000, system: INSTRUCOES, messages: [{ role: 'user', content: `POLÍTICAS PRIORITÁRIAS DO MANUAL\n${await politicas()}\n\n${m.texto}` }] };
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 120e3);
  let r;
  try { r = await fetch(URL_API(), { method: 'POST', signal: ctl.signal, headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' }, body: JSON.stringify(corpo) }); }
  finally { clearTimeout(t); }
  if (!r.ok) throw new Error(`API da IA respondeu ${r.status}: ${corta(await r.text(), 200)}`);
  const j = await r.json();
  const txt = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
  const ini = txt.indexOf('{'), fim = txt.lastIndexOf('}');
  if (ini < 0 || fim < ini) throw new Error('a IA não devolveu JSON');
  const b = JSON.parse(txt.slice(ini, fim + 1));
  const lista = x => (Array.isArray(x) ? x : []).slice(0, 6);
  const usadas = new Set();
  for (const k of ['tendencias', 'janelas', 'sensiveis', 'parcerias']) b[k] = lista(b[k]).map(it => { it.evidencias = lista(it.evidencias).filter(e => m.evidencias[e]); it.evidencias.forEach(e => usadas.add(e)); return it; });
  b.vigiar = lista(b.vigiar).map(String);
  return { geradoEm: new Date().toISOString(), modelo: j.model || IA_MODELO(), base: m.contagem, ...b, evidencias: Object.fromEntries([...usadas].map(e => [e, m.evidencias[e]])), uso: j.usage || null };
}
