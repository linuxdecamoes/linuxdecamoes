"""SandboxManager — contentores Linux efémeros por utilizador (Terminal Lab).

Cria, gere e limpa um contentor Docker por utilizador autenticado, com
limites de recursos e isolamento (non-root, no-new-privileges, cap_drop).
Todas as chamadas bloqueantes à Docker Engine API são executadas via
`asyncio.to_thread` a partir do router WebSocket (`api/terminal.py`).

Spec: docs/superpowers/specs/2026-12-09-terminal-sandbox-linux-design.md
"""

from __future__ import annotations

import asyncio
import hashlib
import logging
import threading
import time
from dataclasses import dataclass, field
from datetime import datetime, timezone

import docker
from docker.errors import APIError, DockerException, ImageNotFound, NotFound

from core.config import settings

logger = logging.getLogger(__name__)

LABEL_MANAGED = "linuxdecamoes.sandbox"
LABEL_USER = "linuxdecamoes.sandbox.user"

# Utilizador dentro do contentor sandbox (definido no backend/sandbox/Dockerfile)
SANDBOX_USER = "aluno"


class SandboxError(Exception):
    """Erro base do subsistema sandbox."""


class SandboxBusyError(SandboxError):
    """Teto global de sessões atingido — nova sessão recusada."""


class ExecSocket:
    """Adapta o socket de um exec Docker a uma interface uniforme `recv`/`send`.

    O tipo devolvido por `exec_start(socket=True)` varia com a plataforma:
    - Linux/Unix: `socket.SocketIO` (API de ficheiro: `read`/`write`);
    - Windows (Docker Desktop): `NpipeSocket` (API de socket: `recv`/`sendall`).
    """

    def __init__(self, sock) -> None:
        self._sock = sock
        self._use_file_api = not hasattr(sock, "recv")
        # No Linux o docker-py devolve um socket.SocketIO de só-leitura;
        # a escrita passa pelo socket subjacente (`_sock`).
        inner = getattr(sock, "_sock", None)
        self._raw = inner if inner is not None and hasattr(inner, "sendall") else None

    def recv(self, size: int) -> bytes:
        if self._use_file_api:
            return self._sock.read(size)
        return self._sock.recv(size)

    def send(self, data: bytes) -> None:
        if self._raw is not None:
            self._raw.sendall(data)
        elif not self._use_file_api:
            self._sock.sendall(data)
        else:
            self._sock.write(data)
            self._sock.flush()

    def close(self) -> None:
        try:
            self._sock.close()
        except Exception:
            pass


@dataclass
class SandboxSession:
    """Estado de uma sessão sandbox (um contentor por utilizador)."""

    user_id: str
    container_name: str
    container_id: str
    last_active: float = field(default_factory=time.monotonic)
    connections: int = 0


class SandboxManager:
    """Gestor de contentores sandbox. Singleton por processo (ver `sandbox_manager`)."""

    def __init__(self) -> None:
        self._client: docker.DockerClient | None = None
        self._sessions: dict[str, SandboxSession] = {}
        # O cliente docker-py não é thread-safe entre threads de pump.
        self._lock = threading.Lock()
        self._reaper_task: asyncio.Task | None = None

    # ── infraestrutura ────────────────────────────────────────────────

    @property
    def client(self) -> docker.DockerClient:
        if self._client is None:
            self._client = docker.from_env()
        return self._client

    @staticmethod
    def _container_name(user_id: str) -> str:
        digest = hashlib.sha256(user_id.encode("utf-8")).hexdigest()[:16]
        return f"camoes-sb-{digest}"

    def _get_container(self, name: str):
        try:
            return self.client.containers.get(name)
        except NotFound:
            return None

    def _remove_container(self, name: str) -> None:
        try:
            container = self._get_container(name)
            if container is not None:
                container.remove(force=True)
                logger.info("Sandbox: contentor %s removido", name)
        except (APIError, DockerException) as exc:
            logger.warning("Sandbox: falha ao remover %s (%s)", name, exc)

    def _ensure_image(self) -> None:
        try:
            self.client.images.get(settings.SANDBOX_IMAGE)
        except ImageNotFound:
            logger.info("Sandbox: a fazer pull da imagem %s", settings.SANDBOX_IMAGE)
            self.client.images.pull(settings.SANDBOX_IMAGE)

    # ── ciclo de vida de sessões (bloqueante; chamar via to_thread) ───

    def acquire(self, user_id: str) -> SandboxSession:
        """Devolve (criando se necessário) o contentor sandbox do utilizador.

        Lança `SandboxBusyError` se o teto global de sessões for atingido.
        """
        with self._lock:
            session = self._sessions.get(user_id)
            if session is not None:
                container = self._get_container(session.container_name)
                if container is not None and container.status == "running":
                    session.last_active = time.monotonic()
                    session.connections += 1
                    return session
                # Contentor desapareceu ou parou → limpar sessão obsoleta
                if container is not None:
                    self._remove_container(session.container_name)
                del self._sessions[user_id]

            if len(self._sessions) >= settings.SANDBOX_MAX_SESSIONS:
                raise SandboxBusyError(
                    "O número máximo de sessões de terminal em uso foi atingido. "
                    "Tenta novamente dentro de alguns minutos."
                )

            self._ensure_image()
            name = self._container_name(user_id)
            # Limpar resto do mesmo nome (ex.: crash anterior)
            if self._get_container(name) is not None:
                self._remove_container(name)

            container = self.client.containers.run(
                settings.SANDBOX_IMAGE,
                name=name,
                detach=True,
                user=SANDBOX_USER,
                working_dir=f"/home/{SANDBOX_USER}",
                mem_limit=settings.SANDBOX_MEM_LIMIT,
                memswap_limit=settings.SANDBOX_MEM_LIMIT,  # sem swap
                nano_cpus=int(settings.SANDBOX_CPUS * 1_000_000_000),
                pids_limit=settings.SANDBOX_PIDS_LIMIT,
                security_opt=["no-new-privileges:true"],
                cap_drop=["ALL"],
                cap_add=["NET_RAW"],  # ping sem privilégios (testado em WSL2 e VPS)
                labels={LABEL_MANAGED: "true", LABEL_USER: user_id},
            )
            session = SandboxSession(
                user_id=user_id,
                container_name=name,
                container_id=container.id,
            )
            self._sessions[user_id] = session
            logger.info("Sandbox: contentor %s criado", name)
            return session

    def release(self, user_id: str) -> None:
        """Chamado à desconexão de um WebSocket — mantém o contentor vivo até ao TTL."""
        with self._lock:
            session = self._sessions.get(user_id)
            if session is None:
                return
            session.connections = max(0, session.connections - 1)
            session.last_active = time.monotonic()

    def touch(self, user_id: str) -> None:
        """Atualiza a atividade da sessão (recebe/ envia dados)."""
        with self._lock:
            session = self._sessions.get(user_id)
            if session is not None:
                session.last_active = time.monotonic()

    # ── shell interativo (bloqueante; chamar via to_thread) ───────────

    def start_shell(self, session: SandboxSession):
        """Cria um exec interativo (bash + tty) no contentor da sessão.

        Devolve `(exec_id, ExecSocket)`; o ExecSocket é um stream binário
        bruto (sem demultiplexar) para ponte com o WebSocket.
        """
        container = self._get_container(session.container_name)
        if container is None or container.status != "running":
            raise SandboxError("A sandbox já não está ativa. Reconecta, por favor.")
        execution = self.client.api.exec_create(
            container.id,
            cmd=["/bin/bash", "--login"],
            stdin=True,
            tty=True,
            user=SANDBOX_USER,
            environment=[
                "TERM=xterm-256color",
                f"HOME=/home/{SANDBOX_USER}",
                f"USER={SANDBOX_USER}",
                "LANG=pt_PT.UTF-8",
            ],
            workdir=f"/home/{SANDBOX_USER}",
        )
        sock = self.client.api.exec_start(execution["Id"], socket=True, tty=True)
        return execution["Id"], ExecSocket(sock)

    def resize(self, exec_id: str, rows: int, cols: int) -> None:
        """Redimensiona o tty do exec (frame de controlo `resize` do cliente)."""
        self.client.api.exec_resize(exec_id, height=rows, width=cols)

    # ── comando one-shot (verificação de tarefas do lab) ──────────────

    def run_command(self, session: SandboxSession, cmd: list[str]) -> tuple[int, str, str]:
        """Corre um comando não interativo na sandbox da sessão.

        Devolve `(exit_code, stdout, stderr)`. Usado pelo assistente de
        tarefas (D13) para validar o estado real do sistema do aluno.
        """
        container = self._get_container(session.container_name)
        if container is None or container.status != "running":
            raise SandboxError("A sandbox já não está ativa. Reconecta, por favor.")
        execution = self.client.api.exec_create(
            container.id,
            cmd=cmd,
            stdin=False,
            tty=False,
            stdout=True,
            stderr=True,
            user=SANDBOX_USER,
            workdir=f"/home/{SANDBOX_USER}",
        )
        stdout, stderr = self.client.api.exec_start(execution["Id"], demux=True)
        inspect = self.client.api.exec_inspect(execution["Id"])
        exit_code = int(inspect.get("ExitCode") or 0)
        return (
            exit_code,
            (stdout or b"").decode("utf-8", errors="replace"),
            (stderr or b"").decode("utf-8", errors="replace"),
        )

    @staticmethod
    def close_socket(sock) -> None:
        try:
            sock.close()
        except Exception:  # OSError e derivados — o pump já pode ter morrido
            pass

    # ── reaper (limpeza de contentores expirados/órfãos) ──────────────
    async def start_reaper(self) -> None:
        if self._reaper_task is None or self._reaper_task.done():
            self._reaper_task = asyncio.create_task(self._reaper_loop())
            logger.info("Sandbox: reaper iniciado (TTL %s min)", settings.SANDBOX_IDLE_TTL_MINUTES)

    async def stop_reaper(self) -> None:
        if self._reaper_task is not None:
            self._reaper_task.cancel()
            try:
                await self._reaper_task
            except asyncio.CancelledError:
                pass
            self._reaper_task = None

    async def _reaper_loop(self) -> None:
        while True:
            await asyncio.sleep(60)
            try:
                await asyncio.to_thread(self._reap)
            except Exception:
                logger.exception("Sandbox: erro no reaper")

    def _reap(self) -> None:
        ttl_segundos = settings.SANDBOX_IDLE_TTL_MINUTES * 60
        agora = time.monotonic()

        # 1) Sessões registadas sem ligação ativa e além do TTL
        with self._lock:
            expiradas = [
                user_id
                for user_id, s in self._sessions.items()
                if s.connections == 0 and agora - s.last_active > ttl_segundos
            ]
            for user_id in expiradas:
                session = self._sessions.pop(user_id)
                self._remove_container(session.container_name)

        # 2) Contentores órfãos (ex.: reinício do backend) com mais de um TTL
        try:
            orfaos = self.client.containers.list(filters={"label": f"{LABEL_MANAGED}=true"})
        except (APIError, DockerException):
            return
        for container in orfaos:
            with self._lock:
                conhecido = any(
                    s.container_name == container.name for s in self._sessions.values()
                )
            if conhecido:
                continue
            if self._container_age_seconds(container) > ttl_segundos:
                self._remove_container(container.name)

    @staticmethod
    def _container_age_seconds(container) -> float:
        """Idade do contentor em segundos; inf se não conseguir interpretar."""
        criado = container.attrs.get("Created", "")
        try:
            dt = datetime.fromisoformat(criado.replace("Z", "+00:00"))
            return (datetime.now(timezone.utc) - dt).total_seconds()
        except (ValueError, AttributeError):
            return float("inf")


# Instância partilhada pelo router WebSocket e pelo lifespan da app.
sandbox_manager = SandboxManager()