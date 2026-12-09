"""Terminal Lab — router WebSocket (ponte browser ⇄ contentor sandbox).

Protocolo do WebSocket `/api/terminal/ws?token=<jwt-clerk>`:
- Frames **binários**: I/O cru do terminal (stdin/stdout do bash no contentor).
- Frames **texto JSON** (controlo):
  - cliente → servidor: `{"type":"resize","cols":N,"rows":M}`, `{"type":"ping"}`
  - servidor → cliente: `{"type":"ready","container":"..."}`, `{"type":"pong"}`,
    `{"type":"error","code":<n>,"message":"..."}` (PT-PT, apresentado na UI).

Códigos de close: 4401 sessão inválida · 4403 desativado/não configurado ·
4503 teto de sessões · 1011 erro interno.

Spec: docs/superpowers/specs/2026-12-09-terminal-sandbox-linux-design.md §3.2
"""

from __future__ import annotations

import asyncio
import json
import logging
import threading

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from core.config import settings
from sandbox.auth import get_jwk_client, verify_clerk_token
from sandbox.manager import SandboxBusyError, SandboxError, sandbox_manager

logger = logging.getLogger(__name__)

router = APIRouter(tags=["terminal"])

CLOSE_AUTH = 4401
CLOSE_DISABLED = 4403
CLOSE_FULL = 4503

# Limites defensivos para frames de resize
_MAX_COLS = 500
_MAX_ROWS = 500


@router.get("/terminal/status")
async def terminal_status() -> dict:
    """Estado público do terminal (para a UI decidir antes de ligar o WS)."""
    return {
        "enabled": settings.TERMINAL_ENABLED,
        "configured": bool(settings.CLERK_JWKS_URL),
    }


@router.websocket("/terminal/ws")
async def terminal_websocket(websocket: WebSocket, token: str | None = None) -> None:
    # O handshake é aceite e a rejeição faz-se com uma frame de erro JSON,
    # para a UI conseguir apresentar a mensagem em PT-PT (o close pré-accept
    # só chega ao browser como 1006, sem mensagem legível).
    await websocket.accept()

    if not settings.TERMINAL_ENABLED:
        await _reject(websocket, CLOSE_DISABLED, "O terminal está temporariamente desativado.")
        return

    user_id = verify_clerk_token(token) if token else None
    if user_id is None:
        configured = get_jwk_client() is not None
        if not configured:
            await _reject(
                websocket,
                CLOSE_DISABLED,
                "O terminal não está configurado (CLERK_JWKS_URL em falta).",
            )
        else:
            await _reject(websocket, CLOSE_AUTH, "Sessão inválida ou expirada. Recarrega a página.")
        return

    # ── obter/criar sandbox ────────────────────────────────────────────
    try:
        session = await asyncio.to_thread(sandbox_manager.acquire, user_id)
    except SandboxBusyError as exc:
        await _reject(websocket, CLOSE_FULL, str(exc))
        return
    except Exception:
        logger.exception("Terminal: erro ao criar sandbox para user %s", user_id[:8])
        await _reject(websocket, 1011, "Falha ao iniciar a sandbox Linux.")
        return

    # ── shell interativo (bash + tty) ──────────────────────────────────
    try:
        exec_id, exec_sock = await asyncio.to_thread(sandbox_manager.start_shell, session)
    except SandboxError as exc:
        await _reject(websocket, 1011, str(exc))
        return
    except Exception:
        logger.exception("Terminal: erro ao iniciar shell")
        await _reject(websocket, 1011, "Falha ao iniciar o shell na sandbox.")
        return

    sandbox_manager.touch(user_id)
    await websocket.send_text(
        json.dumps({"type": "ready", "container": session.container_name})
    )

    loop = asyncio.get_running_loop()
    out_queue: asyncio.Queue[bytes | None] = asyncio.Queue()

    def _pump() -> None:
        """Thread: lê o socket do exec e encaminha para a queue do loop.

        Nota: o tipo do socket varia por plataforma (socket Unix no Linux,
        NpipeSocket no Windows) e os erros de pipe não são sempre OSError
        (ex.: pywintypes.error 109 no Windows) — por isso apanhar Exception.
        """
        try:
            while True:
                chunk = exec_sock.recv(4096)
                if not chunk:
                    break
                loop.call_soon_threadsafe(out_queue.put_nowait, chunk)
        except Exception:
            pass  # socket fechado → fim da sessão
        finally:
            loop.call_soon_threadsafe(out_queue.put_nowait, None)

    pump_thread = threading.Thread(
        target=_pump, daemon=True, name=f"sbx-pump-{user_id[:8]}"
    )
    pump_thread.start()

    async def _sender() -> None:
        """Loop: consome a queue e envia output do terminal ao browser."""
        try:
            while True:
                item = await out_queue.get()
                if item is None:
                    break
                await websocket.send_bytes(item)
        except (WebSocketDisconnect, RuntimeError, ConnectionError):
            pass

    async def _receiver() -> None:
        """Loop: input do browser → stdin do exec; texto = controlo JSON."""
        try:
            while True:
                message = await websocket.receive()
                if message["type"] == "websocket.disconnect":
                    break
                data = message.get("bytes")
                if data:
                    await asyncio.to_thread(exec_sock.send, data)
                    sandbox_manager.touch(user_id)
                    continue
                text = message.get("text")
                if text:
                    await _handle_control(websocket, exec_id, text)
        except WebSocketDisconnect:
            pass
        except Exception:
            logger.exception("Terminal: erro no receptor WebSocket")
        finally:
            # Destravar o _sender caso o pump ainda esteja bloqueado no recv
            out_queue.put_nowait(None)

    try:
        await asyncio.gather(_sender(), _receiver())
    finally:
        sandbox_manager.release(user_id)
        await asyncio.to_thread(sandbox_manager.close_socket, exec_sock)
        logger.info("Terminal: sessão terminada (user %s)", user_id[:8])


async def _handle_control(websocket: WebSocket, exec_id: str, text: str) -> None:
    """Processa frames de controlo JSON (resize/ping)."""
    try:
        message = json.loads(text)
    except json.JSONDecodeError:
        return
    if not isinstance(message, dict):
        return

    mtype = message.get("type")
    if mtype == "ping":
        await websocket.send_text(json.dumps({"type": "pong"}))
    elif mtype == "resize":
        try:
            rows = max(1, min(int(message.get("rows", 24)), _MAX_ROWS))
            cols = max(1, min(int(message.get("cols", 80)), _MAX_COLS))
        except (TypeError, ValueError):
            return
        try:
            await asyncio.to_thread(sandbox_manager.resize, exec_id, rows, cols)
        except Exception:
            logger.warning("Terminal: falha ao redimensionar exec %s", exec_id[:12])


async def _reject(websocket: WebSocket, code: int, message: str) -> None:
    """Envia frame de erro JSON e fecha a ligação com o código próprio."""
    try:
        await websocket.send_text(json.dumps({"type": "error", "code": code, "message": message}))
        await websocket.close(code=code)
    except Exception:
        pass