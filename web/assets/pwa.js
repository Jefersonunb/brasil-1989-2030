// Recursos de aplicativo: registro do service worker, botão Instalar,
// aviso de nova versão e aviso de modo sem conexão.
(() => {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;

  const bar = document.createElement('div');
  bar.className = 'appbar'; bar.setAttribute('role', 'status'); bar.hidden = true;
  document.body.appendChild(bar);
  const show = (html, actions = []) => {
    bar.innerHTML = `<span>${html}</span>` + actions.map((a, i) => `<button type="button" data-i="${i}">${a.label}</button>`).join('') + '<button type="button" class="x" aria-label="Fechar">×</button>';
    bar.hidden = false;
    bar.querySelectorAll('button[data-i]').forEach(b => b.addEventListener('click', () => actions[+b.dataset.i].run()));
    bar.querySelector('.x').addEventListener('click', () => { bar.hidden = true; });
  };

  // Service worker e atualização
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloading) { reloading = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js').then(reg => {
    // nova versão: aplica sozinha e recarrega a página (sem depender de clique)
    const offer = (w) => { show('Atualizando para a nova versão…'); w.postMessage('skipWaiting'); };
    const track = (w) => w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); });
    if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
    track(reg.installing);
    reg.addEventListener('updatefound', () => track(reg.installing));
    // Procura atualização ao voltar para a aplicação e a cada hora.
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
    reg.update().catch(() => {});
    setInterval(() => reg.update().catch(() => {}), 15 * 60e3);
  }).catch(() => {});

  // Instalar
  const btn = document.getElementById('installBtn');
  let deferred = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; if (btn) btn.hidden = false; });
  btn && btn.addEventListener('click', async () => {
    if (!deferred) return;
    deferred.prompt();
    await deferred.userChoice.catch(() => null);
    deferred = null; btn.hidden = true;
  });
  window.addEventListener('appinstalled', () => { if (btn) btn.hidden = true; show('Aplicativo instalado. Ele fica disponível no menu de aplicativos do seu sistema.'); });
  if (matchMedia('(display-mode: standalone)').matches) document.documentElement.classList.add('standalone');

  // Sem conexão
  const net = () => { document.documentElement.classList.toggle('offline', !navigator.onLine); if (!navigator.onLine) show('Sem conexão: você está usando a cópia guardada neste aparelho. Os documentos em PDF e Word precisam de internet.'); else if (bar.textContent.startsWith('Sem conexão')) bar.hidden = true; };
  addEventListener('online', net); addEventListener('offline', net); net();
})();
