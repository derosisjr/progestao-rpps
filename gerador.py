#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Gerador Pró-Gestão RPPS — redige o KIT DE CERTIFICAÇÃO completo em Word (.docx).

Para cada ação pendente no nível-alvo, chama a Claude API e produz a MINUTA
COMPLETA do documento exigido (política, POP, minuta de lei, relatório...),
já contextualizada com o perfil do RPPS e com as lacunas apontadas pelo
analisador. Também gera o Dossiê de Evidências e o Plano de Trabalho.

Uso:
  python gerador.py --analise analise.json --alvo 1                 # kit completo p/ Nível I
  python gerador.py --diagnostico diagnostico.json --alvo 2         # a partir do export do app
  python gerador.py --analise analise.json --alvo 1 --acao 2.6      # só uma ação
  python gerador.py --analise analise.json --alvo 1 --dry-run       # lista sem chamar a API
  python gerador.py --teste-docx                                    # autoteste do conversor Word

Requer ANTHROPIC_API_KEY. Dependências: anthropic, python-docx (requirements.txt).
Custo: 1 chamada Opus por documento — use --acao/--dry-run para controlar.

TODA MINUTA EXIGE REVISÃO HUMANA (inclusive jurídica) antes de aprovação.
"""
import argparse
import json
import os
import re
import sys
import unicodedata
from pathlib import Path

from rubrica import (ACOES, ARTEFATOS, DOCS_COMP, DOCS_POR_ACAO, ESQUELETOS,
                     ESSENCIAIS, EVIDENCIAS, MODELO, ROMANO, TRANSPARENCIA,
                     UNIFORMES, VERSAO_MANUAL, dimensao)

BANNER = ("MINUTA GERADA POR IA — documento-base para adaptação. Revisar integralmente "
          "(inclusive juridicamente) e aprovar pelas instâncias competentes antes de qualquer uso oficial.")


# ── Conversor Markdown → .docx (subconjunto que os prompts emitem) ───────────
def _runs(par, texto, docx):
    """Aplica **negrito** e destaca [PREENCHER: ...] em vermelho."""
    from docx.shared import RGBColor
    partes = re.split(r"(\*\*.+?\*\*|\[PREENCHER[^\]]*\])", texto)
    for p in partes:
        if not p:
            continue
        if p.startswith("**") and p.endswith("**"):
            r = par.add_run(p[2:-2]); r.bold = True
        elif p.startswith("[PREENCHER"):
            r = par.add_run(p); r.bold = True
            r.font.color.rgb = RGBColor(0xC0, 0x00, 0x00)
        else:
            par.add_run(p)


def md_para_docx(md, caminho, titulo=None, autor=None):
    """Converte Markdown (headings, listas, tabelas, negrito, citação) em .docx."""
    try:
        import docx
        from docx.shared import Pt, RGBColor
    except ImportError:
        print("Instale a dependência: pip install python-docx", file=sys.stderr)
        raise SystemExit(1)

    doc = docx.Document()
    est = doc.styles["Normal"]
    est.font.name = "Calibri"; est.font.size = Pt(11)

    # Banner de revisão em todo documento
    b = doc.add_paragraph()
    rb = b.add_run("⚠ " + BANNER)
    rb.bold = True; rb.font.size = Pt(9); rb.font.color.rgb = RGBColor(0xB5, 0x49, 0x0A)
    if autor:  # identidade da assessoria nos entregáveis
        pa = doc.add_paragraph()
        ra = pa.add_run(autor)
        ra.font.size = Pt(9); ra.font.color.rgb = RGBColor(0x5D, 0x66, 0x75)
    if titulo:
        doc.add_heading(titulo, level=0)

    linhas = md.split("\n")
    i, tabela = 0, []

    def descarrega_tabela():
        nonlocal tabela
        if not tabela:
            return
        linhas_t = [l for l in tabela if not re.match(r"^\s*\|[\s:\-|]+\|\s*$", l)]
        celulas = [[c.strip() for c in l.strip().strip("|").split("|")] for l in linhas_t]
        if celulas:
            ncols = max(len(c) for c in celulas)
            t = doc.add_table(rows=len(celulas), cols=ncols)
            t.style = "Light Grid Accent 1"
            for ri, row in enumerate(celulas):
                for ci in range(ncols):
                    texto = row[ci] if ci < len(row) else ""
                    cel = t.cell(ri, ci)
                    cel.paragraphs[0].text = ""
                    _runs(cel.paragraphs[0], texto, docx)
                    if ri == 0:
                        for r in cel.paragraphs[0].runs:
                            r.bold = True
        tabela = []

    while i < len(linhas):
        l = linhas[i].rstrip()
        if l.strip().startswith("|"):
            tabela.append(l); i += 1; continue
        descarrega_tabela()
        m = re.match(r"^(#{1,4})\s+(.*)$", l)
        if m:
            doc.add_heading(re.sub(r"\*\*", "", m.group(2)).strip(), level=min(len(m.group(1)), 4))
        elif re.match(r"^\s*[-*]\s+", l):
            p = doc.add_paragraph(style="List Bullet")
            _runs(p, re.sub(r"^\s*[-*]\s+", "", l), docx)
        elif re.match(r"^\s*\d+[.)]\s+", l):
            p = doc.add_paragraph(style="List Number")
            _runs(p, re.sub(r"^\s*\d+[.)]\s+", "", l), docx)
        elif l.strip().startswith(">"):
            p = doc.add_paragraph()
            r = p.add_run(l.strip().lstrip("> ").strip())
            r.italic = True; r.font.color.rgb = RGBColor(0x5D, 0x66, 0x75)
        elif l.strip() == "---":
            doc.add_paragraph()
        elif l.strip():
            p = doc.add_paragraph()
            _runs(p, l.strip(), docx)
        i += 1
    descarrega_tabela()
    Path(caminho).parent.mkdir(parents=True, exist_ok=True)
    doc.save(str(caminho))


# ── Prompt compartilhado (espelha o do app) ──────────────────────────────────
TIPO_INSTRUCAO = {
    "lei": "Redija como MINUTA DE ATO NORMATIVO (lei/decreto/resolução/regimento, conforme o caso), em artigos, parágrafos e incisos, com ementa e cláusula de vigência, seguindo a técnica legislativa brasileira (LC 95/1998).",
    "politica": "Redija como POLÍTICA INSTITUCIONAL completa, em seções numeradas (finalidade, abrangência, princípios, responsabilidades, procedimentos, publicação e revisão, aprovação).",
    "processo": "Redija como MANUAL DE PROCESSOS completo: para CADA área/processo exigido no nível-alvo, produza a ficha completa (objetivo, entradas, etapas sequenciais numeradas com responsável por etapa, saídas, base legal, pontos críticos, indicadores). Inclua fluxo textual passo a passo.",
    "controle": "Redija como DOCUMENTO DE CONTROLE operacional completo (modelo de relatório/planilha com todas as colunas e seções, instruções de preenchimento e rotina de atualização).",
    "documento": "Redija como DOCUMENTO INSTITUCIONAL completo, em seções numeradas, com todo o conteúdo exigido pela ação.",
    "checklist": "Redija como CHECKLIST OPERACIONAL completo, item a item, com instrução prática de como cumprir cada item e onde publicá-lo.",
}


def montar_prompt(acao_id, nome, niveis, alvo, perfil, contexto_analise):
    tipo, titulo = ARTEFATOS[acao_id]
    niv_txt = niveis["I"] if acao_id in UNIFORMES else "\n".join(
        f"- Nível {k}: {v}" for k, v in niveis.items())
    ctx = ""
    if contexto_analise:
        ctx = ("\nCONTEXTO JÁ LEVANTADO SOBRE ESTE RPPS (da análise documental):\n"
               f"- Situação: {contexto_analise.get('justificativa', '')}\n"
               f"- Evidências existentes: {'; '.join(contexto_analise.get('evidencias', []) or ['—'])}\n"
               f"- Lacunas apontadas: {'; '.join(contexto_analise.get('lacunas', []) or ['—'])}\n")
    p = perfil or {}
    ente = f"{p.get('enteNome') or '[ENTE]'} — {p.get('municipio') or '[MUNICÍPIO]'}/{p.get('uf') or 'UF'}"
    ug = f"{p.get('rppsNome') or '[UNIDADE GESTORA DO RPPS]'}" + (f" (CNPJ {p['rppsCnpj']})" if p.get("rppsCnpj") else "")
    esqueleto = ESQUELETOS.get(acao_id, "")
    return f"""Você é consultor especialista em certificação Pró-Gestão RPPS (Manual v{VERSAO_MANUAL}) atendendo um RPPS de equipe reduzida e sem capacitação prévia.

Sua tarefa é PRODUZIR O DOCUMENTO OFICIAL FINAL — pronto para revisão e assinatura pelas instâncias do RPPS. NÃO escreva uma descrição do documento, um resumo dos requisitos do Pró-Gestão nem um parecer de consultoria: escreva o PRÓPRIO documento, com o texto integral que ele teria ao ser publicado.

Documento a produzir: {titulo}
Ação {acao_id} — {nome}. Nível-alvo: {ROMANO[alvo]}.
RPPS: {ug}
Ente federativo: {ente}

ESTRUTURA OBRIGATÓRIA (siga exatamente esta ordem de seções/artigos, expandindo cada uma com texto real):
{esqueleto or TIPO_INSTRUCAO.get(tipo, TIPO_INSTRUCAO['documento'])}

CRITÉRIO DE SUFICIÊNCIA — o documento deve satisfazer estes requisitos do Pró-Gestão até o Nível {ROMANO[alvo]} (NÃO reproduza nem parafraseie o texto abaixo; instancie o documento real que os cumpre):
{niv_txt}
{ctx}
INSTRUÇÕES DE FORMA:
- Gênero textual: {TIPO_INSTRUCAO.get(tipo, TIPO_INSTRUCAO['documento'])}
- Português formal do serviço público brasileiro. Texto INTEGRAL — não use placeholders genéricos como "descreva aqui".
- NÃO invente números, valores, nomes ou datas internas: onde depender de dado do RPPS, escreva [PREENCHER: descrição exata do que inserir].
- Cite a base normativa pertinente (Portaria MTP 1.467/2022, Lei 9.717/1998, Resolução CMN 5.272/2025, LC 95/1998 etc.) quando couber.
- Estruture em Markdown (títulos #/##/###, listas, tabelas | quando úteis).
- NÃO acrescente seções de "evidências a anexar" ou "passo a passo de implantação": o entregável é apenas o documento oficial.

Produza apenas o documento, sem comentários fora dele."""


# ── Núcleo ────────────────────────────────────────────────────────────────────
def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:60]


DIR_MODELOS = Path(__file__).resolve().parent / "modelos"


def carregar_modelo(aid):
    """Texto do template estático de modelos/<id>.md, ou None se não houver."""
    f = DIR_MODELOS / f"{aid}.md"
    return f.read_text("utf-8") if f.is_file() else None


def preencher_perfil(md, perfil):
    """Troca os tokens [PREENCHER: …] de dados do ente/RPPS pelos valores do
    perfil (espelha preencherPerfil no app.js). Os demais [PREENCHER] ficam."""
    from datetime import datetime
    p = perfil or {}
    muni = f"{p.get('municipio')}/{p.get('uf')}" if p.get("municipio") and p.get("uf") else (p.get("municipio") or "")
    resp_ug = (f"{p.get('respUG')} — {p.get('respUGCargo')}" if p.get("respUGCargo") else p.get("respUG")) if p.get("respUG") else ""
    resp_ente = (f"{p.get('respEnte')} — {p.get('respEnteCargo')}" if p.get("respEnteCargo") else p.get("respEnte")) if p.get("respEnte") else ""
    subs = {
        "[PREENCHER: nome do RPPS]": p.get("rppsNome"),
        "[PREENCHER: nome do ente]": p.get("enteNome"),
        "[PREENCHER: CNPJ do RPPS]": p.get("rppsCnpj"),
        "[PREENCHER: CNPJ do ente]": p.get("enteCnpj"),
        "[PREENCHER: município/UF]": muni,
        # Tokens presentes nos modelos/*.md que o perfil já resolve (espelha app.js):
        "[PREENCHER: nome e cargo do representante legal da Unidade Gestora]": resp_ug,
        "[PREENCHER: nome e cargo do representante legal do ente]": resp_ente,
        "[PREENCHER: nome e cargo do presidente do Conselho Deliberativo]": p.get("presConselhoDelib"),
        "[PREENCHER: ano]": str(datetime.now().year),
    }
    for tok, val in subs.items():
        if val:
            md = md.replace(tok, val)
    return md


def carregar_entrada(analise_path, diagnostico_path):
    """Retorna (niveis {id:int}, contexto {id:dict}, perfil, extras_diag, assessoria)."""
    niveis, contexto, perfil, extras, assessoria = {}, {}, {}, {}, {}
    if analise_path:
        d = json.loads(Path(analise_path).read_text("utf-8"))
        for a in d.get("acoes", []):
            niveis[a["id"]] = int(a.get("nivel_sugerido", 0))
            contexto[a["id"]] = a
    if diagnostico_path:
        d = json.loads(Path(diagnostico_path).read_text("utf-8"))
        perfil = d.get("perfil", {}) or {}
        diag = d.get("diag", {}) or {}
        assessoria = d.get("assessoria", {}) or {}
        for k, v in diag.items():
            if re.match(r"^\d+\.\d+$", k) and isinstance(v, (int, float)):
                niveis[k] = int(v)
            elif k.startswith("_"):
                extras[k] = v
    return niveis, contexto, perfil, extras, assessoria


def pendencias(niveis, alvo, dispensa_comite=False):
    pend = []
    for (aid, nome, ess, niv) in ACOES:
        if dispensa_comite and aid == "2.7":
            continue
        atual = niveis.get(aid, 0)
        if atual < alvo:
            pend.append((aid, nome, ess, niv, atual))
    return pend


def gerar_md_dossie(niveis, alvo, perfil, extras):
    p = perfil or {}
    md = [f"# Dossiê de Evidências — Pró-Gestão RPPS (Nível-alvo {ROMANO[alvo]})",
          f"\n**RPPS:** {p.get('rppsNome') or '[RPPS]'} · **Ente:** {p.get('enteNome') or '[ENTE]'} — {p.get('municipio') or ''}/{p.get('uf') or ''}",
          f"\n> {BANNER}",
          "\nChecklist a apresentar à entidade certificadora: para cada ação, o documento exigido e as evidências que comprovam o atendimento.\n"]
    md.append("| Ação | Dimensão | Nível atual | Status p/ alvo | Documento-entregável | Evidências a anexar |")
    md.append("|---|---|---|---|---|---|")
    # Se o export do app trouxer o checklist de evidências (_ev_<id>_<n>), o
    # dossiê marca cada evidência como [x] pronta / [N.A.] / [ ] pendente.
    tem_ev = any(k.startswith("_ev_") for k in extras)
    for (aid, nome, ess, _niv) in ACOES:
        atual = niveis.get(aid, 0)
        status = "OK" if atual >= alvo else "PENDENTE"
        estrela = " (essencial)" if ess else ""
        _tipo, titulo = ARTEFATOS[aid]
        evs = EVIDENCIAS.get(aid, [])
        if tem_ev:
            marcas = []
            for i, e in enumerate(evs):
                st = extras.get(f"_ev_{aid}_{i}", "")
                marcas.append(("[x] " if st == "ok" else "[N.A.] " if st == "na" else "[ ] ") + e)
            evid = "; ".join(marcas)
        else:
            evid = "; ".join(evs)
        resp = extras.get("_r_" + aid, "")
        prazo = extras.get("_p_" + aid, "")
        extra = f" — resp.: {resp}, prazo: {prazo}" if (resp or prazo) else ""
        md.append(f"| {aid} {nome}{estrela} | {dimensao(aid)} | {ROMANO[atual]} | {status}{extra} | {titulo} | {evid} |")
    md.append("\n## Rol de Transparência (ação 2.8) — publicar no site")
    for k, t in TRANSPARENCIA:
        marca = "x" if extras.get("_tr_" + k) else " "
        url = extras.get("_trurl_" + k) or ""
        md.append(f"- [{marca}] {k}) {t}" + (f" — {url}" if url else ""))
    return "\n".join(md)


def gerar_md_plano(pend, alvo, perfil, extras):
    p = perfil or {}
    md = [f"# Plano de Trabalho — Pró-Gestão RPPS (Nível-alvo {ROMANO[alvo]})",
          f"\n**RPPS:** {p.get('rppsNome') or '[RPPS]'} · **Ente:** {p.get('enteNome') or '[ENTE]'}",
          "\n| # | Ação | Dimensão | O que falta | Responsável | Prazo |",
          "|---|---|---|---|---|---|"]
    for i, (aid, nome, ess, niv, atual) in enumerate(pend, 1):
        req = niv["I"] if aid in UNIFORMES else niv.get(ROMANO[alvo], niv["I"])
        md.append(f"| {i} | {aid} {nome}{' ⭐' if ess else ''} | {dimensao(aid)} | {req} | "
                  f"{extras.get('_r_' + aid, '')} | {extras.get('_p_' + aid, '')} |")
    return "\n".join(md)


def main():
    ap = argparse.ArgumentParser(description="Gera o Kit de Certificação Pró-Gestão em .docx.")
    ap.add_argument("--analise", help="analise.json (saída do analisador.py).")
    ap.add_argument("--diagnostico", help="diagnostico.json (exportado do app: {perfil, diag}).")
    ap.add_argument("--perfil", help="perfil.json avulso (opcional; sobrepõe o do diagnóstico).")
    ap.add_argument("--alvo", type=int, choices=[1, 2, 3, 4], default=1, help="Nível-alvo (1-4).")
    ap.add_argument("--saida", default="kit-certificacao", help="Pasta de saída.")
    ap.add_argument("--acao", action="append", default=[], help="Gerar só esta(s) ação(ões), ex.: --acao 2.6")
    ap.add_argument("--assessoria", help='Identidade nos cabeçalhos, ex.: "Consultoria X — contato@x.br" (sobrepõe a do diagnóstico).')
    ap.add_argument("--sem-minutas", action="store_true", help="Só dossiê + plano (sem documentos de ação).")
    ap.add_argument("--pastas", action="store_true",
                    help="Uma subpasta por ação (formato da Pasta da Certificadora do app).")
    ap.add_argument("--ia", action="store_true", help="Gera/enriquece via Opus (custa tokens). Padrão: usa os templates estáticos de modelos/.")
    ap.add_argument("--dry-run", action="store_true", help="Lista o que seria gerado; não chama a API.")
    ap.add_argument("--teste-docx", action="store_true", help="Autoteste do conversor md→docx (sem API).")
    a = ap.parse_args()

    if a.teste_docx:
        md = ("# Título de teste\n\nParágrafo com **negrito** e [PREENCHER: valor da taxa].\n\n"
              "## Seção\n- item um\n- item dois\n\n1. passo um\n2. passo dois\n\n"
              "| Col A | Col B |\n|---|---|\n| a1 | b1 **forte** |\n| a2 | [PREENCHER: x] |\n\n> Citação de teste.\n")
        destino = Path(a.saida) / "teste-conversor.docx"
        md_para_docx(md, destino, "Autoteste do conversor")
        print(f"OK -> {destino}")
        return 0

    if not a.analise and not a.diagnostico:
        ap.error("informe --analise e/ou --diagnostico (ou --teste-docx)")

    niveis, contexto, perfil, extras, assessoria = carregar_entrada(a.analise, a.diagnostico)
    if a.perfil:
        perfil.update(json.loads(Path(a.perfil).read_text("utf-8")))
    dispensa = bool(perfil.get("dispensaComite"))
    if a.assessoria:
        autor = f"Elaborado por {a.assessoria}"
    elif assessoria.get("nome"):
        contato = f" — {assessoria['contato']}" if assessoria.get("contato") else ""
        autor = f"Elaborado por {assessoria['nome']}{contato}"
    else:
        autor = None

    pend = pendencias(niveis, a.alvo, dispensa)
    if a.acao:
        pend = [p for p in pend if p[0] in a.acao]
        faltam = [x for x in a.acao if x not in [p[0] for p in pend]]
        for f in faltam:
            print(f"  (aviso) ação {f} não está pendente para o Nível {ROMANO[a.alvo]} — ignorada.")

    print(f"Nível-alvo: {ROMANO[a.alvo]} · {len(pend)} documento(s) a gerar · saída: {a.saida}/")
    for (aid, nome, ess, _niv, atual) in pend:
        print(f"  - {aid} {nome}{' (essencial)' if ess else ''} — atual {ROMANO[atual]}")

    if a.dry_run:
        print("[dry-run] nada gerado.")
        return 0

    saida = Path(a.saida)
    saida.mkdir(parents=True, exist_ok=True)

    # Dossiê e Plano (determinísticos, sem IA)
    md_para_docx(gerar_md_dossie(niveis, a.alvo, perfil, extras),
                 saida / "00-DOSSIE-EVIDENCIAS.docx", "Dossiê de Evidências", autor)
    md_para_docx(gerar_md_plano(pend, a.alvo, perfil, extras),
                 saida / "00-PLANO-DE-TRABALHO.docx", "Plano de Trabalho", autor)
    print("  + 00-DOSSIE-EVIDENCIAS.docx / 00-PLANO-DE-TRABALHO.docx")

    if a.sem_minutas or not pend:
        print("Concluído (dossiê + plano).")
        return 0

    # Caminho padrão: templates estáticos (determinístico, sem tokens de API).
    if not a.ia:
        faltam_tpl = []
        for n, (aid, nome, _ess, _niv, _atual) in enumerate(pend, 1):
            # --pastas: uma subpasta por ação (espelha a Pasta da Certificadora do app)
            destino = saida / f"{n:02d}-{aid}-{slug(nome)}" if a.pastas else saida
            destino.mkdir(parents=True, exist_ok=True)
            modelo = carregar_modelo(aid)
            if modelo is None:
                faltam_tpl.append(aid)
                continue
            md = preencher_perfil(modelo, perfil)
            base = f"{n:02d}-{aid}-{slug(ARTEFATOS[aid][1])}" if not a.pastas else "documento-" + slug(ARTEFATOS[aid][1])
            (destino / (base + ".md")).write_text(md, "utf-8")
            md_para_docx(md, destino / (base + ".docx"), autor=autor)
            print(f"  + {destino.name + '/' if a.pastas else ''}{base}.docx (modelo)")
            # Documentos complementares da ação (atas, atos, relatórios…)
            for j, doc_id in enumerate(DOCS_POR_ACAO.get(aid, []), 1):
                mc = carregar_modelo(doc_id)
                if mc is None:
                    faltam_tpl.append(doc_id)
                    continue
                mc = preencher_perfil(mc, perfil)
                cbase = (f"{n:02d}{chr(96 + j)}-{doc_id}-{slug(DOCS_COMP[doc_id][1])}" if not a.pastas
                         else f"{doc_id}-{slug(DOCS_COMP[doc_id][1])}")
                (destino / (cbase + ".md")).write_text(mc, "utf-8")
                md_para_docx(mc, destino / (cbase + ".docx"), autor=autor)
                print(f"    + {cbase}.docx (complementar)")
        if faltam_tpl:
            print(f"  (ainda sem template: {', '.join(faltam_tpl)} — gere com --ia)")
        print(f"\nKit gerado em {saida}/ — preencha os campos [PREENCHER] e revise.")
        return 0

    # Caminho opt-in: geração/enriquecimento via Opus.
    try:
        import anthropic
    except ImportError:
        print("Instale a dependência: pip install anthropic", file=sys.stderr)
        return 1
    if not os.environ.get("ANTHROPIC_API_KEY"):
        print("Defina ANTHROPIC_API_KEY no ambiente.", file=sys.stderr)
        return 1
    client = anthropic.Anthropic()

    for n, (aid, nome, _ess, niv, _atual) in enumerate(pend, 1):
        print(f"[{n}/{len(pend)}] {aid} {nome} … ", end="", flush=True)
        prompt = montar_prompt(aid, nome, niv, a.alvo, perfil, contexto.get(aid))
        with client.messages.stream(
            model=MODELO, max_tokens=32000,
            thinking={"type": "adaptive"},
            messages=[{"role": "user", "content": prompt}],
        ) as stream:
            msg = stream.get_final_message()
        if msg.stop_reason == "refusal":
            print("RECUSADO pela API — pulei esta ação.")
            continue
        md = "".join(b.text for b in msg.content if getattr(b, "type", "") == "text")
        base = f"{n + 0:02d}-{aid}-{slug(ARTEFATOS[aid][1])}"
        (saida / (base + ".md")).write_text(md, "utf-8")
        md_para_docx(md, saida / (base + ".docx"), autor=autor)
        print(f"OK -> {base}.docx")

    print(f"\nKit gerado em {saida}/ — revise cada minuta antes de aprovar.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
