// Modelo de análise de conjuntura (regras explícitas e verificáveis, sem caixa-preta).
// Para cada fala, ato ou proposição: identifica temas (ligados às políticas do manual) e sinais de
// janela de oportunidade, questão sensível e possibilidade de parceria, guardando os termos que
// justificam cada marcação. No agregado: tendências por tema (7 dias contra as 3 semanas anteriores),
// termos em alta, temas por ator e cruzamento com a pauta do Congresso e os atos do Executivo.
import { norm } from './util.js';

export const TEMAS = [
  { id: 'seguranca', nome: 'Segurança pública e crime organizado', politica: '10.1', termos: ['seguranca publica', 'crime organizado', 'faccao', 'faccoes', 'antifaccao', 'milicia', 'policia', 'trafico', 'presidio', 'violencia', 'homicidio', 'pec da seguranca', 'lavagem de dinheiro', 'susp'] },
  { id: 'custo', nome: 'Custo de vida e energia', politica: '10.2', termos: ['custo de vida', 'inflacao', 'preco dos alimentos', 'precos', 'alimentos', 'combustivel', 'gasolina', 'diesel', 'conta de luz', 'tarifa de energia', 'energia eletrica', 'gas de cozinha', 'juros', 'selic', 'desenrola', 'endividamento', 'cesta basica'] },
  { id: 'trabalho', nome: 'Trabalho, renda e plataformas', politica: '10.3', termos: ['emprego', 'desemprego', 'salario minimo', '40 horas', 'escala 6x1', '6x1', 'jornada', 'trabalhador', 'aplicativo', 'entregadores', 'motoristas de aplicativo', 'clt', 'carteira assinada', 'renda', 'inss', 'aposentad', 'previdencia'] },
  { id: 'saude', nome: 'Saúde e cuidado', politica: '10.4', termos: ['sus', 'saude', 'hospital', 'mais medicos', 'agora tem especialistas', 'vacina', 'medicamento', 'farmacia popular', 'cuidado', 'atencao primaria', 'fila', 'cirurgia'] },
  { id: 'desenvolvimento', nome: 'Desenvolvimento, indústria e minerais críticos', politica: '10.5', termos: ['industria', 'nova industria brasil', 'neoindustrializacao', 'minerais criticos', 'terras raras', 'litio', 'pac', 'infraestrutura', 'bndes', 'exportac', 'investimento', 'ferrovia', 'rodovia', 'porto', 'aeroporto', 'concess', 'petrobras', 'pib'] },
  { id: 'digital', nome: 'Soberania digital e inovação', politica: '10.6', termos: ['big tech', 'plataformas digitais', 'inteligencia artificial', ' ia ', 'redes sociais', 'regulacao das redes', 'data center', 'datacenter', 'soberania digital', 'pix', 'dados pessoais', 'desinformacao', 'fake news', 'ciberseguranca', 'semicondutor'] },
  { id: 'integridade', nome: 'Integridade e eficiência do Estado', politica: '10.7', termos: ['corrupcao', 'emendas', 'emenda pix', 'transparencia', 'fraude', 'desvio', 'eficiencia', 'cgu', 'tcu', 'gasto publico', 'reforma administrativa', 'servico publico', 'processo administrativo'] },
  { id: 'fiscal', nome: 'Fiscal, orçamento e tributos', politica: null, termos: ['arcabouco', 'meta fiscal', 'orcamento', 'ldo', 'loa', 'deficit', 'superavit', 'reforma tributaria', 'imposto de renda', 'isencao', 'tributacao', 'imposto', 'ajuste fiscal', 'credito extraordinario', 'divida publica', 'contingenciamento'] },
  { id: 'social', nome: 'Proteção social, fome e moradia', politica: null, termos: ['bolsa familia', 'fome', 'pobreza', 'minha casa', 'moradia', 'habitacao', 'assistencia social', 'cadunico', 'gas do povo', 'pe-de-meia', 'beneficio'] },
  { id: 'educacao', nome: 'Educação', politica: null, termos: ['educacao', 'escola', 'universidade', 'ensino', 'professor', 'creche', 'enem', 'alfabetizacao', 'instituto federal', 'mec'] },
  { id: 'ambiente', nome: 'Clima, ambiente e transição energética', politica: null, termos: ['clima', 'cop', 'amazonia', 'desmatamento', 'queimada', 'transicao energetica', 'floresta', 'meio ambiente', 'ambiental', 'margem equatorial', 'biocombustivel', 'hidrogenio verde', 'enchente', 'seca'] },
  { id: 'agro', nome: 'Agricultura, agro e reforma agrária', politica: null, termos: ['agricultura', 'agro', 'safra', 'plano safra', 'reforma agraria', 'agricultura familiar', 'pecuaria', 'desapropriacao', 'assentamento', 'imoveis rurais'] },
  { id: 'externa', nome: 'Política externa e soberania', politica: null, termos: ['estados unidos', 'eua', 'trump', 'tarifaco', 'sobretaxa', 'china', 'mercosul', 'uniao europeia', 'brics', 'onu', 'venezuela', 'soberania', 'embaixada', 'diplomac', 'asean', 'g20', 'cupula', 'america latina'] },
  { id: 'institucional', nome: 'Relação entre Poderes e disputa política', politica: null, termos: ['congresso', 'stf', 'supremo', 'senado', 'camara', 'motta', 'alcolumbre', 'veto', 'medida provisoria', ' pec ', 'oposicao', 'anistia', 'impeachment', 'cpi', 'golpe', 'eleicao', 'eleitoral', 'tse', 'base aliada', 'centrao', 'reforma ministerial'] },
];
export const SINAIS = {
  janela: { nome: 'Janela de oportunidade', termos: ['lanca', 'lancamento', 'lancou', 'anuncia', 'anunciou', 'anuncio', 'programa', 'edital', 'consulta publica', 'regulamenta', 'regulamentacao', 'plano nacional', 'marco legal', 'envia ao congresso', 'enviou ao congresso', 'projeto de lei', 'assina', 'assinou', 'sanciona', 'sancionou', 'decreto', 'nova politica', 'prioridade', 'vamos fazer', 'proposta', 'aprovad', 'investimento de', 'recursos para', 'liberacao', 'amplia', 'ampliacao', 'retomada', 'novo', 'nova'] },
  sensivel: { nome: 'Questão sensível', termos: ['crise', 'denuncia', 'investigacao', 'escandalo', 'cpi', 'veto', 'derrubada', 'critica', 'polemica', 'conflito', 'greve', 'tarifaco', 'sobretaxa', 'ameaca', 'pressao', 'fraude', 'corrupcao', 'impeachment', 'demissao', 'recuo', 'desgaste', 'rejeicao', 'impasse', 'embate', 'ataque', 'tragedia', 'desastre', 'operacao da pf', 'policia federal', 'pede desculpas', 'desculpas', 'reprova', 'queda', 'deficit', 'derrota', 'protesto', 'sancoes', 'inelegib', 'julgamento'] },
  parceria: { nome: 'Possibilidade de parceria', termos: ['parceria', 'acordo', 'cooperacao', 'convenio', 'consorcio', 'memorando', 'alianca', 'governador', 'prefeito', 'municipios', 'estados', 'setor privado', 'empresarios', 'empresas', 'bndes', 'universidade', 'sociedade civil', 'organismos internacionais', 'financiamento', 'ppp', 'parceria publico-privada', 'acordo comercial', 'sindicato', 'movimentos', 'frente parlamentar', 'bancada', 'entidades', 'conselho', 'pacto'] },
};
const STOP = new Set('a o e de da do das dos em no na nos nas um uma para por com sem que se ao aos as os ou mais menos sobre entre apos ate como pelo pela pelos pelas seu sua seus suas ele ela eles elas isso este esta esse essa nao sim ja foi sao ser ter tem diz disse afirma afirmou ministro ministra presidente lula governo brasil federal nacional ano anos dia dias hoje nesta neste nessa nesse diz vai vao pode deve todos todas muito tambem ainda apenas quando onde porque bom ministro sobre fala entrevista agencia brasil gov canal video ao vivo live'.split(' '));

const borda = t => (t.startsWith(' ') ? t : ' ' + t) + (t.trim().length <= 4 && !t.endsWith(' ') ? ' ' : '');
const achar = (n, termos) => termos.filter(t => n.includes(borda(t))).map(t => t.trim());
export function analisarTexto(txt) {
  const n = ' ' + norm(txt).replace(/[^\w\s-]/g, ' ').replace(/\s+/g, ' ') + ' ';
  const temas = TEMAS.map(t => ({ id: t.id, termos: achar(n, t.termos) })).filter(t => t.termos.length).sort((a, b) => b.termos.length - a.termos.length);
  const sinais = {};
  for (const [k, s] of Object.entries(SINAIS)) { const m = achar(n, s.termos); if (m.length) sinais[k] = m; }
  return { temas: temas.map(t => t.id), porTema: Object.fromEntries(temas.map(t => [t.id, t.termos])), sinais };
}
function palavras(txt) { return norm(txt).replace(/[^\w\s]/g, ' ').split(/\s+/).filter(w => w.length > 3 && !STOP.has(w) && !/^\d+$/.test(w)); }

export function analisar({ falas = [], atos = [], agenda = {}, noticias = [] }) {
  const agora = Date.now(), D = 864e5;
  const fal = falas.map(f => ({ ...f, a: f.analise || analisarTexto(`${f.titulo}. ${f.resumo || ''} ${f.texto ? f.texto.slice(0, 4000) : ''}`) }));
  const rec = x => agora - new Date(x.data).getTime();
  // tendências por tema
  const temas = TEMAS.map(t => {
    const ult = fal.filter(f => rec(f) <= 7 * D && f.a.temas.includes(t.id));
    const ant = fal.filter(f => rec(f) > 7 * D && rec(f) <= 28 * D && f.a.temas.includes(t.id));
    const taxa7 = ult.length / 7, taxaAnt = ant.length / 21;
    const variacao = taxaAnt ? (taxa7 - taxaAnt) / taxaAnt : (ult.length ? 1 : 0);
    const tendencia = ant.length < 3 ? (ult.length >= 3 ? 'em evidência' : 'sem histórico') : ult.length >= 2 && variacao >= 0.35 ? 'alta' : variacao <= -0.35 ? 'queda' : 'estável';
    const atosT = atos.filter(a => (a.analise?.temas || []).includes(t.id) && agora - new Date(a.data + 'T12:00:00').getTime() <= 14 * D).length;
    const pautaT = (agenda.eventos || []).flatMap(e => e.pauta || []).filter(i => (i.analise?.temas || []).includes(t.id)).length;
    return { id: t.id, nome: t.nome, politica: t.politica, n7: ult.length, n28: ant.length + ult.length, variacao: Math.round(variacao * 100), tendencia, atos14: atosT, pauta: pautaT, exemplos: ult.slice(0, 3).map(f => ({ titulo: f.titulo, url: f.url, data: f.data })) };
  }).sort((a, b) => b.n7 - a.n7 || b.n28 - a.n28);
  // termos em alta (3 dias contra o período anterior)
  const c3 = new Map(), cb = new Map();
  for (const f of fal) { const m = rec(f) <= 3 * D ? c3 : rec(f) <= 30 * D ? cb : null; if (!m) continue; for (const w of new Set(palavras(f.titulo))) m.set(w, (m.get(w) || 0) + 1); }
  const emAlta = [...c3].filter(([, n]) => n >= 2).map(([w, n]) => ({ termo: w, n, lift: +((n / 3) / (((cb.get(w) || 0) + 1) / 27)).toFixed(1) })).sort((a, b) => b.lift * Math.log(1 + b.n) - a.lift * Math.log(1 + a.n)).slice(0, 18);
  // listas de sinais (pontuação: termos do sinal + temas prioritários do manual + recência + fonte oficial)
  const prioritario = id => TEMAS.find(t => t.id === id)?.politica;
  const pont = (f, s) => (f.a.sinais[s]?.length || 0) * 2 + f.a.temas.filter(prioritario).length * (s === 'janela' ? 2 : 1) + (f.fonteTipo === 'oficial' ? 1 : 0) + Math.max(0, 3 - rec(f) / (3 * D));
  const lista = s => fal.filter(f => f.a.sinais[s] && rec(f) <= 21 * D && (s !== 'janela' || f.a.temas.length)).map(f => ({ id: f.id, titulo: f.titulo, url: f.url, data: f.data, fonte: f.fonteNome, atores: f.atores, temas: f.a.temas.slice(0, 3), termos: f.a.sinais[s].slice(0, 5), pontos: +pont(f, s).toFixed(1) })).sort((a, b) => b.pontos - a.pontos).slice(0, 14);
  // janelas reforçadas: tema com fala recente + item na pauta do Congresso ou ato publicado
  const cruzadas = temas.filter(t => t.n7 && (t.pauta || t.atos14)).map(t => ({ tema: t.id, nome: t.nome, politica: t.politica, falas: t.n7, pauta: t.pauta, atos: t.atos14 }));
  // atores
  const atoresM = new Map();
  for (const f of fal.filter(f => rec(f) <= 14 * D)) for (const a of f.atores) { const o = atoresM.get(a) || { ator: a, n: 0, temas: {} }; o.n++; f.a.temas.forEach(t => { o.temas[t] = (o.temas[t] || 0) + 1; }); atoresM.set(a, o); }
  const atores = [...atoresM.values()].sort((a, b) => b.n - a.n).slice(0, 16).map(o => ({ ator: o.ator, n: o.n, temas: Object.entries(o.temas).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t]) => t) }));
  // sismograma: documentos por dia nos últimos 30 dias e quantos trazem sinais sensíveis
  const dias = {}; const vistos = new Set();
  for (const x of [...falas, ...noticias]) { if (!x.url || vistos.has(x.url)) continue; vistos.add(x.url); const d = new Date(new Date(x.data).getTime() - 3 * 3600e3).toISOString().slice(0, 10); if (agora - new Date(d + 'T12:00:00Z').getTime() > 30 * D) continue; const o = dias[d] ||= { d, docs: 0, sensiveis: 0, governo: 0, top: null };
    o.docs++; const a = x.analise || analisarTexto(`${x.titulo}. ${x.resumo || ''}`); if (a.sinais?.sensivel) { o.sensiveis++; if (!o.top) o.top = { titulo: x.titulo, url: x.url }; } if (x.atores) o.governo++; }
  const atividade = []; for (let k = 29; k >= 0; k--) { const d = new Date(agora - 3 * 3600e3 - k * D).toISOString().slice(0, 10); atividade.push(dias[d] || { d, docs: 0, sensiveis: 0, governo: 0, top: null }); }
  return { geradoEm: new Date().toISOString(), atividade, base: { falas: fal.length, falas7: fal.filter(f => rec(f) <= 7 * D).length, atos: atos.length }, temas, emAlta, janelas: lista('janela'), sensiveis: lista('sensivel'), parcerias: lista('parceria'), cruzadas, atores, metodo: 'Regras explícitas: dicionários de temas ligados às políticas 10.1 a 10.7 do manual e de sinais (oportunidade, sensibilidade, parceria). Tendência compara a média diária dos últimos 7 dias com a das 3 semanas anteriores (alta ≥ +35%, queda ≤ −35%). Cada marcação mostra os termos que a justificam.' };
}
