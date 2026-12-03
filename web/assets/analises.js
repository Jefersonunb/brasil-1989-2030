/* SIEC · análises mensais nas subseções de Análise (Série histórica, Atores, Conjuntura e
   foresight, Geopolítica e soberania, Estado, plataformas e método). Cada subseção mostra, no alto,
   a edição mais completa e atual e, logo abaixo, a biblioteca de edições com filtro por período. */
(function () {
  'use strict';
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const icon = (n, cls = 'i') => `<svg class="${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const nf = v => typeof v === 'number' ? v.toLocaleString('pt-BR') : esc(v ?? '—');
  const dt = iso => { if (!iso) return '—'; const d = new Date(String(iso).length === 10 ? iso + 'T12:00:00' : iso); return isNaN(d) ? esc(iso) : d.toLocaleDateString('pt-BR'); };
  const MESES = ['jan.', 'fev.', 'mar.', 'abr.', 'maio', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'];
  const mesCurto = id => { const [a, m] = id.split('-'); return `${MESES[+m - 1]} ${a}`; };
  const cap = s => String(s || '').charAt(0).toUpperCase() + String(s || '').slice(1);
  const SUBS = ['historia', 'atores', 'foresight', 'geopolitica', 'teoria'];
  const link = e => e?.url ? `<a href="${esc(e.url)}" target="_blank" rel="noopener">${esc(e.titulo)}</a>` : esc(e?.titulo || '');
  const ev = xs => (xs || []).length ? `<ul class="anl-ev">${xs.map(e => `<li>${link(e)}<span>${dt(e.data)}${e.fonte ? ' · ' + esc(e.fonte) : ''}</span></li>`).join('')}</ul>` : '';
  const varTxt = (v, suf = '') => v === null || v === undefined ? '' : `<span class="anl-var ${v > 0 ? 'up' : v < 0 ? 'down' : ''}">${v > 0 ? '+' : ''}${String(v).replace('.', ',')}${suf}</span>`;

  let indice = null;
  async function json(url) { try { const r = await fetch(url, { cache: 'no-cache' }); return r.ok ? await r.json() : null; } catch { return null; } }
  async function carregarIndice() { if (!indice || Date.now() - indice.t > 60e3) indice = { t: Date.now(), d: await json('analises/indice.json') }; return indice.d; }

  /* ---------- blocos ---------- */
  function spark(vals, w = 90, h = 26) {
    const v = vals.map(x => typeof x === 'number' ? x : null), ok = v.filter(x => x !== null); if (ok.length < 2) return '';
    const mn = Math.min(...ok), mx = Math.max(...ok), sx = i => 3 + i * (w - 6) / (v.length - 1), sy = x => h - 3 - (mx === mn ? (h - 6) / 2 : (x - mn) / (mx - mn) * (h - 6));
    const pts = v.map((x, i) => x === null ? null : `${sx(i).toFixed(1)},${sy(x).toFixed(1)}`).filter(Boolean).join(' ');
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline points="${pts}"/><circle cx="${sx(v.length - 1)}" cy="${sy(ok.at(-1))}" r="2.6"/></svg>`;
  }
  function bloco(b) {
    const cab = `<h3>${esc(b.titulo)}</h3>${b.nota ? `<p class="muted sm">${esc(b.nota)}</p>` : ''}`;
    const L = b.linhas || [];
    if (b.tipo === 'alertas') return `<div class="card anl-b">${cab}<div class="scroll"><table class="stack tbl"><thead><tr><th>Sinal</th><th>Limiar do manual</th><th>No mês</th><th>Atenção</th><th>Evidências</th></tr></thead><tbody>${L.map(l => `<tr class="${l.aceso ? 'aceso' : ''}"><td data-label="Sinal"><b>${esc(l.sinal)}</b><br><small class="muted">${esc(l.indicador)}</small></td><td data-label="Limiar">${esc(l.limiar)}</td><td data-label="No mês">${l.medida ? esc(l.medida) : `${l.mencoes} menções ${varTxt(l.variacao, '%')}`}</td><td data-label="Situação">${({ limiar: '<span class="badge no">Limiar cruzado</span>', dentro: '<span class="badge ok">Dentro da meta</span>', destaque: '<span class="badge no">Em destaque</span>', citado: '<span class="badge live">Citado</span>' })[l.estado || (l.aceso ? 'destaque' : l.mencoes ? 'citado' : 'sem')] || '<span class="badge mute">Sem menções</span>'}</td><td data-label="Evidências">${ev(l.evidencias)}</td></tr>`).join('')}</tbody></table></div></div>`;
    if (b.tipo === 'cenarios') return `<div class="card anl-b">${cab}<div class="anl-cen">${L.map(l => `<div class="${l.pressao ? 'on' : ''}"><b>${esc(l.cenario)}</b><span class="dots">${'●'.repeat(l.pressao)}${'○'.repeat(Math.max(0, 3 - l.pressao))}</span><small>${esc(l.sinais)}</small></div>`).join('')}</div></div>`;
    if (b.tipo === 'barras' || b.tipo === 'eixos') { const mx = Math.max(1, ...L.map(l => l[b.campo || 'mencoes'] || 0)); return `<div class="card anl-b">${cab}<div class="hbars one">${L.map(l => `<div class="hb"><span title="${esc(l[b.rotulo || 'nome'])}">${esc(l[b.rotulo || 'nome'])}</span><div class="hb-t"><i class="pos" style="left:0;width:${(l[b.campo || 'mencoes'] || 0) / mx * 100}%"></i></div><b>${l[b.campo || 'mencoes'] || 0}</b></div>`).join('')}</div>${b.tipo === 'eixos' ? L.filter(l => l.evidencias?.length).slice(0, 3).map(l => `<h4>${esc(l.nome)}</h4>${ev(l.evidencias)}`).join('') : ''}</div>`; }
    if (b.tipo === 'fracos') return `<div class="card anl-b">${cab}${L.length ? `<ul class="anl-fr">${L.map(l => `<li><b>${esc(l.sinal)}</b> <span class="badge ${/negativa|ruptura$/i.test(l.tipo) ? 'no' : 'live'}">${esc(l.tipo)}</span> <span class="muted sm">${l.mencoes} menções</span><span class="ia-a"><b>Resposta preparada:</b> ${esc(l.resposta)}</span>${ev(l.evidencias)}</li>`).join('')}</ul>` : '<p class="muted">Nenhum sinal fraco com evidência no mês.</p>'}</div>`;
    if (b.tipo === 'ipe') return `<div class="card anl-b">${cab}<div class="scroll"><table class="stack tbl"><thead><tr><th>Ator</th><th>Rede</th><th>IPE do manual</th><th>Visibilidade no mês</th><th>IPE do mês</th><th>Variação</th></tr></thead><tbody>${L.map(l => `<tr><td data-label="Ator"><b>${esc(l.nome)}</b></td><td data-label="Rede"><span class="rede r-${esc(l.rede)}">${esc(l.rede)}</span></td><td data-label="IPE do manual">${l.ipe}</td><td data-label="Visibilidade"><span class="vbar"><i style="width:${l.visibilidade}%"></i></span> ${l.mencoes}</td><td data-label="IPE do mês"><b>${l.ipeMes}</b></td><td data-label="Variação">${varTxt(l.delta)}</td></tr>`).join('')}</tbody></table></div></div>`;
    if (b.tipo === 'redes') return `<div class="card anl-b">${cab}<div class="anl-redes">${L.map(l => `<div><span class="rede r-${esc(l.rede)}">${esc(l.rede)}</span><div class="rb"><i style="width:${l.peso}%"></i><em style="left:${l.manual}%" title="Manual: ${l.manual}%"></em></div><b>${String(l.peso).replace('.', ',')}%</b><small class="muted">manual ${String(l.manual).replace('.', ',')}%</small></div>`).join('')}</div></div>`;
    if (b.tipo === 'tabela') return `<div class="card anl-b">${cab}<div class="scroll"><table class="stack tbl"><thead><tr>${b.cabecalho.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${L.map(r => `<tr>${r.map((c, i) => `<td data-label="${esc(b.cabecalho[i])}">${nf(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;
    if (b.tipo === 'serie') return `<div class="card anl-b">${cab}<div class="scroll"><table class="stack tbl serie"><thead><tr><th>Mês</th>${b.colunas.map(([k, n]) => `<th>${esc(n)}${spark(L.map(r => r[k]))}</th>`).join('')}</tr></thead><tbody>${L.slice().reverse().map(r => `<tr><td data-label="Mês"><b>${mesCurto(r.mes)}</b></td>${b.colunas.map(([k, n]) => `<td data-label="${esc(n)}">${r[k] === null || r[k] === undefined ? '—' : nf(r[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;
    if (b.tipo === 'votacoes') return `<div class="card anl-b">${cab}${L.length ? `<div class="scroll"><table class="stack tbl"><thead><tr><th>Data</th><th>Votação</th><th>Governo orientou</th><th>Placar</th><th>Resultado para o governo</th></tr></thead><tbody>${L.map(v => `<tr><td data-label="Data">${dt(v.data)}</td><td data-label="Votação">${esc(v.descricao)}</td><td data-label="Orientação">${esc(v.orient)}</td><td data-label="Placar">${esc(v.placar || '—')}</td><td data-label="Resultado">${v.vitoria ? '<span class="badge ok">Vitória</span>' : '<span class="badge no">Derrota</span>'}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">Sem votações nominais com orientação do governo no período.</p>'}</div>`;
    if (b.tipo === 'lista') return `<div class="card anl-b">${cab}${L.length ? ev(L) : '<p class="muted">Nada no período.</p>'}</div>`;
    return '';
  }

  /* ---------- edição ---------- */
  function edicaoHTML(e, destaque) {
    const n = e.narrativa || {};
    const st = e.status === 'fechada' ? `<span class="badge ok">Edição fechada</span>` : `<span class="badge live">Em andamento · até ${dt(e.periodo.ate)}</span>`;
    return `<div class="anl-cab"><div><span class="anl-k">${destaque ? 'Análise mais completa e atual' : 'Edição da biblioteca'}</span><h2>${esc(cap(e.titulo.split(' · ')[1] || e.titulo))}</h2></div>${st}</div>
      <p class="muted sm">${dt(e.periodo.de)} a ${dt(e.periodo.ate)} · ${e.base?.documentos || 0} documentos (${e.base?.noticias || 0} notícias, ${e.base?.falas || 0} falas, ${e.base?.atos || 0} atos, ${e.base?.votacoes || 0} votações nominais) · ${esc(n.autor || '')} · atualizada em ${dt(e.geradoEm)}${e.anterior ? ` · comparada com ${mesCurto(e.anterior)}` : ''}</p>
      ${e.nota ? `<p class="anl-nota">${icon('alert')}${esc(e.nota)}</p>` : ''}
      <div class="card ia-card"><p class="ia-s">${esc(n.sintese || '')}</p></div>
      <div class="stats anl-ind">${(e.indicadores || []).map(i => `<div class="st"><b>${typeof i.valor === 'number' ? nf(i.valor) + (i.unidade === '%' ? '%' : '') : esc(i.valor ?? '—')}</b><span>${esc(i.rotulo)}</span><small>${[i.unidade && i.unidade !== '%' ? esc(i.unidade) : '', i.nota ? esc(i.nota) : ''].filter(Boolean).join(' · ')} ${varTxt(i.variacao)}</small></div>`).join('')}</div>
      ${(n.leitura || []).length || (n.implicacoes || []).length ? `<div class="grid g2"><div class="card"><h3 style="margin-top:0">Leitura</h3><ul class="anl-l">${(n.leitura || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><div class="card"><h3 style="margin-top:0">Implicações para a estratégia</h3><ul class="anl-l">${(n.implicacoes || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>` : ''}
      ${(e.blocos || []).map(bloco).join('')}
      ${(e.fontes || []).length ? `<div class="card anl-b"><h3>Fontes consultadas pela equipe</h3>${ev(e.fontes)}</div>` : ''}`;
  }

  /* ---------- biblioteca ---------- */
  function biblioteca(sub, info, aberta, aoAbrir) {
    const eds = info?.edicoes || [];
    const meses = [...new Set(eds.map(e => e.id))].sort();
    const opt = (sel) => meses.map(m => `<option value="${m}" ${m === sel ? 'selected' : ''}>${mesCurto(m)}</option>`).join('');
    const el = document.createElement('div'); el.className = 'anl-bib';
    el.innerHTML = `<h3>${icon('layers')}Biblioteca de análises <small class="muted">${eds.length} ${eds.length === 1 ? 'edição' : 'edições'} + base do manual</small></h3>
      <div class="filters"><label class="chk">De <select id="bDe">${opt(meses[0])}</select></label><label class="chk">Até <select id="bAte">${opt(meses.at(-1))}</select></label>
        <select id="bSt" aria-label="Situação"><option value="">Todas</option><option value="fechada">Só fechadas</option><option value="parcial">Em andamento</option></select>
        <div class="seg" id="bRap"><button data-n="3">3 meses</button><button data-n="6">6 meses</button><button data-n="12">12 meses</button><button data-n="0" class="on">Tudo</button></div></div>
      <div class="bib-l"></div>`;
    const lista = () => {
      const de = el.querySelector('#bDe').value, ate = el.querySelector('#bAte').value, st = el.querySelector('#bSt').value;
      const xs = eds.filter(e => (!de || e.id >= de) && (!ate || e.id <= ate) && (!st || e.status === st));
      el.querySelector('.bib-l').innerHTML = xs.map(e => `<button class="bib-i ${e.id === aberta ? 'on' : ''}" data-id="${e.id}"><span class="bib-m">${mesCurto(e.id)}</span><span class="bib-t"><b>${cap(e.rotulo)}</b> ${e.status === 'fechada' ? '<span class="badge ok">fechada</span>' : `<span class="badge live">em andamento · ${e.dias} dias</span>`}<small>${esc(e.sintese)}</small><small class="muted">${e.documentos} documentos · ${esc(e.autor)}</small></span></button>`).join('') +
        `<a class="bib-i base" href="#" data-base="1"><span class="bib-m">out. 2026</span><span class="bib-t"><b>Base do manual</b> <span class="badge mute">referência</span><small>Diagnóstico de outubro de 2026, publicado no manual: o conteúdo abaixo desta biblioteca.</small></span></a>` + (xs.length ? '' : '<p class="muted">Nenhuma edição no período escolhido.</p>');
      el.querySelectorAll('.bib-i[data-id]').forEach(b => b.addEventListener('click', () => aoAbrir(b.dataset.id)));
      el.querySelector('[data-base]').addEventListener('click', e => { e.preventDefault(); document.getElementById('anlBase')?.scrollIntoView({ behavior: 'smooth' }); });
    };
    ['#bDe', '#bAte', '#bSt'].forEach(s => el.querySelector(s).addEventListener('change', () => { el.querySelectorAll('#bRap button').forEach(x => x.classList.remove('on')); lista(); }));
    el.querySelectorAll('#bRap button').forEach(b => b.addEventListener('click', () => {
      el.querySelectorAll('#bRap button').forEach(x => x.classList.toggle('on', x === b));
      const n = +b.dataset.n; el.querySelector('#bAte').value = meses.at(-1) || ''; el.querySelector('#bDe').value = n ? (meses[Math.max(0, meses.length - n)] || meses[0]) : meses[0]; lista();
    }));
    lista();
    return el;
  }

  async function painel(sub) {
    const app = document.getElementById('app'); if (!app || !SUBS.includes(sub)) return;
    const sec = document.createElement('section'); sec.className = 'anl'; sec.setAttribute('aria-label', 'Análise mensal');
    sec.innerHTML = `<p class="muted">Carregando a análise do mês…</p>`;
    const ref = app.querySelector(':scope > .ph-about') || app.querySelector(':scope > .page-head') || app.querySelector('.lead') || app.querySelector('h1');
    ref.after(sec);
    const base = document.createElement('h2'); base.id = 'anlBase'; base.className = 'anl-base'; base.innerHTML = `${icon('file')}Base do manual · outubro de 2026`;
    sec.after(base);
    const idx = await carregarIndice(); const info = idx?.subsecoes?.[sub];
    if (!info || !info.destaque) { sec.innerHTML = `<div class="card empty">${icon('clock')}<p>A primeira análise mensal desta subseção ainda está sendo gerada. Ela é atualizada todo mês a partir do noticiário, das falas do governo, dos atos e das votações.</p></div>`; return; }
    const abrir = async (id, destaque) => {
      const e = await json(`analises/${sub}/${id}.json`);
      if (!e) { sec.querySelector('.anl-ed').innerHTML = '<p class="muted">Não foi possível abrir esta edição.</p>'; return; }
      sec.querySelector('.anl-ed').innerHTML = edicaoHTML(e, destaque) + (destaque ? '' : `<button class="hbtn line sm anl-volta">${icon('arrow')}Voltar à análise mais atual</button>`);
      sec.querySelector('.anl-volta')?.addEventListener('click', () => abrir(info.destaque, true));
      sec.querySelector('.anl-bib')?.replaceWith(biblioteca(sub, info, id, x => abrir(x, x === info.destaque)));
      if (!destaque) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    sec.innerHTML = `<div class="anl-ed"></div><div class="anl-bib"></div>`;
    await abrir(info.destaque, true);
  }

  window.SISMO = window.SISMO || {};
  window.SISMO.analise = painel;
  window.SISMO.SUBS_ANALISE = SUBS;
})();
