# Plano — Terminal Lab: Sandbox Linux Virtual por Utilizador

- **Data:** 2026-12-09
- **Ramo:** `feat/terminal-sandbox-linux`
- **Spec:** `docs/superpowers/specs/2026-12-09-terminal-sandbox-linux-design.md`

## Tasks

### T1 — Imagem sandbox (`backend/sandbox/`)
- [x] `Dockerfile`: debian:bookworm-slim + userland LPI + user `aluno` (uid 1000).
- [x] `README.md`: como construir/publicar a imagem.
- Verificação: `docker build -t linuxdecamoes/sandbox:latest backend/sandbox/`.

### T2 — Backend: autenticação Clerk (`backend/sandbox/auth.py`)
- [x] Verificação JWT via `PyJWT` + `PyJWKClient` (`CLERK_JWKS_URL`).
- [x] Fail-closed quando `CLERK_JWKS_URL` vazio.
- [x] Deps em `requirements.txt`: `docker`, `PyJWT[crypto]`.

### T3 — Backend: `SandboxManager` (`backend/sandbox/manager.py`)
- [x] Cliente Docker (unix socket), criação/lookup de contentor por user.
- [x] Limites: mem 256m, 0.5 CPU, pids 256, no-new-privileges, cap_drop ALL
      (+cap_add NET_RAW para ping); filesystem gravável (quota de disco = futuro).
- [x] Reaper TTL (30 min) + teto global de sessões (20).
- [x] Feature flag `TERMINAL_ENABLED`.

### T4 — Backend: router WebSocket (`backend/api/terminal.py`)
- [x] `WS /api/terminal/ws?token=…` — auth antes do accept (4401).
- [x] exec bash+tty; ponte binária ⇄ socket; frames JSON `resize`/`ping`.
- [x] Registo em `main.py` + lifespan (arrancar/parar reaper).

### T5 — Compose + config
- [x] `docker-compose.yml`: mount docker.sock no backend + novas envs.
- [x] `core/config.py`: settings novos; `.env.example` atualizado.

### T6 — Frontend: terminal xterm.js
- [x] `components/lab/terminal-session.tsx` (Client Component): WS + Clerk
      token + FitAddon + tema via tokens `--terminal-*` + estados/reconexão.
- [x] Reescrever `(dashboard)/lab/page.tsx`: shell server component com
      tokens (eliminar `#0E1525` hardcoded).
- [x] `NEXT_PUBLIC_API_URL` documentado para dev local.

### T7 — Verificação
- [x] `cmd /c "npm run lint"` e `cmd /c "npm run build"` (frontend).
- [x] `python -m compileall backend` (ou container backend a arrancar).
- [x] Smoke test: stack Docker + browser (se Clerk JWKS disponível localmente).

### T8 — Vault
- [x] Registo em `readme/07-Roadmap.md` (nova fase) e `agents.md` §8.2.
- [ ] Commit atómico por task com mensagem convencional PT-PT.

## Resultados de verificação (2026-12-09)

| Verificação | Resultado |
|-------------|-----------|
| `docker build` da imagem sandbox | ✅ `linuxdecamoes/sandbox:latest` (Debian 12, user `aluno` uid 1000) |
| Smoke da imagem (limites + non-root + ping) | ✅ `id` = uid 1000; ping OK com `cap_add NET_RAW` |
| `npm run lint` | ✅ 0 erros (8 warnings pré-existentes) |
| `npm run build` | ✅ 137/137 páginas SSG |
| `python -m compileall backend` | ✅ |
| Stack Docker local (db+backend+frontend) | ✅ arranca; `/api/health` e `/api/terminal/status` OK |
| WS com token inválido | ✅ frame `error` + close 4401 (PT-PT) |
| WS caminho feliz (JWT forjado + JWKS de teste) | ✅ `ready` + contentor criado + `id`/`pwd`/`uname` + resize + ping/pong |
| Browser `/lab` sem sessão | ✅ redirect para `/sign-in?redirect_url=…/lab`, sem erros de consola |

**Lições aprendidas (ver §2 do protocolo anti-loop):**
- `exec_start(socket=True)` devolve objetos diferentes por plataforma:
  `socket.SocketIO` de só-leitura no Linux vs `NpipeSocket` no Windows —
  resolvido com o adaptador `ExecSocket` (`sandbox/manager.py`).
- `ping_group_range` sozinho não habilita ping em todos os kernels (WSL2) —
  `cap_add NET_RAW` é a solução portável.
- O JWKS da instância Clerk de dev pode ser derivado da publishable key
  (base64 do domínio) — útil para configurar `CLERK_JWKS_URL` localmente.
- **Testar através do caminho real de entrega** (bundle compilado + CSP do
  browser), não só a API diretamente — ver Incidente abaixo.

## Incidente 2026-12-09 — spinner infinito no browser do utilizador

O utilizador abriu `/lab` autenticado e o estado «A criar a tua sandbox
Linux…» ficou infinito. O meu E2E tinha testado a API diretamente
(`ws://localhost:8000`), não o caminho real (bundle + CSP). Três causas
raiz acumuladas:

1. **CSP a bloquear WebSocket:** `connect-src` do `next.config.ts` não
   incluía nenhuma origem `ws:`/`wss:` — `'self'` não cobre WebSocket. O
   browser bloqueava a ligação do xterm.js. → corrigido com as origens ws
   (dev + produção) em `connect-src`.
2. **Config de runtime inexistente + secrets no build:** o bundle é
   construído sem as envs (o `env_file` do compose só vale em runtime) e,
   pior, `.dockerignore` não excluíam `.env*` — o `.env.local` entrava no
   contexto de build (secrets em camadas da imagem + inlining indevido).
   → nova rota `/api/config` (leitura em runtime) + `.dockerignore`
   `.env*` no frontend e no backend.
3. **Cadeia `??` com string vazia:** `API_BASE_URL=""` (não-nullish)
   vencía o fallback. → `||` em vez de `??`.

**Rede de segurança adicionada:** timeout de handshake WS (8s) e de
`getToken()` (5s) — o estado «a criar» nunca fica infinito; o utilizador
recebe um erro acionável com botão de reconexão.

**Verificação pós-fix (contentor real):** `/api/config` →
`{"apiBaseUrl":"http://localhost:8000"}`; CSP servida inclui
`ws://localhost:8000`; lint 0 erros; build OK.

**E2E final no browser (sessão real do utilizador):** `/lab` → «Sandbox
ativa» → comando `id` escrito no xterm → `uid=1000(aluno) gid=1000(aluno)
groups=1000(aluno)` no output; captura de ecrã confirmada.

**4.ª armadilha descoberta no E2E:** `docker compose up -d <serviço>`
sem envs no shell **recria os contentores dependentes com envs vazias**
(`depends_on` + interpolação `${VAR}`), apagando segredos como
`CLERK_JWKS_URL` do backend. Correção: `.env` de desenvolvimento na raiz do
repo (gitignored), lido automaticamente pelo compose; armadilha documentada
em [[05-Docker]].

## Ordem de execução
T1 → T2 → T3 → T4 → T5 → T6 → T7 → T8 (commits por task).