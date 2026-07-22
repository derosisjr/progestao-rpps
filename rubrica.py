# -*- coding: utf-8 -*-
"""Rubrica compartilhada do Pró-Gestão RPPS (Manual v4.1) — fonte única em Python.

Usada por `analisador.py` (avaliação) e `gerador.py` (redação dos documentos).
ESPELHA `dados.js` (o app em JS) — ao atualizar o Manual, atualizar os dois.
Verificar anualmente limiares e referências normativas (Portaria MTP 1.467/2022,
Resolução CMN 5.272/2025).
"""

VERSAO_MANUAL = "4.1"
MODELO = "claude-opus-4-8"

# Nº mínimo de ações por nível (regra geral, item 2.2.3).
LIMIARES = {1: 18, 2: 20, 3: 22, 4: 24}

# Regra de transição (item 2.2.3.1) por nota ISP "Gestão e Transparência".
TRANSICAO = {"A": {1: 15, 2: 17, 3: 19, 4: 23}, "B": {1: 16, 2: 18, 3: 20, 4: 23}}

# 13 ações essenciais — obrigatórias em todos os níveis.
ESSENCIAIS = ["1.1", "1.2", "1.3", "1.4", "1.6",
              "2.1", "2.2", "2.3", "2.6", "2.7", "2.8", "2.12", "3.2"]

ROMANO = {0: "—", 1: "I", 2: "II", 3: "III", 4: "IV"}


def dimensao(acao_id):
    return {"1": "Controles Internos", "2": "Governança Corporativa",
            "3": "Educação Previdenciária"}[acao_id.split(".")[0]]


# ── As 24 ações: (id, nome, essencial, {nível: requisito}) ───────────────────
ACOES = [
    ("1.1", "Mapeamento das Atividades das Áreas de Atuação", True, {
        "I": "Mapear 2 áreas: Benefícios (concessão/revisão de aposentadorias e pensões) e Arrecadação (arrecadação mensal, cobrança de débitos do ente e de servidores licenciados/cedidos).",
        "II": "Mapear 4 áreas: Benefícios (+ gestão da folha de benefícios), Arrecadação, Investimentos (política, credenciamento, alocação/desinvestimento) e Compensação Previdenciária (Comprev).",
        "III": "Mapear 6 áreas: as do Nível II + Atendimento (presencial, telefônico, ouvidoria) e Financeira (tesouraria, orçamento, contabilidade).",
        "IV": "Além das áreas anteriores, mapear no mínimo 2 processos relevantes de áreas distintas dentre Administrativa, Atuarial, Jurídica e TI."}),
    ("1.2", "Manualização das Atividades das Áreas de Atuação", True, {
        "I": "Manualizar (POP) 2 áreas: Benefícios e Arrecadação.",
        "II": "Manualizar 4 áreas: + Investimentos e Compensação Previdenciária.",
        "III": "Manualizar 6 áreas: + Atendimento e Financeira.",
        "IV": "Além das do Nível III, manualizar 2 processos de áreas distintas (Administrativa/Atuarial/Jurídica/TI)."}),
    ("1.3", "Certificação dos Dirigentes, Conselheiros e Comitê", True, {
        "I": "Regra uniforme: representante legal e maioria dos diretores; maioria dos titulares dos Conselhos Deliberativo e Fiscal; responsável pelas aplicações; e a totalidade dos titulares do Comitê de Investimentos com certificação profissional válida (art. 8º-B, II, Lei 9.717/1998). Atendido com regularidade do critério no extrato previdenciário.",
        "II": "Idem.", "III": "Idem.", "IV": "Idem."}),
    ("1.4", "Estrutura de Controle Interno", True, {
        "I": "Área comum de controle interno do ente atendendo o RPPS; relatório semestral de conformidade; 1 servidor da UG capacitado.",
        "II": "Idem, com 2 servidores capacitados.",
        "III": "Área específica na UG ou 1 servidor do controle interno do ente atuando no RPPS; relatório TRIMESTRAL; reporte ao Conselho Deliberativo em ata; agente de conformidade em 1 área de risco; 3 capacitados (controle interno, Comitê, Conselho Fiscal).",
        "IV": "Área específica na UG ou 2 servidores do controle interno do ente; demais requisitos do Nível III."}),
    ("1.5", "Política de Segurança da Informação", False, {
        "I": "PSI publicada na internet abrangendo servidores e prestadores, com responsabilidades.",
        "II": "+ Regras de uso de internet/e-mail/computadores e procedimentos de contingência (backups, controle de acesso físico/lógico), mapeados e manualizados.",
        "III": "+ Servidor/área de Gestão da Segurança da Informação (divulgação, conscientização, classificação da informação com temporalidade).",
        "IV": "+ Comitê de Segurança da Informação (revisão ≤4 anos), auditoria de acesso lógico e recuperação de desastres."}),
    ("1.6", "Gestão e Controle da Base de Dados Cadastrais", True, {
        "I": "Regra uniforme: (1) eSocial em dia (recibos/relatórios da folha ou Matriz de Risco do MPS — I/II 'Requer atenção' ou melhor; III/IV 'Com bom nível de envios'); (2) Censo Previdenciário ≥80% de ativos, inativos e pensionistas, ≤5 anos, normatizado (basta iniciado na auditoria); (3) Prova de Vida anual (dispensada no ano do censo), com bloqueio em caso de óbito.",
        "II": "Idem.", "III": "Idem.", "IV": "Idem."}),
    ("2.1", "Relatório de Governança Corporativa", True, {
        "I": "ANUAL, com: (a) segurados/receitas/despesas; (b) evolução atuarial; (c) gestão de investimentos; (d) atividades dos colegiados. Publicado no site, com ciência dos Conselhos.",
        "II": "ANUAL, itens a-d + (e) atividades institucionais.",
        "III": "SEMESTRAL, itens a-f (inclui canais de atendimento).",
        "IV": "TRIMESTRAL, itens a-f."}),
    ("2.2", "Planejamento", True, {
        "I": "Plano de Ação Anual com metas (mín. quantitativas) para gestão de ativos e passivos, ênfase em benefícios.",
        "II": "Plano de Ação Anual com metas para todas as grandes áreas (Anexo 7).",
        "III": "Planejamento Estratégico de 5 anos, publicado no site, revisão anual.",
        "IV": "Planejamento Estratégico de 5 anos vinculado ao orçamento e ao PPA, revisão anual."}),
    ("2.3", "Relatório de Gestão Atuarial", True, {
        "I": "Relatório com análise das avaliações atuariais dos 3 últimos exercícios (estimado x executado).",
        "II": "Idem.",
        "III": "+ Estudo técnico de aderência das hipóteses aprovado pelo Conselho Deliberativo (arts. 33 e 35 da Portaria MTP 1.467/2022).",
        "IV": "+ Plano de Trabalho Atuarial elaborado, aprovado e com cumprimento comprovado."}),
    ("2.4", "Código de Ética", False, {
        "I": "Código de Ética (do ente ou da UG) divulgado a servidores, segurados, colegiados e partes relacionadas.",
        "II": "Idem.",
        "III": "+ Código de Ética/Conduta próprio da UG e ações de capacitação sobre o conteúdo.",
        "IV": "+ Comissão de Ética constituída, com relatório de ocorrências e propostas de revisão."}),
    ("2.5", "Políticas de Saúde e Segurança do Servidor e Revisão de Aposentadoria por Incapacidade", False, {
        "I": "Exames admissionais; serviço de perícia médica; ações educativas; revisão das aposentadorias por incapacidade ≤4 anos.",
        "II": "Idem.",
        "III": "+ LTCAT; PPP atualizado; revisão ≤3 anos.",
        "IV": "+ Perícia oficial em saúde com equipe multiprofissional e interdisciplinar."}),
    ("2.6", "Política de Investimentos", True, {
        "I": "Relatórios MENSAIS de investimentos (posição, riscos, rentabilidades, limites CMN 5.272/2025) com parecer mensal do Comitê e aprovação do Conselho Fiscal (parecer ≤ trimestral); relatório anual consolidado; PI/DPIN publicada.",
        "II": "+ Cronograma mensal publicado; relatórios SEMESTRAIS de diligências (ratings, imóveis, investidas); ALM para RPPS com +R$50 mi.",
        "III": "+ ALM e diversificação para diagnóstico/proposta de realocação; relatório anual das estratégias de carteiras.",
        "IV": "+ Área específica de acompanhamento contínuo de riscos e performance (análise diária)."}),
    ("2.7", "Comitê de Investimentos", True, {
        "I": "Regimento interno aprovado pelo Conselho Deliberativo; reuniões mensais; mín. 3 membros com vínculo funcional. (Dispensável se enquadrado no art. 280 da Portaria MTP 1.467/2022.)",
        "II": "Idem (mín. 3 membros).",
        "III": "Mín. 5 membros com vínculo funcional.",
        "IV": "Mín. 5 membros, maioria servidores efetivos e segurados do RPPS."}),
    ("2.8", "Transparência", True, {
        "I": "Rol obrigatório publicado no site (itens a-r): regimentos/atas, certidões, CRP e links, Relatório de Governança, cronogramas, Código de Ética, demonstrações contábeis (I-III trimestral; IV mensal), avaliação atuarial, licitações/contratos, passivo judicial (III/IV), Plano/Planejamento, Política de Investimentos, relatórios de controle interno (I/II semestral; III/IV trimestral), credenciadas, relatórios de investimentos, acórdãos do TC, Relatório do RPC (I/II anual; III/IV semestral).",
        "II": "Idem.", "III": "Idem.", "IV": "Idem."}),
    ("2.9", "Definição de Limites de Alçadas", False, {
        "I": "≥2 responsáveis assinando em conjunto todos os atos de investimentos; publicado no site.",
        "II": "Idem.",
        "III": "≥2 responsáveis em atos de gestão de ativos/passivos e atividades administrativas com contratações/dispêndios, conforme ato normativo da UG.",
        "IV": "+ Relatórios dos casos que ultrapassaram a alçada máxima, com referendo do Conselho Deliberativo."}),
    ("2.10", "Segregação das Atividades", False, {
        "I": "Segregar habilitação/concessão de benefícios da implantação/manutenção/pagamento.",
        "II": "Idem.",
        "III": "+ Segregar investimentos das atividades administrativo-financeiras.",
        "IV": "Idem III."}),
    ("2.11", "Ouvidoria", False, {
        "I": "Canal 'fale conosco' no site do ente ou do RPPS.",
        "II": "+ 1 servidor exercendo a função de Ouvidor (ente ou UG).",
        "III": "+ Ouvidor servidor EFETIVO (ente ou UG).",
        "IV": "+ Ouvidor efetivo na UG, com certificação de Ouvidor e procedimentos em ato específico."}),
    ("2.12", "Diretoria Executiva", True, {
        "I": "Nível superior para todos; art. 8º-B da Lei 9.717/1998 (certidões de antecedentes Estadual/Federal, declaração LC 64/1990); experiência mín. 2 anos em áreas afins.",
        "II": "Idem.",
        "III": "+ Formação superior ou especialização compatível com a atribuição.",
        "IV": "+ Pelo menos 1 membro segurado do RPPS."}),
    ("2.13", "Conselho Fiscal", False, {
        "I": "Todos os membros atendendo art. 8º-B e LC 64/1990; ≥1 representante dos segurados.",
        "II": "Idem.",
        "III": "+ Composição paritária; maioria com nível superior; presidência de um dos Conselhos por representante dos segurados (voto de qualidade); plano de trabalho anual; parecer à prestação de contas.",
        "IV": "+ Todos com formação de nível superior."}),
    ("2.14", "Conselho Deliberativo", False, {
        "I": "Todos os membros atendendo art. 8º-B e LC 64/1990; ≥1 representante dos segurados.",
        "II": "Idem.",
        "III": "+ Composição paritária; maioria com nível superior; presidência por representante dos segurados; plano de trabalho anual; relatório de prestação de contas.",
        "IV": "+ Todos com formação de nível superior."}),
    ("2.15", "Mandato, Representação e Recondução", False, {
        "I": "Legislação local disciplina escolha, mandato e recondução da Diretoria e dos Conselhos (preferencialmente 4 anos).",
        "II": "Idem.",
        "III": "+ Prestação de contas anual (a mesma do TC) ao Conselho Deliberativo e: (a) mandato protegido dos diretores OU (b) experiência de 2 anos em RPPS + certificação profissional.",
        "IV": "Idem III."}),
    ("2.16", "Gestão de Pessoas", False, {
        "I": "≥1 servidor efetivo com dedicação exclusiva (ainda que cedido).",
        "II": "Quadro próprio com servidores efetivos (≥1) e demais comissionados/cedidos.",
        "III": "+ ≥50% de servidores na estrutura da UG.",
        "IV": "+ 1 servidor dedicado a investimentos e 1 atuário (ou contrato de assessoria atuarial/servidor com formação em atuária)."}),
    ("3.1", "Plano de Ação de Capacitação", False, {
        "I": "Formação básica em normas/conceitos previdenciários (RPPS/RPC) para novos servidores e atualização; treinamento da área de benefícios.",
        "II": "+ Treinamento da área de investimentos (sistema/mercado financeiro e fundos).",
        "III": "+ Treinamento em gestão previdenciária e Programa de Educação Previdenciária sistematizado.",
        "IV": "+ Preparação de servidores para a certificação profissional (art. 8º-B, II)."}),
    ("3.2", "Ações de Diálogo com os Segurados e a Sociedade", True, {
        "I": "Cartilhas/informativos aos segurados (RPPS/RPC/benefícios) + ≥1 audiência pública anual (governança, investimentos, avaliação atuarial).",
        "II": "Idem.",
        "III": "+ Seminários sobre acesso a benefícios; preparação para a aposentadoria; envelhecimento ativo.",
        "IV": "+ Ações integradas com os Poderes; seminários de finanças pessoais."}),
]

# Ações com regra uniforme (o texto do Nível I vale para todos).
UNIFORMES = {"1.3", "1.6", "2.8"}

# Tipo e título do documento-entregável de cada ação (espelha `artefato` no dados.js).
ARTEFATOS = {
    "1.1": ("processo", "Manual de Mapeamento de Processos (por área)"),
    "1.2": ("processo", "Manual/POP de padronização das atividades"),
    "1.3": ("controle", "Planilha de controle de certificação profissional (validade)"),
    "1.4": ("controle", "Relatório de Controle Interno (semestral/trimestral)"),
    "1.5": ("politica", "Política de Segurança da Informação (PSI)"),
    "1.6": ("controle", "Normativo de Censo/Prova de Vida + evidências eSocial"),
    "2.1": ("documento", "Relatório de Governança Corporativa"),
    "2.2": ("documento", "Plano de Ação Anual / Planejamento Estratégico"),
    "2.3": ("documento", "Relatório de Gestão Atuarial"),
    "2.4": ("documento", "Código de Ética / Conduta"),
    "2.5": ("politica", "Política de Saúde e Segurança do Servidor"),
    "2.6": ("politica", "Política de Investimentos (DPIN) + relatórios"),
    "2.7": ("lei", "Regimento Interno do Comitê de Investimentos"),
    "2.8": ("checklist", "Checklist de Transparência do site (itens a-r)"),
    "2.9": ("lei", "Ato normativo de Limites de Alçadas"),
    "2.10": ("documento", "Organograma / normativo de segregação de funções"),
    "2.11": ("documento", "Normativo/estrutura da Ouvidoria"),
    "2.12": ("controle", "Dossiê de requisitos dos dirigentes"),
    "2.13": ("lei", "Minuta de lei/normativo do Conselho Fiscal"),
    "2.14": ("lei", "Minuta de lei/normativo do Conselho Deliberativo"),
    "2.15": ("lei", "Minuta de dispositivos sobre mandato e recondução"),
    "2.16": ("documento", "Plano de quadro de pessoal da UG"),
    "3.1": ("documento", "Plano de Ação de Capacitação"),
    "3.2": ("documento", "Programa de diálogo com segurados e sociedade"),
}

# Esqueleto CONCRETO de cada documento oficial (espelha `artefato.esqueleto` no
# dados.js). É a estrutura real de seções/artigos do documento — o modelo deve
# INSTANCIAR o documento seguindo-a, não descrever requisitos. Regra dos 2
# espelhos: qualquer ajuste entra aqui E no dados.js juntos.
ESQUELETOS = {
    "1.1": (
        "Documento: MANUAL DE MAPEAMENTO DE PROCESSOS da Unidade Gestora.\n"
        "- Apresentação: objetivo do manual, abrangência, responsável pela manutenção, controle de versão (nº/data/aprovação).\n"
        "- Metodologia de mapeamento adotada (notação/fluxo textual, legenda).\n"
        "- PARA CADA ÁREA exigida no nível-alvo (Benefícios, Arrecadação, e conforme o nível: Investimentos, "
        "Compensação Previdenciária, Atendimento, Financeira, e processos de Administrativa/Atuarial/Jurídica/TI), "
        "uma FICHA DE PROCESSO completa com: objetivo do processo; donos e responsáveis; entradas/insumos; "
        "sequência de etapas numeradas (com responsável e sistema em cada etapa); pontos de decisão; saídas/produtos; "
        "base legal e normativa; controles e pontos críticos; indicadores de acompanhamento.\n"
        "- Fluxograma textual (passo a passo) de cada processo.\n"
        "- Ato de aprovação e cláusula de revisão periódica."),
    "1.2": (
        "Documento: MANUAL DE PROCEDIMENTOS (POP) das áreas de atuação.\n"
        "- Apresentação: finalidade, abrangência, glossário, controle de versão e guarda.\n"
        "- PARA CADA ÁREA exigida no nível-alvo, um POP com: objetivo; base normativa; responsáveis; "
        "recursos/sistemas; procedimento passo a passo (numerado, imperativo, com prazos); modelos de documentos/checklists "
        "usados; tratamento de exceções; registros gerados; indicadores.\n"
        "- Rotina de atualização (gatilhos de revisão) e ato de aprovação."),
    "1.3": (
        "Documento: PLANILHA/QUADRO DE CONTROLE DA CERTIFICAÇÃO PROFISSIONAL (art. 8º-B, II).\n"
        "- Cabeçalho: RPPS, responsável pelo controle, data-base.\n"
        "- Tabela por pessoa: Nome | Cargo/Colegiado | Exigência de certificação (S/N) | Certificação apresentada "
        "| Entidade certificadora | Data de emissão | Validade | Situação (vigente/a vencer/vencida) | Ação necessária.\n"
        "- Blocos por grupo: Representante legal e diretores; Conselho Deliberativo; Conselho Fiscal; "
        "Responsável pelas aplicações; Comitê de Investimentos (totalidade).\n"
        "- Rotina de monitoramento de validade e alerta de renovação; nota sobre reflexo no extrato previdenciário (CADPREV)."),
    "1.4": (
        "Documento: RELATÓRIO DE CONTROLE INTERNO (conformidade).\n"
        "- Identificação: período de referência, área/servidor responsável, base normativa.\n"
        "- Escopo e metodologia da avaliação.\n"
        "- Verificações por área de risco (benefícios, arrecadação, investimentos, contábil/financeira, cadastro): "
        "o que foi testado, achados, conformidades e não conformidades.\n"
        "- Recomendações e plano de providências (responsável e prazo).\n"
        "- Acompanhamento de recomendações de relatórios anteriores.\n"
        "- Conclusão e encaminhamento; registro de reporte ao Conselho Deliberativo (III/IV) e periodicidade "
        "(semestral I/II; trimestral III/IV)."),
    "1.5": (
        "Documento: POLÍTICA DE SEGURANÇA DA INFORMAÇÃO (PSI).\n"
        "- Finalidade e abrangência (servidores e prestadores).\n"
        "- Princípios e diretrizes; classificação e temporalidade da informação (III/IV).\n"
        "- Papéis e responsabilidades (gestor da informação, usuários, TI, Comitê de SI em IV).\n"
        "- Regras de uso de internet, e-mail e equipamentos (II+).\n"
        "- Controle de acesso físico e lógico; gestão de credenciais.\n"
        "- Backup, contingência e continuidade (II+); recuperação de desastres e auditoria de acesso (IV).\n"
        "- Conscientização e treinamento; tratamento de incidentes.\n"
        "- Vigência, revisão (≤4 anos em IV) e aprovação; publicação na internet."),
    "1.6": (
        "Documento: NORMATIVO DE GESTÃO DA BASE CADASTRAL (Censo e Prova de Vida) + relatório de evidências.\n"
        "- Objeto e base legal (eSocial, Censo Previdenciário, Prova de Vida).\n"
        "- eSocial: rotina de envio da folha, responsável, controle dos recibos, meta na Matriz de Risco do MPS.\n"
        "- Censo Previdenciário: público (ativos, inativos, pensionistas), periodicidade (≤5 anos), meta de cobertura "
        "(≥80%), procedimento de coleta e atualização, tratamento de divergências.\n"
        "- Prova de Vida: periodicidade anual (dispensa no ano do censo), canais, bloqueio por óbito/ausência.\n"
        "- Segurança e guarda dos dados; indicadores; vigência e aprovação."),
    "2.1": (
        "Documento: RELATÓRIO DE GOVERNANÇA CORPORATIVA.\n"
        "- Identificação do RPPS e do período; periodicidade conforme o nível (anual I/II; semestral III; trimestral IV).\n"
        "- (a) Segurados, receitas e despesas (números do período).\n"
        "- (b) Evolução atuarial (resultado, plano de custeio, provisões).\n"
        "- (c) Gestão de investimentos (carteira, rentabilidade x meta, riscos).\n"
        "- (d) Atividades dos colegiados (reuniões, deliberações relevantes).\n"
        "- (e) Atividades institucionais (II+).\n"
        "- (f) Canais de atendimento e ouvidoria (III+).\n"
        "- Conclusões e registro de ciência dos Conselhos Deliberativo e Fiscal; publicação no site."),
    "2.2": (
        "Documento: PLANO DE AÇÃO ANUAL / PLANEJAMENTO ESTRATÉGICO.\n"
        "- Identidade organizacional (missão, visão, valores) — no Planejamento Estratégico (III/IV).\n"
        "- Diagnóstico/contexto (SWOT sucinta).\n"
        "- Objetivos e metas por grande área (benefícios, arrecadação, investimentos, atuarial, governança), "
        "com metas quantitativas, indicadores, iniciativas, responsáveis e prazos — tabela de metas.\n"
        "- Horizonte de 5 anos e desdobramento anual; vinculação ao orçamento/PPA (IV).\n"
        "- Monitoramento, revisão anual e aprovação; publicação no site (III/IV)."),
    "2.3": (
        "Documento: RELATÓRIO DE GESTÃO ATUARIAL.\n"
        "- Identificação e base normativa (Portaria MTP 1.467/2022, arts. 33 e 35).\n"
        "- Síntese das avaliações atuariais dos 3 últimos exercícios: hipóteses, resultado (déficit/superávit), "
        "plano de custeio e de amortização — tabela estimado x executado.\n"
        "- Análise das divergências entre o projetado e o realizado (massa, remuneração, rotatividade, mortalidade).\n"
        "- Estudo de aderência das hipóteses e parecer do Conselho Deliberativo (III).\n"
        "- Plano de Trabalho Atuarial e comprovação de cumprimento (IV).\n"
        "- Conclusões, recomendações e encaminhamento."),
    "2.4": (
        "Documento: CÓDIGO DE ÉTICA E CONDUTA (minuta de ato normativo).\n"
        "- Ementa e preâmbulo (fundamento legal).\n"
        "- Cap. I — Abrangência, princípios e valores.\n"
        "- Cap. II — Deveres e condutas esperadas de dirigentes, servidores, conselheiros e partes relacionadas.\n"
        "- Cap. III — Vedações e conflito de interesses (recebimento de vantagens, uso de informação privilegiada).\n"
        "- Cap. IV — Comissão de Ética: composição, mandato, competências e funcionamento (III/IV).\n"
        "- Cap. V — Procedimento de apuração e penalidades; canal de denúncias.\n"
        "- Cap. VI — Divulgação, capacitação (III), revisão e disposições finais; vigência."),
    "2.5": (
        "Documento: POLÍTICA DE SAÚDE E SEGURANÇA DO SERVIDOR E REVISÃO DE APOSENTADORIAS POR INCAPACIDADE.\n"
        "- Finalidade, abrangência e base legal.\n"
        "- Exames admissionais e periódicos (fluxo e responsáveis).\n"
        "- Serviço de perícia médica (estrutura própria/contratada; perícia oficial multiprofissional em IV).\n"
        "- Ações educativas de saúde e prevenção.\n"
        "- Revisão das aposentadorias por incapacidade: periodicidade (≤4 anos I/II; ≤3 anos III), procedimento, "
        "efeitos e registro.\n"
        "- LTCAT e PPP (III); indicadores; vigência e aprovação."),
    "2.6": (
        "Documento: POLÍTICA DE INVESTIMENTOS (base do DPIN) — Resolução CMN 5.272/2025.\n"
        "- Introdução: objetivos, meta atuarial e horizonte; governança da gestão dos recursos.\n"
        "- Cenário macroeconômico e premissas.\n"
        "- Alocação estratégica por segmento (renda fixa, renda variável, exterior, imóveis, estruturados): "
        "limites mínimo, alvo e máximo por segmento e por tipo de ativo — tabela de alocação.\n"
        "- Metas de rentabilidade e benchmarks por segmento.\n"
        "- Metodologia de apreçamento e marcação (a mercado / na curva).\n"
        "- Gestão de riscos: tipos de risco, limites, VaR/stress, monitoramento.\n"
        "- Credenciamento e seleção de instituições e produtos (critérios e due diligence).\n"
        "- Vedações e conflitos de interesse; alçadas e assinaturas conjuntas.\n"
        "- Controle, transparência e prestação de contas (relatórios mensais, parecer do Comitê, aprovação do "
        "Conselho Fiscal; relatório anual); ALM (II+).\n"
        "- Disposições transitórias, vigência e aprovação. Anexo: campos do DPIN."),
    "2.7": (
        "Documento: REGIMENTO INTERNO DO COMITÊ DE INVESTIMENTOS (minuta).\n"
        "- Ementa e preâmbulo.\n"
        "- Da natureza, finalidade e vinculação do Comitê.\n"
        "- Da composição, requisitos dos membros (vínculo funcional, certificação) e mandato; nº mínimo por nível "
        "(3 em I/II; 5 em III/IV, com maioria de efetivos/segurados em IV).\n"
        "- Das competências e atribuições (parecer mensal, acompanhamento da PI e dos limites CMN).\n"
        "- Das reuniões: periodicidade mensal, convocação, quórum, pauta.\n"
        "- Das deliberações, pareceres e voto; impedimentos e conflito de interesses.\n"
        "- Das atas e do registro das decisões.\n"
        "- Das vedações; disposições finais; vigência e aprovação pelo Conselho Deliberativo."),
    "2.8": (
        "Documento: CHECKLIST DE TRANSPARÊNCIA DO SITE (rol a-r do art. 24 da Portaria MTP 1.467/2022).\n"
        "- Cabeçalho: RPPS, URL do portal de transparência, responsável, data-base.\n"
        "- Tabela item a item (a até r): Item | O que publicar | Periodicidade exigida | Publicado (S/N) | "
        "URL/local | Última atualização | Pendência/ação. Incluir TODOS os itens a-r do rol.\n"
        "- Observações sobre itens com periodicidade variável por nível (demonstrações contábeis, controle interno, "
        "Relatório do RPC, passivo judicial III/IV) e rotina de manutenção do portal."),
    "2.9": (
        "Documento: ATO NORMATIVO DE LIMITES DE ALÇADAS (minuta).\n"
        "- Ementa e fundamento.\n"
        "- Objeto: exigência de assinatura conjunta (≥2 responsáveis) nos atos abrangidos.\n"
        "- Atos de investimentos sujeitos a dupla assinatura (I/II).\n"
        "- Atos de gestão de ativos/passivos e atos administrativos com dispêndio (III): faixas de valor e alçada "
        "correspondente — tabela de alçadas.\n"
        "- Procedimento de exceção e relatório dos casos que ultrapassarem a alçada, com referendo do Conselho (IV).\n"
        "- Vigência, publicação e aprovação."),
    "2.10": (
        "Documento: NORMATIVO DE SEGREGAÇÃO DE FUNÇÕES + ORGANOGRAMA.\n"
        "- Objeto e princípio da segregação de funções.\n"
        "- Separação entre habilitação/concessão de benefícios e implantação/manutenção/pagamento (I/II).\n"
        "- Separação da gestão de investimentos das atividades administrativo-financeiras (III/IV).\n"
        "- Matriz de responsabilidades (quem faz o quê) e vedação de acúmulo incompatível.\n"
        "- Organograma da UG refletindo a segregação; atos de designação distintos.\n"
        "- Vigência e aprovação."),
    "2.11": (
        "Documento: NORMATIVO E ESTRUTURA DA OUVIDORIA.\n"
        "- Finalidade e princípios (transparência, resposta ao cidadão).\n"
        "- Canal de atendimento ('fale conosco') e formas de acesso (I).\n"
        "- Designação do Ouvidor: requisitos (servidor; efetivo em III; certificação em IV) e mandato.\n"
        "- Competências da Ouvidoria; fluxo de recebimento, tratamento e resposta das manifestações, com prazos.\n"
        "- Relatórios e indicadores; interação com a Comissão de Ética e o Controle Interno.\n"
        "- Procedimentos em ato específico (IV); vigência e aprovação."),
    "2.12": (
        "Documento: DOSSIÊ DE REQUISITOS DA DIRETORIA EXECUTIVA (modelo/checklist por dirigente).\n"
        "- Cabeçalho: RPPS, cargo, titular.\n"
        "- Ficha por dirigente: formação de nível superior (curso/instituição); certidões de antecedentes "
        "Estadual e Federal; declaração de não incidência nas vedações da LC 64/1990; comprovação de experiência "
        "mínima de 2 anos em áreas afins; certificação profissional quando exigida.\n"
        "- Requisitos adicionais por nível: especialização compatível (III); ao menos 1 membro segurado (IV).\n"
        "- Quadro-resumo de conformidade (requisito | atende S/N | documento comprobatório) e pendências."),
    "2.13": (
        "Documento: MINUTA DE LEI/NORMATIVO DO CONSELHO FISCAL.\n"
        "- Ementa e preâmbulo.\n"
        "- Da natureza e finalidade (fiscalização).\n"
        "- Da composição, representação dos segurados (≥1) e requisitos dos membros (art. 8º-B, LC 64/1990); "
        "paridade e maioria com nível superior (III); todos com nível superior (IV).\n"
        "- Do mandato, investidura, vacância e recondução.\n"
        "- Das competências (parecer à prestação de contas; plano de trabalho anual em III+).\n"
        "- Do funcionamento: reuniões, quórum, deliberações e atas; presidência por representante dos segurados "
        "com voto de qualidade (III).\n"
        "- Das vedações e impedimentos; disposições finais e vigência."),
    "2.14": (
        "Documento: MINUTA DE LEI/NORMATIVO DO CONSELHO DELIBERATIVO.\n"
        "- Ementa e preâmbulo.\n"
        "- Da natureza e finalidade (órgão máximo de deliberação e orientação superior).\n"
        "- Da composição, representação dos segurados (≥1) e requisitos dos membros (art. 8º-B, LC 64/1990); "
        "paridade e maioria com nível superior (III); todos com nível superior (IV).\n"
        "- Do mandato, investidura, vacância e recondução.\n"
        "- Das competências (aprovar políticas, planos, prestação de contas; relatório de prestação de contas em III+).\n"
        "- Do funcionamento: reuniões, quórum, deliberações e atas; presidência por representante dos segurados (III).\n"
        "- Das vedações e impedimentos; disposições finais e vigência."),
    "2.15": (
        "Documento: MINUTA DE DISPOSITIVOS LEGAIS SOBRE MANDATO, REPRESENTAÇÃO E RECONDUÇÃO.\n"
        "- Ementa e objeto (alteração/edição da lei do RPPS).\n"
        "- Do processo de escolha da Diretoria e dos Conselhos (forma de indicação/eleição).\n"
        "- Da duração do mandato (preferencialmente 4 anos) e das hipóteses de recondução.\n"
        "- Da representação dos segurados.\n"
        "- Da prestação de contas anual ao Conselho Deliberativo (III+) e da proteção do mandato dos diretores OU "
        "exigência de experiência de 2 anos + certificação (III+).\n"
        "- Da perda de mandato e substituição; vigência."),
    "2.16": (
        "Documento: PLANO DO QUADRO DE PESSOAL DA UNIDADE GESTORA.\n"
        "- Objetivo e base legal.\n"
        "- Estrutura organizacional da UG e cargos (efetivos, comissionados, cedidos).\n"
        "- Quadro de lotação por área com nº de servidores e regime; dedicação exclusiva (≥1 efetivo, I).\n"
        "- Metas de composição por nível: quadro próprio (II); ≥50% de servidores na estrutura (III); "
        "servidor dedicado a investimentos e atuário/assessoria atuarial (IV).\n"
        "- Plano de provimento/capacitação e cronograma; ato de aprovação."),
    "3.1": (
        "Documento: PLANO DE AÇÃO DE CAPACITAÇÃO.\n"
        "- Objetivos e público-alvo (servidores, dirigentes, conselheiros).\n"
        "- Diagnóstico de necessidades por área.\n"
        "- Programa de capacitação — tabela: tema | público | carga horária | modalidade | período | responsável. "
        "Incluir formação básica previdenciária e treinamento de benefícios (I); investimentos (II); gestão "
        "previdenciária e Programa de Educação Previdenciária sistematizado (III); preparação para certificação (IV).\n"
        "- Orçamento estimado; indicadores (nº de capacitados, horas); avaliação e evidências (certificados/listas).\n"
        "- Ato de aprovação e cronograma anual."),
    "3.2": (
        "Documento: PROGRAMA DE DIÁLOGO COM OS SEGURADOS E A SOCIEDADE.\n"
        "- Objetivos e diretrizes de educação previdenciária e transparência ativa.\n"
        "- Cartilhas/informativos aos segurados (temas RPPS/RPC/benefícios) — linha editorial e canais.\n"
        "- Audiência pública anual: temas obrigatórios (governança, investimentos, avaliação atuarial), convocação, "
        "registro (lista de presença e ata).\n"
        "- Seminários e ações (acesso a benefícios, preparação para aposentadoria, envelhecimento ativo em III; "
        "ações integradas com os Poderes e finanças pessoais em IV).\n"
        "- Cronograma anual, responsáveis, indicadores e evidências."),
}

# Evidências típicas que o auditor espera em cada ação (espelha
# `evidencias_auditoria` no dados.js).
EVIDENCIAS = {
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
}

# Palavras-chave (minúsculas, sem acento) para o coletor determinístico casar
# cada item do rol a-r em links/títulos/URLs do site do RPPS. Heurístico:
# "encontrado" = indício forte, mas sempre sujeito a conferência humana/IA.
TRANSPARENCIA_PALAVRAS = {
    "a": ["ata", "regimento interno", "conselho deliberativo", "conselho fiscal", "comite de investimento"],
    "b": ["certidao", "cnd", "fgts", "regularidade fiscal"],
    "c": ["crp", "certificado de regularidade previdenciaria", "extrato previdenciario", "cadprev"],
    "d": ["governanca"],
    "e": ["educacao previdenciaria", "capacitacao"],
    "f": ["cronograma", "calendario de reunioes", "agenda de reunioes"],
    "g": ["codigo de etica", "codigo de conduta"],
    "h": ["balancete", "demonstracoes contabeis", "demonstracoes financeiras", "balanco"],
    "i": ["avaliacao atuarial", "atuarial"],
    "j": ["licitacao", "licitacoes", "contratos", "compras"],
    "k": ["passivo judicial"],
    "l": ["plano de acao", "planejamento estrategico"],
    "m": ["politica de investimento", "dpin"],
    "n": ["controle interno"],
    "o": ["credenciamento", "credenciadas", "instituicoes financeiras"],
    "p": ["relatorio de investimento", "carteira de investimento", "investimentos"],
    "q": ["tribunal de contas", "acordao", "parecer previo", "prestacao de contas"],
    "r": ["previdencia complementar", "rpc"],
}

# Palavras-chave para decidir QUAIS PDFs do site valem download para análise
# (documentos-fonte das ações). Também minúsculas/sem acento.
DOCUMENTOS_PALAVRAS = [
    "politica de investimento", "dpin", "codigo de etica", "codigo de conduta",
    "regimento", "estatuto", "avaliacao atuarial", "atuarial", "ata",
    "relatorio de governanca", "governanca", "plano de acao", "planejamento estrategico",
    "controle interno", "politica de seguranca", "seguranca da informacao",
    "censo previdenciario", "prova de vida", "lei", "decreto", "portaria",
    "resolucao", "balancete", "demonstracoes", "prestacao de contas",
    "relatorio de investimento", "credenciamento", "ouvidoria", "capacitacao",
]

# Rol de transparência (ação 2.8) — item: descrição.
TRANSPARENCIA = [
    ("a", "Regimentos internos e atas dos colegiados (Deliberativo, Fiscal, Comitê de Investimentos)"),
    ("b", "Certidões de tributos federais/Dívida Ativa da União e Regularidade do FGTS"),
    ("c", "CRP (se houver) e links ao Extrato Previdenciário e demonstrativos (art. 241, III-V)"),
    ("d", "Relatório de Governança Corporativa"),
    ("e", "Cronograma de ações de educação previdenciária"),
    ("f", "Cronograma das reuniões dos colegiados"),
    ("g", "Código de Ética"),
    ("h", "Demonstrações financeiras e contábeis (I-III: trimestral; IV: mensal)"),
    ("i", "Avaliação atuarial anual"),
    ("j", "Licitações e contratos administrativos ou declaração de inexistência"),
    ("k", "Relatório de avaliação do passivo judicial ou declaração (apenas III/IV)"),
    ("l", "Plano de Ação Anual (I/II) ou Planejamento Estratégico (III/IV)"),
    ("m", "Política de Investimentos"),
    ("n", "Relatórios de controle interno (I/II: semestral; III/IV: trimestral)"),
    ("o", "Relação de entidades credenciadas para receber investimentos"),
    ("p", "Relatórios mensais e anuais de investimentos"),
    ("q", "Acórdãos do TC sobre as contas anuais e Parecer Prévio"),
    ("r", "Relatório do RPC (I/II: anual; III/IV: semestral)"),
]

# ── Limites da Resolução CMN 5.272/2025 por nível Pró-Gestão ─────────────────
# Limite GLOBAL da carteira em ativos de maior risco (renda variável,
# investimentos estruturados, fundos imobiliários etc.). Nível I mantém o
# limite-base; II/III/IV ampliam para 40/50/60%.
# Espelho: `cmn5272` em dados.js. ATENÇÃO: revisar anualmente.
CMN_5272 = {
    "descricao": "Limite global de alocação em ativos de maior risco "
                 "(renda variável, estruturados, fundos imobiliários)",
    "sem_certificacao": 0.30,
    "por_nivel": {1: 0.30, 2: 0.40, 3: 0.50, 4: 0.60},
}

# ── Agenda de conformidade recorrente (espelho de `obrigacoes` em dados.js) ──
# Obrigações que mantêm a certificação viva entre auditorias de supervisão.
# per = periodicidade por nível (ausente = não exigida naquele nível).
OBRIGACOES = [
    {"id": "invest-mensal", "nome": "Relatório mensal de investimentos publicado",
     "ref": "ação 2.6 · rol p", "per": {1: "mensal", 2: "mensal", 3: "mensal", 4: "mensal"}},
    {"id": "atas-comite", "nome": "Reunião do Comitê de Investimentos com ata publicada",
     "ref": "ação 2.7 · rol a", "per": {1: "mensal", 2: "mensal", 3: "mensal", 4: "mensal"}},
    {"id": "contabil", "nome": "Demonstrações financeiras e contábeis no site",
     "ref": "rol h", "per": {1: "trimestral", 2: "trimestral", 3: "trimestral", 4: "mensal"}},
    {"id": "controle-interno", "nome": "Relatório de Controle Interno emitido e publicado",
     "ref": "ação 1.4 · rol n", "per": {1: "semestral", 2: "semestral", 3: "trimestral", 4: "trimestral"}},
    {"id": "governanca", "nome": "Relatório de Governança Corporativa",
     "ref": "ação 2.1 · rol d", "per": {1: "anual", 2: "anual", 3: "semestral", 4: "trimestral"}},
    {"id": "rpc", "nome": "Relatório do Regime de Previdência Complementar",
     "ref": "rol r", "per": {1: "anual", 2: "anual", 3: "semestral", 4: "semestral"}},
    {"id": "certidoes", "nome": "Renovar certidões de regularidade (tributos federais, FGTS)",
     "ref": "rol b", "per": {1: "semestral", 2: "semestral", 3: "semestral", 4: "semestral"}},
    {"id": "passivo-judicial", "nome": "Relatório de avaliação do passivo judicial",
     "ref": "rol k (só III/IV)", "per": {3: "anual", 4: "anual"}},
    {"id": "dpin", "nome": "Política de Investimentos do exercício seguinte (DPIN no Cadprev)",
     "ref": "ação 2.6 · rol m", "per": {1: "anual", 2: "anual", 3: "anual", 4: "anual"}},
    {"id": "draa", "nome": "Avaliação atuarial anual (DRAA) publicada",
     "ref": "ação 2.3 · rol i", "per": {1: "anual", 2: "anual", 3: "anual", 4: "anual"}},
    {"id": "prova-vida", "nome": "Ciclo anual de prova de vida (aposentados e pensionistas)",
     "ref": "ação 1.6", "per": {1: "anual", 2: "anual", 3: "anual", 4: "anual"}},
    {"id": "audiencia", "nome": "Audiência pública anual (governança, investimentos, atuária)",
     "ref": "ação 3.2", "per": {1: "anual", 2: "anual", 3: "anual", 4: "anual"}},
    {"id": "cronogramas", "nome": "Publicar cronogramas do ano: educação previdenciária e reuniões dos colegiados",
     "ref": "rol e-f", "per": {1: "anual", 2: "anual", 3: "anual", 4: "anual"}},
    {"id": "plano-acao", "nome": "Plano de Ação do exercício / revisão do Planejamento Estratégico",
     "ref": "ação 2.2 · rol l", "per": {1: "anual", 2: "anual", 3: "anual", 4: "anual"}},
    {"id": "capacitacao", "nome": "Executar e registrar o Plano de Capacitação do exercício",
     "ref": "ação 3.1", "per": {1: "anual", 2: "anual", 3: "anual", 4: "anual"}},
]


# ── Documentos complementares por ação (além do artefato primário) ───────────
# Espelha `docsComp`/`docsPorAcao` em dados.js. Muitas ações exigem mais de um
# documento (ex.: as atas dos colegiados). Cada docId tem seu modelos/<docId>.md.
# DOCS_COMP: docId -> (tipo, titulo, esqueleto). DOCS_POR_ACAO: acao -> [docId...].
DOCS_COMP = {
    # Compartilhado
    "ato-aprovacao": ("lei", "Ato de aprovação e publicação do documento",
        "Ato (portaria/decreto/resolução) que aprova e determina a publicação de um documento institucional, com ementa, artigos de aprovação, vigência e assinatura da autoridade competente."),
    # Controles Internos
    "1.4-designacao": ("lei", "Ato de designação da estrutura de Controle Interno",
        "Ato que designa a área/servidor responsável pelo controle interno do RPPS, atribuições, reporte ao Conselho e vigência."),
    "1.4-plano": ("documento", "Plano Anual de Controle Interno (PACI)",
        "Plano anual: objetivos, áreas de risco priorizadas, cronograma de trabalhos, testes/amostragens, forma de reporte e indicadores."),
    "1.5-termo": ("documento", "Termo de Responsabilidade de Uso dos Recursos de TI",
        "Termo assinado por servidores/prestadores: regras de uso de internet/e-mail/sistemas, sigilo, LGPD e penalidades."),
    "1.5-contingencia": ("documento", "Plano de Contingência e Backup (PSI)",
        "Rotinas de backup, restauração, continuidade, controle de acesso físico/lógico e resposta a incidentes."),
    "1.6-edital": ("documento", "Edital/Comunicado de Recadastramento e Prova de Vida",
        "Convocação anual dos aposentados e pensionistas: período, canais, documentos, consequências da não realização, base legal."),
    # Governança
    "2.2-planej": ("documento", "Planejamento Estratégico do RPPS",
        "Missão, visão, valores, análise de cenário, objetivos estratégicos, metas plurianuais, indicadores e responsáveis."),
    "2.3-equacionamento": ("documento", "Política/Plano de Equacionamento do Déficit Atuarial",
        "Diagnóstico do resultado atuarial, alternativas de equacionamento (alíquota suplementar/aportes), cronograma e base normativa."),
    "2.4-comissao": ("lei", "Ato de instituição da Comissão de Ética",
        "Ato que cria a comissão, composição, mandato, competências, rito de apuração e vigência."),
    "2.4-termo": ("documento", "Termo de Ciência e Adesão ao Código de Ética",
        "Declaração individual de leitura e adesão ao Código de Ética/Conduta, com campos de identificação e assinatura."),
    "2.6-relatorio": ("documento", "Relatório de Investimentos e Aderência à Política",
        "Desempenho da carteira no período, aderência à DPIN e à Resolução CMN, enquadramento, riscos e recomendações ao Comitê/Conselho."),
    "2.6-ata-dpin": ("documento", "Ata de aprovação da Política de Investimentos (DPIN)",
        "Ata da reunião do Conselho Deliberativo que aprova a DPIN do exercício seguinte, com deliberações e assinaturas."),
    "2.7-ata": ("documento", "Ata de Reunião do Comitê de Investimentos",
        "Modelo de ata: cabeçalho, quórum, pauta (cenário, enquadramento, credenciamento, decisões de alocação), deliberações fundamentadas e assinaturas."),
    "2.7-nomeacao": ("lei", "Ato de nomeação dos membros do Comitê de Investimentos",
        "Ato que nomeia os membros, requisitos de certificação, mandato e vigência."),
    "2.10-raci": ("documento", "Matriz de Segregação de Funções (RACI)",
        "Matriz por processo crítico indicando responsável/aprovador/consultado/informado, evidenciando a segregação de funções."),
    "2.11-relatorio": ("documento", "Relatório de Ouvidoria",
        "Consolidação periódica das manifestações (tipo, prazo de resposta, providências), indicadores e recomendações."),
    "2.11-designacao": ("lei", "Ato de designação do Ouvidor",
        "Ato que designa o ouvidor, autonomia, atribuições, canais e vigência."),
    "2.12-declaracoes": ("documento", "Declarações dos Dirigentes (vedações e LC 64/1990)",
        "Modelos de declaração de inexistência de vedações e de inelegibilidade (LC 64/1990), com campos de identificação e assinatura."),
    "2.13-ata": ("documento", "Ata de Reunião do Conselho Fiscal",
        "Modelo de ata do Conselho Fiscal: quórum, pauta de fiscalização (contas, balancetes, aderência), pareceres e assinaturas."),
    "2.13-regimento": ("lei", "Regimento Interno do Conselho Fiscal",
        "Competências, composição, mandato, reuniões, quórum, deliberações e emissão de pareceres."),
    "2.14-ata": ("documento", "Ata de Reunião do Conselho Deliberativo",
        "Modelo de ata do Conselho Deliberativo: quórum, pauta (políticas, planos, prestação de contas), deliberações e assinaturas."),
    "2.14-regimento": ("lei", "Regimento Interno do Conselho Deliberativo",
        "Competências, composição, mandato, reuniões, quórum e processo decisório do Conselho Deliberativo."),
    "2.16-lei": ("lei", "Minuta de lei de criação/adequação do quadro de pessoal da UG",
        "Minuta que cria/adequa cargos efetivos e funções da Unidade Gestora, requisitos, atribuições e vigência."),
    # Educação Previdenciária
    "3.1-relatorio": ("documento", "Relatório de Execução da Capacitação",
        "Ações realizadas no período, participantes, carga horária, custos, avaliação de eficácia e evidências."),
    "3.1-levantamento": ("documento", "Levantamento de Necessidades de Capacitação (LNC)",
        "Diagnóstico de competências por área/servidor, lacunas priorizadas e insumo para o Plano de Capacitação."),
    "3.2-plano": ("documento", "Plano de Comunicação e Calendário de Eventos",
        "Público-alvo, canais, mensagens, calendário anual de eventos/audiências e responsáveis."),
    "3.2-relatorio": ("documento", "Relatório de Ações de Educação Previdenciária",
        "Eventos realizados, alcance, materiais, avaliação e evidências para a auditoria."),
}

DOCS_POR_ACAO = {
    "1.1": ["ato-aprovacao"],
    "1.2": ["ato-aprovacao"],
    "1.4": ["1.4-designacao", "1.4-plano"],
    "1.5": ["1.5-termo", "1.5-contingencia"],
    "1.6": ["1.6-edital"],
    "2.2": ["2.2-planej"],
    "2.3": ["2.3-equacionamento"],
    "2.4": ["2.4-comissao", "2.4-termo"],
    "2.6": ["2.6-relatorio", "2.6-ata-dpin"],
    "2.7": ["2.7-ata", "2.7-nomeacao"],
    "2.10": ["2.10-raci"],
    "2.11": ["2.11-relatorio", "2.11-designacao"],
    "2.12": ["2.12-declaracoes"],
    "2.13": ["2.13-ata", "2.13-regimento"],
    "2.14": ["2.14-ata", "2.14-regimento"],
    "2.16": ["2.16-lei"],
    "3.1": ["3.1-relatorio", "3.1-levantamento"],
    "3.2": ["3.2-plano", "3.2-relatorio"],
}
