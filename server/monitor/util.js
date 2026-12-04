// Utilitários de coleta: requisições com tempo-limite, fila com concorrência, limpeza de texto e leitura de RSS/Atom.
const UA = 'Mozilla/5.0 (compatible; SIEC/1.0; +https://github.com/Jefersonunb/brasil-1989-2030)';

export async function getText(url, { timeout = 25000, headers = {}, tentativas = 2 } = {}) {
  let erro;
  for (let i = 0; i < tentativas; i++) {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), timeout);
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'pt-BR,pt;q=0.9', ...headers }, signal: ctl.signal, redirect: 'follow' });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      // respeita o charset declarado no cabeçalho ou no próprio XML/HTML (ex.: feeds da Folha em ISO-8859-1)
      const buf = Buffer.from(await r.arrayBuffer());
      const cab = (r.headers.get('content-type') || '').match(/charset=([\w-]+)/i)?.[1];
      const dentro = buf.subarray(0, 400).toString('latin1').match(/encoding=["']([\w-]+)["']|charset=["']?([\w-]+)/i);
      const cs = (cab || dentro?.[1] || dentro?.[2] || 'utf-8').toLowerCase();
      try { return new TextDecoder(/8859-1|latin-?1|windows-1252/.test(cs) ? 'windows-1252' : cs).decode(buf); } catch { return buf.toString('utf8'); }
    } catch (e) { erro = e.name === 'AbortError' ? new Error('tempo esgotado') : e; }
    finally { clearTimeout(t); }
    await new Promise(r => setTimeout(r, 800 * (i + 1)));
  }
  throw erro;
}
export async function getJSON(url, opts = {}) {
  const t = await getText(url, { ...opts, headers: { Accept: 'application/json', ...(opts.headers || {}) } });
  try { return JSON.parse(t); } catch { throw new Error('resposta não é JSON (possível bloqueio ou verificação de segurança)'); }
}
export async function pool(itens, n, fn) {
  const out = new Array(itens.length); let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, itens.length) }, async () => { while (i < itens.length) { const k = i++; try { out[k] = await fn(itens[k], k); } catch (e) { out[k] = { erro: String(e.message || e) }; } } }));
  return out;
}
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', laquo: '«', raquo: '»', ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’', ordm: 'º', ordf: 'ª', deg: '°' };
export function decode(s = '') {
  return String(s).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m);
}
export const semTags = s => decode(decode(String(s || '')).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
export const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export const corta = (s, n = 320) => { s = String(s || ''); return s.length > n ? s.slice(0, s.lastIndexOf(' ', n) > n * 0.6 ? s.lastIndexOf(' ', n) : n) + '…' : s; };
const tag = (b, t) => { const m = b.match(new RegExp(`<${t}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${t}>`, 'i')); return m ? m[1] : ''; };
export function parseFeed(xml) {
  const itens = [];
  const blocos = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) || [];
  for (const b of blocos) {
    let link = semTags(tag(b, 'link'));
    if (!link) { const m = b.match(/<link[^>]*href="([^"]+)"/i); link = m ? m[1] : ''; }
    const data = semTags(tag(b, 'pubDate') || tag(b, 'published') || tag(b, 'dc:date') || tag(b, 'updated'));
    const desc = tag(b, 'description') || tag(b, 'media:description') || tag(b, 'summary') || tag(b, 'content');
    const d = new Date(data);
    itens.push({ titulo: semTags(tag(b, 'title')), url: decode(link).trim(), data: isNaN(d) ? null : d.toISOString(), resumo: corta(semTags(desc), 420) });
  }
  return itens;
}
export const hojeBR = (desloc = 0) => { const d = new Date(Date.now() - 3 * 3600e3 + desloc * 864e5); return d.toISOString().slice(0, 10); };
export const idDe = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return (h >>> 0).toString(36); };
