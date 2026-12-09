# Spec — Assistente de tarefas no Lab (D13): tarefas verificáveis + progresso guardado

- **Data:** 2026-12-09
- **Ramo:** `feat/terminal-sandbox-linux`
- **Origem:** backlog D13 da auditoria `2026-12-09-audit-estrategico-seo-growth-design.md`
  («motor que atribui comandos por objetivo LPI, executa na sandbox, valida saída e
  dá feedback»; pedido explícito do dono: «ensino por terminal, tarefas verificáveis
  e guardar o progresso»).
- **Spec-mãe:** `2026-12-09-terminal-sandbox-linux-design.md` (Fase 7).

## 1. Objectivo

Dar ao `/lab` uma camada pedagógica: **tarefas verificáveis automaticamente** por
objetivo LPI, executadas e validadas **na sandbox do próprio utilizador** (contentor
Docker efémero da Fase 7), com **progresso persistido** por utilizador na BD
(tabela nova) — sobrevivendo a sessões e reinícios do contentor.

Fora do âmbito (MVP honesto): streaks diários, partilha OG, ranking, edição remota
de tarefas. Fica registado no roadmap como evolução.

## 2. Decisões de arquitetura

| Decisão | Escolha | Justificação |
|---|---|---|
| Onde vivem as tarefas | Catálogo estático em Python (`backend/lab/tasks.py`) | Tarefas são código de verificação, não conteúdo editável; evita drift BD/frontend |
| Como se valida | Um comando por tarefa: `verify` = string bash; passa se exit code = 0 | Universal, sem DSL; cobre ficheiros/permissões/links/inodes; auditável |
| Onde se executa | Na sandbox do utilizador (`sandbox_manager.run_command`, novo) | Valida o estado real do sistema do aluno, não simula |
| Auth da API | JWT Clerk (`Authorization: Bearer`) via `verify_clerk_token` | Mesmo identity do WS da Fase 7 → mesmo contentor; fail-closed |
| Progresso | Tabela `lab_task_progress` (user_id, task_key, attempts, completed_at) + `create_all` no lifespan | Padrão do projecto (models.py + create_all); attempts dá métrica de conclusão |
| UI | Painel de tarefas à esquerda do terminal em `/lab` (Client Component `lab-tasks.tsx`) | Fluxo natural: lê tarefa → pratica no terminal → verifica |
| Design | Só tokens OKLCH existentes (Norma 01); zero cores inline | Norma 01 / ADR-001 |

## 3. Catálogo (MVP: 3 objectivos × 5 tarefas = 15)

Trabalho sempre dentro de `/tmp/lab` (home do aluno é efémera por contentor;
`/tmp` também é, mas isola o namespace das tarefas).

**O1 `files` — Ficheiros e diretórios** (refs: 010/012, 101/103)
1. `f1` Criar a estrutura: `mkdir -p /tmp/lab/docs` → `test -d /tmp/lab/docs`
2. `f2` Escrever num ficheiro: criar `notas.txt` com a linha «camoes» → `test -f … && grep -qi camoes …`
3. `f3` Copiar: `copia.txt` idêntico a `notas.txt` → `cmp -s`
4. `f4` Localizar por padrão: ficheiro `*.log` em `/tmp/lab` → `find /tmp/lab -maxdepth 1 -name '*.log' | grep -q .`
5. `f5` Limpar sem perder: apagar `copia.txt`, manter `notas.txt` → `test ! -e copia && test -f notas`

**O2 `perms` — Permissões e propriedades** (ref: 101/104.5)
1. `p1` Estrutura: `mkdir -p /tmp/lab/perms` + `touch secreto.txt`
2. `p2` Proteger: `secreto.txt` com modo 600 → `stat -c %a` = 600
3. `p3` Executável: `run.sh` com shebang e `+x` → `test -x`
4. `p4` SGID: diretório `equipe` com bit setgid → `stat -c %a` com 1.º dígito `& 2`
5. `p5` Sticky: diretório `comum` com sticky bit → `stat -c %a` com 1.º dígito `& 1`

**O3 `links` — Links simbólicos e hardlinks** (ref: 101/104.6)
1. `l1` Alvo: `alvo.txt` com conteúdo → `test -f` + `grep`
2. `l2` Hard link: `duro.txt` com mesmo inode que `alvo.txt` → `stat -c %i` iguais
3. `l3` Soft link relativo: `simbolo.txt` → `alvo.txt` → `-L` + `readlink` = `alvo.txt`
4. `l4` Soft link absoluto: `externo/atalho.txt` → resolve para o mesmo que `alvo.txt` → `readlink -f` iguais
5. `l5` Robustez: apagar `duro.txt`, alvo e simbólico sobrevivem → `test ! -e duro && test -f alvo && test -L simbolo`

Cada tarefa traz `prompt` (enunciado PT-PT) e `hint` (pista de comando), e `topic`
(código do manual + slug) para link «estudar o tópico» na UI.

## 4. Backend

- `backend/lab/__init__.py`, `backend/lab/tasks.py`: dataclasses `TaskCheck`/`Task`
  + `OBJECTIVES: list[Objective]` + `TASKS_BY_ID`.
- `backend/sandbox/manager.py`: novo método bloqueante
  `run_command(session, cmd: list[str]) -> (exit_code, stdout, stderr)` via
  `exec_create(stdout=True, stderr=True, tty=False)` + `exec_start(demux=True)`
  + `exec_inspect(...).ExitCode`; lança `SandboxError` se o contentor não correr.
- `backend/models/models.py`: `LabTaskProgress` (id, user_id FK, task_key,
  attempts, completed_at, last_checked_at; `UniqueConstraint(user_id, task_key)`).
- `backend/api/lab.py` (router `/lab`, tags `["lab"]`):
  - `GET /lab/tasks` → catálogo + estado do utilizador + resumo `x/15`.
  - `POST /lab/tasks/{task_id}/check` → corre o `verify` na sandbox do utilizador;
    se passar, grava `completed_at`; devolve `{passed, checks:[{command, ok, output_tail}], summary}`.
  - Auth: header `Authorization: Bearer <jwt>`; 401 PT-PT se inválido; 503 se
    `TERMINAL_ENABLED` off ou sandbox indisponível.
- `backend/main.py`: `include_router(lab_router, prefix="/api")`.

## 5. Frontend

- `src/components/lab/lab-tasks.tsx` (Client): fetch `GET /api/lab/tasks` com token
  Clerk (`useClerk().getToken`); estados: loading / erro / lista; secções por
  objectivo com barra de progresso global; tarefa seleccionada mostra prompt+hint;
  botão «Verificar tarefa» → `POST …/check`; painel de resultado com cada check
  ✔/✘ e output truncado; tarefa verificada fica assinalada (persistente via BD).
- `src/app/(dashboard)/lab/page.tsx`: layout passa a `flex` com painel de tarefas
  (lg: `w-96`, coluna própria) + terminal; em ecrãs pequenos o painel fica acima
  do terminal (colapável via `<details>`? não — botão toggle simples).
- Tokens apenas; `aria-live="polite"` no painel de resultado (acessibilidade).

## 6. Verificação (antes de commit)

1. Semântica do catálogo: container `linuxdecamoes/sandbox` via Docker CLI — cada
   `verify` tem de falhar antes da tarefa e passar depois (script one-off).
2. Backend: stack local (`docker compose up -d --build`); `GET /lab/tasks` com JWT
   Clerk (token colhido do browser dev) → 200 + 15 tarefas; `POST check` com tarefa
   resolvida no terminal → `passed: true` e progresso persistido (re-GET reflete).
3. Frontend: `npm run lint` + `npm run build` (137/137); browser em `/lab`: painel
   renderiza, verificar actualiza estado, recarregar mantém progresso.
4. Vault: agents.md §8.2 + roadmap D13 + spec/plan deste ficheiro.

## 7. Riscos e mitigação

- **Verify executado com shell do aluno:** strings fixas do catálogo (não input do
  utilizador) → sem injeção; corre como `aluno`, sem privilégios.
- **Contentor morto ao verificar:** `acquire` recria; progresso em BD sobrevive.
- **Drift catálogo vs UI:** UI lê tudo do backend (zero cópia do catálogo no TS).