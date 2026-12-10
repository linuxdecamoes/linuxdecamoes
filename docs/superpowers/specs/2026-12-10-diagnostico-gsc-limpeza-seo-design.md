# Spec — Diagnóstico GSC 2026-12-10 + limpeza SEO/infra

**Data:** 2026-12-10 · **Ramo:** `fix/seo-gsc-2026-12-10` · **Estado:** executado
**Disparador:** dono reportou no Google Search Console «263 páginas não indexadas» e «página indexada sem conteúdo» após o push de 2026-12-09, suspectando regressão do deploy.

## 1. Pergunta

O push de 2026-12-09 (Fase 7 Terminal Lab + auditoria SEO D5/D6/D7 + NGINX) quebrou o site ou a indexação?

## 2. Diagnóstico (evidência reunida em 2026-12-10)

### 2.1 O push NÃO é a causa dos «263 não indexadas»

| Evidência | Verificação |
|---|---|
| As 124 URLs do sitemap em produção devolvem **todas 200** | varrimento HTTP um-a-um (Invoke-WebRequest) |
| Nenhum slug/rota mudou entre Setembro e Dezembro | `git diff ad296fa..master` — só títulos/descrições (D6) |
| O gráfico GSC termina a **07/12** (atraso de 2–3 dias); o push foi a 09/12 | export xlsx `linuxdecamoes.com-Coverage-2026-12-10.xlsx` |
| Os saltos de 01/12 (2→63 indexadas) e 05/12 (+193 URLs conhecidas; impressões 4→17→31) **antecedem** o push | mesmo export |
| **Zero deploys entre 10/09 e 09/12** | `gh run list` |

Conclusão: foram eventos do lado do Google (indexação destravou a 01/12; descoberta massiva de URLs a 05/12; impressões a subir). Trajetória boa para um site de ~4 meses.

### 2.2 Descodificação das 263 «não indexadas»

| Motivo | N.º | Natureza |
|---|---|---|
| Não encontrado (404) | 106 | URLs legadas/externas que o Google ainda lembra — nenhuma URL atual está em 404. Lista exata pendente (GSC ou log NGINX). |
| Bloqueada pelo robots.txt | 97 | App/auth (`/dashboard/*`, `/lab`, `/sign-*`, `/api/*`) descobertas pelos links de header/footer das páginas públicas (incl. variantes `/dashboard/chat?q=…` do link «Perguntar à IA», único por tópico). Páginas que não devem ser indexadas — ruído, não avaria. |
| Detetada – não indexada | 47 | Variantes/app; normal em site jovem. |
| Excluída pela etiqueta noindex | 4 | `/sign-in`, `/sign-up` (+variantes) — **intencional** (`(auth)/layout.tsx`). |
| Rastreada – não indexada | 7 | Escolha do Google (site sem autoridade). |
| Página com redirecionamento | 2 | Fluxos de autenticação. |

«Página indexada sem conteúdo» (1, não crítico): identificar na Inspeção de URLs do GSC.

### 2.3 Regressões/bugs reais encontrados (independentes do GSC)

1. **🔴 Cert TLS da origem expirado a 22/10/2026.** `www.linuxdecamoes.com` (DNS direto para a VPS, sem proxy Cloudflare) serve o cert expirado → erro no browser. O apex só sobrevive porque está atrás da Cloudflare (cert de borda válido até 2027-02-14). O `certbot.timer` corre diariamente mas as renovações falham desde ~Setembro (causa provável: desafio HTTP-01 interceptado pela Cloudflare no registo proxied).
2. **🔴 Terminal Lab quebrado em produção.** Handshake WebSocket `/api/terminal/ws`: backend direto → `101 Switching Protocols`; via NGINX → `404`. O patch de headers WS do `deploy.yml` só aplica com root/sudo passwordless (`sudo -n true`) — a CI não tem («AVISO: sem root/sudo — patch NGINX pendente»). O lab do browser não consegue ligar. **Risco adicional detetado:** a deteção do ficheiro a patchar (`grep -rl "location /api/"` em todas as configs) podia apanhar a config de **outro site** da mesma VPS — circunscrita ao vhost linuxdecamoes neste task.
3. **🟡 `/api/config` e `/api/mdx-topics` (rotas Next) encobertas em produção:** o NGINX faz proxy de todo `/api/*` para o FastAPI, que devolve 404. O lab sobrevive pelo fallback same-origin (`fetchApiBaseUrl` → `""` → `wss://…/api/terminal/ws`), que é exatamente o comportamento pretendido em produção; `/api/mdx-topics` não é usado por ninguém (código morto).
4. **🟡 Sitemap com `lastModified: new Date()`** — cada deploy diz ao Google que as 124 URLs mudaram (timestamp do build). Desperdiça crawl budget.
5. **🟡 noindex só em `/sign-*`** — a auditoria de 09/12 já recomendava noindex explícito em `/lab` e `/dashboard/*`.

## 3. Decisões

- **NGINX (headers WS + cert):** a CI não tem sudo → correção manual pelo dono via `scripts/nginx-ws-headers.sh` e `certbot` (scoped `--cert-name linuxdecamoes.com`; DNS-01 com token Cloudflare recomendado). **Âmbito estrito (restrição do dono, 2026-12-10):** a VPS partilha o NGINX por vários sites — o script só toca em `/etc/nginx/sites-enabled/linuxdecamoes.conf` (validado por `server_name linuxdecamoes.com`), exige exatamente 1 bloco `location /api/ {`, faz backup, corre `nginx -t` global antes do reload (sem reload se falhar — os outros sites ficam intocados) e reverte se o sed não matchar. O `deploy.yml` foi igualmente circunscrito ao vhost linuxdecamoes (a deteção antiga patchava o primeiro ficheiro com `location /api/` — Could ser a config de outro site → corrigido). Comandos no plano §9.
- **Lastmod do sitemap:** datas reais via `git log` (mtimes não servem: o `git reset --hard` da VPS achata-os; a imagem Docker não tem `.git`). Geração em `scripts/content-dates.sh` → `frontend/src/lib/content-dates.json` (commitado como baseline; regenerado no deploy antes do build). Sem data → omitir `lastModified` (honesto) em vez de mentir.
- **Granularidade lastmod:** por manual (6 datas) + por página estática (4). Tópicos herdam a data do manual. Coarse-grained mas verdadeiro; atualiza só quando o conteúdo muda.
- **noindex:** `(dashboard)/layout.tsx` novo (pass-through) com `robots: { index: false, follow: false }` — cobre `/dashboard/*` e `/lab` de uma vez, sem conflitar metadados existentes (nenhuma página do grupo os define).
- **`/api/mdx-topics`:** remover (morto; só mencionado em `readme/03-Frontend.md`, que se atualiza).
- **`/api/config`:** manter (útil em dev) + comentar o encobrimento em produção. Sem alteração de NGINX para isso (o fallback same-origin é o comportamento correto em produção).
- **Fora de âmbito:** 301s para os 106 404 (pendente da lista do GSC); redirect `www→apex` na Cloudflare (opção do dono); ruído do SearchAction `/manuals?q=` (mantém — já é funcional, D7).

## 4. Verificação

- `npm run lint` + `npm run build` (integration gate do vault).
- Meta robots via dev server: `/dashboard` e `/lab` → `noindex, nofollow`; `/manuals/010` → indexável.
- Sitemap local com lastmod reais (grep `lastmod` no XML gerado).
- Browser (smoke da home; sem alterações visuais esperadas).
- Pós-deploy (dono): `scripts/nginx-ws-headers.sh` + handshake WS → 101; cert renovado → `openssl s_client` com data futura.

## 5. Registo no vault

- `agents.md` §8.2 (entrada 2026-12-10) e `readme/07-Roadmap.md` (itens 3 e 5).

## 6. Resolução das 106 URLs em 404 (fecho 2026-12-10, com capturas do dono)

Lista completa das 106 URLs (capturas do GSC): quase todas caminhos do sistema
de ficheiros (`/etc/…`, `/dev/…`, `/proc/…`, `/boot/grub/…`) + fragmentos de
shell (`/=`, `/*`, `/+=`) + `/manuals/030/hello`, `/manuals/010/hello.sh` +
`/cdn-cgi/l/email-protection` + `http://linuxdecamoes.com/`.

- **Origem verificada:** crawl completo das 124 páginas do sitemap → **zero**
  hrefs para esses caminhos no site atual; o repo nunca os teve como links
  (`git log -S`). São URLs legadas de versões antigas do site, ainda no grafo
  de links do Google — sem correção possível em código; o Google abandona-as
  ao longo de semanas.
- **`/cdn-cgi/l/email-protection` (1 URL, bug real):** a Cloudflare obfusca os
  emails em texto claro (`privacidade@linuxdecamoes.pt` em `/privacidade`;
  `info@lpi.org` dentro de um exemplo de código em 030). O href obfuscado dá
  **404 até com fragmento válido** (endpoint de decode não servido neste zone)
  e quebra a exibição dos exemplos de código. Correção completa: **desligar
  «Email Address Obfuscation» no zone linuxdecamoes.com** (dashboard Cloudflare
  → Scrape Protection) — operação do dono; afeta só este zone.
  **Executado e verificado em produção (2026-12-10):** `/privacidade`,
  `/manuals/030/referencias-e-recursos-incorporados-do-html`,
  `/manuals/010/habilidades-ict-e-trabalhando-no-linux` e
  `/manuals/030/031-3-nocoes-basicas-de-http` servem os emails como texto
  literal, sem nenhum anchor `__cf_email__`/`/cdn-cgi/…` no HTML — a URL 404
  deixa de ser descoberta e sai do relatório do GSC sozinha.
- **97 «bloqueado pelo robots»:** ruído conhecido — 121 URLs desallowed encontradas a
  crawlar o site público (114 = variantes `/dashboard/chat?q=…` do link
  «Perguntar à IA» por tópico + 7 páginas da app). Inofensivo; decisão do dono
  de manter o link `<a>` (acessibilidade) já registada.

