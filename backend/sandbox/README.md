# Imagem sandbox — `linuxdecamoes/sandbox`

Ambiente Linux de prática LPI usado pelo Terminal Lab (Fase 7). Um contentor
efémero por utilizador, criado sob demanda pelo backend via Docker Engine API.

## Construir

```bash
docker build -t linuxdecamoes/sandbox:latest backend/sandbox/
```

## Publicar (opcional, para a VPS não construir)

```bash
docker tag linuxdecamoes/sandbox:latest <dockerhub>/linuxdecamoes-sandbox:latest
docker push <dockerhub>/linuxdecamoes-sandbox:latest
# e definir SANDBOX_IMAGE no ambiente do backend
```

## Regras

- **Nunca** correr como root; o utilizador `aluno` (uid 1000) é definido no
  Dockerfile e o backend força `user=aluno` no exec.
- Sem `sudo`, sem init/systemd, sem shell de root.
- Pacotes: apenas userland de prática LPI — evitar inchar a imagem.
- Alterações à imagem exigem rebuild + novo tag; o backend cria contentores
  novos a partir do tag configurado em `SANDBOX_IMAGE`.