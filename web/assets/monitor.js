/* SIEC · monitores em tempo real do Poder Executivo e do Congresso, e plenários cadeira a cadeira.
   Os dados vêm de monitor/*.json: no contêiner, o servidor coleta continuamente; no GitHub Pages,
   uma coleta agendada republica os arquivos a cada 30 minutos. */
(function () {
  'use strict';
  const D = window.DATA;
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const icon = (n, cls = 'i') => `<svg class="${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const nf = v => Number(v || 0).toLocaleString('pt-BR');
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const dt = (iso, hora = true) => { if (!iso) return '—'; const d = new Date(iso.length === 10 ? iso + 'T12:00:00' : iso); return isNaN(d) ? esc(iso) : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: hora ? undefined : 'numeric' }) + (hora && iso.length > 10 ? ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : ''); };
  const ago = iso => { if (!iso) return 'ainda não coletado'; const m = Math.round((Date.now() - new Date(iso)) / 60000); return m < 1 ? 'agora há pouco' : m < 60 ? `há ${m} min` : m < 1440 ? `há ${Math.round(m / 60)} h` : `há ${Math.round(m / 1440)} dias`; };
  const diaISO = (k = 0) => { const d = new Date(Date.now() - 3 * 3600e3 + k * 864e5); return d.toISOString().slice(0, 10); };
  const diaLongo = d => { const t = new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }); return t.charAt(0).toUpperCase() + t.slice(1); };
  // migrações automáticas por fusão ou incorporação de partidos (não são decisões individuais)
  const FUSAO = { PSC: ['PODE'], PATRIOTA: ['PRD'], PTB: ['PRD'], PROS: ['SOLIDARIEDADE'] };
  const porFusao = t => (FUSAO[chave(t.de)] || []).includes(chave(t.para));
  const linkExt = (url, txt) => url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${txt}</a>` : txt;
  const corta = (s, n) => { s = String(s || ''); return s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s; };

  /* ---------- dica flutuante ---------- */
  const tip = () => document.getElementById('tip');
  function dicas(root) {
    root.querySelectorAll('[data-tip]').forEach(n => {
      n.addEventListener('mousemove', e => { const t = tip(); t.innerHTML = n.getAttribute('data-tip'); t.style.opacity = 1; t.style.left = Math.min(e.clientX + 14, innerWidth - 270) + 'px'; t.style.top = (e.clientY + 14) + 'px'; });
      n.addEventListener('mouseleave', () => { tip().style.opacity = 0; });
    });
  }

  /* ---------- temas do modelo (os mesmos de server/monitor/modelo.js) ---------- */
  const TEMAS = { seguranca: ['Segurança pública', '10.1'], custo: ['Custo de vida e energia', '10.2'], trabalho: ['Trabalho e renda', '10.3'], saude: ['Saúde e cuidado', '10.4'], desenvolvimento: ['Desenvolvimento e indústria', '10.5'], digital: ['Soberania digital', '10.6'], integridade: ['Integridade do Estado', '10.7'], fiscal: ['Fiscal e tributos'], social: ['Proteção social'], educacao: ['Educação'], ambiente: ['Clima e ambiente'], agro: ['Agro e reforma agrária'], externa: ['Política externa'], institucional: ['Relação entre Poderes'] };
  const tchip = id => { const t = TEMAS[id]; if (!t) return ''; return t[1] ? `<a class="tchip pri" href="#politicas/s${t[1].replace('.', '-')}" title="Política ${t[1]} do manual">${esc(t[0])}<b>${t[1]}</b></a>` : `<span class="tchip">${esc(t[0])}</span>`; };
  const temasDe = x => (x.analise?.temas || x.temas || []).slice(0, 3).map(tchip).join('');
  const opcoesTema = () => `<option value="">Todos os temas</option>` + Object.entries(TEMAS).map(([k, [n, p]]) => `<option value="${k}">${esc(n)}${p ? ' · ' + p : ''}</option>`).join('');

  /* ---------- dados ---------- */
  const memo = {}; let servidor = null;
  async function mon(nome, novo = false) {
    if (!novo && memo[nome] && Date.now() - memo[nome].t < 30e3) return memo[nome].d;
    try { const r = await fetch(`monitor/${nome}.json`, { cache: 'no-cache' }); if (!r.ok) throw 0; const d = await r.json(); memo[nome] = { t: Date.now(), d }; return d; }
    catch { return memo[nome]?.d || null; }
  }
  async function modoServidor() {
    if (servidor !== null) return servidor;
    try { const r = await fetch('api/monitor/status', { cache: 'no-store' }); servidor = r.ok && (await r.json()).ativo === true; } catch { servidor = false; }
    return servidor;
  }
  // reatualiza a vista enquanto ela estiver aberta
  let vigia = null;
  function vigiar(nome, fn, ms = 60e3) { clearInterval(vigia); vigia = setInterval(() => { if (!location.hash.startsWith('#' + nome)) { clearInterval(vigia); return; } fn(); }, ms); }

  async function barraStatus(el, tarefas, dados) {
    const [st, srv] = await Promise.all([mon('status', true), modoServidor()]);
    const fontes = Object.values(st?.fontes || {}).filter(f => tarefas.includes(f.tarefa));
    const ok = fontes.filter(f => f.ok).length;
    const quando = dados?.atualizadoEm;
    el.innerHTML = `<div class="livebar"><span class="pulse ${quando && Date.now() - new Date(quando) < 90 * 60e3 ? 'on' : ''}"></span>
      <span><b>Atualizado ${ago(quando)}</b>${quando ? ` · ${dt(quando)}` : ''}</span>
      <span class="lb-m">${srv ? 'Coleta contínua neste servidor' : 'Versão online: coleta a cada 30 minutos'}</span>
      <details class="lb-f"><summary>${ok} de ${fontes.length} fontes respondendo</summary><ul>${fontes.map(f => `<li class="${f.ok ? 'ok' : 'no'}"><b>${f.ok ? '✓' : '✗'}</b> ${esc(f.nome)}${f.ok ? '' : ` · <span>${esc(f.erro)}</span>`}</li>`).join('')}</ul></details>
      ${srv ? `<button class="hbtn line sm" id="lbUp">${icon('refresh')}Atualizar agora</button>` : ''}</div>`;
    const b = el.querySelector('#lbUp');
    if (b) b.addEventListener('click', async () => {
      b.disabled = true; b.lastChild.textContent = 'Coletando…';
      const r = await fetch('api/monitor/atualizar?quais=' + tarefas.join(','), { method: 'POST' }).catch(() => null);
      if (r && r.status === 429) { b.lastChild.textContent = 'Aguarde 1 minuto'; return; }
      const t0 = Date.now();
      const espera = setInterval(async () => { const s = await fetch('api/monitor/status', { cache: 'no-store' }).then(r => r.json()).catch(() => ({})); if ((!s.ocupado && Date.now() - t0 > 4000) || Date.now() - t0 > 180e3) { clearInterval(espera); Object.keys(memo).forEach(k => delete memo[k]); window.dispatchEvent(new HashChangeEvent('hashchange')); } }, 3000);
    });
  }
  const vazio = (msg) => `<div class="card empty">${icon('live')}<p>${msg}</p></div>`;
  const semDados = () => vazio('Os monitores ainda não têm dados. No contêiner, a primeira coleta leva cerca de um minuto depois que o servidor inicia; na versão online, os dados chegam com a próxima publicação agendada.');

  /* ================= plenário cadeira a cadeira ================= */
  const ORDEM_ESQ = ['PSOL', 'PSOL-REDE', 'REDE', 'PCDOB', 'PT', 'PT-PCDOB-PV', 'PV', 'PSB', 'PDT'];
  const ORDEM_DIR = ['REPUBLICANOS*', 'MISSAO', 'NOVO', 'PL'];
  const CORES = { PT: '#C8102E', 'PT-PCDOB-PV': '#C8102E', PCDOB: '#8E1B2B', PV: '#4E9A3A', PSB: '#E8862A', PSOL: '#8E44AD', 'PSOL-REDE': '#8E44AD', REDE: '#1FA39B', PDT: '#E25E5E',
    PSD: '#D9A21B', MDB: '#A9812C', PP: '#7C8DA6', UNIAO: '#5E9FB8', 'UNIAO-PP': '#5E9FB8', REPUBLICANOS: '#7FA36B', PODE: '#9C89B8', PODEMOS: '#9C89B8', PSDB: '#6FA8DC', 'PSDB-CIDADANIA': '#6FA8DC', CIDADANIA: '#A3C1AD', AVANTE: '#C38D9E', SOLIDARIEDADE: '#E3B505', 'PRD-SOLIDARIEDADE': '#BFA16A', PRD: '#BFA16A',
    PL: '#18326E', NOVO: '#3E6FD8', MISSAO: '#2B4F9E', 'SEM PARTIDO': '#B8BEC8', 'S/PARTIDO': '#B8BEC8' };
  const chave = p => norm(p).toUpperCase().replace(/\s+/g, ' ').trim();
  const corPartido = p => CORES[chave(p)] || '#A7A9AC';
  const blocoDe = p => { const k = chave(p); if (ORDEM_ESQ.includes(k)) return 'Esquerda'; if (['PL', 'NOVO', 'MISSAO'].includes(k)) return 'Direita ideológica'; if (/SEM PARTIDO|S\/PARTIDO/.test(k)) return 'Sem partido'; return 'Centro'; };
  function ordenarPartidos(P) {
    const pos = p => { const k = chave(p.p), b = p.bloco || blocoDe(p.p); if (b === 'Esquerda') return [0, ORDEM_ESQ.indexOf(k) < 0 ? 50 : ORDEM_ESQ.indexOf(k)]; if (b === 'Direita ideológica') return [2, ORDEM_DIR.indexOf(k) < 0 ? 0 : ORDEM_DIR.indexOf(k)]; if (b === 'Sem partido') return [3, 0]; return [1, -p.c]; };
    return [...P].sort((a, b) => { const x = pos(a), y = pos(b); return x[0] - y[0] || x[1] - y[1]; });
  }
  function plenario(cadeiras, { largura = 620, centro = '', sub = '', raioMax = 0 } = {}) {
    const N = cadeiras.length; if (!N) return '';
    const R = Math.max(3, Math.round(Math.sqrt(N / 4.3))), r0 = 0.44;
    const raios = Array.from({ length: R }, (_, i) => r0 + (1 - r0) * i / (R - 1)), soma = raios.reduce((a, b) => a + b, 0);
    const n = raios.map(r => Math.floor(N * r / soma)); let falta = N - n.reduce((a, b) => a + b, 0); for (let i = R - 1; falta > 0; i = (i - 1 + R) % R, falta--) n[i]++;
    const pos = []; raios.forEach((r, i) => { for (let j = 0; j < n[i]; j++) pos.push({ r, a: n[i] > 1 ? Math.PI * (1 - j / (n[i] - 1)) : Math.PI / 2 }); });
    pos.sort((p, q) => q.a - p.a || p.r - q.r);
    const tam = Rp => Math.min(Rp * (1 - r0) / (R - 1) * 0.42, Math.PI * r0 * Rp / n[0] * 0.42);
    // raioMax (opcional): limita o tamanho das cadeiras e abre margem para que nenhuma fique cortada
    let pad = 14, dot = tam(largura / 2 - pad);
    if (raioMax) { dot = Math.min(dot, raioMax); pad = Math.max(pad, Math.ceil(dot + 4)); dot = Math.min(tam(largura / 2 - pad), raioMax); }
    const Rpx = largura / 2 - pad, cx = largura / 2, cy = Rpx + pad, alt = cy + pad + 6;
    const g = cadeiras.map((c, k) => { const p = pos[k], x = cx + p.r * Rpx * Math.cos(p.a), y = cy - p.r * Rpx * Math.sin(p.a); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${dot.toFixed(2)}" fill="${c.cor}" class="${c.on === false ? 'off' : ''}${c.k !== undefined ? ' k' : ''}"${c.k !== undefined ? ` data-k="${esc(c.k)}"` : ''} data-tip="${esc(c.tip)}"/>`; }).join('');
    return `<svg class="plen" viewBox="0 0 ${largura} ${alt.toFixed(0)}" role="img" aria-label="Plenário com ${N} cadeiras">${g}
      <text x="${cx}" y="${cy - Rpx * r0 * 0.3}" text-anchor="middle" class="pl-n">${centro}</text><text x="${cx}" y="${cy - 4}" text-anchor="middle" class="pl-s">${sub}</text></svg>`;
  }

  /* ================= Congresso · composição de forças ================= */
  const PRESETS = {
    esquerda: { n: 'Núcleo de esquerda', f: p => (p.bloco || blocoDe(p.p)) === 'Esquerda' },
    anel: { n: '+ MDB e PSD', f: p => (p.bloco || blocoDe(p.p)) === 'Esquerda' || ['MDB', 'PSD'].includes(chave(p.p)) },
    ampla: { n: 'Coalizão ampla', f: p => !['Direita ideológica', 'Sem partido'].includes(p.bloco || blocoDe(p.p)) },
    oposicao: { n: 'Bloco de direita', f: p => (p.bloco || blocoDe(p.p)) === 'Direita ideológica' || ['PP', 'REPUBLICANOS', 'UNIAO-PP'].includes(chave(p.p)) },
  };
  const LIMIARES = { camara: D.camara2027.limiares, senado: D.senado2027.limiares };
  const subnav = (base, atual, itens) => `<nav class="subnav" aria-label="Subdivisões">${itens.map(([k, t, i]) => `<a href="#${base}/${k}" class="${k === atual ? 'on' : ''}" ${k === atual ? 'aria-current="page"' : ''}>${icon(i)}${t}</a>`).join('')}</nav>`;
  const CASAS = [['camara', 'Câmara dos Deputados', 'landmark'], ['senado', 'Senado Federal', 'seats']];

  async function viewCongresso(arg) {
    const [casaArg, fonteArg] = String(arg || '').split('-');
    const casa = casaArg === 'senado' ? 'senado' : 'camara';
    let fonte = fonteArg === 'atual' ? 'atual' : '2027';
    const app = $('#app');
    app.innerHTML = `<span class="tag">Congresso · Seções 3.2 e 9.3</span><h1>Composição de forças</h1>
      <p class="lead">Cada ponto é uma cadeira. Escolha os partidos, ou um dos círculos de coalizão do manual, para ver quantas cadeiras a coalizão soma e quais marcos de votação ela alcança.</p>
      ${subnav('congresso', casa, CASAS)}
      <div class="controls"><div class="seg" id="fonte"><button data-v="2027" class="${fonte === '2027' ? 'on' : ''}">Bancadas eleitas para 2027</button><button data-v="atual" class="${fonte === 'atual' ? 'on' : ''}">Em exercício hoje</button></div>
      <div class="seg" id="pre">${Object.entries(PRESETS).map(([k, p]) => `<button data-v="${k}">${p.n}</button>`).join('')}<button data-v="none">Limpar</button></div></div>
      <div class="plen-grid"><div class="card plen-card"><div id="plen"></div><div id="leg" class="legend"></div></div>
      <div class="card"><div id="tot"></div><h3>Marcos de votação</h3><div id="thr"></div><h3>Partidos e federações</h3><div id="plist" class="ptylist"></div></div></div>
      <h2>Lista nominal</h2><div class="filters"><input type="search" id="fNom" placeholder="Buscar por nome, partido ou UF" aria-label="Buscar parlamentar"><select id="fUF" aria-label="UF"><option value="">Todas as UFs</option></select></div><div class="card" id="nominal"></div>
      <h2>Arquitetura da coalizão proposta</h2><div class="card" id="arq"></div><p class="src" id="srcC"></p>`;
    const C = D.tabelas.coalizao;
    $('#arq').innerHTML = `<div class="scroll"><table class="stack tbl"><thead><tr>${C.header.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${C.rows.map(r => `<tr>${r.map((c, i) => `<td data-label="${esc(C.header[i])}">${esc(c).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    let comp = null, on = null, eleitos = null;
    async function partidos() {
      if (fonte === '2027') {
        const src = casa === 'camara' ? D.camara2027 : D.senado2027;
        eleitos = eleitos || await fetch('data/congresso2027.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null);
        const lista = eleitos?.[casa];
        if (!lista) return { P: src.partidos.map(p => ({ p: p.p, c: p.c, bloco: p.bloco || blocoDe(p.p) })), membros: null, fonteTxt: casa === 'camara' ? 'Bancadas eleitas em 2026 para a legislatura de 2027 (Agência Câmara e CNN Brasil, 5/10/2026; Seções 3.2 e 9.3)' : 'Senado a partir de 2027 (Agência Senado, 25/10/2026; Seção 3.2)' };
        const blocoManual = Object.fromEntries(src.partidos.map(p => [chave(p.p), p.bloco]));
        const membros = lista.map(m => ({ nome: m.nome, uf: m.uf, partido: casa === 'camara' ? m.grupo : m.partido, sigla: m.partido, condicao: casa === 'camara' ? m.situacao : (m.eleito === 2026 ? 'Eleito em 2026 (mandato 2027–2035)' : 'Eleito em 2022 (mandato até 2031)') }));
        const cont = {}; membros.forEach(m => { cont[m.partido] = (cont[m.partido] || 0) + 1; });
        return { P: Object.entries(cont).map(([p, n]) => ({ p, c: n, bloco: blocoManual[chave(p)] || blocoDe(p) })), membros, fonteTxt: casa === 'camara' ? 'Deputados eleitos em 2026 para a legislatura de 2027 (TSE, dados abertos; Amapá pelo resultado divulgado). Bancadas por partido ou federação, como na Seção 3.2.' : 'Senado a partir de 2027: 54 eleitos em 2026 (TSE) e 27 eleitos em 2022 (Senado, partido atual).' };
      }
      comp = comp || await mon('composicao');
      const c = comp?.[casa]; if (!c) return null;
      const cont = {}; c.membros.forEach(m => { cont[m.partido] = (cont[m.partido] || 0) + 1; });
      return { P: Object.entries(cont).map(([p, n]) => ({ p, c: n, bloco: blocoDe(p) })), membros: c.membros, fonteTxt: `Parlamentares em exercício hoje (${casa === 'camara' ? 'Câmara dos Deputados' : 'Senado Federal'}, dados abertos) · atualizado ${ago(comp.atualizadoEm)}` };
    }
    async function desenhar() {
      const d = await partidos();
      if (!d) { $('#plen').innerHTML = semDados(); ['#leg', '#tot', '#thr', '#plist'].forEach(s => { $(s).innerHTML = ''; }); return; }
      const P = ordenarPartidos(d.P), total = P.reduce((s, p) => s + p.c, 0);
      if (!on) on = new Set(P.filter(PRESETS.anel.f).map(p => p.p));
      const soma = P.filter(p => on.has(p.p)).reduce((s, p) => s + p.c, 0);
      let cad = [];
      if (d.membros) { const porP = {}; d.membros.forEach(m => (porP[m.partido] ||= []).push(m)); P.forEach(p => (porP[p.p] || []).sort((a, b) => a.nome.localeCompare(b.nome)).forEach(m => cad.push({ cor: corPartido(p.p), on: on.has(p.p), ...(fonte === 'atual' && m.id ? { k: `${casa === 'senado' ? 's' : 'c'}-${m.id}` } : {}), tip: `<b>${esc(m.nome)}</b><br>${esc(m.sigla || m.partido)}-${esc(m.uf)}${m.condicao && m.condicao !== 'Titular' ? '<br>' + esc(m.condicao) : ''}` }))); }
      else P.forEach(p => { for (let k = 0; k < p.c; k++) cad.push({ cor: corPartido(p.p), on: on.has(p.p), tip: `<b>${esc(p.p)}</b>: ${p.c} cadeiras` }); });
      $('#plen').innerHTML = plenario(cad, { largura: 640, centro: nf(soma), sub: `cadeiras na coalizão, de ${total}` });
      $('#plen').querySelectorAll('circle[data-k]').forEach(c => c.addEventListener('click', () => { location.hash = 'votacoes/p:' + c.dataset.k; }));
      $('#leg').innerHTML = P.map(p => `<span class="${on.has(p.p) ? '' : 'off'}"><i style="background:${corPartido(p.p)}"></i>${esc(p.p)} <b>${p.c}</b></span>`).join('');
      $('#tot').innerHTML = `<div class="kpi"><div class="n">${soma}</div><div class="l">de ${total} cadeiras · ${Math.round(soma / total * 100)}% da casa</div></div>`;
      $('#thr').innerHTML = LIMIARES[casa].map(l => `<div class="marco ${soma >= l.v ? 'ok' : ''}"><div><b>${esc(l.n)}</b><span>${l.v} votos · ${soma >= l.v ? 'alcançado' : `faltam ${l.v - soma}`}</span></div><div class="mbar"><i style="width:${Math.min(100, soma / l.v * 100)}%"></i></div></div>`).join('');
      $('#plist').innerHTML = ['Esquerda', 'Centro', 'Direita ideológica', 'Sem partido'].map(b => { const ps = P.filter(p => (p.bloco || blocoDe(p.p)) === b); return ps.length ? `<div class="pgrp"><span>${b}</span>${ps.map(p => `<label class="party"><input type="checkbox" data-p="${esc(p.p)}" ${on.has(p.p) ? 'checked' : ''}><i style="background:${corPartido(p.p)}"></i>${esc(p.p)}<span class="c">${p.c}</span></label>`).join('')}</div>` : ''; }).join('');
      $('#plist').querySelectorAll('input').forEach(i => i.addEventListener('change', () => { i.checked ? on.add(i.dataset.p) : on.delete(i.dataset.p); desenhar(); }));
      $('#srcC').textContent = 'Fonte: ' + d.fonteTxt;
      dicas($('#plen'));
      // lista nominal, agrupada por partido na ordem do plenário
      const ufs = [...new Set((d.membros || []).map(m => m.uf))].sort();
      const selUF = $('#fUF'), atualUF = selUF.value; selUF.innerHTML = '<option value="">Todas as UFs</option>' + ufs.map(u => `<option ${u === atualUF ? 'selected' : ''}>${u}</option>`).join('');
      const nominal = () => {
        if (!d.membros) { $('#nominal').innerHTML = '<p class="muted">Lista nominal indisponível.</p>'; return; }
        const q = norm($('#fNom').value), uf = $('#fUF').value;
        const grupos = P.map(p => ({ p, ms: d.membros.filter(m => m.partido === p.p && (!uf || m.uf === uf) && (!q || norm(`${m.nome} ${m.partido} ${m.sigla || ''} ${m.uf}`).includes(q))).sort((a, b) => a.nome.localeCompare(b.nome)) })).filter(g => g.ms.length);
        $('#nominal').innerHTML = grupos.length ? grupos.map(g => `<div class="nom-g"><h4><i style="background:${corPartido(g.p.p)}"></i>${esc(g.p.p)} <small>${g.ms.length}</small></h4><ul>${g.ms.map(m => `<li title="${esc(m.condicao || '')}"><b>${esc(m.nome)}</b> <span>${esc(m.sigla && m.sigla !== m.partido ? m.sigla + '-' : '')}${esc(m.uf)}</span></li>`).join('')}</ul></div>`).join('') : '<p class="muted">Ninguém com esses filtros.</p>';
      };
      $('#fNom').oninput = nominal; $('#fUF').onchange = nominal; nominal();
      desenhar.P = P;
    }
    app.querySelectorAll('#fonte button').forEach(b => b.addEventListener('click', () => { fonte = b.dataset.v; on = null; app.querySelectorAll('#fonte button').forEach(x => x.classList.toggle('on', x === b)); history.replaceState(null, '', `#congresso/${casa}${fonte === 'atual' ? '-atual' : ''}`); desenhar(); }));
    app.querySelectorAll('#pre button').forEach(b => b.addEventListener('click', () => { const P = desenhar.P || []; on = new Set(b.dataset.v === 'none' ? [] : P.filter(PRESETS[b.dataset.v].f).map(p => p.p)); desenhar(); }));
    await desenhar();
  }

  /* ================= Congresso · composição e mudanças ================= */
  async function viewComposicao(arg) {
    const casa = arg === 'senado' ? 'senado' : 'camara', nomeCasa = casa === 'camara' ? 'Câmara' : 'Senado';
    const app = $('#app');
    app.innerHTML = `<span class="tag">Congresso · ao vivo</span><h1>Composição e mudanças</h1>
      <p class="lead">Quem ocupa cada cadeira hoje, as trocas de partido desde o início da legislatura e o revezamento entre titulares e suplentes, a partir dos dados abertos da Câmara e do Senado.</p>
      ${subnav('composicao', casa, CASAS)}<div id="lb"></div><div id="cx"><p class="muted">Carregando…</p></div>`;
    const render = async () => {
      const comp = await mon('composicao'); barraStatus($('#lb'), ['composicao'], comp);
      const c = comp?.[casa]; if (!c) { $('#cx').innerHTML = semDados(); return; }
      const ev = [...(c.eventos || []), ...(comp.detectadas || []).filter(e => e.casa === nomeCasa)].sort((a, b) => String(b.data).localeCompare(String(a.data)));
      const todasTrocas = ev.filter(e => e.tipo === 'partido'), trocas = todasTrocas.filter(t => !porFusao(t)), fusoes = todasTrocas.length - trocas.length, mov = ev.filter(e => e.tipo !== 'partido');
      const sup = c.membros.filter(m => m.condicao && m.condicao !== 'Titular');
      const d30 = ev.filter(e => e.data && Date.now() - new Date(e.data) < 30 * 864e5).length;
      const cont = {}; c.membros.forEach(m => { cont[m.partido] = (cont[m.partido] || 0) + 1; });
      const P = ordenarPartidos(Object.entries(cont).map(([p, n]) => ({ p, c: n })));
      const cad = []; P.forEach(p => c.membros.filter(m => m.partido === p.p).sort((a, b) => a.nome.localeCompare(b.nome)).forEach(m => cad.push({ cor: corPartido(p.p), on: !(m.condicao && m.condicao !== 'Titular') || true, tip: `<b>${esc(m.nome)}</b><br>${esc(m.partido)}-${esc(m.uf)}${m.condicao && m.condicao !== 'Titular' ? '<br>' + esc(m.condicao) + (m.titular ? ' no lugar de ' + esc(m.titular) : '') : ''}` })));
      const saldo = {}; trocas.forEach(t => { saldo[t.para] = (saldo[t.para] || 0) + 1; saldo[t.de] = (saldo[t.de] || 0) - 1; });
      const sal = Object.entries(saldo).filter(([, v]) => v).sort((a, b) => b[1] - a[1]); const mx = Math.max(1, ...sal.map(([, v]) => Math.abs(v)));
      $('#cx').innerHTML = `<div class="stats">
          <div class="st">${icon('seats', 'si')}<b>${c.membros.length}</b><span>em exercício</span><small>de ${c.total} cadeiras</small></div>
          <div class="st">${icon('users', 'si')}<b>${sup.length}</b><span>suplentes em exercício</span><small>${casa === 'senado' ? (c.afastados || []).filter(a => /titular/i.test(a.condicao)).length + ' titulares afastados' : 'titulares licenciados ou no Executivo'}</small></div>
          <div class="st">${icon('swap', 'si')}<b>${trocas.length}</b><span>trocas de partido</span><small>desde ${casa === 'camara' && c.legislatura ? dt(c.legislatura.inicio, false) : '1/2/2023'}${fusoes ? ` · sem ${fusoes} por fusão` : ''}</small></div>
          <div class="st">${icon('clock', 'si')}<b>${d30}</b><span>movimentações em 30 dias</span><small>trocas, posses e licenças</small></div></div>
        <div class="plen-grid"><div class="card plen-card">${plenario(cad, { largura: 640, centro: nf(c.membros.length), sub: 'em exercício hoje' })}<div class="legend">${P.map(p => `<span><i style="background:${corPartido(p.p)}"></i>${esc(p.p)} <b>${p.c}</b></span>`).join('')}</div></div>
        <div class="card"><h3 style="margin-top:0">Saldo das trocas de partido</h3><p class="muted sm">Entradas menos saídas de parlamentares nesta legislatura, sem contar as migrações automáticas por fusão de partidos (PSC → Podemos, PTB e Patriota → PRD, PROS → Solidariedade).</p>
          ${sal.length ? `<div class="hbars">${sal.map(([p, v]) => `<div class="hb"><span>${esc(p)}</span><div class="hb-t"><i class="${v > 0 ? 'pos' : 'neg'}" style="width:${Math.abs(v) / mx * 50}%;${v > 0 ? 'left:50%' : `right:50%`}"></i></div><b class="${v > 0 ? 'pos' : 'neg'}">${v > 0 ? '+' : ''}${v}</b></div>`).join('')}</div>` : '<p class="muted">Nenhuma troca registrada.</p>'}</div></div>
        ${casa === 'senado' ? `<h2>Suplentes em exercício</h2><div class="card">${tabela(['Suplente', 'Partido-UF', 'No lugar de', 'Desde'], sup.sort((a, b) => String(b.desde).localeCompare(String(a.desde))).map(m => [esc(m.nome) + ` <span class="pill">${esc(m.condicao)}</span>`, `${esc(m.partido)}-${esc(m.uf)}`, esc(m.titular || '—'), dt(m.desde, false)]))}</div>
          <h2>Titulares afastados</h2><div class="card">${tabela(['Titular', 'Partido-UF', 'Motivo', 'Desde'], (c.afastados || []).filter(a => /titular/i.test(a.condicao)).map(a => [esc(a.nome), `${esc(a.partido || '—')}-${esc(a.uf || '')}`, esc(a.causa || '—'), dt(a.desde, false)]))}</div>` : ''}
        <h2>Trocas de partido</h2><div class="filters"><input type="search" id="fT" placeholder="Filtrar por nome, partido ou UF" aria-label="Filtrar trocas"></div>
        <div class="card" id="tT"></div>
        <h2>Titulares e suplentes: entradas e saídas</h2><div class="filters"><select id="fM" aria-label="Tipo de movimento"><option value="">Entradas e saídas</option><option value="entrada">Só entradas</option><option value="saida">Só saídas</option></select><input type="search" id="fMq" placeholder="Filtrar por nome, partido, UF ou motivo" aria-label="Filtrar movimentos"></div>
        <div class="card" id="tM"></div>
        <p class="src">Fonte: ${casa === 'camara' ? 'Câmara dos Deputados, dados abertos (deputados em exercício e histórico de cada mandato)' : 'Senado Federal, dados abertos (senadores em exercício, afastados e filiações partidárias)'}. Marcados com ● foram detectados pelo monitor ao comparar duas leituras seguidas.</p>`;
      const desenhaT = () => { const q = norm($('#fT').value); $('#tT').innerHTML = tabela(['Data', 'Parlamentar', 'UF', 'De', 'Para'], trocas.filter(t => !q || norm(`${t.nome} ${t.de} ${t.para} ${t.uf}`).includes(q)).slice(0, 300).map(t => [dt(t.data, false), (t.detectado ? '● ' : '') + esc(t.nome), esc(t.uf), `<span class="pdot" style="--c:${corPartido(t.de)}">${esc(t.de)}</span>`, `<span class="pdot" style="--c:${corPartido(t.para)}">${esc(t.para)}</span>`]), 'Nenhuma troca encontrada.'); };
      const desenhaM = () => { const q = norm($('#fMq').value), k = $('#fM').value; $('#tM').innerHTML = tabela(['Data', 'Parlamentar', 'Partido-UF', 'Movimento', 'Condição', 'Motivo'], mov.filter(m => (!k || m.tipo === k) && (!q || norm(`${m.nome} ${m.partido} ${m.uf} ${m.motivo}`).includes(q))).slice(0, 300).map(m => [dt(m.data, false), (m.detectado ? '● ' : '') + esc(m.nome), `${esc(m.partido || '—')}-${esc(m.uf || '')}`, m.tipo === 'entrada' ? '<span class="badge ok">Entrada</span>' : '<span class="badge no">Saída</span>', esc(m.condicao || '—'), esc(m.motivo || '')]), 'Nenhum movimento encontrado.'); };
      $('#fT').addEventListener('input', desenhaT); $('#fM').addEventListener('change', desenhaM); $('#fMq').addEventListener('input', desenhaM);
      desenhaT(); desenhaM(); dicas($('#cx'));
    };
    await render(); vigiar('composicao', render, 5 * 60e3);
  }
  function tabela(cab, linhas, vazioTxt = 'Sem registros.') {
    if (!linhas.length) return `<p class="muted">${vazioTxt}</p>`;
    return `<div class="scroll"><table class="stack tbl"><thead><tr>${cab.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${linhas.map(l => `<tr>${l.map((c, i) => `<td data-label="${cab[i]}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }

  /* ================= Congresso · sessões e tramitação ================= */
  async function viewLegislativo(arg) {
    const aba = ['agenda', 'votacoes', 'tramitacao'].includes(arg) ? arg : 'agenda';
    const app = $('#app');
    app.innerHTML = `<span class="tag">Congresso · ao vivo</span><h1>Sessões e tramitação</h1>
      <p class="lead">Sessões dos plenários, reuniões das comissões com suas pautas, votações recentes e projetos em tramitação na Câmara e no Senado. Os itens ligados às políticas do manual aparecem destacados.</p>
      ${subnav('legislativo', aba, [['agenda', 'Sessões e comissões', 'calendar'], ['tramitacao', 'Projetos em tramitação', 'scroll'], ['votacoes', 'Votações', 'landmark']])}
      <div id="lb"></div>
      <div class="filters"><div class="seg" id="fC"><button data-v="" class="on">Câmara e Senado</button><button data-v="Câmara">Câmara</button><button data-v="Senado">Senado</button></div>
        <select id="fTe" aria-label="Tema">${opcoesTema()}</select><input type="search" id="fQ" placeholder="Buscar órgão, projeto ou assunto" aria-label="Buscar">
        ${aba === 'agenda' ? '<label class="chk"><input type="checkbox" id="fD"> Só deliberativas</label><label class="chk"><input type="checkbox" id="fAnt"> Incluir dias anteriores</label>' : ''}</div><div id="lx"><p class="muted">Carregando…</p></div>`;
    let casa = '';
    app.querySelectorAll('#fC button').forEach(b => b.addEventListener('click', () => { casa = b.dataset.v; app.querySelectorAll('#fC button').forEach(x => x.classList.toggle('on', x === b)); desenhar(); }));
    ['#fTe', '#fQ', '#fD', '#fAnt'].forEach(s => { const e = $(s); if (e) e.addEventListener(e.type === 'search' ? 'input' : 'change', () => desenhar()); });
    let A = null;
    const itemPauta = i => `<li>${linkExt(i.url, `<b>${esc(i.titulo)}</b>`)}${i.regime ? ` <span class="pill">${esc(i.regime)}</span>` : ''}${i.ementa ? `<span class="em">${esc(i.ementa)}</span>` : ''}<span class="mt">${i.relator ? 'Relator: ' + esc(i.relator) + ' · ' : ''}${temasDe(i)}</span></li>`;
    function desenhar() {
      if (!A) { $('#lx').innerHTML = semDados(); return; }
      const te = $('#fTe').value, q = norm($('#fQ').value), so = $('#fD')?.checked;
      const casaOk = x => !casa || x.casa === casa;
      const temaOk = x => !te || (x.analise?.temas || []).includes(te);
      if (aba === 'agenda') {
        const ant = $('#fAnt')?.checked, hoje0 = diaISO();
        const evs = A.eventos.filter(e => casaOk(e) && (ant || String(e.inicio).slice(0, 10) >= hoje0) && (!so || /deliberativ/i.test(e.tipo)) && (!te || e.pauta.some(temaOk)) && (!q || norm(`${e.tipo} ${e.descricao} ${e.orgaos.map(o => o.sigla + ' ' + o.nome).join(' ')} ${e.pauta.map(i => i.titulo + ' ' + i.ementa).join(' ')}`).includes(q)));
        const dias = {}; evs.forEach(e => (dias[String(e.inicio).slice(0, 10)] ||= []).push(e));
        const hoje = diaISO();
        $('#lx').innerHTML = Object.keys(dias).length ? Object.entries(dias).sort().map(([d, es]) => `<h3 class="day ${d === hoje ? 'hoje' : ''}">${diaLongo(d)}${d === hoje ? ' <span class="badge live">hoje</span>' : ''}<small>${es.length} ${es.length > 1 ? 'eventos' : 'evento'}</small></h3>
          <div class="evs">${es.map(e => { const pa = te ? e.pauta.filter(temaOk) : e.pauta, pri = e.pauta.filter(i => (i.analise?.temas || []).some(t => TEMAS[t]?.[1])).length; return `<article class="ev ${/cancel/i.test(e.situacao) ? 'cancel' : ''}">
            <div class="ev-h"><span class="ev-t">${String(e.inicio).slice(11, 16) || '—'}</span><span class="badge ${e.casa === 'Câmara' ? 'cd' : 'sf'}">${e.casa}</span><b>${esc(e.orgaos.map(o => o.sigla).filter(Boolean).join(', '))}</b><span class="ev-n">${esc(e.orgaos[0]?.nome || '')}</span><span class="badge ${/cancel/i.test(e.situacao) ? 'no' : /encerr|realizad/i.test(e.situacao) ? 'mute' : /andamento/i.test(e.situacao) ? 'live' : ''}">${esc(e.situacao || '')}</span></div>
            <p class="ev-d"><b>${esc(e.tipo)}</b>${e.descricao ? ' · ' + esc(corta(e.descricao, 260)) : ''}</p>
            ${e.pauta.length ? `<details ${te || q ? 'open' : ''}><summary>Pauta: ${e.pauta.length} ${e.pauta.length > 1 ? 'itens' : 'item'}${pri ? ` · <span class="pri-n">${pri} ligado${pri > 1 ? 's' : ''} às políticas do manual</span>` : ''}</summary><ul class="pauta">${pa.map(itemPauta).join('')}</ul></details>` : ''}
            <a class="ev-l" href="${esc(e.url)}" target="_blank" rel="noopener">${icon('arrow')}Página oficial</a></article>`; }).join('')}</div>`).join('') : '<p class="muted">Nenhum evento com esses filtros.</p>';
      } else if (aba === 'votacoes') {
        const vs = A.votacoes.filter(v => casaOk(v) && (!q || norm(`${v.descricao} ${v.orgao}`).includes(q)));
        $('#lx').innerHTML = `<div class="card">${tabela(['Data', 'Casa', 'Órgão', 'O que foi votado', 'Resultado'], vs.slice(0, 250).map(v => [dt(v.data), `<span class="badge ${v.casa === 'Câmara' ? 'cd' : 'sf'}">${v.casa}</span>`, esc(v.orgao || ''), linkExt(v.url, esc(corta(v.descricao, 320))), v.aprovada === true ? '<span class="badge ok">Aprovada</span>' : v.aprovada === false ? '<span class="badge no">Rejeitada</span>' : '—']), 'Nenhuma votação no período.')}</div><p class="src">Câmara: votações em plenário e comissões nos últimos 10 dias. Senado: votações nominais em plenário.</p>`;
      } else {
        const pautas = A.eventos.filter(e => e.inicio >= diaISO(-1) && !/cancel/i.test(e.situacao) && casaOk(e)).flatMap(e => e.pauta.map(i => ({ ...i, casa: e.casa, orgao: e.orgaos.map(o => o.sigla).join(', '), plen: /PLEN|^CN$/.test(e.orgaos[0]?.sigla || '') || /sess[aã]o/i.test(e.tipo), quando: e.inicio })));
        const f = x => temaOk(x) && (!q || norm(`${x.titulo} ${x.ementa} ${x.orgao}`).includes(q));
        const com = pautas.filter(x => !x.plen && f(x)), plen = pautas.filter(x => x.plen && f(x));
        const props = A.proposicoes.filter(p => casaOk(p) && temaOk(p) && (!q || norm(`${p.sigla} ${p.ementa} ${p.orgao} ${p.tramitacao}`).includes(q)));
        const lista = xs => xs.length ? `<ul class="pauta grande">${xs.slice(0, 150).map(i => `<li><span class="mt"><span class="badge ${i.casa === 'Câmara' ? 'cd' : 'sf'}">${i.casa}</span> ${esc(i.orgao)} · ${dt(i.quando)}</span>${linkExt(i.url, `<b>${esc(i.titulo)}</b>`)}${i.regime ? ` <span class="pill">${esc(i.regime)}</span>` : ''}${i.ementa ? `<span class="em">${esc(i.ementa)}</span>` : ''}<span class="mt">${i.relator ? 'Relator: ' + esc(i.relator) + ' · ' : ''}${temasDe(i)}</span></li>`).join('')}</ul>` : '<p class="muted">Nada com esses filtros.</p>';
        $('#lx').innerHTML = `<h2>Na pauta das comissões <small class="muted">${com.length}</small></h2><div class="card">${lista(com)}</div>
          <h2>Em votação nos plenários <small class="muted">${plen.length}</small></h2><div class="card">${lista(plen)}</div>
          <h2>Movimentações recentes na Câmara <small class="muted">${props.length}</small></h2><div class="card">${tabela(['Proposição', 'Ementa', 'Onde está', 'Último andamento', 'Temas'], props.map(p => [linkExt(p.url, `<b>${esc(p.sigla)}</b>`), esc(corta(p.ementa, 220)), esc(p.orgao || '—'), `${esc(p.tramitacao || p.situacao || '—')}<br><small class="muted">${dt(p.data)}</small>`, temasDe(p) || '—']), 'Nenhuma proposição.')}</div>`;
      }
    }
    const render = async () => { A = await mon('agenda'); barraStatus($('#lb'), ['agenda'], A); desenhar(); };
    await render(); vigiar('legislativo', render, 3 * 60e3);
  }

  /* ================= Executivo · discursos e eventos ================= */
  const TEND = { alta: ['up', 'Em alta', 'ok'], queda: ['down', 'Em queda', 'no'], 'estável': ['arrow', 'Estável', 'mute'], 'em evidência': ['up', 'Em evidência', 'live'], 'sem histórico': ['clock', 'Sem histórico', 'mute'] };
  async function viewFalas() {
    const app = $('#app');
    app.innerHTML = `<span class="tag">Governo federal · ao vivo</span><h1>Discursos e eventos</h1>
      <p class="lead">Entrevistas, discursos e declarações do presidente, do vice e dos ministros, reunidos da página de discursos da Presidência, dos canais oficiais e da imprensa. Um modelo de regras explícitas lê esse material e aponta tendências, janelas de oportunidade, questões sensíveis e possibilidades de parceria.</p>
      <div id="lb"></div><div id="fx"><p class="muted">Carregando…</p></div>`;
    const render = async () => {
      const [F, A, IA, ST, srv] = await Promise.all([mon('falas'), mon('analise'), mon('ia'), mon('status'), modoServidor()]);
      barraStatus($('#lb'), ['falas'], F);
      if (!F || !A) { $('#fx').innerHTML = semDados(); return; }
      const sete = F.itens.filter(f => Date.now() - new Date(f.data) < 7 * 864e5);
      const pres = sete.filter(f => f.atores.some(a => /Presidente/.test(a))).length, mins = sete.filter(f => f.atores.some(a => /Ministro/.test(a))).length;
      const sinal = (k, titulo, ic, txt) => `<div class="card sig sig-${k}"><h3>${icon(ic)}${titulo}</h3><p class="muted sm">${txt}</p><ol>${A[k].map((x, i) => `<li class="${i >= 5 ? 'mais' : ''}"><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.titulo)}</a><span class="mt">${dt(x.data)} · ${esc(x.fonte)} · ${esc(x.atores.join(', '))}</span><span class="mt">${x.temas.map(tchip).join('')}${x.termos.map(t => `<span class="term">${esc(t)}</span>`).join('')}</span></li>`).join('') || '<li class="muted">Nada marcado no período.</li>'}</ol>${A[k].length > 5 ? `<button class="lnk" data-mais>Ver mais ${A[k].length - 5}</button>` : ''}</div>`;
      const maxT = Math.max(1, ...A.temas.map(t => t.n7));
      $('#fx').innerHTML = `<div class="stats">
          <div class="st">${icon('mic', 'si')}<b>${sete.length}</b><span>falas em 7 dias</span><small>${F.itens.length} no acervo</small></div>
          <div class="st">${icon('landmark', 'si')}<b>${pres}</b><span>do presidente</span><small>em 7 dias</small></div>
          <div class="st">${icon('users', 'si')}<b>${mins}</b><span>de ministros</span><small>${Object.keys(F.ministros || {}).length} ministros identificados</small></div>
          <div class="st">${icon('up', 'si')}<b>${A.temas.filter(t => t.tendencia === 'alta' || t.tendencia === 'em evidência').length}</b><span>temas em alta</span><small>contra as 3 semanas anteriores</small></div></div>
        ${blocoIA(IA, ST?.ia, srv)}
        <h2>${IA ? 'Sinais por regras' : 'Leitura do modelo'}</h2>
        <div class="sig-grid">${sinal('janelas', 'Janelas de oportunidade', 'bulb', 'Anúncios, programas e propostas em temas de política pública.')}${sinal('sensiveis', 'Questões sensíveis', 'alert', 'Crises, críticas, conflitos e pressões que pedem atenção.')}${sinal('parcerias', 'Possibilidades de parceria', 'link', 'Acordos e cooperação com estados, municípios, setor privado e outros países.')}</div>
        ${A.cruzadas.length ? `<div class="card cruz"><h3>${icon('target')}Janelas reforçadas pelo Congresso e pelos atos</h3><p class="muted sm">Temas em que o governo está falando e que, ao mesmo tempo, estão na pauta do Congresso ou em atos publicados nas duas últimas semanas.</p><div class="cz">${A.cruzadas.slice(0, 8).map(c => `<div>${tchip(c.tema)}<span><b>${c.falas}</b> falas em 7 dias · <b>${c.pauta}</b> itens em pauta · <b>${c.atos}</b> atos</span></div>`).join('')}</div></div>` : ''}
        <div class="grid g2"><div class="card"><h3 style="margin-top:0">Tendências por tema</h3><div class="tend">${A.temas.filter(t => t.n28).map(t => { const [ic, rot, cl] = TEND[t.tendencia] || TEND['estável']; return `<div class="tr"><div class="tr-n">${tchip(t.id)}</div><div class="tr-b"><i style="width:${t.n7 / maxT * 100}%"></i></div><b>${t.n7}</b><span class="badge ${cl}">${icon(ic)}${rot}${t.tendencia === 'alta' || t.tendencia === 'queda' ? ` ${t.variacao > 0 ? '+' : ''}${t.variacao}%` : ''}</span></div>`; }).join('')}</div><p class="muted sm">Barras: falas nos últimos 7 dias. A tendência compara com a média das 3 semanas anteriores.</p></div>
          <div class="card"><h3 style="margin-top:0">Termos em alta</h3><div class="chips">${A.emAlta.map(t => `<button class="chip" data-q="${esc(t.termo)}">${esc(t.termo)} <small>${t.n}</small></button>`).join('') || '<span class="muted">Sem destaque.</span>'}</div>
            <h3>Quem está falando, e sobre o quê</h3><ul class="atores">${A.atores.map(a => `<li><b>${esc(a.ator)}</b><span>${a.n}</span><span class="mt">${a.temas.map(tchip).join('')}</span></li>`).join('')}</ul></div></div>
        <details class="metodo"><summary>Como o modelo funciona</summary><p>${esc(A.metodo)}</p></details>
        <h2>Todas as falas</h2>
        <div class="filters"><select id="fA" aria-label="Quem fala"><option value="">Todos</option><option value="Presidente">Presidente</option><option value="Vice">Vice-presidente</option><option value="Ministro">Ministros</option></select>
          <select id="fTi" aria-label="Tipo"><option value="">Todos os tipos</option>${[...new Set(F.itens.map(f => f.tipo))].sort().map(t => `<option>${esc(t)}</option>`).join('')}</select>
          <select id="fTe" aria-label="Tema">${opcoesTema()}</select>
          <select id="fF" aria-label="Fonte"><option value="">Todas as fontes</option>${[...new Map(F.itens.map(f => [f.fonte, f.fonteNome])).entries()].map(([k, n]) => `<option value="${esc(k)}">${esc(n)}</option>`).join('')}</select>
          <input type="search" id="fQ" placeholder="Buscar nas falas" aria-label="Buscar nas falas"></div>
        <div id="feed"></div>
        <p class="src">Fontes: ${linkExt('https://www.gov.br/planalto/pt-br/acompanhe-o-planalto/discursos-e-pronunciamentos', 'Planalto, discursos e pronunciamentos')}, CanalGov e canal de Lula no YouTube, Agência Gov, Agência Brasil e imprensa (g1, Folha, Poder360, Metrópoles, CartaCapital). Da imprensa entram só as matérias cujo título traz a fala de um integrante do governo.</p>`;
      $('#iaUp')?.addEventListener('click', async e => { const b = e.currentTarget; b.disabled = true; b.lastChild.textContent = 'Gerando…'; await fetch('api/monitor/atualizar?quais=ia', { method: 'POST' }).catch(() => {}); setTimeout(() => { delete memo.ia; delete memo.status; render(); }, 25000); });
      $('#fx').querySelectorAll('[data-mais]').forEach(b => b.addEventListener('click', () => { b.closest('.sig').classList.add('aberto'); b.remove(); }));
      $('#fx').querySelectorAll('.chips .chip').forEach(b => b.addEventListener('click', () => { $('#fQ').value = b.dataset.q; feed(); $('#fQ').scrollIntoView({ behavior: 'smooth', block: 'center' }); }));
      const feed = () => {
        const a = $('#fA').value, ti = $('#fTi').value, te = $('#fTe').value, fo = $('#fF').value, q = norm($('#fQ').value);
        const xs = F.itens.filter(f => (!a || f.atores.some(x => x.includes(a))) && (!ti || f.tipo === ti) && (!te || (f.analise?.temas || []).includes(te)) && (!fo || f.fonte === fo) && (!q || norm(f.titulo + ' ' + f.resumo).includes(q)));
        $('#feed').innerHTML = xs.length ? xs.slice(0, 200).map(f => { const s = f.analise?.sinais || {}; return `<article class="fala"><div class="fa-h"><span class="badge t-${norm(f.tipo)}">${esc(f.tipo)}</span><span>${dt(f.data)}</span><span class="muted">${esc(f.fonteNome)}</span>${s.janela ? `<span class="sg j" title="Janela de oportunidade: ${esc(s.janela.join(', '))}">${icon('bulb')}</span>` : ''}${s.sensivel ? `<span class="sg s" title="Questão sensível: ${esc(s.sensivel.join(', '))}">${icon('alert')}</span>` : ''}${s.parceria ? `<span class="sg p" title="Parceria: ${esc(s.parceria.join(', '))}">${icon('link')}</span>` : ''}</div>
          <h3>${linkExt(f.url, esc(f.titulo))}</h3>${f.resumo ? `<p>${esc(corta(f.resumo, 300))}</p>` : ''}<div class="mt">${f.atores.map(x => `<span class="pill">${esc(x)}</span>`).join('')}${temasDe(f)}</div></article>`; }).join('') + (xs.length > 200 ? `<p class="muted">Mostrando 200 de ${xs.length}. Use os filtros para refinar.</p>` : '') : '<p class="muted">Nenhuma fala com esses filtros.</p>';
      };
      ['#fA', '#fTi', '#fTe', '#fF'].forEach(s => $(s).addEventListener('change', feed)); $('#fQ').addEventListener('input', feed);
      feed(); dicas($('#fx'));
    };
    await render(); vigiar('falas', render, 2 * 60e3);
  }

  /* briefing analítico por IA (quando o servidor ou a coleta online têm uma chave configurada) */
  function blocoIA(IA, st, srv) {
    if (!IA) return st && st.ligada === false ? '' : (st && st.ok === false ? `<div class="card aviso">${icon('alert')}<div><b>O briefing por IA falhou na última tentativa.</b> ${esc(st.erro || '')}</div></div>` : '');
    const ev = ids => (ids || []).map(id => { const e = IA.evidencias?.[id]; if (!e) return ''; const r = `${esc(e.titulo)}${e.data ? ' · ' + dt(e.data) : ''}`; return e.url ? `<a class="evd" href="${esc(e.url)}" target="_blank" rel="noopener" data-tip="${r}">${esc(id)}</a>` : `<span class="evd" data-tip="${r}">${esc(id)}</span>`; }).join('');
    const pol = n => n && /^10\.\d$/.test(n) ? `<a class="tchip pri" href="#politicas/s${n.replace('.', '-')}">Política <b>${esc(n)}</b></a>` : '';
    const grav = g => ({ alta: 'no', media: 'live', 'média': 'live', baixa: 'mute' }[norm(g)] || 'mute');
    const dir = d => ({ alta: ['up', 'Em alta', 'ok'], queda: ['down', 'Em queda', 'no'] }[norm(d)] || ['arrow', 'Estável', 'mute']);
    return `<h2 class="ia-h">Briefing analítico <span class="badge ia">IA</span></h2>
      <div class="card ia-card"><p class="ia-s">${esc(IA.sintese || '')}</p>
        <p class="muted sm">Gerado ${ago(IA.geradoEm)} (${dt(IA.geradoEm)}) por ${esc(IA.modelo)} a partir de ${IA.base?.falas || 0} falas, ${IA.base?.pauta || 0} itens de pauta, ${IA.base?.atos || 0} atos e ${IA.base?.congresso || 0} mudanças no Congresso. Os códigos levam às evidências; confira antes de usar.${srv ? ` <button class="lnk" id="iaUp">${icon('refresh')}Gerar novo briefing</button>` : ''}</p></div>
      <div class="sig-grid ia-grid">
        <div class="card sig sig-janelas"><h3>${icon('bulb')}Janelas de oportunidade</h3><ol>${(IA.janelas || []).map(j => `<li><b>${esc(j.titulo)}</b> ${pol(j.politica)}<span class="ia-t">${esc(j.porque)}</span>${j.acao ? `<span class="ia-a"><b>Ação:</b> ${esc(j.acao)}</span>` : ''}<span class="mt">${ev(j.evidencias)}</span></li>`).join('') || '<li class="muted">Nenhuma apontada.</li>'}</ol></div>
        <div class="card sig sig-sensiveis"><h3>${icon('alert')}Questões sensíveis</h3><ol>${(IA.sensiveis || []).map(j => `<li><b>${esc(j.titulo)}</b> <span class="badge ${grav(j.gravidade)}">${esc(j.gravidade || '')}</span><span class="ia-t">${esc(j.risco)}</span>${j.resposta ? `<span class="ia-a"><b>Resposta:</b> ${esc(j.resposta)}</span>` : ''}<span class="mt">${ev(j.evidencias)}</span></li>`).join('') || '<li class="muted">Nenhuma apontada.</li>'}</ol></div>
        <div class="card sig sig-parcerias"><h3>${icon('link')}Possibilidades de parceria</h3><ol>${(IA.parcerias || []).map(j => `<li><b>${esc(j.com_quem)}</b>${j.tema ? ` · ${esc(j.tema)}` : ''}<span class="ia-t">${esc(j.porque)}</span>${j.primeiro_passo ? `<span class="ia-a"><b>Primeiro passo:</b> ${esc(j.primeiro_passo)}</span>` : ''}<span class="mt">${ev(j.evidencias)}</span></li>`).join('') || '<li class="muted">Nenhuma apontada.</li>'}</ol></div></div>
      <div class="grid g2"><div class="card"><h3 style="margin-top:0">Tendências</h3><ul class="ia-tend">${(IA.tendencias || []).map(t => { const [ic, rot, cl] = dir(t.direcao); return `<li><div><b>${esc(t.tema)}</b> <span class="badge ${cl}">${icon(ic)}${rot}</span></div><span class="ia-t">${esc(t.leitura)}</span><span class="mt">${ev(t.evidencias)}</span></li>`; }).join('')}</ul></div>
        <div class="card"><h3 style="margin-top:0">Para vigiar nos próximos dias</h3><ul class="ia-v">${(IA.vigiar || []).map(v => `<li>${esc(v)}</li>`).join('')}</ul></div></div>`;
  }

  /* ================= Executivo · atos normativos ================= */
  const TIPOS_ATO = ['Decreto', 'Medida Provisória', 'Portaria', 'Instrução Normativa'];
  async function viewAtos() {
    const app = $('#app');
    app.innerHTML = `<span class="tag">Governo federal · ao vivo</span><h1>Atos normativos</h1>
      <p class="lead">Decretos, medidas provisórias, portarias e instruções normativas da Presidência da República e de todos os ministérios, publicados no Diário Oficial da União, com o tema de política pública de cada ato.</p>
      <div id="lb"></div><div id="ax"><p class="muted">Carregando…</p></div>`;
    let tipo = '';
    const render = async () => {
      const [X, st] = await Promise.all([mon('atos'), mon('status')]);
      barraStatus($('#lb'), ['atos'], X);
      if (!X) { $('#ax').innerHTML = semDados(); return; }
      const dou = st?.fontes?.dou;
      const sete = X.itens.filter(a => a.data >= diaISO(-7));
      const orgs = {}; X.itens.forEach(a => { orgs[a.orgao] = (orgs[a.orgao] || 0) + 1; });
      const orgL = Object.entries(orgs).sort((a, b) => b[1] - a[1]);
      $('#ax').innerHTML = `${dou && !dou.ok ? `<div class="card aviso">${icon('alert')}<div><b>Portarias e instruções normativas dependem do Diário Oficial.</b> ${esc(dou.erro)} Enquanto isso, decretos e medidas provisórias chegam pelos dados abertos do Senado e da Câmara.</div></div>` : ''}
        <div class="stats">${TIPOS_ATO.map(t => `<button class="st st-btn ${tipo === t ? 'on' : ''}" data-t="${t}">${icon(t === 'Decreto' ? 'scroll' : t === 'Medida Provisória' ? 'landmark' : t === 'Portaria' ? 'file' : 'clipboard', 'si')}<b>${sete.filter(a => a.tipo === t).length}</b><span>${t === 'Medida Provisória' ? 'Medidas provisórias' : t === 'Instrução Normativa' ? 'Instruções normativas' : t + 's'}</span><small>em 7 dias · ${X.itens.filter(a => a.tipo === t).length} em 45 dias</small></button>`).join('')}</div>
        <div class="grid g2"><div class="card"><h3 style="margin-top:0">Quem mais publicou (45 dias)</h3><div class="hbars one">${orgL.slice(0, 10).map(([o, n]) => `<div class="hb"><span title="${esc(o)}">${esc(o.replace(/^Ministério d[aoe]s? /, 'M. '))}</span><div class="hb-t"><i class="pos" style="left:0;width:${n / orgL[0][1] * 100}%"></i></div><b>${n}</b></div>`).join('')}</div></div>
          <div class="card"><h3 style="margin-top:0">Temas dos atos (45 dias)</h3><div class="chips">${Object.entries(X.itens.reduce((m, a) => { (a.analise?.temas || []).slice(0, 1).forEach(t => { m[t] = (m[t] || 0) + 1; }); return m; }, {})).sort((a, b) => b[1] - a[1]).map(([t, n]) => `<button class="chip" data-te="${t}">${esc(TEMAS[t]?.[0] || t)} <small>${n}</small></button>`).join('') || '<span class="muted">—</span>'}</div></div></div>
        <div class="filters"><select id="fO" aria-label="Órgão"><option value="">Todos os órgãos</option>${orgL.map(([o, n]) => `<option value="${esc(o)}">${esc(o)} (${n})</option>`).join('')}</select>
          <select id="fTe" aria-label="Tema">${opcoesTema()}</select><select id="fP" aria-label="Período"><option value="7">Últimos 7 dias</option><option value="15">15 dias</option><option value="45" selected>45 dias</option></select>
          <input type="search" id="fQ" placeholder="Buscar número, assunto ou órgão" aria-label="Buscar atos">${tipo ? `<button class="hbtn line sm" id="fLimpa">Limpar tipo: ${esc(tipo)}</button>` : ''}</div>
        <div id="alist"></div>
        <p class="src">Fontes: Diário Oficial da União, seção 1 e edições extras (Imprensa Nacional); legislação federal do Senado e medidas provisórias da Câmara (dados abertos).</p>`;
      $('#ax').querySelectorAll('.st-btn').forEach(b => b.addEventListener('click', () => { tipo = tipo === b.dataset.t ? '' : b.dataset.t; render(); }));
      $('#ax').querySelectorAll('[data-te]').forEach(b => b.addEventListener('click', () => { $('#fTe').value = b.dataset.te; lista(); }));
      $('#fLimpa')?.addEventListener('click', () => { tipo = ''; render(); });
      const lista = () => {
        const o = $('#fO').value, te = $('#fTe').value, p = +$('#fP').value, q = norm($('#fQ').value);
        const xs = X.itens.filter(a => (!tipo || a.tipo === tipo) && (!o || a.orgao === o) && (!te || (a.analise?.temas || []).includes(te)) && a.data >= diaISO(-p) && (!q || norm(`${a.titulo} ${a.ementa} ${a.orgao} ${a.unidade}`).includes(q)));
        const dias = {}; xs.slice(0, 400).forEach(a => (dias[a.data] ||= []).push(a));
        $('#alist').innerHTML = xs.length ? Object.entries(dias).sort((a, b) => b[0].localeCompare(a[0])).map(([d, as]) => `<h3 class="day">${diaLongo(d)}<small>${as.length} ${as.length > 1 ? 'atos' : 'ato'}</small></h3>${as.map(a => `<article class="ato"><div class="fa-h"><span class="badge a-${norm(a.tipo).replace(/\s/g, '')}">${esc(a.tipo)}</span><b>${esc(a.orgao)}</b>${a.unidade ? `<span class="muted">${esc(corta(a.unidade, 90))}</span>` : ''}</div><h4>${linkExt(a.url, esc(a.titulo))}</h4>${a.ementa ? `<p>${esc(corta(a.ementa, 340))}</p>` : ''}<div class="mt">${temasDe(a)}<span class="muted sm">${esc(a.fonte)}${a.pagina ? ' · pág. ' + esc(a.pagina) : ''}</span></div></article>`).join('')}`).join('') + (xs.length > 400 ? `<p class="muted">Mostrando 400 de ${xs.length}.</p>` : '') : '<p class="muted">Nenhum ato com esses filtros.</p>';
      };
      ['#fO', '#fTe', '#fP'].forEach(s => $(s).addEventListener('change', lista)); $('#fQ').addEventListener('input', lista);
      lista();
    };
    await render(); vigiar('atos', render, 5 * 60e3);
  }

  /* ================= página inicial: agora no SIEC ================= */
  async function aoVivo(el) {
    if (!el) return;
    const [F, A, X] = await Promise.all([mon('falas'), mon('agenda'), mon('atos')]);
    if (!F && !A && !X) return;
    const f = F?.itens?.[0];
    const prox = (A?.eventos || []).filter(e => e.inicio >= new Date(Date.now() - 3 * 3600e3 - 2 * 3600e3).toISOString().slice(0, 16) && !/cancel|encerr|realizad/i.test(e.situacao) && /deliberativ/i.test(e.tipo))[0];
    const hoje = (X?.itens || []).filter(a => a.data >= diaISO(-1));
    el.innerHTML = `<h2 class="h-sec"><span class="pulse on"></span>Agora no SIEC</h2><div class="recent vivo">
      ${f ? `<a class="rc" href="#falas"><span class="rc-i c-verde">${icon('mic')}</span><span><b>${esc(corta(f.titulo, 90))}</b><small>${esc(f.atores[0] || '')} · ${ago(f.data)}</small></span></a>` : ''}
      ${prox ? `<a class="rc" href="#legislativo"><span class="rc-i c-laranja">${icon('calendar')}</span><span><b>${esc(prox.orgaos.map(o => o.sigla).join(', '))} · ${esc(prox.tipo)}</b><small>${esc(prox.casa)} · ${dt(prox.inicio)} · ${prox.pauta.length} itens na pauta</small></span></a>` : ''}
      ${X ? `<a class="rc" href="#atos"><span class="rc-i c-anil">${icon('scroll')}</span><span><b>${hoje.length} atos normativos desde ontem</b><small>${hoje[0] ? esc(corta(hoje[0].titulo, 60)) : 'Decretos, MPs, portarias e INs'}</small></span></a>` : ''}</div>`;
  }


  /* ================= Congresso · votações nominais (voto a voto) ================= */
  const VOTO = { S: ['Sim', '#2E9E6A'], N: ['Não', '#D0473B'], A: ['Abstenção', '#E0A526'], O: ['Obstrução', '#8E5BB5'], P: ['Presidente (não vota)', '#4A6FA5'], R: ['Presente, sem voto', '#9AA3AE'], F: ['Ausente ou sem registro', '#D5DAE1'], L: ['Liberado', '#9AA3AE'] };
  const MOTIVO_SF = { MIS: 'em missão', AP: 'em atividade parlamentar', LS: 'de licença', LP: 'de licença', NCom: 'não compareceu', LAP: 'de licença', REP: 'em representação' };
  const vNome = c => { c = String(c || 'F'); const b = VOTO[c[0]] || VOTO.F; return c.length > 2 && c[0] === 'F' ? `Ausente (${MOTIVO_SF[c.slice(2)] || c.slice(2)})` : b[0]; };
  const vCor = c => (VOTO[String(c || 'F')[0]] || VOTO.F)[1];
  const vPill = c => c ? `<span class="vpill" style="--c:${vCor(c)}">${esc(vNome(c))}</span>` : '<span class="muted">—</span>';
  const ladoVencedor = v => v.resultado === 'Aprovado' ? 'S' : v.resultado === 'Rejeitado' ? 'N' : null;
  const govVenceu = v => (v.gov === 'S' || v.gov === 'N') && ladoVencedor(v) ? v.gov === ladoVencedor(v) : null;
  const fotoDe = (casa, id) => casa === 'c' ? `https://www.camara.leg.br/internet/deputado/bandep/${id}.jpg` : `https://www.senado.leg.br/senadores/img/fotos-oficiais/senador${id}.jpg`;
  const pct = x => x === null || x === undefined ? '—' : String(x).replace('.', ',') + '%';
  function votosCompletos(v, V, comp) {
    // Câmara: quem está em exercício e não tem voto registrado aparece como ausente (a API só lista quem votou)
    const out = { ...v.votos };
    if (v.casa === 'c') (comp?.camara?.membros || []).forEach(m => { if (!(m.id in out) && V.parlamentares.c[m.id]) out[m.id] = 'F'; });
    return out;
  }
  async function viewVotacoes(arg) {
    const app = $('#app'); arg = String(arg || 'camara');
    app.innerHTML = `<span class="tag">Congresso · voto a voto desde 26/10/2026</span><h1>Votações nominais</h1>
      <p class="lead">Como cada deputado e cada senador votou no plenário desde o dia seguinte ao 2º turno de 2026. Votações simbólicas não registram votos individuais, e as secretas só têm o placar. Em dias de sessão a coleta roda a cada 20 minutos; uma vez por dia relê a última semana para absorver retificações.</p>
      <div id="lb"></div><div id="vx"><p class="muted">Carregando…</p></div>`;
    const render = async () => {
      const [V, comp] = await Promise.all([mon('votacoes'), mon('composicao')]);
      barraStatus($('#lb'), ['votacoes'], V);
      if (!V) { $('#vx').innerHTML = semDados(); return; }
      if (arg.startsWith('v:')) return detalhe(V, comp, arg.slice(2));
      if (arg.startsWith('p:')) return ficha(V, arg.slice(2));
      lista(V, arg === 'senado' ? 's' : 'c');
    };
    function lista(V, casa) {
      const vs = V.votacoes.filter(v => v.casa === casa), I = V.indices[casa], P = V.parlamentares[casa];
      const comGov = vs.filter(v => govVenceu(v) !== null), vit = comGov.filter(govVenceu).length;
      const cnt = casa === 'c' ? V.contagem.camara : V.contagem.senado;
      $('#vx').innerHTML = `${subnav('votacoes', casa === 'c' ? 'camara' : 'senado', CASAS)}
        <div class="stats">
          <div class="st">${icon('vote', 'si')}<b>${nf(vs.filter(v => !v.secreta).length)}</b><span>votações nominais</span><small>${casa === 'c' ? `${nf(cnt.simbolicas || 0)} simbólicas no período, sem votos individuais` : `${nf(cnt.secretas || 0)} secretas, só com placar`}</small></div>
          <div class="st">${icon('landmark', 'si')}<b>${comGov.length ? Math.round(vit / comGov.length * 100) + '%' : '—'}</b><span>vitórias do governo</span><small>${vit} de ${comGov.length} votações com orientação do governo</small></div>
          <div class="st">${icon('users', 'si')}<b>${nf(Object.keys(P).length)}</b><span>${casa === 'c' ? 'deputados' : 'senadores'} com voto registrado</span><small>desde ${dt(V.inicio, false)}</small></div>
        </div>
        <h2>Votações</h2><div class="filters"><input type="search" id="fV" placeholder="Buscar matéria ou assunto" aria-label="Buscar votação"><select id="fG"><option value="">Todas</option><option value="v">Governo venceu</option><option value="d">Governo perdeu</option><option value="s">Sem orientação do governo</option></select></div>
        <div class="card" id="lv"></div>
        <h2>Bancadas</h2><p class="muted sm">Governismo: parcela dos votos Sim e Não da bancada iguais à orientação do governo. Coesão (índice de Rice, 0 a 100): o quanto a bancada vota unida, média das votações.</p><div class="card" id="bc"></div>
        <h2>${casa === 'c' ? 'Deputados' : 'Senadores'}</h2><div class="filters"><input type="search" id="fP" placeholder="Buscar por nome, partido ou UF" aria-label="Buscar parlamentar"><select id="oP"><option value="governismo">Ordenar por governismo</option><option value="fidelidade">Ordenar por fidelidade ao partido</option><option value="presenca">Ordenar por presença</option><option value="nome">Ordenar por nome</option></select></div>
        <div class="card" id="lp"></div><p class="src">Fontes: API de Dados Abertos da ${casa === 'c' ? 'Câmara dos Deputados (votações, votos, orientações e blocos)' : 'do Senado Federal (votação e orientação de bancada do plenário)'}.</p>`;
      const pintaV = () => {
        const q = norm($('#fV').value), g = $('#fG').value;
        const xs = vs.filter(v => (!q || norm(`${v.materia} ${v.descricao} ${v.ementa} ${v.objeto}`).includes(q)) && (!g || (g === 'v' ? govVenceu(v) === true : g === 'd' ? govVenceu(v) === false : !(v.gov === 'S' || v.gov === 'N'))));
        $('#lv').innerHTML = tabela(['Data', 'Matéria', 'Placar', 'Governo', ''], xs.map(v => {
          const c = { S: 0, N: 0, A: 0, O: 0 }; Object.values(v.votos).forEach(x => { if (x[0] in c) c[x[0]]++; });
          const pl = v.secreta ? (v.placarOficial ? `${v.placarOficial.S} x ${v.placarOficial.N}` : 'secreta') : `${c.S} x ${c.N}${c.A + c.O ? ` <small class="muted">· ${c.A + c.O} abst./obstr.</small>` : ''}`;
          const gv = govVenceu(v);
          return [dt(v.data), `<a href="#votacoes/v:${esc(v.id)}"><b>${esc(v.materia || 'Votação')}</b></a> <span class="badge ${v.resultado === 'Aprovado' ? 'ok' : v.resultado === 'Rejeitado' ? 'no' : 'mute'}">${esc(v.resultado || '—')}</span><br><small class="muted">${esc(corta(v.objeto || v.descricao, 160))}</small>`, pl,
            v.gov === 'S' || v.gov === 'N' ? `${vPill(v.gov)} ${gv === true ? '<span class="badge ok">venceu</span>' : gv === false ? '<span class="badge no">perdeu</span>' : ''}` : '<span class="muted">sem orientação</span>',
            `<a class="lnk" href="#votacoes/v:${esc(v.id)}">Ver votos</a>`];
        }), 'Nenhuma votação com esses filtros.');
      };
      $('#bc').innerHTML = tabela(['Partido', 'Parlamentares', 'Governismo', 'Coesão'], I.partidos.filter(p => p.membros >= (casa === 'c' ? 2 : 1)).map(p => [`<span class="pdot" style="background:${corPartido(p.partido)}"></span> <b>${esc(p.partido)}</b>`, nf(p.membros), barra(p.governismo), barra(p.coesao)]));
      const pintaP = () => {
        const q = norm($('#fP').value), o = $('#oP').value;
        const xs = Object.entries(I.parlamentares).map(([id, x]) => ({ id, ...x, nome: P[id]?.[0], partido: P[id]?.[1], uf: P[id]?.[2] })).filter(x => !q || norm(`${x.nome} ${x.partido} ${x.uf}`).includes(q))
          .sort((a, b) => o === 'nome' ? String(a.nome).localeCompare(String(b.nome)) : (b[o] ?? -1) - (a[o] ?? -1));
        $('#lp').innerHTML = tabela(['Parlamentar', 'Partido-UF', 'Presença', 'Governismo', 'Fidelidade ao partido'], xs.slice(0, 600).map(x => [`<a href="#votacoes/p:${casa}-${esc(x.id)}"><b>${esc(x.nome)}</b></a>`, `${esc(x.partido)}-${esc(x.uf)}`, pct(x.presenca), x.baseGov ? `${pct(x.governismo)} <small class="muted">(${x.baseGov})</small>` : '—', x.baseFid ? `${pct(x.fidelidade)} <small class="muted">(${x.baseFid})</small>` : '—']));
      };
      ['fV', 'fG'].forEach(i => $('#' + i).addEventListener('input', pintaV)); ['fP', 'oP'].forEach(i => $('#' + i).addEventListener('input', pintaP));
      pintaV(); pintaP();
    }
    const barra = x => x === null || x === undefined ? '—' : `<span class="vbar"><i style="width:${x}%"></i></span> ${pct(x)}`;
    function detalhe(V, comp, id) {
      const v = V.votacoes.find(x => x.id === id);
      if (!v) { $('#vx').innerHTML = vazio('Votação não encontrada. Ela pode ter sido retificada; volte à lista.') + `<p><a href="#votacoes">← Votações nominais</a></p>`; return; }
      const P = V.parlamentares[v.casa], votos = votosCompletos(v, V, comp);
      const ids = Object.keys(votos).filter(i => P[i]);
      const cont = {}; ids.forEach(i => { const k = votos[i][0]; cont[k] = (cont[k] || 0) + 1; });
      // bancadas: orientação do partido, votos e quem contrariou
      const bp = {}; ids.forEach(i => { const p = P[i][1]; (bp[p] ||= []).push(i); });
      const orientDe = p => v.orient?.[chaveVot(p)] || null;
      const contra = ids.filter(i => { const o = orientDe(P[i][1]), c = votos[i][0]; return (o === 'S' || o === 'N') && (c === 'S' || c === 'N') && c !== o; });
      const contraGov = (v.gov === 'S' || v.gov === 'N') ? ids.filter(i => { const c = votos[i][0]; return (c === 'S' || c === 'N') && c !== v.gov; }) : [];
      let agrupar = 'partido', foco = '';
      const gv = govVenceu(v);
      $('#vx').innerHTML = `<p><a href="#votacoes/${v.casa === 'c' ? 'camara' : 'senado'}">← Votações ${v.casa === 'c' ? 'da Câmara' : 'do Senado'}</a></p>
        <div class="card vt-h"><div><small class="muted">${v.casa === 'c' ? 'Câmara dos Deputados' : 'Senado Federal'} · Plenário · ${dt(v.data)}</small>
          <h2 class="mt0">${esc(v.materia || 'Votação')} ${linkExt(v.url, icon('link'))}</h2>
          ${v.objeto ? `<p><b>${esc(v.objeto)}</b></p>` : ''}<p class="muted">${esc(v.descricao)}</p>${v.ementa ? `<p class="sm"><b>Ementa:</b> ${esc(v.ementa)}</p>` : ''}</div>
          <div class="chips"><span class="badge ${v.resultado === 'Aprovado' ? 'ok' : v.resultado === 'Rejeitado' ? 'no' : 'mute'}">${esc(v.resultado || 'Resultado não informado')}</span>
          ${v.gov === 'S' || v.gov === 'N' ? `<span class="badge ${gv ? 'ok' : gv === false ? 'no' : 'mute'}">Governo orientou ${vNome(v.gov)}${gv === true ? ' · venceu' : gv === false ? ' · perdeu' : ''}</span>` : '<span class="badge mute">Sem orientação do governo</span>'}</div></div>
        ${v.secreta ? vazio('Votação secreta: o Senado publica só o placar.') : `
        <div class="stats">${['S', 'N', 'A', 'O', 'P', 'R', 'F'].filter(k => cont[k]).map(k => `<div class="st"><b style="color:${k === 'F' ? 'inherit' : vCor(k)}">${nf(cont[k])}</b><span>${VOTO[k][0]}</span></div>`).join('')}</div>
        <div class="plen-grid"><div class="card plen-card"><div class="controls"><div class="seg" id="ag"><button data-v="partido" class="on">Agrupar por partido</button><button data-v="voto">Agrupar por voto</button></div></div><div id="plen"></div><div class="legend">${['S', 'N', 'A', 'O', 'P', 'R', 'F'].filter(k => cont[k]).map(k => `<span><i class="pdot" style="background:${vCor(k)}"></i>${VOTO[k][0]}</span>`).join('')}</div><p class="muted sm">Passe o mouse sobre uma cadeira para ver o voto; clique para abrir a ficha do parlamentar.</p></div>
        <div class="card"><h3 class="mt0">Por partido</h3><div id="bp"></div></div></div>
        <h2>Contrariaram a orientação do próprio partido (${contra.length})</h2><div class="card">${contra.length ? `<ul class="vt-l">${contra.map(i => `<li><a href="#votacoes/p:${v.casa}-${i}"><b>${esc(P[i][0])}</b></a> ${esc(P[i][1])}-${esc(P[i][2])} votou ${vPill(votos[i])} · partido orientou ${vPill(orientDe(P[i][1]))}</li>`).join('')}</ul>` : '<p class="muted">Ninguém votou contra a orientação do próprio partido (entre os partidos que orientaram Sim ou Não).</p>'}</div>
        ${contraGov.length ? `<details class="card"><summary><b>Votaram contra a orientação do governo (${contraGov.length})</b></summary><p class="sm">${Object.entries(contraGov.reduce((a, i) => { (a[P[i][1]] ||= []).push(i); return a; }, {})).sort((a, b) => b[1].length - a[1].length).map(([p, xs]) => `<b>${esc(p)}</b> (${xs.length}): ${xs.map(i => `<a href="#votacoes/p:${v.casa}-${i}">${esc(P[i][0])}</a>`).join(', ')}`).join('<br>')}</p></details>` : ''}
        ${Object.keys(v.lideres || {}).length ? `<details class="card"><summary><b>Orientações das lideranças</b></summary><p class="sm">${Object.entries(v.lideres).map(([k, c]) => `${esc(k)}: ${vPill(c)}`).join(' &nbsp; ')}</p></details>` : ''}
        <h2>Voto a voto</h2><div class="filters"><input type="search" id="fN" placeholder="Buscar por nome, partido ou UF" aria-label="Buscar parlamentar"><select id="fT"><option value="">Todos os votos</option>${['S', 'N', 'A', 'O', 'F'].filter(k => cont[k]).map(k => `<option value="${k}">${VOTO[k][0]}</option>`).join('')}</select></div><div class="card" id="nn"></div>`}
        <p class="src">Fonte: API de Dados Abertos ${v.casa === 'c' ? 'da Câmara dos Deputados' : 'do Senado Federal'}. ${v.casa === 'c' ? 'A Câmara lista só quem registrou voto; deputados em exercício sem registro aparecem como ausentes.' : ''}</p>`;
      if (v.secreta) return;
      const pinta = () => {
        const Pts = Object.entries(bp).map(([p, xs]) => ({ p, c: xs.length }));
        const ordem = ordenarPartidos(Pts).map(x => x.p);
        const ordV = ['S', 'A', 'O', 'P', 'R', 'F', 'N'];
        const seq = agrupar === 'partido' ? ordem.flatMap(p => bp[p].sort((a, b) => ordV.indexOf(votos[a][0]) - ordV.indexOf(votos[b][0]))) : [...ids].sort((a, b) => ordV.indexOf(votos[a][0]) - ordV.indexOf(votos[b][0]) || ordem.indexOf(P[a][1]) - ordem.indexOf(P[b][1]));
        $('#plen').innerHTML = plenario(seq.map(i => ({ k: i, cor: vCor(votos[i]), on: !foco || P[i][1] === foco, tip: `<b>${esc(P[i][0])}</b><br>${esc(P[i][1])}-${esc(P[i][2])}<br>Votou: <b>${esc(vNome(votos[i]))}</b>${orientDe(P[i][1]) ? `<br>Partido orientou: ${esc(vNome(orientDe(P[i][1])))}` : ''}` })), { centro: '', sub: `${esc(v.resultado || '')} · ${nf(cont.S || 0)} Sim × ${nf(cont.N || 0)} Não` });
        dicas($('#plen')); $('#plen').querySelectorAll('circle[data-k]').forEach(c => c.addEventListener('click', () => { location.hash = `votacoes/p:${v.casa}-${c.dataset.k}`; }));
      };
      $('#bp').innerHTML = `<div class="scroll"><table class="stack tbl"><thead><tr><th>Partido</th><th>Orientou</th><th>Sim</th><th>Não</th><th>Seguiu</th></tr></thead><tbody>${ordenarPartidos(Object.entries(bp).map(([p, xs]) => ({ p, c: xs.length }))).map(({ p }) => {
        const xs = bp[p], c = k => xs.filter(i => votos[i][0] === k).length, o = orientDe(p);
        const base = xs.filter(i => 'SN'.includes(votos[i][0])).length, seg = (o === 'S' || o === 'N') && base ? Math.round(c(o) / base * 100) : null;
        return `<tr data-p="${esc(p)}" class="clic"><td data-label="Partido"><span class="pdot" style="background:${corPartido(p)}"></span> <b>${esc(p)}</b></td><td data-label="Orientou">${vPill(o)}</td><td data-label="Sim">${c('S')}</td><td data-label="Não">${c('N')}</td><td data-label="Seguiu">${seg === null ? '—' : seg + '%'}</td></tr>`; }).join('')}</tbody></table></div><p class="muted sm">Clique num partido para destacá-lo no plenário.</p>`;
      $('#bp').querySelectorAll('tr.clic').forEach(t => t.addEventListener('click', () => { foco = foco === t.dataset.p ? '' : t.dataset.p; $('#bp').querySelectorAll('tr.clic').forEach(x => x.classList.toggle('on', x.dataset.p === foco)); pinta(); }));
      app.querySelectorAll('#ag button').forEach(b => b.addEventListener('click', () => { agrupar = b.dataset.v; app.querySelectorAll('#ag button').forEach(x => x.classList.toggle('on', x === b)); pinta(); }));
      const nominal = () => { const q = norm($('#fN').value), t = $('#fT').value;
        $('#nn').innerHTML = tabela(['Parlamentar', 'Partido-UF', 'Voto', 'Orientação do partido'], ids.filter(i => (!q || norm(P[i].join(' ')).includes(q)) && (!t || votos[i][0] === t)).sort((a, b) => P[a][0].localeCompare(P[b][0])).map(i => [`<a href="#votacoes/p:${v.casa}-${i}">${esc(P[i][0])}</a>`, `${esc(P[i][1])}-${esc(P[i][2])}`, vPill(votos[i]), vPill(orientDe(P[i][1]))])); };
      ['fN', 'fT'].forEach(i => $('#' + i).addEventListener('input', nominal));
      pinta(); nominal();
    }
    function ficha(V, chaveId) {
      const [casa, id] = [chaveId.slice(0, 1), chaveId.slice(2)];
      const p = V.parlamentares[casa]?.[id], ix = V.indices[casa]?.parlamentares?.[id];
      if (!p) { $('#vx').innerHTML = vazio('Parlamentar sem votos registrados no período.'); return; }
      const vs = V.votacoes.filter(v => v.casa === casa && !v.secreta);
      const linhas = vs.map(v => { const c = v.votos[id] || null; const o = v.orient?.[chaveVot(p[1])] || null; return { v, c, o }; }).filter(x => x.c || casa === 'c');
      const contraP = linhas.filter(x => x.c && 'SN'.includes(x.c[0]) && (x.o === 'S' || x.o === 'N') && x.c[0] !== x.o).length;
      $('#vx').innerHTML = `<p><a href="#votacoes/${casa === 'c' ? 'camara' : 'senado'}">← ${casa === 'c' ? 'Deputados' : 'Senadores'}</a></p>
        <div class="card vt-f"><img src="${fotoDe(casa, id)}" alt="" loading="lazy" onerror="this.remove()"><div><small class="muted">${casa === 'c' ? 'Deputado(a) federal' : 'Senador(a)'}</small><h2 class="mt0">${esc(p[0])}</h2><p><span class="pdot" style="background:${corPartido(p[1])}"></span> <b>${esc(p[1])}</b> · ${esc(p[2])}</p></div></div>
        <div class="stats">
          <div class="st"><b>${pct(ix?.presenca)}</b><span>presença</span><small>${ix?.votacoes || 0} votações nominais desde que passou a votar no período</small></div>
          <div class="st"><b>${pct(ix?.governismo)}</b><span>governismo</span><small>votos Sim/Não iguais à orientação do governo (${ix?.baseGov || 0} votações)</small></div>
          <div class="st"><b>${pct(ix?.fidelidade)}</b><span>fidelidade ao partido</span><small>${contraP} voto(s) contra a orientação do partido</small></div>
        </div>
        <h2>Histórico de votos</h2><div class="card">${tabela(['Data', 'Matéria', 'Voto', 'Partido orientou', 'Governo orientou'], linhas.map(({ v, c, o }) => [dt(v.data), `<a href="#votacoes/v:${esc(v.id)}"><b>${esc(v.materia || 'Votação')}</b></a><br><small class="muted">${esc(corta(v.objeto || v.descricao, 140))}</small>`, vPill(c || 'F') + (c && (o === 'S' || o === 'N') && 'SN'.includes(c[0]) && c[0] !== o ? ' <span class="badge no">contra o partido</span>' : ''), vPill(o), vPill(v.gov)]))}</div>
        <p class="src">Índices calculados pelo SIEC a partir dos votos publicados pela ${casa === 'c' ? 'Câmara' : 'Senado'}, desde ${dt(V.inicio, false)}.</p>`;
    }
    await render(); vigiar('votacoes', render, 5 * 60e3);
  }
  const chaveVot = s => { const k = norm(s).toUpperCase().replace(/[^A-Z]/g, ''); return ({ PROGRESSISTAS: 'PP', PODEMOS: 'PODE', UNIAOBRASIL: 'UNIAO' })[k] || k; };

  /* ================= Executivo · ministérios ================= */
  const GRUPOS_MIN = ['Presidência', 'Status de ministério', 'Economia e produção', 'Infraestrutura', 'Social', 'Estado e soberania'];
  async function viewMinisterios() {
    const app = $('#app');
    app.innerHTML = `<span class="tag">Poder Executivo · atualização diária</span><h1>Ministérios</h1>
      <p class="lead">Todos os ministérios e órgãos com status de ministério, com o titular e o segundo em comando (secretário-executivo), partido, formação, estado de origem, instituição de origem e mandato. Quando Lula anuncia o ministro de uma pasta para o mandato que começa em 1º de janeiro de 2027, o nome aparece aqui como próximo ministro.</p>
      <div id="lb"></div><div id="mx"><p class="muted">Carregando…</p></div>`;
    const render = async () => {
      const M = await mon('ministerios'); barraStatus($('#lb'), ['ministerios'], M);
      if (!M) { $('#mx').innerHTML = semDados(); return; }
      const P = M.pastas, prox = P.filter(p => p.proximo);
      const part = {}; P.filter(p => p.titular).forEach(p => { const k = p.titular.partido || 'Não informado'; part[k] = (part[k] || 0) + 1; });
      const partL = Object.entries(part).sort((a, b) => b[1] - a[1]); const mx = Math.max(1, ...partL.map(x => x[1]));
      const ppl = (x, rot) => { if (!x) return `<div class="mn-p vazio"><span class="mn-r">${rot}</span><span class="muted">Não informado nas fontes oficiais.</span></div>`;
          const campos = [['Partido', x.partido], ['Formação', x.formacao], ['Origem (UF)', x.uf], ['Instituição de origem', x.origem], ['Mandato eletivo', x.mandato]];
          const tem = campos.filter(([, v]) => v);
          return `<div class="mn-p"><span class="mn-r">${rot}</span><b>${esc(x.nome)}</b><span class="mn-c">${esc(x.cargo || '')}${x.desde ? ` · desde ${dt(x.desde, false)}` : ''}</span>
          ${tem.length ? `<dl>${(rot === 'Titular' ? campos : tem).map(([k, v]) => `<dt>${k}</dt><dd class="${v ? '' : 'nd'}">${v ? esc(v) : 'não informado'}</dd>`).join('')}</dl>` : '<p class="muted sm" style="margin:0">Perfil ainda não levantado pelas fontes automáticas.</p>'}
          ${x.wikipedia ? `<a class="mn-w" href="${esc(x.wikipedia)}" target="_blank" rel="noopener">Wikipédia</a>` : ''}</div>`; };
      const proxHTML = p => p.proximo ? `<div class="mn-prox ${p.proximo.origemDado === 'deteccao' ? 'det' : ''}">${icon('arrow')}<div><span class="mn-r">Próximo mandato (a partir de 1º/1/2027)</span><b>${esc(p.proximo.nome)}</b>${p.proximo.partido ? ` <span class="pill">${esc(p.proximo.partido)}</span>` : ''} será o próximo titular da pasta.<small>${p.proximo.origemDado === 'deteccao' ? 'Detectado no noticiário, a confirmar' : 'Anúncio confirmado'} em ${dt(p.proximo.anunciadoEm, false)} · ${linkExt(p.proximo.url, esc(p.proximo.fonte || 'fonte'))}</small></div></div>` : '';
      $('#mx').innerHTML = `<div class="stats">
          <div class="st">${icon('landmark', 'si')}<b>${P.filter(p => !p.nova).length}</b><span>pastas hoje</span><small>${P.filter(p => p.nova).length ? `+ ${P.filter(p => p.nova).length} prevista para 2027` : 'ministérios e órgãos com status de ministério'}</small></div>
          <div class="st">${icon('users', 'si')}<b>${P.filter(p => p.titular?.partido && !/^sem partido|não informado/i.test(p.titular.partido)).length}</b><span>titulares filiados a partido</span><small>${P.filter(p => /^sem partido/i.test(p.titular?.partido || '')).length} sem partido</small></div>
          <div class="st">${icon('arrow', 'si')}<b>${prox.length}</b><span>anunciados para 2027</span><small>${prox.filter(p => p.proximo.origemDado === 'curadoria').length} confirmados</small></div>
          <div class="st">${icon('clock', 'si')}<b>${M.eagendasEm ? dt(M.eagendasEm, false).slice(0, 5) : '—'}</b><span>última varredura do e-Agendas</span><small>página do Planalto atualizada em ${esc(M.planaltoAtualizado || '—')}</small></div></div>
        ${prox.length ? `<h2>Próximo mandato · ministros anunciados</h2><div class="mn-anun">${prox.map(p => `<div class="card"><span class="mn-r">${esc(p.curto)}</span><b>${esc(p.proximo.nome)}</b><span class="muted sm">${[p.proximo.partido, p.proximo.origem].filter(Boolean).map(esc).join(' · ')}</span><span class="badge ${p.proximo.origemDado === 'deteccao' ? 'live' : 'ok'}">${p.proximo.origemDado === 'deteccao' ? 'detectado, a confirmar' : 'confirmado'} · ${dt(p.proximo.anunciadoEm, false)}</span></div>`).join('')}</div>` : ''}
        <div class="grid g2"><div class="card"><h3 style="margin-top:0">Titulares por partido</h3><div class="hbars one">${partL.map(([k, n]) => `<div class="hb"><span>${esc(k)}</span><div class="hb-t"><i class="pos" style="left:0;width:${n / mx * 100}%"></i></div><b>${n}</b></div>`).join('')}</div></div>
          <div class="card"><h3 style="margin-top:0">Como esta página se atualiza</h3><ul class="anl-l"><li>Titulares e secretários-executivos: e-Agendas da CGU (preenchido pelas próprias pastas), uma vez por dia, conferido com a página oficial de ministros do Planalto.</li><li>Perfis: Wikipédia (só quando o nome casa por inteiro), dados da Câmara e do Senado para mandatos, e curadoria do SIEC.</li><li>Próximo mandato: anúncios confirmados pela curadoria e anúncios detectados no noticiário a cada coleta.</li></ul></div></div>
        <h2>Pastas</h2>
        <div class="filters"><div class="seg" id="fG"><button data-v="" class="on">Todas</button>${GRUPOS_MIN.map(g => `<button data-v="${g}">${g}</button>`).join('')}</div><input type="search" id="fQ" placeholder="Buscar pasta, nome, partido ou UF" aria-label="Buscar"></div>
        <div id="mlist" class="mn-grid"></div>
        <p class="src">Fontes: ${linkExt('https://www.gov.br/planalto/pt-br/conheca-a-presidencia/ministros-e-ministras', 'Planalto, Ministros e Ministras')}; ${linkExt('https://eagendas.cgu.gov.br/', 'CGU, e-Agendas')}; Wikipédia; Câmara e Senado (dados abertos); curadoria do SIEC (arquivo <code>data/ministerios-curadoria.json</code>).</p>`;
      let g = '';
      const lista = () => {
        const q = norm($('#fQ').value);
        const xs = P.filter(p => (!g || p.grupo === g) && (!q || norm(JSON.stringify([p.nome, p.curto, p.titular, p.segundo, p.proximo?.nome])).includes(q)));
        $('#mlist').innerHTML = xs.map(p => `<article class="card mn ${p.nova ? 'nova' : ''}"><header><a href="${esc(p.site || '#')}" target="_blank" rel="noopener"><b>${esc(p.curto)}</b></a><span class="pill">${esc(p.grupo)}</span></header>
          ${p.nova ? `<p class="muted sm">${esc(p.nota || '')}</p>` : ''}
          ${proxHTML(p)}
          ${p.nova ? '' : ppl(p.titular, 'Titular') + ppl(p.segundo, 'Segundo em comando')}
          ${p.divergencia ? `<p class="mn-div">${icon('alert')}${esc(p.divergencia)}</p>` : ''}</article>`).join('') || '<p class="muted">Nada com esses filtros.</p>';
      };
      app.querySelectorAll('#fG button').forEach(b => b.addEventListener('click', () => { g = b.dataset.v; app.querySelectorAll('#fG button').forEach(x => x.classList.toggle('on', x === b)); lista(); }));
      $('#fQ').addEventListener('input', lista); lista();
    };
    await render(); vigiar('ministerios', render, 10 * 60e3);
  }

  /* ================= página inicial: sismograma e leituras ================= */
  function sismograma(dias) {
    const W = 520, H = 170, mid = 92, n = dias.length, passo = W / n, mx = Math.max(1, ...dias.map(d => d.docs)), ms = Math.max(1, ...dias.map(d => d.sensiveis));
    let pts = [], seed = 7; const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    dias.forEach((d, i) => { const a = d.docs ? 6 + 62 * Math.sqrt(d.docs / mx) : 1.2; const k = 7; for (let j = 0; j < k; j++) { const x = i * passo + (j + 0.5) * passo / k; const s = j % 2 ? -1 : 1; pts.push(`${x.toFixed(1)},${(mid - s * a * (0.45 + 0.55 * rnd())).toFixed(1)}`); } });
    const sens = dias.map((d, i) => d.sensiveis ? `<line x1="${(i + 0.5) * passo}" x2="${(i + 0.5) * passo}" y1="${H - 4}" y2="${H - 4 - 26 * d.sensiveis / ms}" class="sg-s"/>` : '').join('');
    const pico = dias.reduce((a, d, i) => d.docs > (dias[a]?.docs || 0) ? i : a, 0);
    const lab = i => { const [, m, dd] = dias[i].d.split('-'); return `${dd}/${m}`; };
    const grade = [0, 1, 2, 3].map(k => `<line x1="${k * W / 3}" x2="${k * W / 3}" y1="8" y2="${H - 2}" class="sg-g"/>`).join('');
    return { svg: `<svg viewBox="0 0 ${W} ${H + 16}" role="img" aria-label="Sismograma: notícias e falas por dia nos últimos 30 dias">${grade}<path class="sg-base" d="M0 ${mid} H${W}"/><polyline class="sg-l" points="${pts.join(' ')}"/>${sens}
      ${dias[pico].docs ? `<circle cx="${(pico + 0.5) * passo}" cy="${mid - 6 - 62 * Math.sqrt(dias[pico].docs / mx)}" r="4" class="sg-p"/>` : ''}
      <text x="2" y="${H + 14}" class="sg-t">${lab(0)}</text><text x="${W / 2}" y="${H + 14}" text-anchor="middle" class="sg-t">${lab(Math.floor(n / 2))}</text><text x="${W - 2}" y="${H + 14}" text-anchor="end" class="sg-t">hoje</text></svg>`, pico: dias[pico] };
  }
  async function heroVivo(fig, leit) {
    if (!fig) return;
    const [A, F, X, I] = await Promise.all([mon('analise'), mon('falas'), mon('atos'), fetch('analises/indice.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null)]);
    if (A?.atividade?.length) {
      const { svg, pico } = sismograma(A.atividade);
      fig.querySelector('.sg-plot').innerHTML = svg;
      const tot = A.atividade.reduce((a, d) => a + d.docs, 0), sens = A.atividade.reduce((a, d) => a + d.sensiveis, 0);
      fig.querySelector('.sg-pico').innerHTML = pico.docs ? `Pico em ${dt(pico.d, false).slice(0, 5)}: ${pico.docs} notícias e falas${pico.sensiveis ? `, ${pico.sensiveis} com sinais sensíveis` : ''} · <a href="#falas">ver as falas</a>` : '';
      fig.querySelector('figcaption span').textContent = `${nf(tot)} notícias e falas em 30 dias · ${nf(sens)} com sinais sensíveis`;
    } else fig.querySelector('figcaption span').textContent = 'a coleta contínua começa a desenhar o gráfico em instantes';
    if (!leit) return;
    const ed = async (sub, ok) => { for (const e of (I?.subsecoes?.[sub]?.edicoes || [])) { const j = await fetch(`analises/${sub}/${e.id}.json`, { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null); if (j && ok(j)) return j; } return null; };
    const h = await ed('historia', j => j.registro?.taxaVitoria !== null && j.registro?.taxaVitoria !== undefined);
    const f = await ed('foresight', () => true);
    const sete = d => Date.now() - new Date(d.length === 10 ? d + 'T12:00:00' : d) < 7 * 864e5;
    const falas7 = F ? F.itens.filter(x => sete(x.data)) : null, atos7 = X ? X.itens.filter(x => sete(x.data)) : null;
    const sd = f?.indicadores?.find(i => /destaque|acesos/.test(i.rotulo));
    const mes = id => { const [a, m] = id.split('-'); return `${['jan.', 'fev.', 'mar.', 'abr.', 'maio', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'][+m - 1]} ${a}`; };
    const card = (href, ic, val, rot, sub) => `<a class="st" role="listitem" href="${href}">${icon(ic, 'si')}<b>${val}</b><span>${rot}</span><small>${sub}</small></a>`;
    leit.innerHTML = card('#historia', 'landmark', h ? `${h.registro.taxaVitoria}%` : '—', 'Vitória do governo na Câmara', h ? `${h.registro.votacoes} votações nominais · ${mes(h.id)}` : 'votações nominais do mês')
      + card('#foresight', 'alert', sd ? `${sd.valor}` : '—', 'Sinais de alerta em destaque', f ? `de 7 do manual · ${mes(f.id)}` : 'de 7 do manual')
      + card('#falas', 'mic', falas7 ? nf(falas7.length) : '—', 'Falas do governo', falas7 ? `últimos 7 dias · ${nf(falas7.filter(x => x.atores.some(a => /Presidente/.test(a))).length)} do presidente` : 'últimos 7 dias')
      + card('#atos', 'scroll', atos7 ? nf(atos7.length) : '—', 'Atos normativos', atos7 ? `últimos 7 dias · ${nf(atos7.filter(a => a.tipo === 'Medida Provisória').length)} MPs` : 'últimos 7 dias');
  }

  window.SISMO = { heroVivo, views: { votacoes: viewVotacoes, ministerios: viewMinisterios, congresso: viewCongresso, composicao: viewComposicao, legislativo: viewLegislativo, falas: viewFalas, atos: viewAtos }, aoVivo, saiu() {}, plenario, util: { dicas, corPartido, ordenarPartidos, mon, chave, esc, nf, dt, norm } };
})();
