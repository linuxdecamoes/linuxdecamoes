# Contribuir para o Linux de Camões

Obrigado pelo teu interesse em melhorar o **Linux de Camões** — uma plataforma
open-source de aprendizagem e prática de administração de sistemas Linux, com
manuais originais em português europeu, quizzes de repetição espaçada e um
terminal sandbox no browser.

## Como contribuir

1. **Abre uma issue** antes de trabalho grande (bug, feature ou conteúdo):
   descreve o problema ou a proposta e o contexto. É também o canal oficial de
   contacto do projeto (ver [`/privacidade`](https://linuxdecamoes.com/privacidade)).
2. Para correções pequenas (typos, exemplos quebrados, acessibilidade), um
   pull request direto é suficiente — abre a PR com descrição clara.
3. Consulta o [`readme/07-Roadmap.md`](readme/07-Roadmap.md) para ver o que
   está planeado e evita trabalho duplicado.

## Configuração de desenvolvimento

| Camada | Guia |
|--------|------|
| Visão geral | [`readme/01-Visao-Geral.md`](readme/01-Visao-Geral.md) |
| Backend (FastAPI + RAG) | [`readme/02-Backend.md`](readme/02-Backend.md) |
| Frontend (Next.js 16) | [`readme/03-Frontend.md`](readme/03-Frontend.md) |
| Base de dados | [`readme/04-Banco-de-Dados.md`](readme/04-Banco-de-Dados.md) |
| Docker | [`readme/05-Docker.md`](readme/05-Docker.md) |
| Deploy | [`readme/08-Deploy.md`](readme/08-Deploy.md) |

Requisitos rápidos: Python 3.12 (backend, `requirements.txt`), Node 20+
(frontend), PostgreSQL 16, e chaves de ambiente a partir de
`frontend/.env.example` / `.env.example` do backend (Clerk, Groq).

**Windows:** corre os scripts npm com `cmd /c "npm run ..."` — os `.ps1` estão
bloqueados pela execution policy.

## Convenções obrigatórias

- **Idioma:** português europeu em UI, commits e documentação (Norma 03).
- **Cores:** apenas tokens OKLCH de `:root` / `@theme inline`; zero cores ou
  sombras inline em `.tsx` (Norma 01).
- **Layout:** Bento Grid de 12 colunas; cada linha soma 12 em `lg` (Norma 02).
- **Animação:** CSS puro + SVG inline; zero dependências de runtime de
  animação (ADR-001).
- **Dados:** FastAPI/PostgreSQL é a fonte de verdade; Server Components são a
  camada de leitura; fetch no cliente só para acções interactivas (ADR-002).
- **Commits:** mensagem convencional (`feat`, `fix`, `refactor`, `chore`,
  `docs`) com descrição em PT-PT; uma tarefa atómica por commit.

## Verificação antes de propor

- `cmd /c "npm run lint"` e `cmd /c "npm run build"` no `frontend/`
  (o build SSG é a porta de integração).
- Alterações visuais: verificar no browser em ~1440 px e ~390 px.
- Backlog de conteúdo LPI (`Vault/` externo) está fora do âmbito deste repo.

## Licença e conteúdo

- Código: MIT (ver `LICENSE`).
- Conteúdo dos manuais: original, escrito em PT-PT pela equipa do projeto;
  marcas Linux Professional Institute / LPIC / Linux Essentials pertencem aos
  respetivos proprietários e são usadas em uso nominativo (preparação para
  exames), sem afiliação.
