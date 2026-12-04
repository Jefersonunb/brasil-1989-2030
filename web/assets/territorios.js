/* SIEC · Territórios: painéis de estados e municípios.
   Reúne, para cada recorte, o que o SIEC já coleta (Congresso, votações, ministérios, falas) e as bases
   públicas do IBGE (localidades e população) e do TSE (eleições de 2024 e 2026). */
(function () {
  const U = () => window.SISMO.util;
  const D = window.DATA;
  const icon = (n, c = 'i') => `<svg class="${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const app = () => document.getElementById('app');
  const nf = n => Number(n || 0).toLocaleString('pt-BR');
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const pct = v => String(v).replace('.', ',') + '%';
  let MUN = null;
  const municipios = async () => { if (MUN) return MUN; const r = await fetch('data/municipios.json'); const d = await r.json(); MUN = { ...d, lista: d.municipios.map(m => ({ ibge: m[0], nome: m[1], uf: m[2], imediata: m[3], intermediaria: m[4], prefeito: m[5] && { nome: m[5][0], partido: m[5][1], turno: m[5][2], genero: m[5][3], ocupacao: m[5][4], coligacao: m[5][5] }, vereadores: m[6] || [], pop: m[7], n: norm(m[1]) })) }; return MUN; };
  let C27 = null; const congresso2027 = async () => C27 ||= await fetch('data/congresso2027.json').then(r => r.json()).catch(() => null);
  const ESTADOS = Object.fromEntries((D.estados || []).map(e => [e.uf, e]));
  const REG = { N: 'Norte', NE: 'Nordeste', CO: 'Centro-Oeste', SE: 'Sudeste', S: 'Sul' };
  const MOSAICO = { RR: [1, 0], AP: [3, 0], AC: [0, 1], AM: [1, 1], PA: [2, 1], MA: [3, 1], CE: [4, 1], RN: [5, 1], RO: [1, 2], MT: [2, 2], TO: [3, 2], PI: [4, 2], PB: [5, 2], MS: [2, 3], GO: [3, 3], BA: [4, 3], PE: [5, 3], SP: [2, 4], DF: [3, 4], MG: [4, 4], AL: [5, 4], PR: [2, 5], RJ: [3, 5], ES: [4, 5], SE: [5, 5], SC: [2, 6], RS: [2, 7] };

  // barras horizontais de partidos (cores do SIEC)
  const barrasPartido = (pares, total, max = 12) => { const top = pares.slice(0, max), resto = pares.slice(max).reduce((a, [, n]) => a + n, 0);
    const linhas = [...top, ...(resto ? [['Outros', resto]] : [])];
    const m = Math.max(1, ...linhas.map(([, n]) => n));
    return `<div class="tb-bars">${linhas.map(([p, n]) => `<div class="tb-r"><span class="tb-p"><i class="pdot" style="background:${p === 'Outros' ? '#9AA3AE' : U().corPartido(p)}"></i>${U().esc(p)}</span><span class="tb-b"><i style="width:${n / m * 100}%;background:${p === 'Outros' ? '#9AA3AE' : U().corPartido(p)}"></i></span><span class="tb-n">${n}${total ? ` <small>${Math.round(n / total * 100)}%</small>` : ''}</span></div>`).join('')}</div>`; };
  const contar = (xs, f) => Object.entries(xs.reduce((o, x) => { const k = f(x); if (k) o[k] = (o[k] || 0) + 1; return o; }, {})).sort((a, b) => b[1] - a[1]);
  const cabec = (tag, titulo, lead) => `<span class="tag">${tag}</span><h1>${titulo}</h1><p class="lead">${lead}</p>`;
  const proximas = itens => `<div class="card tr-prox"><h3>${icon('layers')} Próximas camadas deste painel</h3><ul>${itens.map(i => `<li>${i}</li>`).join('')}</ul><p class="muted sm">Em implantação: entram no painel à medida que os coletores de cada fonte forem ativados.</p></div>`;

  /* ======================= ESTADOS ======================= */
  async function viewEstados(arg) {
    const uf = String(arg || '').toUpperCase();
    app().innerHTML = cabec('Territórios · estados', 'Estados', 'Painel de cada unidade da Federação: governo estadual, resultado eleitoral, bancada no Congresso e como ela vota, presença na Esplanada, prefeituras e o que se fala sobre o estado. Escolha um estado no mosaico.') + `<div id="tr"><p class="muted">Carregando…</p></div>`;
    const [M, comp, vot, min, fal, c27] = await Promise.all([municipios(), U().mon('composicao'), U().mon('votacoes'), U().mon('ministerios'), U().mon('falas'), congresso2027()]);
    const el = document.getElementById('tr'); if (!el) return;
    const porUF = {}; M.lista.forEach(m => { const x = (porUF[m.uf] ||= { pop: 0, n: 0, pt: {} }); x.pop += m.pop || 0; x.n++; if (m.prefeito) x.pt[m.prefeito.partido] = (x.pt[m.prefeito.partido] || 0) + 1; });
    const mosaico = `<svg class="tr-mos" viewBox="0 0 ${6 * 58} ${8 * 58}" role="img" aria-label="Escolha um estado">${Object.entries(MOSAICO).map(([u, [c, l]]) => { const e = ESTADOS[u], x = c * 58, y = l * 58, on = u === uf;
      return `<a href="#estados/${u}" aria-label="${U().esc(e?.nome || u)}"><g class="tr-t${on ? ' on' : ''}" data-tip="<b>${U().esc(e?.nome || u)}</b><br>Governador: ${U().esc(e?.governador || '—')} (${U().esc(e?.partidoGov || '')})<br>${e?.govAliado ? 'Governo estadual aliado ao federal' : 'Governo estadual não aliado'}"><rect x="${x}" y="${y}" width="54" height="54" rx="10" class="${e?.govAliado ? 'al' : 'op'}"/><text x="${x + 27}" y="${y + 24}" text-anchor="middle">${u}</text><text x="${x + 27}" y="${y + 41}" text-anchor="middle" class="tr-s">${U().esc(e?.partidoGov || '')}</text></g></a>`; }).join('')}</svg>`;
    const lado = `<div class="card tr-sel">${mosaico}<div class="xlegenda"><span><i class="tr-al"></i>governador aliado ao governo federal</span><span><i class="tr-op"></i>não aliado</span></div></div>`;
    if (!ESTADOS[uf]) {
      const aliados = D.estados.filter(e => e.govAliado).length;
      const tab = D.estados.slice().sort((a, b) => a.nome.localeCompare(b.nome)).map(e => [`<a href="#estados/${e.uf}"><b>${U().esc(e.nome)}</b></a>`, REG[e.regiao] || e.regiao, `${U().esc(e.governador)} <small class="muted">${U().esc(e.partidoGov)}</small>`, e.govAliado ? '<span class="badge ok">aliado</span>' : '<span class="badge mute">não aliado</span>', `Lula ${pct(e.lula2t)}`, nf(porUF[e.uf]?.n)]);
      el.innerHTML = `<div class="tr-g">${lado}<div><div class="stats"><div class="st">${icon('map', 'si')}<b>27</b><span>unidades da Federação</span></div><div class="st">${icon('landmark', 'si')}<b>${aliados}</b><span>governadores aliados ao governo federal</span></div><div class="st">${icon('users', 'si')}<b>${nf(M.lista.length)}</b><span>municípios</span><small>população estimada ${nf(M.lista.reduce((a, m) => a + (m.pop || 0), 0))} (IBGE ${M.populacaoAno})</small></div></div>
        <div class="card"><div class="scroll"><table class="stack tbl"><thead><tr><th>Estado</th><th>Região</th><th>Governador</th><th>Relação</th><th>2º turno 2026</th><th>Municípios</th></tr></thead><tbody>${tab.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div></div></div>`;
      U().dicas(el); return;
    }
    const e = ESTADOS[uf], P = porUF[uf] || { pop: 0, n: 0, pt: {} };
    const dep = (comp?.camara?.membros || []).filter(m => m.uf === uf), sen = (comp?.senado?.membros || []).filter(m => m.uf === uf);
    const dep27 = (c27?.camara || []).filter(m => m.uf === uf), sen27 = (c27?.senado || []).filter(m => m.uf === uf);
    // governismo da bancada na Câmara (votações nominais)
    const I = vot?.indices?.c?.parlamentares || {}, PC = vot?.parlamentares?.c || {};
    const ids = Object.keys(PC).filter(id => PC[id][2] === uf && I[id]?.baseGov >= 2);
    const gov = ids.length ? Math.round(ids.reduce((a, id) => a + I[id].governismo, 0) / ids.length) : null;
    const ordG = ids.slice().sort((a, b) => I[b].governismo - I[a].governismo);
    const minis = (min?.pastas || []).flatMap(p => [['ministro(a)', p.titular], ['secretário(a)-executivo(a)', p.segundo]].filter(([, x]) => x?.uf === uf).map(([papel, x]) => ({ papel, nome: x.nome, pasta: p.curto, partido: x.partido })));
    const re = new RegExp(`\\b(${[e.nome, ...(uf === 'DF' ? ['Brasília'] : [])].map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`, 'i');
    const falas = (fal?.itens || []).filter(x => re.test(`${x.titulo} ${x.resumo || ''}`)).slice(0, 8);
    const capital = M.lista.filter(m => m.uf === uf).sort((a, b) => (b.pop || 0) - (a.pop || 0));
    const prefPT = contar(M.lista.filter(m => m.uf === uf && m.prefeito), m => m.prefeito.partido);
    el.innerHTML = `<div class="tr-g">${lado}<div>
      <div class="card tr-h"><div><small class="muted">${REG[e.regiao] || e.regiao} · ${nf(P.n)} municípios · população estimada ${nf(P.pop)} (IBGE ${M.populacaoAno})</small><h2 class="mt0">${U().esc(e.nome)}</h2>
        <p><b>Governador:</b> ${U().esc(e.governador)} (${U().esc(e.partidoGov)}) ${e.govAliado ? '<span class="badge ok">aliado ao governo federal</span>' : '<span class="badge mute">não aliado ao governo federal</span>'}</p></div>
        <div class="tr-vt"><span>2º turno de 2026</span><div class="tr-vb"><i style="width:${e.lula2t}%"></i></div><small><b>Lula ${pct(e.lula2t)}</b> · Flávio ${pct(e.flavio2t)}</small><small class="muted">1º turno: ${U().esc(e.vencedor1t)} venceu com ${pct(e.pctVencedor1t)}</small></div></div>
      <div class="stats"><div class="st">${icon('seats', 'si')}<b>${dep.length}</b><span>deputados federais em exercício</span></div><div class="st">${icon('landmark', 'si')}<b>${sen.length}</b><span>senadores em exercício</span></div>
        <div class="st">${icon('vote', 'si')}<b>${gov === null ? '—' : gov + '%'}</b><span>governismo médio da bancada</span><small>${ids.length} deputados com votos registrados</small></div><div class="st">${icon('building', 'si')}<b>${minis.length}</b><span>na cúpula da Esplanada</span><small>ministros e secretários-executivos do estado</small></div></div>
      <div class="grid g2">
        <div class="card"><h3>Bancada federal hoje</h3>${dep.length ? barrasPartido(contar(dep, m => m.partido), dep.length) : '<p class="muted">Sem dados de composição.</p>'}<p class="sm"><b>Senadores:</b> ${sen.map(s => `${U().esc(s.nome)} (${U().esc(s.partido)})`).join(', ') || '—'}</p></div>
        <div class="card"><h3>Bancada eleita para 2027</h3>${dep27.length ? barrasPartido(contar(dep27, m => m.partido), dep27.length) : '<p class="muted">—</p>'}<p class="sm"><b>Senado em 2027:</b> ${sen27.map(s => `${U().esc(s.nome)} (${U().esc(s.partido)})`).join(', ') || '—'}</p></div>
      </div>
      ${ids.length ? `<div class="card"><h3>Como a bancada vota</h3><p class="muted sm">Governismo de cada deputado do estado nas votações nominais da Câmara desde 26/10/2026. Clique para abrir a ficha.</p><div class="tr-gv">${ordG.map(id => `<a href="#votacoes/p:c-${id}" class="tr-gp" data-tip="<b>${U().esc(PC[id][0])}</b> ${U().esc(PC[id][1])}<br>Governismo ${I[id].governismo}% · fidelidade ${I[id].fidelidade ?? '—'}%"><span>${U().esc(PC[id][0])} <small class="muted">${U().esc(PC[id][1])}</small></span><span class="tb-b"><i style="width:${I[id].governismo}%;background:${U().corPartido(PC[id][1])}"></i></span><b>${I[id].governismo}%</b></a>`).join('')}</div></div>` : ''}
      <div class="grid g2">
        <div class="card"><h3>Prefeituras por partido (eleições de 2024)</h3>${barrasPartido(prefPT, P.n, 10)}<p class="sm"><b>Maiores cidades:</b> ${capital.slice(0, 5).map(m => `<a href="#municipios/${m.ibge}">${U().esc(m.nome)}</a> (${U().esc(m.prefeito?.partido || '—')})`).join(', ')}</p></div>
        <div class="card"><h3>Na Esplanada</h3>${minis.length ? `<ul class="tr-l">${minis.map(m => `<li><b>${U().esc(m.nome)}</b> · ${m.papel}, ${U().esc(m.pasta)}${m.partido ? ` <small class="muted">${U().esc(m.partido)}</small>` : ''}</li>`).join('')}</ul>` : '<p class="muted">Nenhum ministro ou secretário-executivo identificado como originário do estado.</p>'}<p class="sm"><a href="#ministerios">Ver todos os ministérios</a></p></div>
      </div>
      <div class="card"><h3>O estado nas falas do governo federal</h3>${falas.length ? `<ul class="tr-l">${falas.map(x => `<li><a href="${U().esc(x.url)}" target="_blank" rel="noopener">${U().esc(x.titulo)}</a> <small class="muted">${U().dt(x.data)} · ${U().esc(x.fonteNome || '')}</small></li>`).join('')}</ul>` : '<p class="muted">Sem menções recentes nas falas coletadas.</p>'}</div>
      ${proximas(['Assembleia Legislativa: composição, votações e projetos', 'Diário Oficial do estado: decretos e nomeações do governador', 'Agenda e falas do governador e do secretariado', 'Indicadores estaduais (segurança, saúde, educação, finanças)'])}
      <p class="src">Fontes: TSE (2026), Câmara e Senado (dados abertos), IBGE (localidades e população), TSE (eleições municipais de 2024), monitores do SIEC.</p></div></div>`;
    U().dicas(el);
  }

  /* ======================= MUNICÍPIOS ======================= */
  async function viewMunicipios(arg) {
    const cod = Number(String(arg || '').split('-')[0]);
    app().innerHTML = cabec('Territórios · municípios', 'Municípios', 'Os 5.571 municípios brasileiros: prefeitura e Câmara Municipal eleitas em 2024, população, região e o contexto do estado. Busque pelo nome.') +
      `<div class="filters tr-busca"><input type="search" id="trq" placeholder="Digite o nome de um município" aria-label="Buscar município" autocomplete="off"><select id="tru" aria-label="Estado"><option value="">Todos os estados</option>${Object.keys(MOSAICO).sort().map(u => `<option>${u}</option>`).join('')}</select></div><div id="trr" class="tr-res"></div><div id="tr"><p class="muted">Carregando a base de municípios…</p></div>`;
    const M = await municipios(); const el = document.getElementById('tr'); if (!el) return;
    const q = document.getElementById('trq'), su = document.getElementById('tru'), rr = document.getElementById('trr');
    const busca = () => { const t = norm(q.value.trim()), u = su.value; if (t.length < 2 && !u) { rr.innerHTML = ''; return; }
      const xs = M.lista.filter(m => (!u || m.uf === u) && (t.length < 2 || m.n.includes(t))).sort((a, b) => (a.n.startsWith(t) ? 0 : 1) - (b.n.startsWith(t) ? 0 : 1) || (b.pop || 0) - (a.pop || 0)).slice(0, 30);
      rr.innerHTML = xs.length ? xs.map(m => `<a href="#municipios/${m.ibge}" class="tr-it"><b>${U().esc(m.nome)}</b> <span class="muted">${m.uf} · ${nf(m.pop)} hab.</span>${m.prefeito ? `<span class="pill">${U().esc(m.prefeito.partido)}</span>` : ''}</a>`).join('') : '<p class="muted">Nenhum município encontrado.</p>'; };
    q.addEventListener('input', busca); su.addEventListener('change', busca);
    const m = M.lista.find(x => x.ibge === cod);
    if (!m) {
      const total = M.lista.filter(x => x.prefeito).length, porP = contar(M.lista.filter(x => x.prefeito), x => x.prefeito.partido);
      const popP = Object.entries(M.lista.filter(x => x.prefeito).reduce((o, x) => { o[x.prefeito.partido] = (o[x.prefeito.partido] || 0) + (x.pop || 0); return o; }, {})).sort((a, b) => b[1] - a[1]);
      const totPop = M.lista.reduce((a, x) => a + (x.pop || 0), 0);
      const grandes = M.lista.slice().sort((a, b) => (b.pop || 0) - (a.pop || 0)).slice(0, 15);
      el.innerHTML = `<div class="grid g2"><div class="card"><h3>Prefeituras por partido</h3><p class="muted sm">Número de prefeitos eleitos em 2024, por partido.</p>${barrasPartido(porP, total, 14)}</div>
        <div class="card"><h3>População governada por partido</h3><p class="muted sm">Soma da população (IBGE ${M.populacaoAno}) dos municípios governados por cada partido.</p><div class="tb-largo">${barrasPartido(popP.map(([p, n]) => [p, n]), 0, 14).replace(/<span class="tb-n">(\d+)/g, (s, n) => `<span class="tb-n">${(n / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mi <small>${Math.round(n / totPop * 100)}%</small>`)}</div></div></div>
        <div class="card"><h3>Maiores cidades</h3><div class="scroll"><table class="stack tbl"><thead><tr><th>Município</th><th>População</th><th>Prefeito(a)</th><th>Partido</th></tr></thead><tbody>${grandes.map(x => `<tr><td><a href="#municipios/${x.ibge}"><b>${U().esc(x.nome)}</b></a> ${x.uf}</td><td>${nf(x.pop)}</td><td>${U().esc(x.prefeito?.nome || '—')}</td><td>${U().esc(x.prefeito?.partido || '—')}</td></tr>`).join('')}</tbody></table></div></div>
        <p class="src">Fontes: ${U().esc(M.fonte)}.</p>`;
      return;
    }
    const e = ESTADOS[m.uf], vtot = m.vereadores.reduce((a, [, n]) => a + n, 0);
    const p = m.prefeito;
    el.innerHTML = `<p><a href="#municipios">← Todos os municípios</a> · <a href="#estados/${m.uf}">Painel de ${U().esc(e?.nome || m.uf)}</a></p>
      <div class="card tr-h"><div><small class="muted">${U().esc(e?.nome || m.uf)} · região imediata de ${U().esc(m.imediata)} · região intermediária de ${U().esc(m.intermediaria)}</small><h2 class="mt0">${U().esc(m.nome)} <span class="muted">${m.uf}</span></h2>
        <p>População estimada: <b>${nf(m.pop)}</b> habitantes (IBGE ${M.populacaoAno}) · código IBGE ${m.ibge}</p></div>
        ${e ? `<div class="tr-vt"><span>${U().esc(e.nome)} no 2º turno de 2026</span><div class="tr-vb"><i style="width:${e.lula2t}%"></i></div><small><b>Lula ${pct(e.lula2t)}</b> · Flávio ${pct(e.flavio2t)}</small><small class="muted">Governador: ${U().esc(e.governador)} (${U().esc(e.partidoGov)})</small></div>` : ''}</div>
      <div class="grid g2">
        <div class="card"><h3>Prefeitura (eleita em 2024)</h3>${p ? `<p class="tr-pf"><span class="pdot" style="background:${U().corPartido(p.partido)}"></span><b>${U().esc(p.nome)}</b> · ${U().esc(p.partido)}</p><p class="sm">Eleito(a) no ${p.turno}º turno${p.ocupacao && !/outros/i.test(p.ocupacao) ? ` · ocupação declarada: ${U().esc(p.ocupacao.toLowerCase())}` : ''}</p>${p.coligacao ? `<p class="sm muted">Coligação: ${U().esc(p.coligacao.replace(/\s*\/\s*/g, ', '))}</p>` : ''}` : '<p class="muted">Sem prefeito eleito registrado no resultado de 2024 (eleição anulada, sub judice ou suplementar).</p>'}</div>
        <div class="card"><h3>Câmara Municipal (${vtot} vereadores)</h3>${vtot ? barrasPartido(m.vereadores, vtot, 10) : '<p class="muted">—</p>'}</div>
      </div>
      ${proximas(['Diário oficial do município: decretos, nomeações e licitações (Querido Diário)', 'Finanças municipais: receitas, despesas e transferências (Tesouro, Siconfi)', 'Indicadores sociais e de serviços (saúde, educação, Cadastro Único)', 'Emendas parlamentares destinadas ao município'])}
      <p class="src">Fontes: ${U().esc(M.fonte)}; TSE (resultado estadual de 2026).</p>`;
    U().dicas(el);
  }

  // busca geral: estados e municípios aparecem junto com os resultados de texto
  async function resultadosBusca(q, alvo) {
    const t = norm(q); if (t.length < 3 || !alvo) return;
    const est = (D.estados || []).filter(e => norm(e.nome).includes(t) || norm(e.uf) === t);
    const M = await municipios(); const mun = M.lista.filter(m => m.n.includes(t)).sort((a, b) => (a.n.startsWith(t) ? 0 : 1) - (b.n.startsWith(t) ? 0 : 1) || (b.pop || 0) - (a.pop || 0)).slice(0, 8);
    if (!est.length && !mun.length) return;
    const box = document.createElement('div'); box.className = 'card tr-bx';
    box.innerHTML = `<h3>${icon('map')} Territórios</h3><div class="tr-res">${est.map(e => `<a href="#estados/${e.uf}" class="tr-it"><b>${U().esc(e.nome)}</b> <span class="muted">estado</span></a>`).join('')}${mun.map(m => `<a href="#municipios/${m.ibge}" class="tr-it"><b>${U().esc(m.nome)}</b> <span class="muted">${m.uf} · ${nf(m.pop)} hab.</span></a>`).join('')}</div>`;
    alvo.prepend(box);
  }

  window.SISMO.views.estados = viewEstados;
  window.SISMO.views.municipios = viewMunicipios;
  window.SIEC_TERR = { resultadosBusca };
})();
