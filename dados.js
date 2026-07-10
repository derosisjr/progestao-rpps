/* Base estruturada do Manual do Pró-Gestão RPPS — versão 4.1 (2026).
   Fonte: Manual do Pró-Gestão RPPS v4.1, deliberado pela Portaria SRPC/MPS nº 637/2026.
   Carregada como variável global (sem fetch) para funcionar em file:// no computador do RPPS.

   ATENÇÃO — verificar anualmente: limiares de ações por nível, regra de transição (ISP)
   e referências normativas (Portaria MTP 1.467/2022, Resolução CMN 5.272/2025). */

window.PROGESTAO = {
  versao: "4.1",
  vigencia: "abr/2026",

  // Nº mínimo de ações por nível (regra geral, item 2.2.3).
  limiares: { I: 18, II: 20, III: 22, IV: 24 },

  // Regra de transição (item 2.2.3.1) — vale 1 ano, 1ª certificação ou 1 upgrade.
  // Depende da nota na dimensão "Gestão e Transparência" do ISP.
  transicao: {
    A: { I: 15, II: 17, III: 19, IV: 23 },
    B: { I: 16, II: 18, III: 20, IV: 23 },
  },

  totalAcoes: 24,

  // 13 ações essenciais (obrigatórias em TODOS os níveis — item 2.2.3, quadro p.12).
  essenciais: ["1.1", "1.2", "1.3", "1.4", "1.6",
    "2.1", "2.2", "2.3", "2.6", "2.7", "2.8", "2.12", "3.2"],

  dimensoes: {
    CI: "Controles Internos",
    GC: "Governança Corporativa",
    EP: "Educação Previdenciária",
  },

  // ── As 24 ações ─────────────────────────────────────────────────────────────
  // niveis: requisito acumulado por nível. "uniforme:true" = regra igual a todos.
  acoes: [
    // ===================== CONTROLES INTERNOS =====================
    {
      id: "1.1", dim: "CI", nome: "Mapeamento das Atividades das Áreas de Atuação",
      resumo: "Mapear os processos das grandes áreas do RPPS (Anexo 7), no mínimo por nível.",
      niveis: {
        I: "Mapear 2 áreas obrigatórias: Benefícios (concessão/revisão de aposentadorias e pensões) e Arrecadação (arrecadação mensal, cobrança de débitos do ente e de servidores licenciados/cedidos).",
        II: "Mapear 4 áreas: Benefícios (+ gestão da folha de benefícios), Arrecadação, Investimentos (política, credenciamento, alocação/desinvestimento) e Compensação Previdenciária (Comprev).",
        III: "Mapear 6 áreas: as do Nível II + Atendimento (presencial, telefônico, ouvidoria) e Financeira (tesouraria, orçamento, contabilidade).",
        IV: "Além das áreas dos níveis anteriores, mapear no mínimo 2 processos relevantes de áreas distintas dentre Administrativa, Atuarial, Jurídica e Tecnologia da Informação.",
      },
      artefato: { tipo: "processo", titulo: "Manual de Mapeamento de Processos (por área)" },
    },
    {
      id: "1.2", dim: "CI", nome: "Manualização das Atividades das Áreas de Atuação",
      resumo: "Padronizar (manualizar) os processos mapeados — mesmo escopo por nível do 1.1.",
      niveis: {
        I: "Manualizar 2 áreas: Benefícios e Arrecadação.",
        II: "Manualizar 4 áreas: Benefícios, Arrecadação, Investimentos e Compensação Previdenciária.",
        III: "Manualizar 6 áreas: as do Nível II + Atendimento e Financeira.",
        IV: "Além das do Nível III, manualizar no mínimo 2 processos de áreas distintas (Administrativa, Atuarial, Jurídica, TI).",
      },
      artefato: { tipo: "processo", titulo: "Manual/POP de padronização das atividades" },
    },
    {
      id: "1.3", dim: "CI", nome: "Certificação dos Dirigentes, Conselheiros e Comitê",
      resumo: "Dirigentes, maioria dos conselheiros, responsável pelas aplicações e todos do Comitê de Investimentos com certificação profissional válida (art. 8º-B, II, Lei 9.717/1998).",
      uniforme: true,
      niveis: {
        I: "Regras uniformes a todos os níveis: representante legal e maioria dos diretores; maioria dos titulares do Conselho Deliberativo; maioria dos titulares do Conselho Fiscal; responsável pela gestão das aplicações; e a totalidade dos titulares do Comitê de Investimentos com certificação (nível básico/intermediário/avançado conforme porte). A partir de 31/07/2024, considera-se atendido com a situação de regularidade do critério correspondente no extrato previdenciário.",
      },
      artefato: { tipo: "controle", titulo: "Planilha de controle de certificação profissional (validade)" },
    },
    {
      id: "1.4", dim: "CI", nome: "Estrutura de Controle Interno",
      resumo: "Área/servidor de controle interno com relatórios periódicos e capacitação.",
      niveis: {
        I: "Área comum de controle interno do ente atendendo o RPPS; relatório semestral atestando conformidade das áreas mapeadas/manualizadas e das ações da certificação; ≥1 servidor da UG capacitado em controle interno.",
        II: "Igual ao Nível I, com ≥2 servidores da UG capacitados em controle interno.",
        III: "Área específica de controle interno na UG ou ≥1 servidor (efetivo/comissionado) do controle interno do ente atuando no RPPS; relatório TRIMESTRAL; reporte ao Conselho Deliberativo (em ata); atuar como agente de conformidade em ≥1 área de risco; ≥3 servidores capacitados (1 do controle interno, 1 do Comitê de Investimentos, 1 do Conselho Fiscal).",
        IV: "Área específica de controle interno na UG ou ≥2 servidores (efetivo/comissionado) do controle interno do ente atuando no RPPS; demais requisitos do Nível III (relatório trimestral, reporte em ata, agente de conformidade, 3 capacitados).",
      },
      artefato: { tipo: "controle", titulo: "Relatório de Controle Interno (semestral/trimestral)" },
    },
    {
      id: "1.5", dim: "CI", nome: "Política de Segurança da Informação",
      resumo: "PSI publicada na internet, com maturidade crescente por nível (ISO 27002).",
      niveis: {
        I: "PSI publicada abrangendo todos os servidores e prestadores que acessam informações do RPPS, com responsabilidades de cada um.",
        II: "+ regras de uso de internet/e-mail/computadores e procedimentos de contingência (backups, controle de acesso físico/lógico e responsáveis), mapeados e manualizados.",
        III: "+ servidor ou área de Gestão da Segurança da Informação (divulgação, conscientização, projetos e política de classificação/temporalidade da informação).",
        IV: "+ Comitê de Segurança da Informação (revisão da PSI a cada ≤4 anos) e procedimentos de auditoria de acesso lógico e recuperação de desastres.",
      },
      artefato: { tipo: "politica", titulo: "Política de Segurança da Informação (PSI)" },
    },
    {
      id: "1.6", dim: "CI", nome: "Gestão e Controle da Base de Dados Cadastrais",
      resumo: "eSocial + Censo Previdenciário + Prova de Vida — regras uniformes a todos os níveis.",
      uniforme: true,
      niveis: {
        I: "Uniforme: (1) eSocial em dia — comprovar por recibos/relatórios da folha OU classificação na Matriz de Risco do MPS (Níveis I/II: 'Requer atenção' ou 'Com bom nível de envios'; Níveis III/IV: 'Com bom nível de envios'); (2) Censo Previdenciário abrangendo ≥80% de ativos, inativos e pensionistas, periodicidade ≤5 anos, normatizado (basta iniciado na auditoria); (3) Prova de Vida anual para aposentados/pensionistas (dispensada no ano do censo), com bloqueio/atualização em caso de óbito.",
      },
      artefato: { tipo: "controle", titulo: "Normativo de Censo/Prova de Vida + evidências eSocial" },
    },

    // ===================== GOVERNANÇA CORPORATIVA =====================
    {
      id: "2.1", dim: "GC", nome: "Relatório de Governança Corporativa",
      resumo: "Relatório publicado no site, com conteúdo e periodicidade crescentes.",
      niveis: {
        I: "Periodicidade ANUAL, contendo: (a) dados de segurados/receitas/despesas; (b) evolução atuarial; (c) gestão de investimentos; (d) atividades dos órgãos colegiados.",
        II: "ANUAL, contendo (a)-(d) + (e) atividades institucionais (pessoal, orçamento, custeio/contratos, controles, conformidade).",
        III: "SEMESTRAL, contendo todas as informações (a)-(f), incluindo (f) canais de atendimento.",
        IV: "TRIMESTRAL, contendo todas as informações (a)-(f).",
      },
      artefato: { tipo: "documento", titulo: "Relatório de Governança Corporativa" },
    },
    {
      id: "2.2", dim: "GC", nome: "Planejamento",
      resumo: "Plano de Ação ou Planejamento Estratégico, com divulgação e monitoramento.",
      niveis: {
        I: "Plano de Ação Anual com metas (mín. quantitativas) para gestão de ativos e passivos, com ênfase em benefícios.",
        II: "Plano de Ação Anual com metas para todas as grandes áreas do RPPS (Anexo 7).",
        III: "Planejamento Estratégico de 5 anos, publicado no site, com revisão anual.",
        IV: "Planejamento Estratégico de 5 anos vinculado ao orçamento e ao PPA, com revisão anual.",
      },
      artefato: { tipo: "documento", titulo: "Plano de Ação Anual / Planejamento Estratégico" },
    },
    {
      id: "2.3", dim: "GC", nome: "Relatório de Gestão Atuarial",
      resumo: "Monitoramento dos resultados atuariais; estudo de aderência e plano de trabalho nos níveis altos.",
      niveis: {
        I: "Relatório de Gestão Atuarial com análise das avaliações atuariais dos 3 últimos exercícios (comparativo receitas/despesas estimadas x executadas).",
        II: "Igual ao Nível I.",
        III: "+ Estudo técnico de aderência das hipóteses (biométricas, demográficas, econômicas, financeiras), aprovado pelo Conselho Deliberativo (art. 33 e 35 da Portaria MTP 1.467/2022).",
        IV: "+ Elaboração, aprovação e comprovação de cumprimento do Plano de Trabalho Atuarial.",
      },
      artefato: { tipo: "documento", titulo: "Relatório de Gestão Atuarial" },
    },
    {
      id: "2.4", dim: "GC", nome: "Código de Ética",
      resumo: "Código de Ética publicado e difundido; capacitação e Comissão de Ética nos níveis altos.",
      niveis: {
        I: "Divulgação do Código de Ética (do ente ou da UG) aos servidores, segurados, colegiados e partes relacionadas.",
        II: "Igual ao Nível I.",
        III: "+ Código de Ética/Conduta próprio da UG e ações de capacitação sobre seu conteúdo.",
        IV: "+ Comissão de Ética constituída, com relatório de ocorrências e propostas de revisão.",
      },
      artefato: { tipo: "documento", titulo: "Código de Ética / Conduta" },
    },
    {
      id: "2.5", dim: "GC", nome: "Políticas de Saúde/Segurança do Servidor e Revisão de Aposentadoria por Incapacidade",
      resumo: "Ações de saúde do servidor e revisão periódica das aposentadorias por incapacidade.",
      niveis: {
        I: "Ações isoladas: exames admissionais; serviço de perícia médica; ações educativas de prevenção; revisão das aposentadorias por incapacidade a cada ≤4 anos.",
        II: "Igual ao Nível I.",
        III: "+ Ações preparatórias: LTCAT; PPP atualizado; revisão das aposentadorias por incapacidade a cada ≤3 anos.",
        IV: "+ Serviço de perícia oficial em saúde com equipe multiprofissional e interdisciplinar.",
      },
      artefato: { tipo: "politica", titulo: "Política de Saúde e Segurança do Servidor" },
    },
    {
      id: "2.6", dim: "GC", nome: "Política de Investimentos",
      resumo: "PI anual + relatórios de acompanhamento; diligências e ALM nos níveis altos (Res. CMN 5.272/2025).",
      niveis: {
        I: "Relatórios MENSAIS de investimentos (posição, riscos, rentabilidades, limites), com parecer mensal do Comitê e aprovação do Conselho Fiscal (parecer ≤trimestral); relatório anual consolidado.",
        II: "+ Cronograma mensal publicado e relatórios SEMESTRAIS de diligências dos ativos (ratings, avaliação de imóveis, situação das investidas); ALM para RPPS com +R$50 mi aplicados.",
        III: "+ ALM e teoria de diversificação para diagnóstico e proposta de revisão da alocação; relatório anual de acompanhamento das estratégias de carteiras.",
        IV: "+ Área específica de acompanhamento e monitoramento contínuo dos riscos e performance (análise diária de mercado).",
      },
      artefato: { tipo: "politica", titulo: "Política de Investimentos (DPIN) + relatórios" },
    },
    {
      id: "2.7", dim: "GC", nome: "Comitê de Investimentos",
      resumo: "Órgão colegiado com regimento, reuniões mensais e composição por nível (dispensável — art. 280).",
      niveis: {
        I: "Regimento interno aprovado pelo Conselho Deliberativo; reuniões ≥mensais; mín. 3 membros com vínculo funcional com o ente/UG.",
        II: "Igual ao Nível I (mín. 3 membros).",
        III: "Mín. 5 membros com vínculo funcional com o ente/UG.",
        IV: "Mín. 5 membros com vínculo, sendo a maioria servidores efetivos e segurados do RPPS.",
      },
      artefato: { tipo: "lei", titulo: "Regimento Interno do Comitê de Investimentos" },
      nota: "Dispensável se o RPPS se enquadrar no art. 280 da Portaria MTP 1.467/2022.",
    },
    {
      id: "2.8", dim: "GC", nome: "Transparência",
      resumo: "Publicação no site de um rol de documentos/informações (itens a-r), com periodicidades por nível.",
      uniforme: true,
      niveis: {
        I: "Rol obrigatório no site (Níveis I-IV, salvo ressalva): regimentos e atas dos colegiados; certidões de tributos e FGTS; CRP e links (Extrato/demonstrativos); Relatório de Governança; cronograma de educação previdenciária; cronograma de reuniões dos colegiados; Código de Ética; demonstrações contábeis (I-III trimestral, IV mensal); avaliação atuarial anual; licitações/contratos ou declaração; passivo judicial (só III/IV); Plano de Ação/Planejamento Estratégico; Política de Investimentos; relatórios de controle interno (I/II semestral, III/IV trimestral); entidades credenciadas p/ investimentos; relatórios mensais/anuais de investimentos; acórdãos do TC; Relatório do RPC (I/II anual, III/IV semestral).",
      },
      artefato: { tipo: "checklist", titulo: "Checklist de Transparência do site (itens a-r)" },
    },
    {
      id: "2.9", dim: "GC", nome: "Definição de Limites de Alçadas",
      resumo: "Critérios e limites para decisões que envolvam recursos, publicados no site.",
      niveis: {
        I: "≥2 responsáveis assinando em conjunto todos os atos relativos a investimentos.",
        II: "Igual ao Nível I.",
        III: "≥2 responsáveis em conjunto em todos os atos de gestão de ativos/passivos e atividades administrativas com contratações/dispêndios, conforme ato normativo da UG.",
        IV: "+ Relatórios registrando casos que ultrapassaram os limites de alçada da autoridade máxima, com referendo do Conselho Deliberativo e justificativa.",
      },
      artefato: { tipo: "lei", titulo: "Ato normativo de Limites de Alçadas" },
    },
    {
      id: "2.10", dim: "GC", nome: "Segregação das Atividades",
      resumo: "Separação de funções para reduzir risco operacional.",
      niveis: {
        I: "Segregar habilitação/concessão de benefícios das atividades de implantação/manutenção/pagamento de benefícios.",
        II: "Igual ao Nível I.",
        III: "+ Segregar as atividades de investimentos das atividades administrativo-financeiras.",
        IV: "Igual ao Nível III.",
      },
      artefato: { tipo: "documento", titulo: "Organograma / normativo de segregação de funções" },
    },
    {
      id: "2.11", dim: "GC", nome: "Ouvidoria",
      resumo: "Canal permanente de comunicação; ouvidor formal nos níveis altos.",
      niveis: {
        I: "Canal 'fale conosco' no site do ente ou do RPPS.",
        II: "+ ≥1 servidor exercendo função de Ouvidor na estrutura do ente/UG.",
        III: "+ Ouvidor servidor EFETIVO na estrutura do ente/UG.",
        IV: "+ Ouvidor efetivo na estrutura da UG, com certificação de Ouvidor e procedimentos em ato específico.",
      },
      artefato: { tipo: "documento", titulo: "Normativo/estrutura da Ouvidoria" },
    },
    {
      id: "2.12", dim: "GC", nome: "Diretoria Executiva",
      resumo: "Requisitos de formação, antecedentes e experiência dos dirigentes.",
      niveis: {
        I: "Nível superior para todos; requisitos do art. 8º-B da Lei 9.717/1998 (antecedentes criminais Estadual/Federal, declaração LC 64/1990) + experiência mín. 2 anos nas áreas afins.",
        II: "Igual ao Nível I.",
        III: "+ Formação superior ou especialização compatível com a atribuição exercida.",
        IV: "+ Pelo menos 1 membro deverá ser segurado do RPPS.",
      },
      artefato: { tipo: "controle", titulo: "Dossiê de requisitos dos dirigentes" },
    },
    {
      id: "2.13", dim: "GC", nome: "Conselho Fiscal",
      resumo: "Órgão obrigatório; atribuições, paridade e formação por nível.",
      niveis: {
        I: "Todos os membros atendendo art. 8º-B (antecedentes) e LC 64/1990; ≥1 representante dos segurados.",
        II: "Igual ao Nível I.",
        III: "+ Composição paritária segurados/ente; maioria com nível superior; presidência de um dos Conselhos por representante dos segurados (voto de qualidade); plano de trabalho anual e parecer à prestação de contas.",
        IV: "+ Todos os membros com formação de nível superior.",
      },
      artefato: { tipo: "lei", titulo: "Minuta de lei/normativo do Conselho Fiscal" },
    },
    {
      id: "2.14", dim: "GC", nome: "Conselho Deliberativo",
      resumo: "Órgão obrigatório; atribuições, paridade e formação por nível.",
      niveis: {
        I: "Todos os membros atendendo art. 8º-B (antecedentes) e LC 64/1990; ≥1 representante dos segurados.",
        II: "Igual ao Nível I.",
        III: "+ Composição paritária; maioria com nível superior; presidência por representante dos segurados (voto de qualidade); plano de trabalho anual e relatório de prestação de contas.",
        IV: "+ Todos os membros com formação de nível superior.",
      },
      artefato: { tipo: "lei", titulo: "Minuta de lei/normativo do Conselho Deliberativo" },
    },
    {
      id: "2.15", dim: "GC", nome: "Mandato, Representação e Recondução",
      resumo: "Regras de escolha, mandato e recondução dos colegiados/diretoria.",
      niveis: {
        I: "Definir na legislação o processo de escolha da Diretoria Executiva, Conselho Deliberativo e Conselho Fiscal (mandato, recondução; preferencialmente 4 anos).",
        II: "Igual ao Nível I.",
        III: "+ Prestação de contas anual (mesma do TC) ao Conselho Deliberativo e, alternativamente: (a) mandato protegido dos diretores ou (b) experiência de 2 anos em RPPS + certificação profissional.",
        IV: "Igual ao Nível III.",
      },
      artefato: { tipo: "lei", titulo: "Minuta de dispositivos sobre mandato e recondução" },
    },
    {
      id: "2.16", dim: "GC", nome: "Gestão de Pessoas",
      resumo: "Quadro de pessoal da UG conforme o porte, com percentuais por nível.",
      niveis: {
        I: "≥1 servidor efetivo com dedicação exclusiva (ainda que cedido pelo ente).",
        II: "Quadro próprio de pessoal com servidores efetivos (≥1) e demais comissionados/cedidos.",
        III: "+ ≥50% de servidores na estrutura (efetivos do quadro, cedidos ou comissionados; admite servidores do órgão vinculado em exercício na UG).",
        IV: "+ 1 servidor com dedicação exclusiva em investimentos e 1 atuário (ou contrato de assessoria atuarial/servidor com formação em atuária).",
      },
      artefato: { tipo: "documento", titulo: "Plano de quadro de pessoal da UG" },
    },

    // ===================== EDUCAÇÃO PREVIDENCIÁRIA =====================
    {
      id: "3.1", dim: "EP", nome: "Plano de Ação de Capacitação",
      resumo: "Capacitação de servidores, dirigentes e conselheiros, crescente por nível.",
      niveis: {
        I: "Formação básica em normas/conceitos previdenciários (RPPS/RPC) para novos servidores e atualização para os já capacitados; treinamento da área de benefícios (aposentadorias e pensão por morte).",
        II: "+ Treinamento da área de investimentos (sistema/mercado financeiro e fundos).",
        III: "+ Treinamento em gestão previdenciária (legislação, ativos, atuária, controles, riscos) e Programa de Educação Previdenciária sistematizado.",
        IV: "+ Preparação de servidores para a certificação profissional (art. 8º-B, II, Lei 9.717/1998).",
      },
      artefato: { tipo: "documento", titulo: "Plano de Ação de Capacitação" },
    },
    {
      id: "3.2", dim: "EP", nome: "Ações de Diálogo com os Segurados e a Sociedade",
      resumo: "Comunicação com segurados e sociedade, crescente por nível.",
      niveis: {
        I: "Cartilhas/informativos aos segurados (RPPS/RPC/benefícios) + ≥1 audiência pública anual (governança, investimentos, avaliação atuarial).",
        II: "Igual ao Nível I.",
        III: "+ Seminários sobre acesso a benefícios; ações preparatórias para a aposentadoria; conscientização sobre envelhecimento ativo.",
        IV: "+ Ações de educação previdenciária integradas com os Poderes; seminários de finanças pessoais.",
      },
      artefato: { tipo: "documento", titulo: "Programa de diálogo com segurados e sociedade" },
    },
  ],

  // Rol de transparência (ação 2.8) — para o checklist dedicado.
  transparencia: [
    { k: "a", t: "Regimentos internos e atas dos colegiados (Deliberativo, Fiscal, Comitê de Investimentos)" },
    { k: "b", t: "Certidões de tributos federais/Dívida Ativa da União e Regularidade do FGTS" },
    { k: "c", t: "CRP (se houver) e links ao Extrato Previdenciário e demonstrativos (art. 241, III-V)" },
    { k: "d", t: "Relatório de Governança Corporativa" },
    { k: "e", t: "Cronograma de ações de educação previdenciária" },
    { k: "f", t: "Cronograma das reuniões dos colegiados" },
    { k: "g", t: "Código de Ética" },
    { k: "h", t: "Demonstrações financeiras e contábeis (I-III: trimestral; IV: mensal)" },
    { k: "i", t: "Avaliação atuarial anual" },
    { k: "j", t: "Licitações e contratos administrativos ou declaração de inexistência" },
    { k: "k", t: "Relatório de avaliação do passivo judicial ou declaração (apenas III/IV)" },
    { k: "l", t: "Plano de Ação Anual (I/II) ou Planejamento Estratégico (III/IV)" },
    { k: "m", t: "Política de Investimentos" },
    { k: "n", t: "Relatórios de controle interno (I/II: semestral; III/IV: trimestral)" },
    { k: "o", t: "Relação de entidades credenciadas para receber investimentos" },
    { k: "p", t: "Relatórios mensais e anuais de investimentos" },
    { k: "q", t: "Acórdãos do TC sobre as contas anuais e Parecer Prévio" },
    { k: "r", t: "Relatório do RPC (I/II: anual; III/IV: semestral)" },
  ],

  // Evidências típicas que o auditor espera em cada ação (espelha EVIDENCIAS
  // em rubrica.py) — alimentam a aba Dossiê e os documentos gerados.
  evidencias_auditoria: {
    "1.1": ["Mapas/fluxogramas dos processos das áreas exigidas no nível", "Ato de aprovação com data e versão", "Servidores das áreas conhecem os processos (serão entrevistados)"],
    "1.2": ["Manuais/POPs aprovados e datados, com controle de versão", "Local de publicação interna acessível à equipe"],
    "1.3": ["Certificados profissionais válidos de dirigentes, conselheiros e Comitê", "Extrato previdenciário (Cadprev) com o critério regular"],
    "1.4": ["Relatórios de controle interno na periodicidade do nível", "Certificados de capacitação dos servidores", "Atas do Conselho Deliberativo recebendo os relatórios (III/IV)"],
    "1.5": ["PSI publicada no site (URL)", "Normativo aprovado", "Evidências de backup/contingência (II+)", "Ato do Comitê de Segurança da Informação (IV)"],
    "1.6": ["Recibos/relatórios do eSocial ou posição na Matriz de Risco do MPS", "Normativo e relatório do Censo Previdenciário", "Comprovantes da prova de vida anual"],
    "2.1": ["Relatórios de Governança publicados no site na periodicidade do nível", "Protocolo de ciência dos Conselhos Deliberativo e Fiscal"],
    "2.2": ["Plano de Ação/Planejamento Estratégico aprovado e publicado", "Atas de aprovação", "Registros de revisão anual (III/IV)"],
    "2.3": ["Relatório de Gestão Atuarial dos 3 últimos exercícios", "Estudo de aderência + ata de aprovação do Conselho (III)", "Plano de Trabalho Atuarial e comprovação de cumprimento (IV)"],
    "2.4": ["Código publicado no site", "Comprovantes de divulgação (protocolo, e-mail, site)", "Certificados de capacitação (III)", "Atos e relatório da Comissão de Ética (IV)"],
    "2.5": ["Laudos de exames admissionais", "Estrutura/contrato de perícia médica", "Registros das ações educativas", "Processos de revisão de aposentadoria por incapacidade", "LTCAT e PPP (III)"],
    "2.6": ["Política de Investimentos/DPIN publicada", "Relatórios mensais + pareceres do Comitê + aprovação do Conselho Fiscal", "Relatório anual consolidado", "Relatórios semestrais de diligências (II+)", "Estudo ALM (II/III)"],
    "2.7": ["Regimento interno aprovado pelo Conselho Deliberativo", "Atas das reuniões mensais", "Atos de designação dos membros com vínculo comprovado"],
    "2.8": ["URLs/prints do site com cada item do rol (a-r) na periodicidade exigida"],
    "2.9": ["Ato normativo de alçadas publicado no site", "Documentos de investimento com 2 assinaturas", "Relatórios de exceção com referendo do Conselho (IV)"],
    "2.10": ["Organograma/normativo formalizando a segregação", "Atos de designação distintos (concessão × pagamento; investimentos × adm-financeiro em III/IV)"],
    "2.11": ["Canal no site (URL)", "Ato de designação do Ouvidor (II+)", "Comprovação de vínculo efetivo (III)", "Certificação de Ouvidor e ato de procedimentos (IV)"],
    "2.12": ["Diplomas de nível superior", "Certidões de antecedentes (Estadual e Federal)", "Declaração LC 64/1990", "Comprovantes de experiência mínima de 2 anos"],
    "2.13": ["Lei/normativo de composição do Conselho Fiscal", "Atos de nomeação e certidões dos membros", "Atas das reuniões", "Plano de trabalho e pareceres (III+)", "Diplomas de todos (IV)"],
    "2.14": ["Lei/normativo de composição do Conselho Deliberativo", "Atos de nomeação e certidões dos membros", "Atas das reuniões", "Plano de trabalho e relatório de contas (III+)", "Diplomas de todos (IV)"],
    "2.15": ["Lei local disciplinando escolha, mandato e recondução", "Comprovante da prestação de contas anual ao Conselho (III+)"],
    "2.16": ["Lei/organograma do quadro de pessoal da UG", "Atos de lotação/dedicação exclusiva", "Contrato de assessoria atuarial ou cargo de atuário (IV)"],
    "3.1": ["Plano de capacitação aprovado", "Certificados e listas de presença dos treinamentos exigidos no nível"],
    "3.2": ["Cartilhas/informativos distribuídos", "Convocação, lista de presença e ata da audiência pública anual", "Registros de seminários e ações preparatórias (III+)"],
  },

  // Roteiro de implantação (item 2.3.1, alíneas a-j) — para a aba Roteiro.
  roteiro: [
    "Definir o nível de aderência adequado ao porte e estrutura do RPPS.",
    "Buscar conformidade legal (Lei 9.717/1998 e atos do MPS).",
    "Elaborar diagnóstico situacional (visão sistêmica, processos-chave).",
    "Assinar o Termo de Adesão (ente + UG) e enviar via Cadprev.",
    "Elaborar o Plano de Trabalho (documentação, etapas, prazos, responsáveis, cronograma).",
    "Implementar o Plano de Trabalho.",
    "Selecionar e contratar a entidade certificadora credenciada.",
    "Realizar a auditoria de certificação (presencial: 2 dias I/II, 3 dias III/IV).",
    "Obter a certificação (validade de 3 anos).",
    "Comunicar a certificação à SRPC via Cadprev (Termo de Concessão — Anexo 3).",
  ],
};
