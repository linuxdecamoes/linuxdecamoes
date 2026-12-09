# Varrimento de similaridade — conteúdo Linux de Camões vs manuais oficiais LPI

- **Data:** 2026-12-09 · **Tópicos analisados:** 145
- **Fonte:** PDFs oficiais LPI (`learning.lpi.org/pdfstore/`), EN e PT, por manual (texto integral).
- **Método:** 5-gramas normalizados (minúsculas, sem acentos) + frases verbatim ≥40 chars, contra o manual completo do código do tópico.
- **Cobertura:** 145/145 tópicos pontuados.
- **Flag ≥0.15 de 5-gramas sobrepostos:** 52 tópicos.
- **Nota 0.05–0.15:** 57 tópicos.

## Tópicos com sobreposição mais alta

| Tópico | Obj | worst 5-gramas | verbatim frases |
|---|---|---|---|
| `frontend\src\content\manuals\050\054-3-conformidade-e-reducao-de-riscos.mdx` | 054.3 | 0.401 | 0.127 |
| `frontend\src\content\manuals\050\054-2-modelos-de-negocios-para-prestadores-de-servicos.mdx` | 054.2 | 0.377 | 0.119 |
| `frontend\src\content\manuals\050\053-2-licencas-creative-commons.mdx` | 053.2 | 0.356 | 0.064 |
| `frontend\src\content\manuals\020\022-1-criptografia-e-pki.mdx` | 022.1 | 0.341 | 0.113 |
| `frontend\src\content\manuals\050\053-1-conceitos-de-licencas-de-conteudo-aberto.mdx` | 053.1 | 0.321 | 0.108 |
| `frontend\src\content\manuals\050\054-1-modelos-de-negocios-para-desenvolvimento-de-software.mdx` | 054.1 | 0.320 | 0.087 |
| `frontend\src\content\manuals\101\102-4-gerenciamento-de-pacotes-do-debian.mdx` | None | 0.309 | 0.104 |
| `frontend\src\content\manuals\050\051-3-computacao-local-e-em-nuvem.mdx` | 051.3 | 0.301 | 0.087 |
| `frontend\src\content\manuals\020\022-4-criptografia-de-armazenamento.mdx` | 022.4 | 0.291 | 0.084 |
| `frontend\src\content\manuals\020\023-2-seguranca-de-aplicativos.mdx` | 023.2 | 0.290 | 0.073 |
| `frontend\src\content\manuals\101\103-1-trabalho-na-linha-de-comando.mdx` | None | 0.289 | 0.143 |
| `frontend\src\content\manuals\050\056-3-ferramentas-de-comunicacao-e-colaboracao.mdx` | 056.3 | 0.289 | 0.110 |
| `frontend\src\content\manuals\050\056-1-ferramentas-de-desenvolvimento.mdx` | 056.1 | 0.283 | 0.095 |
| `frontend\src\content\manuals\020\021-1-objetivos-funcoes-e-atores.mdx` | 021.1 | 0.282 | 0.062 |
| `frontend\src\content\manuals\050\056-2-gestao-do-codigo-fonte.mdx` | 056.2 | 0.271 | 0.060 |

## Tópicos sem fonte comparável


## Leitura

- Sobreposição baixa (<0.05) = expressão própria; factos/sílabo partilhados não contaminam a métrica.
- Flag ≥0.15 exige revisão manual (pode ser coincidência de tabelas/listas curtas, ou cópia real).
- Comparar contra o manual inteiro inflaciona ligeiramente a métrica (tema comum), mas é o teste conservador correcto.
- Este varrimento é due diligence documental, não parecer jurídico.
