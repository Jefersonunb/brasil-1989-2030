import { createApp, versionInfo } from './app.js';

const port = Number(process.env.PORT) || 8080;
const host = process.env.HOST || '0.0.0.0';
const server = createApp().listen(port, host, () => {
  const v = versionInfo();
  console.log(`Aplicação ${v.name} ${v.version} (commit ${v.commit}) em http://localhost:${port}`);
});

// Encerramento limpo quando o Docker para o contêiner.
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => { server.close(() => process.exit(0)); setTimeout(() => process.exit(0), 5000).unref(); });
