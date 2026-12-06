/* SIEC · Análise › Nota técnica: critérios e fontes das subseções de Análise
   (Série histórica, Atores e poder, Conjuntura e foresight, Geopolítica e soberania,
   Estado, plataformas e método). O texto descreve o que o código faz em server/analises/modelos.js
   e server/monitor; ao mudar um modelo, atualize a seção correspondente aqui. */
(function () {
  'use strict';
  const tab = (cab, linhas) => `<div class="scroll"><table class="tbl nt-tab"><thead><tr>${cab.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${linhas.map(l => `<tr>${l.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const ul = xs => `<ul>${xs.map(x => `<li>${x}</li>`).join('')}</ul>`;
  const bloco = (id, num, titulo, rota, partes) => `<section class="nt-sec" id="nt-${id}"><h2><span class="nt-n">${num}</span>${titulo}</h2>
    ${rota ? `<p class="nt-ir"><a href="#${rota}">Abrir a subseção ${titulo}</a></p>` : ''}${partes.map(([t, h]) => `<div class="card nt-c"><h3>${t}</h3>${h}</div>`).join('')}</section>`;

  const SUMARIO = [['principios', 'Como as análises são construídas'], ['fontes', 'Fontes do monitoramento contínuo'], ['comuns', 'Critérios comuns aos modelos mensais'], ['historia', 'Série histórica'], ['atores', 'Atores e poder'], ['foresight', 'Conjuntura e foresight'], ['geopolitica', 'Geopolítica e soberania'], ['teoria', 'Estado, plataformas e método'], ['glossario', 'Glossário de indicadores'], ['limites', 'Limitações e revisão']];

  function render(app) {
    app.innerHTML = `<span class="tag">Análise de conjuntura</span><h1>Nota técnica</h1>
      <p class="lead">Esta nota explica, subseção por subseção, de onde vêm os dados da seção Análise, como cada indicador é calculado e quais são os limites de leitura. Ela vale para as cinco subseções: Série histórica, Atores e poder, Conjuntura e foresight, Geopolítica e soberania e Estado, plataformas e método.</p>
      <nav class="card nt-sum" aria-label="Sumário da nota técnica"><h3>Sumário</h3><ol>${SUMARIO.map(([id, t]) => `<li><a href="#nota" data-alvo="nt-${id}">${t}</a></li>`).join('')}</ol></nav>

      ${bloco('principios', '1', 'Como as análises são construídas', '', [
        ['Três camadas', `<p>Cada subseção de Análise combina três camadas, sempre identificadas na tela:</p>${tab(['Camada', 'O que é', 'Atualização', 'Onde aparece'], [
          ['<b>Base de referência</b>', 'Séries, tabelas, modelos e cenários do manual de referência disponível na Biblioteca (<i>Diagnóstico e estratégia para o campo democrático, 1989–2030</i>, edição ampliada de outubro de 2026), com a seção de origem indicada em cada bloco.', 'Fixa; muda só com nova edição do documento', 'Gráficos e tabelas com a legenda “Seção x.y”'],
          ['<b>Monitoramento contínuo</b>', 'Falas do governo, noticiário, atos normativos, votações nominais e composição do Congresso, coletados automaticamente das fontes listadas no item 2.', 'De 10 em 10 minutos a cada 3 horas, conforme a fonte', 'Seções Governo federal e Congresso Nacional; alimenta as análises mensais'],
          ['<b>Edição mensal</b>', 'Para cada subseção, um modelo por regras cruza o corpus do mês com a base de referência e produz indicadores, tabelas e uma síntese escrita.', 'A cada 6 horas durante o mês; a edição é fechada no fim do mês e não muda mais', 'Bloco “Análise do mês” no alto de cada subseção e biblioteca de edições'],
        ])}`],
        ['Princípios', `${ul([
          '<b>Rastreabilidade:</b> todo número da edição mensal vem acompanhado das evidências (notícias, falas ou atos) que o produziram, com link para a fonte original.',
          '<b>Separação entre dado e interpretação:</b> indicadores são calculados por regras explícitas; a síntese escrita apenas descreve esses resultados. Quando há texto produzido por inteligência artificial, a edição informa o autor (“IA”); sem chave configurada, a síntese é sempre gerada por regras (“Modelo do SIEC”).',
          '<b>Comparabilidade:</b> cada indicador mensal é comparado com o do mês anterior, com a variação indicada.',
          '<b>Edições fechadas são imutáveis:</b> encerrado o mês, a edição é arquivada e serve de base para a comparação seguinte.',
        ])}`],
      ])}

      ${bloco('fontes', '2', 'Fontes do monitoramento contínuo', '', [
        ['Falas e noticiário', `${tab(['Fonte', 'Tipo', 'Conteúdo', 'Peso na escolha de evidências'], [
          ['Planalto · Discursos e pronunciamentos', 'Oficial', 'Íntegras e transcrições de discursos do presidente', '2'],
          ['CanalGov e canal de Lula no YouTube', 'Oficial', 'Pronunciamentos, entrevistas e eventos em vídeo', '2'],
          ['Agência Gov (EBC)', 'Oficial', 'Notícias dos ministérios e da Presidência', '2'],
          ['Agência Brasil (Política, Economia, Internacional)', 'Pública', 'Cobertura jornalística da EBC', '1,5 (fala) ou 1 (notícia)'],
          ['g1 Política, Folha Poder, Poder360, Metrópoles Política, CartaCapital Política', 'Imprensa', 'Cobertura política nacional', '1,5 (fala) ou 1 (notícia)'],
          ['Agência Câmara e Agência Senado', 'Legislativo', 'Notícias das duas Casas (só como notícia)', '1'],
        ])}<p class="src">Um item é tratado como <b>fala</b> quando cita o presidente, o vice-presidente ou um ministro identificado; nas publicações do Planalto e do canal de Lula, toda publicação é atribuída ao presidente. Os demais itens entram como notícia. Documentos repetidos (mesmo endereço) são contados uma vez.</p>`],
        ['Atos e Congresso', `${tab(['Fonte', 'Conteúdo', 'Frequência de coleta'], [
          ['Diário Oficial da União, seção 1 (Imprensa Nacional / INLABS)', 'Decretos, medidas provisórias, portarias e instruções normativas', '30 minutos'],
          ['Senado Federal (legislação federal) e Câmara (MPs em tramitação)', 'Complemento e conferência dos atos da Presidência', '30 minutos'],
          ['Dados Abertos da Câmara dos Deputados', 'Votações nominais, voto de cada deputado, orientação do governo, composição e trocas de partido', '20 a 60 minutos'],
          ['Dados Abertos do Senado Federal', 'Votações nominais, voto de cada senador, composição, suplentes', '20 a 60 minutos'],
          ['Planalto e ministérios (agendas)', 'Agenda do presidente e dos ministros', '20 minutos'],
        ])}<p class="src">Votações nominais são registradas a partir de 26/10/2026, o dia seguinte ao 2º turno. A versão online repete a coleta a cada 30 minutos; a versão instalada segue os intervalos acima.</p>`],
      ])}

      ${bloco('comuns', '3', 'Critérios comuns aos modelos mensais', '', [
        ['Corpus do mês', `${ul([
          '<b>Período:</b> do primeiro ao último dia do mês, pela data de publicação do documento.',
          '<b>Composição:</b> falas, notícias e atos do período, sem duplicatas; votações nominais e eventos do Congresso do mesmo período.',
          '<b>Normalização do texto:</b> minúsculas, sem acentos e sem pontuação; termos curtos (até 4 letras, como “PT” ou “STF”) exigem palavra inteira, para evitar falsos acertos.',
          '<b>Busca por dicionários:</b> cada indicador tem um dicionário de termos; um documento conta uma vez por indicador, mesmo que cite vários termos. Nas falas, o texto analisado inclui título, resumo e o início da íntegra (até 3.000 caracteres); nas notícias, título e resumo.',
        ])}`],
        ['Cálculos', `${ul([
          '<b>Menções:</b> número de documentos do mês que citam o tema, ator ou sinal.',
          '<b>Variação mensal:</b> (menções do mês − menções do mês anterior) ÷ menções do mês anterior, em %. Fica em branco quando não há mês anterior.',
          '<b>Intensidade relativa:</b> menções do item ÷ menções do item mais citado, de 0 a 100.',
          '<b>Evidências:</b> até 4 documentos por item, escolhidos pelo maior peso da fonte e, no empate, pelo mais recente.',
        ])}`],
      ])}

      ${bloco('historia', '4', 'Série histórica', 'historia', [
        ['Base de referência', `${ul([
          '<b>O PT nas urnas, 1989–2026:</b> votos válidos de Lula ou do candidato do PT no 1º e no 2º turnos presidenciais, deputados federais eleitos (a partir de 1990) e prefeituras conquistadas, segundo o Tribunal Superior Eleitoral (TSE), organizados na Seção 3.2.',
          '<b>Painel por governo:</b> PIB médio, salário mínimo real, extrema pobreza, classe média, homicídios, escolaridade superior, apoio à democracia e desempenho do PT na eleição seguinte, por governo (Seção 2.7). Os dados primários vêm das séries indicadas no manual (IBGE, IPEA, Banco Mundial, TSE e pesquisas de opinião).',
          '<b>Pobreza e desigualdade:</b> indicadores em 1995, 2002, 2014, 2018, 2021 e 2025 (Seção 2.2), com base no IPEA (séries da PNAD), no Banco Mundial (Poverty and Inequality Platform) e na FAO.',
        ])}`],
        ['Atualização mensal: registro do mandato', `${tab(['Indicador', 'Como é calculado', 'Fonte'], [
          ['Taxa de vitória do governo (Câmara)', 'Votações nominais com orientação do governo em que o resultado coincidiu com a orientação ÷ total de votações nominais com orientação no mês', 'Dados Abertos da Câmara'],
          ['Esquerda na Câmara e no Senado', 'Parlamentares em exercício de PT, PCdoB, PV, PSB, PSOL, Rede e PDT no último dia coletado do mês', 'Composição em exercício'],
          ['Base ampliada na Câmara', 'Esquerda + MDB + PSD em exercício', 'Composição em exercício'],
          ['PL na Câmara', 'Deputados do PL em exercício', 'Composição em exercício'],
          ['Trocas de partido e outros movimentos', 'Eventos do mês: trocas de legenda; posses, licenças e revezamento de suplentes', 'Monitor de composição'],
          ['Falas do presidente', 'Falas do mês atribuídas ao presidente', 'Monitor de falas'],
        ])}<p class="src">O registro de cada mês é acumulado, formando uma série mensal do mandato a partir de novembro de 2026. As metas de referência citadas (vitória acima de 75%; cerca de 170 deputados de esquerda em 2030) são as do manual.</p>`],
      ])}

      ${bloco('atores', '5', 'Atores e poder', 'atores', [
        ['Base de referência', `${ul([
          '<b>Índice de Poder Estratégico (IPE):</b> pontuação de 16 atores do sistema político nacional, com o governo federal igual a 100, pelo método DeepSIC (Seção 6.1): cadastro de atores, matriz de influência e dependência e recursos de poder.',
          '<b>Redes:</b> cada ator é classificado em rede progressista, conservadora ou em disputa; o peso de cada rede é a soma do IPE de seus atores sobre o total (Seção 6.2).',
          '<b>Sociometria e correlação de forças:</b> tabelas das Seções 6.2 e 7.2.',
        ])}`],
        ['Atualização mensal', `${tab(['Indicador', 'Como é calculado'], [
          ['Visibilidade do ator', 'Menções do ator no mês ÷ menções do ator mais citado × 100. Cada ator tem um dicionário (por exemplo, Centrão: centrão, União Brasil, PSD, Republicanos, MDB, PP, Motta, Alcolumbre, Kassab)'],
          ['Menções sensíveis', 'Documentos sobre o ator com termos de crise, crítica, denúncia, derrota, investigação, ataque, pressão, recuo ou desgaste'],
          ['IPE do mês', '75% × IPE de referência + 25% × visibilidade do mês. É um ajuste experimental, para leitura de tendência; não substitui a avaliação qualitativa do método'],
          ['Peso das redes no mês', 'Soma do IPE do mês dos atores de cada rede ÷ soma total, comparada com o peso de referência'],
          ['Governismo por bancada', 'Votos Sim e Não da bancada iguais à orientação do governo ÷ votos Sim e Não da bancada nas votações com orientação (bancadas com 5 ou mais deputados ou 2 ou mais senadores)'],
          ['Coesão da bancada (índice de Rice)', '|Sim − Não| ÷ (Sim + Não), de 0 a 100, média das votações do mês'],
          ['Mapa de governismo individual', 'Parlamentares que votaram em pelo menos um terço das votações com orientação, por faixa: base fiel (90% ou mais), condicional (60% a 89%), pêndulo (40% a 59%) e oposição (menos de 40%)'],
          ['Forças em exercício', 'Parlamentares em exercício por campo: esquerda (PT, PCdoB, PV, PSB, PSOL, Rede, PDT); centro (MDB, PSD, PP, União, Republicanos, Podemos, PSDB, Cidadania, Avante, Solidariedade, PRD); direita (demais)'],
        ])}`],
      ])}

      ${bloco('foresight', '6', 'Conjuntura e foresight', 'foresight', [
        ['Base de referência', `${ul([
          '<b>Monitor de sinais:</b> sete sinais de alerta com indicador e limiar (Seção 6.4), por exemplo Brent acima de US$ 120 por mais de um trimestre, inflação de alimentos acima de 8% em 12 meses, vitória da coalizão abaixo de 70% e aprovação abaixo de 30%. Os controles deslizantes permitem simular valores e ver o cenário indicado.',
          '<b>Cenários:</b> Reconstrução, Resistência organizada, Governo refém e Restauração (Seção 7.6), definidos pelo cruzamento entre choque externo e capacidade organizativa.',
          '<b>Forças motrizes:</b> 14 forças avaliadas em impacto e incerteza (0 a 10); as de impacto ≥ 6,5 e incerteza ≥ 5 são incertezas críticas (Seção 7.3).',
          '<b>Sinais fracos e eventos de ruptura:</b> tabela da Seção 7.4, com o que indicaria cada sinal e a resposta preparada.',
        ])}`],
        ['Atualização mensal', `${tab(['Indicador', 'Como é calculado'], [
          ['Atenção a cada sinal de alerta', 'Menções no mês do dicionário do sinal (por exemplo, Choque de energia: petróleo, Brent, diesel, Ormuz, combustíveis; Aprovação: aprovação do governo, Datafolha, Quaest, AtlasIntel, Ipec)'],
          ['Sinal em destaque', 'Menções ≥ 5 e ≥ 30% do sinal mais citado, sem queda em relação ao mês anterior'],
          ['Coalizão (medida direta)', 'Taxa de vitória do governo nas votações nominais com orientação; abaixo de 70% o sinal é marcado como limiar atingido'],
          ['Pressão sobre os cenários', 'Cada sinal em destaque soma 1 ponto ao cenário a que está associado; taxa de vitória acima de 75% soma 1 ponto a Reconstrução. É um termômetro de atenção, não uma probabilidade'],
          ['Forças motrizes no mês', 'Menções de cada força motriz, com variação mensal'],
          ['Sinais fracos com evidência', 'Sinais da Seção 7.4 que tiveram ao menos uma menção no mês, com as evidências'],
        ])}<p class="src">Os limiares numéricos (Brent, IPCA, Selic, aprovação) precisam ser conferidos nas fontes oficiais (ANP, IBGE, Banco Central e institutos de pesquisa): o modelo mede a atenção que cada sinal recebe, não o valor do indicador.</p>`],
      ])}

      ${bloco('geopolitica', '7', 'Geopolítica e soberania', 'geopolitica', [
        ['Base de referência', `${ul([
          '<b>Linha do tempo da pressão dos EUA, 2025–2026:</b> eventos classificados em comercial, jurídico, segurança, diplomático, discursivo, migratório e contrapeso (Seção 1.7). Fontes: Agência Brasil, CNN Brasil, Folha de S.Paulo, Gazeta do Povo, UOL, Congresso em Foco, Aos Fatos e Jurist.',
          '<b>Cenários do “governo paralelo”:</b> quatro cenários (exílio isolado, lobby de sanções, polo radical doméstico e “Guaidó tropical”) no cruzamento entre o grau de apoio dos EUA e a adesão da direita doméstica, com sinais e respostas (Seções 7.7 e 9.9). Modelo qualitativo, com fatos até 28/10/2026.',
          '<b>Ordem global em 2030:</b> quatro configurações (Seção 1.9) no cruzamento entre distribuição de poder e cooperação entre grandes potências.',
        ])}`],
        ['Atualização mensal', `${tab(['Indicador', 'Como é calculado'], [
          ['Frentes da política externa', 'Menções de oito frentes: Estados Unidos; China; Mercosul e União Europeia; Venezuela e vizinhos; BRICS e Sul Global; Oriente Médio e energia; Rússia e Ucrânia; Ásia-Pacífico'],
          ['Notícias de pressão dos EUA', 'Documentos que citam os EUA e, ao mesmo tempo, tarifa, sobretaxa, sanção, Magnitsky, vistos, Doutrina Monroe, governo paralelo, ingerência, soberania ou embaixada. São candidatos à linha do tempo; a inclusão é decidida pela equipe'],
          ['Falas do governo sobre política externa', 'Falas do mês que citam ao menos uma das oito frentes'],
          ['Menções a soberania', 'Documentos com soberania, soberano ou soberana'],
        ])}`],
      ])}

      ${bloco('teoria', '8', 'Estado, plataformas e método', 'teoria', [
        ['Base de referência', `${ul([
          '<b>Seção 3.8:</b> democracia, burocracia, patrimonialismo e clientelismo, a partir das quatro gramáticas do Estado brasileiro (clientelismo, corporativismo, insulamento burocrático e universalismo de procedimentos).',
          '<b>Seção 5.9:</b> plataformas, governo digital e a sociedade do espetáculo em rede (de Debord e Baudrillard ao capitalismo de vigilância).',
          '<b>Seção 7.8:</b> ferramentas teórico-metodológicas complementares para análise de conjuntura social, política, econômica e geopolítica.',
        ])}`],
        ['Atualização mensal', `${tab(['Eixo', 'Termos principais do dicionário'], [
          ['Emendas e orçamento', 'emendas, emenda Pix, emendas parlamentares, orçamento secreto, LOA, LDO, orçamento'],
          ['Patrimonialismo e clientelismo', 'cargos, nomeações, indicação política, fisiologismo, toma lá dá cá, loteamento, apadrinhado, nepotismo'],
          ['Integridade e controle', 'fraude, corrupção, operação da PF, Polícia Federal, CGU, TCU, desvio, improbidade, lavagem'],
          ['Plataformas e regulação', 'big techs, regulação das redes, plataformas digitais, Marco Civil, redes sociais, desinformação, fake news'],
          ['IA e dados', 'inteligência artificial, IA, algoritmo, dados pessoais, LGPD, data center'],
          ['Governo digital e serviços', 'gov.br, Pix, INSS, serviços digitais, governo digital, identidade digital, atendimento'],
        ])}<p class="src">Além das menções por eixo, o modelo lista os atos normativos do mês cujo título ou ementa trata de governo digital, dados, plataformas, tecnologia, integridade, controle, transparência ou fraude.</p>`],
      ])}

      ${bloco('glossario', '9', 'Glossário de indicadores', '', [
        ['Definições', `${tab(['Termo', 'Definição'], [
          ['Votação nominal com orientação', 'Votação em que cada parlamentar registra Sim, Não ou abstenção e o líder do governo orienta a bancada'],
          ['Taxa de vitória do governo', 'Parcela das votações nominais com orientação em que prevaleceu a posição orientada pelo governo'],
          ['Governismo', 'Parcela dos votos Sim e Não de um parlamentar ou bancada iguais à orientação do governo'],
          ['Índice de Rice', 'Medida de coesão de uma bancada: 100 quando todos votam igual; 0 quando a bancada se divide ao meio'],
          ['IPE', 'Índice de Poder Estratégico do método DeepSIC, com o governo federal como referência (100)'],
          ['Menção', 'Documento do corpus que contém pelo menos um termo do dicionário do indicador'],
          ['Sinal em destaque', 'Sinal de alerta com atenção alta e estável ou crescente no mês'],
          ['Incerteza crítica', 'Força motriz de alto impacto e alta incerteza, que define os eixos dos cenários'],
        ])}`],
      ])}

      ${bloco('limites', '10', 'Limitações e revisão', '', [
        ['O que os indicadores não medem', `${ul([
          'Contagens de menções medem <b>atenção</b> no noticiário e nas falas, não opinião pública, apoio eleitoral nem causalidade.',
          'O corpus reflete a pauta das fontes monitoradas; temas pouco cobertos por elas ficam sub-representados.',
          'Dicionários de termos podem gerar falsos positivos (homônimos, citações irônicas) e falsos negativos (termos não previstos). As evidências listadas permitem conferir cada caso.',
          'O IPE do mês e a pressão sobre cenários são aproximações experimentais; a avaliação de referência continua sendo a do método qualitativo.',
          'Dados de votações dependem da publicação pelas Casas; votações simbólicas não têm voto individual e não entram nos índices.',
        ])}`],
        ['Revisão', `<p>Esta nota descreve a metodologia vigente em dezembro de 2026. Mudanças nos dicionários, pesos ou fórmulas são registradas no histórico do repositório do SIEC e refletidas aqui. Edições mensais já fechadas mantêm a metodologia com que foram geradas.</p>`],
      ])}`;
    app.querySelectorAll('.nt-sum a[data-alvo]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); document.getElementById(a.dataset.alvo)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
  }
  window.SIEC_NOTA = { render };
})();
