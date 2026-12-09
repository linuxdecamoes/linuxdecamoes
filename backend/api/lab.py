"""Terminal Lab — router REST do assistente de tarefas (D13).

Endpoints (auth: JWT Clerk via `Authorization: Bearer`, fail-closed):
- `GET  /api/lab/tasks`                catálogo + progresso do utilizador
- `POST /api/lab/tasks/{task_id}/check`  corre o `verify` na sandbox do aluno

A validação corre NA sandbox do próprio utilizador (contentor da Fase 7):
a tarefa passa se o comando bash devolver exit code 0. O progresso é
persistido em `lab_task_progress` e sobrevive a sessões e reinícios.

Spec: docs/superpowers/specs/2026-12-09-lab-tarefas-verificaveis-design.md
"""

from __future__ import annotations

import asyncio
import logging
from datetime import datetime

from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from core.config import settings
from db.base import get_db
from lab.tasks import OBJECTIVES, TASKS_BY_ID
from models.models import LabTaskProgress, User
from sandbox.auth import verify_clerk_token
from sandbox.manager import SandboxBusyError, SandboxError, sandbox_manager

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/lab", tags=["lab"])

_OUTPUT_TAIL = 300


async def _clerk_user_id(authorization: str | None) -> str:
    """Extrai e valida o JWT Clerk do header Authorization (fail-closed)."""
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(
            status_code=401,
            detail="Sessão inválida ou ausente. Recarrega a página.",
        )
    token = authorization.split(" ", 1)[1].strip()
    user_id = verify_clerk_token(token)
    if user_id is None:
        raise HTTPException(
            status_code=401,
            detail="Sessão inválida ou expirada. Recarrega a página.",
        )
    return user_id


async def _db_user(db: AsyncSession, clerk_user_id: str) -> User:
    """Linha User interna; cria um registo mínimo se ainda não existir."""
    result = await db.execute(select(User).where(User.clerk_id == clerk_user_id))
    user = result.scalar_one_or_none()
    if user is None:
        user = User(clerk_id=clerk_user_id, email=f"{clerk_user_id}@placeholder.local")
        db.add(user)
        await db.commit()
        await db.refresh(user)
    return user


def _summary(rows: dict[str, LabTaskProgress]) -> dict:
    completed = sum(1 for r in rows.values() if r.completed_at is not None)
    return {"completed": completed, "total": len(TASKS_BY_ID)}


@router.get("/tasks")
async def get_tasks(
    authorization: str | None = Header(default=None),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Catálogo de tarefas + estado do progresso do utilizador autenticado."""
    clerk_user_id = await _clerk_user_id(authorization)
    user = await _db_user(db, clerk_user_id)

    result = await db.execute(
        select(LabTaskProgress).where(LabTaskProgress.user_id == user.id)
    )
    progress = {row.task_key: row for row in result.scalars().all()}

    objectives = []
    for obj in OBJECTIVES:
        objectives.append(
            {
                "key": obj.key,
                "title": obj.title,
                "description": obj.description,
                "topic": {
                    "code": obj.topic_code,
                    "slug": obj.topic_slug,
                    "title": obj.topic_title,
                },
                "tasks": [
                    {
                        "id": task.id,
                        "title": task.title,
                        "prompt": task.prompt,
                        "hint": task.hint,
                        "completed": progress.get(task.id) is not None
                        and progress[task.id].completed_at is not None,
                        "attempts": progress[task.id].attempts if task.id in progress else 0,
                    }
                    for task in obj.tasks
                ],
            }
        )

    return {"objectives": objectives, "summary": _summary(progress)}


@router.post("/tasks/{task_id}/check")
async def check_task(
    task_id: str,
    authorization: str | None = Header(default=None),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Valida a tarefa na sandbox do utilizador e guarda o progresso."""
    clerk_user_id = await _clerk_user_id(authorization)
    task = TASKS_BY_ID.get(task_id)
    if task is None:
        raise HTTPException(status_code=404, detail="Tarefa não encontrada.")

    if not settings.TERMINAL_ENABLED:
        raise HTTPException(
            status_code=503, detail="O terminal está temporariamente desativado."
        )

    user = await _db_user(db, clerk_user_id)

    # ── correr o verify na sandbox do aluno ────────────────────────────
    try:
        session = await asyncio.to_thread(sandbox_manager.acquire, clerk_user_id)
        exit_code, stdout, stderr = await asyncio.to_thread(
            sandbox_manager.run_command, session, ["/bin/bash", "-c", task.verify]
        )
        sandbox_manager.touch(clerk_user_id)
    except SandboxBusyError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except SandboxError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception:
        logger.exception("Lab: erro ao verificar tarefa %s (user %s)", task_id, clerk_user_id[:8])
        raise HTTPException(
            status_code=500, detail="Falha ao executar a verificação na sandbox."
        ) from exc

    passed = exit_code == 0
    output = (stdout + stderr).strip()
    if len(output) > _OUTPUT_TAIL:
        output = "…" + output[-_OUTPUT_TAIL:]

    # ── persistir progresso ────────────────────────────────────────────
    now = datetime.utcnow()
    result = await db.execute(
        select(LabTaskProgress).where(
            LabTaskProgress.user_id == user.id,
            LabTaskProgress.task_key == task.id,
        )
    )
    row = result.scalar_one_or_none()
    if row is None:
        row = LabTaskProgress(user_id=user.id, task_key=task.id, attempts=0)
        db.add(row)
    row.attempts += 1
    row.last_checked_at = now
    if passed and row.completed_at is None:
        row.completed_at = now
    await db.commit()

    # re-ler progresso para o resumo
    result = await db.execute(
        select(LabTaskProgress).where(LabTaskProgress.user_id == user.id)
    )
    progress = {r.task_key: r for r in result.scalars().all()}

    return {
        "task_id": task.id,
        "passed": passed,
        "exit_code": exit_code,
        "output_tail": output,
        "summary": _summary(progress),
    }