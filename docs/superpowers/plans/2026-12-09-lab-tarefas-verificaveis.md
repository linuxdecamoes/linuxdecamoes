# Plano — Assistente de tarefas no Lab (D13)

Spec: `2026-12-09-lab-tarefas-verificaveis-design.md`. Commits atómicos, PT-PT,
verificação antes de cada commit. **Parar antes do deploy VPS.**

## Task 1 — Catálogo de tarefas (backend)
- [x] `backend/lab/__init__.py` + `backend/lab/tasks.py`: dataclasses `Task`,
      `Objective`; 3 objectivos × 5 tarefas (f1–f5, p1–p5, l1–l5) com `prompt`,
      `hint`, `verify` (bash, exit 0 = passa) e `topic` (code+slug) por tarefa.
- [x] Smoke: `python -c "from lab.tasks import OBJECTIVES; ..."` imprime 15 tarefas.

## Task 2 — Execução one-shot na sandbox (backend)
- [x] `sandbox/manager.py`: `run_command(session, cmd) -> (exit_code, stdout, stderr)`
      (`exec_create` sem tty + `exec_start(demux=True)` + `exec_inspect.ExitCode`).
- [x] Teste manual: contentor `linuxdecamoes/sandbox` via Docker CLI, correr 2 verifies
      (um que falha e um que passa após resolver a tarefa).

## Task 3 — Progresso persistido (backend)
- [x] `models/models.py`: `LabTaskProgress` + unique (user_id, task_key).
- [x] `create_all` do lifespan cria a tabela automaticamente (padrão existente).

## Task 4 — Router API `/lab` (backend)
- [x] `api/lab.py`: `GET /lab/tasks` e `POST /lab/tasks/{id}/check`; auth Bearer JWT
      (`verify_clerk_token`); 401/503 PT-PT; upsert de progresso; resumo x/15.
- [x] `main.py`: incluir router.
- [x] Smoke com stack local: token Clerk do browser dev → GET 200 (15 tarefas);
      resolver f1 no terminal; POST check f1 → passed; re-GET mostra completed.

## Task 5 — Painel de tarefas (frontend)
- [x] `components/lab/lab-tasks.tsx`: fetch catálogo+progresso com token Clerk;
      secções por objectivo; tarefa seleccionada (prompt/hint); botão verificar;
      resultado com checks ✔/✘ + output; progresso global; `aria-live`.
- [x] `app/(dashboard)/lab/page.tsx`: layout painel+terminal (lg: lado a lado;
      mobile: empilhado com toggle).

## Task 6 — Verificação e registo
- [x] `npm run lint` + `npm run build` (137/137).
- [x] Browser `/lab`: painel renderiza; verificar muda estado; reload mantém progresso.
- [x] agents.md §8.2 + `readme/07-Roadmap.md` (D13 executado) + spec D13 marcada.
- [x] Commit(s) convencionais; **STOP antes do deploy**.