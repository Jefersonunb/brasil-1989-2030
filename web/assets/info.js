/* SIEC · caixas de informação: ao passar o cursor (ou focar pelo teclado) numa seção do menu,
   numa subseção ou num controle, uma caixa explica para que serve. As caixas de dados dos gráficos
   (data-tip) continuam como estão; esta camada só cuida de navegação e funções. */
(function () {
  'use strict';
  const norm = s => String(s || '').replace(/[ºª]/g, m => m === 'º' ? 'o' : 'a').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

  /* ---------- seções do menu ---------- */
  const SECOES = {
    'apresentacao': ['Apresentação', 'Porta de entrada do SIEC: o resumo do momento, o sismograma da conjuntura e atalhos para o que mudou desde a última visita.'],
    'territorios': ['Territórios', 'Os 27 estados e os 5.571 municípios: governos, legislativos, eleição de 2026, bancadas no Congresso e monitoramento dos governos estaduais e das capitais.'],
    'governo federal': ['Governo federal', 'Monitoramento contínuo do Executivo: falas do presidente e dos ministros, composição dos ministérios e atos publicados no Diário Oficial. O ponto verde indica dados novos.'],
    'congresso nacional': ['Congresso Nacional', 'Câmara e Senado: correlação de forças, trocas de partido, voto de cada parlamentar e agenda de sessões e projetos.'],
    'analise': ['Análise', 'Leitura de conjuntura: séries históricas, atores, cenários, geopolítica e Estado, com uma edição mensal atualizada automaticamente e a nota técnica com critérios e fontes.'],
    'estrategia': ['Estratégia', 'Políticas públicas prioritárias, metas e riscos para 2027–2030 e o papel da inteligência cooperativa territorial (CTIS e PICAPS).'],
    'eleicoes': ['Eleições', 'Resultados de 2026 por estado e município, perfil do voto e a biblioteca de documentos de referência.'],
  };

  /* ---------- subseções (rotas) ---------- */
  const ROTAS = {
    inicio: 'Resumo do momento: sismograma de notícias e falas dos últimos 30 dias, indicadores-chave e o que mudou desde a sua última visita.',
    estados: 'Escolha um estado no mosaico para ver a ficha (eleição, bancada no Congresso e como ela vota), o governo e a Assembleia, a prefeitura e a Câmara da capital e o monitoramento local.',
    municipios: 'Busque qualquer um dos 5.571 municípios para ver prefeito e vereadores eleitos em 2024, população, região e o resultado da eleição de 2026.',
    falas: 'Falas do presidente e dos ministros coletadas a cada 10 minutos, com filtros por fonte, ator e tema, temas em alta, janelas de oportunidade e questões sensíveis.',
    ministerios: 'Quem ocupa cada ministério, secretários-executivos e os nomes anunciados para 2027, com trocas e mudanças detectadas.',
    atos: 'Decretos, medidas provisórias, portarias e instruções normativas publicados no Diário Oficial, com filtros por tipo, órgão e período.',
    congresso: 'Plenários da Câmara e do Senado cadeira a cadeira, por partido, e a calculadora de coalizão com os marcos de maioria, emenda constitucional e impeachment.',
    composicao: 'Trocas de partido e revezamento entre titulares e suplentes na Câmara e no Senado, com a lista de entradas e saídas.',
    votacoes: 'Como cada deputado e senador votou em cada votação nominal desde 26/10/2026, com governismo, fidelidade ao partido e presença.',
    legislativo: 'Sessões dos plenários e das comissões, pautas, resultados e projetos em tramitação, com destaque para os ligados às políticas prioritárias.',
    historia: 'O PT nas urnas de 1989 a 2026, painel por governo e pobreza e desigualdade, mais o registro mensal do mandato atualizado automaticamente.',
    atores: 'Índice de Poder Estratégico dos 16 atores do sistema político, peso das redes e, no mês, a visibilidade de cada ator e o governismo das bancadas.',
    foresight: 'Monitor de sinais de alerta com simulação de cenários, forças motrizes e sinais fracos, mais a atenção que cada sinal recebeu no mês.',
    geopolitica: 'Linha do tempo da pressão dos EUA, cenários do “governo paralelo”, ordem global em 2030 e as frentes da política externa no mês.',
    teoria: 'Estado, clientelismo, plataformas digitais e ferramentas de análise, com os eixos de Estado e plataformas mais presentes no mês.',
    nota: 'Critérios, fórmulas e fontes de cada subseção de Análise: de onde vêm os dados, como os indicadores são calculados e quais são os limites de leitura.',
    politicas: 'As sete políticas prioritárias em detalhe: diagnóstico, instrumentos, metas, atores, riscos e comunicação.',
    metas: 'Indicadores e metas para 2028 e 2030 e a matriz de riscos por probabilidade e impacto.',
    ctis: 'O CTIS e a PICAPS como infraestrutura de inteligência cooperativa territorial: contribuições, modelo de operação e agenda 2027–2030.',
    mapa: 'Mapa do 2º turno de 2026 por estado, região e capital, com governadores eleitos; escolha um estado para ver o mapa por município.',
    perfil: 'Desempenho de Lula por sexo, renda, escolaridade, religião, raça e região; escolha um estado para a leitura territorial por município.',
    documentos: 'Biblioteca de documentos de referência para baixar em PDF ou Word.',
    guia: 'Explica cada seção, subseção e função da aplicação e oferece um tour interativo que destaca as partes da tela.',
    busca: 'Busca única em estados, municípios, parlamentares e textos de referência.',
  };

  /* ---------- controles: rótulo exato (normalizado) → explicação ---------- */
  const ROT = {
    // cabeçalho e navegação
    'buscar': 'Abre a busca: encontre estados, municípios, parlamentares e trechos dos documentos. Atalho: Ctrl + K.',
    'a+': 'Aumenta o tamanho do texto em toda a aplicação. Clique de novo para voltar ao tamanho normal.',
    'escuro': 'Troca para o tema escuro, mais confortável em ambientes com pouca luz. A escolha fica salva.',
    'claro': 'Volta para o tema claro. A escolha fica salva.',
    'instalar': 'Instala o SIEC como aplicativo no computador ou no celular, com acesso direto e funcionamento sem internet para o que já foi carregado.',
    'guia': 'Abre o guia de navegação: cada seção, subseção e função explicadas, com tour interativo.',
    'biblioteca': 'Abre a biblioteca de documentos de referência para baixar em PDF ou Word.',
    'recolher o menu': 'Recolhe o menu lateral para ganhar espaço; os ícones continuam visíveis. Clique de novo para expandir.',
    'expandir o menu': 'Expande o menu lateral com os nomes das subseções.',
    'abrir menu': 'Abre o menu com todas as seções e subseções.',
    'mais': 'Abre o menu completo com todas as seções.',
    'fazer o tour': 'Inicia o tour interativo: cada parte da tela é destacada com uma explicação. Setas do teclado avançam e voltam; Esc sai.',
    'abrir o guia': 'Abre o guia de navegação completo.',
    'agora nao': 'Fecha este convite; o tour continua disponível no Guia de navegação.',
    'sobre esta tela': 'Mostra ou esconde a explicação desta tela: o que ela apresenta, de onde vêm os dados e como ler. A preferência fica salva.',
    // atalhos da página inicial
    'analise do mes': 'Abre a edição mensal mais recente das análises de conjuntura.',
    'congresso hoje': 'Vai para as sessões e votações do dia no Congresso.',
    // territórios
    'ficha do estado': 'Mostra a ficha do estado: eleição de 2026, bancada no Congresso, como ela vota e prefeituras.',
    'governo e assembleia': 'Mostra o monitoramento do governo estadual (falas, agenda, atos, alertas), o secretariado e a Assembleia Legislativa por partido.',
    'governo': 'Mostra o monitoramento do governo estadual: falas, agenda, notícias, atos, secretariado e, ao final, os alertas.',
    'assembleia': 'Mostra a Assembleia Legislativa: plenário cadeira a cadeira por partido, bancadas, lista de deputados e notícias do Legislativo.',
    'camara legislativa': 'Mostra a Câmara Legislativa do DF: plenário cadeira a cadeira por partido, bancadas, lista de distritais e notícias do Legislativo.',
    'eleicao de 2026': 'Abre o mapa e os resultados da eleição de 2026 neste estado, município por município.',
    'painel do estado': 'Volta ao painel do estado em Territórios.',
    'mapa e resultados': 'Mostra o mapa municipal e os resultados de presidente, governador e Senado, a força dos partidos e a mudança desde 2022.',
    'perfil territorial do voto': 'Mostra como o voto em Lula variou conforme o perfil dos municípios: escolaridade, idade, mulheres, porte e região.',
    'brasil': 'Volta para a visão nacional.',
    'monitoramento da prefeitura e da camara': 'Abre o monitoramento da prefeitura e da Câmara Municipal desta capital.',
    'legislatura atual (eleita em 2022)': 'Mostra a Assembleia em exercício, eleita em 2022.',
    'eleita em 2026 (posse em fevereiro de 2027)': 'Mostra a composição eleita em 2026, que toma posse em fevereiro de 2027.',
    'limpar destaque': 'Remove o destaque de partido e o filtro de nome, voltando a mostrar todos os parlamentares.',
    // Congresso
    'camara dos deputados': 'Mostra os dados da Câmara dos Deputados (513 cadeiras).',
    'senado federal': 'Mostra os dados do Senado Federal (81 cadeiras).',
    'bancadas eleitas para 2027': 'Mostra as bancadas eleitas em 2026, que assumem em fevereiro de 2027.',
    'em exercicio hoje': 'Mostra quem está no exercício do mandato hoje, com trocas de partido e suplentes.',
    'nucleo de esquerda': 'Simula uma coalizão só com os partidos de esquerda e mostra quantos votos faltam para cada marco.',
    '+ mdb e psd': 'Soma MDB e PSD ao núcleo de esquerda na simulação de coalizão.',
    'coalizao ampla': 'Simula a coalizão ampla, incluindo partidos de centro, e mostra a distância para cada marco de votação.',
    'bloco de direita': 'Simula o bloco de direita, para comparar sua força com a da coalizão do governo.',
    'limpar': 'Desmarca todos os partidos da simulação.',
    'votacoes': 'Lista as votações nominais com placar, orientação do governo e resultado.',
    'por parlamentar': 'Mostra cada parlamentar com governismo, fidelidade ao partido e presença nas votações nominais.',
    'por partido': 'Mostra cada bancada com governismo e coesão nas votações nominais.',
    'sessoes e comissoes': 'Mostra as sessões dos plenários e das comissões, com pauta e resultados.',
    'projetos em tramitacao': 'Lista os projetos em tramitação, com destaque para os ligados às políticas prioritárias.',
    'agenda': 'Mostra a agenda: compromissos e eventos programados.',
    'falas': 'Mostra só as falas: declarações do governante ou dos titulares das pastas.',
    'outras noticias': 'Mostra as demais notícias sobre o governo e o legislativo do recorte.',
    'secretariado': 'Mostra as notícias sobre nomeações, saídas e trocas no secretariado.',
    'tudo': 'Mostra todos os itens, sem filtro de tipo.',
    'todas': 'Remove o filtro e mostra todos os itens.',
    'todos': 'Remove o filtro e mostra todos os itens.',
    // Análise
    'presidencia (% validos)': 'Mostra a votação presidencial do PT no 1º e no 2º turnos, em % dos votos válidos, de 1989 a 2026.',
    'deputados federais': 'Mostra quantos deputados federais o PT elegeu em cada eleição.',
    'prefeituras': 'Mostra quantas prefeituras o PT conquistou em cada eleição municipal.',
    'progressista': 'Mostra só os atores da rede progressista.',
    'conservadora': 'Mostra só os atores da rede conservadora.',
    'em disputa': 'Mostra só os atores em disputa entre as redes.',
    'comercial': 'Filtra a linha do tempo pelos eventos de pressão comercial (tarifas e sobretaxas).',
    'juridico': 'Filtra a linha do tempo pelos eventos jurídicos (sanções e processos).',
    'seguranca': 'Filtra a linha do tempo pelos eventos de segurança.',
    'diplomatico': 'Filtra a linha do tempo pelos eventos diplomáticos.',
    'discursivo': 'Filtra a linha do tempo pelas declarações públicas.',
    'migratorio': 'Filtra a linha do tempo pelas medidas migratórias e de vistos.',
    'contrapeso': 'Filtra a linha do tempo pelas reações e contrapesos do Brasil e de terceiros.',
    // Eleições
    '2o turno: % de lula': 'Pinta o mapa pelo percentual de Lula no 2º turno.',
    '1o turno: vencedor': 'Pinta o mapa pelo candidato mais votado no 1º turno.',
    'governadores': 'Mostra os governadores eleitos e o alinhamento de cada um com o governo federal.',
    'lula × flavio (%)': 'Mostra o percentual de cada candidato no 2º turno.',
    'vantagem (pontos)': 'Mostra a diferença entre Lula e Flávio em pontos percentuais.',
    'camara e senado': 'Mostra as bancadas eleitas para a Câmara e o Senado.',
    'presidencia': 'Mostra os resultados presidenciais.',
    'camara': 'Mostra os dados da Câmara dos Deputados.',
    'senado': 'Mostra os dados do Senado.',
    '2o turno presidencial': 'Pinta o mapa pelo percentual de Lula no 2º turno em cada município.',
    '1o turno presidencial': 'Pinta o mapa pelo candidato mais votado no 1º turno em cada município.',
    'governador, 1o turno': 'Pinta o mapa pelo candidato a governador mais votado no 1º turno.',
    'governador, 2o turno': 'Pinta o mapa pelo candidato a governador mais votado no 2º turno.',
    'mudanca desde 2022': 'Pinta o mapa pela variação do voto em Lula entre 2022 e 2026, em pontos.',
    // Ministérios
    'status de ministerio': 'Filtra os órgãos com status de ministério ligados à Presidência.',
    'economia e producao': 'Filtra os ministérios da área econômica e produtiva.',
    'estado e soberania': 'Filtra os ministérios de Estado, defesa, justiça e relações exteriores.',
    'infraestrutura': 'Filtra os ministérios de infraestrutura.',
    'social': 'Filtra os ministérios da área social.',
    'ver votos': 'Abre esta votação com o voto de cada parlamentar, por partido e por estado.',
  };

  /* ---------- controles por padrão de rótulo ---------- */
  const PADROES = [
    [/^mostrar mais/, 'Carrega mais itens na lista.'],
    [/^ver mais/, 'Mostra os demais itens deste grupo.'],
    [/^\+\d+$/, 'Mostra os demais itens deste grupo.'],
    [/^pdf/, 'Baixa o documento em PDF.'],
    [/^word/, 'Baixa o documento em Word (.docx), editável.'],
    [/^prefeitura e camara de /, 'Mostra o monitoramento da prefeitura e da Câmara Municipal da capital do estado.'],
    [/^\d+(\.\d+)? · /, 'Abre esta seção do documento de referência nesta mesma tela.'],
    [/^[a-z]\.\d+ · /, 'Abre ou fecha este item do anexo.'],
    [/fontes respondendo$/, 'Abre a lista de fontes consultadas pelo monitor, com o estado de cada uma na última coleta.'],
    [/^pauta:/, 'Abre a pauta da sessão, com os itens ligados às políticas prioritárias destacados.'],
    [/^como o modelo funciona/, 'Explica as regras usadas pelo modelo desta tela.'],
    [/^composicao eleita em barras/, 'Abre o resumo em barras da composição por partido.'],
    [/^secretarios citados no noticiario/, 'Abre a lista de nomes de secretários extraídos automaticamente das notícias, a confirmar na fonte.'],
  ];

  /* ---------- campos ---------- */
  const SELECTS = [
    [/^todas as fontes/, 'Filtra pela fonte de origem (órgão oficial, agência pública, imprensa).'],
    [/^todos os tipos/, 'Filtra pelo tipo de registro (discurso, entrevista, evento…).'],
    [/^todos presidente/, 'Filtra por quem fala: presidente, vice-presidente ou ministros.'],
    [/^todos os temas/, 'Filtra pelo tema ligado às políticas prioritárias.'],
    [/^todos os orgaos/, 'Filtra pelo órgão que publicou o ato.'],
    [/^ultimos 7 dias/, 'Define o período considerado: 7, 15 ou 45 dias.'],
    [/^todas governo venceu/, 'Filtra as votações pelo resultado para o governo.'],
    [/^ordenar por/, 'Escolhe a ordem da lista: governismo, fidelidade ao partido ou presença.'],
    [/^entradas e saidas/, 'Filtra os movimentos: entradas, saídas ou ambos.'],
    [/^todas norte/, 'Filtra por região.'],
    [/^todas as ufs|^todos os estados/, 'Filtra por unidade da Federação.'],
    [/^todas as dimensoes/, 'Escolhe o recorte do eleitorado: sexo, renda, escolaridade, religião, cor ou região.'],
    [/^ver um estado/, 'Escolha um estado para ver a mesma análise com o detalhe de cada município.'],
    [/^acre alagoas/, 'Troca o estado exibido.'],
  ];
  const BUSCAS = 'Digite para filtrar a lista na hora; apague o texto para ver tudo de novo.';
  const FAIXAS = { brent: 'Simule o preço do barril de petróleo; acima de US$ 120 acende o sinal de choque de energia.', apr: 'Simule a aprovação do governo (ótimo e bom); abaixo de 30% acende o sinal de alerta.', vit: 'Simule a taxa de vitória do governo em votações nominais; abaixo de 70% acende o sinal de coalizão.', inf: 'Simule a inflação de alimentos em 12 meses; acima de 8% acende o sinal de alerta.', org: 'Marque se as metas organizativas estão em dia; isso pesa a favor dos cenários de reconstrução e resistência.', stf: 'Marque se há pedido de impeachment de ministro do STF pautado no Senado (sinal institucional).', ext: 'Marque se houve ato formal de governo estrangeiro contra o resultado ou novas sanções (sinal externo-político).' };

  function textoDe(el) {
    if (el.dataset.info) return [el.dataset.infoT || '', el.dataset.info];
    const rot = (el.getAttribute('aria-label') && !el.innerText?.trim() ? el.getAttribute('aria-label') : el.innerText || el.getAttribute('aria-label') || el.title || '').trim().replace(/\s+/g, ' ');
    const k0 = norm(rot), k = ROT[k0] ? k0 : k0.replace(/\s\d+$/, '');
    // navegação: menu lateral, barra inferior, abas e botões que levam a uma subseção
    if (el.matches('.nav-g')) { const s = SECOES[norm(el.textContent)]; return s ? [s[0], s[1]] : null; }
    if (el.matches('a[href^="#"]')) {
      const v = (el.getAttribute('href').slice(1).split('/')[0] || 'inicio');
      if (el.closest('.sidebar') || el.matches('.top-docs')) return ROTAS[v] ? [rot, ROTAS[v]] : null;
      if (el.closest('.tabbar')) { const g = el.dataset.g ? SECOES[norm(el.dataset.g).split('·')[0].trim()] : null; return g ? [rot, g[1]] : ROTAS[v] ? [rot, ROTAS[v]] : null; }
    }
    if (el.matches('.tb-menu')) return [rot, ROT.mais];
    if (el.matches('.brand')) return ['SIEC', 'Volta à página inicial.'];
    if (el.matches('select')) { const t = norm([...el.options].slice(0, 3).map(o => o.text).join(' ')); const m = SELECTS.find(([re]) => re.test(t)); return m ? [el.getAttribute('aria-label') || 'Filtro', m[1]] : ['Filtro', 'Escolha uma opção para filtrar o conteúdo desta tela.']; }
    if (el.matches('input[type=search], input[type=text]')) return [el.placeholder || 'Busca', BUSCAS];
    if (el.matches('input[type=range], input[type=checkbox]')) { if (FAIXAS[el.id]) return ['Simulação', FAIXAS[el.id]]; if (el.closest('.party, .coal, .pt-list, label')) return ['Coalizão', 'Inclui ou retira este partido da simulação; os totais e os marcos de votação são recalculados na hora.']; return null; }
    if (el.matches('th.sortable')) return [rot, 'Clique para ordenar a tabela por esta coluna; clique de novo para inverter a ordem.'];
    if (el.matches('.qc')) return [rot.split(' ').slice(0, 6).join(' '), 'Mostra a descrição deste cenário, os sinais que o indicariam e a resposta proposta.'];
    if (el.matches('.st[data-tipo], button.st')) return [rot.replace(/^\d+\s*/, '').split(' em ')[0], 'Filtra a lista por este tipo de ato.'];
    if (el.matches('.chip')) { const base = el.closest('.busca, .sug, #sug') || /^(centrao|picaps|emendas|evangelicos|governo paralelo|reforma tributaria|seguranca publica)$/.test(k) ? 'Busca por este termo.' : /\d$/.test(rot) && /[A-Z]/.test(rot[0]) ? 'Filtra a lista por este tema; clique de novo para remover o filtro.' : 'Filtra a lista pelas ocorrências desta palavra; clique de novo para remover o filtro.'; return [rot.replace(/\s\d+$/, ''), base]; }
    if (ROT[k]) return [rot, ROT[k]];
    const p = PADROES.find(([re]) => re.test(k)); if (p) return [rot.length > 60 ? rot.slice(0, 57) + '…' : rot, p[1]];
    if (el.matches('a[href^="#"]')) { const v = el.getAttribute('href').slice(1).split('/')[0]; if (ROTAS[v]) return [rot, ROTAS[v]]; }
    if (el.matches('summary')) return [rot || 'Detalhes', 'Abre ou fecha este bloco com mais detalhes.'];
    // abas e segmentados sem texto próprio: explicação genérica e honesta
    if (el.matches('.seg button, .seg a, .subnav a, [role=tab], .pol-tabs button, .ml-abas a')) return [rot, `Alterna a visualização para “${rot}”.`];
    return null;
  }

  const SEL = ['.sidebar .nav-g', '.sidebar a[href^="#"]', '.side-min', '.menu-btn', '.brand', '.tools .tool', '.top-docs', '.tour-convite .hbtn', '.top-install', '.tabbar a', '.tb-menu',
    '#app .ph-info', '#app .seg button', '#app .seg a', '#app .subnav a', '#app [role=tab]', '#app .pol-tabs button', '#app .ml-abas a', '#app .hbtn', '#app .btn', '#app .chip', '#app select', '#app input[type=search]', '#app input[type=text]', '#app input[type=range]', '#app input[type=checkbox]', '#app summary', '#app th.sortable', '#app .qc', '#app button.st', '#app .xg-mais', '#app .lnk'].join(',');

  function anotar(root = document) {
    root.querySelectorAll(SEL).forEach(el => {
      if (el.dataset.infoOk || el.closest('.doc')) return;
      el.dataset.infoOk = '1';
      if (el.title && !el.dataset.infoTitle) { el.dataset.infoTitle = el.title; el.removeAttribute('title'); }
    });
  }

  /* ---------- a caixa ---------- */
  const box = document.createElement('div'); box.className = 'ibox'; box.setAttribute('role', 'tooltip'); box.id = 'siec-ibox'; box.hidden = true;
  document.addEventListener('DOMContentLoaded', () => document.body.append(box));
  if (document.body) document.body.append(box);
  let alvo = null, timer = null;
  const podeHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  function mostra(el) {
    const t = textoDe(el); if (!t || !t[1]) return;
    box.innerHTML = `${t[0] ? `<b>${t[0].replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]))}</b>` : ''}<span>${t[1]}</span>`;
    box.hidden = false; box.classList.remove('dir', 'cima');
    const r = el.getBoundingClientRect(), bw = box.offsetWidth, bh = box.offsetHeight, vw = innerWidth, vh = innerHeight;
    let x, y;
    if (el.closest('.sidebar')) { x = r.right + 10; y = r.top + r.height / 2 - bh / 2; box.classList.add('dir'); }
    else { x = r.left + r.width / 2 - bw / 2; y = r.bottom + 8; if (y + bh > vh - 8) { y = r.top - bh - 8; box.classList.add('cima'); } }
    x = Math.max(8, Math.min(x, vw - bw - 8)); y = Math.max(8, Math.min(y, vh - bh - 8));
    box.style.left = x + 'px'; box.style.top = y + 'px';
    el.setAttribute('aria-describedby', box.id);
  }
  function esconde() { clearTimeout(timer); timer = null; if (alvo) alvo.removeAttribute('aria-describedby'); alvo = null; box.hidden = true; }
  const achar = e => e.target.closest?.('[data-info-ok]');
  // a caixa abre ao parar o cursor sobre o item e fica aberta enquanto o cursor estiver sobre o item ou sobre a própria caixa
  let fechar = null;
  const agendaFechar = () => { clearTimeout(fechar); fechar = setTimeout(esconde, 220); };
  const cancelaFechar = () => { clearTimeout(fechar); fechar = null; };
  if (podeHover) {
    document.addEventListener('mouseover', e => {
      if (box.contains(e.target)) { cancelaFechar(); return; }
      const el = achar(e);
      if (el && el === alvo) { cancelaFechar(); return; }
      if (!el) { if (alvo) agendaFechar(); return; }
      cancelaFechar(); esconde(); alvo = el; timer = setTimeout(() => mostra(el), 280);
    });
    box.addEventListener('mouseleave', agendaFechar);
    document.documentElement.addEventListener('mouseleave', esconde);
  }
  document.addEventListener('focusin', e => { const el = achar(e); if (!el || !el.matches(':focus-visible')) return; esconde(); alvo = el; mostra(el); });
  document.addEventListener('focusout', esconde);
  ['scroll', 'click', 'keydown'].forEach(ev => addEventListener(ev, e => { if (box.contains(e.target)) return; if (ev === 'keydown' && e.key !== 'Escape' && alvo?.matches(':focus-visible')) return; esconde(); }, true));

  const iniciar = () => { anotar(document); const app = document.getElementById('app'); if (app) new MutationObserver(() => anotar(app)).observe(app, { childList: true, subtree: true }); };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', iniciar) : iniciar();
  window.SIEC_INFO = { anotar, textoDe, ROTAS, SECOES };
})();
