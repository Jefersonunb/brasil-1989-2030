// Completa o monitor local com os dados publicados no GitHub Pages.
// O contêiner só coleta enquanto o computador está ligado; a coleta online roda sem parar.
// Quando o contêiner volta depois de um período desligado, os itens que ele perdeu (falas, atos e
// votações nominais) são trazidos da cópia online, e as edições mensais das análises adotam a versão
// online sempre que ela tiver mais material. Nada é apagado: só entram itens que faltam.
export const PAGES = () => process.env.PAGES_URL || 'https://jefersonunb.github.io/brasil-1989-2030';
export const reservaLigada = () => !process.env.GITHUB_ACTIONS && process.env.ESPELHO_GITHUB !== 'off' && process.env.RESERVA_GITHUB !== 'off';

async function baixar(rel, ms = 30000) {
  try { const r = await fetch(`${PAGES()}/${rel}`, { signal: AbortSignal.timeout(ms), headers: { 'cache-control': 'no-cache' } }); return r.ok ? await r.json() : null; } catch { return null; }
}
const chave = x => x.id || x.url;

// junta listas sem duplicar; devolve a lista nova e quantos itens entraram
export function juntar(locais = [], online = []) {
  const vistos = new Set(locais.map(chave).concat(locais.map(x => x.url).filter(Boolean)));
  const novos = online.filter(x => chave(x) && !vistos.has(chave(x)) && !(x.url && vistos.has(x.url)));
  return { itens: [...locais, ...novos].sort((a, b) => String(b.data || '').localeCompare(String(a.data || ''))), n: novos.length };
}

export async function completarEstado(estado) {
  const log = {};
  const [F, A, V] = await Promise.all([baixar('monitor/falas.json'), baixar('monitor/atos.json'), baixar('monitor/votacoes.json', 60000)]);
  if (F?.itens?.length) {
    const r = juntar(estado.falas?.itens || [], F.itens);
    if (r.n) { estado.falas = { ...(estado.falas || {}), itens: r.itens, ministros: { ...(F.ministros || {}), ...(estado.falas?.ministros || {}) } }; }
    log.falas = r.n;
  }
  if (A?.itens?.length) {
    const r = juntar(estado.atos?.itens || [], A.itens);
    if (r.n) estado.atos = { ...(estado.atos || {}), itens: r.itens };
    log.atos = r.n;
  }
  if (V?.votacoes?.length) {
    const cache = { ...(estado.votacoes?.cache || {}) }, parl = { c: { ...(estado.votacoes?.parl?.c || {}) }, s: { ...(estado.votacoes?.parl?.s || {}) } };
    let n = 0;
    for (const v of V.votacoes) {
      if (cache[v.id]?.nominal || cache[v.id]?.secreta) continue;
      cache[v.id] = { ...v, nominal: !v.secreta, casa: v.casa || (String(v.id).startsWith('sf-') ? 's' : 'c') }; n++;
    }
    for (const k of ['c', 's']) for (const [id, p] of Object.entries(V.parlamentares?.[k] || {})) if (!parl[k][id]) parl[k][id] = p;
    if (n) estado.votacoes = { ...(estado.votacoes || {}), cache, parl };
    log.votacoes = n;
  }
  return log;
}

// edição mensal publicada online (para comparar com a local)
export const edicaoOnline = (sub, id) => baixar(`analises/${sub}/${id}.json`);
