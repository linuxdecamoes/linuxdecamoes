# Plano — Diagnóstico GSC 2026-12-10 + limpeza SEO/infra

Spec: `docs/superpowers/specs/2026-12-10-diagnostico-gsc-limpeza-seo-design.md`
Ramo: `fix/seo-gsc-2026-12-10` (base: `origin/master` = 522b1a0)

## Tasks

- [x] 1. Spec + plano (este par de ficheiros).
- [x] 2. `frontend/src/app/(dashboard)/layout.tsx` — noindex para `/dashboard/*` e `/lab`.
- [x] 3. Lastmod real do sitemap:
  - [x] `scripts/content-dates.sh` (git log por página estática e por manual; idempotente; sem `.git` não faz nada);
  - [x] `frontend/src/lib/content-dates.json` (baseline commitado, gerado localmente);
  - [x] `frontend/src/app/sitemap.ts` passa a ler o JSON (fs em build; fallback = omitir `lastModified`);
  - [x] `.github/workflows/deploy.yml` — regenerar antes do `docker compose up --build` (não-fatal).
- [x] 4. Remover `frontend/src/app/api/mdx-topics/route.ts` (morto) + atualizar `readme/03-Frontend.md` (remover linha; corrigir `/dashboard/lab` → `/lab`).
- [x] 5. `scripts/nginx-ws-headers.sh` — patch idempotente dos headers WS no `location /api/` (root; **âmbito estrito** ao vhost `linuxdecamoes.conf` validado por `server_name`; exige 1 bloco `/api/`; backup; `nginx -t` global antes do reload; rollback se o sed não matchar). `deploy.yml` circunscrito ao mesmo vhost (a deteção antiga podia patchar a config de outro site) + guarda do nº de blocos.
- [x] 6. `frontend/src/app/api/config/route.ts` — comentar o encobrimento em produção (fallback same-origin é o comportamento pretendido).
- [x] 7. Vault: `agents.md` §8.2 + `readme/07-Roadmap.md` (itens 3 e 5).
- [x] 8. Verificação: lint + build; meta robots no dev server; sitemap local com datas; smoke browser.

## 9. Pendente do dono (sudo na VPS — a CI não tem)

```bash
# A) Headers WS do Terminal Lab (handshake atual: 404 via NGINX; backend: 101)
sudo bash /opt/linuxdecamoes/scripts/nginx-ws-headers.sh
# Testar: /lab com sessão iniciada → terminal liga (ou handshake 101).

# B) Cert TLS da origem (expirou 22/10; www com erro; apex salvo pela Cloudflare)
#    Scoped ao cert do linuxdecamoes — não toca nos certs dos outros sites:
sudo certbot renew --dry-run --cert-name linuxdecamoes.com   # ver o motivo da falha
sudo tail -n 60 /var/log/letsencrypt/letsencrypt.log
# Recomendação: DNS-01 com token Cloudflare (funciona com o proxy ativo):
sudo certbot certonly --manual --preferred-challenges dns \
  -d linuxdecamoes.com -d www.linuxdecamoes.com
# Alternativa: pôr o registo A do apex a «cinza» (DNS only), renovar via HTTP-01, reativar proxy.
sudo systemctl reload nginx
```

## 10. Pendente de dados (GSC)

- Lista das 106 URLs em 404 e das 97 bloqueadas pelo robots (GSC → Indexação → Não indexadas → clique no motivo) → decidir 301s/limpeza.
- Identificar a «página indexada sem conteúdo» (1) na Inspeção de URLs.
- Reenviar o sitemap no GSC depois do deploy desta limpeza (vai mudar — lastmod).
