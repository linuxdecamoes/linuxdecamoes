# Deploy Automático — Linux de Camões

## Visão Geral

Este guia descreve, passo a passo, como a aplicação **Linux de Camões** é
publicada na VPS (`<VPS_USER>@<VPS_IP>`, porta SSH `<SSH_PORT>` — ver os
secrets do GitHub configurados na equipa) e como fica configurada para que
**cada push ao GitHub atualize automaticamente o ambiente de produção**. Não
há passos mágicos nem comandos obscuros: o fluxo é um pipeline CI/CD que corre
lint e build primeiro, e só depois toca na VPS.

> ⚠️ **Segurança (importante):** o repositório `linuxdecamoes` é **público**.
> Chaves de API, tokens e chaves SSH **nunca** são commitados — os ficheiros
> `.env` estão no `.gitignore` e só existem na VPS. O que é partilhado no GitHub
> são apenas placeholders (`gsk_your_groq_api_key_here`, etc.).

## Arquitetura do Pipeline

```
          push para master
                │
                ▼
   ┌─────────────────────────────┐
   │  GitHub Actions             │
   │  (.github/workflows/deploy.yml)
   │                             │
   │  job "verify"               │
   │   • npm ci                  │
   │   • npm run lint            │
   │   • npm run build           │
   │        │ (passou)           │
   │        ▼                    │
   │  job "deploy"               │
   │   • SSH → VPS               │
   └─────────────────────────────┘
                │
                ▼
   VPS (<VPS_USER>@<VPS_IP>:<SSH_PORT>)
   • git fetch + git reset --hard
   • docker compose up --build -d
```

O job `deploy` só é executado depois de `verify` passar. Se os secrets do
GitHub ainda não estiverem configurados, o job é **ignorado** (não falha) — o
primeiro push funciona logo à partida.

## 1. Provisionamento Inicial (uma vez)

Na VPS (Ubuntu/Debian), corre **numa só linha** (se partires o comando em duas,
o terminal devolve `curl: (2) no URL specified`):

```bash
curl -fsSL https://raw.githubusercontent.com/linuxdecamoes/linuxdecamoes/master/scripts/setup-vps.sh | bash
```

Alternativa mais segura (evita problemas de colagem no terminal):

```bash
curl -fsSL -o setup-vps.sh https://raw.githubusercontent.com/linuxdecamoes/linuxdecamoes/master/scripts/setup-vps.sh
bash setup-vps.sh
```

O script `scripts/setup-vps.sh`:

1. Instala Docker + plugin Docker Compose;
2. Clona o repositório para `/opt/linuxdecamoes` (branch `master`);
3. Cria os `.env` a partir dos `.env.example` (raiz, `backend/`, `frontend/`);
4. Garante que o teu utilizador pertence ao grupo `docker`.

## 2. Preencher os `.env` (chaves reais)

Edita os três ficheiros na VPS e coloca as chaves reais:

```bash
vim /opt/linuxdecamoes/.env                    # GROQ_API_KEY, CLERK_*, POSTGRES_*
vim /opt/linuxdecamoes/backend/.env            # DATABASE_URL local
vim /opt/linuxdecamoes/frontend/.env.local     # NEXT_PUBLIC_CLERK_*, NEXT_PUBLIC_API_URL
```

**Aviso:** estes ficheiros contêm credenciais reais e **nunca** se commitam —
o repositório é público. Estão cobertos pelo `.gitignore` e o `setup-vps.sh`
copia-os apenas de `.env.example` (que só tem placeholders).

## 3. Subir os Serviços Manualmente (verificação)

Ainda na VPS, sobe os serviços para confirmar que está tudo a funcionar antes
de configurar o deploy automático:

```bash
cd /opt/linuxdecamoes
docker compose up --build -d
docker compose ps        # db/backend/frontend Up (healthy)
```

Portas usadas: `3001` (frontend), `8000` (backend), `5432` (PostgreSQL) — todas
vinculadas a `127.0.0.1` no `docker-compose.yml` (não acessíveis de fora da
VPS). O acesso público passa sempre pelo reverse proxy com TLS.

### PostgreSQL — user e password

O user e a password da base de dados são definidos no `docker-compose.yml` e no
`.env` da raiz. **Default:** user `kubeai`, password `kubeai`, db `kubeai` — o
compose lê de `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB`, com fallback
para `kubeai` se não forem definidos.

> ⚠️ **A password só é aplicada quando o volume `pgdata` é criado.** Se o
> contentor já arrancou antes, mudar o `.env` **não muda** a password real do
> PostgreSQL (fica gravada no volume). Duas opções:
>
> - **Instalação nova / sem dados importantes:** `docker compose down -v` e
>   `docker compose up --build -d` (apaga o volume e recria com a nova password).
> - **Com dados existentes:** mudar por SQL (não apaga nada):
>
> ```bash
> docker exec -it linuxdecamoes-db-1 psql -U kubeai -d kubeai -c "ALTER USER kubeai WITH PASSWORD 'A_NOVA_PASSWORD';"
> ```
>
> E **alinhar a `DATABASE_URL`** no `backend/.env` com a nova password, senão o
> backend falha a ligação (dentro da rede Docker o host da BD é `db`, não
> `localhost`):
>
> ```
> DATABASE_URL=postgresql+asyncpg://kubeai:A_NOVA_PASSWORD@db:5432/kubeai
> ```

## 4. Chave SSH para o GitHub Actions

O GitHub Actions entra na VPS por SSH com uma chave dedicada. Na VPS:

```bash
ssh-keygen -t ed25519 -C "github-actions-deploy" -f ~/.ssh/github_actions
cat ~/.ssh/github_actions.pub >> ~/.ssh/authorized_keys
```

A chave privada vai para o segredo `VPS_SSH_KEY` (passo seguinte). A porta SSH
é `<SSH_PORT>` (configurada no `sshd` da VPS).

## 5. Secrets do GitHub

No GitHub, vai a **Settings → Secrets and variables → Actions → New
repository secret** e cria:

| Segredo | Valor |
|---------|-------|
| `VPS_HOST` | IP da VPS (não publicado nesta doc — ver gestor de secrets da equipa) |
| `VPS_USER` | utilizador SSH da VPS |
| `VPS_SSH_KEY` | conteúdo privado de `~/.ssh/github_actions` (copiado na VPS) |
| `VPS_PORT` | porta SSH da VPS |
| `VPS_APP_PATH` | `/opt/linuxdecamoes` |

> **Aviso de segurança:** o IP, utilizador e porta SSH reais da VPS não devem
> ser publicados neste repositório público — dão a um atacante um alvo
> concreto para brute-force/credential-stuffing sem qualquer reconhecimento
> prévio. O que **nunca** se partilha em docs ou no repo é o conteúdo de
> `VPS_SSH_KEY`, qualquer chave de API, ou os valores reais de host/user/porta.

## 6. Primeiro Deploy (automático)

Com os secrets configurados, basta fazer push para `master`:

```bash
git push origin master
```

O GitHub Actions corre `verify` (lint + build do frontend, 132 páginas SSG) e,
se passar, corre `deploy`, que na VPS faz `git fetch` + `git reset --hard` e
`docker compose up --build -d`. A partir daqui, **todo o push a `master`
atualiza a VPS automaticamente**.

> Nota: os `paths-ignore` do workflow ignoram alterações apenas de
> documentação (`readme/`, `docs/`, `**.md`) — um push só de docs não
> dispara build/deploy desnecessários.

## 7. Deploy Manual (fallback)

Se precisares de atualizar a VPS sem passar pelo CI:

```bash
ssh -p <SSH_PORT> <VPS_USER>@<VPS_IP>
cd /opt/linuxdecamoes
git pull
docker compose up --build -d
```

## 8. Backups

### Backup local (bash, via cron)

Corre diariamente às 03:00 — `pg_dump` do PostgreSQL + tar do volume `pgdata`,
guardado em `/opt/linuxdecamoes/backups/` com retenção de 7 dias:

```bash
(crontab -l 2>/dev/null; echo "0 3 * * * /opt/linuxdecamoes/scripts/backup.sh >> /var/log/linuxdecamoes-backup.log 2>&1") | crontab -
```

### Backup para S3/AWS (Python)

Envia o dump para um bucket S3 (AWS, Cloudflare R2 ou MinIO):

```bash
pip install boto3
export S3_BUCKET=linuxdecamoes-backups
export AWS_ACCESS_KEY_ID=AKIA...            # ← placeholder, chave real via env
export AWS_SECRET_ACCESS_KEY=...
python3 scripts/backup_s3.py
```

### Restauro

```bash
./scripts/restore.sh backups/pg_2026-08-01_030000.dump
```

## 9. Reverse proxy (NGINX) e Terminal Lab (Fase 7)

O browser liga o terminal por **WebSocket** ao backend. Se o NGINX fizer
proxy de `/api/` sem os headers de upgrade, o handshake pendura (o cliente
tem timeout de 8s e mostra erro, mas o terminal não funciona). Configuração
mínima para o location do backend:

```nginx
location /api/ {
    proxy_pass http://127.0.0.1:8000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    # sessões de terminal vivem até 30 min de inatividade
    proxy_read_timeout 3600s;
    proxy_send_timeout 3600s;
}
```

> **Nota (2026-12-09, atualizada 2026-12-10):** o pipeline de deploy tenta
> aplicar estes headers de forma idempotente, mas **só ao vhost
> `linuxdecamoes.conf`** (âmbito estrito — a VPS partilha o NGINX por outros
> sites) e exige root ou `sudo` sem password; sem eles (caso atual: uid 1001
> sem sudo) salta com aviso. Aplicação manual recomendada:
> `sudo bash scripts/nginx-ws-headers.sh` — idempotente, com validação de
> âmbito (`server_name`), backup, `nginx -t` global antes do reload (sem
> reload se falhar — os outros sites ficam intocados) e rollback. O snippet
> acima fica como referência.

> **Cert (2026-12-10):** a renovação automática usa authenticator webroot
> (`/var/www/certbot`), mas havia duas falhas: o vhost não servia
> `.well-known/acme-challenge/` (404) **e não tinha bloco de porta 80** — o
> desafio HTTP-01 caía no catchall (`server_name _`) com 404 nos dois
> domínios. Causa da expiração do cert a 22/10/2026. Aplicar
> `sudo bash scripts/nginx-acme-webroot.sh` (scope estrito: só
> `linuxdecamoes.conf`; adiciona o location no 443 e um bloco `:80` com
> redirect para https; backup, `nginx -t`, rollback) e depois
> `sudo certbot renew --cert-name linuxdecamoes.com` +
> `sudo systemctl reload nginx`. O timer do certbot passa a renovar sozinho.

Requisitos adicionais do Terminal Lab na VPS:

1. **Imagem sandbox:** `docker build -t linuxdecamoes/sandbox:latest backend/sandbox/`
   (ou pull de imagem pública e `SANDBOX_IMAGE` ajustado).
2. **`CLERK_JWKS_URL`** no `.env` da VPS: JWKS da instância de produção
   (ex.: `https://clerk.linuxdecamoes.com/.well-known/jwks.json`). Sem isto,
   o endpoint devolve 503/4403 (fail-closed) — deliberado.
3. **Socket Docker no backend:** já vem no `docker-compose.yml`
   (`/var/run/docker.sock`); risco aceite e documentado na spec da Fase 7.
4. **`API_BASE_URL`** (frontend): vazio ⇒ same-origin via NGINX (recomendado
   em produção); definir apenas se o browser alcançar o backend noutro host.

## Troubleshooting

| Problema | Causa provável | Solução |
|----------|----------------|---------|
| Job `deploy` skipped | Secrets não configurados | Criar os secrets (§5); o job passa a correr no próximo push |
| `docker compose up` falha no build do frontend | Vault `../Vault` não existe na VPS | Confirmar que `frontend/src/content/manuals/` está commitado (os 146 `.mdx` — o build não precisa do Vault) |
| Frontend/backend inacessíveis publicamente | Reverse proxy mal configurado | As portas `3001`/`8000`/`5432` ficam **sempre** só em `127.0.0.1` — nunca as abrir diretamente à internet; corrigir a configuração do reverse proxy (nginx/Caddy) com TLS |
| Rate limit da Groq | Quizzes pendentes de geração | Esperar reset diário ou trocar para `llama-3.1-8b-instant` |
| `docker compose ps` mostra serviço Down | .env sem chaves ou erro de arranque | Ver `docker compose logs <serviço>` |
| Backend não liga à BD (password inválida) | Password só muda com o volume criado | `ALTER USER ... WITH PASSWORD` ou `docker compose down -v`; alinhar `DATABASE_URL` no `backend/.env` |
| SSH `Permission denied` no deploy | `VPS_SSH_KEY` errado ou `authorized_keys` sem a chave pública | Regenerar e reconfigurar (§4–§5) |

## Referências

- Workflow CI/CD: `.github/workflows/deploy.yml`
- Provisionamento: `scripts/setup-vps.sh` · Backups: `scripts/backup.sh`, `scripts/backup_s3.py`, `scripts/restore.sh`
- Compose e Dockerfiles: `docker-compose.yml`, `frontend/Dockerfile`, `backend/Dockerfile`
- Visão geral do projeto: [[01-Visao-Geral]] · Docker: [[05-Docker]] · Roadmap: [[07-Roadmap]]
