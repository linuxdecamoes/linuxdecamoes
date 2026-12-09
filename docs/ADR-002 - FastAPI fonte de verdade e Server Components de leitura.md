---
tipo: adr
titulo: "ADR-002: Estratégia de dados do dashboard — FastAPI como fonte de verdade, Server Components como camada de leitura"
projeto: Linux de Camões
data_criacao: 2026-12-09
estado: aceita
supersedes: ""
---

# ADR-002 — Estratégia de dados: FastAPI fonte de verdade + Server Components de leitura

**Estado:** ✅ Aceita · **Data:** 2026-12-09 · **Decisores:** Tech Lead + Equipa

## Contexto

O dashboard e as páginas autenticadas (`/dashboard`, `/dashboard/study`,
`/dashboard/quizzes`, `/lab`) precisam de dados do utilizador: progresso de
tópicos, quizzes (SM-2), sequência de estudo, tarefas de laboratório. Havia
três caminhos possíveis para esta camada de dados:

| Caminho | Stack | Risco |
|---------|-------|-------|
| **A** ✅ | FastAPI (PostgreSQL) como única fonte de verdade; Next.js Server Components leem via `lib/api.ts` e passam por props | Baixo |
| B | Next.js com a sua própria BD (ex.: Drizzle/Prisma no lado Next), FastAPI só para RAG | Alto: duas fontes de verdade para o mesmo progresso |
| C | Client Components com fetch direto à API em todas as páginas | Médio: flash de carregamento, dados fora do SSG, mais JS no cliente |

Factores do projecto que pesam: custo zero (uma BD, um backend), auth já
resolvida no Next com Clerk (middleware + `auth()` server-side), build SSG de
137 páginas no CI, e o Terminal Lab que exige WebSockets e Docker Engine API —
coisas que o Next não deve fazer.

## Decisão

Adotar o **caminho A**, com quatro regras operacionais:

1. **FastAPI + PostgreSQL são a única fonte de verdade** de todo o dado
   mutável do utilizador (progresso, quizzes, resultados, `lab_task_progress`).
   O Next nunca escreve nem guarda cópias disso.
2. **Server Components como camada de leitura.** Páginas autenticadas chamam
   `auth()` (Clerk) e depois `lib/api.ts` com o JWT/`userId` no servidor
   (`API_INTERNAL_URL` dentro da rede Docker); os dados vão **por props** aos
   componentes. Cartões do dashboard são Server Components puros (zero JS de
   fetch no cliente).
3. **Fetch no cliente só para acções interactivas** — e nunca para render
   inicial: verificação de tarefas do lab (`POST /api/lab/tasks/{id}/check`),
   terminal (WebSocket) e retry de estados com erro. O base URL vem de
   `/api/config` em runtime (`NEXT_PUBLIC_API_URL` no browser).
4. **Cache por natureza do dado:** conteúdo dos manuais = build-time (MDX
   commitado, SSG); catálogos públicos = `revalidate` longo (ex.: 3600 s);
   dados do utilizador = `cache: "no-store"` (sempre frescos, nunca partilhados
   entre sessões).

### Justificação

1. **Uma fonte de verdade.** O progresso de estudo é escrito em sítios
   diferentes (quizzes, lab, tópicos) mas lido por vários ecrãs; duplicar a
   escrita/leitura no Next (caminho B) criaria deriva garantida.
2. **Auth boundaries limpos.** O gating Clerk acontece no servidor
   (`redirect("/sign-in")`); o token viaja server→backend sem passar pelo
   browser para dados de render, e só o JWT de sessão (60 s) vai para acções
   interactivas — o backend valida via JWKS (fail-closed).
3. **SSG e SEO intactos.** As páginas públicas continuam 100% estáticas; as
   autenticadas são dinâmicas por natureza e não devem entrar no SSG.
4. **Orçamento de bundle.** Zero libs de data-fetching no cliente (sem React
   Query/SWR): o padrão props-from-server chega e alinha com a ADR-001
   (runtime mínimo).
5. **O backend já tem tudo.** RAG, Docker Engine API (sandbox), SM-2 e a BD
   vivem no FastAPI; mover dados para o Next significaria mover negócio, não
   dados.

## Consequências

- ✅ **Positivas:** um só esquema de BD; páginas públicas SSG; cartões do
  dashboard sem JS de fetch; erros de rede visíveis no servidor (logs do
  contentor) e não só na consola do browser.
- ⚠️ **Negativas:** cada página autenticada paga uma ida ao backend no
  render (sem CDN cache para dados de utilizador — inevitável e correcto);
  o `lib/api.ts` tem de manter os tipos espelhados dos schemas Pydantic
  (risco de deriva: mitigado por revisão nos PRs que tocam a API).
- 📌 **Regra de ouro:** se um cartão precisar de dado do utilizador, recebe-o
  **por props** do Server Component da página; se escrever/mutar, é acção
  interactiva com JWT de sessão — nunca um fetch de render no cliente.
- 📌 **Exceção documentada:** `/lab` combina as duas camadas (fetch server-side
  para o catálogo+progresso inicial; verificação interativa no cliente) porque
  a verificação depende da sandbox viva do utilizador, não de um snapshot.

## Conformidade

- ✅ `frontend/src/lib/api.ts` é o único cliente HTTP do servidor; `API_INTERNAL_URL`
  nunca é exposta ao browser (não é `NEXT_PUBLIC_`).
- ✅ Cartões do dashboard (`terminal-card`, `streak-card`, `quizzes-card`,
  `study-card`, `manuals-card`, `chat-card`): sem `"use client"`, sem fetch.
- ✅ Dados de utilizador com `cache: "no-store"`; manuais com SSG/revalidate.