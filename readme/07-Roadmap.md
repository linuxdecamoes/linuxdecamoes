# Roadmap — Projeto Linux de Camões

> Última atualização: 2026-12-10 (plano dashboard+guia IA; fecho do backlog) · Estado real do projeto, sem embellishment.

---

## Estado Atual

| Fase | Estado | Descrição | Notas |
|------|--------|-----------|-------|
| 0 — Cofre de Contexto | ✅ | Vault Obsidian criado como memória central do projeto | Definição de `agents.md` como system-prompt supremo; normas 01–03 estabelecidas; convenções bidirecionais `[[ ]]` ativas |
| 1 — Init Repo | ✅ | Setup do repositório `linuxdecamoes/` | Next.js 16.2.10 (App Router, Turbopack) + Clerk + shadcn/ui (estilo `base-nova`); `AGENTS.md` do frontend com aviso "NOT the Next.js you know" |
| 2 — Frontend Base | ✅ | Layout, auth e dashboard operacionais | Tokens OKLCH em `@theme inline` (Norma 01); Bento Grid 12 colunas (Norma 02); cartões Manuais/Streak/Quizzes/Chat; rota `/lab` esboçada; landing page com glassmorphism sticky header + footer Bento |
| 3 — Backend API | ✅ | API REST + pipeline de dados | FastAPI (Python 3.12) + SQLAlchemy/SQLModel + Alembic; PostgreSQL operacional; endpoints `/api/search`, `/api/chat`; CORS configurado |
| 4 — RAG | ✅ | IA generativa integrada | FAISS + `paraphrase-multilingual-MiniLM-L12-v2` (384 dims) + Groq (`openai/gpt-oss-20b`); 114 tópicos LPI → 1831 chunks; pipeline em `../rag/pipeline.py` |
| 5 — Quizzes | ✅ | Sistema de quizzes completo, dados a 100% | Código: API client (`lib/api.ts`), endpoint geração LLM, quiz-taker interativo, QuizzesCard, spaced repetition SM-2. **Dados:** 92/92 tópicos gerados (460 quizzes). Concluído 2026-07-23. |
| 6 — Deploy Automático | ✅ | CI/CD GitHub → VPS configurado | Workflow `deploy.yml` (verify: lint+build → deploy: SSH); Vault removido do build docker (os `.mdx` estão commitados); branch canónica `master`; backups (cron + S3 + restore). Concluído 2026-08-01 — ver [[08-Deploy]]. |
| 7 — Terminal Lab (Sandbox Linux) | 🟡 Em implementação | Sandbox Linux por utilizador no browser: contentor Docker efémero por sessão, terminal xterm.js ⇄ WebSocket ⇄ FastAPI, JWT Clerk obrigatório. Substitui a ideia original "Terminal K8s" (fora de âmbito). | Ramo `feat/terminal-sandbox-linux`; spec `docs/superpowers/specs/2026-12-09-terminal-sandbox-linux-design.md` |

---

## Pendentes (priorizados)

### 🔴 Alta prioridade

| # | Item | Descrição | Complexidade | Dependências |
|---|------|-----------|:------------:|--------------|
| 1 | **Fase 6 — Quizzes (dados)** | Cobertura real medida 2026-12-10 na BD de produção: **86/114 tópicos** com quiz (o «92/92, 460 quizzes» anterior estava desatualizado). 28 tópicos sem quiz em geração na VPS (`backend/scripts/generate_all_quizzes.py`, idempotente — salta tópicos já completos); modelo de geração agora configurável por env (`GROQ_QUIZ_MODEL`, default `openai/gpt-oss-20b`) com fallback `llama-3.1-8b-instant` para escapar a rate limits | 🟡 Média | Chave Groq válida (dono) — ver incidentes 2026-12-10 |
| 2 | ~~**Bugs do dashboard**~~ | ~~Corrigir cartão Streak~~ — **Corrigido 2026-12-09**: timeline do cartão agora reflete dias reais de estudo (`study_dates` do backend = união de quizzes + tarefas de lab, últimos 30 dias); corrigido bug pré-existente que partia todo o endpoint de progresso (datetime aware vs colunas naive — o `catch` silencioso escondia o erro: hero em «—») | ~~🟢 Baixa~~ | ✅ |
| 3 | ~~**Fase 7 — Terminal Lab**~~ | **Concluída 2026-12-10.** Sandbox + terminal E2E verificados; D13 assistente de tarefas MVP (3 objectivos × 5 tarefas verificáveis na sandbox, progresso persistido); deploy de produção com imagem sandbox + JWKS; headers de upgrade WS aplicados no NGINX (handshake 101 verificado); cert da origem renovado até 2027-03-10 + renovação automática reparada (webroot ACME); `http://` → 301 nos dois domínios | ~~🟠 Alta~~ | ✅ |
| 4 | ~~P0 — Licença conteúdo LPI~~ → **P2 — Autoria declarada e provada** | Dono confirma autoria própria; varrimento de similaridade executado duas vezes (`scripts/similarity_scan.py` vs PDFs oficiais LPI EN+PT): 95/145 tópicos originais, 45 baixa sobreposição, 5 residuais justificados (títulos de objetivos + output de máquina); 16 tópicos flags reescritos em expressão própria PT-PT (2026-12-09). Ver `docs/similarity-review-2026-12-09.md` | 🟢 Baixa | — (pendente só carta opcional à LPI) |
| 5 | **Auditoria SEO/Growth — em execução** | Plano A–G: `docs/superpowers/specs/2026-12-09-audit-estrategico-seo-growth-design.md`. Executado 2026-12-09: D1 (varrimento + reescrita), D5 marca («Sandbox Linux», zero «Kubernetes» na UI), D6 (114/114 títulos ≤ 60 chars), D7 (SearchAction `/manuals?q=` funcional), **D13 MVP** (assistente de tarefas verificáveis no `/lab`, E2E verificado; pendentes do item: streaks, OG image, medição). Pendente: D4 (GSC + analytics), deploy Fase 7 (D5). 2026-12-10: diagnóstico GSC completo (spec `2026-12-10-diagnostico-gsc-limpeza-seo-design.md`) — 72/124 URLs do sitemap indexadas, impressões a subir (4→17→31); limpeza SEO executada (noindex dashboard/lab, lastmod real do sitemap). Pendente: reenvio de sitemap no GSC. 2026-12-10: lista dos 106 404 obtida (capturas do dono) e diagnosticada — 105 são URLs legadas fora do site atual (crawl completo do sitemap: zero hrefs suspeitos; o Google abandona-as com o tempo) e 1 é `/cdn-cgi/l/email-protection` da obfuscação de emails da Cloudflare (links quebrados até para humanos + exemplo de código em 030 partida); correção = desligar «Email Address Obfuscation» no zone linuxdecamoes.com (operação do dono). Limpeza de alegações de oficialidade + 26 MDX órfãos; nomes dos módulos mantidos e Fase «LPIC-2» mantém «Em planeamento» (decisão do dono). | 🟠 Alta | GSC + analytics privativo (D4) |
| 6 | **Dashboard profissional + aprendizagem guiada por assistente IA** | Pedido do dono 2026-12-10: dashboard mais profissional (CTA «Continuar», progresso por manual, fila de acções, heatmap 30 dias, onboarding) + ensinamento guiado no `/lab` como chat passo a passo (tutor socrático fundamentado no RAG, dicas graduadas, validação na sandbox, thread persistido). Spec `docs/superpowers/specs/2026-12-10-dashboard-profissional-e-aprendizagem-guiada-design.md` + plano `docs/superpowers/plans/2026-12-10-dashboard-profissional-e-aprendizagem-guiada.md` (fases F0–F5). Fase 0 (backlog) executada 2026-12-10 | 🟠 Alta | Fase 0 ✅ / arranque F1 pendente |

### 🟠 Média prioridade

| # | Item | Descrição | Complexidade | Dependências |
|---|------|-----------|:------------:|--------------|
| 4 | ~~**Acessibilidade**~~ | ~~`focus-visible:` ring nos cartões-click do dashboard~~ — **Concluído 2026-12-09** (anel nos 5 cartões + D8 contraste: tokens `*-text` dos acentos ≥4.5:1) | ~~🟢 Baixa~~ | ✅ |
| 5 | ~~**ADR-002**~~ | ~~Documentar estratégia de dados do dashboard~~ — **Publicado 2026-12-09**: `docs/ADR-002 - FastAPI fonte de verdade e Server Components de leitura.md` | ~~🟡 Média~~ | ✅ |
| 6 | **Breakpoints** | Decidir teto 1920px vs breakpoints explícitos para 2K/4K; impacto no design system e nos componentes shadcn | 🟢 Baixa | Discussão de produto; sem dependências técnicas |
| 7 | ~~**D9 — CONTRIBUTING + issues**~~ | ~~Visibilidade de contribuição~~ — **Concluído 2026-12-10**: `CONTRIBUTING.md` criado (fluxo, setup, convenções, verificação, licença); issues do GitHub ativadas no repo (também destrava o canal RGPD de `/privacidade`, que linca para issues) | ~~🟢 Baixa~~ | ✅ |

### 🟢 Baixa prioridade

| # | Item | Descrição | Complexidade | Dependências |
|---|------|-----------|:------------:|--------------|
| 8 | ~~**Design system `/lab`**~~ | ~~Substituir cor hardcoded `#0E1525` por tokens OKLCH~~ — **Concluído 2026-12-09** (Fase 7: tema via tokens `--terminal-*`) | ~~🟢 Baixa~~ | ✅ |
| 9 | **pgvector** | Migrar FAISS → PostgreSQL + pgvector para persistência de embeddings; manter pipeline atual funcional durante transição | 🟠 Alta | pgvector instalado no PostgreSQL; reindexação dos 1831 chunks |

---

## Decisões Recentes

Resumo das últimas entradas do histórico (`agents.md` §8.2):

### Deploy Automático GitHub → VPS (2026-08-01)

CI/CD com GitHub Actions: `verify` (lint + build do frontend, 132 páginas SSG) → `deploy` (SSH à VPS → `git reset --hard` + `docker compose up --build -d`). O build docker deixou de depender do Vault externo (`../Vault`) — os 146 `.mdx` estão commitados em `frontend/src/content/manuals/`. Branch canónica `master`; workflow resiliente a secrets não configurados (job `deploy` é ignorado via `github.secret_source` até existirem secrets do repo). Guia completo em `readme/08-Deploy.md`. Backups: cron diário 03:00 + upload S3 + restauro. *Pendente do utilizador:* criar a chave SSH `github_actions` na VPS e configurar os secrets do GitHub.

> Spec: `docs/superpowers/specs/2026-08-01-deploy-automatico-vps-design.md` · Plano: `docs/superpowers/plans/2026-08-01-deploy-automatico-vps.md`

### Polimento premium do template MDX (2026-07-22)

Pipeline reescrito para MDX puro com remark-gfm (tabelas), remark-callout (`[!note/tip/warning/danger]` → `<Callout>`) e rehype-slug (anchors TOC). 19 tokens OKLCH adicionados (callout, terminal, tabela, hero). 119 ficheiros `.mdx` regerados. Stack `react-markdown` removida. Commits `41cb483`→`158d72e`.

> Spec: `frontend/docs/superpowers/specs/2026-07-22-mdx-template-premium-polish-design.md`

### Redesign `/manuals` (2026-07-21)

Layout 3-zone (TOC sticky esquerda + Conteúdo central + Meta sticky direita, ≥1280px). CommandTable interativa auto-detectada com heurística header/inlineCode (`is-command-table.ts`). TOC scroll-spy via IntersectionObserver + ReadingProgress. Única nova dep runtime: `gray-matter` (build-time, não viola ADR-001). 11 commits no ramo `master`.

> Spec: `docs/superpowers/specs/2026-07-21-manuals-redesign-design.md`

### Landing page redesign (2026-07-17)

Header sticky glassmorphism (Navigation Menu desktop + Sheet mobile + GitHub icon + CTA). Hero polido (responsive 320px→4K). Footer Bento/Grid 4 colunas. Shadcn MCP configurado em `opencode.json`.

### Críticos do design system (2026-07-17)

Três correções fundamentais no mesmo dia: (1) tokens OKLCH migrados para `@theme inline`, eliminado `oklch()` inline dos 7 cartões Bento; (2) buraco de 4 colunas da Bento corrigido (Manuais+Streak → 6+6); (3) naming unificado "Linux de Camões" (KubeAI extinto), norma PT-PT estabelecida.

---

## Critérios de Sucesso

### Prioridade Alta — MVP funcional

- [x] **Quizzes completos**: 92/92 tópicos com quizzes gerados; quiz-taker funcional com spaced repetition SM-2
- [x] **Dashboard sem bugs**: cartão Streak reflete dados reais (quizzes + lab); endpoint de progresso corrigido (naive/aware)

### Prioridade Média — Qualidade e documentação

- [x] **ADR-002 publicado**: `docs/ADR-002 - FastAPI fonte de verdade e Server Components de leitura.md`
- [x] **Acessibilidade básica**: cartões do dashboard com `focus-visible` (anel ring); contraste AA dos acentos como texto (tokens `*-text`, D8)
- [ ] **Breakpoints definidos**: política de responsive para ecrãs ≥1920px documentada no design system

### Prioridade Baixa — Refinamento

- [ ] **Zero hardcoded colors**: `/lab` migrado para tokens OKLCH; exceção da Norma 01 eliminada
- [ ] **pgvector operacional**: embeddings persistidos em PostgreSQL; FAISS descontinuado
- [ ] **Design system consistente**: todos os componentes seguem normas 01–03 sem exceções

---

## Referências

| Documento | Localização | Relevância |
|-----------|-------------|------------|
| agents.md §8.1 | `agents.md` (raiz) | Fases do projeto e estado atual |
| agents.md §8.2 | `agents.md` (raiz) | Histórico de ações e decisões |
| agents.md §10 | `agents.md` (raiz) | Próximos passos (pendentes) |
| ADR-001 | `docs/ADR-001 - Abordagem A - CSS puro e SVG inline.md` | Decisão: zero deps de runtime para animação |
| Norma 01 | `docs/Norma 01 - Sistema de Tokens e Cores.md` | Tokens OKLCH, `@theme inline`, zero inline |
| Norma 02 | `docs/Norma 02 - Layout Bento e Grelha.md` | Bento Grid 12 colunas, regra de soma |
| Norma 03 | `docs/Norma 03 - Identidade de Marca e Comentários.md` | "Linux de Camões", PT-PT, KubeAI extinto |
| Design System | `docs/Design System - OKLCH, Grid e Responsividade.md` | Referência visual e tokens |
| Arq. Manuais | `docs/Arquitetura dos Manuais.md` | Pipeline de manuais, MDX, redesign |
| Plan Fase 6 | `docs/plans/2026-07-17-fase6-quizzes.md` | Plano de implementação dos quizzes |
| Spec MDX Premium | `docs/superpowers/specs/2026-07-22-mdx-template-premium-polish-design.md` | Polimento do pipeline MDX |
| Spec Manuals Redesign | `docs/superpowers/specs/2026-07-21-manuals-redesign-design.md` | Layout 3-zone, TOC scroll-spy |

---

> **Nota:** este roadmap é um documento vivo. Atualizar sempre que uma fase
> mudar de estado ou uma decisão for tomada. O Vault Obsidian é a fonte de
> verdade — este ficheiro é um espelho para navegação rápida.
