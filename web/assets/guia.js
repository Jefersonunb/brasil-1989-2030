/* SIEC · Guia de navegação: explica cada seção, subseção e funcionalidade e oferece um tour
   interativo que destaca, passo a passo, as partes da tela. */
(function () {
  'use strict';
  const ic = n => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;

  /* Estrutura: seção → subseções. Cada subseção: rota, título, imagens da tela, para que serve,
     o que aparece na tela (na ordem), como usar e de onde vêm os dados. */
  const S = (r, t, img, serve, tela, usar, fonte) => ({ r, t, img, serve, tela, usar, fonte });
  const GUIA = [
    ['Apresentação', 'home', 'A porta de entrada: o que está acontecendo agora, por onde começar e como usar a aplicação.', [
      S('inicio', 'Início', [['inicio', 'Página inicial']],
        'Dar, em poucos segundos, o retrato do momento e levar você ao que mudou.',
        ['<b>Apresentação do SIEC</b> com atalhos para Análise do mês, Estados, Municípios e Congresso hoje.', '<b>Sismograma da conjuntura:</b> volume diário de notícias e falas nos últimos 30 dias, com os sinais sensíveis marcados em laranja e o dia de pico.', '<b>Indicadores-chave:</b> vitória do governo na Câmara no mês, sinais de alerta em destaque, falas e atos dos últimos 7 dias.', '<b>Agora no SIEC:</b> os itens mais recentes de cada módulo (falas, atos, votações).', '<b>Continue de onde parou:</b> as últimas telas que você abriu.', '<b>Módulos</b> agrupados por seção, com um resumo de cada um.', '<b>Diagnóstico nacional de 2026 (resumo)</b> e <b>Mais visualizações</b>.'],
        ['Passe o cursor sobre o sismograma para ver os números de cada dia; o link “ver as falas” abre o dia de pico.', 'Clique num cartão de módulo para abrir a subseção.'],
        'Monitoramento contínuo (falas, atos, votações) e base de referência.'),
      S('guia', 'Guia de navegação', [['guia', 'Esta página']],
        'Explicar cada seção, subseção e função e mostrar onde fica cada parte da tela.',
        ['Tour interativo, mapa da aplicação, funções comuns a todas as telas e o detalhamento de cada subseção.'],
        ['Clique numa subseção do mapa da aplicação para ir à explicação dela.', '“Fazer o tour” destaca as partes da tela uma a uma.'], ''),
    ]],
    ['Territórios', 'map', 'Os 27 estados e os 5.571 municípios: quem governa, quem legisla, como votaram e o que dizem os governos locais.', [
      S('estados', 'Estados', [['estados', 'Mosaico dos estados'], ['estados-ba', 'Ficha do estado'], ['estados-ba-gov', 'Aba Governo'], ['estados-ba-ale', 'Aba Assembleia'], ['estados-ba-cap', 'Aba da capital']],
        'Reunir num só painel tudo o que importa sobre cada estado: governo, Assembleia, capital, bancada federal e eleição.',
        ['<b>Mosaico</b> dos 27 estados no formato do mapa do Brasil, colorido pelo alinhamento do governador com o governo federal, e a tabela <b>Monitoramento local: movimento nos últimos 7 dias</b>.', '<b>Ficha do estado:</b> governador e eleição de 2026, bancada federal hoje e eleita para 2027, como a bancada vota, prefeituras por partido, quem do estado está na Esplanada e o estado nas falas do governo federal.', '<b>Governo:</b> cobertura do monitoramento, indicadores de 7 dias, atividade em 30 dias, resumo do mês, leitura do modelo, falas, agenda e notícias do governador, decretos noticiados, secretariado (pastas e titulares) e, por último, os alertas.', '<b>Assembleia</b> (Câmara Legislativa no DF): plenário cadeira a cadeira, bancadas com marcos de maioria, lista de deputados e notícias do Legislativo.', '<b>Prefeitura e Câmara da capital:</b> o mesmo monitoramento para a capital, com diário oficial do município e Câmara Municipal.', '<b>Eleição de 2026:</b> atalho para o mapa por município do estado.'],
        ['Clique num estado do mosaico para abri-lo; a aba escolhida é mantida ao trocar de estado.', 'Na Assembleia, alterne entre a legislatura atual (eleita em 2022) e a eleita em 2026; clique num partido para destacar suas cadeiras e filtre a lista por nome.', 'No secretariado, filtre por pasta ou nome; os nomes do noticiário aparecem marcados “a confirmar”.', 'Em Governo, filtre o feed em Tudo, Falas, Agenda, Outras notícias ou Secretariado.'],
        'TSE (eleições e eleitos), Câmara e Senado (bancadas), páginas oficiais dos governos (secretariado), noticiário e diários oficiais (monitoramento a cada hora).'),
      S('municipios', 'Municípios', [['municipios-2927408', 'Ficha de um município']],
        'Consultar qualquer município do país e ver quem governa e como a cidade votou.',
        ['<b>Visão geral:</b> prefeituras por partido, população governada por partido e maiores cidades.', '<b>Ficha do município:</b> prefeito e vice eleitos em 2024, composição da Câmara Municipal, população, região e resultado da eleição de 2026.', 'Nas capitais, o atalho para o monitoramento da prefeitura e da Câmara.'],
        ['Digite o nome na busca ou filtre por estado.', 'Nos mapas de eleição, clicar num município também abre esta ficha.'],
        'TSE (eleições de 2024 e 2026) e IBGE (população e regiões).'),
    ]],
    ['Governo federal', 'landmark', 'O Executivo acompanhado continuamente. O ponto verde no menu indica dados novos desde a sua última visita.', [
      S('falas', 'Discursos e eventos', [['falas', 'Discursos e eventos']],
        'Acompanhar o que o presidente, o vice e os ministros estão dizendo e identificar oportunidades e riscos de comunicação.',
        ['<b>Leitura do modelo:</b> janelas de oportunidade, questões sensíveis, possibilidades de parceria e janelas reforçadas pelo Congresso e pelos atos.', '<b>Tendências por tema</b> e <b>termos em alta</b> nos últimos dias.', '<b>Quem está falando, e sobre o quê.</b>', '<b>Todas as falas:</b> lista com fonte, data, quem fala, tema e link para a íntegra.', '<b>Mais visualizações.</b>'],
        ['Filtre por fonte, tipo (discurso, entrevista, evento…), quem fala e tema, ou busque uma palavra.', 'Clique numa palavra em alta ou num tema para filtrar a lista.', '“Como o modelo funciona” explica as regras da leitura; “N de N fontes respondendo” mostra a saúde da coleta.'],
        'Planalto, CanalGov e canal de Lula, Agência Gov, Agência Brasil e imprensa; coleta a cada 10 minutos.'),
      S('ministerios', 'Ministérios', [['ministerios', 'Ministérios']],
        'Saber quem ocupa cada pasta hoje e quem foi anunciado para o próximo mandato.',
        ['<b>Próximo mandato:</b> ministros anunciados.', '<b>Titulares por partido</b> e como a página se atualiza.', '<b>Pastas:</b> cada ministério com titular, secretário-executivo e mudanças detectadas.'],
        ['Filtre por área (status de ministério, economia e produção, Estado e soberania, infraestrutura, social) ou busque um nome.'],
        'Lista oficial de ministros do Planalto, páginas dos ministérios, agendas públicas (e-Agendas da CGU) e Wikipédia para partido e trajetória; coleta a cada 3 horas.'),
      S('atos', 'Atos normativos', [['atos', 'Atos normativos']],
        'Ver o que o governo efetivamente publicou: decretos, medidas provisórias, portarias e instruções normativas.',
        ['<b>Contadores por tipo de ato</b> em 7 e 45 dias.', '<b>Temas</b> ligados às políticas prioritárias.', '<b>Lista de atos</b> com órgão, data, ementa e link para o Diário Oficial.', '<b>Quem mais publicou</b> e <b>temas dos atos</b> em 45 dias.'],
        ['Clique num tipo de ato ou num tema para filtrar; escolha o período (7, 15 ou 45 dias) e o órgão; busque na ementa.'],
        'Diário Oficial da União (seção 1), Senado e Câmara; coleta a cada 30 minutos.'),
    ]],
    ['Congresso Nacional', 'seats', 'Câmara e Senado: forças, mudanças, votos e agenda.', [
      S('congresso', 'Composição de forças', [['congresso', 'Composição de forças']],
        'Medir a força do governo no Congresso e simular coalizões.',
        ['<b>Plenário</b> da Câmara ou do Senado cadeira a cadeira, por partido.', '<b>Calculadora de coalizão</b> com os <b>marcos de votação</b>: maioria absoluta, emenda constitucional (3/5) e autorização de impeachment (2/3).', '<b>Partidos e federações</b> agrupados por campo.', '<b>Lista nominal</b> de parlamentares.', '<b>Arquitetura da coalizão proposta</b> e <b>Mais visualizações</b>.'],
        ['Alterne entre Câmara e Senado e entre bancadas eleitas para 2027 e em exercício hoje.', 'Use os atalhos (Núcleo de esquerda, + MDB e PSD, Coalizão ampla, Bloco de direita) ou marque partidos um a um; “Limpar” desmarca todos.', 'Passe o cursor sobre uma cadeira para ver o parlamentar; busque por nome ou filtre por estado.'],
        'Dados abertos da Câmara e do Senado; coleta de 20 em 20 minutos (votações) a cada hora (composição).'),
      S('composicao', 'Composição e mudanças', [['composicao', 'Composição e mudanças']],
        'Acompanhar quem trocou de partido e quem entrou ou saiu do exercício do mandato.',
        ['<b>Saldo das trocas de partido.</b>', '<b>Trocas de partido</b> com data, origem e destino.', '<b>Titulares e suplentes:</b> entradas e saídas.'],
        ['Alterne entre Câmara e Senado; filtre entradas, saídas ou ambas; busque um nome.'],
        'Dados abertos da Câmara e do Senado.'),
      S('votacoes', 'Votações nominais', [['votacoes', 'Votações nominais']],
        'Saber como cada parlamentar e cada bancada votou desde 26/10/2026, o dia seguinte ao 2º turno.',
        ['<b>Votações:</b> placar, orientação do governo e resultado de cada votação nominal.', '<b>Bancadas:</b> governismo e coesão de cada partido.', '<b>Deputados/Senadores:</b> governismo, fidelidade ao partido e presença de cada parlamentar.'],
        ['Use as abas Votações, Por parlamentar e Por partido; filtre por resultado para o governo; ordene a lista pela coluna desejada.', '“Ver votos” abre a votação com o voto de cada parlamentar, por partido e por estado.'],
        'Dados abertos da Câmara e do Senado.'),
      S('legislativo', 'Sessões e tramitação', [['legislativo', 'Sessões e tramitação']],
        'Acompanhar a agenda do Congresso e os projetos que interessam às políticas prioritárias.',
        ['<b>Sessões</b> de plenário e comissões com pauta e resultado.', '<b>Projetos em tramitação</b>, com destaque para os ligados às políticas prioritárias.'],
        ['Abra a pauta de uma sessão para ver os itens; “+N” mostra os demais itens de um grupo; busque por palavra.'],
        'Dados abertos da Câmara e do Senado.'),
    ]],
    ['Análise', 'chart', 'Leitura de conjuntura. Cada subseção começa pela <b>Análise do mês</b> (atualizada automaticamente, com evidências e comparação com o mês anterior) e segue com a base de referência.', [
      S('historia', 'Série histórica', [['historia', 'Série histórica']],
        'Situar o momento atual na trajetória eleitoral e social desde 1989.',
        ['<b>Análise do mês:</b> registro do mandato (vitória do governo, esquerda no Congresso, trocas de partido, falas).', '<b>O PT nas urnas, 1989–2026.</b>', '<b>Painel por governo:</b> PIB, salário mínimo, pobreza, homicídios, escolaridade, apoio à democracia.', '<b>Pobreza e desigualdade.</b>'],
        ['Alterne entre Presidência, deputados federais e prefeituras no gráfico principal.'],
        'TSE, IBGE, IPEA e Banco Mundial (base de referência); monitoramento contínuo (edição mensal).'),
      S('atores', 'Atores e poder', [['atores', 'Atores e poder']],
        'Entender quem tem poder, em que rede está e como se move.',
        ['<b>Análise do mês:</b> visibilidade de cada ator, IPE do mês, governismo e coesão das bancadas.', '<b>Índice de Poder Estratégico</b> dos 16 atores e <b>poder ponderado por rede</b>.', '<b>Sociometria da rede</b> e <b>correlação de forças</b> depois da eleição.'],
        ['Filtre os atores por rede: progressista, conservadora ou em disputa.'],
        'Método DeepSIC (base de referência); noticiário e votações (edição mensal).'),
      S('foresight', 'Conjuntura e foresight', [['foresight', 'Conjuntura e foresight']],
        'Antecipar cenários e acompanhar os sinais que indicam para onde a conjuntura vai.',
        ['<b>Análise do mês:</b> atenção a cada sinal de alerta, pressão sobre os cenários, forças motrizes e sinais fracos com evidência.', '<b>Monitor de sinais</b> com simulação de cenários.', '<b>Forças motrizes:</b> impacto e incerteza.', '<b>Sinais fracos e eventos de ruptura.</b>'],
        ['Mova os controles (petróleo, aprovação, vitória no Congresso, inflação de alimentos) e marque as condições para ver qual cenário se aproxima.', 'Clique num cenário para ver descrição, sinais e resposta proposta.'],
        'Base de referência (seções 6.4, 7.3, 7.4 e 7.6); noticiário e votações (edição mensal).'),
      S('geopolitica', 'Geopolítica e soberania', [['geopolitica', 'Geopolítica e soberania']],
        'Acompanhar a pressão externa sobre o Brasil e as frentes da política externa.',
        ['<b>Análise do mês:</b> frentes da política externa, notícias de pressão dos EUA, falas do governo e menções a soberania.', '<b>A pressão dos EUA sobre o Brasil, 2025–2026</b> (linha do tempo).', '<b>O “governo paralelo” nos EUA: quatro cenários.</b>', '<b>A ordem global em 2030.</b>', '<b>Leia as seções</b> do documento de referência.'],
        ['Filtre a linha do tempo por tipo de evento; clique nos cenários; escolha a seção do documento nas abas.'],
        'Base de referência (seções 1.7, 1.9, 7.7 e 9.9); noticiário (edição mensal).'),
      S('teoria', 'Estado, plataformas e método', [['teoria', 'Estado, plataformas e método']],
        'Oferecer o quadro teórico para ler Estado, clientelismo e plataformas digitais.',
        ['<b>Análise do mês:</b> eixos de Estado e plataformas mais presentes e atos normativos relacionados.', 'Textos das seções 3.8, 5.9 e 7.8 do documento de referência.'],
        ['Escolha a seção nas abas numeradas.'], 'Base de referência; noticiário e atos (edição mensal).'),
      S('nota', 'Nota técnica', [['nota', 'Nota técnica']],
        'Tornar transparentes os critérios, fórmulas e fontes de todas as subseções de Análise.',
        ['Como as análises são construídas, fontes do monitoramento, critérios comuns, cada subseção em detalhe, glossário e limitações.'],
        ['Use o sumário para ir ao item desejado.'], ''),
    ]],
    ['Estratégia', 'target', 'O que fazer: políticas, metas e capacidade de execução.', [
      S('politicas', 'Políticas públicas', [['politicas', 'Políticas públicas']],
        'Detalhar as sete políticas prioritárias para 2027–2030.',
        ['<b>Agenda de políticas públicas (síntese):</b> eixo, entregas 2027–2028, meta para 2030, público decisivo e o que o eleitor sente.', 'Texto completo de cada política: diagnóstico, instrumentos, metas, atores, riscos e comunicação.'],
        ['Escolha a política nas abas 10.1 a 10.7.'], 'Base de referência.'),
      S('metas', 'Metas e riscos', [['metas', 'Metas e riscos']],
        'Acompanhar o que se quer alcançar e o que pode dar errado.',
        ['<b>Indicadores</b> com linha de base e metas para 2028 e 2030.', '<b>Matriz de riscos</b> por probabilidade e impacto, com mitigação.', '<b>Sinais de alerta dos cenários</b> e o limiar que muda o cenário.'],
        ['Ordene as tabelas pela coluna; passe o cursor sobre a matriz para ver cada risco.'], 'Base de referência.'),
      S('ctis', 'CTIS e PICAPS', [['ctis', 'CTIS e PICAPS']],
        'Mostrar a inteligência cooperativa territorial como infraestrutura de execução do plano.',
        ['<b>Trajetória, 2017–2026.</b>', '<b>Onde mais contribuem para o plano</b> e <b>o ciclo da inteligência cooperativa</b>.', '<b>Problemas do diagnóstico e capacidades</b>, <b>agenda para 2027–2030</b> e <b>riscos e mitigação</b>.', '<b>Texto completo do anexo</b> (A.1 a A.6).'],
        ['Abra cada item do anexo para ler o texto completo.'], 'Base de referência (anexo).'),
    ]],
    ['Eleições', 'vote', 'Resultados de 2026, perfil do voto e documentos de referência.', [
      S('mapa', 'Mapa do 2º turno', [['mapa', 'Mapa nacional'], ['mapa-ba', 'Mapa de um estado por município']],
        'Ver onde cada candidato venceu, no país, em cada estado e em cada município.',
        ['<b>Mapa nacional</b> por estado, com ranking, detalhe do estado escolhido, capitais no 2º turno e governadores eleitos.', '<b>Mapa de um estado</b> por município: presidente (1º e 2º turnos), governador, Senado e mudança desde 2022; maiores colégios eleitorais; resultados de governador e Senado; voto casado; força dos partidos por campo; mudança de 2022 para 2026.'],
        ['Troque o modo do mapa e filtre por região; clique num estado para ver o detalhe.', 'Em “Ver um estado…”, abra o mapa por município; passe o cursor sobre um município para ver os números e clique para abrir a ficha.'],
        'TSE (resultados por município e zona, 2022 e 2026) e IBGE (malha municipal).'),
      S('perfil', 'Perfil do voto', [['perfil', 'Perfil nacional'], ['perfil-ba', 'Perfil territorial de um estado']],
        'Entender quem votou em quem e quais segmentos são decisivos.',
        ['<b>Perfil nacional</b> por sexo, renda, escolaridade, religião, raça e região.', '<b>Segmentos prioritários do plano:</b> peso, situação em 2026, barreira principal, mensagem e canal.', '<b>Perfil territorial de um estado:</b> o voto em Lula conforme escolaridade, idade, mulheres, porte e região dos municípios.'],
        ['Escolha a dimensão e alterne entre percentuais e vantagem em pontos; em “Ver um estado…”, abra a leitura territorial.'],
        'Pesquisas de opinião (perfil nacional) e TSE (perfil do eleitorado e votação por município).'),
      S('documentos', 'Biblioteca', [['documentos', 'Biblioteca']],
        'Reunir os documentos de referência para leitura completa.',
        ['Lista de documentos com resumo e tamanho dos arquivos.'],
        ['Baixe em PDF para leitura ou em Word para editar.'], ''),
      S('busca', 'Buscar', [['busca', 'Busca']],
        'Encontrar qualquer coisa num só lugar.',
        ['Campo de busca, sugestões de termos e resultados agrupados: estados, municípios, parlamentares e trechos dos documentos.'],
        ['Digite o termo ou clique numa sugestão; Ctrl + K abre a busca de qualquer tela.'], ''),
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
  const ancora = r => `gu-s-${r}`;
  const subHTML = x => `<article class="card gu-s" id="${ancora(x.r)}">
      <div class="gu-sh"><h3>${x.t}</h3><a class="hbtn line sm" href="#${x.r}">Abrir ${ic('arrow')}</a></div>
      <p class="gu-serve"><b>Para que serve:</b> ${x.serve}</p>
      <div class="gu-corpo">
        <div class="gu-imgs" data-n="${x.img.length}">${x.img.map(([f, leg]) => `<figure><a href="#${x.r}" tabindex="-1"><img src="assets/guia/${f}.webp" alt="Tela ${leg}" loading="lazy" width="640" height="468"></a><figcaption>${leg}</figcaption></figure>`).join('')}</div>
        <div class="gu-txt">
          <h4 class="gu-h4">O que aparece na tela</h4><ul>${x.tela.map(u => `<li>${u}</li>`).join('')}</ul>
          ${x.usar.length ? `<h4 class="gu-h4">Como usar</h4><ul>${x.usar.map(u => `<li>${u}</li>`).join('')}</ul>` : ''}
          ${x.fonte ? `<h4 class="gu-h4">Dados e atualização</h4><p class="sm">${x.fonte}</p>` : ''}
        </div>
      </div></article>`;
  function render(app) {
    const n = GUIA.reduce((a, g) => a + g[3].length, 0);
    app.innerHTML = `<span class="tag">Apresentação</span><h1>Guia de navegação</h1>
      <p class="lead">Como usar o SIEC: as ${GUIA.length} seções, as ${n} subseções e as funções de cada tela, com imagens de cada uma. Comece pelo tour interativo, pelo mapa da aplicação ou vá direto à seção que interessa.</p>
      <div class="card gu-tour"><div><h3>Tour interativo</h3><p class="sm">Em cerca de um minuto, o tour destaca cada parte da tela e explica para que serve. Use as setas do teclado para avançar e Esc para sair.</p></div><button type="button" class="hbtn fill" id="guTour">${ic('play')} Fazer o tour</button></div>
      <section class="gu-sec" id="gu-mapa"><h2>Mapa da aplicação</h2><p class="sm muted">Cada coluna é uma seção do menu; clique numa subseção para ver a explicação detalhada.</p>
        <div class="gu-arv">${GUIA.map(([s, i, , subs], k) => `<div class="gu-col"><a class="gu-col-h" href="#guia" data-alvo="gu-${k}"><span class="gu-ic">${ic(i)}</span>${s}</a>${subs.map(x => `<a class="gu-no" href="#guia" data-alvo="${ancora(x.r)}">${x.t}</a>`).join('')}</div>`).join('')}</div></section>
      <section id="gu-comuns" class="gu-sec"><h2>Funções presentes em todas as telas</h2><div class="gu-grid">${TRANSVERSAIS.map(([i, t, d]) => `<div class="card gu-f"><span class="gu-ic">${ic(i)}</span><div><h3>${t}</h3><p>${d}</p></div></div>`).join('')}</div></section>
      ${GUIA.map(([s, i, d, subs], k) => `<section id="gu-${k}" class="gu-sec"><h2><span class="gu-ic">${ic(i)}</span>${s}</h2><p class="lead sm">${d}</p>
        <p class="gu-lista sm">Subseções: ${subs.map(x => `<a href="#guia" data-alvo="${ancora(x.r)}">${x.t}</a>`).join(' · ')}</p>
        ${subs.map(subHTML).join('')}</section>`).join('')}`;
    app.querySelector('#guTour').addEventListener('click', tour);
    app.querySelectorAll('a[data-alvo]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); document.getElementById(a.dataset.alvo)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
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
