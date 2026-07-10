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

# Evidências típicas que o auditor espera em cada ação (espelha
# `evidencias_auditoria` no dados.js).
EVIDENCIAS = {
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
