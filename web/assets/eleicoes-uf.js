/* SIEC · Eleições de 2026 por estado: a mesma lente do mapa e do perfil nacionais, aplicada aos municípios de cada UF.
   Dados: TSE (resultados de 2026 e 2022 por município, votos por partido, perfil do eleitorado) e IBGE (malha municipal),
   pré-processados em data/eleicoes/UF.json e data/malhas/UF.json. */
(function () {
  const U = () => window.SISMO.util;
  const icon = (n, c = 'i') => `<svg class="${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const nf = n => Number(n || 0).toLocaleString('pt-BR');
  const pc = (v, d = 1) => v == null ? '—' : Number(v).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }) + '%';
  const NOMES = { AC: 'Acre', AL: 'Alagoas', AP: 'Amapá', AM: 'Amazonas', BA: 'Bahia', CE: 'Ceará', DF: 'Distrito Federal', ES: 'Espírito Santo', GO: 'Goiás', MA: 'Maranhão', MT: 'Mato Grosso', MS: 'Mato Grosso do Sul', MG: 'Minas Gerais', PA: 'Pará', PB: 'Paraíba', PR: 'Paraná', PE: 'Pernambuco', PI: 'Piauí', RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte', RS: 'Rio Grande do Sul', RO: 'Rondônia', RR: 'Roraima', SC: 'Santa Catarina', SP: 'São Paulo', SE: 'Sergipe', TO: 'Tocantins' };
  const ART = { AC: 'no', AL: 'em', AP: 'no', AM: 'no', BA: 'na', CE: 'no', DF: 'no', ES: 'no', GO: 'em', MA: 'no', MT: 'em', MS: 'em', MG: 'em', PA: 'no', PB: 'na', PR: 'no', PE: 'em', PI: 'no', RJ: 'no', RN: 'no', RS: 'no', RO: 'em', RR: 'em', SC: 'em', SP: 'em', SE: 'em', TO: 'no' };
  const em = uf => `${ART[uf] || 'em'} ${NOMES[uf]}`;
  const CAMPO = { prog: ['PT', 'PCDOB', 'PV', 'PSOL', 'REDE', 'PSB', 'PDT', 'UP', 'PCB', 'PSTU', 'PCO'], dir: ['PL', 'PP', 'REPUBLICANOS', 'UNIAO', 'NOVO', 'PRD', 'PRTB'] };
  const campo = p => { const k = String(p || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z]/g, ''); return CAMPO.prog.includes(k) ? 'prog' : CAMPO.dir.includes(k) ? 'dir' : 'centro'; };
  const COR_CAMPO = { prog: '#C8102E', centro: '#C98A12', dir: '#23409A' };
  const NOME_CAMPO = { prog: 'campo progressista', centro: 'centro', dir: 'direita' };
  const mix = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)); const A = p(a), B = p(b); return '#' + A.map((x, i) => Math.round(x + (B[i] - x) * t).toString(16).padStart(2, '0')).join(''); };
  const corLula = v => { if (v == null) return 'var(--line-2)'; const t = Math.min(Math.abs(v - 50) / 25, 1); return v >= 50 ? mix('#BFE5CC', '#007A2E', t) : mix('#C9D3E8', '#001F5E', t); };
  const corSwing = d => { if (d == null) return 'var(--line-2)'; const t = Math.min(Math.abs(d) / 12, 1); return d >= 0 ? mix('#F3F1E6', '#007A2E', t) : mix('#F3F1E6', '#B4232A', t); };
  const cache = {}; const get = u => cache[u] ||= fetch(u).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
  const app = () => document.getElementById('app');
  const nomeC = s => String(s || '').split('|')[0], partC = s => String(s || '').split('|')[1] || '';
  const r2 = (xs, ys, ws) => { let sw = 0, mx = 0, my = 0; xs.forEach((x, i) => { sw += ws[i]; mx += x * ws[i]; my += ys[i] * ws[i]; }); mx /= sw; my /= sw; let sxy = 0, sxx = 0, syy = 0; xs.forEach((x, i) => { const dx = x - mx, dy = ys[i] - my; sxy += ws[i] * dx * dy; sxx += ws[i] * dx * dx; syy += ws[i] * dy * dy; }); return sxy / Math.sqrt(sxx * syy); };

  async function carregar(uf) {
    const [E, G, Mun] = await Promise.all([get(`data/eleicoes/${uf}.json`), get(`data/malhas/${uf}.json`), get('data/municipios.json')]);
    const info = {}; Mun.municipios.filter(m => m[2] === uf).forEach(m => { info[m[0]] = { nome: m[1], imediata: m[3], intermediaria: m[4], pop: m[7] }; });
    const iL2 = E.ordem.pres2.findIndex(c => /lula/i.test(c)), iL1 = E.ordem.pres1.findIndex(c => /lula/i.test(c));
    const mun = Object.entries(E.municipios).map(([id, a]) => ({ id, nome: info[id]?.nome || id, ...info[id], p1: a[0], p2: a[1], g1: a[2], g2: a[3], s1: a[4], lula22: a[5], eleitores: a[6], perfil: a[7], partidos: a[8], peso: a[9] || a[6] || 1,
      lula: iL2 >= 0 ? a[1]?.[iL2] ?? null : null, lula1: iL1 >= 0 ? a[0]?.[iL1] ?? null : null }));
    mun.forEach(m => { m.swing = m.lula != null && m.lula22 != null ? +(m.lula - m.lula22).toFixed(1) : null; });
    return { E, G, mun, iL2 };
  }
  const seletorUF = (atual, base) => `<div class="eu-sel"><a class="hbtn line sm" href="#${base}">${icon('map')} Brasil</a><label class="sr-only" for="euUF">Estado</label><select id="euUF">${Object.entries(NOMES).sort((a, b) => a[1].localeCompare(b[1])).map(([u, n]) => `<option value="${u}"${u === atual ? ' selected' : ''}>${n}</option>`).join('')}</select><span class="muted sm">Eleição de 2026 por município</span></div>`;
  const ligaSel = base => document.getElementById('euUF')?.addEventListener('change', e => { location.hash = `${base}/${e.target.value}`; });

  /* mapa municipal reutilizável */
  function mapaSVG(G, mun, corDe, tipDe) {
    const vb = G.viewBox, by = Object.fromEntries(mun.map(m => [m.id, m]));
    return `<svg class="eu-map" viewBox="${vb.join(' ')}" role="img" aria-label="Mapa dos municípios">${Object.entries(G.paths).map(([id, d]) => { const m = by[id]; return `<a href="#municipios/${id}"><path d="${d}" fill="${m ? corDe(m) : 'var(--line-2)'}" data-tip="${m ? U().esc(tipDe(m)) : id}"/></a>`; }).join('')}</svg>`;
  }

  /* ======================= #mapa/UF ======================= */
  async function viewMapaUF(uf) {
    const A = app();
    A.innerHTML = `<span class="tag">Eleições · ${NOMES[uf]}</span><h1>Eleição de 2026 ${em(uf)}</h1><p class="lead">O mapa e os resultados do estado município por município: presidente, governador, Senado, força dos partidos e a mudança desde 2022. Clique num município para abrir a ficha dele.</p>${seletorUF(uf, 'mapa')}<div id="eu"><p class="muted">Carregando os resultados do TSE…</p></div>`;
    ligaSel('mapa');
    let D; try { D = await carregar(uf); } catch { document.getElementById('eu').innerHTML = '<p class="muted">Não foi possível carregar os dados deste estado.</p>'; return; }
    const { E, G, mun } = D, el = document.getElementById('eu');
    const p2 = E.presidente.t2, g1 = E.governador.t1, g2 = E.governador.t2, s1 = E.senado.t1;
    const lula = p2.find(c => /lula/i.test(c.c)), venceLula = mun.filter(m => m.lula != null && m.lula >= 50).length;
    const govEleito = (g2.length ? g2 : g1).find(c => /^ELEITO/.test(c.sit)) || (g2.length ? g2 : g1)[0];
    const senEleitos = s1.filter(c => /^ELEITO/.test(c.sit));
    const ord = E.ordem;
    const MODOS = [['p2', '2º turno presidencial'], ['p1', '1º turno presidencial'], ['g1', 'Governador, 1º turno'], ...(g2.length ? [['g2', 'Governador, 2º turno']] : []), ['s1', 'Senado'], ['sw', 'Mudança desde 2022']];
    const vencedor = (vals, nomes) => { if (!vals?.length) return null; let i = 0; vals.forEach((v, j) => { if (v > vals[i]) i = j; }); return { i, c: nomes[i], v: vals[i] }; };
    const cor = { p2: m => corLula(m.lula), sw: m => corSwing(m.swing) };
    const corVenc = (key, ordemK) => m => { const w = vencedor(m[key], ord[ordemK]); if (!w) return 'var(--line-2)'; const base = U().corPartido(partC(w.c)); return mix('#FFFFFF', base.startsWith('#') ? base : '#777777', Math.min(0.35 + (w.v - 30) / 60, 1)); };
    cor.p1 = m => { const w = vencedor(m.p1, ord.pres1); if (!w) return 'var(--line-2)'; return /lula/i.test(w.c) ? mix('#BFE5CC', '#007A2E', Math.min((w.v - 40) / 32, 1)) : mix('#C9D3E8', '#001F5E', Math.min((w.v - 40) / 32, 1)); };
    cor.g1 = corVenc('g1', 'gov1'); cor.g2 = corVenc('g2', 'gov2'); cor.s1 = corVenc('s1', 'sen1');
    const tip = { p2: m => `<b>${m.nome}</b><br>Lula ${pc(m.lula)} · ${nomeC(ord.pres2.find(c => !/lula/i.test(c)))} ${pc(m.lula == null ? null : 100 - m.lula)}<br>${nf(m.eleitores)} eleitores`,
      p1: m => `<b>${m.nome}</b><br>${ord.pres1.map((c, i) => `${nomeC(c)} ${pc(m.p1?.[i])}`).join('<br>')}`,
      g1: m => `<b>${m.nome}</b><br>${ord.gov1.map((c, i) => `${nomeC(c)} (${partC(c)}) ${pc(m.g1?.[i])}`).join('<br>')}`,
      g2: m => `<b>${m.nome}</b><br>${ord.gov2.map((c, i) => `${nomeC(c)} (${partC(c)}) ${pc(m.g2?.[i])}`).join('<br>')}`,
      s1: m => `<b>${m.nome}</b><br>${ord.sen1.map((c, i) => `${nomeC(c)} (${partC(c)}) ${pc(m.s1?.[i])}`).join('<br>')}`,
      sw: m => `<b>${m.nome}</b><br>Lula no 2º turno: ${pc(m.lula22)} em 2022 → ${pc(m.lula)} em 2026<br>${m.swing == null ? '' : (m.swing >= 0 ? '+' : '') + String(m.swing).replace('.', ',') + ' pontos'}` };
    const legenda = { p2: '<span><i style="background:#007A2E"></i>Lula à frente</span><span><i style="background:#001F5E"></i>adversário à frente</span><span>tom mais escuro = margem maior</span>', p1: '<span><i style="background:#007A2E"></i>Lula venceu</span><span><i style="background:#001F5E"></i>outro candidato venceu</span>',
      sw: '<span><i style="background:#007A2E"></i>Lula cresceu</span><span><i style="background:#B4232A"></i>Lula caiu</span><span>de 2022 para 2026, em pontos percentuais</span>' };
    const legVenc = k => ord[k].map(c => `<span><i style="background:${U().corPartido(partC(c))}"></i>${U().esc(nomeC(c))} <small class="muted">${U().esc(partC(c))}</small></span>`).join('');
    legenda.g1 = legVenc('gov1'); legenda.g2 = legVenc('gov2'); legenda.s1 = legVenc('sen1') + '<span class="muted">cor do mais votado no município</span>';
    const cap = mun.slice().sort((a, b) => (b.eleitores || 0) - (a.eleitores || 0));
    const tabela = (cab, linhas) => `<div class="scroll"><table class="tbl stack"><thead><tr>${cab.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${linhas.map(l => `<tr>${l.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    const resultado = lst => tabela(['Candidato', 'Partido', 'Votos válidos', '%', ''], lst.map(c => [`<b>${U().esc(c.c)}</b>`, U().esc(c.p), nf(c.v), pc(c.pct, 2), /^ELEITO/.test(c.sit) ? '<span class="badge ok">eleito</span>' : /2º TURNO/.test(c.sit) ? '<span class="badge mute">2º turno</span>' : '']));
    // voto casado: Lula (2º turno) x candidato a governador do campo progressista
    const iGovProg = ord.gov1.findIndex(c => campo(partC(c)) === 'prog'), comG = mun.filter(m => m.lula != null && m.g1?.[iGovProg] != null);
    let casado = '';
    if (iGovProg >= 0 && comG.length > 2) {
      const xs = comG.map(m => m.lula), ys = comG.map(m => m.g1[iGovProg]), ws = comG.map(m => m.peso), r = r2(xs, ys, ws);
      const desc = comG.filter(m => m.lula >= 50 && m.g1[iGovProg] < Math.max(...m.g1.filter((_, j) => j !== iGovProg))).length;
      const W = 520, H = 320, px = v => 50 + v / 100 * (W - 70), py = v => 15 + (1 - v / 100) * (H - 50), mx = Math.max(...ws);
      casado = `<div class="card"><h3>Voto casado: Lula e o candidato a governador do campo</h3><p class="muted sm">Cada ponto é um município (tamanho = votos válidos). Eixo horizontal: % de Lula no 2º turno. Vertical: % de ${U().esc(nomeC(ord.gov1[iGovProg]))} (${U().esc(partC(ord.gov1[iGovProg]))}) no 1º turno para governador.</p>
        <div class="eu-sc-w"><svg class="eu-sc" viewBox="0 0 ${W} ${H}">${[0, 25, 50, 75, 100].map(v => `<line x1="${px(v)}" x2="${px(v)}" y1="${py(0)}" y2="${py(100)}" class="xc-grid"/><text x="${px(v)}" y="${H - 18}" text-anchor="middle" class="xc-m">${v}%</text><line x1="${px(0)}" x2="${px(100)}" y1="${py(v)}" y2="${py(v)}" class="xc-grid"/><text x="${px(0) - 6}" y="${py(v) + 4}" text-anchor="end" class="xc-m">${v}%</text>`).join('')}
          <line x1="${px(0)}" y1="${py(0)}" x2="${px(100)}" y2="${py(100)}" stroke="var(--muted)" stroke-dasharray="4 4"/>${comG.map(m => `<a href="#municipios/${m.id}"><circle cx="${px(m.lula).toFixed(1)}" cy="${py(m.g1[iGovProg]).toFixed(1)}" r="${(2 + 10 * Math.sqrt(m.peso / mx)).toFixed(1)}" fill="${U().corPartido(partC(ord.gov1[iGovProg]))}" fill-opacity=".45" stroke="var(--card)" stroke-width=".5" data-tip="<b>${U().esc(m.nome)}</b><br>Lula ${pc(m.lula)} · ${U().esc(nomeC(ord.gov1[iGovProg]))} ${pc(m.g1[iGovProg])}"/></a>`).join('')}
          <text x="${px(50)}" y="${H - 2}" text-anchor="middle" class="xc-h">Lula, 2º turno</text></svg>
          <div class="eu-sc-r"><p class="xbig"><b>${r.toFixed(2).replace('.', ',')}</b> de correlação</p><p class="sm">${r >= .7 ? 'O voto em Lula e no candidato do campo andaram muito juntos.' : r >= .4 ? 'O voto andou junto em boa parte do estado, com exceções.' : 'O voto em Lula e no candidato a governador do campo foram bem diferentes: houve muito voto “descasado”.'}</p><p class="sm"><b>${desc}</b> município(s) deram vitória a Lula e não ao candidato do campo (voto descasado).</p></div></div></div>`;
    }
    // força dos partidos
    const forca = (lst, titulo) => { if (!lst?.length) return ''; const tot = lst.reduce((a, [, v]) => a + v, 0), porC = { prog: 0, centro: 0, dir: 0 }; lst.forEach(([p, v]) => { porC[campo(p)] += v; }); const mx = lst[0][1];
      return `<div><h4 class="xh4">${titulo}</h4><div class="eu-camp">${['prog', 'centro', 'dir'].map(k => `<span style="width:${(porC[k] / tot * 100).toFixed(1)}%;background:${COR_CAMPO[k]}" title="${NOME_CAMPO[k]}: ${pc(porC[k] / tot * 100)}"></span>`).join('')}</div><div class="xlegenda">${['prog', 'centro', 'dir'].map(k => `<span><i style="background:${COR_CAMPO[k]}"></i>${NOME_CAMPO[k]} ${pc(porC[k] / tot * 100)}</span>`).join('')}</div>
        <div class="tb-bars">${lst.slice(0, 12).map(([p, v]) => `<div class="tb-r"><span class="tb-p"><i class="pdot" style="background:${U().corPartido(p)}"></i>${U().esc(p)}</span><span class="tb-b"><i style="width:${v / mx * 100}%;background:${U().corPartido(p)}"></i></span><span class="tb-n">${pc(v / tot * 100)}</span></div>`).join('')}</div></div>`; };
    // mudança desde 2022
    const comS = mun.filter(m => m.swing != null), wS = comS.reduce((a, m) => a + m.peso, 0), swingMedio = comS.reduce((a, m) => a + m.swing * m.peso, 0) / (wS || 1);
    const viradasLula = comS.filter(m => m.lula22 < 50 && m.lula >= 50), viradasContra = comS.filter(m => m.lula22 >= 50 && m.lula < 50);
    const ganhos = comS.slice().sort((a, b) => b.swing - a.swing).slice(0, 8), perdas = comS.slice().sort((a, b) => a.swing - b.swing).slice(0, 8);
    const hist = (() => { const bins = {}; comS.forEach(m => { const b = Math.max(-15, Math.min(15, Math.round(m.swing / 2) * 2)); bins[b] = (bins[b] || 0) + 1; }); const ks = []; for (let b = -15; b <= 15; b++) if (bins[b] != null || b % 2 === 0) ks.push(b); const max = Math.max(1, ...Object.values(bins)); const W = 480, H = 140, bw = W / 17;
      return `<svg class="eu-h" viewBox="0 0 ${W} ${H + 18}">${Object.entries(bins).map(([b, n]) => { const i = (Number(b) + 16) / 2; return `<rect x="${(i * bw + 2).toFixed(1)}" y="${(H - n / max * H).toFixed(1)}" width="${(bw - 4).toFixed(1)}" height="${(n / max * H).toFixed(1)}" rx="3" fill="${corSwing(Number(b) || 0.01)}" stroke="var(--line)" data-tip="${n} município(s) com variação de cerca de ${b > 0 ? '+' : ''}${b} pontos"/>`; }).join('')}${[-14, -8, 0, 8, 14].map(b => `<text x="${((b + 16) / 2 * bw + bw / 2).toFixed(1)}" y="${H + 14}" text-anchor="middle" class="xc-m">${b > 0 ? '+' : ''}${b}</text>`).join('')}</svg>`; })();
    el.innerHTML = `<div class="ml-abas seg"><a class="on" href="#mapa/${uf}">${icon('map')} Mapa e resultados</a><a href="#perfil/${uf}">${icon('users')} Perfil territorial do voto</a><a href="#estados/${uf}">${icon('landmark')} Painel do estado</a></div>
      <div class="stats"><div class="st">${icon('vote', 'si')}<b>${pc(lula?.pct)}</b><span>Lula no 2º turno</span><small>${nf(lula?.v)} votos válidos</small></div><div class="st">${icon('map', 'si')}<b>${venceLula} de ${mun.length}</b><span>municípios com Lula à frente</span><small>2º turno presidencial</small></div>
        <div class="st">${icon('landmark', 'si')}<b class="eu-nm">${U().esc(govEleito?.c || '—')}</b><span>governador(a) eleito(a)</span><small>${U().esc(govEleito?.p || '')} · ${pc(govEleito?.pct)} ${g2.length ? 'no 2º turno' : 'no 1º turno'}</small></div><div class="st">${icon('seats', 'si')}<b class="eu-nm">${senEleitos.map(c => U().esc(c.c)).join(' e ') || '—'}</b><span>eleitos para o Senado</span><small>${senEleitos.map(c => U().esc(c.p)).join(' · ')}</small></div></div>
      <div class="eu-g"><div class="card"><div class="seg eu-modos" id="euM">${MODOS.map(([k, n], i) => `<button data-v="${k}"${i ? '' : ' class="on"'}>${n}</button>`).join('')}</div><div id="euMapa"></div><div class="xlegenda" id="euLeg"></div><p class="muted sm">Passe o mouse sobre um município para ver os números; clique para abrir a ficha.</p></div>
        <div class="card"><h3>Maiores colégios eleitorais</h3>${tabela(['Município', 'Eleitores', 'Lula 2º t.', 'Δ desde 2022'], cap.slice(0, 12).map(m => [`<a href="#municipios/${m.id}">${U().esc(m.nome)}</a>`, nf(m.eleitores), pc(m.lula), m.swing == null ? '—' : `<span class="${m.swing >= 0 ? 'ok' : 'no'}">${m.swing >= 0 ? '+' : ''}${String(m.swing).replace('.', ',')}</span>`]))}</div></div>
      <h2>Governador</h2><div class="grid g2"><div class="card"><h3>1º turno</h3>${resultado(g1)}</div>${g2.length ? `<div class="card"><h3>2º turno</h3>${resultado(g2)}</div>` : `<div class="card"><h3>2º turno</h3><p class="muted">A eleição foi decidida no 1º turno.</p></div>`}</div>${casado}
      <h2>Senado</h2><div class="card">${resultado(s1)}<p class="muted sm">Em 2026 foram eleitos dois senadores por estado.</p></div>
      <h2>Força dos partidos no estado</h2><div class="card"><p class="muted sm">Votos válidos (nominais e de legenda) por partido. A divisão por campo é a classificação usada pelo SIEC: campo progressista (PT, PSB, PDT, PCdoB, PV, PSOL, Rede e menores de esquerda), direita (PL, PP, Republicanos, União, Novo, PRD) e centro (demais).</p><div class="grid g2">${forca(E.partidos.df, 'Deputado federal')}${forca(E.partidos.de, uf === 'DF' ? 'Deputado distrital' : 'Deputado estadual')}</div></div>
      <h2>Mudança de 2022 para 2026</h2><div class="grid g2"><div class="card"><h3>Lula no 2º turno: variação por município</h3>${hist}<p class="sm">Variação média ponderada pelos votos: <b>${swingMedio >= 0 ? '+' : ''}${swingMedio.toFixed(1).replace('.', ',')} pontos</b>. ${viradasLula.length} município(s) viraram para Lula e ${viradasContra.length} viraram contra.</p>
        ${viradasLula.length || viradasContra.length ? `<p class="sm">${viradasLula.length ? `<b>Viraram para Lula:</b> ${viradasLula.slice(0, 12).map(m => `<a href="#municipios/${m.id}">${U().esc(m.nome)}</a>`).join(', ')}${viradasLula.length > 12 ? '…' : ''}<br>` : ''}${viradasContra.length ? `<b>Viraram contra:</b> ${viradasContra.slice(0, 12).map(m => `<a href="#municipios/${m.id}">${U().esc(m.nome)}</a>`).join(', ')}${viradasContra.length > 12 ? '…' : ''}` : ''}</p>` : ''}</div>
        <div class="card"><h3>Maiores ganhos e perdas</h3><div class="grid g2"><div>${tabela(['Ganhou', 'pontos'], ganhos.map(m => [`<a href="#municipios/${m.id}">${U().esc(m.nome)}</a>`, `<span class="ok">+${String(m.swing).replace('.', ',')}</span>`]))}</div><div>${tabela(['Perdeu', 'pontos'], perdas.map(m => [`<a href="#municipios/${m.id}">${U().esc(m.nome)}</a>`, `<span class="no">${String(m.swing).replace('.', ',')}</span>`]))}</div></div></div></div>
      <p class="src">Fontes: TSE, votação por município e zona (2026 e 2022) e votação por partido (2026); IBGE, malha municipal. Votos válidos.</p>`;
    const pinta = k => { document.getElementById('euMapa').innerHTML = mapaSVG(G, mun, cor[k], tip[k]); document.getElementById('euLeg').innerHTML = legenda[k] || ''; U().dicas(document.getElementById('euMapa')); };
    el.querySelectorAll('#euM button').forEach(b => b.addEventListener('click', () => { el.querySelectorAll('#euM button').forEach(x => x.classList.toggle('on', x === b)); pinta(b.dataset.v); }));
    pinta('p2'); U().dicas(el);
  }

  /* ======================= #perfil/UF ======================= */
  async function viewPerfilUF(uf) {
    const A = app();
    A.innerHTML = `<span class="tag">Eleições · ${NOMES[uf]}</span><h1>Perfil territorial do voto ${em(uf)}</h1><p class="lead">Como o voto em Lula variou conforme o perfil dos municípios do estado: escolaridade e idade do eleitorado, proporção de mulheres, porte e região. É uma leitura territorial: mostra padrões entre municípios, não como cada grupo de eleitores votou.</p>${seletorUF(uf, 'perfil')}<div id="eu"><p class="muted">Carregando…</p></div>`;
    ligaSel('perfil');
    let D; try { D = await carregar(uf); } catch { document.getElementById('eu').innerHTML = '<p class="muted">Não foi possível carregar os dados deste estado.</p>'; return; }
    const { mun } = D, el = document.getElementById('eu'), ok = mun.filter(m => m.lula != null && m.perfil?.[0] != null);
    if (ok.length < 3) { el.innerHTML = `<div class="ml-abas seg"><a href="#mapa/${uf}">${icon('map')} Mapa e resultados</a><a class="on" href="#perfil/${uf}">${icon('users')} Perfil territorial do voto</a></div><div class="card"><p>${uf === 'DF' ? 'O Distrito Federal é um único município eleitoral; a leitura territorial não se aplica. Veja o perfil nacional por segmento.' : 'Municípios insuficientes para a leitura territorial.'}</p><p><a href="#perfil">Perfil nacional do voto</a></p></div>`; return; }
    const VARS = [[3, 'Eleitores com ensino superior completo', '%'], [4, 'Eleitores sem o fundamental completo', '%'], [2, 'Eleitores com 60 anos ou mais', '%'], [1, 'Eleitores de 16 a 24 anos', '%'], [0, 'Mulheres no eleitorado', '%']];
    const media = xs => { const w = xs.reduce((a, m) => a + m.peso, 0); return w ? xs.reduce((a, m) => a + m.lula * m.peso, 0) / w : null; };
    const faixas = (vals, k) => { const s = vals.slice().sort((a, b) => a.v - b.v); const q = [0, .2, .4, .6, .8, 1].map(p => s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))].v); const g = [0, 1, 2, 3, 4].map(i => s.filter(x => x.v >= q[i] && (i === 4 ? x.v <= q[5] : x.v < q[i + 1]))); return g.map((xs, i) => ({ de: q[i], ate: q[i + 1], n: xs.length, lula: media(xs.map(x => x.m)) })); };
    const blocos = VARS.map(([i, nome]) => { const vs = ok.filter(m => m.perfil[i] != null).map(m => ({ v: m.perfil[i], m })), r = r2(vs.map(x => x.v), vs.map(x => x.m.lula), vs.map(x => x.m.peso)), F = faixas(vs, i);
      const lo = Math.max(0, Math.floor(Math.min(...F.map(f => f.lula ?? 100)) / 5) * 5 - 5), hi = Math.min(100, Math.ceil(Math.max(...F.map(f => f.lula ?? 0)) / 5) * 5 + 5), alt = v => v == null ? 4 : 8 + (v - lo) / (hi - lo) * 132;
      return { nome, r, F, html: `<div class="card eu-pf"><h3>${nome}</h3><p class="sm">Correlação com o voto em Lula: <b class="${r > 0.15 ? 'ok' : r < -0.15 ? 'no' : ''}">${r.toFixed(2).replace('.', ',')}</b> <small class="muted">${Math.abs(r) < .15 ? '(sem relação clara)' : r > 0 ? '(quanto maior, mais Lula)' : '(quanto maior, menos Lula)'}</small></p>
        <div class="eu-fx">${F.map((f, j) => `<div class="eu-fxc"><span class="eu-fxb" style="height:${alt(f.lula).toFixed(0)}px;background:${corLula(f.lula)}" data-tip="${f.n} municípios com ${pc(f.de)} a ${pc(f.ate)}<br>Lula: ${pc(f.lula)}"></span><b>${pc(f.lula, 0)}</b><small>${j === 0 ? 'menor' : j === 4 ? 'maior' : ''}</small></div>`).join('')}</div><p class="muted sm">Municípios divididos em cinco faixas iguais, da menor para a maior proporção; a barra é o % de Lula no 2º turno em cada faixa (média ponderada pelos votos). Escala de ${lo}% a ${hi}%.</p></div>` }; });
    const porte = [[0, 10e3, 'até 10 mil eleitores'], [10e3, 50e3, '10 a 50 mil'], [50e3, 200e3, '50 a 200 mil'], [200e3, 1e9, 'mais de 200 mil']].map(([a, b, n]) => { const xs = ok.filter(m => m.eleitores >= a && m.eleitores < b); return { n, k: xs.length, lula: media(xs) }; }).filter(x => x.k);
    const regs = Object.entries(ok.reduce((o, m) => { (o[m.intermediaria || '—'] ||= []).push(m); return o; }, {})).map(([r, xs]) => ({ r, k: xs.length, lula: media(xs), el: xs.reduce((a, m) => a + m.eleitores, 0) })).sort((a, b) => b.lula - a.lula);
    const forte = blocos.slice().sort((a, b) => Math.abs(b.r) - Math.abs(a.r))[0];
    el.innerHTML = `<div class="ml-abas seg"><a href="#mapa/${uf}">${icon('map')} Mapa e resultados</a><a class="on" href="#perfil/${uf}">${icon('users')} Perfil territorial do voto</a><a href="#estados/${uf}">${icon('landmark')} Painel do estado</a></div>
      <div class="card eu-dest"><p>No 2º turno, o traço do eleitorado municipal mais associado ao voto em Lula ${em(uf)} foi a proporção de <b>${forte.nome.toLowerCase().replace(/^eleitores /, 'eleitores ')}</b>: correlação de ${forte.r.toFixed(2).replace('.', ',')}, ou seja, ${forte.r >= 0 ? 'quanto maior essa proporção, mais votos para Lula' : 'quanto maior essa proporção, menos votos para Lula'}.</p><p class="muted sm">Base: ${ok.length} municípios, perfil do eleitorado do TSE (2026) e votação no 2º turno presidencial.</p></div>
      <div class="grid g2">${blocos.map(b => b.html).join('')}</div>
      <div class="grid g2"><div class="card"><h3>Porte do município</h3><div class="tb-bars">${porte.map(p => `<div class="tb-r"><span class="tb-p">${p.n} <small class="muted">(${p.k})</small></span><span class="tb-b"><i style="width:${p.lula}%;background:${corLula(p.lula)}"></i></span><span class="tb-n">${pc(p.lula)}</span></div>`).join('')}</div><p class="muted sm">% de Lula no 2º turno, média ponderada pelos votos.</p></div>
        <div class="card"><h3>Regiões intermediárias do IBGE</h3><div class="tb-bars eu-reg">${regs.map(p => `<div class="tb-r"><span class="tb-p" title="${U().esc(p.r)}">${U().esc(p.r)} <small class="muted">(${p.k})</small></span><span class="tb-b"><i style="width:${p.lula}%;background:${corLula(p.lula)}"></i></span><span class="tb-n">${pc(p.lula)}</span></div>`).join('')}</div></div></div>
      <p class="src">Fontes: TSE (perfil do eleitorado 2026; votação por município) e IBGE (regiões geográficas). Leitura ecológica: a relação entre médias municipais não equivale ao voto de cada grupo.</p>`;
    U().dicas(el);
  }

  // seletor "Brasil | estado" no topo das telas nacionais de mapa e perfil
  function seletorNacional(base) {
    const A = app(); if (!A || A.querySelector('.eu-sel')) return;
    const box = document.createElement('div'); box.innerHTML = `<div class="eu-sel eu-nac"><span class="pill on">${icon('map')} Brasil</span><label class="sr-only" for="euUF">Ver um estado</label><select id="euUF"><option value="">Ver um estado…</option>${Object.entries(NOMES).sort((a, b) => a[1].localeCompare(b[1])).map(([u, n]) => `<option value="${u}">${n}</option>`).join('')}</select><span class="muted sm">${base === 'mapa' ? 'mapa e resultados por município' : 'perfil territorial do voto'}</span></div>`;
    const ref = A.querySelector(':scope > .ph-about') || A.querySelector(':scope > .page-head') || A.querySelector(':scope > h1');
    (ref ? ref.after(box.firstElementChild) : A.prepend(box.firstElementChild));
    document.getElementById('euUF').addEventListener('change', e => { if (e.target.value) location.hash = `${base}/${e.target.value}`; });
  }
  window.SIEC_ELEUF = { mapa: viewMapaUF, perfil: viewPerfilUF, seletorNacional, NOMES };
})();
