/* SIEC · Guia de navegação: explica cada seção, subseção e funcionalidade e oferece um tour
   interativo que destaca, passo a passo, as partes da tela. */
(function () {
  'use strict';
  const ic = n => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;

  /* [seção, ícone, descrição, [[rota, título, o que você encontra, [como usar…]]]] */
  const GUIA = [
    ['Apresentação', 'home', 'A porta de entrada: o que está acontecendo agora e por onde começar.', [
      ['inicio', 'Início', 'O resumo do momento: o sismograma com o volume de notícias e falas dos últimos 30 dias, os indicadores-chave, os módulos com novidades e o histórico das telas que você visitou.', [
        'Passe o cursor sobre o sismograma para ver o volume de cada dia; os picos marcam os dias mais agitados.',
        'Use os atalhos (Análise do mês, Congresso hoje, Estados, Municípios) para ir direto ao que mais se consulta.',
        'Em “Continue de onde parou”, retome as últimas telas abertas.',
      ]],
      ['guia', 'Guia de navegação', 'Esta página: a explicação de cada seção, subseção e função, e o tour interativo.', [
        'Clique em “Fazer o tour” para ver, passo a passo, onde fica cada parte da tela.',
        'Use o sumário para saltar direto à seção que interessa.',
      ]],
    ]],
    ['Territórios', 'map', 'Estados e municípios: quem governa, quem legisla, como votaram e o que dizem os governos locais.', [
      ['estados', 'Estados', 'O mosaico dos 27 estados e, ao escolher um, o painel do estado em abas.', [
        '<b>Ficha do estado:</b> eleição de 2026, bancada no Congresso e como ela vota, prefeituras por partido.',
        '<b>Governo:</b> monitoramento do governador (falas, agenda, notícias, atos), secretariado com pastas e titulares e, ao final, os alertas.',
        '<b>Assembleia:</b> plenário cadeira a cadeira por partido, bancadas com os marcos de maioria, lista de deputados com filtro e a troca entre a legislatura atual e a eleita em 2026.',
        '<b>Prefeitura e Câmara da capital:</b> o mesmo monitoramento para a capital do estado.',
        '<b>Eleição de 2026:</b> atalho para o mapa por município do estado.',
        'No mosaico, clique num estado; a cor indica o alinhamento do governador com o governo federal.',
      ]],
      ['municipios', 'Municípios', 'Qualquer um dos 5.571 municípios: prefeito e vereadores eleitos em 2024, população, região e resultado da eleição de 2026.', [
        'Digite o nome na busca ou filtre por estado.',
        'Nas capitais, o botão “Monitoramento da prefeitura e da Câmara” abre o painel local.',
      ]],
    ]],
    ['Governo federal', 'landmark', 'O Executivo acompanhado continuamente. O ponto verde no menu indica dados novos desde a sua última visita.', [
      ['falas', 'Discursos e eventos', 'Falas do presidente, do vice e dos ministros, coletadas a cada 10 minutos de órgãos oficiais, da agência pública e da imprensa.', [
        'Filtre por fonte, tipo, quem fala e tema; ou busque uma palavra.',
        'As etiquetas de palavras e temas em alta filtram a lista com um clique.',
        '“Como o modelo funciona” explica as janelas de oportunidade e as questões sensíveis destacadas.',
        '“N de N fontes respondendo” mostra se alguma fonte falhou na última coleta.',
      ]],
      ['ministerios', 'Ministérios', 'Quem ocupa cada pasta, secretários-executivos, nomes anunciados para 2027 e mudanças detectadas.', [
        'Filtre por área (econômica, social, infraestrutura, Estado e soberania, status de ministério) ou busque um nome.',
      ]],
      ['atos', 'Atos e decisões', 'Decretos, medidas provisórias, portarias e instruções normativas do Diário Oficial.', [
        'Clique num tipo de ato para filtrar; escolha o período (7, 15 ou 45 dias), o órgão e o tema.',
        'As etiquetas de tema mostram quantos atos tocam cada política prioritária.',
      ]],
    ]],
    ['Congresso Nacional', 'seats', 'Câmara e Senado: forças, mudanças, votos e agenda.', [
      ['congresso', 'Composição de forças', 'Os plenários cadeira a cadeira por partido e a calculadora de coalizão.', [
        'Alterne entre Câmara e Senado e entre bancadas eleitas para 2027 e em exercício hoje.',
        'Na calculadora, use os atalhos (Núcleo de esquerda, + MDB e PSD, Coalizão ampla, Bloco de direita) ou marque partidos um a um; os marcos de maioria, emenda constitucional e impeachment são recalculados na hora.',
        'Passe o cursor sobre uma cadeira para ver o parlamentar; busque por nome ou estado.',
      ]],
      ['composicao', 'Composição e mudanças', 'Trocas de partido e revezamento entre titulares e suplentes.', [
        'Filtre entradas, saídas ou ambas e busque um nome.',
      ]],
      ['votacoes', 'Votações nominais', 'Como cada deputado e senador votou desde 26/10/2026.', [
        '<b>Votações:</b> lista com placar, orientação do governo e resultado; “Ver votos” abre o voto de cada parlamentar.',
        '<b>Por parlamentar:</b> governismo, fidelidade ao partido e presença; ordene pela coluna que quiser.',
        '<b>Por partido:</b> governismo e coesão de cada bancada.',
      ]],
      ['legislativo', 'Sessões e projetos', 'Sessões de plenário e comissões, pautas, resultados e projetos em tramitação.', [
        'Abra a pauta de uma sessão para ver os itens ligados às políticas prioritárias.',
        'Use “+N” para ver os demais itens de um grupo.',
      ]],
    ]],
    ['Análise', 'chart', 'Leitura de conjuntura. Cada subseção combina uma base de referência fixa com uma edição mensal atualizada automaticamente.', [
      ['historia', 'Série histórica', 'O PT nas urnas de 1989 a 2026, o painel por governo, pobreza e desigualdade e o registro mensal do mandato.', [
        'Alterne entre Presidência, deputados federais e prefeituras no gráfico principal.',
      ]],
      ['atores', 'Atores e poder', 'Índice de Poder Estratégico dos atores, peso das redes, visibilidade no mês e governismo das bancadas.', [
        'Filtre os atores por rede: progressista, conservadora ou em disputa.',
      ]],
      ['foresight', 'Conjuntura e foresight', 'Monitor de sinais de alerta, cenários, forças motrizes e sinais fracos.', [
        'Mova os controles (petróleo, aprovação, vitória no Congresso, inflação de alimentos) e marque as condições para simular qual cenário se aproxima.',
        'Clique num cenário para ver a descrição, os sinais e a resposta proposta.',
      ]],
      ['geopolitica', 'Geopolítica e soberania', 'Pressão dos EUA, cenários do “governo paralelo”, ordem global em 2030 e as frentes da política externa no mês.', [
        'Filtre a linha do tempo por tipo de evento; clique nos cenários para abrir cada um.',
      ]],
      ['teoria', 'Estado, plataformas e método', 'Clientelismo, plataformas digitais e ferramentas de análise, com os eixos mais presentes no mês.', []],
      ['nota', 'Nota técnica', 'Critérios, fórmulas e fontes de todas as subseções de Análise.', [
        'Use o sumário para ir ao critério de cada subseção.',
      ]],
    ]],
    ['Estratégia', 'target', 'O que fazer: políticas, metas e capacidade de execução.', [
      ['politicas', 'Políticas públicas', 'As sete políticas prioritárias: diagnóstico, instrumentos, metas, atores, riscos e comunicação.', [
        'Escolha a política nas abas numeradas.',
      ]],
      ['metas', 'Metas e riscos', 'Indicadores com linha de base e metas para 2028 e 2030, e a matriz de riscos.', []],
      ['ctis', 'CTIS e PICAPS', 'A inteligência cooperativa territorial como infraestrutura do plano.', [
        'Abra os itens A.1 a A.6 do anexo.',
      ]],
    ]],
    ['Eleições', 'vote', 'Resultados de 2026, perfil do voto e documentos.', [
      ['mapa', 'Mapa do 2º turno', 'Resultado por estado, região e capital, e governadores eleitos.', [
        'Troque o modo do mapa (% de Lula, vencedor do 1º turno, governadores) e filtre por região.',
        'Em “Ver um estado…”, abra o mapa por município: presidente, governador, Senado, força dos partidos, voto casado e mudança desde 2022.',
      ]],
      ['perfil', 'Perfil do voto', 'Desempenho de Lula por sexo, renda, escolaridade, religião, raça e região.', [
        'Escolha a dimensão e alterne entre percentuais e vantagem em pontos.',
        'Em “Ver um estado…”, veja a leitura territorial por município.',
      ]],
      ['documentos', 'Biblioteca', 'Documentos de referência para baixar em PDF ou Word.', []],
    ]],
  ];

  const TRANSVERSAIS = [
    ['info', 'Caixas de informação', 'Pare o cursor sobre qualquer seção, subseção, aba, filtro ou botão: uma caixa explica para que serve. Ela fica aberta enquanto o cursor estiver sobre o item ou sobre a própria caixa. Pelo teclado, a caixa aparece ao focar o item com Tab.'],
    ['search', 'Busca', 'O botão Buscar (ou Ctrl + K) procura estados, municípios, parlamentares e trechos dos documentos de uma vez.'],
    ['file', 'Sobre esta tela', 'No topo de cada tela, o botão “Sobre esta tela” mostra o que ela apresenta, de onde vêm os dados e como ler.'],
    ['chart', 'Mais visualizações', 'No fim de cada tela, gráficos alternativos mostram os mesmos dados de outra forma.'],
    ['map', 'Gráficos, mapas e plenários', 'Passe o cursor sobre pontos, barras, municípios e cadeiras para ver os números; em mapas, clique no município para abrir a ficha.'],
    ['clock', 'Atualização automática', 'Falas, atos, Congresso e monitoramento local são coletados sozinhos, de 10 minutos a algumas horas. O ponto verde no menu indica novidade; “fontes respondendo” mostra a saúde da coleta.'],
    ['moon', 'Conforto de leitura', '“A+” aumenta o texto; “Escuro/Claro” troca o tema. As escolhas ficam salvas no navegador.'],
    ['download', 'Instalar e usar sem internet', 'O botão Instalar (quando disponível) coloca o SIEC como aplicativo no computador ou celular; o que já foi carregado continua acessível sem conexão.'],
    ['collapse', 'Menu recolhível', 'O botão ao lado de “Menu” recolhe o menu lateral para ganhar espaço. No celular, a barra inferior dá acesso às seções.'],
  ];

  /* ---------- tour interativo ---------- */
  const PASSOS = [
    ['.top .brand', 'Marca SIEC', 'Clique aqui a qualquer momento para voltar à página inicial.'],
    ['.sidebar', 'Menu de seções', 'As seções estão em grupos: Apresentação, Territórios, Governo federal, Congresso, Análise, Estratégia e Eleições. Cada item abre uma subseção.'],
    ['.sidebar .nav-g', 'Caixas de informação', 'Pare o cursor sobre um título de seção ou qualquer item do menu: uma caixa explica o que há ali e fica aberta enquanto o cursor estiver sobre ela.'],
    ['.tools .tool[href="#busca"]', 'Busca', 'Procure estados, municípios, parlamentares e documentos. Atalho: Ctrl + K.'],
    ['#fsBtn', 'Tamanho do texto', 'Aumente o texto de toda a aplicação.'],
    ['#themeBtn', 'Tema', 'Alterne entre o tema claro e o escuro.'],
    ['.top-docs', 'Biblioteca', 'Documentos de referência para baixar em PDF ou Word.'],
    ['#app .page-head', 'Cabeçalho da tela', 'Mostra onde você está. O botão “Sobre esta tela” explica os dados e a forma de leitura.'],
    ['#navMin', 'Recolher o menu', 'Ganhe espaço recolhendo o menu; os ícones continuam visíveis.'],
    ['.tabbar', 'Barra inferior', 'No celular, as seções ficam nesta barra.'],
  ];
  let passo = 0, camada = null;
  function visivel(el) { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; }
  function fecharTour() { camada?.remove(); camada = null; removeEventListener('resize', posicionar); try { localStorage.setItem('siec-tour-visto', '1'); } catch {} }
  function posicionar() {
    if (!camada) return;
    const passos = PASSOS.filter(([s]) => visivel(document.querySelector(s)));
    if (passo >= passos.length) return fecharTour();
    const [sel, t, txt] = passos[passo], el = document.querySelector(sel);
    el.scrollIntoView({ block: 'nearest' });
    const r = el.getBoundingClientRect(), hl = camada.querySelector('.tour-hl'), card = camada.querySelector('.tour-card');
    Object.assign(hl.style, { left: r.left - 6 + 'px', top: r.top - 6 + 'px', width: r.width + 12 + 'px', height: r.height + 12 + 'px' });
    card.querySelector('.tour-n').textContent = `${passo + 1} de ${passos.length}`;
    card.querySelector('h3').textContent = t; card.querySelector('p').textContent = txt;
    card.querySelector('.tour-ant').disabled = passo === 0;
    card.querySelector('.tour-prox').textContent = passo === passos.length - 1 ? 'Concluir' : 'Próximo';
    const cw = card.offsetWidth, ch = card.offsetHeight;
    let x = r.right + 16, y = r.top;
    if (x + cw > innerWidth - 12) { x = Math.max(12, Math.min(r.left, innerWidth - cw - 12)); y = r.bottom + 16; }
    if (y + ch > innerHeight - 12) y = Math.max(12, r.top - ch - 16);
    card.style.left = x + 'px'; card.style.top = Math.max(12, y) + 'px';
    card.querySelector('.tour-prox').focus();
  }
  function tour() {
    fecharTour(); passo = 0;
    camada = document.createElement('div'); camada.className = 'tour'; camada.setAttribute('role', 'dialog'); camada.setAttribute('aria-label', 'Tour de navegação');
    camada.innerHTML = `<div class="tour-hl"></div><div class="tour-card"><span class="tour-n"></span><h3></h3><p></p><div class="tour-b"><button type="button" class="hbtn line sm tour-x">Sair do tour</button><span></span><button type="button" class="hbtn line sm tour-ant">Anterior</button><button type="button" class="hbtn fill sm tour-prox">Próximo</button></div></div>`;
    document.body.append(camada);
    camada.querySelector('.tour-x').onclick = fecharTour;
    camada.querySelector('.tour-ant').onclick = () => { passo = Math.max(0, passo - 1); posicionar(); };
    camada.querySelector('.tour-prox').onclick = () => { passo++; posicionar(); };
    camada.addEventListener('keydown', e => { if (e.key === 'Escape') fecharTour(); if (e.key === 'ArrowRight') { passo++; posicionar(); } if (e.key === 'ArrowLeft' && passo) { passo--; posicionar(); } });
    addEventListener('resize', posicionar);
    posicionar();
  }

  /* ---------- página ---------- */
  function render(app) {
    const n = GUIA.reduce((a, g) => a + g[3].length, 0);
    app.innerHTML = `<span class="tag">Apresentação</span><h1>Guia de navegação</h1>
      <p class="lead">Como usar o SIEC: as ${GUIA.length} seções, as ${n} subseções e as funções de cada tela. Comece pelo tour interativo ou vá direto à seção que interessa.</p>
      <div class="card gu-tour"><div><h3>Tour interativo</h3><p class="sm">Em cerca de um minuto, o tour destaca cada parte da tela e explica para que serve. Use as setas do teclado para avançar e Esc para sair.</p></div><button type="button" class="hbtn fill" id="guTour">${ic('play')} Fazer o tour</button></div>
      <nav class="card gu-sum" aria-label="Sumário do guia"><h3>Sumário</h3><ol><li><a href="#guia" data-alvo="gu-comuns">Funções presentes em todas as telas</a></li>${GUIA.map(([s], i) => `<li><a href="#guia" data-alvo="gu-${i}">${s}</a></li>`).join('')}</ol></nav>
      <section id="gu-comuns" class="gu-sec"><h2>Funções presentes em todas as telas</h2><div class="gu-grid">${TRANSVERSAIS.map(([i, t, d]) => `<div class="card gu-f"><span class="gu-ic">${ic(i)}</span><div><h3>${t}</h3><p>${d}</p></div></div>`).join('')}</div></section>
      ${GUIA.map(([s, i, d, subs], k) => `<section id="gu-${k}" class="gu-sec"><h2><span class="gu-ic">${ic(i)}</span>${s}</h2><p class="lead sm">${d}</p>
        ${subs.map(([r, t, o, us]) => `<div class="card gu-s"><div class="gu-sh"><h3>${t}</h3><a class="hbtn line sm" href="#${r}">Abrir ${ic('arrow')}</a></div><p>${o}</p>${us.length ? `<h4 class="gu-h4">Como usar</h4><ul>${us.map(u => `<li>${u}</li>`).join('')}</ul>` : ''}</div>`).join('')}</section>`).join('')}`;
    app.querySelector('#guTour').addEventListener('click', tour);
    app.querySelectorAll('.gu-sum a[data-alvo]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); document.getElementById(a.dataset.alvo)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
  }

  /* convite discreto na primeira visita */
  function convite() {
    try { if (localStorage.getItem('siec-tour-visto') || localStorage.getItem('siec-tour-convite')) return; localStorage.setItem('siec-tour-convite', '1'); } catch { return; }
    const t = document.createElement('div'); t.className = 'tour-convite'; t.setAttribute('role', 'status');
    t.innerHTML = `<b>Primeira vez no SIEC?</b><span>Faça o tour de um minuto ou abra o guia de navegação.</span><div><button type="button" class="hbtn fill sm">Fazer o tour</button><a class="hbtn line sm" href="#guia">Abrir o guia</a><button type="button" class="hbtn line sm" aria-label="Fechar">Agora não</button></div>`;
    document.body.append(t);
    const [b1, , b3] = t.querySelectorAll('button, a');
    b1.onclick = () => { t.remove(); tour(); }; b3.onclick = () => t.remove(); t.querySelector('a').onclick = () => t.remove();
    setTimeout(() => t.remove(), 20000);
  }
  addEventListener('load', () => setTimeout(convite, 1500));
  window.SIEC_GUIA = { render, tour };
})();
