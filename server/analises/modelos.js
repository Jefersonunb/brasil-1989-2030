// Modelos mensais das subseções de Análise. Cada modelo recebe o corpus do mês (notícias, falas,
// atos, votações e mudanças no Congresso), a edição anterior e a base do manual, e devolve
// indicadores, blocos (tabelas, barras, listas) e os elementos para a narrativa.
import { norm } from '../monitor/util.js';
import { indices } from '../monitor/votacoes.js';

const borda = t => ' ' + t.trim() + (t.trim().length <= 4 ? ' ' : '');
const prep = s => ' ' + norm(s).replace(/[^\w\s-]/g, ' ').replace(/\s+/g, ' ') + ' ';
export function contar(corpus, termos) {
  const ts = termos.map(borda), hits = [];
  for (const d of corpus) if (ts.some(t => d._n.includes(t))) hits.push(d);
  return hits;
}
const pct = (a, b) => b ? Math.round((a - b) / b * 100) : null;
const top = (hits, n = 4) => hits.slice().sort((a, b) => (b.peso || 1) - (a.peso || 1) || String(b.data).localeCompare(String(a.data))).slice(0, n).map(h => ({ titulo: h.titulo, url: h.url, data: h.data, fonte: h.fonteNome || h.fonte }));
const ant = (prev, rotulo) => prev?.indicadores?.find(i => i.rotulo === rotulo)?.valor ?? null;
const ind = (rotulo, valor, prev, o = {}) => { const a = ant(prev, rotulo); return { rotulo, valor, anterior: a, variacao: typeof valor === 'number' && typeof a === 'number' ? +(valor - a).toFixed(1) : null, ...o }; };

export function prepararCorpus({ noticias = [], falas = [], atos = [] }, de, ate) {
  const dentro = d => { const x = String(d || '').slice(0, 10); return x >= de && x <= ate; };
  const vistos = new Set(), corpus = [];
  for (const f of falas) if (dentro(f.data) && !vistos.has(f.url)) { vistos.add(f.url); corpus.push({ ...f, tipoDoc: 'fala', peso: f.fonteTipo === 'oficial' ? 2 : 1.5, _n: prep(`${f.titulo} ${f.resumo || ''} ${(f.texto || '').slice(0, 3000)}`) }); }
  for (const n of noticias) if (dentro(n.data) && !vistos.has(n.url)) { vistos.add(n.url); corpus.push({ ...n, tipoDoc: 'noticia', peso: 1, _n: prep(`${n.titulo} ${n.resumo || ''}`) }); }
  for (const a of atos) if (dentro(a.data)) corpus.push({ titulo: a.titulo + ' — ' + (a.ementa || '').slice(0, 160), url: a.url, data: a.data, fonteNome: a.orgao, tipoDoc: 'ato', peso: 1, _n: prep(`${a.titulo} ${a.ementa || ''}`) });
  return corpus;
}

/* ------------------------------ Conjuntura e foresight ------------------------------ */
const ALERTA = {
  'Choque de energia': ['petroleo', 'brent', 'diesel', 'ormuz', 'combustivel', 'combustiveis', 'gasolina', 'preco da energia', 'tarifa de energia'],
  'Inflação de alimentos': ['inflacao', 'ipca', 'preco dos alimentos', 'precos dos alimentos', 'cesta basica', 'carestia'],
  'Juros': ['selic', 'juros', 'copom', 'politica monetaria'],
  'Coalizão': ['base aliada', 'derrota do governo', 'derrota para o governo', 'centrao', 'reforma ministerial', 'obstrucao', 'governabilidade', 'articulacao politica'],
  'Aprovação': ['aprovacao do governo', 'aprovacao de lula', 'aprovacao do presidente', 'avaliacao do governo', 'popularidade', 'desaprovacao', 'datafolha', 'quaest', 'atlasintel', 'ipec', 'pesquisa nexus'],
  'Institucional': ['impeachment de ministro', 'impeachment', 'pedido de impeachment', 'pec do stf', 'mandato de ministros do stf', 'decisoes monocraticas'],
  'Externo-político': ['sancao', 'sancoes', 'magnitsky', 'governo paralelo', 'governo no exilio', 'fraude eleitoral', 'autoridade paralela', 'departamento de estado'],
};
const DRIVERS = {
  'Choque do petróleo': ['petroleo', 'brent', 'ormuz', 'opep'], 'Coesão da coalizão': ['base aliada', 'centrao', 'coalizao', 'ministerio', 'reforma ministerial'],
  'Liderança da direita em 2030': ['tarcisio', 'flavio bolsonaro', 'michelle', 'zema', 'ratinho', 'caiado', '2030'], 'Sucessão do campo': ['sucessao', 'sucessor', 'haddad', 'camilo', '2030'],
  'Crescimento evangélico': ['evangelic', 'igreja', 'bancada evangelica'], 'Juros dos EUA': ['fed', 'federal reserve', 'treasuries', 'juros americanos'],
  'Regulação das plataformas': ['regulacao das redes', 'big tech', 'plataformas digitais', 'marco civil', 'redes sociais'], 'IA e deepfakes': ['inteligencia artificial', 'deepfake', ' ia '],
  'Crime organizado na política local': ['faccao', 'faccoes', 'crime organizado', 'milicia', 'pcc', 'comando vermelho'], 'Envelhecimento': ['envelhecimento', 'idosos', 'previdencia'],
  'Eventos climáticos extremos': ['enchente', 'seca', 'queimada', 'chuvas', 'desastre', 'clima extremo'], 'Competição EUA–China': ['china', 'chines', 'eua', 'estados unidos', 'trump', 'xi jinping'],
  'Trabalho por plataforma': ['aplicativo', 'entregadores', 'motoristas de aplicativo', 'uber', 'ifood'], 'Polarização': ['polarizacao', 'bolsonarismo', 'extrema direita', 'golpe', 'anistia'],
};
const FRACOS = [
  ['evangelic', 'candidat'], ['faccao', 'eleic'], ['nikolas', 'marcal', 'rompe', 'racha'], ['ormuz', 'reabert', 'queda do petroleo'], ['golfo', 'ira', 'taiwan', 'escalada'],
  ['saude do presidente', 'lula internado', 'cirurgia de lula', 'exames de lula'], ['desastre', 'enchente', 'tragedia climatica'], ['impeachment de ministro', 'impeachment de moraes', 'impeachment de ministros do stf'],
  ['governo no exilio', 'governo paralelo'], ['departamento de estado', 'sancao', 'magnitsky', 'fraude eleitoral'],
];
const CENARIO_DE = { 'Choque de energia': 'Resistência organizada', 'Inflação de alimentos': 'Resistência organizada', Juros: 'Governo refém', 'Coalizão': 'Governo refém', 'Aprovação': 'Restauração', Institucional: 'Restauração', 'Externo-político': 'Restauração' };

export function foresight(ctx) {
  const { corpus, prev, base, votos } = ctx;
  const sinais = base.tabelas.sinaisAlerta.rows.map(r => {
    const hits = contar(corpus, ALERTA[r[0]] || [norm(r[0])]);
    const a = prev?.blocos?.find(b => b.id === 'alertas')?.linhas?.find(l => l.sinal === r[0])?.mencoes ?? null;
    return { sinal: r[0], indicador: r[1], limiar: r[2], mencoes: hits.length, anterior: a, variacao: pct(hits.length, a), evidencias: top(hits, 3) };
  });
  // a coalizão tem medida direta: taxa de vitória do governo nas votações com orientação
  const nom = votos.filter(v => v.vitoria !== null), vit = nom.filter(v => v.vitoria).length;
  const taxa = nom.length ? Math.round(vit / nom.length * 100) : null;
  // o modelo mede atenção no noticiário; só a coalizão tem medida direta do limiar do manual
  const maxM = Math.max(1, ...sinais.map(s => s.mencoes));
  sinais.forEach(s => { s.intensidade = Math.round(s.mencoes / maxM * 100); s.estado = s.mencoes >= Math.max(5, 0.3 * maxM) && (s.variacao === null || s.variacao >= 0) ? 'destaque' : s.mencoes ? 'citado' : 'sem'; s.aceso = s.estado === 'destaque'; });
  const coal = sinais.find(s => s.sinal === 'Coalizão'); if (coal) { coal.medida = taxa === null ? 'sem votações nominais com orientação no mês' : `${taxa}% de vitórias em ${nom.length} votações nominais`; if (taxa !== null) { coal.estado = taxa < 70 ? 'limiar' : 'dentro'; coal.aceso = taxa < 70; } }
  const drivers = base.drivers.itens.map(([nome, impacto, incerteza]) => { const h = contar(corpus, DRIVERS[nome] || [norm(nome)]); const a = prev?.blocos?.find(b => b.id === 'drivers')?.linhas?.find(l => l.nome === nome)?.mencoes ?? null; return { nome, impacto, incerteza, mencoes: h.length, anterior: a, variacao: pct(h.length, a) }; }).sort((x, y) => y.mencoes - x.mencoes);
  const fracos = base.tabelas.sinaisFracos.rows.map((r, i) => { const h = contar(corpus, FRACOS[i] || []); return { sinal: r[0], tipo: r[1], resposta: r[3], mencoes: h.length, evidencias: top(h, 2) }; }).filter(f => f.mencoes).sort((a, b) => b.mencoes - a.mencoes);
  const pressao = {}; for (const s of sinais) if (s.aceso) pressao[CENARIO_DE[s.sinal]] = (pressao[CENARIO_DE[s.sinal]] || 0) + 1;
  if (taxa !== null && taxa >= 75) pressao['Reconstrução'] = (pressao['Reconstrução'] || 0) + 1;
  const cenarios = base.tabelas.cenarios.rows.map(r => ({ cenario: r[0], sinais: r[2], pressao: pressao[r[0]] || 0 }));
  const acesos = sinais.filter(s => s.aceso).map(s => s.sinal);
  return {
    indicadores: [ind('Sinais de alerta em destaque', acesos.length, prev, { unidade: `de ${sinais.length}`, nota: 'atenção no noticiário e nas falas' }), ind('Taxa de vitória do governo (Câmara)', taxa, prev, { unidade: '%', nota: `${nom.length} votações nominais com orientação` }), ind('Força motriz mais citada', drivers[0]?.nome || '—', prev, { nota: `${drivers[0]?.mencoes || 0} menções` }), ind('Sinais fracos com evidência', fracos.length, prev, { unidade: `de ${base.tabelas.sinaisFracos.rows.length}` })],
    blocos: [
      { id: 'alertas', titulo: 'Sinais de alerta do manual', tipo: 'alertas', linhas: sinais, nota: 'Atenção que cada sinal recebeu no noticiário, nas falas e nos atos do mês. Os limiares numéricos do manual (Brent, IPCA, Selic, aprovação) precisam ser conferidos nas fontes oficiais; a coalizão é medida diretamente pelas votações da Câmara.' },
      { id: 'cenarios', titulo: 'Pressão sobre os cenários', tipo: 'cenarios', linhas: cenarios, nota: 'Quantos sinais em destaque no mês apontam para cada cenário (a taxa de vitória acima de 75% conta para Reconstrução). É um termômetro de atenção, não uma probabilidade.' },
      { id: 'drivers', titulo: 'Forças motrizes: atenção no mês', tipo: 'barras', campo: 'mencoes', rotulo: 'nome', linhas: drivers },
      { id: 'fracos', titulo: 'Sinais fracos e rupturas com evidência', tipo: 'fracos', linhas: fracos },
    ],
    fatos: { acesos, taxa, votacoes: nom.length, driver: drivers[0], sinais },
  };
}

/* ------------------------------ Atores e poder ------------------------------ */
const ATORES = {
  'Governo Lula': ['lula', 'governo federal', 'planalto', 'governo lula'], 'Big techs': ['big tech', 'big techs', 'meta', 'google', 'tiktok', 'plataformas digitais', 'musk', 'whatsapp'],
  'EUA (Trump)': ['trump', 'casa branca', 'eua', 'estados unidos', 'rubio', 'washington'], 'Mercado': ['mercado financeiro', 'ibovespa', 'dolar', 'investidores', 'faria lima', 'bolsa'],
  'Centrão': ['centrao', 'uniao brasil', 'psd', 'republicanos', 'mdb', 'progressistas', 'motta', 'alcolumbre', 'kassab', 'ciro nogueira'], 'Independentes': ['independentes', 'bancada independente'],
  'STF/TSE': ['stf', 'supremo', 'tse', 'moraes', 'dino', 'gilmar', 'fachin', 'barroso'], 'Bolsonarismo': ['bolsonaro', 'bolsonarista', 'bolsonaristas', 'flavio', 'eduardo bolsonaro', 'michelle'],
  'Direita digital': ['nikolas', 'marcal', 'influenciador', 'influenciadores', 'direita digital'], 'PT': ['petista', 'petistas', 'gleisi', 'edinho silva', 'bancada do pt', 'diretorio nacional do pt'],
  'Mídia tradicional': ['globo', 'grande imprensa', 'emissora'], 'Agro': ['agronegocio', 'agro', 'ruralista', 'ruralistas', 'fpa', 'bancada ruralista'],
  'Evangélicos': ['evangelico', 'evangelicos', 'evangelica', 'igreja', 'pastor', 'bancada evangelica'], 'Gov. de direita': ['tarcisio', 'zema', 'caiado', 'ratinho', 'jorginho mello'],
  'Movimentos': ['mst', 'cut', 'movimentos sociais', 'movimento social', 'sindicato', 'sindicatos', 'une'], 'Esquerda aliada': ['psol', 'pcdob', 'psb', 'pdt', 'boulos'],
};
// governismo e coesão das bancadas nas votações nominais do mês (monitor de votações, a partir de 26/10/2026)
function blocosVotos({ nominais = [], parl = {} }) {
  const out = [];
  for (const [casa, nome] of [['c', 'Câmara'], ['s', 'Senado']]) {
    const vs = nominais.filter(v => v.casa === casa); if (!vs.length) continue;
    const ix = indices(vs, parl[casa] || {});
    const P = ix.partidos.filter(p => p.membros >= (casa === 'c' ? 5 : 2));
    out.push({ id: `votos-${casa}`, titulo: `${nome}: governismo e coesão das bancadas (${vs.length} votações nominais)`, tipo: 'tabela', cabecalho: ['Partido', 'Parlamentares', 'Governismo (%)', 'Coesão (Rice, 0–100)'], linhas: P.map(p => [p.partido, p.membros, p.governismo ?? '—', p.coesao]),
      nota: 'Governismo: parcela dos votos Sim e Não da bancada iguais à orientação do governo. Coesão: índice de Rice, |Sim − Não| / (Sim + Não), média das votações. Detalhe voto a voto em Congresso → Votações nominais.' });
    const ind = Object.entries(ix.parlamentares).filter(([, p]) => p.baseGov >= Math.max(2, Math.ceil(vs.length / 3)));
    const faixa = (a, b) => ind.filter(([, p]) => p.governismo >= a && p.governismo < b).length;
    out.push({ id: `mapa-${casa}`, titulo: `${nome}: mapa de governismo individual`, tipo: 'tabela', cabecalho: ['Faixa', 'Parlamentares'], linhas: [['Base fiel (90% ou mais)', faixa(90, 101)], ['Base condicional (60% a 89%)', faixa(60, 90)], ['Pêndulo (40% a 59%)', faixa(40, 60)], ['Oposição (menos de 40%)', faixa(0, 40)]], nota: 'Conta quem votou Sim ou Não em ao menos um terço das votações com orientação do governo no mês.' });
  }
  return out;
}
export function atores(ctx) {
  const { corpus, prev, base, comp } = ctx;
  const linhas = base.atores.ipe.map(([nome, ipe, rede]) => { const h = contar(corpus, ATORES[nome] || [norm(nome)]); const sens = h.filter(x => /crise|critica|denuncia|derrota|investigac|ataque|pressao|recua|desgaste/.test(x._n)).length; return { nome, ipe, rede, mencoes: h.length, sensiveis: sens, evidencias: top(h, 2) }; });
  const mx = Math.max(1, ...linhas.map(l => l.mencoes));
  linhas.forEach(l => { l.visibilidade = Math.round(l.mencoes / mx * 100); l.ipeMes = Math.round(0.75 * l.ipe + 0.25 * l.visibilidade); const p = prev?.blocos?.find(b => b.id === 'ipe')?.linhas?.find(x => x.nome === l.nome); l.anterior = p ? p.ipeMes : null; l.delta = p ? l.ipeMes - p.ipeMes : null; });
  linhas.sort((a, b) => b.ipeMes - a.ipeMes);
  const redes = {}; linhas.forEach(l => { redes[l.rede] = (redes[l.rede] || 0) + l.ipeMes; }); const tot = Object.values(redes).reduce((a, b) => a + b, 0) || 1;
  const redesL = Object.entries(redes).map(([rede, v]) => ({ rede, peso: +(v / tot * 100).toFixed(1), manual: base.atores.redes[rede] }));
  const cad = c => { const m = comp?.[c]?.membros || []; const conta = f => m.filter(f).length; const ESQ = /^(PT|PCDOB|PV|PSB|PSOL|REDE|PDT)$/; const CEN = /^(MDB|PSD|PP|UNIAO|REPUBLICANOS|PODE|PSDB|CIDADANIA|AVANTE|SOLIDARIEDADE|PRD)$/; const k = p => norm(p).toUpperCase().replace(/[^A-Z]/g, ''); return { esquerda: conta(x => ESQ.test(k(x.partido))), centro: conta(x => CEN.test(k(x.partido))), direita: conta(x => /^(PL|NOVO|MISSAO)$/.test(k(x.partido))), total: m.length }; };
  const cd = cad('camara'), sf = cad('senado');
  const subiu = linhas.filter(l => l.delta > 0).sort((a, b) => b.delta - a.delta)[0], caiu = linhas.filter(l => l.delta < 0).sort((a, b) => a.delta - b.delta)[0];
  const maisVisto = linhas.slice().sort((a, b) => b.mencoes - a.mencoes)[0];
  return {
    indicadores: [ind('Ator mais visível no mês', maisVisto?.nome || '—', prev, { nota: `${maisVisto?.mencoes || 0} menções` }), ind('Peso da rede conservadora', redesL.find(r => r.rede === 'conservadora')?.peso ?? null, prev, { unidade: '%', nota: `manual: ${base.atores.redes.conservadora}%` }), ind('Câmara: esquerda em exercício', cd.esquerda, prev, { unidade: 'deputados' }), ind('Senado: esquerda em exercício', sf.esquerda, prev, { unidade: 'senadores' })],
    blocos: [
      { id: 'ipe', titulo: 'Índice de Poder Estratégico ajustado pelo mês', tipo: 'ipe', linhas, nota: 'IPE do mês = 75% do IPE do manual (Seção 6.1) + 25% da visibilidade no noticiário e nas falas do mês (0 a 100). É uma atualização experimental, para leitura de tendência.' },
      { id: 'redes', titulo: 'Peso das redes de atores', tipo: 'redes', linhas: redesL },
      ...blocosVotos(ctx),
      { id: 'casas', titulo: 'Forças em exercício no Congresso', tipo: 'tabela', cabecalho: ['Casa', 'Esquerda', 'Centro', 'Direita', 'Total'], linhas: [['Câmara', cd.esquerda, cd.centro, cd.direita, cd.total], ['Senado', sf.esquerda, sf.centro, sf.direita, sf.total]] },
    ],
    fatos: { maisVisto, subiu, caiu, redesL, cd, sf },
  };
}

/* ------------------------------ Série histórica: registros do mandato ------------------------------ */
export function historia(ctx) {
  const { prev, comp, votos, eventosMes, falas, atosMes, registrosAnteriores } = ctx;
  const k = p => norm(p).toUpperCase().replace(/[^A-Z]/g, '');
  const conta = (c, re) => (comp?.[c]?.membros || []).filter(m => re.test(k(m.partido))).length;
  const nom = votos.filter(v => v.vitoria !== null), taxa = nom.length ? Math.round(nom.filter(v => v.vitoria).length / nom.length * 100) : null;
  const trocas = eventosMes.filter(e => e.tipo === 'partido').length, mov = eventosMes.filter(e => e.tipo !== 'partido').length;
  const pres = falas.filter(f => f.atores?.some(a => /Presidente/.test(a))).length;
  const reg = { mes: ctx.id, ptCamara: conta('camara', /^PT$/), esqCamara: conta('camara', /^(PT|PCDOB|PV|PSB|PSOL|REDE|PDT)$/), baseCamara: conta('camara', /^(PT|PCDOB|PV|PSB|PSOL|REDE|PDT|MDB|PSD)$/), plCamara: conta('camara', /^PL$/), ptSenado: conta('senado', /^PT$/), esqSenado: conta('senado', /^(PT|PCDOB|PV|PSB|PSOL|REDE|PDT)$/), taxaVitoria: taxa, votacoes: nom.length, trocas, movimentos: mov, falasPresidente: pres, decretos: atosMes.filter(a => a.tipo === 'Decreto').length, mps: atosMes.filter(a => a.tipo === 'Medida Provisória').length };
  const serie = [...registrosAnteriores.filter(r => r.mes !== reg.mes), reg].sort((a, b) => a.mes.localeCompare(b.mes));
  return {
    indicadores: [ind('Taxa de vitória do governo (Câmara)', taxa, prev, { unidade: '%', nota: `meta do manual: acima de 75% · ${nom.length} votações` }), ind('Esquerda na Câmara (em exercício)', reg.esqCamara, prev, { unidade: 'deputados', nota: 'meta 2030: cerca de 170' }), ind('Base ampliada na Câmara (esquerda + MDB + PSD)', reg.baseCamara, prev, { unidade: 'deputados', nota: 'maioria absoluta: 257' }), ind('Trocas de partido no mês', trocas, prev)],
    blocos: [
      { id: 'registro', titulo: 'Registro mensal do mandato', tipo: 'serie', linhas: serie, colunas: [['taxaVitoria', 'Vitória do governo (%)'], ['esqCamara', 'Esquerda na Câmara'], ['baseCamara', 'Base ampliada na Câmara'], ['plCamara', 'PL na Câmara'], ['esqSenado', 'Esquerda no Senado'], ['trocas', 'Trocas de partido'], ['movimentos', 'Entradas e saídas'], ['falasPresidente', 'Falas do presidente'], ['decretos', 'Decretos'], ['mps', 'Medidas provisórias']] },
      { id: 'votacoes', titulo: 'Votações nominais com orientação do governo', tipo: 'votacoes', linhas: nom.sort((a, b) => String(b.data).localeCompare(String(a.data))).slice(0, 40) },
    ],
    registro: reg,
    fatos: { reg, taxa, nom: nom.length },
  };
}

/* ------------------------------ Geopolítica e soberania ------------------------------ */
const GEO = {
  'Estados Unidos': ['eua', 'estados unidos', 'trump', 'washington', 'casa branca', 'rubio'], China: ['china', 'chines', 'chinesa', 'pequim', 'xi jinping'],
  'Mercosul e União Europeia': ['mercosul', 'uniao europeia', 'acordo mercosul'], 'Venezuela e vizinhos': ['venezuela', 'maduro', 'delcy', 'argentina', 'milei', 'colombia', 'petro', 'bolivia', 'paraguai'],
  'BRICS e Sul Global': ['brics', 'sul global', 'india', 'africa do sul', 'g20'], 'Oriente Médio e energia': ['ira', 'israel', 'gaza', 'ormuz', 'golfo', 'arabia saudita', 'opep'],
  'Rússia e Ucrânia': ['russia', 'putin', 'ucrania', 'zelensky'], 'Ásia-Pacífico': ['asean', 'filipinas', 'japao', 'indonesia', 'vietna', 'coreia'],
};
const PRESSAO = ['tarifa', 'tarifaco', 'sobretaxa', 'sancao', 'sancoes', 'magnitsky', 'visto', 'vistos', 'doutrina monroe', 'governo paralelo', 'governo no exilio', 'ingerencia', 'soberania', 'eduardo bolsonaro', 'embaixada'];
export function geopolitica(ctx) {
  const { corpus, prev } = ctx;
  const linhas = Object.entries(GEO).map(([nome, t]) => { const h = contar(corpus, t); const a = prev?.blocos?.find(b => b.id === 'frentes')?.linhas?.find(l => l.nome === nome)?.mencoes ?? null; return { nome, mencoes: h.length, anterior: a, variacao: pct(h.length, a), evidencias: top(h, 2) }; }).sort((a, b) => b.mencoes - a.mencoes);
  const eua = contar(corpus, GEO['Estados Unidos']); const press = eua.filter(d => PRESSAO.some(t => d._n.includes(borda(t))));
  const falasExt = corpus.filter(d => d.tipoDoc === 'fala' && contar([d], Object.values(GEO).flat()).length);
  const soberania = contar(corpus, ['soberania', 'soberano', 'soberana']);
  return {
    indicadores: [ind('Frente externa mais presente', linhas[0]?.nome || '—', prev, { nota: `${linhas[0]?.mencoes || 0} menções` }), ind('Notícias de pressão dos EUA', press.length, prev, { nota: 'tarifas, sanções, vistos, ingerência' }), ind('Falas do governo sobre política externa', falasExt.length, prev), ind('Menções a soberania', soberania.length, prev)],
    blocos: [
      { id: 'frentes', titulo: 'Frentes da política externa no mês', tipo: 'barras', campo: 'mencoes', rotulo: 'nome', linhas },
      { id: 'pressao', titulo: 'Pressão dos EUA: candidatos à linha do tempo', tipo: 'lista', linhas: top(press, 8), nota: 'Notícias do mês que combinam EUA com tarifa, sanção, vistos, ingerência ou soberania. A equipe decide o que entra na linha do tempo do manual.' },
      { id: 'falasExt', titulo: 'O governo falando de política externa', tipo: 'lista', linhas: top(falasExt, 6) },
    ],
    fatos: { linhas, press: press.length, falasExt: falasExt.length },
  };
}

/* ------------------------------ Estado, plataformas e método ------------------------------ */
const ESTADO = {
  'Emendas e orçamento': ['emendas', 'emenda pix', 'emendas parlamentares', 'orcamento secreto', 'loa', 'ldo', 'orcamento'],
  'Patrimonialismo e clientelismo': ['cargos', 'nomeacao', 'nomeacoes', 'indicacao politica', 'fisiologismo', 'toma la da ca', 'loteamento', 'apadrinhado', 'nepotismo'],
  'Integridade e controle': ['fraude', 'corrupcao', 'operacao da pf', 'policia federal', 'cgu', 'tcu', 'desvio', 'improbidade', 'lavagem'],
  'Plataformas e regulação': ['big tech', 'big techs', 'regulacao das redes', 'plataformas digitais', 'marco civil', 'redes sociais', 'desinformacao', 'fake news'],
  'IA e dados': ['inteligencia artificial', ' ia ', 'algoritmo', 'dados pessoais', 'lgpd', 'data center', 'datacenter'],
  'Governo digital e serviços': ['gov br', 'pix', 'inss', 'servicos digitais', 'governo digital', 'identidade digital', 'atendimento'],
};
export function teoria(ctx) {
  const { corpus, prev, atosMes } = ctx;
  const linhas = Object.entries(ESTADO).map(([nome, t]) => { const h = contar(corpus, t); const a = prev?.blocos?.find(b => b.id === 'eixos')?.linhas?.find(l => l.nome === nome)?.mencoes ?? null; return { nome, mencoes: h.length, anterior: a, variacao: pct(h.length, a), evidencias: top(h, 3) }; }).sort((a, b) => b.mencoes - a.mencoes);
  const atosDig = atosMes.filter(a => /digital|dados|plataforma|tecnologia|inteligencia artificial|governo digital/i.test(norm(`${a.titulo} ${a.ementa}`)));
  const atosInt = atosMes.filter(a => /integridade|corrup|controle|transparen|fraude/i.test(norm(`${a.titulo} ${a.ementa}`)));
  return {
    indicadores: [ind('Eixo mais presente', linhas[0]?.nome || '—', prev, { nota: `${linhas[0]?.mencoes || 0} menções` }), ind('Menções a emendas e orçamento', linhas.find(l => l.nome === 'Emendas e orçamento')?.mencoes ?? 0, prev), ind('Menções a plataformas, IA e dados', (linhas.find(l => l.nome === 'Plataformas e regulação')?.mencoes || 0) + (linhas.find(l => l.nome === 'IA e dados')?.mencoes || 0), prev), ind('Atos sobre digital e integridade', atosDig.length + atosInt.length, prev)],
    blocos: [
      { id: 'eixos', titulo: 'Eixos do Estado e das plataformas no mês', tipo: 'eixos', linhas },
      { id: 'atos', titulo: 'Atos normativos ligados a governo digital e integridade', tipo: 'lista', linhas: [...atosDig, ...atosInt].slice(0, 10).map(a => ({ titulo: `${a.titulo} — ${(a.ementa || '').slice(0, 160)}`, url: a.url, data: a.data, fonte: a.orgao })) },
    ],
    fatos: { linhas },
  };
}

export const MODELOS = { historia, atores, foresight, geopolitica, teoria };
export const NOMES = { historia: 'Série histórica', atores: 'Atores e poder', foresight: 'Conjuntura e foresight', geopolitica: 'Geopolítica e soberania', teoria: 'Estado, plataformas e método' };
