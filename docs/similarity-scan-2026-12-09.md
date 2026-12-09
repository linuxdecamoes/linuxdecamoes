# Varrimento de similaridade — conteúdo Linux de Camões vs manuais oficiais LPI

- **Data:** 2026-12-09 · **Tópicos analisados:** 146
- **Fonte:** PDFs oficiais LPI (`learning.lpi.org/pdfstore/`), EN e PT, por manual (texto integral).
- **Método:** 5-gramas normalizados (minúsculas, sem acentos) + frases verbatim ≥40 chars, contra o manual completo do código do tópico.
- **Cobertura:** 146/146 tópicos pontuados.
- **Flag ≥0.15 de 5-gramas sobrepostos:** 63 tópicos.
- **Nota 0.05–0.15:** 47 tópicos.

## Tópicos com sobreposição mais alta

| Tópico | Obj | worst 5-gramas | verbatim frases |
|---|---|---|---|
| `frontend\src\content\manuals\101\104-1-criar-particoes-e-sistemas-de-arquivos.mdx` | None | 0.483 | 0.471 |
| `frontend\src\content\manuals\050\051-2-arquitetura-de-software.mdx` | 051.2 | 0.480 | 0.210 |
| `frontend\src\content\manuals\020\024-1-redes-servicos-de-rede-e-internet.mdx` | 024.1 | 0.463 | 0.186 |
| `frontend\src\content\manuals\101\101-1-determinar-e-definir-configuracoes-de-hardware.mdx` | None | 0.431 | 0.220 |
| `frontend\src\content\manuals\050\054-3-conformidade-e-reducao-de-riscos.mdx` | 054.3 | 0.401 | 0.127 |
| `frontend\src\content\manuals\050\054-2-modelos-de-negocios-para-prestadores-de-servicos.mdx` | 054.2 | 0.377 | 0.119 |
| `frontend\src\content\manuals\050\051-1-componentes-de-software.mdx` | 051.1 | 0.359 | 0.163 |
| `frontend\src\content\manuals\101\104-2-manutencao-da-integridade-de-sistemas-de-arquivos.mdx` | None | 0.359 | 0.341 |
| `frontend\src\content\manuals\050\053-2-licencas-creative-commons.mdx` | 053.2 | 0.356 | 0.064 |
| `frontend\src\content\manuals\101\104-5-controlar-permissoes-e-propriedades-de-arquivos.mdx` | None | 0.352 | 0.312 |
| `frontend\src\content\manuals\101\101-2-inicializacao-do-sistema.mdx` | None | 0.347 | 0.184 |
| `frontend\src\content\manuals\020\022-1-criptografia-e-pki.mdx` | 022.1 | 0.341 | 0.113 |
| `frontend\src\content\manuals\101\104-6-criar-e-alterar-links-simbolicos-e-hardlinks.mdx` | None | 0.337 | 0.217 |
| `frontend\src\content\manuals\101\102-2-instalar-um-gerenciador-de-inicializacao.mdx` | None | 0.331 | 0.333 |
| `frontend\src\content\manuals\050\053-1-conceitos-de-licencas-de-conteudo-aberto.mdx` | 053.1 | 0.321 | 0.108 |

## Tópicos sem fonte comparável


## Leitura

- Sobreposição baixa (<0.05) = expressão própria; factos/sílabo partilhados não contaminam a métrica.
- Flag ≥0.15 exige revisão manual (pode ser coincidência de tabelas/listas curtas, ou cópia real).
- Comparar contra o manual inteiro inflaciona ligeiramente a métrica (tema comum), mas é o teste conservador correcto.
- Este varrimento é due diligence documental, não parecer jurídico.
