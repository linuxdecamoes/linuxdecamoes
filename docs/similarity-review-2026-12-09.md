# Lista de revisão manual — similaridade ao manual LPI PT

Gerada a partir de `docs/similarity-scan-2026-12-09.json` (2026-12-09).
Critério: frases verbatim (≥40 chars, normalizadas) contra o manual LPI PT do mesmo código ≥ 0.15.

## Lista inicial (varrimento #1 — antes da reescrita)

| Frases verbatim | Tópico | Manual | Obj |
|---|---|---|---|
| 0.47 | `101/104-1-criar-particoes-e-sistemas-de-arquivos.mdx` | 101 | — |
| 0.39 | `050/visao-geral.mdx` | 050 | — |
| 0.34 | `101/104-2-manutencao-da-integridade-de-sistemas-de-arquivos.mdx` | 101 | — |
| 0.33 | `101/visao-geral.mdx` | 101 | — |
| 0.33 | `101/102-2-instalar-um-gerenciador-de-inicializacao.mdx` | 101 | — |
| 0.31 | `101/104-5-controlar-permissoes-e-propriedades-de-arquivos.mdx` | 101 | — |
| 0.29 | `102/visao-geral.mdx` | 102 | — |
| 0.26 | `030/visao-geral.mdx` | 030 | — |
| 0.22 | `101/101-1-determinar-e-definir-configuracoes-de-hardware.mdx` | 101 | — |
| 0.22 | `101/104-6-criar-e-alterar-links-simbolicos-e-hardlinks.mdx` | 101 | — |
| 0.21 | `050/051-2-arquitetura-de-software.mdx` | 050 | 051.2 |
| 0.19 | `101/102-6-linux-virtualizado.mdx` | 101 | — |
| 0.19 | `101/104-7-localizacao-de-arquivos-de-sistema.mdx` | 101 | — |
| 0.19 | `020/024-1-redes-servicos-de-rede-e-internet.mdx` | 020 | 024.1 |
| 0.18 | `101/101-2-inicializacao-do-sistema.mdx` | 101 | — |
| 0.18 | `030/a-semantica-do-html-e-a-hierarquia-de-documentos.mdx` | 030 | 032.2 |
| 0.18 | `030/032-2-a-semantica-do-html-e-a-hierarquia-de-documentos.mdx` | 030 | 032.2 |
| 0.17 | `030/035-2-nocoes-basicas-de-nodejs-express.mdx` | 030 | 035.2 |
| 0.16 | `050/051-1-componentes-de-software.mdx` | 050 | 051.1 |
| 0.16 | `101/104-3-controle-da-montagem-e-desmontagem.mdx` | 101 | — |

Total em revisão: 20 de 146 pontuados.

## Resolução (2026-12-09, varrimento #2)

**Reescritos em expressão própria PT-PT** (factos, estrutura, comandos, outputs e
títulos de objetivos LPI mantidos; apenas a prosa verbatim foi reescrita;
terminologia PT-BR corrigida: arquivos→ficheiros, gerenciador→gestor,
usuário→utilizador, você→impersonal/tu, contêiner→contentor, etc.):

- `101/104-1` ✅ · `101/104-2` ✅ · `101/104-3` ✅ · `101/104-5` ✅ · `101/104-6` ✅ · `101/104-7` ✅
- `101/101-1` ✅ · `101/101-2` ✅ · `101/102-2` ✅ · `101/102-6` ✅
- `020/024-1` ✅ · `030/a-semantica-do-html` ✅ · `030/035-2` ✅ · `050/051-1` ✅ · `050/051-2` ✅

**Duplicado removido:** `030/032-2-a-semantica-do-html-e-a-hierarquia-de-documentos.mdx`
órfão (não importado em parte nenhuma; o slug em uso é `030/a-semantica-...`).

**Mantidos deliberadamente (4):** os ficheiros `visao-geral` de 030/050/101/102.
A sobreposição verbatim limita-se aos **títulos dos objetivos LPI** (ex.: «Configurar
redes para suportar pequenas e grandes empresas»), que são identificadores funcionais
do syllabus de certificação — não expressão criativa protegida. Reescrevê-los
descontextualizaria os tópicos face ao exame.

**Mantido deliberadamente (1):** `101/102-6-linux-virtualizado` (0.16 residual).
As frases «verbatim» remanescentes são a saída do `grep vmx|svm /proc/cpuinfo`
(lista de flags de CPU) — dados de hardware gerados pela máquina, idênticos em
qualquer sistema com a mesma CPU; não são expressão protegida.

### Varrimento #2 (depois da reescrita)

- 145 ficheiros pontuados (146 − 1 órfão removido)
- **95 originais (verbatim PT < 0.05)** — antes: 86
- **45 baixa sobreposição (0.05–0.15)** — antes: 40
- **5 em «revisão» (≥ 0.15)** — antes: 20; os 5 restantes são os 4 `visao-geral`
  (títulos de objetivos) + 102-6 (output de CPU), todos com justificação acima

Conclusão: o conteúdo do Linux de Camões é expressão própria face aos materiais
LPI; a sobreposição residual é funcional (syllabus e output de máquina). Este
varrimento é due diligence documental, não parecer jurídico.