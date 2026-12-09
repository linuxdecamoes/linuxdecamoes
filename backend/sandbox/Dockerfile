# syntax=docker/dockerfile:1
# ─────────────────────────────────────────────────────────────
# linuxdecamoes/sandbox — ambiente Linux de prática LPI
# Imagem efémera por utilizador (Terminal Lab · Fase 7)
# Spec: docs/superpowers/specs/2026-12-09-terminal-sandbox-linux-design.md
# ─────────────────────────────────────────────────────────────
FROM debian:bookworm-slim

# Userland mínimo suficiente para prática LPI (shell, ficheiros,
# processos, permissões, redes básico, versionamento).
RUN apt-get update && apt-get install -y --no-install-recommends \
        bash \
        ca-certificates \
        coreutils \
        curl \
        diffutils \
        findutils \
        git \
        gzip \
        iproute2 \
        iputils-ping \
        less \
        locales \
        man-db \
        nano \
        procps \
        psmisc \
        tar \
        tree \
        file \
        wget \
    && rm -rf /var/lib/apt/lists/*

# Locale pt_PT (norma PT-PT do projeto)
RUN sed -i 's/# pt_PT.UTF-8/pt_PT.UTF-8/' /etc/locale.gen && locale-gen
ENV LANG=pt_PT.UTF-8 \
    LANGUAGE=pt_PT:en \
    LC_ALL=pt_PT.UTF-8

# Utilizador não-root dedicado (nunca root; sem sudo)
RUN useradd --create-home --uid 1000 --shell /bin/bash aluno

USER aluno
WORKDIR /home/aluno

# Sem init/daemon: o backend faz exec de /bin/bash por sessão.
CMD ["sleep", "infinity"]