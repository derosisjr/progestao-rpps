# -*- coding: utf-8 -*-
"""Guarda de espelho: confere que `dados.js` (app JS) e `rubrica.py` (toolkit Python)
seguem sincronizados nos pontos que quebram o produto se divergirem — limiares,
regra de transição, ações essenciais e o rol de IDs das 24 ações — e ainda que
CMN 5.272 / obrigações existam nos dois lados e que todo ID de ação tenha o seu
`modelos/<id>.md`.

Uso:
    python verificar_espelho.py          # relatório + código de saída 0/1
    python verificar_espelho.py --quiet  # só o código de saída (CI/pre-commit)

Não valida o texto (prosa) — só a estrutura que o motor e os geradores usam.
Rode sempre que mexer no Manual: os dois espelhos têm de mudar juntos.
"""
import os
import re
import sys

try:  # console do Windows (cp1252) quebra com ✓/✗ — força UTF-8 quando dá
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

import rubrica

AQUI = os.path.dirname(os.path.abspath(__file__))
DADOS_JS = os.path.join(AQUI, "dados.js")
MODELOS = os.path.join(AQUI, "modelos")
ROMANO = {"I": 1, "II": 2, "III": 3, "IV": 4}


def _bloco(texto, chave):
    """Conteúdo {...} logo após `chave:` no objeto JS (balanceando chaves)."""
    m = re.search(re.escape(chave) + r"\s*:\s*\{", texto)
    if not m:
        return ""
    i = m.end() - 1
    prof = 0
    for j in range(i, len(texto)):
        if texto[j] == "{":
            prof += 1
        elif texto[j] == "}":
            prof -= 1
            if prof == 0:
                return texto[i + 1:j]
    return ""


def _pares_nivel(bloco):
    return {ROMANO[k]: int(v) for k, v in re.findall(r"(I{1,3}|IV)\s*:\s*(\d+)", bloco)}


def ler_dados_js():
    with open(DADOS_JS, encoding="utf-8") as f:
        txt = f.read()
    transicao_bloco = _bloco(txt, "transicao")
    ess_m = re.search(r"essenciais\s*:\s*\[(.*?)\]", txt, re.S)
    return {
        "limiares": _pares_nivel(_bloco(txt, "limiares")),
        "transicao": {L: _pares_nivel(_bloco(transicao_bloco, L)) for L in ("A", "B")},
        "essenciais": re.findall(r'"([\d.]+)"', ess_m.group(1)) if ess_m else [],
        "ids": re.findall(r'id\s*:\s*"([\d.]+)"', txt),
        "tem_cmn": bool(_bloco(txt, "cmn5272")),
        "tem_obrig": bool(re.search(r"obrigacoes\s*:\s*\[", txt)),
    }


def main():
    quiet = "--quiet" in sys.argv
    js = ler_dados_js()
    py_ids = [a[0] for a in rubrica.ACOES]
    erros = []

    if js["limiares"] != rubrica.LIMIARES:
        erros.append(f"limiares divergem: dados.js={js['limiares']} vs rubrica.py={rubrica.LIMIARES}")
    if js["transicao"] != rubrica.TRANSICAO:
        erros.append(f"transição diverge: dados.js={js['transicao']} vs rubrica.py={rubrica.TRANSICAO}")
    if js["essenciais"] != rubrica.ESSENCIAIS:
        erros.append(f"essenciais divergem:\n  dados.js  = {js['essenciais']}\n  rubrica.py= {rubrica.ESSENCIAIS}")
    if js["ids"] != py_ids:
        so_js = [i for i in js["ids"] if i not in py_ids]
        so_py = [i for i in py_ids if i not in js["ids"]]
        erros.append(f"IDs das ações divergem (só no JS: {so_js} · só no PY: {so_py} · "
                     f"total JS={len(js['ids'])} PY={len(py_ids)})")
    if not (js["tem_cmn"] and hasattr(rubrica, "CMN_5272")):
        erros.append("CMN 5.272 ausente em um dos espelhos (dados.js cmn5272 / rubrica.py CMN_5272)")
    if not (js["tem_obrig"] and hasattr(rubrica, "OBRIGACOES")):
        erros.append("Obrigações ausentes em um dos espelhos (dados.js obrigacoes / rubrica.py OBRIGACOES)")

    sem_modelo = [i for i in py_ids if not os.path.exists(os.path.join(MODELOS, i + ".md"))]
    if sem_modelo:
        erros.append(f"ações sem modelos/<id>.md: {sem_modelo}")

    if erros:
        if not quiet:
            print("✗ ESPELHO QUEBRADO — corrigir dados.js e rubrica.py juntos:\n")
            for e in erros:
                print("  - " + e)
        sys.exit(1)
    if not quiet:
        print(f"✓ Espelho OK — {len(py_ids)} ações, limiares {rubrica.LIMIARES}, "
              f"{len(rubrica.ESSENCIAIS)} essenciais, transição A/B, CMN 5.272, "
              f"obrigações e {len(py_ids)} modelos conferem.")
    sys.exit(0)


if __name__ == "__main__":
    main()
