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
      resumo: "Regras de escolha, mandato e recondução dos colegiados/diretoria. Depende de LEI do ente (prazo legislativo) — não conformidade típica em auditoria real; iniciar cedo.",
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
    "1.1": ["Mapas/fluxogramas dos processos das áreas exigidas no nível", "Ato de aprovação com data e versão", "Servidores das áreas conhecem os processos (serão entrevistados)", "Amostra de processos concluídos de cada tipo de benefício (concessão/revisão e pensão) separada para o auditor"],
    "1.2": ["Manuais/POPs aprovados e datados, com controle de versão", "Local de publicação interna acessível à equipe"],
    "1.3": ["Certificados profissionais válidos de dirigentes, conselheiros e Comitê", "Extrato previdenciário (Cadprev) com o critério regular"],
    "1.4": ["Relatórios de controle interno na periodicidade do nível", "Certificados de capacitação dos servidores", "Atas do Conselho Deliberativo recebendo os relatórios (III/IV)"],
    "1.5": ["PSI publicada no site (URL)", "Normativo aprovado", "Evidências de backup/contingência (II+)", "Ato do Comitê de Segurança da Informação (IV)", "Termos de ciência da PSI assinados por servidores e prestadores"],
    "1.6": ["Recibos/relatórios do eSocial ou posição na Matriz de Risco do MPS", "Normativo e relatório do Censo Previdenciário", "Comprovantes da prova de vida anual"],
    "2.1": ["Relatórios de Governança publicados no site na periodicidade do nível", "Protocolo de ciência dos Conselhos Deliberativo e Fiscal"],
    "2.2": ["Plano de Ação/Planejamento Estratégico aprovado e publicado", "Atas de aprovação", "Registros de revisão anual (III/IV)"],
    "2.3": ["Relatório de Gestão Atuarial dos 3 últimos exercícios", "Estudo de aderência + ata de aprovação do Conselho (III)", "Plano de Trabalho Atuarial e comprovação de cumprimento (IV)"],
    "2.4": ["Código publicado no site", "Comprovantes de divulgação (protocolo, e-mail, site)", "Certificados de capacitação (III)", "Atos e relatório da Comissão de Ética (IV)", "Registros de divulgação ativa (QR code/cartaz nos locais de atendimento, e-mail com registro de ciência)"],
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
    "3.1": ["Plano de capacitação aprovado", "Certificados e listas de presença dos treinamentos exigidos no nível", "Relatórios de participação em congressos e eventos técnicos do setor"],
    "3.2": ["Cartilhas/informativos distribuídos", "Convocação, lista de presença e ata da audiência pública anual", "Registros de seminários e ações preparatórias (III+)"],
  },

  // Esqueleto CONCRETO de cada documento oficial (espelha ESQUELETOS em
  // rubrica.py) — estrutura real de seções/artigos que o modelo deve
  // INSTANCIAR. Anexado a a.artefato.esqueleto pelo loop no fim do arquivo.
  // Regra dos 2 espelhos: ajuste entra aqui E em rubrica.py juntos.
  esqueletos: {
    "1.1": "Documento: MANUAL DE MAPEAMENTO DE PROCESSOS da Unidade Gestora.\n- Apresentação: objetivo do manual, abrangência, responsável pela manutenção, controle de versão (nº/data/aprovação).\n- Metodologia de mapeamento adotada (notação/fluxo textual, legenda).\n- PARA CADA ÁREA exigida no nível-alvo (Benefícios, Arrecadação, e conforme o nível: Investimentos, Compensação Previdenciária, Atendimento, Financeira, e processos de Administrativa/Atuarial/Jurídica/TI), uma FICHA DE PROCESSO completa com: objetivo do processo; donos e responsáveis; entradas/insumos; sequência de etapas numeradas (com responsável e sistema em cada etapa); pontos de decisão; saídas/produtos; base legal e normativa; controles e pontos críticos; indicadores de acompanhamento.\n- Fluxograma textual (passo a passo) de cada processo.\n- Ato de aprovação e cláusula de revisão periódica.",
    "1.2": "Documento: MANUAL DE PROCEDIMENTOS (POP) das áreas de atuação.\n- Apresentação: finalidade, abrangência, glossário, controle de versão e guarda.\n- PARA CADA ÁREA exigida no nível-alvo, um POP com: objetivo; base normativa; responsáveis; recursos/sistemas; procedimento passo a passo (numerado, imperativo, com prazos); modelos de documentos/checklists usados; tratamento de exceções; registros gerados; indicadores.\n- Rotina de atualização (gatilhos de revisão) e ato de aprovação.",
    "1.3": "Documento: PLANILHA/QUADRO DE CONTROLE DA CERTIFICAÇÃO PROFISSIONAL (art. 8º-B, II).\n- Cabeçalho: RPPS, responsável pelo controle, data-base.\n- Tabela por pessoa: Nome | Cargo/Colegiado | Exigência de certificação (S/N) | Certificação apresentada | Entidade certificadora | Data de emissão | Validade | Situação (vigente/a vencer/vencida) | Ação necessária.\n- Blocos por grupo: Representante legal e diretores; Conselho Deliberativo; Conselho Fiscal; Responsável pelas aplicações; Comitê de Investimentos (totalidade).\n- Rotina de monitoramento de validade e alerta de renovação; nota sobre reflexo no extrato previdenciário (CADPREV).",
    "1.4": "Documento: RELATÓRIO DE CONTROLE INTERNO (conformidade).\n- Identificação: período de referência, área/servidor responsável, base normativa.\n- Escopo e metodologia da avaliação.\n- Verificações por área de risco (benefícios, arrecadação, investimentos, contábil/financeira, cadastro): o que foi testado, achados, conformidades e não conformidades.\n- Recomendações e plano de providências (responsável e prazo).\n- Acompanhamento de recomendações de relatórios anteriores.\n- Conclusão e encaminhamento; registro de reporte ao Conselho Deliberativo (III/IV) e periodicidade (semestral I/II; trimestral III/IV).",
    "1.5": "Documento: POLÍTICA DE SEGURANÇA DA INFORMAÇÃO (PSI).\n- Finalidade e abrangência (servidores e prestadores).\n- Princípios e diretrizes; classificação e temporalidade da informação (III/IV).\n- Papéis e responsabilidades (gestor da informação, usuários, TI, Comitê de SI em IV).\n- Regras de uso de internet, e-mail e equipamentos (II+).\n- Controle de acesso físico e lógico; gestão de credenciais.\n- Backup, contingência e continuidade (II+); recuperação de desastres e auditoria de acesso (IV).\n- Conscientização e treinamento; tratamento de incidentes.\n- Vigência, revisão (≤4 anos em IV) e aprovação; publicação na internet.",
    "1.6": "Documento: NORMATIVO DE GESTÃO DA BASE CADASTRAL (Censo e Prova de Vida) + relatório de evidências.\n- Objeto e base legal (eSocial, Censo Previdenciário, Prova de Vida).\n- eSocial: rotina de envio da folha, responsável, controle dos recibos, meta na Matriz de Risco do MPS.\n- Censo Previdenciário: público (ativos, inativos, pensionistas), periodicidade (≤5 anos), meta de cobertura (≥80%), procedimento de coleta e atualização, tratamento de divergências.\n- Prova de Vida: periodicidade anual (dispensa no ano do censo), canais, bloqueio por óbito/ausência.\n- Segurança e guarda dos dados; indicadores; vigência e aprovação.",
    "2.1": "Documento: RELATÓRIO DE GOVERNANÇA CORPORATIVA.\n- Identificação do RPPS e do período; periodicidade conforme o nível (anual I/II; semestral III; trimestral IV).\n- (a) Segurados, receitas e despesas (números do período).\n- (b) Evolução atuarial (resultado, plano de custeio, provisões).\n- (c) Gestão de investimentos (carteira, rentabilidade x meta, riscos).\n- (d) Atividades dos colegiados (reuniões, deliberações relevantes).\n- (e) Atividades institucionais (II+).\n- (f) Canais de atendimento e ouvidoria (III+).\n- Conclusões e registro de ciência dos Conselhos Deliberativo e Fiscal; publicação no site.",
    "2.2": "Documento: PLANO DE AÇÃO ANUAL / PLANEJAMENTO ESTRATÉGICO.\n- Identidade organizacional (missão, visão, valores) — no Planejamento Estratégico (III/IV).\n- Diagnóstico/contexto (SWOT sucinta).\n- Objetivos e metas por grande área (benefícios, arrecadação, investimentos, atuarial, governança), com metas quantitativas, indicadores, iniciativas, responsáveis e prazos — tabela de metas.\n- Horizonte de 5 anos e desdobramento anual; vinculação ao orçamento/PPA (IV).\n- Monitoramento, revisão anual e aprovação; publicação no site (III/IV).",
    "2.3": "Documento: RELATÓRIO DE GESTÃO ATUARIAL.\n- Identificação e base normativa (Portaria MTP 1.467/2022, arts. 33 e 35).\n- Síntese das avaliações atuariais dos 3 últimos exercícios: hipóteses, resultado (déficit/superávit), plano de custeio e de amortização — tabela estimado x executado.\n- Análise das divergências entre o projetado e o realizado (massa, remuneração, rotatividade, mortalidade).\n- Estudo de aderência das hipóteses e parecer do Conselho Deliberativo (III).\n- Plano de Trabalho Atuarial e comprovação de cumprimento (IV).\n- Conclusões, recomendações e encaminhamento.",
    "2.4": "Documento: CÓDIGO DE ÉTICA E CONDUTA (minuta de ato normativo).\n- Ementa e preâmbulo (fundamento legal).\n- Cap. I — Abrangência, princípios e valores.\n- Cap. II — Deveres e condutas esperadas de dirigentes, servidores, conselheiros e partes relacionadas.\n- Cap. III — Vedações e conflito de interesses (recebimento de vantagens, uso de informação privilegiada).\n- Cap. IV — Comissão de Ética: composição, mandato, competências e funcionamento (III/IV).\n- Cap. V — Procedimento de apuração e penalidades; canal de denúncias.\n- Cap. VI — Divulgação, capacitação (III), revisão e disposições finais; vigência.",
    "2.5": "Documento: POLÍTICA DE SAÚDE E SEGURANÇA DO SERVIDOR E REVISÃO DE APOSENTADORIAS POR INCAPACIDADE.\n- Finalidade, abrangência e base legal.\n- Exames admissionais e periódicos (fluxo e responsáveis).\n- Serviço de perícia médica (estrutura própria/contratada; perícia oficial multiprofissional em IV).\n- Ações educativas de saúde e prevenção.\n- Revisão das aposentadorias por incapacidade: periodicidade (≤4 anos I/II; ≤3 anos III), procedimento, efeitos e registro.\n- LTCAT e PPP (III); indicadores; vigência e aprovação.",
    "2.6": "Documento: POLÍTICA DE INVESTIMENTOS (base do DPIN) — Resolução CMN 5.272/2025.\n- Introdução: objetivos, meta atuarial e horizonte; governança da gestão dos recursos.\n- Cenário macroeconômico e premissas.\n- Alocação estratégica por segmento (renda fixa, renda variável, exterior, imóveis, estruturados): limites mínimo, alvo e máximo por segmento e por tipo de ativo — tabela de alocação.\n- Metas de rentabilidade e benchmarks por segmento.\n- Metodologia de apreçamento e marcação (a mercado / na curva).\n- Gestão de riscos: tipos de risco, limites, VaR/stress, monitoramento.\n- Credenciamento e seleção de instituições e produtos (critérios e due diligence).\n- Vedações e conflitos de interesse; alçadas e assinaturas conjuntas.\n- Controle, transparência e prestação de contas (relatórios mensais, parecer do Comitê, aprovação do Conselho Fiscal; relatório anual); ALM (II+).\n- Disposições transitórias, vigência e aprovação. Anexo: campos do DPIN.",
    "2.7": "Documento: REGIMENTO INTERNO DO COMITÊ DE INVESTIMENTOS (minuta).\n- Ementa e preâmbulo.\n- Da natureza, finalidade e vinculação do Comitê.\n- Da composição, requisitos dos membros (vínculo funcional, certificação) e mandato; nº mínimo por nível (3 em I/II; 5 em III/IV, com maioria de efetivos/segurados em IV).\n- Das competências e atribuições (parecer mensal, acompanhamento da PI e dos limites CMN).\n- Das reuniões: periodicidade mensal, convocação, quórum, pauta.\n- Das deliberações, pareceres e voto; impedimentos e conflito de interesses.\n- Das atas e do registro das decisões.\n- Das vedações; disposições finais; vigência e aprovação pelo Conselho Deliberativo.",
    "2.8": "Documento: CHECKLIST DE TRANSPARÊNCIA DO SITE (rol a-r do art. 24 da Portaria MTP 1.467/2022).\n- Cabeçalho: RPPS, URL do portal de transparência, responsável, data-base.\n- Tabela item a item (a até r): Item | O que publicar | Periodicidade exigida | Publicado (S/N) | URL/local | Última atualização | Pendência/ação. Incluir TODOS os itens a-r do rol.\n- Observações sobre itens com periodicidade variável por nível (demonstrações contábeis, controle interno, Relatório do RPC, passivo judicial III/IV) e rotina de manutenção do portal.",
    "2.9": "Documento: ATO NORMATIVO DE LIMITES DE ALÇADAS (minuta).\n- Ementa e fundamento.\n- Objeto: exigência de assinatura conjunta (≥2 responsáveis) nos atos abrangidos.\n- Atos de investimentos sujeitos a dupla assinatura (I/II).\n- Atos de gestão de ativos/passivos e atos administrativos com dispêndio (III): faixas de valor e alçada correspondente — tabela de alçadas.\n- Procedimento de exceção e relatório dos casos que ultrapassarem a alçada, com referendo do Conselho (IV).\n- Vigência, publicação e aprovação.",
    "2.10": "Documento: NORMATIVO DE SEGREGAÇÃO DE FUNÇÕES + ORGANOGRAMA.\n- Objeto e princípio da segregação de funções.\n- Separação entre habilitação/concessão de benefícios e implantação/manutenção/pagamento (I/II).\n- Separação da gestão de investimentos das atividades administrativo-financeiras (III/IV).\n- Matriz de responsabilidades (quem faz o quê) e vedação de acúmulo incompatível.\n- Organograma da UG refletindo a segregação; atos de designação distintos.\n- Vigência e aprovação.",
    "2.11": "Documento: NORMATIVO E ESTRUTURA DA OUVIDORIA.\n- Finalidade e princípios (transparência, resposta ao cidadão).\n- Canal de atendimento ('fale conosco') e formas de acesso (I).\n- Designação do Ouvidor: requisitos (servidor; efetivo em III; certificação em IV) e mandato.\n- Competências da Ouvidoria; fluxo de recebimento, tratamento e resposta das manifestações, com prazos.\n- Relatórios e indicadores; interação com a Comissão de Ética e o Controle Interno.\n- Procedimentos em ato específico (IV); vigência e aprovação.",
    "2.12": "Documento: DOSSIÊ DE REQUISITOS DA DIRETORIA EXECUTIVA (modelo/checklist por dirigente).\n- Cabeçalho: RPPS, cargo, titular.\n- Ficha por dirigente: formação de nível superior (curso/instituição); certidões de antecedentes Estadual e Federal; declaração de não incidência nas vedações da LC 64/1990; comprovação de experiência mínima de 2 anos em áreas afins; certificação profissional quando exigida.\n- Requisitos adicionais por nível: especialização compatível (III); ao menos 1 membro segurado (IV).\n- Quadro-resumo de conformidade (requisito | atende S/N | documento comprobatório) e pendências.",
    "2.13": "Documento: MINUTA DE LEI/NORMATIVO DO CONSELHO FISCAL.\n- Ementa e preâmbulo.\n- Da natureza e finalidade (fiscalização).\n- Da composição, representação dos segurados (≥1) e requisitos dos membros (art. 8º-B, LC 64/1990); paridade e maioria com nível superior (III); todos com nível superior (IV).\n- Do mandato, investidura, vacância e recondução.\n- Das competências (parecer à prestação de contas; plano de trabalho anual em III+).\n- Do funcionamento: reuniões, quórum, deliberações e atas; presidência por representante dos segurados com voto de qualidade (III).\n- Das vedações e impedimentos; disposições finais e vigência.",
    "2.14": "Documento: MINUTA DE LEI/NORMATIVO DO CONSELHO DELIBERATIVO.\n- Ementa e preâmbulo.\n- Da natureza e finalidade (órgão máximo de deliberação e orientação superior).\n- Da composição, representação dos segurados (≥1) e requisitos dos membros (art. 8º-B, LC 64/1990); paridade e maioria com nível superior (III); todos com nível superior (IV).\n- Do mandato, investidura, vacância e recondução.\n- Das competências (aprovar políticas, planos, prestação de contas; relatório de prestação de contas em III+).\n- Do funcionamento: reuniões, quórum, deliberações e atas; presidência por representante dos segurados (III).\n- Das vedações e impedimentos; disposições finais e vigência.",
    "2.15": "Documento: MINUTA DE DISPOSITIVOS LEGAIS SOBRE MANDATO, REPRESENTAÇÃO E RECONDUÇÃO.\n- Ementa e objeto (alteração/edição da lei do RPPS).\n- Do processo de escolha da Diretoria e dos Conselhos (forma de indicação/eleição).\n- Da duração do mandato (preferencialmente 4 anos) e das hipóteses de recondução.\n- Da representação dos segurados.\n- Da prestação de contas anual ao Conselho Deliberativo (III+) e da proteção do mandato dos diretores OU exigência de experiência de 2 anos + certificação (III+).\n- Da perda de mandato e substituição; vigência.",
    "2.16": "Documento: PLANO DO QUADRO DE PESSOAL DA UNIDADE GESTORA.\n- Objetivo e base legal.\n- Estrutura organizacional da UG e cargos (efetivos, comissionados, cedidos).\n- Quadro de lotação por área com nº de servidores e regime; dedicação exclusiva (≥1 efetivo, I).\n- Metas de composição por nível: quadro próprio (II); ≥50% de servidores na estrutura (III); servidor dedicado a investimentos e atuário/assessoria atuarial (IV).\n- Plano de provimento/capacitação e cronograma; ato de aprovação.",
    "3.1": "Documento: PLANO DE AÇÃO DE CAPACITAÇÃO.\n- Objetivos e público-alvo (servidores, dirigentes, conselheiros).\n- Diagnóstico de necessidades por área.\n- Programa de capacitação — tabela: tema | público | carga horária | modalidade | período | responsável. Incluir formação básica previdenciária e treinamento de benefícios (I); investimentos (II); gestão previdenciária e Programa de Educação Previdenciária sistematizado (III); preparação para certificação (IV).\n- Orçamento estimado; indicadores (nº de capacitados, horas); avaliação e evidências (certificados/listas).\n- Ato de aprovação e cronograma anual.",
    "3.2": "Documento: PROGRAMA DE DIÁLOGO COM OS SEGURADOS E A SOCIEDADE.\n- Objetivos e diretrizes de educação previdenciária e transparência ativa.\n- Cartilhas/informativos aos segurados (temas RPPS/RPC/benefícios) — linha editorial e canais.\n- Audiência pública anual: temas obrigatórios (governança, investimentos, avaliação atuarial), convocação, registro (lista de presença e ata).\n- Seminários e ações (acesso a benefícios, preparação para aposentadoria, envelhecimento ativo em III; ações integradas com os Poderes e finanças pessoais em IV).\n- Cronograma anual, responsáveis, indicadores e evidências.",
  },

  // ── Limites da Resolução CMN 5.272/2025 por nível Pró-Gestão ────────────────
  // Limite GLOBAL da carteira em ativos de maior risco (renda variável,
  // investimentos estruturados, fundos imobiliários etc.). O Nível I mantém o
  // limite-base; os Níveis II/III/IV ampliam para 40/50/60%.
  // Espelho: CMN_5272 em rubrica.py. ATENÇÃO: revisar anualmente.
  cmn5272: {
    descricao: "Limite global de alocação em ativos de maior risco (renda variável, estruturados, fundos imobiliários)",
    semCertificacao: 0.30,
    porNivel: { 1: 0.30, 2: 0.40, 3: 0.50, 4: 0.60 },
  },

  // ── Agenda de conformidade recorrente (aba Agenda) ─────────────────────────
  // Obrigações que mantêm a certificação viva entre auditorias de supervisão.
  // `per` = periodicidade por nível (ausente = não exigida naquele nível).
  // Derivado do rol de transparência (art. 24, Portaria MTP 1.467/2022) e das
  // periodicidades do Manual v4.1. Espelho: OBRIGACOES em rubrica.py.
  obrigacoes: [
    { id: "invest-mensal", nome: "Relatório mensal de investimentos publicado", ref: "ação 2.6 · rol p", per: { 1: "mensal", 2: "mensal", 3: "mensal", 4: "mensal" } },
    { id: "atas-comite", nome: "Reunião do Comitê de Investimentos com ata publicada", ref: "ação 2.7 · rol a", per: { 1: "mensal", 2: "mensal", 3: "mensal", 4: "mensal" } },
    { id: "contabil", nome: "Demonstrações financeiras e contábeis no site", ref: "rol h", per: { 1: "trimestral", 2: "trimestral", 3: "trimestral", 4: "mensal" } },
    { id: "controle-interno", nome: "Relatório de Controle Interno emitido e publicado", ref: "ação 1.4 · rol n", per: { 1: "semestral", 2: "semestral", 3: "trimestral", 4: "trimestral" } },
    { id: "governanca", nome: "Relatório de Governança Corporativa", ref: "ação 2.1 · rol d", per: { 1: "anual", 2: "anual", 3: "semestral", 4: "trimestral" } },
    { id: "rpc", nome: "Relatório do Regime de Previdência Complementar", ref: "rol r", per: { 1: "anual", 2: "anual", 3: "semestral", 4: "semestral" } },
    { id: "certidoes", nome: "Renovar certidões de regularidade (tributos federais, FGTS)", ref: "rol b", per: { 1: "semestral", 2: "semestral", 3: "semestral", 4: "semestral" } },
    { id: "passivo-judicial", nome: "Relatório de avaliação do passivo judicial", ref: "rol k (só III/IV)", per: { 3: "anual", 4: "anual" } },
    { id: "dpin", nome: "Política de Investimentos do exercício seguinte (DPIN no Cadprev)", ref: "ação 2.6 · rol m", per: { 1: "anual", 2: "anual", 3: "anual", 4: "anual" } },
    { id: "draa", nome: "Avaliação atuarial anual (DRAA) publicada", ref: "ação 2.3 · rol i", per: { 1: "anual", 2: "anual", 3: "anual", 4: "anual" } },
    { id: "prova-vida", nome: "Ciclo anual de prova de vida (aposentados e pensionistas)", ref: "ação 1.6", per: { 1: "anual", 2: "anual", 3: "anual", 4: "anual" } },
    { id: "audiencia", nome: "Audiência pública anual (governança, investimentos, atuária)", ref: "ação 3.2", per: { 1: "anual", 2: "anual", 3: "anual", 4: "anual" } },
    { id: "cronogramas", nome: "Publicar cronogramas do ano: educação previdenciária e reuniões dos colegiados", ref: "rol e-f", per: { 1: "anual", 2: "anual", 3: "anual", 4: "anual" } },
    { id: "plano-acao", nome: "Plano de Ação do exercício / revisão do Planejamento Estratégico", ref: "ação 2.2 · rol l", per: { 1: "anual", 2: "anual", 3: "anual", 4: "anual" } },
    { id: "capacitacao", nome: "Executar e registrar o Plano de Capacitação do exercício", ref: "ação 3.1", per: { 1: "anual", 2: "anual", 3: "anual", 4: "anual" } },
  ],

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
  // Documentos complementares por acao (espelha DOCS_COMP/DOCS_POR_ACAO em rubrica.py).
  docsComp:   {
    "ato-aprovacao": {
      "tipo": "lei",
      "titulo": "Ato de aprovação e publicação do documento"
    },
    "1.4-designacao": {
      "tipo": "lei",
      "titulo": "Ato de designação da estrutura de Controle Interno"
    },
    "1.4-plano": {
      "tipo": "documento",
      "titulo": "Plano Anual de Controle Interno (PACI)"
    },
    "1.5-termo": {
      "tipo": "documento",
      "titulo": "Termo de Responsabilidade de Uso dos Recursos de TI"
    },
    "1.5-contingencia": {
      "tipo": "documento",
      "titulo": "Plano de Contingência e Backup (PSI)"
    },
    "1.6-edital": {
      "tipo": "documento",
      "titulo": "Edital/Comunicado de Recadastramento e Prova de Vida"
    },
    "2.2-planej": {
      "tipo": "documento",
      "titulo": "Planejamento Estratégico do RPPS"
    },
    "2.3-equacionamento": {
      "tipo": "documento",
      "titulo": "Política/Plano de Equacionamento do Déficit Atuarial"
    },
    "2.4-comissao": {
      "tipo": "lei",
      "titulo": "Ato de instituição da Comissão de Ética"
    },
    "2.4-termo": {
      "tipo": "documento",
      "titulo": "Termo de Ciência e Adesão ao Código de Ética"
    },
    "2.6-relatorio": {
      "tipo": "documento",
      "titulo": "Relatório de Investimentos e Aderência à Política"
    },
    "2.6-ata-dpin": {
      "tipo": "documento",
      "titulo": "Ata de aprovação da Política de Investimentos (DPIN)"
    },
    "2.7-ata": {
      "tipo": "documento",
      "titulo": "Ata de Reunião do Comitê de Investimentos"
    },
    "2.7-nomeacao": {
      "tipo": "lei",
      "titulo": "Ato de nomeação dos membros do Comitê de Investimentos"
    },
    "2.10-raci": {
      "tipo": "documento",
      "titulo": "Matriz de Segregação de Funções (RACI)"
    },
    "2.11-relatorio": {
      "tipo": "documento",
      "titulo": "Relatório de Ouvidoria"
    },
    "2.11-designacao": {
      "tipo": "lei",
      "titulo": "Ato de designação do Ouvidor"
    },
    "2.12-declaracoes": {
      "tipo": "documento",
      "titulo": "Declarações dos Dirigentes (vedações e LC 64/1990)"
    },
    "2.13-ata": {
      "tipo": "documento",
      "titulo": "Ata de Reunião do Conselho Fiscal"
    },
    "2.13-regimento": {
      "tipo": "lei",
      "titulo": "Regimento Interno do Conselho Fiscal"
    },
    "2.14-ata": {
      "tipo": "documento",
      "titulo": "Ata de Reunião do Conselho Deliberativo"
    },
    "2.14-regimento": {
      "tipo": "lei",
      "titulo": "Regimento Interno do Conselho Deliberativo"
    },
    "2.16-lei": {
      "tipo": "lei",
      "titulo": "Minuta de lei de criação/adequação do quadro de pessoal da UG"
    },
    "3.1-relatorio": {
      "tipo": "documento",
      "titulo": "Relatório de Execução da Capacitação"
    },
    "3.1-levantamento": {
      "tipo": "documento",
      "titulo": "Levantamento de Necessidades de Capacitação (LNC)"
    },
    "3.2-plano": {
      "tipo": "documento",
      "titulo": "Plano de Comunicação e Calendário de Eventos"
    },
    "3.2-relatorio": {
      "tipo": "documento",
      "titulo": "Relatório de Ações de Educação Previdenciária"
    }
  },
  docsPorAcao: {"1.1": ["ato-aprovacao"], "1.2": ["ato-aprovacao"], "1.4": ["1.4-designacao", "1.4-plano"], "1.5": ["1.5-termo", "1.5-contingencia"], "1.6": ["1.6-edital"], "2.2": ["2.2-planej"], "2.3": ["2.3-equacionamento"], "2.4": ["2.4-comissao", "2.4-termo"], "2.6": ["2.6-relatorio", "2.6-ata-dpin"], "2.7": ["2.7-ata", "2.7-nomeacao"], "2.10": ["2.10-raci"], "2.11": ["2.11-relatorio", "2.11-designacao"], "2.12": ["2.12-declaracoes"], "2.13": ["2.13-ata", "2.13-regimento"], "2.14": ["2.14-ata", "2.14-regimento"], "2.16": ["2.16-lei"], "3.1": ["3.1-relatorio", "3.1-levantamento"], "3.2": ["3.2-plano", "3.2-relatorio"]},
};

// Anexa o esqueleto concreto do documento a cada ação (a.artefato.esqueleto),
// mantendo a fonte única no mapa `esqueletos` acima (espelho de rubrica.py).
window.PROGESTAO.acoes.forEach(function (a) {
  if (a.artefato) a.artefato.esqueleto = window.PROGESTAO.esqueletos[a.id] || "";
});
