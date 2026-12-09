"""Autenticação do Terminal Lab — verificação de JWT de sessão Clerk.

O WebSocket do terminal (/api/terminal/ws) exige um JWT de sessão Clerk
válido. A verificação usa as chaves públicas JWKS da instância Clerk
(`CLERK_JWKS_URL`). Fail-closed: sem JWKS configurado, nada é aceite.

Spec: docs/superpowers/specs/2026-12-09-terminal-sandbox-linux-design.md §3.2
"""

from __future__ import annotations

import logging

import jwt
from jwt import PyJWKClient

from core.config import settings

logger = logging.getLogger(__name__)

_jwk_client: PyJWKClient | None = None

# Algoritmos de assinatura de sessões Clerk (RS256 e ES256 consoante a instância)
_ALLOWED_ALGORITHMS = ["RS256", "ES256"]


def get_jwk_client() -> PyJWKClient | None:
    """Devolve o cliente JWKS (cache de chaves) ou None se não configurado."""
    global _jwk_client
    if not settings.CLERK_JWKS_URL:
        return None
    if _jwk_client is None:
        _jwk_client = PyJWKClient(settings.CLERK_JWKS_URL, cache_keys=True)
        logger.info("Terminal Lab: cliente JWKS Clerk inicializado")
    return _jwk_client


def verify_clerk_token(token: str) -> str | None:
    """Valida um JWT de sessão Clerk.

    Devolve o `sub` (user id do Clerk) se o token for válido e não expirado;
    `None` em qualquer falha (assinatura, expiração, JWKS indisponível).
    Nunca lança exceções — o chamador decide o close code.
    """
    client = get_jwk_client()
    if client is None:
        logger.warning("Terminal Lab: CLERK_JWKS_URL não configurado — a recusar token")
        return None
    try:
        signing_key = client.get_signing_key_from_jwt(token)
        payload = jwt.decode(
            token,
            signing_key.key,
            algorithms=_ALLOWED_ALGORITHMS,
            options={"verify_aud": False},
        )
    except jwt.ExpiredSignatureError:
        logger.info("Terminal Lab: token Clerk expirado")
        return None
    except Exception as exc:  # PyJWT levanta tipos diversos (DecodingError, etc.)
        logger.info("Terminal Lab: token Clerk inválido (%s)", type(exc).__name__)
        return None

    sub = payload.get("sub")
    return sub if isinstance(sub, str) and sub else None