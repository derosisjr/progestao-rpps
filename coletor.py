#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Coletor Pró-Gestão RPPS — varredura DETERMINÍSTICA do site do RPPS (zero IA, zero tokens).

Faz o trabalho barato antes da IA: varre o site (mesmo domínio, BFS), cataloga os
itens do rol de transparência (a-r) por palavras-chave e BAIXA os documentos
pertinentes (PDFs de política de investimentos, código de ética, atas, atuarial...)
para análise posterior — pelo `analisador.py --site` ou arrastando no app.

Uso:
  python coletor.py --site https://iprev.exemplo.gov.br
  python coletor.py --site URL --saida coleta-site --max-paginas 80 --sem-download

Saída (pasta --saida):
  catalogo-site.json   — páginas, rol a-r (encontrado/urls), arquivos baixados
  catalogo-site.md     — versão legível (entregável "varredura do site")
  docs-site/*.pdf      — documentos baixados (nomes sanitizados)

Só stdlib. Heurística por palavras-chave (rubrica.TRANSPARENCIA_PALAVRAS /
DOCUMENTOS_PALAVRAS) — resultado marcado para conferência, nunca autoritativo.
"""
import argparse
import html.parser
import json
import os
import re
import sys
import time
import unicodedata
import urllib.parse
import urllib.request
from collections import deque
from datetime import date
from pathlib import Path

from rubrica import DOCUMENTOS_PALAVRAS, TRANSPARENCIA, TRANSPARENCIA_PALAVRAS

UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) ProGestaoColetor/1.0"}
MAX_PDF_BYTES = 10 * 1024 * 1024      # 10 MB por arquivo
MAX_TOTAL_BYTES = 60 * 1024 * 1024    # 60 MB no total


def _norm(s):
    """minúsculas + sem acento, para casar palavras-chave."""
    s = unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode()
    return re.sub(r"\s+", " ", s.lower()).strip()


class _Pagina(html.parser.HTMLParser):
    """Extrai título, texto visível e links (href, texto do link) numa passada."""

    def __init__(self):
        super().__init__()
        self.titulo = ""
        self.links = []          # [(href, texto do link)]
        self.texto = []
        self._pular = False
        self._em_titulo = False
        self._href = None
        self._txt_link = []

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style"):
            self._pular = True
        elif tag == "title":
            self._em_titulo = True
        elif tag == "a":
            for k, v in attrs:
                if k == "href" and v:
                    self._href = v
                    self._txt_link = []

    def handle_endtag(self, tag):
        if tag in ("script", "style"):
            self._pular = False
        elif tag == "title":
            self._em_titulo = False
        elif tag == "a" and self._href:
            self.links.append((self._href, " ".join(self._txt_link).strip()))
            self._href = None

    def handle_data(self, data):
        t = data.strip()
        if not t or self._pular:
            return
        if self._em_titulo:
            self.titulo += t
        if self._href is not None:
            self._txt_link.append(t)
        self.texto.append(t)


def _buscar(url, timeout=20):
    """GET simples; retorna (content_type, bytes) ou (None, None)."""
    try:
        req = urllib.request.Request(url, headers=UA)
        with urllib.request.urlopen(req, timeout=timeout) as r:
            ct = (r.headers.get("Content-Type") or "").lower()
            return ct, r.read()
    except Exception as e:
        print(f"    ! {url}: {e}", file=sys.stderr)
        return None, None


def _decodifica(bruto):
    try:
        return bruto.decode("utf-8")
    except UnicodeDecodeError:
        return bruto.decode("latin-1", "ignore")


def _mesmo_dominio(url, base_netloc):
    n = urllib.parse.urlparse(url).netloc.lower()
    b = base_netloc.lower()
    return n == b or n == "www." + b or "www." + n == b


def _link_util(href):
    if not href:
        return False
    h = href.strip().lower()
    return not (h.startswith("#") or h.startswith("mailto:") or h.startswith("tel:")
                or h.startswith("javascript:") or h.startswith("data:"))


def _parece_pdf(href, texto):
    h = (href or "").lower()
    return (".pdf" in h) or ("download" in h) or ("arquivo" in h) or ("anexo" in h) \
        or ("pdf" in _norm(texto))


def _nome_seguro(url, usados):
    caminho = urllib.parse.urlparse(url).path
    nome = os.path.basename(urllib.parse.unquote(caminho)) or "documento"
    nome = re.sub(r"[^\w.\-]+", "-", nome)[:80]
    if not nome.lower().endswith(".pdf"):
        nome += ".pdf"
    base, i = nome, 2
    while nome in usados:
        nome = f"{Path(base).stem}-{i}.pdf"
        i += 1
    usados.add(nome)
    return nome


def coletar(site, saida="coleta-site", max_paginas=80, max_arquivos=30,
            profundidade=3, baixar=True):
    """Varre o site e retorna o catálogo (dict). Grava JSON/MD/PDFs em `saida`."""
    base = urllib.parse.urlparse(site)
    if not base.scheme:
        site = "https://" + site
        base = urllib.parse.urlparse(site)
    saida_p = Path(saida)
    pasta_docs = saida_p / "docs-site"

    print(f"Varredura de {site} (máx. {max_paginas} páginas, prof. {profundidade})…")
    fila = deque([(site, 0)])
    visitadas, paginas = set(), []
    transp = {k: {"encontrado": False, "urls": [], "indicio": ""} for k, _ in TRANSPARENCIA}
    candidatos_pdf = {}   # url -> {"texto":..., "tema":...}

    while fila and len(visitadas) < max_paginas:
        url, prof = fila.popleft()
        url = url.split("#")[0]
        if url in visitadas:
            continue
        visitadas.add(url)
        ct, bruto = _buscar(url)
        if bruto is None or "html" not in (ct or ""):
            continue
        p = _Pagina()
        try:
            p.feed(_decodifica(bruto))
        except Exception:
            continue
        paginas.append({"url": url, "titulo": p.titulo.strip()[:120]})
        print(f"  - [{len(visitadas):02d}] {p.titulo.strip()[:60] or url}")

        contexto_pagina = _norm(p.titulo)
        for href, txt in p.links:
            if not _link_util(href):
                continue
            absoluta = urllib.parse.urljoin(url, href)
            alvo = _norm(txt) + " " + _norm(urllib.parse.unquote(absoluta)) + " " + contexto_pagina

            # 1) casa itens do rol a-r
            for k, palavras in TRANSPARENCIA_PALAVRAS.items():
                if any(pal in alvo for pal in palavras):
                    t = transp[k]
                    t["encontrado"] = True
                    if absoluta not in t["urls"] and len(t["urls"]) < 3:
                        t["urls"].append(absoluta)
                        t["indicio"] = t["indicio"] or (txt[:80] or absoluta[:80])

            # 2) candidato a download (documento pertinente)
            if _parece_pdf(href, txt):
                tema = next((pal for pal in DOCUMENTOS_PALAVRAS if pal in alvo), None)
                if tema and absoluta not in candidatos_pdf:
                    candidatos_pdf[absoluta] = {"texto": txt[:100], "tema": tema}

            # 3) segue navegando no mesmo domínio
            if prof < profundidade and _mesmo_dominio(absoluta, base.netloc) \
                    and absoluta not in visitadas and not _parece_pdf(href, txt):
                fila.append((absoluta, prof + 1))
        time.sleep(0.2)  # gentileza com servidor público

    # ── Download dos documentos pertinentes ─────────────────────────────────
    arquivos, total_bytes, usados = [], 0, set()
    if baixar and candidatos_pdf:
        pasta_docs.mkdir(parents=True, exist_ok=True)
        print(f"Baixando até {max_arquivos} documento(s) pertinente(s)…")
        for url, info in list(candidatos_pdf.items())[: max_arquivos * 2]:
            if len(arquivos) >= max_arquivos or total_bytes >= MAX_TOTAL_BYTES:
                break
            ct, dados = _buscar(url, timeout=40)
            if dados is None:
                continue
            e_pdf = ("pdf" in (ct or "")) or dados[:5] == b"%PDF-"
            if not e_pdf or len(dados) > MAX_PDF_BYTES:
                continue
            nome = _nome_seguro(url, usados)
            (pasta_docs / nome).write_bytes(dados)
            total_bytes += len(dados)
            arquivos.append({"nome": nome, "url": url, "tema": info["tema"],
                             "texto_link": info["texto"], "kb": len(dados) // 1024})
            print(f"  + {nome} ({len(dados) // 1024} KB) - {info['tema']}")

    nao_encontrados = [f"{k}) {t}" for k, t in TRANSPARENCIA if not transp[k]["encontrado"]]
    catalogo = {
        "site": site, "data": date.today().isoformat(),
        "paginas_visitadas": len(paginas), "paginas": paginas,
        "transparencia": transp,
        "arquivos": arquivos,
        "nao_encontrados": nao_encontrados,
        "_transparencia_map": {k: transp[k]["encontrado"] for k, _ in TRANSPARENCIA},
        "_obs": "Catálogo heurístico por palavras-chave — conferir. 'Não encontrado' pode ser documento atrás de busca JavaScript.",
    }

    saida_p.mkdir(parents=True, exist_ok=True)
    (saida_p / "catalogo-site.json").write_text(
        json.dumps(catalogo, ensure_ascii=False, indent=2), "utf-8")
    (saida_p / "catalogo-site.md").write_text(_gerar_md(catalogo), "utf-8")
    print(f"\nOK -> {saida_p}/catalogo-site.json · {len(paginas)} páginas · "
          f"{sum(1 for k in transp if transp[k]['encontrado'])}/18 itens do rol com indício · "
          f"{len(arquivos)} documento(s) baixado(s) em {pasta_docs}/")
    return catalogo


def _gerar_md(c):
    md = [f"# Varredura do site do RPPS — {c['site']}",
          f"\n*Gerada em {c['data']} · {c['paginas_visitadas']} páginas visitadas · "
          f"catálogo heurístico (conferir antes de usar como evidência).*\n",
          "## Rol de Transparência (ação 2.8)",
          "| Item | Situação | Indício | URL |", "|---|---|---|---|"]
    for k, t in TRANSPARENCIA:
        info = c["transparencia"][k]
        st = "✅ indício encontrado" if info["encontrado"] else "❌ não encontrado (verificar)"
        md.append(f"| {k}) {t} | {st} | {info['indicio']} | {' · '.join(info['urls'][:2])} |")
    md.append("\n## Documentos baixados para análise")
    if c["arquivos"]:
        md.append("| Arquivo | Tema | Origem |")
        md.append("|---|---|---|")
        for a in c["arquivos"]:
            md.append(f"| {a['nome']} ({a['kb']} KB) | {a['tema']} | {a['url']} |")
    else:
        md.append("*(nenhum PDF pertinente encontrado/baixado)*")
    if c["nao_encontrados"]:
        md.append("\n## Itens sem indício no site (pendências prováveis)")
        md += [f"- {x}" for x in c["nao_encontrados"]]
    return "\n".join(md) + "\n"


def main():
    ap = argparse.ArgumentParser(description="Varre o site do RPPS: catálogo a-r + download de documentos (sem IA).")
    ap.add_argument("--site", required=True, help="URL do site do RPPS.")
    ap.add_argument("--saida", default="coleta-site", help="Pasta de saída.")
    ap.add_argument("--max-paginas", type=int, default=80)
    ap.add_argument("--max-arquivos", type=int, default=30)
    ap.add_argument("--profundidade", type=int, default=3)
    ap.add_argument("--sem-download", action="store_true", help="Só cataloga; não baixa PDFs.")
    a = ap.parse_args()
    coletar(a.site, a.saida, a.max_paginas, a.max_arquivos, a.profundidade, not a.sem_download)


if __name__ == "__main__":
    main()
