"""Assistente de tarefas do Terminal Lab (D13).

Catálogo estático de tarefas verificáveis por objectivo LPI. Cada tarefa traz um
comando `verify` (bash) que corre NA sandbox do utilizador e passa se o exit
code for 0 — a validação reflete o estado real do sistema do aluno.

Spec: docs/superpowers/specs/2026-12-09-lab-tarefas-verificaveis-design.md
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Task:
    id: str
    objective: str
    title: str
    prompt: str
    hint: str
    verify: str  # bash; exit 0 = tarefa concluída


@dataclass(frozen=True)
class Objective:
    key: str
    title: str
    description: str
    topic_code: str
    topic_slug: str
    topic_title: str
    tasks: tuple[Task, ...]


_FILES = Objective(
    key="files",
    title="Ficheiros e diretórios",
    description="Criar, copiar, localizar e limpar ficheiros — a base de tudo no Linux.",
    topic_code="010",
    topic_slug="criando-movendo-e-deletando-arquivos",
    topic_title="Criar, mover e apagar ficheiros",
    tasks=(
        Task(
            id="f1",
            objective="files",
            title="Criar a estrutura de trabalho",
            prompt="Cria o diretório de trabalho /tmp/lab/docs — é onde vais viver as próximas tarefas.",
            hint="mkdir -p cria o diretório (e os pais) caso ainda não existam.",
            verify="test -d /tmp/lab/docs",
        ),
        Task(
            id="f2",
            objective="files",
            title="Escrever num ficheiro",
            prompt="Dentro de /tmp/lab/docs cria o ficheiro notas.txt e escreve nele uma linha com a palavra camoes.",
            hint="echo 'camoes' > /tmp/lab/docs/notas.txt (ou edita à mão com nano/vi).",
            verify="test -f /tmp/lab/docs/notas.txt && grep -qi camoes /tmp/lab/docs/notas.txt",
        ),
        Task(
            id="f3",
            objective="files",
            title="Copiar sem perder o original",
            prompt="Faz uma cópia de notas.txt chamada copia.txt, no mesmo diretório — os dois ficheiros têm de ficar byte a byte iguais.",
            hint="cp /tmp/lab/docs/notas.txt /tmp/lab/docs/copia.txt",
            verify="test -f /tmp/lab/docs/copia.txt && cmp -s /tmp/lab/docs/notas.txt /tmp/lab/docs/copia.txt",
        ),
        Task(
            id="f4",
            objective="files",
            title="Localizar por padrão",
            prompt="Cria em /tmp/lab um ficheiro de registo com extensão .log (por exemplo sessao.log) e confirma que o find o encontra.",
            hint="touch /tmp/lab/sessao.log e depois: find /tmp/lab -maxdepth 1 -name '*.log'",
            verify="find /tmp/lab -maxdepth 1 -name '*.log' -type f | grep -q .",
        ),
        Task(
            id="f5",
            objective="files",
            title="Limpar sem perder o essencial",
            prompt="Apaga copia.txt mas mantém notas.txt — a tarefa verifica que o primeiro já não existe e que o segundo sobrevive.",
            hint="rm /tmp/lab/docs/copia.txt — o test ! -e confirma a remoção.",
            verify="test ! -e /tmp/lab/docs/copia.txt && test -f /tmp/lab/docs/notas.txt",
        ),
    ),
)

_PERMS = Objective(
    key="perms",
    title="Permissões e propriedades",
    description="Quem pode ler, escrever e executar: chmod, bits especiais e propriedades.",
    topic_code="101",
    topic_slug="104-5-controlar-permissoes-e-propriedades-de-arquivos",
    topic_title="Controlar permissões e propriedades de ficheiros",
    tasks=(
        Task(
            id="p1",
            objective="perms",
            title="Criar a estrutura de permissões",
            prompt="Cria o diretório /tmp/lab/perms e, dentro dele, o ficheiro secreto.txt (vazio está bem).",
            hint="mkdir -p /tmp/lab/perms && touch /tmp/lab/perms/secreto.txt",
            verify="test -d /tmp/lab/perms && test -f /tmp/lab/perms/secreto.txt",
        ),
        Task(
            id="p2",
            objective="perms",
            title="Proteger o ficheiro (600)",
            prompt="Torna secreto.txt privado: apenas o dono pode ler e escrever — modo 600.",
            hint="chmod 600 /tmp/lab/perms/secreto.txt",
            verify='test "$(stat -c %a /tmp/lab/perms/secreto.txt)" = 600',
        ),
        Task(
            id="p3",
            objective="perms",
            title="Tornar um script executável",
            prompt="Cria run.sh dentro de /tmp/lab/perms com um shebang (#!...) e torna-o executável.",
            hint="printf '#!/bin/bash\\necho ok\\n' > /tmp/lab/perms/run.sh && chmod +x /tmp/lab/perms/run.sh",
            verify='test -x /tmp/lab/perms/run.sh && head -n 1 /tmp/lab/perms/run.sh | grep -q "^#!"',
        ),
        Task(
            id="p4",
            objective="perms",
            title="Diretório partilhado com SGID",
            prompt="Cria o diretório equipe com o bit setgid ativo — ficheiros novos herdam o grupo do diretório.",
            hint="chmod g+s /tmp/lab/perms/equipe (ou chmod 2775) — o setgid é o 2.º bit do 1.º dígito octal.",
            verify=r"stat -c %a /tmp/lab/perms/equipe | grep -Eq '^[2367][0-7]{3}$'",
        ),
        Task(
            id="p5",
            objective="perms",
            title="Diretório partilhado com sticky bit",
            prompt="Cria o diretório comum com sticky bit ativo — só o dono de cada ficheiro o pode apagar.",
            hint="chmod +t /tmp/lab/perms/comum (ou chmod 1777) — o sticky é o 1.º bit do 1.º dígito octal.",
            verify=r"stat -c %a /tmp/lab/perms/comum | grep -Eq '^[1357][0-7]{3}$'",
        ),
    ),
)

_LINKS = Objective(
    key="links",
    title="Links simbólicos e hardlinks",
    description="Hard links e links simbólicos: nomes, inodes e robustez.",
    topic_code="101",
    topic_slug="104-6-criar-e-alterar-links-simbolicos-e-hardlinks",
    topic_title="Criar e alterar links simbólicos e hardlinks",
    tasks=(
        Task(
            id="l1",
            objective="links",
            title="Criar o ficheiro alvo",
            prompt="Cria o diretório /tmp/lab/links e, dentro dele, alvo.txt com uma linha de conteúdo.",
            hint="mkdir -p /tmp/lab/links && echo 'alvo' > /tmp/lab/links/alvo.txt",
            verify="test -f /tmp/lab/links/alvo.txt && grep -q . /tmp/lab/links/alvo.txt",
        ),
        Task(
            id="l2",
            objective="links",
            title="Hard link com o mesmo inode",
            prompt="Cria duro.txt como hard link de alvo.txt — os dois têm de partilhar o mesmo inode.",
            hint="ln /tmp/lab/links/alvo.txt /tmp/lab/links/duro.txt — confirma com ls -li.",
            verify='test -f /tmp/lab/links/alvo.txt && test -f /tmp/lab/links/duro.txt && test "$(stat -c %i /tmp/lab/links/alvo.txt)" = "$(stat -c %i /tmp/lab/links/duro.txt)"',
        ),
        Task(
            id="l3",
            objective="links",
            title="Link simbólico relativo",
            prompt="Cria simbolo.txt como link simbólico relativo que aponte para alvo.txt.",
            hint="ln -s alvo.txt /tmp/lab/links/simbolo.txt — readlink mostra o destino guardado.",
            verify='test -L /tmp/lab/links/simbolo.txt && test "$(readlink /tmp/lab/links/simbolo.txt)" = alvo.txt',
        ),
        Task(
            id="l4",
            objective="links",
            title="Link simbólico absoluto noutra pasta",
            prompt="Cria o diretório externo e, dentro dele, atalho.txt — um link simbólico absoluto que resolva para o mesmo alvo.",
            hint="mkdir -p /tmp/lab/links/externo && ln -s /tmp/lab/links/alvo.txt /tmp/lab/links/externo/atalho.txt",
            verify='test -L /tmp/lab/links/externo/atalho.txt && test "$(readlink -f /tmp/lab/links/externo/atalho.txt)" = "$(readlink -f /tmp/lab/links/alvo.txt)"',
        ),
        Task(
            id="l5",
            objective="links",
            title="Prova de robustez",
            prompt="Apaga duro.txt e confirma que alvo.txt e simbolo.txt sobrevivem — hard links são nomes, não cópias.",
            hint="rm /tmp/lab/links/duro.txt — o inode e o destino permanecem enquanto houver um nome.",
            verify="test ! -e /tmp/lab/links/duro.txt && test -f /tmp/lab/links/alvo.txt && test -L /tmp/lab/links/simbolo.txt",
        ),
    ),
)

OBJECTIVES: tuple[Objective, ...] = (_FILES, _PERMS, _LINKS)

TASKS_BY_ID: dict[str, Task] = {
    task.id: task for obj in OBJECTIVES for task in obj.tasks
}

TOTAL_TASKS = len(TASKS_BY_ID)