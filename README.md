# SIEC · Sistema de Inteligência Estratégica da Conjuntura

**Aplicação:** https://jefersonunb.github.io/brasil-1989-2030/ · o manual completo, em PDF e em Word, está na seção [Documentos](https://jefersonunb.github.io/brasil-1989-2030/#documentos)

O **SIEC** (Sistema de Inteligência Estratégica da Conjuntura) é uma aplicação de análise da conjuntura política em três escalas: o Brasil, os 27 estados e os 5.571 municípios. Monitora o governo federal, o Congresso Nacional e o noticiário de forma contínua, traz painéis de cada estado e município (governo, eleições, bancadas, prefeituras e Câmaras Municipais, com dados do TSE e do IBGE) e transforma esses sinais em tendências, alertas, cenários e estratégia. A biblioteca inclui o diagnóstico nacional de 2026 como documento de referência.

## O que há na aplicação

| Módulo | O que faz | Seções do manual |
| --- | --- | --- |
| Início | Números do 2º turno e resumo executivo | Resumo, 3.2 |
| Mapa 2026 | Mapa interativo por UF (2º turno, 1º turno, governadores), ranking e capitais | 3.2, 3.3 |
| Perfil do voto | Vantagem de Lula por sexo, renda, escolaridade, religião, raça e região | 3.4, 9.8 |
| Discursos e eventos (ao vivo) | Falas do presidente, do vice e dos ministros (página de discursos do Planalto, CanalGov, Agência Gov, Agência Brasil e imprensa), com o modelo de análise: tendências por tema, termos em alta, janelas de oportunidade, questões sensíveis e possibilidades de parceria | 9.2, Parte 10 |
| Ministérios (atualização diária) | Todas as pastas com titular e segundo em comando (secretário-executivo), partido, formação, UF de origem, instituição de origem e mandato; ministros anunciados para o mandato que começa em 2027. Fontes: e-Agendas (CGU), página de ministros do Planalto, Wikipédia, Câmara e Senado, e a curadoria em `web/data/ministerios-curadoria.json` | — |
| Atos normativos (ao vivo) | Decretos, medidas provisórias, portarias e instruções normativas da Presidência e dos ministérios, por órgão e tema | — |
| Composição de forças | Plenários da Câmara e do Senado cadeira a cadeira (bancadas de 2027 ou em exercício hoje), círculos de coalizão, marcos de votação e arquitetura da coalizão | 3.2, 9.3 |
| Composição e mudanças (ao vivo) | Parlamentares em exercício, trocas de partido, saldo por partido, revezamento entre titulares e suplentes | — |
| Sessões e tramitação (ao vivo) | Sessões dos plenários, reuniões de comissões e pautas, votações e projetos em tramitação, com destaque para os ligados às políticas do manual | Parte 10 |
| Série histórica | PT na Presidência, na Câmara e nas prefeituras, 1989–2026 | 2.2, 2.7, 3.2 |
| Atores | Índice de Poder Estratégico, redes e sociometria | 6.1, 6.2, 7.2 |
| Conjuntura e foresight | Monitor de sinais e cenários, forças motrizes e sinais fracos | 6.4, 7.3, 7.4, 7.6 |
| Geopolítica e soberania | Pressão dos EUA em 2025–2026, cenários do "governo paralelo", ordem global e seções 1.7–1.9, 7.7 e 9.9 | 1.7, 1.8, 1.9, 7.7, 9.9 |
| Estado, plataformas e método | Patrimonialismo, clientelismo, plataformas, governo digital e ferramentas de análise | 3.8, 5.9, 7.8 |
| Políticas | As sete políticas prioritárias em detalhe | 9.2, Parte 10 |
| Metas e riscos | Indicadores 2028–2030 e matriz de riscos | 6.4, 11.5, 11.6 |
| CTIS e PICAPS | Trajetória, matriz de contribuição por eixo, ciclo da inteligência cooperativa, agenda e riscos | Anexo A |
| Documentos | Manual completo em PDF e em Word | Todo o documento |

## Análises mensais

As cinco subseções de **Análise** (Série histórica, Atores, Conjuntura e foresight, Geopolítica e soberania, Estado, plataformas e método) atualizam seus modelos todo mês:

| Subseção | O que o modelo do mês calcula |
| --- | --- |
| Série histórica | Registro mensal do mandato: taxa de vitória do governo nas votações nominais da Câmara, bancadas em exercício (PT, esquerda, base ampliada, PL), trocas de partido, entradas e saídas, falas do presidente, decretos e MPs |
| Atores | Visibilidade de cada ator do Índice de Poder Estratégico no mês, IPE ajustado (75% manual + 25% visibilidade), peso das redes e forças em exercício no Congresso |
| Conjuntura e foresight | Atenção a cada sinal de alerta do manual, coalizão medida pelas votações, pressão sobre os cenários, forças motrizes e sinais fracos com evidência |
| Geopolítica e soberania | Frentes da política externa, notícias de pressão dos EUA (candidatas à linha do tempo), falas do governo sobre política externa |
| Estado, plataformas e método | Emendas e orçamento, patrimonialismo e clientelismo, integridade, plataformas, IA e governo digital, e os atos ligados a esses eixos |

A edição do mês corrente é refeita a cada 6 horas no contêiner (e a cada coleta na versão online) e fica marcada como *em andamento*; no primeiro dia de cada mês, a edição do mês anterior é fechada e não muda mais. As edições fechadas são guardadas no repositório (`web/analises/`) pelo próprio fluxo do GitHub Actions. Cada subseção mostra no alto a análise mais completa e atual (a do mês em andamento a partir do 10º dia; antes disso, a última fechada) e, abaixo, a **biblioteca** com todas as edições, filtrável por período, e a base do manual (outubro de 2026). Com `ANTHROPIC_API_KEY` configurada, o texto de cada edição é escrito pela IA; sem ela, por regras.

## Monitores ao vivo

Os módulos marcados como *ao vivo* leem fontes oficiais e jornalísticas e se atualizam sozinhos:

| Monitor | Fontes | Frequência no contêiner |
| --- | --- | --- |
| Discursos e eventos | gov.br/planalto (discursos e pronunciamentos), CanalGov e canal de Lula no YouTube, Agência Gov, Agência Brasil, g1, Folha, Poder360, Metrópoles, CartaCapital | a cada 10 min |
| Sessões e tramitação | Dados abertos da Câmara (eventos, pautas, votações, proposições) e do Senado (plenário, comissões, votações) | a cada 20 min |
| Atos normativos | Diário Oficial da União (seção 1 e extras), legislação federal do Senado, medidas provisórias da Câmara | a cada 30 min |
| Composição e mudanças | Dados abertos da Câmara (deputados em exercício e histórico de cada mandato) e do Senado (em exercício, afastados, filiações) | a cada 60 min |

No contêiner, o próprio servidor coleta continuamente (botão **Atualizar agora** em cada módulo). Na versão online, uma coleta agendada no GitHub Actions republica os dados a cada 30 minutos. Cada módulo mostra quando foi atualizado e quais fontes responderam.

**O modelo de análise** usa regras explícitas e verificáveis: dicionários de temas ligados às políticas 10.1 a 10.7 do manual e de sinais (oportunidade, sensibilidade, parceria). A tendência compara a média diária dos últimos 7 dias com a das 3 semanas anteriores; cada marcação mostra os termos que a justificaram, e as "janelas reforçadas" cruzam o que o governo fala com a pauta do Congresso e os atos publicados. O código está em `server/monitor/modelo.js`.

**Briefing analítico por IA (opcional).** Com uma chave da API da Anthropic, o SIEC gera, a cada 2 horas, um briefing que lê as falas, a pauta do Congresso, as votações, os atos e as mudanças na composição, cruza com as sete políticas do manual e aponta síntese, tendências, janelas de oportunidade (com ação sugerida), questões sensíveis (com gravidade e resposta), parcerias (com primeiro passo) e o que vigiar. Cada item cita as evidências coletadas (F = fala, P = pauta, A = ato, C = Congresso), com link. Sem chave, valem só os sinais por regras.

- no contêiner: `-e ANTHROPIC_API_KEY=sk-ant-...` (opcionais: `-e IA_MODELO=claude-opus-5-5` e `-e IA_INTERVALO_MIN=60`);
- na versão online: segredo `ANTHROPIC_API_KEY` em *Settings → Secrets and variables → Actions* (e, se quiser, a variável `IA_MODELO`).

O modelo padrão é `claude-sonnet-5-5`. Cada briefing envia cerca de 10 mil tokens de material; com o intervalo padrão, são 12 briefings por dia em cada lugar onde a chave estiver configurada.

**Portarias e instruções normativas.** A Imprensa Nacional bloqueia a leitura automatizada da página do DOU. O acesso oficial para isso é o [INLABS](https://inlabs.in.gov.br), gratuito, com cadastro. Depois de se cadastrar:

- no contêiner, acrescente `-e INLABS_EMAIL=seu@email -e INLABS_SENHA=suasenha` ao `docker run`;
- na versão online, crie os segredos `INLABS_EMAIL` e `INLABS_SENHA` em *Settings → Secrets and variables → Actions* do repositório.

Sem isso, decretos e medidas provisórias continuam chegando pelos dados abertos do Senado e da Câmara.

Para guardar o histórico coletado entre atualizações da imagem, use um volume: `-v siec-dados:/app/dados-monitor`. Para desligar os monitores, `-e MONITOR=off`.

## Trabalhar só no contêiner

O código vive no GitHub e o contêiner é uma cópia dele: toda mudança publicada no `main` gera uma imagem nova em `ghcr.io`. Para o contêiner e o GitHub ficarem sempre iguais:

1. **Contêiner acompanha o GitHub.** Baixe o script para uma pasta, por exemplo `C:\SIEC`, e rode uma vez:
   ```powershell
   mkdir C:\SIEC; cd C:\SIEC
   iwr https://raw.githubusercontent.com/Jefersonunb/brasil-1989-2030/main/scripts/atualizar-siec.ps1 -OutFile atualizar-siec.ps1
   iwr https://raw.githubusercontent.com/Jefersonunb/brasil-1989-2030/main/scripts/siec.env.exemplo -OutFile siec.env
   powershell -ExecutionPolicy Bypass -File .\atualizar-siec.ps1
   ```
   O script cria o contêiner `siec` (porta 18090, volume `siec-dados`) e a tarefa agendada "SIEC - atualizar", que a cada 15 minutos confere se há imagem nova e recria o contêiner com as chaves de `siec.env`. O histórico fica em `atualizar-siec.log`. Quem já tinha a instalação anterior (Sismógrafo, contêiner `brasil-1989-2030`) pode rodar o mesmo comando: o script copia `sismografo.env` e o histórico do volume `sismografo-dados`, remove o contêiner antigo e troca a tarefa agendada.
2. **GitHub acompanha o contêiner.** Crie um token em *GitHub → Settings → Developer settings → Fine-grained tokens*, só para este repositório, com a permissão *Actions: Read and write*, e coloque em `GITHUB_TOKEN=` no `siec.env`. O contêiner passa a disparar a coleta da versão online a cada 30 minutos (`GITHUB_SYNC_MIN` muda o intervalo).
3. **Conferir.** `http://localhost:18090/api/integracao?agora` mostra a versão em uso, o último commit do GitHub, se o contêiner está em dia e quando foi a última sincronização.

As mudanças de código e de conteúdo continuam indo para o GitHub (commit no `main`); o contêiner nunca deve ser editado por dentro, porque é recriado a cada atualização. Os dados coletados ficam no volume `siec-dados` e sobrevivem às atualizações; as análises mensais fechadas são guardadas no repositório pelo GitHub Actions.

## Onde a aplicação roda

A mesma aplicação roda em dois lugares, a partir do mesmo código e do mesmo commit:

| Onde | Endereço | O que inclui |
| --- | --- | --- |
| Online (GitHub Pages) | https://jefersonunb.github.io/brasil-1989-2030/ | Front-end completo, dados e documentos |
| Local (Docker Desktop) | http://localhost:18090 | Front-end completo, dados, documentos e a API em `/api` |

O rodapé da aplicação informa onde ela está rodando e de qual versão (commit) veio, para conferir que os dois espelhos estão iguais.

## Rodar no Docker Desktop

Com o Docker Desktop aberto, em um terminal:

```bash
docker run -d --name siec -p 18090:8080 -v siec-dados:/app/dados-monitor --restart unless-stopped ghcr.io/jefersonunb/brasil-1989-2030:latest
```

Abra http://localhost:18090. A porta 18090 foi escolhida para não conflitar com outros serviços locais; se estiver ocupada, troque o primeiro número (por exemplo `-p 18095:8080`). O contêiner aparece no Docker Desktop, em **Containers**, onde pode ser parado, iniciado e acompanhado (o indicador de saúde fica verde quando a aplicação responde).

Para atualizar para a versão mais recente publicada:

```bash
docker pull ghcr.io/jefersonunb/brasil-1989-2030:latest
docker rm -f siec
docker run -d --name siec -p 18090:8080 -v siec-dados:/app/dados-monitor --restart unless-stopped ghcr.io/jefersonunb/brasil-1989-2030:latest
```

### A partir do código (Docker Compose)

```bash
git clone https://github.com/Jefersonunb/brasil-1989-2030.git
cd brasil-1989-2030
docker compose up -d          # usa a imagem publicada
docker compose up -d --build  # gera a imagem com o código desta pasta
```

### Sem Docker

```bash
npm install
npm start      # http://localhost:8080 (ou PORT=18090 npm start)
npm test       # testes da API e do servidor
```

## Instalar como aplicativo

A aplicação é um aplicativo web (PWA): pode ser instalada e funciona sem internet.

- **Computador (Chrome ou Edge):** abra o endereço online ou o local e clique em **Instalar**, no cabeçalho, ou no ícone de instalação na barra de endereço. Ela passa a abrir em janela própria, com ícone no menu Iniciar, na área de trabalho ou no Dock.
- **Android:** no Chrome, menu ⋮ → **Instalar aplicativo**.
- **iPhone e iPad:** no Safari, botão Compartilhar → **Adicionar à Tela de Início**.

Depois de aberta uma vez, a aplicação funciona sem conexão: páginas, dados, gráficos e textos ficam guardados no aparelho. Os documentos em PDF e Word continuam precisando de internet. Quando sai uma versão nova, aparece o aviso **Há uma nova versão da aplicação** com o botão **Atualizar**.

## API

Disponível quando a aplicação roda no servidor (Docker ou `npm start`):

| Rota | Retorna |
| --- | --- |
| `GET /api/health` | Situação do servidor (usada pelo Docker para o indicador de saúde) |
| `GET /api/version` | Versão, commit e data de publicação |
| `GET /api/data` | Todos os dados da aplicação (`/api/data/:chave` para uma parte, como `resultado` ou `geo`) |
| `GET /api/manual` | Sumário do manual: partes e seções |
| `GET /api/manual/secoes/:id` | Texto de uma seção (ex.: `s7-7`) |
| `GET /api/busca?q=termo` | Busca no texto do manual |
| `GET /monitor/{falas,atos,composicao,agenda,analise,status}.json` | Dados dos monitores (o mesmo formato publicado no GitHub Pages) |
| `GET /api/monitor/status` | Situação de cada fonte e de cada coleta |
| `POST /api/monitor/atualizar?quais=falas,atos,agenda,composicao` | Inicia uma coleta imediata (no máximo uma por minuto); `?quais=ia` gera um novo briefing |
| `GET /monitor/ia.json` | Último briefing por IA, quando ligado |

## Integração contínua

A cada envio ao branch `main`, o fluxo `.github/workflows/ci-cd.yml`:

1. roda os testes (`npm test`);
2. gera a imagem Docker para Intel/AMD e Apple Silicon e a publica em `ghcr.io/jefersonunb/brasil-1989-2030` (etiquetas `latest` e o commit);
3. coleta os monitores e publica a pasta `web/` no GitHub Pages.

Além disso, a cada 30 minutos o mesmo fluxo refaz só a coleta dos monitores e republica o Pages (o histórico acumulado passa de uma execução para a outra pelo cache do Actions).

O andamento fica na aba **Actions** do repositório. Pull requests só rodam os testes e a geração da imagem, sem publicar.

## Estrutura

```
web/                  front-end (o que o GitHub Pages publica)
  index.html          página da aplicação
  manifest.webmanifest, sw.js   instalação e uso sem conexão (PWA)
  assets/             estilos, scripts, fontes e figuras
  data/               dados e texto do manual (JSON e JS)
  docs/               o manual em PDF e em Word
server/               servidor Node.js (Express) e API
  monitor/            coletores (falas, atos, Congresso), modelo de análise e agendador
test/                 testes automatizados
Dockerfile            imagem da aplicação
docker-compose.yml    execução no Docker Desktop
.github/workflows/    integração contínua (testes, imagem e Pages)
```

A página também abre diretamente do arquivo `web/index.html`, sem servidor.
