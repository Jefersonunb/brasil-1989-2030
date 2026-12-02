// Integração do contêiner com o GitHub.
// 1. Verifica (sem token) se a imagem em uso corresponde ao último commit do main.
// 2. Com GITHUB_TOKEN, dispara a cada GITHUB_SYNC_MIN minutos (padrão 30) a coleta no GitHub
//    Actions (workflow_dispatch com so_dados), para que a versão online acompanhe o contêiner.
const REPO = () => process.env.GITHUB_REPO || 'Jefersonunb/brasil-1989-2030';
const API = 'https://api.github.com';

export class Integracao {
  constructor() { this.estado = { repositorio: REPO(), versao: null, sincronizacao: { ligada: Boolean(process.env.GITHUB_TOKEN), intervaloMin: Number(process.env.GITHUB_SYNC_MIN) || 30 } }; }
  cab(token) { return { Accept: 'application/vnd.github+json', 'User-Agent': 'Sismografo', 'X-GitHub-Api-Version': '2022-11-28', ...(token ? { Authorization: `Bearer ${token}` } : {}) }; }
  async verificarVersao() {
    const local = process.env.GIT_SHA || 'local';
    try {
      const r = await fetch(`${API}/repos/${REPO()}/commits/main`, { headers: this.cab(process.env.GITHUB_TOKEN) });
      if (!r.ok) throw new Error(`GitHub respondeu ${r.status}`);
      const c = await r.json();
      // a imagem só muda quando o código muda: commits só de dados (análises arquivadas) não exigem atualização
      let emDia = local === c.sha;
      if (!emDia && local !== 'local') {
        const cmp = await fetch(`${API}/repos/${REPO()}/compare/${local}...${c.sha}`, { headers: this.cab(process.env.GITHUB_TOKEN) });
        if (cmp.ok) { const j = await cmp.json(); emDia = (j.files || []).every(f => f.filename.startsWith('web/analises/')); this.estado.versao = { commitsAFrente: j.ahead_by }; }
      }
      this.estado.versao = { ...(this.estado.versao || {}), conteiner: local, github: c.sha, githubData: c.commit?.committer?.date, mensagem: c.commit?.message?.split('\n')[0], emDia, verificadoEm: new Date().toISOString() };
    } catch (e) { this.estado.versao = { conteiner: local, erro: String(e.message || e), verificadoEm: new Date().toISOString() }; }
  }
  async dispararColeta() {
    const s = this.estado.sincronizacao; if (!s.ligada) return;
    try {
      const r = await fetch(`${API}/repos/${REPO()}/actions/workflows/ci-cd.yml/dispatches`, { method: 'POST', headers: { ...this.cab(process.env.GITHUB_TOKEN), 'Content-Type': 'application/json' }, body: JSON.stringify({ ref: 'main', inputs: { so_dados: true } }) });
      if (r.status !== 204) throw new Error(`GitHub respondeu ${r.status}: ${(await r.text()).slice(0, 160)}`);
      Object.assign(s, { ok: true, ultima: new Date().toISOString(), erro: null });
    } catch (e) { Object.assign(s, { ok: false, ultima: new Date().toISOString(), erro: String(e.message || e) }); }
  }
  iniciar() {
    setTimeout(() => this.verificarVersao(), 5000);
    const v = setInterval(() => this.verificarVersao(), 60 * 60e3); v.unref?.();
    if (this.estado.sincronizacao.ligada) { setTimeout(() => this.dispararColeta(), 60e3); const d = setInterval(() => this.dispararColeta(), this.estado.sincronizacao.intervaloMin * 60e3); d.unref?.(); }
  }
}
