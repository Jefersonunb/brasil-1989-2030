// Aplicação Express: serve o front-end (web/) e uma API JSON com os dados do manual.
// O mesmo front-end é publicado no GitHub Pages; lá, as rotas /api não existem e a
// aplicação funciona só com os arquivos estáticos.
import express from 'express';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const WEB_DIR = process.env.WEB_DIR || path.join(root, 'web');

const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
const startedAt = new Date();

// Os JSON do manual são lidos uma vez e mantidos em memória.
const cache = new Map();
async function loadJson(name) {
  if (!cache.has(name)) cache.set(name, JSON.parse(await readFile(path.join(WEB_DIR, 'data', name), 'utf8')));
  return cache.get(name);
}

export function versionInfo() {
  return {
    name: pkg.name,
    version: pkg.version,
    commit: process.env.GIT_SHA || 'local',
    builtAt: process.env.BUILD_DATE || null,
    mode: process.env.APP_MODE || 'servidor',
  };
}

export function createApp({ monitor = null, integracao = null } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);

  // Cabeçalhos de segurança básicos (sem CSP, porque a página usa estilos inline).
  app.use((req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'SAMEORIGIN',
    });
    next();
  });

  /* ---------- API ---------- */
  const api = express.Router();
  api.get('/health', (req, res) => res.json({ status: 'ok', uptime: Math.round(process.uptime()), startedAt: startedAt.toISOString() }));
  api.get('/version', (req, res) => res.json(versionInfo()));
  api.get('/data', async (req, res, next) => { try { res.json(await loadJson('data.json')); } catch (e) { next(e); } });
  api.get('/data/:key', async (req, res, next) => {
    try {
      const data = await loadJson('data.json');
      if (!Object.hasOwn(data, req.params.key)) return res.status(404).json({ error: 'Chave não encontrada', chaves: Object.keys(data) });
      res.json(data[req.params.key]);
    } catch (e) { next(e); }
  });
  api.get('/manual', async (req, res, next) => {
    try {
      const m = await loadJson('manual.json');
      // Sumário leve; o texto completo de cada seção vem por /api/manual/secoes/:id
      res.json({ title: m.title, parts: m.parts.map(p => ({ num: p.num, title: p.title, sections: p.sections.map(s => ({ id: s.id, num: s.num, title: s.title })) })) });
    } catch (e) { next(e); }
  });
  api.get('/manual/secoes/:id', async (req, res, next) => {
    try {
      const m = await loadJson('manual.json');
      for (const p of m.parts) for (const s of p.sections) if (s.id === req.params.id) return res.json(s);
      res.status(404).json({ error: 'Seção não encontrada' });
    } catch (e) { next(e); }
  });
  api.get('/busca', async (req, res, next) => {
    try {
      const q = String(req.query.q || '').trim().toLowerCase();
      if (q.length < 3) return res.status(400).json({ error: 'Informe ao menos 3 caracteres em ?q=' });
      const m = await loadJson('manual.json');
      const strip = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
      const hits = [];
      for (const p of m.parts) for (const s of p.sections) {
        const t = strip(s.html), i = t.toLowerCase().indexOf(q);
        if (i >= 0) hits.push({ id: s.id, num: s.num, title: s.title, trecho: '…' + t.slice(Math.max(0, i - 80), i + q.length + 120).trim() + '…' });
      }
      res.json({ q, total: hits.length, resultados: hits.slice(0, 50) });
    } catch (e) { next(e); }
  });
  // monitores em tempo real (só existem no servidor; no GitHub Pages os arquivos são gerados por coleta agendada)
  // integração com o GitHub: versão em uso x último commit, e sincronização da coleta online
  api.get('/integracao', async (req, res) => {
    if (!integracao) return res.json({ ativa: false });
    if (req.query.agora !== undefined) await integracao.verificarVersao();
    res.json({ ativa: true, ...integracao.estado });
  });
  api.get('/monitor/status', async (req, res) => {
    if (!monitor) return res.json({ ativo: false });
    res.json({ ativo: true, ocupado: monitor.ocupado, ...monitor.status });
  });
  let ultimoPedido = 0;
  api.post('/monitor/atualizar', async (req, res) => {
    if (!monitor) return res.status(503).json({ error: 'Monitor desligado neste servidor' });
    if (Date.now() - ultimoPedido < 60e3) return res.status(429).json({ error: 'Aguarde um minuto entre atualizações manuais' });
    ultimoPedido = Date.now();
    if (req.query.quais === 'ia') { monitor.briefing(true).catch(() => {}); return res.status(202).json({ ok: true, mensagem: 'Briefing iniciado' }); }
    const quais = String(req.query.quais || '').split(',').filter(x => ['falas', 'atos', 'agenda', 'composicao', 'ministerios', 'votacoes', 'locais', 'secretariados', 'analises'].includes(x));
    monitor.executar(quais.length ? quais : ['falas', 'agenda', 'atos']).catch(() => {});
    res.status(202).json({ ok: true, mensagem: 'Coleta iniciada' });
  });
  api.use((req, res) => res.status(404).json({ error: 'Rota da API não encontrada' }));
  app.use('/api', api);

  /* ---------- service worker ---------- */
  // Sem carimbo de versão (execução com npm start), usa o horário de início do servidor,
  // para que cada reinício publique um cache novo.
  app.get('/sw.js', async (req, res, next) => {
    try {
      const src = await readFile(path.join(WEB_DIR, 'sw.js'), 'utf8');
      const stamp = process.env.GIT_SHA && process.env.GIT_SHA !== 'local' ? process.env.GIT_SHA : 'dev-' + startedAt.getTime();
      res.set({ 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-cache' }).send(src.replace('__BUILD__', stamp));
    } catch (e) { next(e); }
  });

  // dados dos monitores: os do próprio contêiner; enquanto ele não tiver um arquivo (primeira coleta
  // ou fonte bloqueada na rede local), usa a cópia publicada no GitHub Pages
  const espelho = new Map();
  const PAGES = process.env.PAGES_URL || 'https://jefersonunb.github.io/brasil-1989-2030';
  async function doGitHub(nome) {
    const c = espelho.get(nome); if (c && Date.now() - c.t < 5 * 60e3) return c.txt;
    try { const r = await fetch(`${PAGES}/monitor/${nome}.json`, { headers: { 'Cache-Control': 'no-cache' } }); if (!r.ok) return null; const txt = await r.text(); espelho.set(nome, { t: Date.now(), txt }); return txt; } catch { return null; }
  }
  app.get('/monitor/:nome.json', async (req, res, next) => {
    if (!monitor) return next();
    if (!/^[a-z][a-z0-9-]*$/.test(req.params.nome)) return next();
    let txt = await monitor.arquivo(req.params.nome), origem = 'conteiner';
    const vazio = t => { try { const d = JSON.parse(t); return req.params.nome === 'ministerios' && !(d.pastas || []).some(p => p.titular); } catch { return true; } };
    if ((!txt || vazio(txt)) && process.env.ESPELHO_GITHUB !== 'off') { const g = await doGitHub(req.params.nome); if (g) { txt = g; origem = 'github-pages'; } }
    if (!txt) return res.status(404).json({ error: 'Ainda coletando: tente em instantes' });
    res.set({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache', 'X-Origem-Dados': origem }).send(txt);
  });

  // análises mensais: as geradas pelo servidor; as do repositório saem pelos arquivos estáticos
  app.get(/^\/analises\/(indice|[a-z]+\/\d{4}-\d{2})\.json$/, async (req, res, next) => {
    if (!monitor) return next();
    try { const txt = await readFile(path.join(monitor.dir, req.path.slice(1)), 'utf8'); res.set({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' }).send(txt); }
    catch { next(); }
  });

  /* ---------- front-end estático ---------- */
  app.use(express.static(WEB_DIR, {
    extensions: ['html'],
    setHeaders(res, file) {
      if (/\.(html|json|webmanifest)$/.test(file) || file.endsWith(path.join('data', 'data.js')) || file.endsWith(path.join('data', 'manual.js'))) res.set('Cache-Control', 'no-cache');
      else if (file.includes(`${path.sep}docs${path.sep}`)) res.set('Cache-Control', 'public, max-age=3600');
      else res.set('Cache-Control', 'public, max-age=86400');
    },
  }));
  app.use((req, res) => res.status(404).sendFile(path.join(WEB_DIR, 'index.html')));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => { console.error(err); res.status(500).json({ error: 'Erro interno' }); });
  return app;
}
