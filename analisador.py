#!/usr/bin/env python3
"""Analisador Pró-Gestão RPPS — lê a documentação e o site do RPPS e sugere,
com a Claude API, o nível atingido em cada uma das 24 ações do Manual (v4.1).

Saída: `analise.json` — importável no app (pro-gestao/index.html → aba Diagnóstico
→ "Importar análise") para pré-preencher o diagnóstico com nível sugerido,
justificativa, evidências e lacunas por ação.

Uso:
  python analisador.py --docs ./docs --site https://rpps.exemplo.gov.br
  python analisador.py --docs ./docs --saida analise.json --dry-run

Com `--site`, a varredura é DETERMINÍSTICA (coletor.py, sem tokens): cataloga o
rol de transparência a-r e baixa os PDFs pertinentes; a IA analisa só o conteúdo.

Requer ANTHROPIC_API_KEY no ambiente (mesmo secret usado nas demais automações).
Dependências: anthropic (+ stdlib). Ver requirements.txt.

ATENÇÃO: a rubrica em `rubrica.py` espelha `dados.js` (mesma base do Manual
v4.1). Ao atualizar o Manual, atualizar os dois. Verificar limiares anualmente.
"""
import argparse
import base64
import json
import os
import re
import sys
from pathlib import Path

from coletor import coletar
from rubrica import ACOES, MODELO, TRANSPARENCIA  # rubrica compartilhada (espelha dados.js)


def extrair_texto_pdf(caminho):
    """Texto do PDF via PyMuPDF; None quando escaneado (quase sem texto) ou sem fitz.
    Texto extraído custa ~1/4 dos tokens de um PDF processado como imagem."""
    try:
        import fitz  # pymupdf
    except ImportError:
        return None
    try:
        doc = fitz.open(caminho)
        texto = "\n".join(pg.get_text() for pg in doc)
        n = max(doc.page_count, 1)
        doc.close()
        return texto if len(texto.strip()) / n >= 200 else None  # <200 chars/página ≈ escaneado
    except Exception:
        return None


def carregar_docs(pasta):
    """Lê PDFs (texto extraído quando possível; senão bloco document base64)
    e textos (.txt/.md) da pasta."""
    blocos, txt_inline = [], []
    p = Path(pasta)
    if not p.exists():
        print(f"  ! Pasta de documentos inexistente: {pasta}", file=sys.stderr)
        return blocos, txt_inline
    for f in sorted(p.rglob("*")):
        if f.suffix.lower() == ".pdf":
            txt = extrair_texto_pdf(f)
            if txt:
                txt_inline.append(f"### {f.name} (texto extraído)\n{txt[:200000]}")
                print(f"  · PDF→texto: {f.name} ({len(txt) // 1000} mil chars)")
            else:
                data = base64.standard_b64encode(f.read_bytes()).decode("ascii")
                blocos.append({"type": "document",
                               "source": {"type": "base64", "media_type": "application/pdf", "data": data},
                               "title": f.name})
                print(f"  · PDF (visão): {f.name} ({f.stat().st_size // 1024} KB)")
        elif f.suffix.lower() in (".txt", ".md"):
            txt_inline.append(f"### {f.name}\n{f.read_text('utf-8', 'ignore')[:20000]}")
            print(f"  · Texto: {f.name}")
    return blocos, txt_inline


def montar_rubrica():
    linhas = []
    for id_, nome, ess, niv in ACOES:
        e = " (ESSENCIAL)" if ess else ""
        linhas.append(f"- {id_} {nome}{e}\n" + "\n".join(f"    Nível {k}: {v}" for k, v in niv.items()))
    return "\n".join(linhas)


SCHEMA = {
    "type": "object",
    "properties": {
        "acoes": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "id": {"type": "string"},
                    "nivel_sugerido": {"type": "integer", "minimum": 0, "maximum": 4,
                                       "description": "0 = nenhum nível atingido; 1-4 = nível I-IV."},
                    "confianca": {"type": "string", "enum": ["alta", "media", "baixa"]},
                    "justificativa": {"type": "string"},
                    "evidencias": {"type": "array", "items": {"type": "string"}},
                    "lacunas": {"type": "array", "items": {"type": "string"}},
                },
                "required": ["id", "nivel_sugerido", "confianca", "justificativa", "evidencias", "lacunas"],
                "additionalProperties": False,
            },
        },
        "transparencia": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {"item": {"type": "string"}, "publicado": {"type": "boolean"},
                               "url": {"type": "string"}},
                "required": ["item", "publicado"], "additionalProperties": False,
            },
        },
        # Dados cadastrais explícitos no material (opcional; espelha o perfil do app)
        "perfil": {
            "type": "object", "additionalProperties": False,
            "properties": {
                "rppsNome": {"type": "string"}, "rppsCnpj": {"type": "string"},
                "enteNome": {"type": "string"}, "enteCnpj": {"type": "string"},
                "municipio": {"type": "string"}, "uf": {"type": "string"}, "site": {"type": "string"},
                "respEnte": {"type": "string"}, "respEnteCargo": {"type": "string"},
                "respUG": {"type": "string"}, "respUGCargo": {"type": "string"},
                "presConselhoDelib": {"type": "string"},
            },
        },
    },
    "required": ["acoes", "transparencia"],
    "additionalProperties": False,
}

PROMPT = """Você é auditor do Pró-Gestão RPPS (Manual v4.1). Avalie a documentação, o site e as rotinas do RPPS a seguir e determine, para CADA uma das 24 ações, o maior nível de aderência (0 a 4) efetivamente EVIDENCIADO pelo material — não presuma o que não está comprovado.

Regras:
- Os requisitos são acumulativos: para o Nível N, os requisitos dos níveis anteriores também devem estar atendidos.
- nivel_sugerido = 0 quando não houver evidência de sequer o Nível I.
- Seja rigoroso e conservador: se a evidência for indireta ou ambígua, use confianca "media"/"baixa" e explique em lacunas o que falta comprovar.
- Em "evidencias", cite o documento/página/trecho ou a seção do site que fundamenta o nível.
- Em "lacunas", liste objetivamente o que falta para subir de nível.
- Avalie também cada item do rol de Transparência (a-r) como publicado (true/false) conforme o site.
- Quando o material indicar a URL pública onde um item do rol está publicado, informe-a no campo "url" do item (o auditor confere a evidência pelo link).
- Extraia os dados cadastrais do RPPS no objeto "perfil" — SOMENTE quando explícitos nos documentos/site (nome e CNPJ da unidade gestora e do ente, município/UF, site oficial, responsáveis e cargos, presidente do Conselho Deliberativo). Nunca deduza: campo sem evidência textual fica de fora.

RUBRICA DAS 24 AÇÕES:
{rubrica}

ROL DE TRANSPARÊNCIA (item: descrição):
{transp}

Responda estritamente no schema JSON solicitado."""


def analisar(docs, site_urls, dry_run=False, saida="analise.json", pasta_coleta="coleta-site"):
    print("Carregando documentos…")
    blocos, txt_inline = carregar_docs(docs) if docs else ([], [])
    site_txt = ""
    urls_rol = {}  # URL de evidência por item a-r (determinístico, do coletor)
    for u in site_urls:
        # Varredura determinística (coletor.py): catálogo a-r + download dos PDFs.
        catalogo = coletar(u, saida=pasta_coleta)
        for k, info in (catalogo.get("transparencia") or {}).items():
            if info.get("urls"):
                urls_rol.setdefault(k, info["urls"][0])
        b2, t2 = carregar_docs(Path(pasta_coleta) / "docs-site")
        blocos += b2
        txt_inline += t2
        resumo = {k: v for k, v in catalogo.items() if k not in ("paginas", "_transparencia_map")}
        site_txt += ("\n\n=== CATÁLOGO DA VARREDURA AUTOMÁTICA DO SITE (heurístico — refine com os documentos) ===\n"
                     + json.dumps(resumo, ensure_ascii=False, indent=1)[:20000])

    if not blocos and not txt_inline and not site_txt:
        print("Nada para analisar. Informe --docs e/ou --site.", file=sys.stderr)
        return 2

    # Guarda de tamanho: a API aceita ~32 MB/request; base64 infla ~33%.
    # Mantém os PDFs até ~18 MB brutos (menores primeiro = mais documentos analisados).
    MAX_PDF_TOTAL = 18 * 1024 * 1024
    docs_b = [b for b in blocos if b.get("type") == "document"]
    outros = [b for b in blocos if b.get("type") != "document"]
    docs_b.sort(key=lambda b: len(b["source"]["data"]))
    mantidos, total = [], 0
    for b in docs_b:
        bruto = len(b["source"]["data"]) * 3 // 4
        if total + bruto > MAX_PDF_TOTAL:
            print(f"  ! Fora desta análise (limite de tamanho): {b.get('title')} — rode outra análise só com ele (--docs).")
            continue
        total += bruto
        mantidos.append(b)
    blocos = outros + mantidos

    rubrica = montar_rubrica()
    transp = "\n".join(f"{k}: {v}" for k, v in TRANSPARENCIA)
    instrucoes = PROMPT.format(rubrica=rubrica, transp=transp)

    # Prompt fixo PRIMEIRO e com cache (prefixo estável = 90% de desconto na
    # parte repetida entre chamadas próximas); docs e contexto variável depois.
    conteudo = [{"type": "text", "text": instrucoes, "cache_control": {"type": "ephemeral"}}]
    conteudo += list(blocos)
    corpo = ""
    if txt_inline:
        corpo += "=== DOCUMENTOS (texto) ===\n" + "\n\n".join(txt_inline)
    if site_txt:
        corpo += site_txt
    if corpo:
        conteudo.append({"type": "text", "text": corpo})

    if dry_run:
        print(f"[dry-run] {len(blocos)} PDF(s) em visão, {len(txt_inline)} texto(s), "
              f"{len(site_txt)} chars de site. Prompt: {len(instrucoes) + len(corpo)} chars. Nada enviado à API.")
        return 0

    try:
        import anthropic
    except ImportError:
        print("Instale a dependência: pip install anthropic", file=sys.stderr)
        return 1
    if not os.environ.get("ANTHROPIC_API_KEY"):
        print("Defina ANTHROPIC_API_KEY no ambiente.", file=sys.stderr)
        return 1

    client = anthropic.Anthropic()
    print(f"Chamando {MODELO}… (pode levar alguns minutos)")
    with client.messages.stream(
        model=MODELO,
        max_tokens=32000,
        thinking={"type": "adaptive"},
        output_config={"format": {"type": "json_schema", "schema": SCHEMA}},
        messages=[{"role": "user", "content": conteudo}],
    ) as stream:
        msg = stream.get_final_message()

    if msg.stop_reason == "refusal":
        print("A API recusou a solicitação (refusal). Revise o conteúdo enviado.", file=sys.stderr)
        return 1

    texto = "".join(b.text for b in msg.content if getattr(b, "type", "") == "text")
    dados = json.loads(texto)
    # normaliza transparência para chave a-r (+ URL de evidência por item:
    # base determinística do coletor, refinada pela URL apontada pela IA)
    tmap = {}
    for it in dados.get("transparencia", []):
        m = re.match(r"\s*([a-r])\b", it.get("item", ""))
        if m:
            tmap[m.group(1)] = bool(it.get("publicado"))
            if it.get("url"):
                urls_rol[m.group(1)] = it["url"]
    dados["_transparencia_map"] = tmap
    dados["_transparencia_urls"] = urls_rol
    dados["_meta"] = {"modelo": MODELO, "docs": len(blocos) + len(txt_inline), "sites": len(site_urls)}

    Path(saida).write_text(json.dumps(dados, ensure_ascii=False, indent=2), "utf-8")
    n = len(dados.get("acoes", []))
    somas = sum(1 for a in dados.get("acoes", []) if a.get("nivel_sugerido", 0) > 0)
    print(f"OK → {saida} · {n} ações avaliadas, {somas} com nível ≥ I.")
    print("Importe no app: index.html → aba Diagnóstico → 'Importar análise'.")
    return 0


def main():
    ap = argparse.ArgumentParser(description="Analisa docs/site do RPPS e sugere níveis do Pró-Gestão.")
    ap.add_argument("--docs", help="Pasta com documentos do RPPS (.pdf/.txt/.md).")
    ap.add_argument("--site", action="append", default=[], help="URL do site do RPPS (repetível).")
    ap.add_argument("--saida", default="analise.json", help="Arquivo JSON de saída.")
    ap.add_argument("--dry-run", action="store_true", help="Não chama a API; só relata o que seria enviado.")
    a = ap.parse_args()
    sys.exit(analisar(a.docs, a.site, a.dry_run, a.saida))


if __name__ == "__main__":
    main()
