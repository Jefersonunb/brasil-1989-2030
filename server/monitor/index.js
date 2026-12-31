// Orquestra os monitores: coleta, aplica o modelo e grava os arquivos que a interface lê.
import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import path from 'node:path';
import { coletarFalas } from './falas.js';
import { coletarAtos } from './atos.js';
import { coletarComposicao, coletarAgenda, coletarVotosGoverno } from './congresso.js';
import { coletarMinisterios } from './ministerios.js';
import { coletarVotacoes, emSessao } from './votacoes.js';
import { coletarLocais } from './locais.js';
import { coletarSecretariados } from './secretariados.js';
import { completarEstado, edicaoOnline, reservaLigada } from './reserva.js';
import { readFile as lerArquivo } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const CURADORIA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'web', 'data', 'ministerios-curadoria.json');
import { analisar, analisarTexto } from './modelo.js';
import { gerarAnalises } from '../analises/edicoes.js';
import { iaLigada, gerarBriefing, IA_INTERVALO_MIN, IA_MODELO } from './ia.js';

export const ARQUIVOS = ['falas', 'atos', 'composicao', 'agenda', 'votacoes', 'analise', 'ia', 'status'];
// a ordem define a prioridade na primeira coleta depois que o contêiner inicia
export const INTERVALOS = { falas: 10, ministerios: 180, agenda: 20, votacoes: 20, atos: 30, composicao: 60, locais: 60, secretariados: 720, analises: 360 }; // minutos
// votações nominais: a cada 20 min em horário provável de sessão deliberativa (ou quando há sessão do plenário na agenda de hoje), senão a cada 3 h
export function intervalo(nome, estado = {}) {
  if (nome !== 'votacoes') return INTERVALOS[nome];
  const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
  const plenarioHoje = (estado.agenda?.eventos || []).some(e => String(e.inicio || '').startsWith(hoje) && !/cancelad/i.test(e.situacao || '') && (e.orgaos || []).some(o => o.sigla === 'PLEN') && /deliberativ/i.test(`${e.tipo || ''} ${e.descricao || ''}`));
  return emSessao() || plenarioHoje ? 20 : 180;
}

export class Monitor {
  constructor(dir) { this.dir = dir; this.estado = {}; this.status = { fontes: {}, tarefas: {} }; this.ocupado = false; this.fila = new Set(); }
  async iniciar() {
    await mkdir(path.join(this.dir, 'estado'), { recursive: true });
    for (const k of ['falas', 'atos', 'composicao', 'agenda', 'noticias', 'votosgov', 'ministerios', 'votacoes', 'locais', 'secretariados']) this.estado[k] = await this.ler(path.join('estado', k + '.json'));
    this.status = (await this.ler('status.json')) || this.status;
    this.status.fontes ||= {}; this.status.tarefas ||= {};
  }
  async ler(rel) { try { return JSON.parse(await readFile(path.join(this.dir, rel), 'utf8')); } catch { return null; } }
  async gravar(rel, obj) { const f = path.join(this.dir, rel), tmp = f + '.tmp'; await writeFile(tmp, JSON.stringify(obj)); await rename(tmp, f); }
  async arquivo(nome) { try { return await readFile(path.join(this.dir, nome + '.json'), 'utf8'); } catch { return null; } }

  // traz da cópia online o que o contêiner perdeu enquanto esteve desligado (no início e antes de cada análise)
  async completar() {
    if (!reservaLigada()) return;
    try {
      const log = await completarEstado(this.estado);
      if (log.falas) { await this.gravar('estado/falas.json', this.estado.falas); await this.gravar('falas.json', { atualizadoEm: new Date().toISOString(), ministros: this.estado.falas.ministros, itens: this.estado.falas.itens.map(({ texto, ...x }) => x) }); }
      if (log.atos) { await this.gravar('estado/atos.json', this.estado.atos); await this.gravar('atos.json', { atualizadoEm: new Date().toISOString(), itens: this.estado.atos.itens }); }
      if (log.votacoes) { await this.gravar('estado/votacoes.json', this.estado.votacoes); this.fila.add('votacoes'); }
      this.status.fontes.reserva = { id: 'reserva', nome: 'Cópia online (GitHub Pages) · itens perdidos com o contêiner desligado', ok: true, itens: (log.falas || 0) + (log.atos || 0) + (log.votacoes || 0), tarefa: 'reserva', em: new Date().toISOString(), detalhe: log };
      // análises refeitas logo depois de completar (na partida do contêiner ou quando entraram itens)
      if (!this.reservaEm || Object.values(log).some(Boolean)) this.fila.add('analises');
      this.reservaEm = Date.now();
      if (Object.values(log).some(Boolean)) console.log('[monitor] completado com a cópia online:', JSON.stringify(log));
    } catch (e) { this.status.fontes.reserva = { id: 'reserva', nome: 'Cópia online (GitHub Pages)', ok: false, erro: String(e.message || e), tarefa: 'reserva', em: new Date().toISOString() }; }
  }

  async tarefa(nome) {
    const t0 = Date.now(); let r;
    if (!this.reservaEm || nome === 'analises') await this.completar();
    if (nome === 'ministerios') {
      const cur = JSON.parse(await lerArquivo(CURADORIA, 'utf8').catch(() => '{}'));
      const docs = [...(this.estado.noticias?.itens || []), ...(this.estado.falas?.itens || [])];
      let reserva = [];
      try { const g = await fetch((process.env.PAGES_URL || 'https://jefersonunb.github.io/brasil-1989-2030') + '/monitor/ministerios.json', { signal: AbortSignal.timeout(15000) }); if (g.ok) reserva = (await g.json()).pastas || []; } catch {}
      if (!reserva.some(p => p.titular)) reserva = JSON.parse(await lerArquivo(CURADORIA.replace('curadoria', 'semente'), 'utf8').catch(() => '{}')).pastas || [];
      r = await coletarMinisterios(this.estado.ministerios || {}, docs, this.estado.composicao || {}, cur, reserva);
      this.estado.ministerios = r.estado;
      await this.gravar('estado/ministerios.json', r.estado);
      await this.gravar('ministerios.json', { atualizadoEm: new Date().toISOString(), planaltoAtualizado: r.planaltoAtualizado, eagendasEm: r.eagendasEm, pastas: r.pastas, anuncios: r.anuncios });
    } else if (nome === 'locais') {
      // 53 recortes (27 estados e 26 capitais); cada um é relido quando passa de 55 minutos
      r = await coletarLocais(this.estado.locais || {}, { gravar: (f, d) => this.gravar(f, d) });
      this.estado.locais = r.estado;
      await this.gravar('estado/locais.json', r.estado);
      await this.gravar('locais.json', r.indice);
    } else if (nome === 'secretariados') {
      // pastas e titulares lidos das páginas oficiais; a leitura anterior (local ou a publicada) serve para detectar trocas
      let ant = this.estado.secretariados;
      if (!ant?.recortes) { try { const g = await fetch((process.env.PAGES_URL || 'https://jefersonunb.github.io/brasil-1989-2030') + '/monitor/secretariados.json', { signal: AbortSignal.timeout(15000) }); if (g.ok) ant = await g.json(); } catch {} }
      r = await coletarSecretariados(ant || {});
      this.estado.secretariados = r;
      await this.gravar('estado/secretariados.json', r);
      await this.gravar('secretariados.json', r);
    } else if (nome === 'votacoes') {
      r = await coletarVotacoes(this.estado.votacoes || {}, this.estado.composicao || {});
      this.estado.votacoes = r.estado;
      await this.gravar('estado/votacoes.json', r.estado);
      await this.gravar('votacoes.json', r.publico);
    } else if (nome === 'analises') {
      const log = await gerarAnalises(this.estado, this.dir, { reserva: reservaLigada() ? edicaoOnline : null });
      r = { status: [{ id: 'analises', nome: 'Análises mensais (5 subseções)', ok: true, itens: log.length }] };
    } else if (nome === 'falas') {
      const ant = this.estado.falas || {};
      r = await coletarFalas(ant.itens || [], ant.ministros || {}, this.estado.noticias?.itens || []);
      this.estado.noticias = { itens: r.noticias };
      await this.gravar('estado/noticias.json', this.estado.noticias);
      r.itens.forEach(x => { x.analise ||= analisarTexto(`${x.titulo}. ${x.resumo || ''} ${x.texto ? x.texto.slice(0, 4000) : ''}`); });
      this.estado.falas = { itens: r.itens, ministros: r.ministros };
      await this.gravar('estado/falas.json', this.estado.falas);
      await this.gravar('falas.json', { atualizadoEm: new Date().toISOString(), ministros: r.ministros, itens: r.itens.map(({ texto, ...x }) => x) });
    } else if (nome === 'atos') {
      r = await coletarAtos(this.estado.atos || {});
      r.itens.forEach(x => { x.analise ||= analisarTexto(`${x.titulo}. ${x.ementa || ''}`); });
      this.estado.atos = { itens: r.itens, diasLidos: r.diasLidos };
      await this.gravar('estado/atos.json', this.estado.atos);
      await this.gravar('atos.json', { atualizadoEm: new Date().toISOString(), itens: r.itens });
    } else if (nome === 'agenda') {
      r = await coletarAgenda();
      try { this.estado.votosgov = await coletarVotosGoverno(this.estado.votosgov || {}); await this.gravar('estado/votosgov.json', this.estado.votosgov); r.status.push({ id: 'cd-votos', nome: 'Câmara · orientação do governo nas votações do plenário', ok: true, itens: Object.keys(this.estado.votosgov).length }); }
      catch (e) { r.status.push({ id: 'cd-votos', nome: 'Câmara · orientação do governo nas votações do plenário', ok: false, erro: String(e.message || e) }); }
      r.eventos.forEach(e => e.pauta.forEach(i => { i.analise = analisarTexto(i.ementa || ''); }));
      r.proposicoes.forEach(p => { p.analise = analisarTexto(p.ementa || ''); });
      const { status, ...dados } = r;
      if (r.eventos.length || !this.estado.agenda) this.estado.agenda = dados;
      await this.gravar('estado/agenda.json', this.estado.agenda);
      await this.gravar('agenda.json', { atualizadoEm: new Date().toISOString(), ...this.estado.agenda });
    } else if (nome === 'composicao') {
      r = await coletarComposicao(this.estado.composicao || {});
      const { status, ...dados } = r;
      this.estado.composicao = dados;
      await this.gravar('estado/composicao.json', dados);
      const c = dados.camara, s = dados.senado;
      await this.gravar('composicao.json', { atualizadoEm: new Date().toISOString(),
        camara: c && { legislatura: c.legislatura, total: c.total, membros: c.membros, eventos: c.historico?.eventos || [], historicoEm: c.historico?.em },
        senado: s && { total: s.total, membros: s.membros, afastados: s.afastados, eventos: s.eventos },
        detectadas: dados.detectadas || [] });
    }
    for (const s of r.status || []) this.status.fontes[s.id] = { ...s, tarefa: nome, em: new Date().toISOString() };
    this.status.tarefas[nome] = { em: new Date().toISOString(), ms: Date.now() - t0, intervaloMin: intervalo(nome, this.estado) };
    // o modelo agregado é refeito a cada coleta
    await this.gravar('analise.json', analisar({ falas: this.estado.falas?.itens || [], atos: this.estado.atos?.itens || [], agenda: this.estado.agenda || {}, noticias: this.estado.noticias?.itens || [] }));
    this.status.atualizadoEm = new Date().toISOString();
    await this.gravar('status.json', this.status);
    if (nome === 'falas') await this.briefing();
  }
  // briefing por IA: no máximo um a cada IA_INTERVALO_MIN minutos (padrão: 120)
  async briefing(forcar = false) {
    if (!iaLigada()) { this.status.ia = { ligada: false }; return; }
    const ultimo = this.status.ia?.em ? new Date(this.status.ia.em).getTime() : 0;
    if (!forcar && Date.now() - ultimo < IA_INTERVALO_MIN() * 60e3 - 30e3) return;
    const t0 = Date.now();
    try {
      const b = await gerarBriefing({ falas: this.estado.falas?.itens || [], atos: this.estado.atos?.itens || [], agenda: this.estado.agenda || {}, composicao: this.estado.composicao || {} });
      await this.gravar('ia.json', b);
      this.status.ia = { ligada: true, ok: true, em: b.geradoEm, modelo: b.modelo, ms: Date.now() - t0, intervaloMin: IA_INTERVALO_MIN() };
    } catch (e) {
      this.status.ia = { ligada: true, ok: false, em: new Date().toISOString(), modelo: IA_MODELO(), erro: String(e.message || e), intervaloMin: IA_INTERVALO_MIN() };
      console.error('[monitor] ia:', e.message || e);
    }
    await this.gravar('status.json', this.status);
  }
  async executar(nomes = Object.keys(INTERVALOS)) {
    nomes.forEach(n => this.fila.add(n));
    if (this.ocupado) return false;
    this.ocupado = true;
    try {
      while (this.fila.size) { const n = this.fila.values().next().value; this.fila.delete(n); try { await this.tarefa(n); } catch (e) { this.status.tarefas[n] = { em: new Date().toISOString(), erro: String(e.message || e), intervaloMin: INTERVALOS[n] }; console.error(`[monitor] ${n}:`, e.message || e); } }
    } finally { this.ocupado = false; }
    return true;
  }
  agendar() {
    const vencidas = () => Object.keys(INTERVALOS).map(n => [n, intervalo(n, this.estado)]).filter(([n, min]) => { const t = this.status.tarefas[n]?.em; return !t || Date.now() - new Date(t).getTime() >= min * 60e3 - 15e3; }).map(([n]) => n);
    const ciclo = () => { const v = vencidas(); if (v.length) this.executar(v).catch(() => {}); };
    setTimeout(ciclo, 2000); this.timer = setInterval(ciclo, 60e3); this.timer.unref?.();
  }
  parar() { clearInterval(this.timer); }
}
