// Coleta única (usada pela publicação agendada no GitHub Pages): node server/monitor/run.js <pasta>
import { Monitor } from './index.js';
const dir = process.argv[2] || 'web/monitor';
const m = new Monitor(dir); await m.iniciar();
await m.executar(['composicao', 'agenda', 'votacoes', 'atos', 'falas', 'ministerios', 'locais', 'secretariados', 'analises']);
if (m.status.ia?.ligada) console.log(`${m.status.ia.ok ? 'ok   ' : 'falha'} ia           ${m.status.ia.ok ? m.status.ia.modelo : m.status.ia.erro}`);
for (const [k, v] of Object.entries(m.status.fontes)) console.log(`${v.ok ? 'ok   ' : 'falha'} ${k.padEnd(12)} ${v.ok ? (v.itens ?? v.dias ?? '') : v.erro}`);
