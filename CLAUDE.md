# Pró-Gestão RPPS — instruções do projeto

Produto de apoio à **certificação Pró-Gestão RPPS** (Manual v4.1 — Portaria SRPC/MPS nº 637/2026;
Portaria MTP nº 1.467/2022), vendido a **assessorias que atendem RPPS** de equipe reduzida.
100% vanilla (HTML/CSS/JS sem build, roda em `file://` e no GitHub Pages) + Python para os
utilitários de linha de comando. **Este repositório é a única fonte da verdade** — o antigo
`Playground/pro-gestao/` é legado e não deve ser tocado. Deploy: GitHub Pages na branch `master`.

## Arquitetura

- **Rubrica em 2 espelhos** — `dados.js` (JS: 24 ações × 4 níveis, 13 essenciais, limiares
  I=18/II=20/III=22/IV=24, rol a-r, evidências) e `rubrica.py` (Python). **Sempre atualizar os
  dois juntos**; revisar limiares/normas anualmente.
- **Templates dos 24 documentos** — `modelos/<id>.md` (fonte editável, um por ação) →
  `python gerar_modelos_js.py` → `modelos.js` (consumido pelo app e conferido com 24/24).
  O `gerador.py` lê os mesmos `.md` diretamente. **Após editar qualquer `modelos/*.md`,
  regenerar o `modelos.js` e commitar os dois.**
- **App** (`index.html` + `app.js` + `style.css`) — multi-cliente (`localStorage`
  `pg_perfil::<id>`/`pg_diag::<id>`), diagnóstico por upload/assistente/importação, plano de
  trabalho, artefatos, dossiê. IA (Claude API direto do navegador, chave em `pg_apikey`) é
  **opcional** — os documentos saem completos sem ela.
- **CLI Python** — `coletor.py` (varredura do site, zero tokens), `analisador.py` (docs+site →
  `analise.json`, Opus), `gerador.py` (kit .docx: `--analise`/`--diagnostico`, `--alvo`,
  `--acao`, `--sem-minutas`, `--dry-run`).

## Templates (`modelos/*.md`) — convenções de conteúdo

Aprofundados em jul/2026 para saírem **prontos para uso** (determinísticos, sem IA):

- **Normativos** (2.4, 2.7, 2.9–2.15, 1.5, 1.6, 2.5, 2.6): texto integral com prazos, ritos e
  anexos prontos para assinar. Minutas de ato normativo levam blockquote `> ⚠`.
- **Manuais** (1.1, 1.2): todos os fluxos redigidos por extenso — **não** reintroduzir stubs
  do tipo `[PREENCHER: fluxo local]`.
- **Relatórios/planos/controles** (1.3, 1.4, 2.1–2.3, 2.8, 2.12, 2.16, 3.1, 3.2):
  redação-modelo pré-escrita nas seções de análise e tabelas pré-preenchidas com conteúdo
  típico; anexos (declaração de inexistência, declaração LC 64/1990, notificações).
- `[PREENCHER: …]` **apenas** para dados que só o RPPS possui; valores de referência sempre
  marcados como **sugestão** (ex.: `**[45] dias**`). Tokens de perfil substituídos
  automaticamente (`preencher_perfil` no gerador / `preencherPerfil` no app):
  `[PREENCHER: nome do RPPS]`, `[PREENCHER: nome do ente]`, `[PREENCHER: município/UF]`.
- Notas de exigibilidade inline: `_(Exigível a partir do Nível N)_`.
- Banner de revisão humana obrigatória é aplicado pelo app/gerador — não incluir no `.md`.
- Português formal do serviço público; base normativa citada (Lei 9.717/1998, Portaria MTP
  1.467/2022, Resolução CMN 5.272/2025, LC 95/1998, Lei 13.460/2017, LGPD, Lei 14.133/2021).

## Comandos úteis

```bash
python gerar_modelos_js.py                                  # regenera modelos.js (esperar 24/24)
python gerador.py --analise exemplo/analise.json --alvo 4 --saida /tmp/kit  # kit completo sem API
python coletor.py --site https://iprev.exemplo.sp.gov.br    # varredura zero tokens
```

No Windows, prefixar `PYTHONIOENCODING=utf-8` (o console cp1252 quebra em `→`/acentos).

## Convenções gerais

- Sem build/npm; dependências Python em `requirements.txt`.
- Português brasileiro em código, UI e commits.
- Toda minuta gerada exige revisão humana; nunca inventar dados do RPPS.
