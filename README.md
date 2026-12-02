# Sismógrafo · Observatório da conjuntura política federal

**Aplicação:** https://jefersonunb.github.io/brasil-1989-2030/ · o manual completo, em PDF e em Word, está na seção [Documentos](https://jefersonunb.github.io/brasil-1989-2030/#documentos)

O **Sismógrafo** é a aplicação de análise de conjuntura política federal para 2027–2030. Acompanha o manual *Manual teórico-analítico e guia para a ação: Diagnóstico e estratégia para o campo democrático, 1989–2030* (edição ampliada após o 2º turno, outubro de 2026), de Jeferson Martins de Castro, Fernanda Machiner e Maria Eduarda Silva. Todos os números e textos provêm do manual.

## O que há na aplicação

| Módulo | O que faz | Seções do manual |
| --- | --- | --- |
| Início | Números do 2º turno e resumo executivo | Resumo, 3.2 |
| Mapa 2026 | Mapa interativo por UF (2º turno, 1º turno, governadores), ranking e capitais | 3.2, 3.3 |
| Perfil do voto | Vantagem de Lula por sexo, renda, escolaridade, religião, raça e região | 3.4, 9.8 |
| Congresso | Calculadora de coalizão para Câmara e Senado com limiares de votação | 3.2, 9.3 |
| Série histórica | PT na Presidência, na Câmara e nas prefeituras, 1989–2026 | 2.2, 2.7, 3.2 |
| Atores | Índice de Poder Estratégico, redes e sociometria | 6.1, 6.2, 7.2 |
| Conjuntura e foresight | Monitor de sinais e cenários, forças motrizes e sinais fracos | 6.4, 7.3, 7.4, 7.6 |
| Geopolítica e soberania | Pressão dos EUA em 2025–2026, cenários do "governo paralelo", ordem global e seções 1.7–1.9, 7.7 e 9.9 | 1.7, 1.8, 1.9, 7.7, 9.9 |
| Estado, plataformas e método | Patrimonialismo, clientelismo, plataformas, governo digital e ferramentas de análise | 3.8, 5.9, 7.8 |
| Políticas | As sete políticas prioritárias em detalhe | 9.2, Parte 10 |
| Metas e riscos | Indicadores 2028–2030 e matriz de riscos | 6.4, 11.5, 11.6 |
| CTIS e PICAPS | Trajetória, matriz de contribuição por eixo, ciclo da inteligência cooperativa, agenda e riscos | Anexo A |
| Documentos | Manual completo em PDF e em Word | Todo o documento |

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
docker run -d --name brasil-1989-2030 -p 18090:8080 --restart unless-stopped ghcr.io/jefersonunb/brasil-1989-2030:latest
```

Abra http://localhost:18090. A porta 18090 foi escolhida para não conflitar com outros serviços locais; se estiver ocupada, troque o primeiro número (por exemplo `-p 18095:8080`). O contêiner aparece no Docker Desktop, em **Containers**, onde pode ser parado, iniciado e acompanhado (o indicador de saúde fica verde quando a aplicação responde).

Para atualizar para a versão mais recente publicada:

```bash
docker pull ghcr.io/jefersonunb/brasil-1989-2030:latest
docker rm -f brasil-1989-2030
docker run -d --name brasil-1989-2030 -p 18090:8080 --restart unless-stopped ghcr.io/jefersonunb/brasil-1989-2030:latest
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

## Integração contínua

A cada envio ao branch `main`, o fluxo `.github/workflows/ci-cd.yml`:

1. roda os testes (`npm test`);
2. gera a imagem Docker para Intel/AMD e Apple Silicon e a publica em `ghcr.io/jefersonunb/brasil-1989-2030` (etiquetas `latest` e o commit);
3. publica a pasta `web/` no GitHub Pages.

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
test/                 testes automatizados
Dockerfile            imagem da aplicação
docker-compose.yml    execução no Docker Desktop
.github/workflows/    integração contínua (testes, imagem e Pages)
```

A página também abre diretamente do arquivo `web/index.html`, sem servidor.
