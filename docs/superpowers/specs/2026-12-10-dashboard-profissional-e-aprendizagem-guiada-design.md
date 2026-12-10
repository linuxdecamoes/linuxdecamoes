# Spec — Dashboard profissional + Aprendizagem guiada por assistente IA no Terminal Lab

- **Data:** 2026-12-10
- **Estado:** proposta (pedido do dono: «o dashboard tem de ser mais profissional, o ensinamento guiado pelo cmd tem de ser mais completo … um guia passo a passo como se fosse um chat assistente de AI»)
- **Plano de implementação:** `docs/superpowers/plans/2026-12-10-dashboard-profissional-e-aprendizagem-guiada.md`
- **Normas aplicáveis:** Norma 01 (tokens OKLCH), Norma 02 (Bento 12 col), Norma 03 (PT-PT), ADR-001 (CSS puro), ADR-002 (FastAPI fonte de verdade)
- **Relacionado:** D13 (`2026-12-09-lab-tarefas-verificaveis-design.md`), Fase 7 (`2026-12-09-terminal-sandbox-linux-design.md`), [[07-Roadmap]]

---

## 1. Contexto e estado verificado (2026-12-10)

**Pedido do dono, três partes:** (1) dashboard mais profissional; (2)
ensinamento guiado pelo terminal mais completo; (3) plano faseado com um guia
passo a passo «como se fosse um chat assistente de AI».

**Estado atual verificado em código e em produção:**

- `/dashboard` (Server Component): hero «Olá, {nome}» + 2 números globais +
  Bento de 7 cartões (Terminal, Sequência, Quizzes, Estudo/Topics, Manuais,
  Chat). Dados: apenas progresso global (`GET /api/study/users/{clerk}/progress`).
  Falta o que define um dashboard profissional: **continuar onde paraste**,
  progresso por manual, fila do que vem a seguir (quizzes devidos, tarefas de
  lab), visualização de atividade e estados vazios com onboarding.
- `/lab`: sidebar de manuais + painel estático «Assistente de tarefas» (D13:
  3 objectivos × 5 tarefas; dica revelada de uma vez; botão manual
  «Verificar tarefa»; feedback só pass/fail + exit code) + terminal xterm.js.
  **Não há conversa, não há passo a passo, não há IA.**
- Ativos reutilizáveis: RAG (1831 chunks, `rag.service.search`), Groq
  (`rag.llm`; `QUIZ_MODEL` agora configurável por env), catálogo de tarefas +
  `POST /api/lab/tasks/{id}/check` (verify corre NA sandbox do aluno) +
  persistência `lab_task_progress`, SM-2 para quizzes, tokens OKLCH, shadcn
  `base-nova`, WebSocket terminal já funcional em produção.

## 2. Objetivos

- **O1 — Dashboard profissional** (modo *Operate*: scanabilidade, dados reais,
  próximo passo explícito, identidade visual consistente).
- **O2 — Ensinamento guiado completo:** tutor conversacional passo a passo no
  `/lab`, pedagogia socrática, fundamentado no RAG dos manuais, validação real
  na sandbox.
- **O3 — Plano faseado** atómico, cada fase com verificação própria (lint,
  build, browser, produção).

## 3. Não-objetivos

Voz; novo fornecedor de LLM; app móvel; mudança de slugs (caríssimo em SEO,
decisão do dono de 2026-12-10); pgvector (item próprio do roadmap); Kubernetes;
novas dependências de runtime de animação (ADR-001).

## 4. Referências consultadas (pesquisa 2026-12-10)

| Fonte | Padrão adotado |
|-------|----------------|
| Taskade «Best AI Tutors 2026» + Graesser/Person/Magliano 1995 | Tutor ≠ chatbot: pergunta antes de explicar, verifica compreensão, ajusta o passo seguinte, faz o aluno julgar o próprio trabalho. Loop: pergunta → resposta → feedback → melhoria conjunta. |
| Google «Guided Learning» (Gemini, 08/2025) + Fast Company | Decomposição passo a passo; perguntas de sondagem em vez de respostas prontas; adaptação ao ritmo do aluno. |
| Vierhauser et al., «Course-Aware AI Tutor» (arXiv 2604.11836) | O tutor orienta e explica mas **não fornece código da solução**; perceção de clareza e respeito mede-se alto. |
| Fora Soft «Adaptive AI Tutor Playbook 2026» | Armadilhas: chatbot-genérico, ausência de modelo de domínio, ausência de loop de envolvimento. System prompt com papel + estratégia + regras de recusa; contexto curricular ancorado; resposta streamable. |
| Originux «LMS UX best practices» + SproutLabs + Enabling Insights | Dashboard = base de operações: cursos em progresso com botão «Continue», progresso global + conquistas, barras/checklists/milestones, retomar exatamente onde parou; visualização por pergunta (grelha = conclusão, linha = tempo). |
| OverTheWire Bandit (observado no browser, 10/12) | Progressão por níveis com mapa visível e orientação explícita do que tentar a seguir (`man`, `help`, pesquisa) — modelo de «trilha» para o Lab. |
| Codecademy-style step panels (padrão da categoria) | Painel de passos paralela ao editor/terminal, com verificação por passo e feedback imediato. |

## 5. Design — Dashboard profissional

### 5.1 Arquitetura de informação (nova grelha, mesma linguagem Bento)

1. **Hero de missão:** saudação + **CTA primário «Continuar»** que retoma o
   ponto exato de paragem (prioridade: tarefa de lab em curso → tópico do
   manual por ler na sequência de estudo → quiz devido) + anel/resumo global
   (% de tópicos completos e de tarefas de lab).
2. **Linha A (12 col):** cartão «Manuais» com barra de progresso **por manual**
   (6 barras + %) em vez do cartão estático atual.
3. **Linha B (3+3+6 ou 4+4+4):** fila de ação — «Quizzes devidos» (SM-2),
   «Tarefas de lab» (n/completos + próximo), «Tópicos por ler» (sequência).
4. **Linha C (12):** atividade — grelha/heatmap dos últimos 30 dias
   (`study_dates` já existe no backend) + streak; substitui o cartão Sequência
   isolado.
5. **Faixas:** Terminal Lab (abertura) e Chat IA (fecho) mantêm posição, mas com
   dados reais quando existirem (ex.: «0/15 tarefas — começa pela primeira»).
6. **Onboarding:** utilizador sem atividade vê checklist de ativação
   (ler 1.º tópico → abrir Lab → verificar 1.ª tarefa → fazer 1.º quiz) em vez
   de zeros nus.

Regras inegociáveis: Norma 01 (zero cor inline), Norma 02 (linhas somam 12),
ADR-001 (animação só CSS), ADR-002 (leitura por Server Components; um único
endpoint de progresso, sem fetch cliente nos cartões).

### 5.2 Dados

Alargar `GET /api/study/users/{clerk_id}/progress` (fonte única) com:
progresso por manual, fila de acções (devidos/tarefas/próximos tópicos) e
último ponto de paragem. Sem tabelas novas para o dashboard.

## 6. Design — Aprendizagem guiada (tutor IA no /lab)

### 6.1 Conceito

O painel «Assistente de tarefas» passa a ser **uma conversa**: no topo, a
**trilha** compacta (objectivos → tarefas com estado ✓/○/tentativas); abaixo,
o **thread do tutor**. Fluxo por tarefa:

1. Aluno escolhe uma tarefa na trilha (ou o tutor sugere a próxima).
2. Tutor publica: **objetivo** (1 frase), **porque importa** (conceito do RAG,
   com citação ao manual/tópico), **passos ordenados** (3–5) e **como se
   verifica**.
3. Aluno pratica no terminal; verifica com o botão existente (verify na sandbox)
   ou pergunta no thread.
4. **Passou** → tutor confirma, consolida (o que foi aprendido + conceito
   relacionado + link ao manual) e propõe a tarefa seguinte.
5. **Falhou** → diagnóstico socrático («que resultado esperavas? o que é que o
   comando devolveu?»), com **dica graduada**: 1.ª falha = orientação
   conceptual; 2.ª = padrão de sintaxe; 3.ª = comando completo. Nunca despejar
   a solução à primeira falha (restrição pedagógica das referências).
6. Perguntas livres no mesmo thread: resposta fundamentada no RAG com fontes
   (manual/tópico); âmbito = Linux/manuais/lab, com recusa educada fora dele.

### 6.2 Guardas pedagógicas (system prompt)

Papel de tutor (não de executor); PT-PT; nunca solução verbatim antes da 3.ª
falha na mesma tarefa; passos sempre verificáveis na sandbox; citar fonte;
recusar fora do âmbito com redirecionamento para o manual; tom de colega de
estudo, não de professor avaliativo.

### 6.3 Arquitetura

- **Backend** — novo router `backend/api/tutor.py`:
  - `GET /api/lab/tutor/{objective_key}/messages` — histórico persistido.
  - `POST /api/lab/tutor/{objective_key}/messages` — corpo `{content?, task_id?}`;
    contexto = tarefa + progresso + tentativas + chunks RAG do tópico → Groq
    (`TUTOR_MODEL` configurável por env, default igual ao chat); persiste a
    mensagem. Rate limit por utilizador (sugestão 15/min) + limite de tamanho.
  - Nova tabela `lab_tutor_messages` (`user_id`, `objective_key`, `task_key`,
    `role`, `content`, `created_at`) — continuidade entre sessões e medição
    (D4).
  - Auth fail-closed idêntica ao `api/lab.py` (JWT Clerk via JWKS).
- **Ações de comando:** botão «Copiar comando» (clipboard) e «Executar na
  sandbox» — este via `SandboxManager.run_command` one-shot, **sempre
  iniciado pelo aluno**, nunca automático.
- **Frontend** — `lab-tasks.tsx` evolui para `lab-assistant.tsx`: trilha no
  topo + thread abaixo + composer; blocos de código com tokens `--terminal-*`;
  renderização markdown-lite própria (texto + fences de código) para não
  entrar dependência nova; indicador de «a escrever» enquanto o LLM responde.
- **Streaming:** opcional na Fase 3 (Groq stream → SSE); a Fase 2 entrega sem
  streaming com indicador de progresso.

### 6.4 Domínio e medição (continuação D13/D4)

Tentativas e conclusões já persistem; acrescentar eventos (quando D4/Umami
entrar): tarefa verificada, pergunta colocada, objectivo completo. OG image de
partilha por objectivo completo (backlog D13).

## 7. Catálogo — completude do ensinamento

Hoje: 3 objectivos × 5 tarefas. Expandir para 6–8 objectivos alinhados com os
manuais (processos e serviços, rede, disco/sistema de ficheiros, arranque),
5 tarefas + verify cada. A estrutura `Objective`/`Task` não muda (mesmo
dataclass + tabela de progresso); cada verify novo é validado em contentor real
antes de merge (mesmo protocolo do D13).

## 8. Riscos e mitigação

| Risco | Mitigação |
|-------|-----------|
| Rate limit Groq (histórico de Set–Ago) | `TUTOR_MODEL`/`QUIZ_MODEL` por env + fallback; rate limit por utilizador; retries com backoff no seed. |
| Alucinação de comandos pelo LLM | A validação é sempre a sandbox real; tutor cita manual; guardas no prompt; «Executar» só por ação do aluno. |
| Custo | Free tiers (Groq/Clerk); limites por utilizador; sem vendors novos. |
| Scope creep | Fases atómicas com verificação própria; nada de slugs/SEO novo. |
| Regressão visual | Token design system existente; verificação browser 1440/390 por fase. |

## 9. Verificação por fase

- **F1 Dashboard:** lint + build (SSG) + browser 1440/390 + produção pós-deploy.
- **F2 Tutor API:** curl com/sem JWT (401 fail-closed), testes de prompt PT-PT,
  rate limit, persistência do thread.
- **F3 UI do tutor:** E2E browser (thread → verificar → dica graduada → passar
  → próxima tarefa) + mobile 390.
- **F4 Medição:** eventos + OG image verificados.
- **F5 Catálogo:** semantics dos verifies em contentor real (smoke interleaved).

## 10. Decisões em aberto (não bloqueiam o plano)

1. Streaming na Fase 3 (recomendação: sim, se a latência sem streaming incomodar).
2. Botão «Executar na sandbox» (recomendação: sim, sempre iniciado pelo aluno).
3. Cartão Chat no dashboard: manter como faixa de fecho (recomendação: manter).
