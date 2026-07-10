#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Empacota os templates de modelos/<id>.md em modelos.js (window.PG_MODELOS).

Fonte de verdade dos documentos-modelo são os arquivos markdown em modelos/.
O Python (gerador.py) lê os .md diretamente; o navegador não pode (fetch é
bloqueado em file://), então este script bundla tudo num JS estático que o
index.html carrega por <script>. Rodar sob demanda após editar qualquer .md e
commitar os dois (mesmo padrão do OCR/parser do Regimento).

Uso:
  python gerar_modelos_js.py            # gera modelos.js
  python gerar_modelos_js.py --dry-run  # só valida e conta
"""
import argparse
import json
import sys
from pathlib import Path

from rubrica import ARTEFATOS, DOCS_COMP

RAIZ = Path(__file__).resolve().parent
DIR_MODELOS = RAIZ / "modelos"
SAIDA = RAIZ / "modelos.js"
IDS_VALIDOS = set(ARTEFATOS) | set(DOCS_COMP)  # ação primária OU doc complementar


def carregar():
    """Lê modelos/*.md -> {id: texto}. Valida ids contra ARTEFATOS + DOCS_COMP."""
    if not DIR_MODELOS.is_dir():
        print(f"ERRO: pasta não encontrada: {DIR_MODELOS}", file=sys.stderr)
        return None
    modelos = {}
    for md in sorted(DIR_MODELOS.glob("*.md")):
        aid = md.stem
        if aid not in IDS_VALIDOS:
            print(f"ERRO: '{md.name}' não corresponde a nenhuma ação nem doc complementar.", file=sys.stderr)
            return None
        texto = md.read_text(encoding="utf-8").strip()
        if not texto:
            print(f"AVISO: {md.name} está vazio — ignorado.", file=sys.stderr)
            continue
        modelos[aid] = texto
    return modelos


def main():
    ap = argparse.ArgumentParser(description="Bundla modelos/*.md em modelos.js")
    ap.add_argument("--dry-run", action="store_true", help="Valida e conta, sem gravar.")
    a = ap.parse_args()

    modelos = carregar()
    if modelos is None:
        return 1

    total = len(ARTEFATOS)
    faltam = sorted(set(ARTEFATOS) - set(modelos), key=lambda x: [int(p) for p in x.split(".")])
    comp_have = sorted(set(DOCS_COMP) & set(modelos))
    comp_falta = sorted(set(DOCS_COMP) - set(modelos))
    print(f"Modelos de ação: {len(modelos) - len(comp_have)}/{total}")
    print(f"Docs complementares: {len(comp_have)}/{len(DOCS_COMP)}")
    if faltam:
        print(f"  Ações ainda sem template: {', '.join(faltam)}")
    if comp_falta:
        print(f"  Complementares sem template: {', '.join(comp_falta)}")

    if a.dry_run:
        print("[dry-run] nada gravado.")
        return 0

    corpo = json.dumps(modelos, ensure_ascii=False, indent=0, sort_keys=True)
    SAIDA.write_text(
        "// GERADO por gerar_modelos_js.py — NÃO editar à mão.\n"
        "// Fonte de verdade: modelos/<id>.md. Reexecute o script após editar os .md.\n"
        "window.PG_MODELOS = " + corpo + ";\n",
        encoding="utf-8",
    )
    print(f"OK -> {SAIDA.name} ({len(modelos)} modelo(s))")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
