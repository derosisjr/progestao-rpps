# Pró-Gestão RPPS

Ferramenta de diagnóstico e suporte à certificação **Pró-Gestão RPPS** (Portaria MTP/MF 1.467/2022, Manual v4.1).

Desenvolvida para assessorias previdenciárias que atendem Regimes Próprios de Previdência Social municipais e estaduais.

## O que faz

- **Diagnóstico guiado**: wizard passo a passo com as 24 ações × 4 níveis de aderência do Manual v4.1
- **Análise com IA**: envia documentos do RPPS (PDFs, planilhas) + catálogo do site → Claude analisa e sugere o nível de cada ação
- **Varredura do site**: coletor determinístico (zero tokens) cataloga os 18 itens do rol de transparência (ação 2.8) e baixa documentos pertinentes
- **Kit de minutas**: gera minutas Word (.docx) das ações com lacuna — política de investimentos, código de ética, regimentos, manuais, etc.
- **Dossiê de evidências**: relatório baixável com as evidências mapeadas por ação
- **Múltiplos clientes**: gerencie vários RPPS em paralelo, cada um com seu diagnóstico

## App online

**[derosisjr.github.io/progestao-rpps](https://derosisjr.github.io/progestao-rpps)**

Funciona direto no navegador. Para a análise com IA é necessária uma chave da [Anthropic API](https://console.anthropic.com).

## Uso local

```bash
# Clone o repositório
git clone https://github.com/derosisjr/progestao-rpps
cd progestao-rpps

# Abra o app no navegador
start index.html          # Windows
open index.html           # Mac
```

Não há dependências de build. O app roda como arquivo estático.

## Varredura do site do RPPS (Python, zero tokens)

```bash
pip install -r requirements.txt

# Catalogar o site e baixar documentos pertinentes
python coletor.py --site https://iprev.exemplo.sp.gov.br

# Saída: coleta-site/catalogo-site.json + coleta-site/docs-site/*.pdf
# Arraste esses arquivos na aba "Análise" do app para usar como contexto
```

## Análise completa via linha de comando

```bash
# Coleta + análise IA em uma chamada
python analisador.py --site https://iprev.exemplo.sp.gov.br --saida analise.json

# Prévia sem chamar a API (coleta de graça + mostra o que iria ao modelo)
python analisador.py --site https://iprev.exemplo.sp.gov.br --dry-run

# Importe analise.json no app (botão "Importar JSON")
```

## Geração de minutas Word

```bash
# A partir de uma análise existente, gera kit com minutas das ações com lacuna
python gerador.py --analise analise.json --alvo 2 --saida kit-certificacao/

# Opções
python gerador.py --analise analise.json --acao 2.6   # só uma ação
python gerador.py --analise analise.json --sem-minutas # só dossiê + plano
```

## Análise na nuvem (GitHub Actions)

Sem precisar instalar Python. Acesse **Actions → Análise de RPPS (nuvem)** e informe a URL do RPPS.

Pré-requisito: adicione `ANTHROPIC_API_KEY` em **Settings → Secrets → Actions** deste repositório.

O resultado fica disponível como artefato para download por 30 dias.

## Referências

- [Manual Pró-Gestão RPPS v4.1 (MTP/MF)](https://www.gov.br/previdencia/pt-br/assuntos/previdencia-no-servico-publico/materiais-de-apoio-apos/progestao/manual-progestao)
- [Portaria MTP/MF 1.467/2022](https://www.in.gov.br/en/web/dou/-/portaria-conjunta-mtp/mf-n-1.467-de-22-de-dezembro-de-2022)
