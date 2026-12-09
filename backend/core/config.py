from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Nome público da API (identidade de produto = "Linux de Camões")
    APP_NAME: str = "Linux de Camões API"
    APP_VERSION: str = "0.1.0"
    DEBUG: bool = False

    # Identificador de infraestrutura: o nome da base de dados / db_user "kubeai"
    # NÃO é branding (não é visível ao utilizador); alterá-lo exige migração da BD.
    DATABASE_URL: str = "postgresql+asyncpg://kubeai:kubeai@db:5432/kubeai"

    CLERK_SECRET_KEY: str = ""
    CLERK_PUBLISHABLE_KEY: str = ""
    # JWKS do Clerk para verificar JWTs de sessão no WebSocket do terminal.
    # Ex.: https://<instancia>.clerk.accounts.dev/.well-known/jwks.json
    # Fail-closed: vazio => terminal recusa todas as ligações (503/4401).
    CLERK_JWKS_URL: str = ""

    GROQ_API_KEY: str = ""

    CORS_ORIGINS: list[str] = ["http://localhost:3000", "http://localhost:3001"]

    # ── Terminal Lab (Fase 7) — sandbox Linux por utilizador ──────────
    # Spec: docs/superpowers/specs/2026-12-09-terminal-sandbox-linux-design.md
    TERMINAL_ENABLED: bool = True
    SANDBOX_IMAGE: str = "linuxdecamoes/sandbox:latest"
    # Minutos de inatividade antes de o contentor ser removido pelo reaper.
    SANDBOX_IDLE_TTL_MINUTES: int = 30
    # Teto global de contentores sandbox ativos (proteção do host).
    SANDBOX_MAX_SESSIONS: int = 20
    SANDBOX_MEM_LIMIT: str = "256m"
    SANDBOX_CPUS: float = 0.5  # 0.5 CPU (nano_cpus)
    SANDBOX_PIDS_LIMIT: int = 256

    class Config:
        env_file = ".env"


settings = Settings()