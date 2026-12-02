// Preferências da interface: tema claro/escuro, tamanho do texto e menu recolhido.
(() => {
  const root = document.documentElement;
  const save = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} };
  const dark = () => root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;

  const tb = document.getElementById('themeBtn');
  const paint = () => {
    if (!tb) return;
    const d = dark();
    tb.innerHTML = `<svg class="i" aria-hidden="true"><use href="#i-${d ? 'sun' : 'moon'}"/></svg><span>${d ? 'Claro' : 'Escuro'}</span>`;
    tb.setAttribute('aria-label', d ? 'Usar tema claro' : 'Usar tema escuro');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', d ? '#0B1730' : '#0E2A5C');
  };
  tb && tb.addEventListener('click', () => { const t = dark() ? 'light' : 'dark'; root.dataset.theme = t; save('tema', t); paint(); window.dispatchEvent(new HashChangeEvent('hashchange')); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', paint);
  paint();

  const SIZES = ['', 'g', 'gg'];
  const fb = document.getElementById('fsBtn');
  fb && fb.addEventListener('click', () => {
    const n = SIZES[(SIZES.indexOf(root.dataset.fs || '') + 1) % SIZES.length];
    if (n) root.dataset.fs = n; else delete root.dataset.fs;
    save('fonte', n || null);
    fb.title = n === 'gg' ? 'Voltar ao tamanho normal do texto' : 'Aumentar o tamanho do texto';
    fb.innerHTML = `<b>${n === 'gg' ? 'A−' : 'A+'}</b>`;
  });

  const mb = document.getElementById('navMin');
  mb && mb.addEventListener('click', () => {
    const on = root.classList.toggle('nav-min');
    save('menu', on ? 'recolhido' : null);
    mb.title = mb.ariaLabel = on ? 'Expandir o menu' : 'Recolher o menu';
  });
})();
