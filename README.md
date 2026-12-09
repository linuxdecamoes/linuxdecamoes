<p align="center">
  <img src="linuxdecamoes.svg" alt="Linux de Camões" width="220" />
</p>

<h1 align="center">Linux de Camões</h1>

<p align="center">
  <em>Plataforma open-source de aprendizagem de administração de sistemas Linux — conteúdo original em português europeu, alinhado com os objetivos públicos do Linux Essentials e do LPIC-1.</em>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/status-alpha-yellow" alt="Alpha" />
  <img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT" />
  <img src="https://img.shields.io/badge/Next.js-16-black" alt="Next.js 16" />
</p>

---

## Sobre o projeto

O **Linux de Camões** é uma plataforma interativa e open-source para estudar administração de sistemas Linux.

O problema que resolve: quem estuda para as certificações de Linux encontra dois obstáculos — falta de material de qualidade em português europeu, e ausência de ferramentas interativas que acompanhem os programas de certificação.

O conteúdo da plataforma é **original**, escrito em português europeu e alinhado com os objetivos públicos dos exames Linux Essentials e LPIC-1 (Linux Professional Institute). O projeto não é afiliado nem endossado pelo LPI; as marcas dos exames são usadas em uso nominativo.

A plataforma combina:

- **114 tópicos em 6 manuais** em MDX premium, com callouts, blocos de terminal formatados e navegação por objetivos
- **Assistente conversacional com RAG** — faz perguntas sobre Linux e obtém respostas fundamentadas nos manuais, com citações
- **Quizzes de repetição espaçada (SM-2)** gerados por IA, com revisão programada
- **Terminal Lab** — sandbox Linux efémera por utilizador no browser, com assistente de tarefas verificáveis
- **Dashboard de progresso** com métricas por manual, módulo e tópico

> **Estado:** Alpha. Funcionalidades principais implementadas e verificadas; o Terminal Lab está funcional em ambiente local e aguarda deploy de produção.

## Stack tecnológica

| Camada | Tecnologia |
|--------|-----------|
| **Frontend** | Next.js 16.2.10 (App Router, Turbopack) · React 19 · Tailwind v4 · shadcn/ui (`@base-ui/react`) · Clerk (autenticação) · Inter + JetBrains Mono · lucide-react |
| **Backend** | FastAPI (Python 3.12) · SQLAlchemy/SQLModel · Alembic |
| **Base de Dados** | PostgreSQL 16 |
| **RAG** | FAISS + `sentence-transformers` (`paraphrase-multilingual-MiniLM-L12-v2`) · Groq (chat: `llama-3.1-8b-instant`; quizzes: `openai/gpt-oss-20b`) |
| **Auth** | Clerk (JWT, proteção de rotas, tier grátis 10k MAU) |
| **Conteúdo** | MDX + remark-gfm (tabelas GFM) + rehype-slug + gray-matter |
| **Quizzes** | Algoritmo SM-2 (repetição espaçada), geração via LLM |

## Funcionalidades

### 📘 Manuais
114 tópicos em 6 manuais: 010 (Linux Essentials), 020 (Security), 030 (Web Development), 050 (Open Source) e 101/102 (LPIC-1). Navegação por objetivos de certificação, tabelas GFM interativas com copy-to-clipboard, callouts (Nota/Dica/Aviso/Perigo), TOC com scroll-spy e barra de progresso de leitura.

### 🖥️ Terminal Lab
Sandbox Linux efémera por utilizador (contentor Docker com limites de recursos), terminal xterm.js no browser via WebSockets, e assistente de tarefas verificáveis: cada tarefa é validada por um comando de verificação executado na sandbox do próprio aluno, com progresso persistido.

### 🔍 Chat com RAG
Assistente conversacional que responde com base nos 1831 chunks extraídos dos manuais LPI. Cada resposta inclui fontes com pontuação de relevância. Backend: FAISS + Groq.

### 🧠 Quizzes SM-2
Geração automática de 5 questões por tópico via LLM. Algoritmo de repetição espaçada SM-2: respostas corretas aumentam o intervalo de revisão; erradas reduzem-no. Quizzes pendentes aparecem no dashboard.

### 📊 Dashboard de progresso
Visão geral do progresso por manual e módulo. Sequência de estudo calculada a partir de dados reais (quizzes e tarefas de lab). Estatísticas de quizzes realizados e pendentes.

## Arquitetura

```text
                   ┌───────────────────────────────┐
                   │          Browser               │
                   └───────────────┬───────────────┘
                                   │ HTTP
                   ┌───────────────▼───────────────┐
                   │   Frontend — Next.js 16       │
                   │   (SSR / SSG / App Router)    │
                   ├───────────────────────────────┤
                   │   Manuais MDX  ·  Auth Clerk  │
                   │   UI OKLCH / Bento Grid       │
                   └───────┬───────────────────┬───┘
                           │ REST              │ (build-time)
                   ┌───────▼──────┐   ┌───────▼──────────────┐
                   │  Backend     │   │  Vault → MDX pipeline │
                   │  FastAPI     │   │  (114 tópicos)       │
                   │  :8000       │   └──────────────────────┘
                   └───┬──────┬──┘
                       │      │
               ┌───────▼──┐ ┌─▼────────────────┐
               │PostgreSQL│ │FAISS + Groq      │
               │:5432     │ │RAG (1831 chunks) │
               └──────────┘ └──────────────────┘
```

## Início rápido

### Pré-requisitos

- [Docker](https://docs.docker.com/get-docker/) + Docker Compose
- [Node.js](https://nodejs.org/) 20+ (para desenvolvimento sem Docker)
- Chaves de API:
  - [Clerk](https://dashboard.clerk.com) — autenticação (grátis até 10k MAU)
  - [Groq](https://console.groq.com/keys) — LLM para chat e quizzes (grátis, 200k tokens/dia)

### Docker (recomendado)

```bash
# 1. Clonar o repositório
git clone https://github.com/linuxdecamoes/linuxdecamoes.git
cd linuxdecamoes

# 2. Configurar variáveis de ambiente
cp .env.example .env
# Editar .env com as tuas chaves Groq

cp backend/.env.example backend/.env
# Editar backend/.env com chaves Clerk + Groq

cp frontend/.env.example frontend/.env.local
# Editar frontend/.env.local com chaves Clerk + Groq

# 3. Iniciar todos os serviços
docker compose up --build
```

A plataforma fica disponível em:
| Serviço | URL |
|---------|-----|
| Frontend | http://localhost:3001 |
| Backend API | http://localhost:8000 |
| Documentação API | http://localhost:8000/docs |

### Desenvolvimento sem Docker

```bash
# Backend
cd backend
python -m venv venv && source venv/bin/activate  # Linux/Mac
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# Frontend (noutro terminal)
cd frontend
cmd /c "npm install"
cmd /c "npm run dev"     # Windows
```

## Estrutura do projeto

```
linuxdecamoes/
├── README.md
├── LICENSE
├── .env.example             # Variáveis de ambiente (exemplo)
├── docker-compose.yml       # db + backend + frontend
├── agents.md                # System prompt para IA (configuração do projeto)
├── frontend/                # Next.js 16 (App Router)
│   ├── src/app/             # Rotas: /, /sobre, /manuals, /dashboard, /lab, /sign-in
│   ├── src/components/      # Componentes UI (shadcn) + dashboard + manuais
│   ├── src/lib/             # API client, manuais data, utilitários
│   └── src/content/manuals/ # 114 tópicos em MDX
├── backend/                 # FastAPI
│   ├── api/                 # Routers: users, manuals, quizzes, study, chat, terminal, lab
│   ├── models/              # SQLAlchemy models
│   ├── rag/                 # RAG pipeline (FAISS + embeddings + Groq)
│   └── db/                  # Configuração de base de dados
├── scripts/                 # Utilitários (conversão MD, seed quizzes)
├── readme/                  # Documentação do vault Obsidian
├── docs/                    # ADRs, Normas, Design System, specs/plans
└── linuxdecamoes.svg        # Logótipo
```

## Variáveis de ambiente

| Variável | Obrigatória | Descrição | Obter em |
|----------|-------------|-----------|----------|
| `GROQ_API_KEY` | Sim | Chave da API Groq para LLM | https://console.groq.com/keys |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Sim | Chave pública Clerk (frontend) | https://dashboard.clerk.com |
| `CLERK_SECRET_KEY` | Sim | Chave secreta Clerk (backend/frontend) | https://dashboard.clerk.com |
| `CLERK_JWKS_URL` | Para o Terminal Lab | URL JWKS do Clerk (validação de sessões na sandbox) | https://dashboard.clerk.com |
| `DATABASE_URL` | Sim | URL de conexão PostgreSQL | Configuração local |

## Estado do projeto (Alpha)

O que **funciona hoje** (verificado localmente e em produção no site público):

- Manuais (114 tópicos), pesquisa, chat RAG, quizzes SM-2 e dashboard de progresso
- Autenticação Clerk e rotas protegidas
- Terminal Lab com assistente de tarefas verificáveis — **verificado em ambiente local**;
  o deploy de produção (imagem sandbox + JWKS na VPS) está pendente

O que **falta** (backlog público em `readme/07-Roadmap.md`):

- Deploy do Terminal Lab para produção e migração RAG para pgvector
- Medição de tráfego (Search Console + analytics privativo)
- Simulados públicos, cluster de páginas de comandos e hubs de certificação

| Fase | Estado |
|------|--------|
| 0 — Contexto e planeamento (Vault) | ✅ |
| 1 — Repositório e setup | ✅ |
| 2 — Frontend base (OKLCH, Bento, auth) | ✅ |
| 3 — Backend API (FastAPI + PostgreSQL) | ✅ |
| 4 — RAG (chat com manuais) | ✅ |
| 5 — Quizzes SM-2 (92/92 tópicos, 460 quizzes) | ✅ |
| 6 — Terminal K8s | — fora de âmbito (substituído pela fase 7) |
| 7 — Terminal Lab (sandbox + tarefas) | 🟡 Local verificado / deploy VPS pendente |

## Licença

Distribuído sob licença **MIT**. Ver [`LICENSE`](LICENSE).

---

<sub>Feito em Portugal. Português europeu. Open source. Grátis.</sub>
