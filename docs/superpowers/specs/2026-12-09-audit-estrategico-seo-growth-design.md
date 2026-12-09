# Auditoria Estratégica + Plano Executável — Linux de Camões (SEO, Growth, Produto)

- **Data:** 2026-12-09 · **Auditado por:** agente OpenCode (equipa sénior estratégia/SEO/UX-CRO/growth)
- **Âmbito:** https://linuxdecamoes.com + https://github.com/linuxdecamoes/linuxdecamoes
- **Regra do pedido:** não alterar código, não publicar conteúdo, não fazer deploy. Este documento É a entrega.
- **Honestidade métrica:** volumes de keyword e dados de tráfego NÃO foram verificados (sem acesso a Search Console/Keyword Planner). Onde falta dado, está marcado «a validar» com o método de medição. Nada foi inventado.

---

## 0. Fontes consultadas (todas acedidas em 2026-12-09)

| Fonte | URL | Facto chave |
|---|---|---|
| LPI Learning — tabela de traduções | https://learning.lpi.org/en/about/translations-table/ | Linux Essentials **2.0** (010-200) actual; LPIC-1 **5.0**; LPIC-2 **4.5**; materiais PT completos; rodapé **CC BY-NC-ND 4.0** |
| LPI — lição PT 011.1 (v2.0) | https://learning.lpi.org/pt/learning-materials/010-200/011/011.1/011.1_01/ | O "português" oficial da LPI é **PT-BR** ("você", "conteinerizados", "aplicativos"); rodapé CC BY-NC-ND 4.0 |
| LPI — article Linux Essentials 2.0 | https://www.lpi.org/articles/linux-professional-institute-releases-linux-essentials-version-2-0/ | Versão 2.0 publicada; traduções PT incluídas |
| Pearson VUE — LPI | https://www.pearsonvue.com/us/en/lpi.html | Exames Linux Essentials/LPIC-2 disponíveis em English, German, Japanese, **Portuguese (Brazilian)** — não em PT-PT |
| Linux Basecamp (concorrente directo, /pt) | https://linuxbasecamp.com/pt/tutorials | Curso grátis 28 tutoriais/257 lições sobre Linux Journey (**CC BY-SA 4.0**, compatível); simulados LPI 010-200/101/102; ferramentas (terminal simulator, cheat sheets, roadmaps); /pt é **PT-BR**; monetização All-Access |
| Concorrentes PT-BR | certificacaolinux.com.br · 4linux.com.br · udemy.com (LPIC-1 PT) · netacad.com/pt · lpibrasil.com.br · linuxpro.com.br | Preparatórios pagos/vídeo, autoridade alta em PT-BR |
| Concorrentes Portugal (pagos) | masterd.pt · linuxkafe.com · rumos.pt · flag.pt · nobleprog.pt · key.pt | Formação presencial/online paga; masterd.pt referencia "certificação oficial Linux Essentials LPI"; **nenhuma plataforma web gratuita PT-PT dominante** |
| GitHub API — repo | https://api.github.com/repos/linuxdecamoes/linuxdecamoes | **0 stars, 0 forks, 0 issues**; criado 2026-07-28; último push **2026-09-10** (estagnado ~3 meses); licença **MIT** |
| Site ao vivo (headers/robots/sitemap) | https://linuxdecamoes.com · /robots.txt · /sitemap.xml | 200 via Cloudflare; HSTS + security headers; robots saneado; sitemap **124 URLs (114 tópicos)**; trailing slash → **308** canónico; 404 próprio |
| Lighthouse (browser OpenCode, desktop) | https://linuxdecamoes.com/ | **SEO 1.00 · Best Practices 1.00 · Acessibilidade 0.96** (falha: color-contrast). Categoria Performance **não-colhida** por esta ferramenta → CWV fica «a validar» (§G) |
| Código do repositório (worktree actual) | `frontend/src/app/layout.tsx`, `manuals/[code]/[slug]/page.tsx`, `components/manuals/manuals-explorer.tsx` | JSON-LD WebSite+SearchAction; BreadcrumbList por tópico; canonical por página; **SearchAction aponta a `/manuals?q=` que o explorer NÃO lê** (estado de query só client-side, sem searchParams) |

---

## A. Diagnóstico — forças, fraquezas, oportunidades, riscos

### Forças (verificadas)
1. **Nicho PT-PT real e desabitado.** LPI oficial em PT = PT-BR; Linux Basecamp /pt = PT-BR; SERPs genéricas dominadas por PT-BR/YouTube. Não existe plataforma web gratuita PT-PT estruturada (só cursos pagos: masterd.pt, linuxkafe…).
2. **Fundação técnica sólida:** SSG (137 páginas), TTFB 0.19s em /manuals/010 via Cloudflare, robots/sitemap/canonical/308/404 correctos, security headers + HSTS + CSP, `lang="pt-PT"`, JSON-LD WebSite + BreadcrumbList.
3. **Produto diferenciado:** manuais LPI organizados + RAG com fontes + quizzes SM-2 + progresso + **lab sandbox Linux real** (Fase 7, implementada e verificada E2E neste worktree; ainda não em produção).
4. **Open-source credível** (MIT) — activo de confiança e de recrutamento/comunidade, hoje desperdiçado (0 stars, repo parado).

### Fraquezas (verificadas)
1. **Licença do conteúdo (ver risco P0).**
2. **Desactualidade face ao exame:** manual 010 segue objetivos v1.6 (numeração domínios 1–5, ex. "4.3", "5.1" nos chunks RAG) enquanto o exame actual é **Linux Essentials 2.0 (010-200, tópicos 011–015)**; falta 050 Open Source Essentials; LPIC-2 inexistente.
3. **Homepage desalinhada com o produto:** «Labs Kubernetes … Em breve» e rodapé «Sandbox Kubernetes» — contradizem a Norma 03 (K8s extinto) e o lab real (sandbox Linux, já funcional). «0 Estrelas no GitHub» exibido sem contexto.
4. **Metadata incompleta:** title da home sem marca/certificação («Aprende Linux, ao teu ritmo, em português»); titles de tópico só com o nome do tópico (sem manual/certificação/marca → CTR baixo); OG image genérica em todas as páginas; meta `keywords` (ignorada pelo Google, ruído).
5. **SearchAction inválido:** schema aponta a `/manuals?q=…` mas o explorer não lê `?q=` → rich result quebrado e promessa vazia.
6. **Autoria/E-E-A-T ausente:** sem página de autor/contribuidores com credenciais, sem datas de revisão visíveis por tópico, sem fontes citadas por página.
7. **Zero tráfego/conhecimento de indexação:** sem Search Console/GA4 verificados; repo sem estrelas/backlinks visíveis → autoridade ≈ 0.
8. **Acessibilidade:** Lighthouse 0.96 — falha de contraste de cores (tokens OKLCH com ratios baixos em textos secundários).
9. **CWV não medido** (ferramenta local não colhe performance; sem dados de campo).

### Oportunidades
1. **Cluster PT-PT desabitado** em intenção informacional/transacional («aprender linux português», «Linux Essentials em português», «LPIC-1 101 102 português», «comandos linux»).
2. **SERP fraca em referências escritas** de comandos (dominam YouTube/Scribd/PDFs) → cluster «comandos X» com páginas originais MIT-limpas pode rankear com autoridade baixa.
3. **Linux Essentials 2.0 PT-PT:** ninguém publica preparação PT-PT alinhada à 2.0; LPI ainda não tem PT-PT oficial → janela de 12–24 meses.
4. **Parcerias PT:** escolas/secções de informática, associações Linux PT, professores (a homepage já tem CTA «És professor?» sem destino funcional claro).
5. **Lab + assistente de tarefas** (pedido do utilizador): motor de exercícios executados e validados na sandbox = retenção + provas sociais partilháveis.

### Riscos (priorizados)
| # | Risco | Evidência | Prioridade |
|---|---|---|---|
| ~~P0~~ → **P2** | **Licença do conteúdo — RECLASSIFICADO (2026-12-09):** o dono do projeto declara que leu os manuais LPI e **escreveu o conteúdo originamente**. Spot-check de um tópico (`010/001-1-a-evolucao…mdx` vs lição LPI PT 011.1 v2.0) mostra **expressão original**: reorganização própria (tabelas-resumo, bullets, PT-PT «planeia/ficheiros/eletrónica»), sem correspondência verbatim com o texto LPI (PT-BR). Factos, sílabo e estrutura de objetivos não são expressão protegida. Risco residual: expressão copiada não amostrada noutros tópicos → **varrimento de similaridade one-off dos 114 tópicos vs LPI PT/EN recomendado** (diff ao nível de frase). Copy do site corrigida no mesmo dia: alegações de proveniência removidas, disclaimer de independência adicionado, referências nominais aos exames mantidas (uso nominativo + SEO). | spot-check MDX vs learning.lpi.org PT 011.1; commits de copy 2026-12-09 | P2 |
| P0 | **Exactidão vs exame:** conteúdo 010 baseado em v1.6; exame actual 2.0 → utilizadores preparam-se para objectives desactualizados; confiança destruída em reviews/comunidades. | tabela de traduções LPI (2.0 NEW) vs chunks RAG (numeração 1.6) | **P0** (conteúdo), P1 (comm) |
| P1 | Marca incoerente («Kubernetes» no site vs produto sandbox Linux) confunde posicionamento e norma interna. | homepage/rodapé ao vivo | P1 |
| P1 | Sem dados: sem GSC/analytics → qualquer estratégia de growth é às cegas. | não há verifies de GSC/GA4 no repo/docs | P1 |
| P2 | SearchAction/OG/titles quebrados ou fracos (CTR + rich results). | código + SERP | P2 |
| P2 | Repo parado há 3 meses + 0 social proof → sinal de projeto morto para comunidade/investidores. | GitHub API | P2 |
| P3 | Contraste de cores (a11y) e CWV não medido. | Lighthouse | P3 |

---

## B. Benchmark + keywords prioritárias (25)

**Benchmark sintético:**

| Concorrente | Conteúdo | Funcionalidades | Autoridade | Lacuna face a Camões |
|---|---|---|---|---|
| Linux Basecamp (/pt) | 257 lições grátis (Linux Journey CC BY-SA) + roadmaps | terminal simulator, cheat sheets, simulados, certificados pagos | Média-alta, multilíngue | É PT-BR; sem foco LPI-PT-PT nem RAG; sem Labs reais por utilizador |
| LPI oficial (pt) | Materiais didáticos completos PT-BR, grátis | nada interativo; exame PT-BR | Máxima | Não é PT-PT; sem prática; UX de PDF/web antigo |
| Udemy/4Linux/certificacaolinux | Vídeos pagos, simulados | labs limitados | Média | Pagos; PT-BR; sem gratuito estruturado |
| masterd.pt / linuxkafe (PT) | Cursos pagos PT-PT | laboratórios presenciais/online | Baixa-média web | Caros; sem escala web; sem quizzes/RAG |
| Curso em Vídeo / NetAcad (PT-BR) | Vídeos/massivos | interativo parcial | Altíssima | PT-BR; não LPI-PT-PT |

**Keywords prioritárias** (intenção · SERP observado · URL-alvo proposta · potencial · volume: **a validar** com Google Ads Keyword Planner / GSC após indexação — sem fonte públicafiável acessível nesta auditoria):

| # | Keyword | Intenção | Concorrentes na SERP (observados 09/12) | URL-alvo | Potencial |
|---|---|---|---|---|---|
| 1 | aprender linux | informacional | YouTube, NetAcad, linuxbasecamp/pt, dio.me | `/` + hub `/aprender` | Alto volume, alta dificuldade — página home optimizada |
| 2 | curso linux grátis | informacional/transacional | linuxbasecamp/pt, netacad, youtube | `/aprender` | Alto — gap PT-PT |
| 3 | aprender linux em português | informacional | conteúdos PT-BR mistos | `/aprender` | Médio — **gap PT-PT** |
| 4 | comandos linux | informacional | YouTube, Scribd PDFs | `/comandos` (hub novo) | Alto volume, SERP fraca em escrito → oportunidade |
| 5 | comandos linux básicos | informacional | Scribd, YouTube | `/comandos/basicos` | Médio |
| 6 | linha de comandos linux | informacional | wiki/YouTube | `/comandos/linha-de-comandos` | Médio |
| 7 | linux essentials | informacional | lpi.org, udemy, youtube | `/certificacao/linux-essentials` | Médio — gap PT-PT na 2.0 |
| 8 | linux essentials português | informacional | lpi.org/pt (PT-BR), udemy PT | `/certificacao/linux-essentials` | Médio — **gap PT-PT** |
| 9 | linux essentials 2.0 | informacional | lpi.org, diontraining | `/certificacao/linux-essentials` | Baixo-médio, alta intenção |
| 10 | lpic-1 | informacional | lpi.org, udemy, linuxpro.com.br | `/certificacao/lpic-1` | Alto, alta dificuldade |
| 11 | lpic-1 em português | informacional | udemy PT, 4linux | `/certificacao/lpic-1` | Médio — **gap PT-PT** |
| 12 | lpic-1 101 102 | informacional | udemy, certbestlinux | `/certificacao/lpic-1` | Médio |
| 13 | preparatório lpic-1 | transacional | udemy, 4linux, netvagas | `/certificacao/lpic-1` | Médio, comercial |
| 14 | exame linux essentials | informacional | reddit, lpi.org | `/certificacao/linux-essentials` | Baixo-médio |
| 15 | simulado lpic-1 | transacional | linuxbasecamp/pt, udemy | `/quizzes` (app) + hub público | Médio — lab/quizzes como isco |
| 16 | exercícios linux com respostas | informacional | scribd, youtube | `/exercicios` (hub novo) | Médio — SERP fraca |
| 17 | laboratório linux online | transacional | killercoda, linuxbasecamp simulator, play-with-docker | `/lab` (público demo?) | Médio — diferencial nosso (sandbox real) |
| 18 | prática comandos linux online | transacional | ver linhas 17–18 | `/lab` | Médio |
| 19 | administração de sistemas linux | informacional | cursos PT-BR, red hat docs | `/guias/administracao` | Médio |
| 20 | sysadmin linux o que faz | informacional | youtube, reddit | `/guias/sysadmin` | Baixo-médio |
| 21 | permissões linux chmod | informacional | wiki, youtube, blogs | `/comandos/permissoes` | Médio — SERP fraca PT |
| 22 | gerir ficheiros e directorias linux | informacional | wiki/YouTube | `/comandos/ficheiros` | Médio — PT-PT «directorias» vs BR «diretórios» = sinal PT-PT |
| 23 | distribuições linux | informacional | linuxbasecamp/pt, youtube | `/guias/distro` | Médio |
| 24 | qual distro linux escolher | informacional | linuxbasecamp distro-finder, reddit | `/guias/escolher-distro` | Médio |
| 25 | segurança linux básicos | informacional | youtube, blogs | `/guias/seguranca` | Médio |
| 26 | ssh linux básico | informacional | wiki, blogs | `/comandos/ssh` | Médio |
| 27 | firewall ufw | informacional | wiki, blogs | `/comandos/ufw` | Baixo-médio |
| 28 | manual linux português | informacional | lpi.org/pt, scribd | `/manuals` | Médio — **gap PT-PT** |
| 29 | linux pt-pt wiki | informacional | — | `/manuals` | Baixo — branding de nicho |
| 30 | certify linux free portugal | transacional | — | `/certificacao` | Baixo — cauda longa |

**Canibalização detectada/evitável:** clusters 7–9 e 10–13 apontam todos para as mesmas URLs — resolver com **uma página-hub por certificação** + páginas-âncora por exame (101/102) com canonical auto-referente e links cruzados; nunca duplicar conteúdo de hub. «aprender linux» (1) e «curso linux grátis» (2) partilham a home + `/aprender`: home optimizada para marca+intenção, `/aprender` para transacional.

**Nota PT-BR:** keywords 3, 8, 11, 28 têm SERP PT-BR; a nossa vantagem é **sinal PT-PT** (ortografia, terminologia: «utilizador», «ficheiros», «directório», «ecrã») + `lang="pt-PT"` + schema `inLanguage`. Não competir em head-terms PT-BR genéricos.

---

## C. Arquitetura SEO + mapa de páginas

### Princípios
- **Uma página-alvo por intenção** (tabela B); hubs antes de páginas órfãs.
- **Titles:** `{keyword principal} — {contexto} | Linux de Camões` ≤ 60 chars; **Descriptions** 140–158 chars com benefício + CTA.
- **H1 único** por página, contém a keyword principal naturalmente.
- **Schema por template** (tabela abaixo); tudo validado com Rich Results Test antes de publicar.
- **Links internos:** hub → tópicos → hub; «próximo/anterior» já existe nos tópicos; acrescentar «tópicos relacionados» por objetivo LPI e CTA de quiz/lab no fim de cada tópico.

### Mapa

| Página | Title (proposto) | Meta description (proposta) | H1 | Schema | Links internos |
|---|---|---|---|---|---|
| `/` | Aprender Linux em português — grátis, com labs e LPI \| Linux de Camões | Manuais LPI em PT-PT, quizzes SM-2, RAG com fontes e sandbox Linux no browser. Sem cartão, sem custos. | Aprende Linux, ao teu ritmo, em português | WebSite + SearchAction (corrigido) + Organization | hubs |
| `/aprender` (novo hub) | Como aprender Linux do zero (em português) \| Linux de Camões | Percurso gratuito: fundamentos, linha de comandos, prática no browser e preparação LPI. | Aprender Linux do zero | Course (free) + BreadcrumbList | tópicos 010/011+ |
| `/manuals` | Manuais LPI em português europeu — Linux de Camões | 6 manuais LPI traduzidos e organizados em PT-PT: Essentials e LPIC-1, com exemplos e exercícios. | Manuais LPI em português | ItemList + BreadcrumbList; **implementar `?q=`** | tópicos |
| `/manuals/[code]` | {Manual} — objetivos e tópicos em PT-PT \| Linux de Camões | Todos os {N} tópicos de {Manual} (exame {code}) explicados em português europeu, com exercícios. | {Manual} (LPI {code}) | Course + CourseModule/hasPart + BreadcrumbList | tópicos |
| `/manuals/[code]/[slug]` | {Tópico} — {Manual} LPI em PT-PT \| Linux de Camões | {Tópico}: explicação PT-PT, exemplos testáveis, exercícios e quiz SM-2. Parte de {Manual} (LPI). | {Tópico} | TechArticle + BreadcrumbList (já existe) + Quiz? (não; usar Exercise se genuíno) | hub, prev/next, relacionados |
| `/certificacao/linux-essentials` (novo) | Linux Essentials 2.0 em português europeu — guia + prática \| Linux de Camões | Preparação PT-PT para o exame 010-200 (v2.0): objectives, exercícios, simulados e labs. | Linux Essentials 2.0 em português | Course + FAQPage (genuína) + BreadcrumbList | tópicos 010 |
| `/certificacao/lpic-1` (novo) | LPIC-1 (101-500 e 102-500) em português europeu \| Linux de Camões | Guia PT-PT para os exames 101 e 102 (v5.0): objetivos, prática no lab e quizzes. | LPIC-1 em português | Course + FAQPage | tópicos 101/102 |
| `/comandos` (novo hub) | Comandos Linux: referência PT-PT com exemplos \| Linux de Camões | Referência de comandos linux em português europeu: sintaxe, exemplos testáveis e erros comuns. | Comandos Linux | ItemList + BreadcrumbList | páginas por comando |
| `/comandos/[slug]` (novos) | {Comando} linux — exemplo PT-PT \| Linux de Camões | {Comando}: sintaxe, opções, exemplos reais executados no lab PT-PT e armadilhas comuns. | {comando} | TechArticle + HowTo? (não; TechArticle) | hub + relacionados |
| `/guias/[slug]` (novos) | {Guia} em português europeu \| Linux de Camões | Guia prático PT-PT: {tema}, passo-a-passo com exercícios. | {Guia} | TechArticle | hubs |
| `/sobre`, `/changelog`, `/privacidade` | manter; acrescentar Organization/Person schema em /sobre | — | — | Organization + Person (autores) | — |
| `/lab`, `/dashboard/*` | **noindex** (já disallow em robots; confirmar meta robots noindex nas rotas privadas) | — | — | — | — |

### Correções técnicas SEO (código, backlog D)
1. **SearchAction:** ler `searchParams.get("q")` no `/manuals` (server component) e pré-preencher o explorer; senão, remover o `potentialAction`.
2. **OG images por tópico:** template estático (`ImageResponse` do Next) com título do tópico + manual; hoje genérica.
3. **Remover `keywords`** dos metadata objects (ruído; Google ignora).
4. **noindex explícito** em `/lab`, `/dashboard/*`, `/sign-*` (além do robots.txt).
5. **Contraste (a11y):** rever tokens `--muted-foreground`/`text-*-foreground/50` até ≥ 4.5:1 (WCAG AA).
6. **`lastmod` real no sitemap** a partir de git (hoje estático/construção).
7. **hreflang:** não acrescentar (idioma único PT-PT); manter `inLanguage: pt-PT`.

---

## D. Backlog (impacte · esforço · dependências · critério de conclusão)

### P0 — risco existencial
| Item | Impacte | Esforço | Dependências | Critério de conclusão |
|---|---|---|---|---|
| **D1. Declarar autoria + disclaimer (copy do site actualizada 2026-12-09); varrimento de similaridade one-off dos 114 tópicos vs LPI PT/EN; carta opcional à LPI** | Alto (segurança jurídica) | M | — | **Executado 2026-12-09** (`scripts/similarity_scan.py` + `docs/similarity-scan-2026-12-09.{json,md}` + `docs/similarity-review-2026-12-09.md`): 146 ficheiros vs PDFs oficiais LPI (EN+PT); **86 originais (59%), 40 baixa sobreposição (27%), 20 em revisão manual (14%)** — concentrados no manual 101 (partições/sistemas de ficheiros/permisões) + ficheiros `visao-geral` + pontuais 020/030/050. Sobreposição EN = output de comandos (não protegido). **Acção recomendada: reescrever os 20 tópicos em expressão própria antes de escalar conteúdo/SEO.** |
| **D2. Alinhar 010 ao Linux Essentials 2.0 (010-200)** | Alto (confiança/SEO) | L | D1 (licença permite reescrita?) | Mapa objetivo-a-objetivo 1.6→2.0 publicado; tópicos 011–015 reescritos ou marcados «v1.6 (legado)» com aviso; quizzes regenerados para 2.0 |
| **D3. Colocar 050 Open Source Essentials + planeamento LPIC-2 (201/202 v4.5)** | Médio | M | D1 | Cobertura declarada no roadmap público + primeiro tópico 050 publicado |

### P1 — fundamentos de crescimento
| Item | Impacte | Esforço | Dependências | Critério |
|---|---|---|---|---|
| **D4. Search Console + analytics privativo** (Umami/Plausible self-hosted; cookies zero coerente com /privacidade) | Alto (medição) | S | VPS | GSC verificado (DNS TXT), sitemap submetido; dashboard Umami com registos/cliques; baseline 8 semanas guardado |
| **D5. Deploy Fase 7 (lab) + corrigir marca «Kubernetes»** (home, rodapé, CTAs) | Alto | S | Branch atual | Produção mostra «Sandbox Linux» + lab funcional autenticado; zero menções «Kubernetes» na UI pública | **Parcial 2026-12-09:** marca corrigida em toda a UI pública (`practice-section.tsx` → carta «Sandbox Linux» com link `/lab`; `landing-footer.tsx`; `sobre/page.tsx` → «Docker Engine API»/«xterm.js + WebSockets» Ativo; `manuals/page.tsx` CTA) — verificado no browser, zero «Kubernetes» na UI. **Deploy executado 2026-12-09 (owner autorizou):** push a `master` → CI verify+deploy verdes; produção no ar. **Pendente (dono):** headers upgrade WS no NGINX da VPS (uid 1001 sem sudo no CI; snippet §9 do 08-Deploy) para o terminal ligar; cert `www` expirado. |
| **D6. Titles/descriptions/H1 por template (C)** | Alto (CTR) | M | — | ≥ 90% das páginas indexáveis com title ≤ 60 chars e description 140–158; Rich Results Test verde nos schemas novos | **Executado 2026-12-09:** títulos do manifesto normalizados a partir dos MDX (95 alterados, acentuação PT-PT); 6 descrições de manuais acentuadas; `SHORT_TITLES` (22 entradas) + strip de prefixos `T##`/`NNN.N` no `<title>` dos tópicos → **114/114 tópicos com title ≤ 60** (verificado por script); descrições de tópico reescritas para ~140–150 chars; título da home com marca via `absolute` (roota raiz não herda template no Next 16); descrições de home/sobre encurtadas. |
| **D7. SearchAction funcional ou removido** | Médio | S | — | `/manuals?q=ls` pré-preenche explorer; ou schema sem potentialAction | **Executado 2026-12-09:** `manuals-explorer.tsx` lê `?q=` via `useSearchParams` (lazy init, dentro de `<Suspense>` na página); verificado no browser: `/manuals?q=linux` → input pré-preenchido e «A mostrar 2 de 6 manuais». |
| **D8. Corrigir contraste (LH 0.96 → ≥ 0.95 sem falhas)** | Médio | S | — | Lighthouse sem failures de contrast; auditoria axe-core verde nas 5 templates principais | **Executado 2026-12-09:** auditoria numérica OKLCH→sRGB dos pares texto/fundo (script em `contrast-audit.py`, fora do repo): acentos brutos falhavam AA como texto (coral 3.4:1, sage 2.3:1, amber 2.2:1 sobre card; iris 4.1:1 sobre iris-soft). Novos tokens de texto `--coral-text/--amber-text/--sage-text/--iris-text` (≥4.5:1 em card e fundos soft) em `:root` + `@theme inline`; `accentClasses` (badges/`strong`) passa a usá-los — corrige topic-hero, manual-card, study-card, topic-row de uma vez. Acentos brutos mantidos para graphics/bordas (não-texto). Focus-visible: anel `outline-2 ring` nos 5 cartões clicáveis do dashboard (verificado com teclado real); componentes `/manuals` já tinham. Ratios verificados: foreground 19.6, muted-fg 7.2, primary 7.8, brancos-sobre-primary 7.8. |
| **D9. Reactivar repo:** pushed_at fresco, README com badges/estado, issues abertas, CONTRIBUTING visível na home | Médio | S | — | commit semanal durante 4 semanas seguidas; README com secção «estado do projeto» honesta (Alpha) | **Parcial 2026-12-09:** README reescrito — secção «Estado do projeto (Alpha)» honesta (o que funciona, o que falta), proveniência LPI corrigida (conteúdo original, não-afiliação), números atualizados (114 tópicos/6 manuais, 92/92 quizzes), fase 7 refletida, `CLERK_JWKS_URL` na tabela de env. Pendente do item: pushed_at/issues/CONTRIBUTING exigem push (deploy bloqueado para o dono). |

### P2 — conteúdo e produto que rankeiam
| Item | Impacte | Esforço | Dependências | Critério |
|---|---|---|---|---|
| **D10. Cluster `/comandos/*` (20–30 páginas originais MIT)** | Alto (SEO) | L | D1 limpa | 20 páginas publicadas, cada uma com exemplo **executado no lab** e screenshot/output real; SERP tracking mensal |
| **D11. Hubs `/certificacao/*` PT-PT (Essentials 2.0 + LPIC-1)** | Alto | M | D2 | 2 hubs + FAQ genuína com FAQPage schema; links de todos os tópicos para o hub |
| **D12. Autoria E-E-A-T:** página de autores com bio + LinkedIn/GitHub, «revisto em {data}» por tópico, fontes citadas | Médio-alto | M | — | 100% dos tópicos com data de revisão e autor visível |
| **D13. Assistente de tarefas no lab** (pedido do utilizador): motor que atribui comandos por objetivo LPI, executa na sandbox, valida saída e dá feedback; streaks | Alto (retenção/diferenciação) | L | Fase 7 | MVP: 3 objectivos com 5 tarefas validadas automaticamente; taxa de conclusão medida; partilha de resultado (OG image) | **MVP executado 2026-12-09:** catálogo estático de 3 objectivos × 5 tarefas (`backend/lab/tasks.py`, enunciado + dica + verify bash por tarefa); validação corre o verify NA sandbox do aluno via `SandboxManager.run_command` (exec one-shot + ExitCode); progresso persistido em `lab_task_progress` (progresso sobrevive a sessões); API `GET /api/lab/tasks` + `POST /api/lab/tasks/{id}/check` com JWT Clerk (fail-closed); painel `lab-tasks.tsx` em `/lab` (fetch server-side + verificação interativa). Semântica dos 15 verifies validada em contentor real (smoke: falham limpo antes, passam no momento certo); E2E browser verificado (f1 falha → resolve → passa → 1/15 persistido; layout desktop+mobile OK). **Pendentes do backlog:** streaks, OG image de partilha, taxa de conclusão medida (requer D4). |
| **D14. Simulados públicos free (10 questões) como isco de registo** | Médio | M | — | Página pública /simulado com registo opcional; conversão medida |
| **D15. OG images por tópico + Card validators verdes** | Médio | S | — | Rich Results/OG test verde em amostra de 10 tópicos |

### P3 — comunidade e autoridade
| Item | Impacte | Esforço | Dependências | Critério |
|---|---|---|---|---|
| **D16. Parcerias PT:** escolas/secções informática, associações (Linux Portugal/APDL?), professores — oferta: manuais PT-PT + lab grátis + certificado de participação não-oficial | Médio | M | — | ≥ 2 pilotos acordados por escrito; tráfego referrer medido |
| **D17. Cheat sheets PT-PT** (vim, bash, systemd, ssh) — formato com SERP própria | Médio | M | D1 limpa | 5 sheets publicados; cada um linkado do cluster comandos |
| **D18. Planos de estudo 30/60/90 dias** (formato que o Basecamp usa e converte) | Médio | S | D11 | Página + email/capture opcional |
| **D19. Discord/comunidade PT-PT** só quando houver massa crítica (>50 MAU) | Baixo-médio | M | — | Decidir com dados D4 |

---

## E. Roadmap

**0–30 dias (fundação e risco):** D4 (GSC+Umami) · D5 (deploy lab + marca) · D1 (decisão licença + contacto LPI) · D6 (titles) · D7 · D8 · D9 (reactivar repo) · iniciar D2 (mapeamento 1.6→2.0).
**31–60 dias (conteúdo que pode rankear):** D2 concluído ou marcado legado · D11 hubs certificação · D10 primeiras 10 páginas /comandos · D12 autoria · D15 OG.
**61–90 dias (produto que retém):** D13 assistente de tarefas MVP · D14 simulado público · D10 até 20 páginas · D17 cheat sheets (3) · primeira revisão de KPIs (F) com dados GSC reais.
**6–12 meses (autoridade):** D16 parcerias · D3 (050 + LPIC-2 planeado/iniciado) · D18 · D19 se dados justificarem · consolidar top-10 nos clusters PT-PT (medido, não prometido) · avaliar parceria oficial LPI (tradução PT-PT) como passo definitivo.

---

## F. KPIs e metas (método de medição, não promessas de ranking)

| KPI | Fonte | Baseline (09/12) | Meta 90 dias | Meta 12 meses |
|---|---|---|---|---|
| URLs indexáveis no índice Google | GSC > Index | **desconhecido (sem GSC)** | 100% das 124+ submetidas indexadas | ≥ 95% |
| Impressões semanais orgânicas | GSC | 0 (assumido; a confirmar) | +300% vs baseline 8 sem | top-10 em ≥ 30% das 25 keywords do cluster PT-PT (posição medida mensalmente) |
| Cliques orgânicos semanais | GSC | idem | baseline×3 | crescimento composto mensal documentado |
| Registos (signups Clerk) | Clerk dashboard + Umami events | desconhecido | ≥ 20/semana | ≥ 100/semana |
| Retenção D7/D30 (quiz concluído) | BD própria (eventos) | desconhecido | definir baseline 4 sem; +20% relativo | +50% relativo |
| Uso do lab (sessões/semana) | eventos backend | 0 (não desplegado) | ≥ 10 | ≥ 60 |
| CWV (LCP/CLS/INP, campo) | GSC CWV + PSI API | **não medido** | laboratório: LCP<2.5s, CLS<0.1 mobile | campo: ≥ 75% URLs «good» |
| Backlinks de domínio | GSC links report (depois de 8 sem) | ≈ 0 | ≥ 5 domínios .pt/comunidade | ≥ 25 domínios |

**Regra anti-promessa:** nenhum objetivo acima promete posição #1; «#1» só seria válido como *outcome* medido, nunca como meta de comunicação. Rankings dependentes de autoridade externa não são controláveis por nós.

---

## G. Dados necessários (e o que NÃO foi verificado)

**A obter (ação do dono do projeto):**
1. **Google Search Console** — verificação por DNS TXT (Cloudflare) ou HTML tag; submetter `sitemap.xml`; relatório de indexação + queries após 4–8 semanas.
2. **Analytics privativo** — Umami/Plausible self-hosted na VPS (sem cookies de terceiros; coerente com `/privacidade` e RGPD).
3. **PageSpeed Insights API** (ou CLI Lighthouse mobile) para CWV laboratório + GSC para campo.
4. **Logs NGINX da VPS** (`/var/log/nginx/access.log`) para padrões de rastreio/bots.
5. **Clerk dashboard** para registos/MAU reais.
6. **Decisão humana:** estratégia de licença (D1) e contacto com a LPI — sem isto, todo o plano de conteúdo está condicionado.

**Não verificado nesta auditoria (e como testar):**
- Volumes/dificuldade de keywords → Google Ads Keyword Planner, Ubersuggest free, GSC após indexação.
- CWV de campo e laboratório mobile → PSI API / Lighthouse CLI (`npx lighthouse --preset=desktop|mobile`).
- Perfil de backlinks → GSC links report; Ahrefs free web metrics se disponível.
- Estado de indexação real → operação `site:linuxdecamoes.com` + GSC.
- Conformidade de licença após qualquer reestruturação → revisão jurídica + carta à LPI; **não declarar conformidade sem prova**.
- Performance de produção sob carga real → k6/locust local na VPS.

---

*Documento vivo: actualizar §F com dados reais do GSC/Umami a cada revisão mensal. Registo no vault: [[07-Roadmap]] e agents.md §8.2.*