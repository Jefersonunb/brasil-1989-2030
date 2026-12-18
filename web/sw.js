/* Service worker da aplicação: permite instalar e usar sem conexão.
   BUILD é substituído pelo commit na publicação (Docker e GitHub Pages); cada versão
   nova cria um cache novo e apaga os antigos. */
const BUILD = '__BUILD__';
const SHELL = 'shell-' + BUILD;
const RUNTIME = 'runtime-' + BUILD;
const SHELL_FILES = [
  './', 'index.html', 'manifest.webmanifest',
  'assets/style.css?v=20', 'assets/app.js?v=18', 'assets/monitor.js?v=10', 'assets/analises.js?v=2', 'assets/nota.js?v=1', 'assets/guia.js?v=1', 'assets/info.js?v=3', 'assets/extras.js?v=3', 'assets/territorios.js?v=5', 'assets/eleicoes-uf.js?v=1', 'assets/ui.js?v=1', 'assets/runtime.js?v=1', 'assets/pwa.js?v=2',
  'data/data.js', 'data/manual.js',
  'assets/fonts/ibm-plex-sans-latin-400-normal.woff2', 'assets/fonts/ibm-plex-sans-latin-500-normal.woff2', 'assets/fonts/ibm-plex-sans-latin-600-normal.woff2', 'assets/fonts/ibm-plex-sans-latin-700-normal.woff2', 'assets/fonts/ibm-plex-mono-latin-400-normal.woff2', 'assets/fonts/ibm-plex-mono-latin-500-normal.woff2',
  'assets/icons/siec-icon-192.png', 'assets/icons/siec-mark.png', 'assets/icons/siec-icon-512.png', 'assets/icons/siec-favicon-32.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(SHELL_FILES)));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== SHELL && k !== RUNTIME) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('message', (e) => { if (e.data === 'skipWaiting') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  const path = url.pathname;
  // API e documentos grandes: sempre pela rede (os PDFs e Word não ficam no cache).
  if (path.includes('/api/') || path.includes('/docs/') || req.headers.has('range')) return;

  // Página e dados: rede primeiro, cache se estiver sem conexão.
  if (req.mode === 'navigate' || path.endsWith('version.json') || path.includes('/data/') || path.includes('/monitor/') || path.includes('/analises/')) {
    e.respondWith((async () => {
      try {
        const res = await fetch(req);
        if (res.ok && !path.endsWith('version.json')) (await caches.open(SHELL)).put(req.mode === 'navigate' ? 'index.html' : req, res.clone());
        return res;
      } catch {
        return (await caches.match(req.mode === 'navigate' ? 'index.html' : req, { ignoreSearch: req.mode === 'navigate' }))
          || (await caches.match('./')) || Response.error();
      }
    })());
    return;
  }

  // Estilos, scripts, fontes e figuras: cache primeiro; o que não estiver é buscado e guardado.
  e.respondWith((async () => {
    const hit = await caches.match(req);
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res.ok) (await caches.open(RUNTIME)).put(req, res.clone());
      return res;
    } catch {
      return Response.error();
    }
  })());
});
