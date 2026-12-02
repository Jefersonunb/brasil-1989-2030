// Copia para o repositório (web/analises) as edições fechadas geradas pela coleta agendada,
// para que a biblioteca fique guardada no Git e entre na imagem Docker.
// Uso: node server/analises/arquivar.js <pasta da coleta> <pasta do repositório>
import { readdir, readFile, copyFile, mkdir, access } from 'node:fs/promises';
import path from 'node:path';
import { SUBS } from './edicoes.js';
const [orig = '.monitor', dest = 'web/analises'] = process.argv.slice(2);
const novas = [];
for (const sub of SUBS) {
  let arqs = []; try { arqs = await readdir(path.join(orig, 'analises', sub)); } catch { continue; }
  for (const f of arqs.filter(f => /^\d{4}-\d{2}\.json$/.test(f))) {
    const alvo = path.join(dest, sub, f);
    try { await access(alvo); continue; } catch {}
    const e = JSON.parse(await readFile(path.join(orig, 'analises', sub, f), 'utf8'));
    if (e.status !== 'fechada') continue;
    await mkdir(path.dirname(alvo), { recursive: true }); await copyFile(path.join(orig, 'analises', sub, f), alvo); novas.push(`${sub}/${f}`);
  }
}
console.log(novas.length ? `arquivadas: ${novas.join(', ')}` : 'nenhuma edição nova para arquivar');
