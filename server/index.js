import path from 'node:path';
import { createApp, versionInfo } from './app.js';
import { Monitor } from './monitor/index.js';
import { Integracao } from './github.js';

const port = Number(process.env.PORT) || 8080;
const host = process.env.HOST || '0.0.0.0';

// Monitores em tempo real (discursos, atos normativos, Congresso). Desligue com MONITOR=off.
let monitor = null;
if (process.env.MONITOR !== 'off') {
  monitor = new Monitor(process.env.MONITOR_DIR || path.resolve('dados-monitor'));
  await monitor.iniciar();
  monitor.agendar();
}
const integracao = new Integracao(); if (process.env.INTEGRACAO !== 'off') integracao.iniciar();
const server = createApp({ monitor, integracao }).listen(port, host, () => {
  const v = versionInfo();
  console.log(`Aplicação ${v.name} ${v.version} (commit ${v.commit}) em http://localhost:${port}${monitor ? ' · monitores ligados' : ''}`);
});

// Encerramento limpo quando o Docker para o contêiner.
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => { monitor?.parar(); server.close(() => process.exit(0)); setTimeout(() => process.exit(0), 5000).unref(); });
