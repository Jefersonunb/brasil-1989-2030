/* SIEC · "Mais visualizações": gráficos adicionais no fim de cada tela.
   Nada aqui altera o conteúdo existente das telas: cada visualização é acrescentada num bloco próprio,
   ao final, com dados que o SIEC já coleta (monitor/*.json e data/*.json). */
(function () {
  const U = () => window.SISMO.util;
  const icon = (n, c = 'i') => `<svg class="${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const hojeBR = (d = 0) => new Date(Date.now() - 3 * 3600e3 + d * 864e5).toISOString().slice(0, 10);
  const diaBR = iso => { const s = String(iso || ''); return s.length <= 10 || !/Z$|[+-]\d\d:\d\d$/.test(s) ? s.slice(0, 10) : new Date(new Date(s).getTime() - 3 * 3600e3).toISOString().slice(0, 10); };
  const horaBR = iso => { const s = String(iso || ''); if (s.length <= 10) return ''; if (/Z$|[+-]\d\d:\d\d$/.test(s)) return new Date(new Date(s).getTime() - 3 * 3600e3).toISOString().slice(11, 16); return s.slice(11, 16); };
  const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const fmtDia = d => { const x = new Date(d + 'T12:00:00Z'); return `${DIAS[x.getUTCDay()]} ${d.slice(8, 10)}/${d.slice(5, 7)}`; };
  const cache = {};
  const dado = async caminho => { if (cache[caminho] && Date.now() - cache[caminho].t < 60e3) return cache[caminho].d; try { const r = await fetch(caminho, { cache: 'no-cache' }); if (!r.ok) return null; const d = await r.json(); cache[caminho] = { t: Date.now(), d }; return d; } catch { return null; } };
  const vazio = t => `<p class="muted sm">${t}</p>`;
  const cartao = (titulo, pergunta, corpo, nota = '') => `<article class="card xv"><header><h3>${titulo}</h3><p class="muted sm">${pergunta}</p></header>${corpo}${nota ? `<p class="src">${nota}</p>` : ''}</article>`;

  /* mosaico do Brasil (uma peça por UF, mesmo tamanho) */
  const MOSAICO = { RR: [1, 0], AP: [3, 0], AC: [0, 1], AM: [1, 1], PA: [2, 1], MA: [3, 1], CE: [4, 1], RN: [5, 1], RO: [1, 2], MT: [2, 2], TO: [3, 2], PI: [4, 2], PB: [5, 2], MS: [2, 3], GO: [3, 3], BA: [4, 3], PE: [5, 3], SP: [2, 4], DF: [3, 4], MG: [4, 4], AL: [5, 4], PR: [2, 5], RJ: [3, 5], ES: [4, 5], SE: [5, 5], SC: [2, 6], RS: [2, 7] };
  function mosaico(valor, { cor = v => v ? '#2F9C87' : 'var(--line-2)', texto = () => '', tip = uf => uf, lado = 50 } = {}) {
    const g = Object.entries(MOSAICO).map(([uf, [c, l]]) => { const v = valor(uf), x = c * (lado + 4), y = l * (lado + 4);
      return `<g data-uf="${uf}" data-tip="${U().esc(tip(uf, v))}"><rect x="${x}" y="${y}" width="${lado}" height="${lado}" rx="9" fill="${cor(v, uf)}"/><text x="${x + lado / 2}" y="${y + 21}" text-anchor="middle" class="xm-uf${v ? ' on' : ''}">${uf}</text><text x="${x + lado / 2}" y="${y + 38}" text-anchor="middle" class="xm-n${v ? ' on' : ''}">${texto(v, uf)}</text></g>`; }).join('');
    return `<svg class="xmosaico" viewBox="0 0 ${6 * (lado + 4)} ${8 * (lado + 4)}" role="img" aria-label="Mosaico do Brasil, uma peça por unidade da Federação">${g}</svg>`;
  }

  const ALIAS = { PODEMOS: 'PODE', UNIAOBRASIL: 'UNIAO', PROGRESSISTAS: 'PP', SOLIDARIEDADE: 'SOLIDARIEDADE', PCDOB: 'PCDOB' };
  const kp = p => { const k = U().chave(p); return ALIAS[k] || k; };
  const V = {};

  /* ---------- Início: linha do tempo das últimas 24 horas ---------- */
  V.inicio = async el => {
    const [F, A, G, Vt] = await Promise.all(['falas', 'atos', 'agenda', 'votacoes'].map(n => U().mon(n)));
    const hoje = hojeBR(), ontem = hojeBR(-1), desde = Date.now() - 24 * 3600e3;
    const t = iso => { const s = String(iso || ''); return /Z$|[+-]\d\d:\d\d$/.test(s) ? new Date(s).getTime() : new Date(s.length <= 10 ? s + 'T12:00:00-03:00' : s + '-03:00').getTime(); };
    const ev = [];
    (F?.itens || []).forEach(x => { if (t(x.data) >= desde) ev.push({ q: t(x.data), k: 'fala', ic: 'mic', h: horaBR(x.data), tt: x.titulo, s: `${x.tipo || 'Fala'} · ${x.fonteNome || ''}`, u: x.url }); });
    (A?.itens || []).forEach(x => { if ([hoje, ontem].includes(x.data)) ev.push({ q: t(x.data), k: 'ato', ic: 'scroll', h: '', tt: x.titulo, s: U().esc(String(x.ementa || '').slice(0, 120)), u: x.url }); });
    (G?.eventos || []).forEach(x => { const q = t(x.inicio); if (q >= desde && q <= Date.now() + 18 * 3600e3 && diaBR(x.inicio) <= hoje && !/cancelad/i.test(x.situacao || '')) ev.push({ q, k: 'sessao', ic: 'calendar', h: horaBR(x.inicio), tt: `${x.casa} · ${x.tipo}`, s: String(x.descricao || '').slice(0, 120), u: x.url }); });
    (Vt?.votacoes || []).forEach(x => { if (t(x.data) >= desde) ev.push({ q: t(x.data), k: 'voto', ic: 'vote', h: horaBR(x.data), tt: `${x.casa === 'c' ? 'Câmara' : 'Senado'} vota ${x.materia || ''}: ${x.resultado || ''}`, s: String(x.objeto || x.descricao || '').slice(0, 120), u: `#votacoes/v:${x.id}` }); });
    ev.sort((a, b) => b.q - a.q);
    const LEG = { fala: 'Falas', voto: 'Votações nominais', sessao: 'Sessões do Congresso', ato: 'Atos publicados' };
    const corpo = ev.length ? `<div class="xlegenda">${Object.entries(LEG).map(([k, n]) => `<span class="x-${k}"><i></i>${n} <b>${ev.filter(e => e.k === k).length}</b></span>`).join('')}</div>
      <ol class="xtl">${ev.slice(0, 60).map((e, i) => ({ ...e, i })).map(e => `<li class="x-${e.k}"${e.i >= 12 ? ' hidden' : ''}><span class="xtl-h">${e.h || (diaBR(new Date(e.q).toISOString()) === hoje ? 'hoje' : 'ontem')}</span><span class="xtl-p">${icon(e.ic)}</span><div><a href="${U().esc(e.u || '#')}"${String(e.u || '').startsWith('http') ? ' target="_blank" rel="noopener"' : ''}><b>${U().esc(e.tt)}</b></a><small class="muted">${U().esc(e.s)}</small></div></li>`).join('')}</ol>${ev.length > 12 ? `<button type="button" class="hbtn line sm xmais">Mostrar todos (${Math.min(ev.length, 60)})</button>` : ''}` : vazio('Nada registrado nas últimas 24 horas.');
    el.innerHTML = cartao('Linha do tempo das últimas 24 horas', 'O que aconteceu, na ordem em que aconteceu: falas, votações, sessões e atos.', corpo, 'Fontes: monitores de discursos, atos, agenda do Congresso e votações nominais.');
    el.querySelector('.xmais')?.addEventListener('click', e => { el.querySelectorAll('.xtl li[hidden]').forEach(li => { li.hidden = false; }); e.currentTarget.remove(); });
  };

  /* ---------- Discursos e eventos: calendário de calor ---------- */
  V.falas = async el => {
    const F = await U().mon('falas'); const it = F?.itens || [];
    if (!it.length) { el.innerHTML = cartao('Calendário das falas', '', vazio('Ainda sem falas coletadas.')); return; }
    const por = {}; it.forEach(x => { const d = diaBR(x.data); (por[d] ||= []).push(x); });
    const fim = new Date(hojeBR() + 'T12:00:00Z'); const ini = new Date(fim.getTime() - 104 * 864e5); ini.setUTCDate(ini.getUTCDate() - ((ini.getUTCDay() + 6) % 7));
    const sem = Math.ceil((fim - ini) / 864e5 / 7) + 1, cel = 15, gap = 3, max = Math.max(1, ...Object.values(por).map(a => a.length));
    let g = '', meses = '';
    for (let w = 0; w < sem; w++) for (let d = 0; d < 7; d++) {
      const dt = new Date(ini.getTime() + (w * 7 + d) * 864e5); if (dt > fim) continue; const k = dt.toISOString().slice(0, 10), xs = por[k] || [];
      if (dt.getUTCDate() <= 7 && d === 0) meses += `<text x="${40 + w * (cel + gap)}" y="10" class="xc-m">${['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][dt.getUTCMonth()]}</text>`;
      const n = xs.length, op = n ? .25 + .75 * n / max : 1;
      g += `<rect x="${40 + w * (cel + gap)}" y="${18 + d * (cel + gap)}" width="${cel}" height="${cel}" rx="3" fill="${n ? '#1E9A4B' : 'var(--line-2)'}" fill-opacity="${op.toFixed(2)}" data-tip="${U().esc(`<b>${fmtDia(k)}</b><br>${n ? `${n} fala(s)${xs.slice(0, 3).map(x => '<br>· ' + U().esc(String(x.titulo).slice(0, 70))).join('')}` : 'sem falas registradas'}`)}"/>`;
    }
    const rot = ['seg', '', 'qua', '', 'sex', '', 'dom'].map((r, i) => r ? `<text x="0" y="${30 + i * (cel + gap)}" class="xc-m">${r}</text>` : '').join('');
    const W = 40 + sem * (cel + gap), H = 18 + 7 * (cel + gap);
    const top = Object.entries(por).sort((a, b) => b[1].length - a[1].length)[0];
    el.innerHTML = cartao('Calendário das falas, últimos 100 dias', 'Em que dias o presidente e os ministros mais se manifestaram. Cada quadrado é um dia; quanto mais escuro, mais falas.',
      `<div class="scroll"><svg class="xcal" viewBox="0 0 ${W} ${H}" style="width:${W * 1.6}px;max-width:100%">${meses}${rot}${g}</svg></div>
       <div class="xlegenda"><span>menos</span>${[.25, .5, .75, 1].map(o => `<i style="background:#1E9A4B;opacity:${o}"></i>`).join('')}<span>mais</span>${top ? `<span class="muted">· dia mais intenso: <b>${fmtDia(top[0])}</b> (${top[1].length} falas)</span>` : ''}</div>`,
      'Fonte: monitor de discursos e eventos (Planalto, Agência Gov, canais oficiais e noticiário).');
  };

  /* ---------- Ministérios: mosaico do estado de origem ---------- */
  V.ministerios = async el => {
    const M = await U().mon('ministerios'); const P = (M?.pastas || []).filter(p => p.titular || p.segundo);
    const por = {}; P.forEach(p => [['titular', p.titular], ['segundo', p.segundo]].forEach(([papel, x]) => { if (x?.uf) (por[x.uf] ||= []).push({ papel, nome: x.nome, pasta: p.curto }); }));
    const sem = P.reduce((n, p) => n + (p.titular && !p.titular.uf ? 1 : 0), 0);
    const max = Math.max(1, ...Object.values(por).map(a => a.length));
    const rank = Object.entries(por).sort((a, b) => b[1].length - a[1].length).slice(0, 5);
    el.innerHTML = cartao('De onde vem a Esplanada', 'Estado de origem dos ministros e dos secretários-executivos. Passe o mouse num estado para ver os nomes.',
      `<div class="xm-grid"><div>${mosaico(uf => (por[uf] || []).length, { cor: v => v ? `rgba(30,154,75,${(.25 + .75 * v / max).toFixed(2)})` : 'var(--line-2)', texto: v => v || '', tip: (uf, v) => `<b>${uf}</b>: ${v || 0} ${v === 1 ? 'pessoa' : 'pessoas'}${(por[uf] || []).map(x => `<br>· ${U().esc(x.nome)} (${x.papel === 'titular' ? 'ministro' : 'secretário-executivo'}, ${U().esc(x.pasta)})`).join('')}` })}</div>
       <div><h4 class="xh4">Estados com mais nomes</h4><ol class="xrank">${rank.map(([uf, xs]) => `<li><b>${uf}</b><span class="xbar"><i style="width:${xs.length / max * 100}%"></i></span><span>${xs.length}</span></li>`).join('')}</ol>
       <p class="muted sm">${sem ? `${sem} titular(es) sem estado de origem identificado nas fontes.` : ''} Secretários-executivos entram quando a origem consta nas fontes públicas.</p></div></div>`,
      'Fontes: e-Agendas (CGU), Planalto, Câmara, Senado e Wikipédia, com curadoria do SIEC.');
  };

  /* ---------- Atos normativos: ritmo semanal por tipo ---------- */
  V.atos = async el => {
    const A = await U().mon('atos'); const it = A?.itens || [];
    if (!it.length) { el.innerHTML = cartao('Ritmo dos atos', '', vazio('Ainda sem atos coletados.')); return; }
    const seg = d => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7)); return x.toISOString().slice(0, 10); };
    const TIP = ['Decreto', 'Medida Provisória', 'Portaria', 'Instrução Normativa'], COR = { Decreto: '#23409A', 'Medida Provisória': '#D9632B', Portaria: '#2F9C87', 'Instrução Normativa': '#C98A12', Outros: '#9AA3AE' };
    const sems = []; let s0 = seg(hojeBR()); for (let i = 11; i >= 0; i--) { const x = new Date(s0 + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - 7 * i); sems.push(x.toISOString().slice(0, 10)); }
    const por = Object.fromEntries(sems.map(s => [s, {}])); it.forEach(x => { const s = seg(String(x.data).slice(0, 10)); if (!por[s]) return; const k = TIP.includes(x.tipo) ? x.tipo : 'Outros'; por[s][k] = (por[s][k] || 0) + 1; });
    while (sems.length > 4 && !Object.keys(por[sems[0]]).length) sems.shift();
    const max = Math.max(1, ...sems.map(s => Object.values(por[s]).reduce((a, b) => a + b, 0))), H = 180, bw = 34, gp = 14;
    const tipos = [...TIP, 'Outros'].filter(k => sems.some(s => por[s][k]));
    const g = sems.map((s, i) => { let y = H; const x = 30 + i * (bw + gp), tot = Object.values(por[s]).reduce((a, b) => a + b, 0);
      const blocos = tipos.map(k => { const n = por[s][k] || 0; if (!n) return ''; const h = n / max * (H - 20); y -= h; return `<rect x="${x}" y="${y.toFixed(1)}" width="${bw}" height="${h.toFixed(1)}" fill="${COR[k]}" data-tip="<b>Semana de ${s.slice(8, 10)}/${s.slice(5, 7)}</b><br>${k}: ${n}"/>`; }).join('');
      return `${blocos}${tot ? `<text x="${x + bw / 2}" y="${y - 4}" text-anchor="middle" class="xc-v">${tot}</text>` : ''}<text x="${x + bw / 2}" y="${H + 16}" text-anchor="middle" class="xc-m">${s.slice(8, 10)}/${s.slice(5, 7)}</text>`; }).join('');
    el.innerHTML = cartao('Ritmo dos atos, semana a semana', 'Quantos atos o Executivo publicou em cada semana, por tipo. Barras mais altas mostram semanas de maior produção normativa.',
      `<div class="scroll"><svg class="xbars" viewBox="0 0 ${30 + sems.length * (bw + gp)} ${H + 24}" style="width:${(30 + sems.length * (bw + gp)) * 1.4}px;max-width:100%"><line x1="24" x2="${30 + sems.length * (bw + gp)}" y1="${H}" y2="${H}" class="xc-ax"/>${g}</svg></div>
       <div class="xlegenda">${tipos.map(k => `<span><i style="background:${COR[k]}"></i>${k}</span>`).join('')}<span class="muted">· semanas começam na segunda-feira</span></div>`,
      'Fonte: monitor de atos normativos (Senado · Legislação, Câmara e Diário Oficial quando disponível).');
  };

  /* ---------- Composição de forças: hoje → 2027, por partido ---------- */
  V.congresso = async (el, arg) => {
    const casa = String(arg || '').startsWith('senado') ? 'senado' : 'camara';
    const [C, E] = await Promise.all([U().mon('composicao'), dado('data/congresso2027.json')]);
    const hoje = {}, prox = {}, nome = {};
    (C?.[casa]?.membros || []).forEach(m => { const k = kp(m.partido); hoje[k] = (hoje[k] || 0) + 1; nome[k] ||= m.partido; });
    (E?.[casa] || []).forEach(m => { const k = kp(m.partido); prox[k] = (prox[k] || 0) + 1; nome[k] ||= m.partido; });
    const ks = [...new Set([...Object.keys(hoje), ...Object.keys(prox)])].filter(k => (hoje[k] || 0) + (prox[k] || 0) >= (casa === 'camara' ? 2 : 1));
    if (!ks.length) { el.innerHTML = cartao('Hoje e em 2027', '', vazio('Dados de composição ainda não disponíveis.')); return; }
    const max = Math.max(...ks.map(k => Math.max(hoje[k] || 0, prox[k] || 0))), H = 380, top = 24, x1 = 150, x2 = 470;
    const y = v => top + (1 - v / max) * (H - top - 20);
    const ord = ks.sort((a, b) => (prox[b] || 0) - (prox[a] || 0));
    // evita rótulos sobrepostos em cada lado
    const lado = (vals) => { const pos = ord.map(k => ({ k, y: y(vals[k] || 0) })).sort((a, b) => a.y - b.y); for (let i = 1; i < pos.length; i++) if (pos[i].y - pos[i - 1].y < 13) pos[i].y = pos[i - 1].y + 13; return Object.fromEntries(pos.map(p => [p.k, p.y])); };
    const L = lado(hoje), R = lado(prox), Hs = Math.max(H, ...Object.values(L), ...Object.values(R)) + 14;
    const linhas = ord.map(k => { const a = hoje[k] || 0, b = prox[k] || 0, c = U().corPartido(nome[k]), d = b - a;
      return `<g class="xs-l" data-tip="<b>${U().esc(nome[k])}</b><br>Hoje: ${a} · 2027: ${b}<br>${d > 0 ? '+' : ''}${d} cadeira(s)"><line x1="${x1}" y1="${y(a)}" x2="${x2}" y2="${y(b)}" stroke="${c}" stroke-width="${Math.abs(d) >= (casa === 'camara' ? 5 : 2) ? 3 : 1.5}" opacity="${Math.abs(d) >= (casa === 'camara' ? 5 : 2) ? 1 : .45}"/><circle cx="${x1}" cy="${y(a)}" r="4" fill="${c}"/><circle cx="${x2}" cy="${y(b)}" r="4" fill="${c}"/>
        <text x="${x1 - 8}" y="${L[k] + 4}" text-anchor="end" class="xs-t">${U().esc(nome[k])} ${a}</text><text x="${x2 + 8}" y="${R[k] + 4}" class="xs-t">${b} ${d ? `<tspan class="${d > 0 ? 'ok' : 'no'}">(${d > 0 ? '+' : ''}${d})</tspan>` : ''}</text></g>`; }).join('');
    const maiores = ord.map(k => [k, (prox[k] || 0) - (hoje[k] || 0)]).sort((a, b) => b[1] - a[1]);
    el.innerHTML = cartao(`${casa === 'camara' ? 'Câmara' : 'Senado'}: de hoje para 2027`, 'Quantas cadeiras cada partido tem hoje (esquerda) e terá na legislatura que começa em 2027 (direita). Linhas fortes marcam as maiores mudanças.',
      `<div class="xs-wrap"><svg class="xslope" viewBox="0 0 640 ${Hs}"><text x="${x1}" y="12" text-anchor="middle" class="xc-h">em exercício hoje</text><text x="${x2}" y="12" text-anchor="middle" class="xc-h">eleitos para 2027</text>${linhas}</svg>
       <div class="xs-res"><p><b>Mais cresce:</b> ${maiores.slice(0, 3).filter(x => x[1] > 0).map(([k, d]) => `${U().esc(nome[k])} (+${d})`).join(', ') || '—'}</p><p><b>Mais encolhe:</b> ${maiores.slice(-3).reverse().filter(x => x[1] < 0).map(([k, d]) => `${U().esc(nome[k])} (${d})`).join(', ') || '—'}</p></div></div>`,
      'Fontes: Câmara e Senado (dados abertos, composição atual) e TSE (eleitos em 2026). No Senado, 2027 soma os eleitos em 2026 e os de 2022.');
  };

  /* ---------- Composição e mudanças: fluxo das trocas de partido ---------- */
  V.composicao = async (el, arg) => {
    const casa = arg === 'senado' ? 'senado' : 'camara';
    const C = await U().mon('composicao'); const T = (C?.[casa]?.eventos || []).filter(e => e.tipo === 'partido' && e.de && e.para);
    if (!T.length) { el.innerHTML = cartao('Fluxo das trocas de partido', '', vazio('Nenhuma troca de partido registrada nesta Casa.')); return; }
    const k = p => U().chave(p), nm = {}; T.forEach(e => { nm[k(e.de)] ||= e.de; nm[k(e.para)] ||= e.para; });
    const tot = (lado) => { const o = {}; T.forEach(e => { const p = k(e[lado]); o[p] = (o[p] || 0) + 1; }); return o; };
    const lim = casa === 'camara' ? 6 : 2, agrupa = (o) => { const top = new Set(Object.entries(o).sort((a, b) => b[1] - a[1]).filter(([, n]) => n >= lim).slice(0, 10).map(([p]) => p)); return p => top.has(p) ? p : 'OUTROS'; };
    const gDe = agrupa(tot('de')), gPa = agrupa(tot('para')); nm.OUTROS = 'Outros';
    const fl = {}; T.forEach(e => { const a = gDe(k(e.de)), b = gPa(k(e.para)); const c = `${a}>${b}`; fl[c] = (fl[c] || 0) + 1; });
    const somar = (i) => { const o = {}; Object.entries(fl).forEach(([c, n]) => { const p = c.split('>')[i]; o[p] = (o[p] || 0) + n; }); return Object.entries(o).sort((a, b) => (a[0] === 'OUTROS') - (b[0] === 'OUTROS') || b[1] - a[1]); };
    const E = somar(0), D = somar(1), N = T.length, H = 460, gapN = 6, esc = (H - gapN * (Math.max(E.length, D.length) - 1)) / N;
    const pos = (lista) => { let y = 0; const o = {}; lista.forEach(([p, n]) => { o[p] = { y, h: n * esc, n }; y += n * esc + gapN; }); return o; };
    const PE = pos(E), PD = pos(D), oe = {}, od = {}; const xA = 150, xB = 490, w = 14;
    const cor = p => p === 'OUTROS' ? '#9AA3AE' : U().corPartido(nm[p]);
    const fluxos = Object.entries(fl).sort((a, b) => b[1] - a[1]).map(([c, n]) => { const [a, b] = c.split('>'); const h = n * esc;
      const ya = PE[a].y + (oe[a] || 0) + h / 2, yb = PD[b].y + (od[b] || 0) + h / 2; oe[a] = (oe[a] || 0) + h; od[b] = (od[b] || 0) + h;
      return `<path d="M${xA + w},${ya} C${(xA + xB) / 2},${ya} ${(xA + xB) / 2},${yb} ${xB},${yb}" stroke="${cor(a)}" stroke-width="${Math.max(1, h).toFixed(1)}" fill="none" class="xsk-f" data-tip="<b>${U().esc(nm[a])} → ${U().esc(nm[b])}</b><br>${n} parlamentar(es)"/>`; }).join('');
    const nos = (lista, P, x, dir) => lista.map(([p, n]) => `<rect x="${x}" y="${P[p].y}" width="${w}" height="${Math.max(2, P[p].h)}" fill="${cor(p)}" rx="2"/><text x="${dir < 0 ? x - 6 : x + w + 6}" y="${P[p].y + P[p].h / 2 + 4}" text-anchor="${dir < 0 ? 'end' : 'start'}" class="xs-t">${U().esc(nm[p])} <tspan class="muted">${n}</tspan></text>`).join('');
    el.innerHTML = cartao(`${casa === 'camara' ? 'Câmara' : 'Senado'}: para onde foram os que trocaram de partido`, 'À esquerda, o partido que o parlamentar deixou; à direita, o que escolheu. A espessura de cada faixa é o número de pessoas.',
      `<div class="scroll"><svg class="xsankey" viewBox="0 0 640 ${H + 10}" style="min-width:520px">${fluxos}${nos(E, PE, xA, -1)}${nos(D, PD, xB, 1)}</svg></div><p class="muted sm">${N} trocas de partido registradas desde o início da legislatura. Partidos com poucas trocas aparecem somados em "Outros".</p>`,
      'Fonte: dados abertos da Câmara e do Senado (histórico de filiação dos parlamentares).');
  };

  /* ---------- Votações nominais: matriz de votos e dispersão ---------- */
  V.votacoes = async (el, arg) => {
    arg = String(arg || 'camara'); if (arg.includes(':')) { el.innerHTML = ''; return; }
    const casa = arg === 'senado' ? 's' : 'c', Vt = await U().mon('votacoes');
    if (!Vt) { el.innerHTML = ''; return; }
    const vs = Vt.votacoes.filter(v => v.casa === casa && !v.secreta).sort((a, b) => String(a.data).localeCompare(String(b.data)));
    const P = Vt.parlamentares[casa], I = Vt.indices[casa].parlamentares;
    const COR = { S: '#2E9E6A', N: '#D0473B', A: '#E0A526', O: '#8E5BB5', P: '#4A6FA5' };
    const ids = Object.keys(P).filter(id => vs.some(v => id in v.votos));
    const partidos = U().ordenarPartidos(Object.entries(ids.reduce((o, id) => { o[P[id][1]] = (o[P[id][1]] || 0) + 1; return o; }, {})).map(([p, c]) => ({ p, c }))).map(x => x.p);
    const ord = partidos.flatMap(p => ids.filter(id => P[id][1] === p).sort((a, b) => (I[b]?.governismo ?? -1) - (I[a]?.governismo ?? -1)));
    // matriz: por partido (% Sim) ou por parlamentar
    const cw = Math.max(12, Math.min(28, Math.floor(560 / Math.max(1, vs.length)))), x0 = 118;
    const cab = vs.map((v, j) => `<a href="#votacoes/v:${U().esc(v.id)}"><rect x="${x0 + j * cw}" y="0" width="${cw - 2}" height="14" rx="2" fill="${v.gov === 'S' ? '#2E9E6A' : v.gov === 'N' ? '#D0473B' : 'var(--line)'}" data-tip="<b>${U().esc(v.materia || 'Votação')}</b> · ${U().dt(v.data)}<br>${U().esc(String(v.objeto || v.descricao).slice(0, 120))}<br>Governo orientou: ${v.gov === 'S' ? 'Sim' : v.gov === 'N' ? 'Não' : '—'}"/></a>`).join('');
    const porPartido = () => { const rh = 18; return `<svg class="xmx" viewBox="0 0 ${x0 + vs.length * cw + 4} ${22 + partidos.length * rh}">${cab}${partidos.map((p, i) => { const m = ids.filter(id => P[id][1] === p);
      return `<text x="${x0 - 8}" y="${22 + i * rh + 12}" text-anchor="end" class="xs-t">${U().esc(p)} <tspan class="muted">${m.length}</tspan></text>` + vs.map((v, j) => { const vv = m.map(id => v.votos[id]).filter(Boolean), s = vv.filter(c => c === 'S').length, n = vv.filter(c => c === 'N').length, tot = s + n;
        const f = tot ? s / tot : null; const cor = f === null ? 'var(--line-2)' : `color-mix(in srgb, #2E9E6A ${Math.round(f * 100)}%, #D0473B)`;
        return `<rect x="${x0 + j * cw}" y="${22 + i * rh}" width="${cw - 2}" height="${rh - 3}" rx="2" fill="${cor}" data-tip="<b>${U().esc(p)}</b> · ${U().esc(v.materia || '')}<br>Sim ${s} · Não ${n}${vv.length - tot ? ` · outros ${vv.length - tot}` : ''}"/>`; }).join(''); }).join('')}</svg>`; };
    const porParl = () => { const rh = 4; let y = 22, rows = '', marcas = ''; let atual = null;
      ord.forEach(id => { const p = P[id][1]; if (p !== atual) { if (atual !== null) y += 4; atual = p; marcas += `<text x="${x0 - 8}" y="${y + 9}" text-anchor="end" class="xs-t">${U().esc(p)}</text>`; }
        rows += vs.map((v, j) => { const c = v.votos[id]; return `<rect x="${x0 + j * cw}" y="${y}" width="${cw - 2}" height="${rh - .6}" fill="${c ? COR[c[0]] || '#D5DAE1' : 'var(--line-2)'}"/>`; }).join('');
        rows += `<rect x="${x0}" y="${y}" width="${vs.length * cw}" height="${rh}" fill="transparent" class="xmx-r" data-tip="<b>${U().esc(P[id][0])}</b> ${U().esc(P[id][1])}-${U().esc(P[id][2])}<br>Governismo: ${I[id]?.governismo ?? '—'}% · fidelidade: ${I[id]?.fidelidade ?? '—'}%" data-id="${id}"/>`; y += rh; });
      return `<svg class="xmx" viewBox="0 0 ${x0 + vs.length * cw + 4} ${y + 4}">${cab}${marcas}${rows}</svg>`; };
    // dispersão governismo × fidelidade
    const pts = ids.filter(id => I[id]?.baseGov >= 2 && I[id]?.baseFid >= 2), W = 560, H = 360, px = v => 50 + v / 100 * (W - 70), py = v => 20 + (1 - v / 100) * (H - 60);
    const jit = id => ((parseInt(String(id).slice(-3)) || 0) % 9 - 4) * .5;
    const disp = `<svg class="xsc" viewBox="0 0 ${W} ${H}"><rect x="${px(50)}" y="${py(100)}" width="${px(100) - px(50)}" height="${py(50) - py(100)}" class="xsc-q"/>
      ${[0, 25, 50, 75, 100].map(v => `<line x1="${px(v)}" x2="${px(v)}" y1="${py(0)}" y2="${py(100)}" class="xc-grid"/><text x="${px(v)}" y="${py(0) + 16}" text-anchor="middle" class="xc-m">${v}%</text><line x1="${px(0)}" x2="${px(100)}" y1="${py(v)}" y2="${py(v)}" class="xc-grid"/><text x="${px(0) - 8}" y="${py(v) + 4}" text-anchor="end" class="xc-m">${v}%</text>`).join('')}
      <text x="${px(50)}" y="${H - 6}" text-anchor="middle" class="xc-h">governismo (votos iguais à orientação do governo)</text><text transform="translate(12 ${py(50)}) rotate(-90)" text-anchor="middle" class="xc-h">fidelidade ao partido</text>
      <text x="${px(98)}" y="${py(96)}" text-anchor="end" class="xc-q">base fiel e disciplinada</text><text x="${px(2)}" y="${py(96)}" class="xc-q">oposição disciplinada</text><text x="${px(98)}" y="${py(4)}" text-anchor="end" class="xc-q">vota com o governo contra o partido</text><text x="${px(2)}" y="${py(4)}" class="xc-q">rompe com o partido e o governo</text>
      ${pts.map(id => `<a href="#votacoes/p:${casa}-${id}"><circle cx="${(px(I[id].governismo) + jit(id)).toFixed(1)}" cy="${(py(I[id].fidelidade) + jit(id * 7)).toFixed(1)}" r="4.2" fill="${U().corPartido(P[id][1])}" fill-opacity=".8" stroke="var(--card)" stroke-width=".8" data-tip="<b>${U().esc(P[id][0])}</b> ${U().esc(P[id][1])}-${U().esc(P[id][2])}<br>Governismo ${I[id].governismo}% · fidelidade ${I[id].fidelidade}%"/></a>`).join('')}</svg>`;
    el.innerHTML = cartao('Matriz de votos', 'Cada coluna é uma votação nominal (da mais antiga à mais recente); a faixa de cima mostra o que o governo orientou. Veja por partido (cor do verde ao vermelho = parcela de Sim) ou parlamentar por parlamentar.',
      `<div class="seg" id="xmxS"><button class="on" data-v="p">Por partido</button><button data-v="i">Por parlamentar</button></div><div class="scroll" id="xmx"></div>
       <div class="xlegenda" id="xmxL"></div>`, 'Clique numa coluna do topo para abrir a votação.') +
      cartao('Governismo × fidelidade ao partido', 'Cada ponto é um parlamentar, na cor do partido. À direita, quem vota com o governo; no alto, quem segue o próprio partido. Clique para abrir a ficha.', `<div class="scroll">${disp}</div>`,
        `${pts.length} parlamentares com ao menos duas votações com orientação do governo e do partido desde 26/10/2026.`);
    const pinta = m => { el.querySelector('#xmx').innerHTML = m === 'p' ? porPartido() : porParl();
      el.querySelector('#xmxL').innerHTML = m === 'p' ? `<span><i style="background:#2E9E6A"></i>bancada votou Sim</span><span><i style="background:color-mix(in srgb,#2E9E6A 50%,#D0473B)"></i>dividida</span><span><i style="background:#D0473B"></i>bancada votou Não</span>` : Object.entries({ S: 'Sim', N: 'Não', A: 'Abstenção', O: 'Obstrução' }).map(([k, n]) => `<span><i style="background:${COR[k]}"></i>${n}</span>`).join('') + '<span><i style="background:var(--line-2)"></i>sem voto</span>';
      U().dicas(el.querySelector('#xmx'));
      el.querySelectorAll('.xmx-r').forEach(r => r.addEventListener('click', () => { location.hash = `votacoes/p:${casa}-${r.dataset.id}`; })); };
    el.querySelectorAll('#xmxS button').forEach(b => b.addEventListener('click', () => { el.querySelectorAll('#xmxS button').forEach(x => x.classList.toggle('on', x === b)); pinta(b.dataset.v); }));
    pinta('p');
  };

  /* ---------- Sessões e tramitação: grade da semana ---------- */
  V.legislativo = async el => {
    const G = await U().mon('agenda'); const ev = (G?.eventos || []).filter(e => !/cancelad/i.test(e.situacao || ''));
    if (!ev.length) { el.innerHTML = cartao('A semana no Congresso', '', vazio('Agenda ainda não coletada.')); return; }
    const cls = e => { const t = `${e.tipo} ${(e.orgaos || []).map(o => o.sigla).join(' ')}`; if (/PLEN/.test(t) && /deliberativ/i.test(t) && !/n[ãa]o deliberativ/i.test(t)) return 'pd'; if (/sess|solene|PLEN/i.test(t)) return 'ps'; if (/deliberativ/i.test(t)) return 'cd'; if (/audi[êe]ncia|semin|debate|mesa redonda/i.test(t)) return 'ap'; return 'ou'; };
    const NOMES = { pd: 'Plenário deliberativo', ps: 'Sessão solene ou não deliberativa', cd: 'Comissão deliberativa', ap: 'Audiência pública ou seminário', ou: 'Outras reuniões' };
    const dias = [...new Set(ev.map(e => diaBR(e.inicio)))].filter(d => d >= hojeBR()).sort().slice(0, 7);
    const casas = ['Câmara', 'Senado'];
    const grade = `<div class="xg" style="grid-template-columns:90px repeat(${dias.length},minmax(110px,1fr))"><div></div>${dias.map(d => `<div class="xg-d${d === hojeBR() ? ' hoje' : ''}">${fmtDia(d)}</div>`).join('')}
      ${casas.map(c => `<div class="xg-c">${c}</div>${dias.map(d => { const xs = ev.filter(e => e.casa === c && diaBR(e.inicio) === d).sort((a, b) => String(a.inicio).localeCompare(String(b.inicio)));
        return `<div class="xg-cel">${xs.map((e, i) => `<a${i >= 8 ? ' hidden' : ''} class="xg-b x-${cls(e)}" href="${U().esc(e.url || '#')}" target="_blank" rel="noopener" data-tip="<b>${U().esc(e.tipo)}</b> · ${horaBR(e.inicio)}<br>${U().esc((e.orgaos || []).map(o => o.nome || o.sigla).join(', '))}<br>${U().esc(String(e.descricao || '').slice(0, 160))}"><b>${horaBR(e.inicio)}</b> ${U().esc((e.orgaos || [])[0]?.sigla || e.tipo)}</a>`).join('') || '<span class="muted sm">—</span>'}${xs.length > 8 ? `<button type="button" class="xg-mais">+${xs.length - 8}</button>` : ''}</div>`; }).join('')}`).join('')}</div>`;
    el.innerHTML = cartao('A semana no Congresso', 'Câmara e Senado lado a lado, dia a dia. A cor de cada bloco indica o tipo de reunião; passe o mouse para ver o assunto.',
      `<div class="scroll">${grade}</div><div class="xlegenda">${Object.entries(NOMES).map(([k, n]) => `<span class="x-${k}"><i></i>${n}</span>`).join('')}</div>`, 'Fonte: agendas oficiais da Câmara e do Senado (dados abertos).');
    el.querySelectorAll('.xg-mais').forEach(b => b.addEventListener('click', () => { b.parentElement.querySelectorAll('a[hidden]').forEach(a => { a.hidden = false; }); b.remove(); }));
  };


  /* =================== Etapa 2: Análise =================== */
  const numBR = s => parseFloat(String(s).replace(/\./g, '').replace(',', '.'));
  async function edicaoDestaque(sub) { const idx = await dado('analises/indice.json'); const id = idx?.subsecoes?.[sub]?.destaque; return id ? dado(`analises/${sub}/${id}.json`) : null; }

  /* Série histórica: pobreza e desigualdade em linhas, com os governos ao fundo */
  V.historia = async el => {
    const T = window.DATA?.tabelas?.pobreza; if (!T) { el.innerHTML = ''; return; }
    const anos = T.header.slice(1).map(Number), linhas = T.rows.map(r => ({ nome: r[0], v: r.slice(1).map(numBR) }));
    const GOV = [['FHC', 1995, 2002.99, '#9AA3AE'], ['Lula 1 e 2', 2003, 2010.99, '#C8102E'], ['Dilma', 2011, 2016.4, '#E77F9A'], ['Temer', 2016.4, 2018.99, '#8E5BB5'], ['Bolsonaro', 2019, 2022.99, '#23409A'], ['Lula 3', 2023, 2026, '#C8102E']];
    const painel = (sel, titulo, unidade) => { const ls = linhas.filter(sel); const W = 520, H = 250, x = a => 40 + (a - 1995) / (2026 - 1995) * (W - 60), max = Math.max(...ls.flatMap(l => l.v)) * 1.1, y = v => 20 + (1 - v / max) * (H - 50);
      const COR = ['#D9632B', '#23409A', '#2F9C87'];
      const faixas = GOV.map(([n, a, b, c], i) => `<rect x="${x(a)}" y="20" width="${x(b) - x(a)}" height="${H - 50}" fill="${c}" opacity="${i % 2 ? .07 : .12}"/><text x="${(x(a) + x(b)) / 2}" y="${H - 16}" text-anchor="middle" class="xc-m">${n}</text>`).join('');
      const tic = [0, .25, .5, .75, 1].map(f => max / 1.1 * f).map(v => `<line x1="40" x2="${W - 20}" y1="${y(v)}" y2="${y(v)}" class="xc-grid"/><text x="34" y="${y(v) + 4}" text-anchor="end" class="xc-m">${Math.round(v)}</text>`).join('');
      const ser = ls.map((l, i) => `<polyline points="${anos.map((a, j) => `${x(a)},${y(l.v[j])}`).join(' ')}" fill="none" stroke="${COR[i]}" stroke-width="2.5"/>${anos.map((a, j) => `<circle cx="${x(a)}" cy="${y(l.v[j])}" r="4" fill="${COR[i]}" data-tip="<b>${U().esc(l.nome)}</b><br>${a}: ${String(T.rows.find(r => r[0] === l.nome)[j + 1])}"/>`).join('')}`).join('');
      return `<div><h4 class="xh4">${titulo}</h4><svg class="xline" viewBox="0 0 ${W} ${H}">${faixas}${tic}${anos.map(a => `<text x="${x(a)}" y="${H - 2}" text-anchor="middle" class="xc-m">${a}</text>`).join('')}${ser}</svg>
        <div class="xlegenda">${ls.map((l, i) => `<span><i style="background:${COR[i]}"></i>${U().esc(l.nome.replace(/\s*\(.*\)/, ''))} <small class="muted">${unidade}</small></span>`).join('')}</div></div>`; };
    el.innerHTML = cartao('Pobreza e desigualdade ao longo dos governos', 'Os mesmos números da tabela "Pobreza e desigualdade", em linhas. As faixas coloridas ao fundo marcam cada governo.',
      `<div class="grid g2">${painel(l => /%|Gini/.test(l.nome), 'Em proporção', '')}${painel(l => /milh/.test(l.nome), 'Em milhões de pessoas', '')}</div>`, 'Fonte: IPEA, conforme a Seção 2.2 do manual. Pontos marcam os anos com dado.');
  };

  /* Atores: Índice de Poder do manual × do mês */
  V.atores = async el => {
    const E = await edicaoDestaque('atores'); const b = E?.blocos?.find(x => x.id === 'ipe');
    if (!b) { el.innerHTML = cartao('Quem ganhou ou perdeu poder no mês', '', vazio('A análise do mês ainda não tem o Índice de Poder ajustado.')); return; }
    const L = b.linhas.map(l => ({ ...l, d: (l.ipeMes ?? l.ipe) - l.ipe })).sort((a, b2) => b2.d - a.d || b2.ipeMes - a.ipeMes);
    const W = 640, rh = 26, H = 30 + L.length * rh, x = v => 190 + v / 100 * (W - 230);
    const COR = { progressista: '#C8102E', conservadora: '#23409A', disputa: '#C98A12' };
    const corR = r => COR[Object.keys(COR).find(k => String(r).toLowerCase().startsWith(k.slice(0, 6)))] || '#9AA3AE';
    const g = L.map((l, i) => { const yy = 30 + i * rh, a = x(l.ipe), m = x(l.ipeMes ?? l.ipe), c = corR(l.rede);
      return `<g data-tip="<b>${U().esc(l.nome)}</b><br>IPE do manual: ${l.ipe}<br>IPE do mês: ${l.ipeMes ?? l.ipe} (${l.d > 0 ? '+' : ''}${l.d})<br>Menções no mês: ${l.mencoes ?? 0}"><text x="180" y="${yy + 4}" text-anchor="end" class="xs-t">${U().esc(l.nome)}</text>
        <line x1="${a}" x2="${m}" y1="${yy}" y2="${yy}" stroke="${l.d >= 0 ? '#1E9A4B' : '#B4232A'}" stroke-width="4" stroke-linecap="round" opacity=".55"/><circle cx="${a}" cy="${yy}" r="5" fill="var(--card)" stroke="${c}" stroke-width="2"/><circle cx="${m}" cy="${yy}" r="6" fill="${c}"/>
        <text x="${Math.max(a, m) + 12}" y="${yy + 4}" class="xs-t"><tspan class="${l.d > 0 ? 'ok' : l.d < 0 ? 'no' : 'muted'}">${l.d > 0 ? '+' : ''}${l.d}</tspan></text></g>`; }).join('');
    el.innerHTML = cartao(`Quem ganhou ou perdeu poder em ${U().esc(E.titulo?.replace(/^.*?·\s*/, '') || 'no mês')}`, 'Para cada ator, o círculo vazado é o Índice de Poder Estratégico do manual e o cheio, o índice ajustado pela visibilidade no mês. Verde: ganhou; vermelho: perdeu.',
      `<div class="scroll"><svg class="xdb" viewBox="0 0 ${W} ${H}">${[0, 25, 50, 75, 100].map(v => `<line x1="${x(v)}" x2="${x(v)}" y1="14" y2="${H}" class="xc-grid"/><text x="${x(v)}" y="10" text-anchor="middle" class="xc-m">${v}</text>`).join('')}${g}</svg></div>
       <div class="xlegenda"><span><i style="background:#C8102E"></i>rede progressista</span><span><i style="background:#23409A"></i>rede conservadora</span><span><i style="background:#C98A12"></i>em disputa</span><span class="muted">· ○ manual  ● mês</span></div>`,
      `Fonte: análise mensal de Atores (${U().esc(E.periodo?.rotulo || E.id || '')}), com os dados da tabela "Índice de Poder Estratégico ajustado pelo mês".`);
  };

  /* Conjuntura e foresight: distância de cada sinal até o limiar */
  V.foresight = async el => {
    const Vt = await U().mon('votacoes');
    const vs = (Vt?.votacoes || []).filter(v => v.casa === 'c' && (v.gov === 'S' || v.gov === 'N') && v.resultado);
    const real = vs.length ? Math.round(vs.filter(v => (v.resultado === 'Aprovado' ? 'S' : 'N') === v.gov).length / vs.length * 100) : null;
    const S = [
      { id: 'brent', nome: 'Brent', un: 'US$', min: 60, max: 160, lim: 120, ruim: 'acima', txt: 'choque de energia acima de US$ 120' },
      { id: 'apr', nome: 'Aprovação do governo', un: '%', min: 15, max: 65, lim: 30, ruim: 'abaixo', txt: 'crise de aprovação abaixo de 30%' },
      { id: 'vit', nome: 'Vitória em votações nominais', un: '%', min: 40, max: 100, lim: 70, ruim: 'abaixo', txt: 'coalizão em risco abaixo de 70%', real },
      { id: 'inf', nome: 'Inflação de alimentos (12 meses)', un: '%', min: 0, max: 15, lim: 8, ruim: 'acima', txt: 'alerta acima de 8%' } ];
    const pinta = () => {
      el.querySelector('#xgg').innerHTML = S.map(s => { const inp = document.getElementById(s.id); const v = inp ? Number(inp.value) : s.real ?? s.min; const p = q => (q - s.min) / (s.max - s.min) * 100;
        const zona = s.ruim === 'acima' ? `left:${p(s.lim)}%;right:0` : `left:0;width:${p(s.lim)}%`;
        const dist = s.ruim === 'acima' ? s.lim - v : v - s.lim, alerta = dist <= 0, perto = !alerta && dist <= (s.max - s.min) * .1;
        return `<div class="xgg"><div class="xgg-t"><b>${s.nome}</b><span class="${alerta ? 'no' : perto ? 'xwarn' : 'ok'}">${alerta ? 'limiar ultrapassado' : `faltam ${String(Math.round(Math.abs(dist) * 10) / 10).replace('.', ',')} ${s.un === 'US$' ? 'dólares' : 'pontos'} para o limiar`}</span></div>
          <div class="xgg-b"><span class="xgg-z" style="${zona}"></span><span class="xgg-l" style="left:${p(s.lim)}%"></span><span class="xgg-v${alerta ? ' al' : ''}" style="left:${Math.min(100, Math.max(0, p(v)))}%" title="${v}"></span>${s.real != null ? `<span class="xgg-r" style="left:${p(s.real)}%" title="real: ${s.real}%"></span>` : ''}</div>
          <div class="xgg-e"><span>${s.min}</span><span>${s.txt}</span><span>${s.max}</span></div>${s.real != null ? `<small class="muted">◆ valor real medido pelo SIEC na Câmara desde 26/10/2026: <b>${s.real}%</b> (${vs.length} votações com orientação do governo)</small>` : ''}</div>`; }).join(''); };
    el.innerHTML = cartao('Quão perto do limiar está cada sinal de alerta', 'O ponto mostra o valor informado no Monitor de sinais acima; a faixa vermelha é a zona de alerta da Seção 6.4. Mexa nos controles do monitor e as barras acompanham.', `<div id="xgg" class="xgg-l0"></div>`, 'Limiares da Seção 6.4 do manual; vitória real calculada a partir das votações nominais da Câmara.');
    pinta(); S.forEach(s => document.getElementById(s.id)?.addEventListener('input', pinta));
  };

  /* Geopolítica: países mais citados (mosaico do mundo) */
  const PAISES = { EUA: [1, 1, 'Estados Unidos', /\b(EUA|Estados Unidos|americano|norte-americano|Washington|Casa Branca|Trump)\b/i], CAN: [1, 0, 'Canadá', /\bCanad[áa]\b/i], MEX: [0, 2, 'México', /\bM[ée]xico\b/i], CUB: [2, 2, 'Cuba', /\bCuba\b/i], VEN: [2, 3, 'Venezuela', /\bVenezuela|venezuelan/i], COL: [1, 3, 'Colômbia', /\bCol[ôo]mbia/i], PER: [1, 4, 'Peru', /\bPeru\b/i], BRA: [2, 4, 'Brasil', null], BOL: [1, 5, 'Bolívia', /\bBol[íi]via/i], PRY: [2, 5, 'Paraguai', /\bParaguai/i], CHL: [0, 6, 'Chile', /\bChile\b|chilen/i], ARG: [1, 6, 'Argentina', /\bArgentin|\bMilei\b/i], URY: [2, 6, 'Uruguai', /\bUruguai|Montevid[ée]u/i],
    GBR: [5, 0, 'Reino Unido', /\bReino Unido|Londres|brit[âa]nic/i], NOR: [6, 0, 'Noruega', /\bNoruega/i], FRA: [5, 1, 'França', /\bFran[çc]a\b|franc[êe]s|Macron/i], DEU: [6, 1, 'Alemanha', /\bAlemanha|alem[ãa]/i], RUS: [8, 0, 'Rússia', /\bR[úu]ssia|russo|Putin|Moscou/i], PRT: [4, 2, 'Portugal', /\bPortugal|portugu[êe]s(?! brasileiro)/i], ESP: [5, 2, 'Espanha', /\bEspanha|espanhol/i], ITA: [6, 2, 'Itália', /\bIt[áa]lia|italian|Vaticano|papa\b/i], UKR: [7, 1, 'Ucrânia', /\bUcr[âa]nia|Zelensk/i], TUR: [7, 2, 'Turquia', /\bTurquia/i],
    MAR: [5, 3, 'Marrocos', /\bMarrocos/i], EGY: [6, 3, 'Egito', /\bEgito/i], ISR: [7, 3, 'Israel', /\bIsrael|israelense|Netanyahu/i], PSE: [7, 4, 'Palestina', /\bPalestin|\bGaza\b/i], IRN: [8, 3, 'Irã', /\bIr[ãa]\b|iranian/i], SAU: [8, 4, 'Arábia Saudita', /\bAr[áa]bia Saudita|saudit/i], ARE: [9, 4, 'Emirados Árabes', /\bEmirados/i],
    NGA: [5, 5, 'Nigéria', /\bNig[ée]ria/i], AGO: [6, 6, 'Angola', /\bAngola/i], MOZ: [7, 6, 'Moçambique', /\bMo[çc]ambique/i], ZAF: [6, 7, 'África do Sul', /\b[ÁA]frica do Sul|sul-african/i], ETH: [7, 5, 'Etiópia', /\bEti[óo]pia/i],
    CHN: [10, 2, 'China', /\bChin[ae]s?\b|chin[êe]s|Pequim|Xi Jinping/i], JPN: [12, 2, 'Japão', /\bJap[ãa]o|japon[êe]s/i], KOR: [11, 2, 'Coreia do Sul', /\bCoreia/i], IND: [9, 3, 'Índia', /\b[ÍI]ndia\b|indian[oa]|Modi\b/i], VNM: [11, 3, 'Vietnã', /\bVietn[ãa]/i], PHL: [12, 3, 'Filipinas', /\bFilipinas/i], IDN: [11, 4, 'Indonésia', /\bIndon[ée]sia/i], MYS: [10, 4, 'Malásia', /\bMal[áa]sia/i], SGP: [10, 5, 'Singapura', /\bSingapura/i], AUS: [12, 6, 'Austrália', /\bAustr[áa]lia/i] };
  V.geopolitica = async el => {
    const [F, A] = await Promise.all([U().mon('falas'), U().mon('atos')]); const desde = Date.now() - 60 * 864e5;
    const textos = [...(F?.itens || []).filter(x => new Date(x.data).getTime() >= desde).map(x => ({ t: `${x.titulo} ${x.resumo || ''}`, x })), ...(A?.itens || []).filter(x => new Date(x.data + 'T12:00:00Z').getTime() >= desde).map(x => ({ t: `${x.titulo} ${x.ementa || ''}`, x }))];
    const cont = {}, ex = {}; textos.forEach(({ t, x }) => Object.entries(PAISES).forEach(([k, [, , , re]]) => { if (re && re.test(t)) { cont[k] = (cont[k] || 0) + 1; (ex[k] ||= []).push(x.titulo); } }));
    const max = Math.max(1, ...Object.values(cont)), L = 46;
    const tiles = Object.entries(PAISES).map(([k, [c, r, nome]]) => { const n = cont[k] || 0, xx = c * (L + 4), yy = r * (L + 4), br = k === 'BRA';
      return `<g data-tip="<b>${nome}</b>${br ? '' : `: ${n} menção(ões)${(ex[k] || []).slice(0, 3).map(t => '<br>· ' + U().esc(String(t).slice(0, 70))).join('')}`}"><rect x="${xx}" y="${yy}" width="${L}" height="${L}" rx="8" fill="${br ? '#1E9A4B' : n ? `rgba(35,64,154,${(.2 + .8 * n / max).toFixed(2)})` : 'var(--line-2)'}"/><text x="${xx + L / 2}" y="${yy + 20}" text-anchor="middle" class="xm-uf${n || br ? ' on' : ''}">${k}</text><text x="${xx + L / 2}" y="${yy + 36}" text-anchor="middle" class="xm-n${n ? ' on' : ''}">${br ? '★' : n || ''}</text></g>`; }).join('');
    const rank = Object.entries(cont).sort((a, b) => b[1] - a[1]).slice(0, 8);
    el.innerHTML = cartao('Com quem o Brasil está conversando', 'Países citados nas falas do governo e nos atos dos últimos 60 dias. Cada peça é um país, na posição aproximada do mapa; quanto mais escuro, mais menções.',
      `<div class="xm-grid xm-mundo"><div class="scroll"><svg class="xmosaico" viewBox="0 0 ${13 * (L + 4)} ${8 * (L + 4)}" style="min-width:520px">${tiles}</svg></div>
       <div><h4 class="xh4">Mais citados</h4>${rank.length ? `<ol class="xrank">${rank.map(([k, n]) => `<li><b title="${PAISES[k][2]}">${k}</b><span class="xbar"><i style="width:${n / max * 100}%;background:#23409A"></i></span><span>${n}</span></li>`).join('')}</ol>` : vazio('Nenhum país citado no período.')}<p class="muted sm">Contagem por texto (título e resumo), sem distinguir o tom da menção.</p></div></div>`,
      'Fontes: monitores de discursos e eventos e de atos normativos.');
  };

  /* Estado, plataformas e método: as quatro gramáticas */
  V.teoria = async el => {
    let T = null; const busca = o => { if (T || !o || typeof o !== 'object') return; if (Array.isArray(o.header) && o.header[0] === 'Gramática') { T = o; return; } Object.values(o).forEach(busca); }; busca(window.MANUAL);
    if (!T) { el.innerHTML = ''; return; }
    const [F, A] = await Promise.all([U().mon('falas'), U().mon('atos')]); const desde = Date.now() - 30 * 864e5;
    const textos = [...(F?.itens || []).filter(x => new Date(x.data).getTime() >= desde).map(x => `${x.titulo} ${x.resumo || ''}`), ...(A?.itens || []).filter(x => new Date(x.data + 'T12:00:00Z').getTime() >= desde).map(x => `${x.titulo} ${x.ementa || ''}`)];
    const RE = { Clientelismo: /emenda|orçamento secreto|prefeit|indicaç/i, Corporativismo: /sindica|servidor|carreira|categoria|greve|corpora/i, 'Insulamento burocrático': /Banco Central|Receita Federal|Itamaraty|Embrapa|Fiocruz|BNDES|autonomia|ag[êe]ncia reguladora/i, 'Universalismo de procedimentos': /Cadastro Único|Bolsa Família|\bSUS\b|\bPix\b|gov\.br|Pé-de-Meia|benefício|direito/i };
    const POS = { Clientelismo: [0, 0], Corporativismo: [0, 1], 'Insulamento burocrático': [1, 0], 'Universalismo de procedimentos': [1, 1] };
    const n = Object.fromEntries(Object.entries(RE).map(([k, re]) => [k, textos.filter(t => re.test(t)).length])), max = Math.max(1, ...Object.values(n));
    const cel = r => { const [nome, logica, expr, risco, estr] = r; const k = n[nome] ?? 0, op = .06 + .3 * k / max;
      return `<div class="xq-c" style="grid-column:${POS[nome][1] + 1};grid-row:${POS[nome][0] + 1};--op:${op.toFixed(2)}"><div class="xq-h"><b>${U().esc(nome)}</b><span class="pill">${k} menção(ões) no mês</span></div><p class="sm"><b>Lógica:</b> ${U().esc(logica)}</p><p class="sm"><b>Risco:</b> ${U().esc(risco)}</p><p class="sm muted"><b>Estratégia:</b> ${U().esc(estr)}</p></div>`; };
    el.innerHTML = cartao('As quatro gramáticas do Estado brasileiro', 'As quatro gramáticas da Seção 3.8 lado a lado: as duas de cima operam por troca e negociação política; as duas de baixo, por técnica e por regras impessoais. Quanto mais forte a cor, mais o tema apareceu nas falas e atos dos últimos 30 dias.',
      `<div class="xq">${T.rows.filter(r => POS[r[0]]).map(cel).join('')}</div>`,
      'Fonte: quadro da Seção 3.8 do manual; contagem por termos-chave nos monitores de discursos e de atos.');
  };


  /* =================== Etapa 3: Estratégia e Resultado de 2026 =================== */
  const primeiroNum = s => { const t = String(s || '').replace(/\([^)]*\)/g, '').replace(/\./g, ''); if (/^\s*(a medir|a mapear|série|—|-\s*$)/i.test(t)) return null; const m = t.match(/[−-]?\d+(,\d+)?/); if (!m) return null; const v = parseFloat(m[0].replace('−', '-').replace(',', '.')); return v >= 1990 && v <= 2035 && !/%/.test(t) ? null : v; };
  const curto = (s, n = 60) => { s = String(s || '').split(/[;:]/)[0]; return s.length > n ? s.slice(0, n - 1) + '…' : s; };

  /* Políticas: cronograma 2027–2030 */
  V.politicas = async el => {
    const T = window.DATA?.tabelas?.agenda; if (!T) { el.innerHTML = ''; return; }
    const anos = [2027, 2028, 2029, 2030];
    const linhas = T.rows.map(r => `<div class="xgt-e">${U().esc(r[0])}</div>
      <div class="xgt-b xgt-ent" style="grid-column:2 / span 2" data-tip="<b>${U().esc(r[0])} · entregas 2027–2028</b><br>${U().esc(r[2])}">${icon('clipboard')}<span>${U().esc(curto(r[2], 70))}</span></div>
      <div class="xgt-b xgt-meta" style="grid-column:4 / span 2" data-tip="<b>${U().esc(r[0])} · meta para 2030</b><br>${U().esc(r[3])}<br><i>Público decisivo:</i> ${U().esc(r[4])}">${icon('target')}<span>${U().esc(curto(r[3], 70))}</span></div>`).join('');
    el.innerHTML = cartao('Cronograma 2027–2030', 'O que cada eixo da agenda deve entregar no primeiro biênio e a meta para o fim do mandato. Passe o mouse para ler o texto completo.',
      `<div class="scroll"><div class="xgt"><div></div>${anos.map(a => `<div class="xgt-a">${a}</div>`).join('')}${linhas}</div></div>
       <div class="xlegenda"><span><i style="background:#2F9C87"></i>entregas 2027–2028</span><span><i style="background:#23409A"></i>meta para 2030</span></div>`, 'Fonte: quadro "Agenda de políticas públicas (síntese)" do manual.');
  };

  /* Metas e riscos: barras de meta e mapa de calor dos riscos */
  V.metas = async el => {
    const D = window.DATA?.tabelas; if (!D) { el.innerHTML = ''; return; }
    const Vt = await U().mon('votacoes'); const vs = (Vt?.votacoes || []).filter(v => v.casa === 'c' && (v.gov === 'S' || v.gov === 'N') && v.resultado);
    const agora = { 'Taxa de vitória': vs.length ? Math.round(vs.filter(v => (v.resultado === 'Aprovado' ? 'S' : 'N') === v.gov).length / vs.length * 100) : null };
    const barras = D.indicadores.rows.map(r => { const b = primeiroNum(r[1]), m28 = primeiroNum(r[2]), m30 = primeiroNum(r[3]); const now = Object.entries(agora).find(([k]) => r[0].startsWith(k))?.[1] ?? null;
      const vals = [b, m28, m30, now].filter(v => v !== null); if (vals.length < 2) return `<div class="xbl"><div class="xbl-t"><b>${U().esc(r[0])}</b><small class="muted">${U().esc(r[1])} · 2028: ${U().esc(r[2])} · 2030: ${U().esc(r[3])}</small></div><div class="xbl-s muted sm">sem valores numéricos suficientes para o gráfico</div></div>`;
      const mn = Math.min(...vals), mx = Math.max(...vals), pad = (mx - mn || Math.abs(mx) || 1) * .1, lo = mn >= 0 ? Math.max(0, mn - pad) : mn - pad, hi = mx + pad, p = v => (v - lo) / (hi - lo) * 100;
      const alvo = m30 ?? m28;
      return `<div class="xbl"><div class="xbl-t"><b>${U().esc(r[0])}</b><small class="muted">linha de base: ${U().esc(r[1])}</small></div>
        <div class="xbl-b">${b !== null && alvo !== null ? `<span class="xbl-f" style="left:${Math.min(p(b), p(alvo))}%;width:${Math.abs(p(alvo) - p(b))}%"></span>` : ''}
          ${b !== null ? `<span class="xbl-m xbl-base" style="left:${p(b)}%" data-tip="Linha de base: ${U().esc(r[1])}"></span>` : ''}${m28 !== null ? `<span class="xbl-m xbl-28" style="left:${p(m28)}%" data-tip="Meta 2028: ${U().esc(r[2])}"><em>2028</em></span>` : ''}${m30 !== null ? `<span class="xbl-m xbl-30" style="left:${p(m30)}%" data-tip="Meta 2030: ${U().esc(r[3])}"><em>2030</em></span>` : ''}${now !== null ? `<span class="xbl-now" style="left:${p(now)}%" data-tip="Agora (medido pelo SIEC): ${now}"></span>` : ''}</div></div>`; }).join('');
    const NIV = ['Baixa', 'Média', 'Alta'], IMP = ['Baixo', 'Médio', 'Alto'], nv = s => NIV.findIndex(n => norm(s).startsWith(norm(n).slice(0, 3))), ni = s => IMP.findIndex(n => norm(s).startsWith(norm(n).slice(0, 3)));
    const R = D.riscos.rows.map((r, i) => ({ i: i + 1, r, p: nv(r[1]), im: ni(r[2]) }));
    const cel = (p, im) => { const xs = R.filter(x => x.p === p && x.im === im), sev = p + im;
      return `<div class="xrk-c sev${sev}">${xs.map(x => `<span class="xrk-n" data-tip="<b>${x.i}. ${U().esc(x.r[0])}</b><br>Probabilidade ${U().esc(x.r[1])} · impacto ${U().esc(x.r[2])}<br><i>Mitigação:</i> ${U().esc(x.r[3])}">${x.i}</span>`).join('')}</div>`; };
    const mapa = `<div class="xrk"><div class="xrk-y">probabilidade</div>${[2, 1, 0].map(p => `<div class="xrk-l">${NIV[p]}</div>${[0, 1, 2].map(im => cel(p, im)).join('')}`).join('')}<div></div><div></div>${IMP.map(n => `<div class="xrk-l c">${n}</div>`).join('')}<div></div><div></div><div class="xrk-x">impacto</div></div>`;
    el.innerHTML = cartao('Distância até as metas', 'Para cada indicador, a faixa vai da linha de base até a meta; os marcadores mostram as metas de 2028 e 2030 e, quando o SIEC já mede, o valor atual (losango).',
      `<div class="xbl-l">${barras}</div><div class="xlegenda"><span><i style="background:#9AA3AE"></i>linha de base</span><span><i style="background:#2F9C87"></i>meta 2028</span><span><i style="background:#23409A"></i>meta 2030</span><span><i style="background:#D9632B;transform:rotate(45deg)"></i>agora</span></div>`, 'Fonte: quadro de indicadores das Seções 11.5 e 11.6; valor atual da taxa de vitória a partir das votações nominais da Câmara.') +
      cartao('Mapa de calor dos riscos', 'Cada número é um risco da matriz do manual, posicionado pela probabilidade e pelo impacto. Quanto mais para o canto superior direito, mais urgente. Passe o mouse para ver a mitigação.',
      `<div class="xrk-w">${mapa}<ol class="xrk-lista">${R.map(x => `<li><b>${x.i}.</b> ${U().esc(x.r[0])}</li>`).join('')}</ol></div>`, 'Fonte: matriz de riscos do manual (Seção 11.6).');
  };
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  /* CTIS e PICAPS: matriz de calor eixo × capacidade */
  V.ctis = async el => {
    const C = window.DATA?.ctis; if (!C?.matriz) { el.innerHTML = ''; return; }
    const NV = ['sem contribuição direta', 'contribuição pontual', 'contribuição relevante', 'contribuição central'];
    const top = C.eixos.map((e, i) => [e, C.matriz[i].reduce((a, b) => a + b, 0)]).sort((a, b) => b[1] - a[1]).slice(0, 3);
    el.innerHTML = cartao('Onde o CTIS e a PICAPS mais contribuem', 'Cada linha é um eixo do plano e cada coluna, uma capacidade. Quanto mais escuro, maior a contribuição.',
      `<div class="scroll"><table class="xhm"><thead><tr><th></th>${C.capacidades.map(c => `<th><span>${U().esc(c)}</span></th>`).join('')}<th>total</th></tr></thead><tbody>${C.eixos.map((e, i) => `<tr><th>${U().esc(e)}</th>${C.matriz[i].map((v, j) => `<td class="hm${v}" data-tip="<b>${U().esc(e)}</b> × ${U().esc(C.capacidades[j])}<br>${NV[v]}">${v || ''}</td>`).join('')}<td class="xhm-t">${C.matriz[i].reduce((a, b) => a + b, 0)}</td></tr>`).join('')}</tbody></table></div>
       <div class="xlegenda">${NV.map((n, v) => `<span><i class="hm${v}"></i>${n}</span>`).join('')}</div><p class="sm"><b>Eixos com maior contribuição somada:</b> ${top.map(([e, s]) => `${U().esc(e)} (${s})`).join(', ')}.</p>`, 'Fonte: Anexo A do manual (contribuições por eixo do plano).');
  };

  /* Mapa 2026: mosaico com o mesmo tamanho para todos os estados */
  V.mapa = async el => {
    const E = window.DATA?.estados; if (!E) { el.innerHTML = ''; return; }
    const by = Object.fromEntries(E.map(s => [s.uf, s]));
    const mix = (a, b, t) => { const h = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)); const A = h(a), B = h(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
    const cor = uf => { const s = by[uf]; if (!s) return 'var(--line-2)'; const v = s.lula2t, t = Math.min(Math.abs(v - 50) / 25, 1); return v >= 50 ? mix('#BFE5CC', '#007A2E', t) : mix('#C9D3E8', '#001F5E', t); };
    const svg = mosaico(uf => by[uf]?.lula2t ?? null, { cor: (v, uf) => cor(uf), texto: v => v == null ? '' : String(Math.round(v)) + '%', tip: (uf, v) => { const s = by[uf]; return s ? `<b>${U().esc(s.nome)}</b><br>Lula ${String(s.lula2t).replace('.', ',')}% · Flávio ${String(s.flavio2t).replace('.', ',')}%<br>Governador: ${U().esc(s.governador || '—')} (${U().esc(s.partidoGov || '')})` : uf; }, lado: 56 });
    const venc = E.filter(s => s.lula2t >= 50).length;
    el.innerHTML = cartao('O 2º turno com todos os estados do mesmo tamanho', 'No mapa geográfico, estados grandes e pouco populosos parecem pesar mais. Aqui cada estado ocupa o mesmo espaço; verde, vitória de Lula; azul, de Flávio. Quanto mais escuro, maior a margem.',
      `<div class="xm-grid"><div class="xm-branco">${svg}</div><div><p class="xbig"><b>${venc}</b> de ${E.length} unidades da Federação com Lula à frente no 2º turno</p>
       <div class="xlegenda"><span><i style="background:#001F5E"></i>Flávio por larga margem</span><span><i style="background:#C9D3E8"></i>Flávio por pouco</span><span><i style="background:#BFE5CC"></i>Lula por pouco</span><span><i style="background:#007A2E"></i>Lula por larga margem</span></div></div></div>`, 'Fonte: TSE, resultado do 2º turno de 2026 (Seção 3.3).');
    el.querySelectorAll('.xm-branco g[data-uf]').forEach(g => { const s = by[g.dataset.uf]; const claro = s && Math.abs(s.lula2t - 50) < 11; g.querySelectorAll('text').forEach(t => { t.classList.add('on'); if (claro) t.style.fill = '#1F2635'; }); });
  };

  /* Perfil do voto: de cada 10 eleitores do segmento */
  V.perfil = async el => {
    const S = window.DATA?.segmentos; if (!S?.grupos) { el.innerHTML = ''; return; }
    const pessoa = (c, k) => `<svg viewBox="0 0 12 22" class="xpp" style="color:${c}" aria-hidden="true"><circle cx="6" cy="4" r="3.4" fill="currentColor"/><path d="M1.5 21V12a4.5 4.5 0 0 1 9 0v9z" fill="currentColor"/></svg>`;
    const linha = ([nome, l, f]) => { const n = Math.round(l / 10); return `<div class="xpl" data-tip="<b>${U().esc(nome)}</b><br>Lula ${l}% · Flávio ${f}%"><span class="xpl-n">${U().esc(nome)}</span><span class="xpl-p">${Array.from({ length: 10 }, (_, i) => pessoa(i < n ? '#C8102E' : '#23409A')).join('')}</span><span class="xpl-v"><b>${n}</b> de 10</span></div>`; };
    el.innerHTML = cartao('De cada 10 eleitores, quantos votaram em Lula', 'Cada boneco representa um em cada dez eleitores do segmento (votos válidos, arredondados): vermelho, Lula; azul, Flávio.',
      `<div class="xpg">${S.grupos.map(g => `<div><h4 class="xh4">${U().esc(g.grupo)}</h4>${g.itens.map(linha).join('')}</div>`).join('')}</div>`, `Fonte: ${U().esc(S.fonte || 'Datafolha')}.`);
  };

  /* ---------- montagem: bloco "Mais visualizações" no fim da tela ---------- */
  let ultimo = '';
  async function montar(v, arg) {
    const app = document.getElementById('app'); if (!V[v] || !app) return;
    if (v === 'votacoes' && String(arg || '').includes(':')) return;
    if (['mapa', 'perfil'].includes(v) && arg) return;
    const chave = `${v}/${arg || ''}`; ultimo = chave;
    const sec = document.createElement('section'); sec.className = 'extras'; sec.dataset.v = chave; sec.setAttribute('aria-label', 'Mais visualizações');
    sec.innerHTML = `<h2 class="x-tit">${icon('chart')}Mais visualizações</h2><div class="x-corpo"><p class="muted sm">Carregando…</p></div>`;
    app.append(sec);
    try { await V[v](sec.querySelector('.x-corpo'), arg); U().dicas(sec); } catch (e) { sec.querySelector('.x-corpo').innerHTML = vazio('Não foi possível montar esta visualização agora.'); console.warn(e); }
  }
  // se a tela for redesenhada por inteiro (atualização automática), o bloco volta ao fim
  let pend = null;
  const obs = new MutationObserver(() => { clearTimeout(pend); pend = setTimeout(() => { const app = document.getElementById('app'); const [v, arg] = (location.hash.slice(1) || 'inicio').split('/'); if (!V[v] || (['mapa', 'perfil'].includes(v) && arg)) return; const s = app.querySelector(':scope > section.extras');
    if (!s) montar(v, arg); else if (s !== app.lastElementChild) app.append(s); }, 400); });
  window.SIEC_EXTRAS = (v, arg) => { const app = document.getElementById('app'); obs.observe(app, { childList: true }); setTimeout(() => { if (!app.querySelector(':scope > section.extras')) montar(v, arg); }, 0); };
})();
