# Plano — Dashboard profissional + Aprendizagem guiada por assistente IA

- **Data:** 2026-12-10
- **Spec:** `docs/superpowers/specs/2026-12-10-dashboard-profissional-e-aprendizagem-guiada-design.md`
- **Regra de execução:** uma fase = um commit atómico (ou vários, se indicado),
  verificado antes do push; push a `master` dispara o CI/CD (verify lint+build →
  deploy). PT-PT em tudo (Norma 03).

---

## Fase 0 — Fecho do backlog do roadmap (executado 2026-12-10)

- [x] Issues do GitHub **ativadas** no repo (`gh repo edit --enable-issues`) —
  sem elas o canal RGPD publicado em `/privacidade` (links para issues) apontava
  a uma página desativada; corrige também a base do D9.
- [x] `CONTRIBUTING.md` criado (D9): fluxo de contribuição, setup, convenções
  (Normas 01–03, ADR-001/002), verificação, licença.
- [x] Cobertura real de quizzes medida na BD de produção: **86/114 tópicos**
  (o «92/92» do roadmap estava desatualizado); 28 topicos sem quiz listados.
- [x] `rag/llm.py`: modelo de geração de quizzes configurável por env
  (`GROQ_QUIZ_MODEL`, default `openai/gpt-oss-20b`) para permitir o fallback
  `llama-3.1-8b-instant` sem tocar no código.
- [x] Geração dos 28 quizzes arrancada na VPS (contentor backend, log
  `/tmp/quizgen-20261210.log`); confirmar 114/114 no fim e registar.
- [ ] **Bloqueado por chave Groq inválida (ação do dono):** a geração correu e
  **todos** os tópicos falharam com `401 Invalid API Key` — a chave no env do
  contentor está revogada/expirada (afeta também o chat de produção). O dono
  cria chave nova em console.groq.com, atualiza o env do backend na VPS e
  reinicia o contentor; depois reexecutar o script (idempotente — salta o que
  já tem quiz). O rate limit só volta a ser hipótese se a chave nova falhar.
- [ ] Confirmar cobertura final (114/114) e registar no roadmap + vault.

## Fase 1 — Dashboard profissional (UI + dados)

Objetivo: O1 da spec (§5). Commits: 2.

- [ ] **1.1 Backend:** alargar `GET /api/study/users/{clerk_id}/progress`
      (`backend/api/study.py`) com `per_manual` (progresso por manual),
      `queue` (quizzes devidos SM-2, tarefas de lab n/total + próxima, próximos
      tópicos) e `resume` (último ponto de paragem: tarefa/tópico/quiz).
      Verificar com curl autenticado + tipos em `lib/api.ts`.
- [ ] **1.2 Frontend:** reestruturar `frontend/src/app/(dashboard)/dashboard/page.tsx`
      + cartões: hero com CTA «Continuar»; cartão Manuais com barras por manual;
      linha de fila (Quizzes/Tarefas/Tópicos); heatmap 30 dias + streak;
      faixas Terminal/Chat com dados reais; onboarding checklist para conta sem
      atividade. Respeitar Norma 01/02 e ADR-001/002 (Server Components leem;
      sem fetch cliente).
- [ ] **1.3 Verificação:** `cmd /c "npm run lint"` + `build`; browser 1440 e
      390 (iframe same-origin para mobile); push e verificação em produção.

## Fase 2 — Tutor IA: API (backend)

Objetivo: O2 (§6.2/6.3 backend). Commit: 1.

- [ ] **2.1** Tabela `lab_tutor_messages` em `backend/models/models.py`
      (create_all, mesmo padrão do `lab_task_progress` do D13).
- [ ] **2.2** Router `backend/api/tutor.py`: `GET/POST
      /api/lab/tutor/{objective_key}/messages`; auth fail-closed (reutilizar
      helpers do `api/lab.py`); contexto = tarefa + progresso + tentativas +
      RAG (`rag.service.search` do tópico) → Groq com `TUTOR_MODEL` por env;
      system prompt com guardas pedagógicas (spec §6.2); rate limit
      (`core.limiter`, 15/min); persistência das duas mensagens (user + tutor).
- [ ] **2.3** Registo do router no `main.py` + tipo em `lib/api.ts`.
- [ ] **2.4 Verificação:** curl 401 sem JWT; thread persiste entre chamadas;
      resposta PT-PT com citação de manual; tentativa de «dá-me a solução» à
      1.ª falha não devolve comando verbatim (teste manual de prompt).

## Fase 3 — Tutor IA: UI no /lab

Objetivo: O2 (§6.1/6.3 frontend). Commit: 1–2.

- [ ] **3.1** `lab-assistant.tsx` (evolução de `lab-tasks.tsx`): trilha
      compacta no topo (objectivos/tarefas com estado) + thread abaixo +
      composer; blocos de código com `--terminal-*`; markdown-lite próprio
      (texto + fences); indicador «a escrever»; botões «Copiar comando» e
      «Executar na sandbox» (chamada one-shot autenticada, ação do aluno).
- [ ] **3.2** Ligar `check` existente ao thread: após verificação, o tutor
      reage (passou → consolida + próxima; falhou → socrático + dica graduada
      por tentativas).
- [ ] **3.3** (opcional, decisão §10.1) streaming SSE do Groq.
- [ ] **3.4 Verificação:** E2E browser (escolher tarefa → thread → verificar →
      falhar 1× → dica conceptual → passar → consolidação + próxima); mobile
      390; lint + build; produção.

## Fase 4 — Domínio, medição e partilha (D13/D4)

- [ ] **4.1** Eventos de medição quando D4 (Umami/GSC) entrar: tarefa
      verificada, pergunta colocada, objectivo completo.
- [ ] **4.2** OG image de partilha por objectivo completo (backlog D13).
- [ ] **4.3** Streak/heatmap do dashboard já usam `study_dates` (tarefas de lab
      incluídas) — validar que a fila «Tarefas de lab» liga ao `/lab` certo.

## Fase 5 — Expansão do catálogo de tarefas

- [ ] **5.1** Novos objectivos (processos/serviços, rede, disco, arranque),
      5 tarefas + verify cada; estrutura `Objective`/`Task` inalterada.
- [ ] **5.2** Validar cada verify em contentor real (smoke interleaved,
      protocolo D13) antes do commit.
- [ ] **5.3** Ligar cada objectivo novo ao tópico do manual correspondente
      (campo `topic_*` já existe) e ao RAG do tutor.

---

## Critérios de aceitação globais

- Dashboard mostra progresso real por manual, fila de acções e retoma o ponto
  de paragem — verificável em produção sem conta de teste? (sim: conta do dono).
- `/lab` permite completar um objectivo inteiro **sem sair da página**, com
  orientação passo a passo conversacional e validação real na sandbox.
- Zero cores inline, linhas Bento somam 12, zero deps novas de animação,
  PT-PT em tudo.
- lint 0 erros + build SSG verde + browser 1440/390 por fase entregue.
