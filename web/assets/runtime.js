// Indica no rodapé onde a aplicação está rodando e de qual commit ela veio.
// version.json é gerado no build (contêiner Docker e GitHub Pages); /api/health só
// existe quando a aplicação roda no servidor Node do contêiner.
(async () => {
  const el = document.getElementById('runtime');
  if (!el || location.protocol === 'file:') return;
  const get = async (u) => { try { const r = await fetch(u, { cache: 'no-store' }); return r.ok ? r.json() : null; } catch { return null; } };
  const [ver, api] = await Promise.all([get('version.json'), get('api/health')]);
  const where = api ? 'Aplicação local (servidor no contêiner)' : 'Versão online (GitHub Pages)';
  const sha = ver && ver.commit && ver.commit !== 'local' ? ver.commit.slice(0, 7) : null;
  const when = ver && ver.builtAt ? new Date(ver.builtAt).toLocaleDateString('pt-BR') : null;
  el.textContent = [where, sha && `versão ${sha}`, when && `publicada em ${when}`].filter(Boolean).join(' · ');
  el.hidden = false;
})();
