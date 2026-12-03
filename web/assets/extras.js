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
      return `<g data-tip="${U().esc(tip(uf, v))}"><rect x="${x}" y="${y}" width="${lado}" height="${lado}" rx="9" fill="${cor(v, uf)}"/><text x="${x + lado / 2}" y="${y + 21}" text-anchor="middle" class="xm-uf${v ? ' on' : ''}">${uf}</text><text x="${x + lado / 2}" y="${y + 38}" text-anchor="middle" class="xm-n${v ? ' on' : ''}">${texto(v, uf)}</text></g>`; }).join('');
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

  /* ---------- montagem: bloco "Mais visualizações" no fim da tela ---------- */
  let ultimo = '';
  async function montar(v, arg) {
    const app = document.getElementById('app'); if (!V[v] || !app) return;
    if (v === 'votacoes' && String(arg || '').includes(':')) return;
    const chave = `${v}/${arg || ''}`; ultimo = chave;
    const sec = document.createElement('section'); sec.className = 'extras'; sec.dataset.v = chave; sec.setAttribute('aria-label', 'Mais visualizações');
    sec.innerHTML = `<h2 class="x-tit">${icon('chart')}Mais visualizações</h2><div class="x-corpo"><p class="muted sm">Carregando…</p></div>`;
    app.append(sec);
    try { await V[v](sec.querySelector('.x-corpo'), arg); U().dicas(sec); } catch (e) { sec.querySelector('.x-corpo').innerHTML = vazio('Não foi possível montar esta visualização agora.'); console.warn(e); }
  }
  // se a tela for redesenhada por inteiro (atualização automática), o bloco volta ao fim
  let pend = null;
  const obs = new MutationObserver(() => { clearTimeout(pend); pend = setTimeout(() => { const app = document.getElementById('app'); const [v, arg] = (location.hash.slice(1) || 'inicio').split('/'); if (!V[v]) return; const s = app.querySelector(':scope > section.extras');
    if (!s) montar(v, arg); else if (s !== app.lastElementChild) app.append(s); }, 400); });
  window.SIEC_EXTRAS = (v, arg) => { const app = document.getElementById('app'); obs.observe(app, { childList: true }); setTimeout(() => { if (!app.querySelector(':scope > section.extras')) montar(v, arg); }, 0); };
})();
