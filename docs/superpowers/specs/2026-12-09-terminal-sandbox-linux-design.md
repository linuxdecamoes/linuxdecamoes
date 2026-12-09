# Spec — Terminal Lab: Sandbox Linux Virtual por Utilizador

- **Data:** 2026-12-09
- **Ramo:** `feat/terminal-sandbox-linux`
- **Estado:** Implementado e verificado localmente (2026-12-09); deploy VPS pendente (§10 do agents.md)
- **Substitui:** a ideia original de "Fase 5 — Terminal K8s" (pods efémeros Kubernetes), que ficou fora do âmbito e nunca foi implementada.

---

## 1. Objetivo

Dar a cada utilizador autenticado um **terminal Linux real no browser** (`/lab`),
num **sandbox efémero e isolado**, para praticar os comandos dos manuais LPI
("Aprender → Praticar → Certificar"). O utilizador pediu explicitamente um
"**OS virtual Linux para os utilizadores terem sandbox**".

## 2. Decisão arquitetural: contentores Docker, não Kubernetes nem VMs

| Opção | Avaliação |
|-------|-----------|
| **Kubernetes (pods efémeros)** — ideia original da Fase 5 | ❌ Não existe cluster K8s; a VPS corre Docker Compose; custo e complexidade incompatíveis com a filosofia "zero custos" (§9 do agents.md). |
| **VM por utilizador (QEMU/KVM, Firecracker)** | ❌ Sem KVM disponível na VPS atual; arranque lento (segundos→minutos); gestão de imagens/overhead elevado; overkill para praticar shell. |
| **Contentor Docker por utilizador (escolha)** | ✅ Já é a orquestração do projeto (Compose na VPS); arranque em ~1s; isolamento de kernel + cgroups nativos do Docker; API simples via Docker Engine API (unix socket); upgrade path documentado (§7). |

**Conclusão:** cada sessão de terminal = um contentor Linux efémero
(`linuxdecamoes/sandbox`) criado sob demanda pelo backend FastAPI, com limites
de recursos, utilizador não-root e TTL. O browser liga-se through WebSocket
(xterm.js ⇄ FastAPI ⇄ Docker Engine API).

> Nota de honestidade intelectual: não é um "SO virtual" completo (sem kernel
> próprio, sem systemd/init) — é um ambiente Linux userland isolado por
> contentor. Para a prática LPI (shell, ficheiros, processos,-permissões,
> redes básico) é suficiente e é o que o mercado faz (playground, killercoda,
> etc.).

## 3. Arquitetura

```text
Browser (xterm.js)                     VPS / Docker Host
┌───────────────────┐   wss            ┌─────────────────────────────────┐
│ /lab (Next.js)    │◄────────►┌──────┴───────────────┐                  │
│ Clerk token no    │   JSON/  │ Backend FastAPI      │  unix socket     │
│ handshake         │   bytes  │ /api/terminal/ws     │◄────┐            │
└───────────────────┘          │  · verifica JWT Clerk│         │        │
                               │  · SandboxManager    │   ┌───┴────────┐ │
                               └──────────────────────┘   │ Docker     │ │
                                      │ exec (bash,tty)   │ Engine     │ │
                                      └──────────────────►│ (daemon)   │ │
                                                          └───┬────────┘ │
                                                    ┌─────────▼────────┐ │
                                                    │ camoes-sandbox   │ │
                                                    │ contentor/user   │ │
                                                    │ non-root, limits │ │
                                                    └──────────────────┘ │
```

### 3.1 Imagem sandbox (`backend/sandbox/Dockerfile`)

- Base: `debian:bookworm-slim` (~30 MB base, userland completo o suficiente).
- Pacotes para prática LPI: `bash`, `coreutils`, `procps`, `psmisc`, `less`,
  `nano`, `iproute2`, `iputils-ping`, `curl`, `wget`, `git`, `tree`, `file`,
  `diffutils`, `findutils`, `tar`, `gzip`, `man-db`, `locales` (pt_PT).
- Utilizador não-root `aluno` (uid 1000), home `/home/aluno`, shell `/bin/bash`.
- Sem `sudo`, sem pacotes de compilação, sem daemon init.
- Tag: `linuxdecamoes/sandbox:latest` (configurável via `SANDBOX_IMAGE`).

### 3.2 Backend

**Novo pacote `backend/sandbox/`:**

- `manager.py` — `SandboxManager` (singleton):
  - Ligação ao daemon Docker via `/var/run/docker.sock` (lib `docker`).
  - `get_or_create(user_id)` → contentor por utilizador com nome
    `camoes-sb-<sha256(user_id)[:16]>`, labels de rastreio.
  - Limites de segurança/recursos (defaults configuráveis):
    - `mem_limit: 256m`, `memswap_limit: 256m` (sem swap),
    - `nano_cpus: 50000` (0.5 CPU), `pids_limit: 256`,
    - `security_opt: ["no-new-privileges:true"]`, `cap_drop: ["ALL"]`,
      `cap_add: ["NET_RAW"]` (ping sem privilégios; testado — o
      `ping_group_range` sozinho não chega em todos os kernels, ex. WSL2),
    - filesystem gravável (a prática exige escrita); quota de disco fica para
      futuro (§7 — limitação do overlay2 documentada).
  - TTL de inatividade: reaper em background (a cada 60s) mata e apaga
    contentores sem sessão ativa há > `SANDBOX_IDLE_TTL` (default 30 min).
  - Teto global de contentores ativos: `SANDBOX_MAX_SESSIONS` (default 20)
    → nova sessão recusa com mensagem amigável (PT-PT).
- `auth.py` — verificação de JWT de sessão Clerk:
  - `PyJWT` + `PyJWKClient` contra `CLERK_JWKS_URL`
    (`https://<domínio>.clerk.accounts.dev/.well-known/jwks.json`).
  - Valida assinatura (RS256/ES256), expiração e emissor.
  - **Fail-closed:** sem `CLERK_JWKS_URL` configurado → o endpoint devolve
    503 (nunca abrir o terminal sem autenticação).

**Novo router `backend/api/terminal.py`:**

- `WebSocket /api/terminal/ws?token=<jwt>`:
  1. Verifica o JWT **antes** do `accept` (falha → close code 4401).
  2. Obtém/cria o contentor do utilizador.
  3. Cria `exec` com `/bin/bash --login`, `stdin=True`, `tty=True`,
     `env TERM=xterm-256color`, `user=aluno`.
  4. Ponte bidireccional:
     - binário WebSocket ⇄ socket do exec (bytes crus do terminal);
     - texto WebSocket = frame de controlo JSON:
       `{"type":"resize","cols":N,"rows":M}` → `POST /exec/{id}/resize`;
       `{"type":"ping"}` → `{"type":"pong"}`.
  5. À desconexão: o contentor **mantém-se vivo** até ao TTL (o filesystem do
     aluno persiste durante a sessão de estudo; reconnect cria novo bash no
     mesmo contentor).
- Leitura do socket do exec corre em thread (docker-py é síncrono), com
  `call_soon_threadsafe` para o loop asyncio; escrita usa `to_thread`.

**Config (`core/config.py`)** — novos settings:
`SANDBOX_IMAGE`, `SANDBOX_IDLE_TTL_MINUTES`, `SANDBOX_MAX_SESSIONS`,
`SANDBOX_MEM_LIMIT`, `SANDBOX_CPUS`, `CLERK_JWKS_URL`, `TERMINAL_ENABLED`
(feature flag, default `true`).

**Compose (`docker-compose.yml`)** — serviço `backend`:
- mount `/var/run/docker.sock:/var/run/docker.sock` (necessário para gerir
  contentores; risco documentado em §6),
- env: `SANDBOX_IMAGE`, `CLERK_JWKS_URL`, `TERMINAL_ENABLED`.

### 3.3 Frontend

- **Deps novas:** `@xterm/xterm` + `@xterm/addon-fit` (runtime leve; não viola
  ADR-001 — é UI de terminal, não animação).
- `src/components/lab/terminal-session.tsx` (Client Component):
  - `getToken()` do Clerk → abre `WebSocket` para
    `NEXT_PUBLIC_API_URL` (http→ws) ou same-origin em produção (NGINX já
    faz proxy `/api/` → 8000).
  - xterm com tema lido dos tokens OKLCH `--terminal-*` (Norma 01: zero cores
    hardcoded — resolve também o item de roadmap "design system /lab").
  - `FitAddon` + `ResizeObserver` → envia frames `resize`.
  - Estados visíveis: *a ligar / a criar sandbox / ligado / erro / sessão
    terminada*, com botão "Reconectar".
- `src/app/(dashboard)/lab/page.tsx` — Server Component reescrito:
  - mantém gating Clerk (`auth()` → redirect),
  - layout: barra de estado + painel do terminal (tokens, sem `#0E1525`),
  - sidebar de manuais mantida como contexto (ligações aos tópicos).

## 4. Fluxo de uma sessão

1. Utilador autenticado abre `/lab`.
2. Cliente pede token Clerk e abre WS `/api/terminal/ws?token=…`.
3. Backend valida JWT → cria contentor (1.ª vez, ~1-2s) → exec bash+tty → ponte.
4. Aluno pratica; o filesystem persiste enquanto o contentor viver (TTL 30 min
   de inatividade; reconnect retoma o mesmo contentor).
5. Reaper limpa contentores expirados; o host nunca acumula sandbox zumbis.

## 5. Segurança

| Risco | Mitigação (MVP) |
|-------|-----------------|
| Acesso anónimo ao shell | JWT Clerk obrigatório, verificação fail-closed no WS. |
| Escalação para root no contentor | `no-new-privileges`, `cap_drop ALL` (+`NET_RAW` só para ping), user não-root, sem sudo. |
| Fork bombs / exaustão CPU/RAM | `pids_limit 256`, `mem_limit 256m`, `nano_cpus 0.5`. |
| Abuso de disco | Documentado como limitação (§7); mitigação futura: quota xfs/overlay ou tmpfs root. |
| Socket Docker exposto ao backend | Risco aceite e documentado (§6); backend é o único consumidor; rede isolada do compose. |
| Conteúdo malicioso partilhado entre users | Cada user tem contentor próprio; nada é partilhado. |

## 6. Risco aceite: mount do socket Docker no backend

Montar `/var/run/docker.sock` no contentor do backend dá-lhe controlo total do
daemon. É o padrão da indústria para ferramentas deste tipo (JupyterHub,
Theia, code-server com Docker), aceite aqui por:
(i) o backend já é componente de confiança (tem secrets da BD/Clerk/Groq);
(ii) a alternativa (proxy TCP dedicado + TLS) adds complexidade sem ganho real
na mesma VPS; (iii) os contentores sandbox têm limites e não são privilegiados.
**Alternativa futura:** rootless Docker ou gVisor/runsc como runtime.

## 7. Limitações e upgrade path (documentar, não bloquear MVP)

- **Sem quota de disco por contentor** — limitação do overlay2; futuro:
  `--storage-opt size=` (xfs pquota) ou tmpfs na root.
- **Sem init/systemd** — pratique com bash direto; suficiente para LPI 101/102.
- **Rede em bridge** — alunos podem fazer `curl` para fora (útil p/ prática
  web); futuro: rede isolada + proxy apenas para mirrors.
- **Escala:** se um dia houver cluster K8s, o `SandboxManager` é a única camada a
  trocar (Job/Pod efémero + `kubectl exec`); a interface WebSocket e o
  frontend mantêm-se. (gVisor/Kata se isolamento de kernel for exigência.)

## 8. Critérios de aceitação

- [ ] `/lab` abre terminal xterm funcional para utilizador autenticado.
- [ ] Comandos LPI típicos funcionam (`ls`, `ps`, `grep`, `ping`, `curl`, `git`…).
- [ ] Sem JWT válido → conexão recusada (close 4401), nunca shell aberto.
- [ ] `CLERK_JWKS_URL` ausente → endpoint devolve 503 (fail-closed).
- [ ] Limites aplicados (testar `ulimit`/cgroups: fork bomb não derruba o host).
- [ ] Reaper apaga contentor após TTL sem sessão.
- [ ] Zero cores hardcoded no `/lab` (tokens `--terminal-*`).
- [ ] `npm run lint` + `npm run build` verdes; backend compila (`compileall`).
- [ ] Imagem sandbox constrói com `docker build backend/sandbox/`.

## 9. Referências

- Docker Engine API — exec/resize: <https://docs.docker.com/reference/api/engine/>
- Clerk JWT verification (JWKS): <https://clerk.com/docs/backend-requests/handling/jwks>
- xterm.js: <https://xtermjs.org>
- [[07-Roadmap]] · [[02-Backend]] · [[05-Docker]] · ADR-001 · Norma 01