"use client"

/**
 * TerminalSession — Terminal Lab (Fase 7): sandbox Linux por utilizador.
 *
 * Liga um terminal xterm.js ao WebSocket do backend (/api/terminal/ws),
 * autenticado com o JWT de sessão Clerk. O contentor sandbox é criado sob
 * demanda no backend (Docker Engine API) e limpo por TTL de inatividade.
 *
 * Protocolo (ver spec docs/superpowers/specs/2026-12-09-terminal-sandbox-linux-design.md):
 * - binário → I/O cru do terminal;
 * - texto JSON → controlo ({"type":"resize"|"ping"} ⇄ ready/error/pong).
 *
 * Norma 01: zero cores hardcoded — tema lido dos tokens --terminal-* do CSS.
 */

import { useCallback, useEffect, useRef, useState } from "react"
import { useAuth } from "@clerk/nextjs"
import { Terminal } from "@xterm/xterm"
import { FitAddon } from "@xterm/addon-fit"
import { Loader2, PlugZap, RefreshCw, TriangleAlert } from "lucide-react"
import { Button } from "@/components/ui/button"
import "@xterm/xterm/css/xterm.css"

type SessionState = "idle" | "connecting" | "ready" | "error" | "closed"

const PING_INTERVAL_MS = 25_000

/** Lê um token CSS do :root (ex.: "--terminal-bg") com fallback. */
function cssVar(name: string, fallback: string): string {
  if (typeof window === "undefined") return fallback
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim()
  return value || fallback
}

/** Constrói o URL do WebSocket a partir da base pública (vinda de /api/config)
 *  ou same-origin em produção (NGINX faz proxy de /api/ → backend). */
function terminalWsUrl(token: string, apiBaseUrl: string): string {
  if (apiBaseUrl) {
    const url = new URL(apiBaseUrl)
    url.protocol = url.protocol === "https:" ? "wss:" : "ws:"
    url.pathname = "/api/terminal/ws"
    url.searchParams.set("token", token)
    return url.toString()
  }
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:"
  return `${proto}//${window.location.host}/api/terminal/ws?token=${encodeURIComponent(token)}`
}

/** Base pública da API lida em runtime (o bundle nunca vê NEXT_PUBLIC_*). */
async function fetchApiBaseUrl(): Promise<string> {
  try {
    const res = await fetch("/api/config", { cache: "no-store" })
    if (!res.ok) return ""
    const data = (await res.json()) as { apiBaseUrl?: string }
    return data.apiBaseUrl ?? ""
  } catch {
    return ""
  }
}

export function TerminalSession() {
  const { getToken } = useAuth()
  const containerRef = useRef<HTMLDivElement>(null)
  const termRef = useRef<Terminal | null>(null)
  const fitRef = useRef<FitAddon | null>(null)
  const wsRef = useRef<WebSocket | null>(null)
  const pingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const connectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [state, setState] = useState<SessionState>("idle")
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [containerName, setContainerName] = useState<string | null>(null)

  /** Envia um frame de controlo JSON se a ligação estiver aberta. */
  const sendControl = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload))
    }
  }, [])

  /** Ajusta o terminal ao contentor e notifica o backend (resize). */
  const fitAndResize = useCallback(() => {
    const fit = fitRef.current
    const term = termRef.current
    if (!fit || !term) return
    fit.fit()
    sendControl({ type: "resize", cols: term.cols, rows: term.rows })
  }, [sendControl])

  /** Encerra temporizadores e a ligação WebSocket atual. */
  const teardown = useCallback(() => {
    if (connectTimeoutRef.current) {
      clearTimeout(connectTimeoutRef.current)
      connectTimeoutRef.current = null
    }
    if (pingTimerRef.current) {
      clearInterval(pingTimerRef.current)
      pingTimerRef.current = null
    }
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current)
      reconnectTimerRef.current = null
    }
    const ws = wsRef.current
    wsRef.current = null
    if (ws) {
      ws.onopen = null
      ws.onmessage = null
      ws.onclose = null
      ws.onerror = null
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close()
      }
    }
  }, [])

  /** Abre (ou reabre) a ligação ao terminal. */
  const connect = useCallback(async () => {
    teardown()
    setState("connecting")
    setErrorMessage(null)

    const term = termRef.current
    term?.reset()
    if (term) term.options.disableStdin = true

    let token: string | null = null
    try {
      // Timeout defensivo: se o SDK do Clerk pendurar, não deixar o spinner
      // infinito (o utilizador fica com um erro acionável em vez de ecrã morto).
      token = await Promise.race([
        getToken(),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 5_000)),
      ])
    } catch {
      // Clerk indisponível — segue como não autenticado
    }
    if (!token) {
      setState("error")
      setErrorMessage("Sessão expirada. Recarrega a página e inicia sessão de novo.")
      return
    }

    const apiBaseUrl = await fetchApiBaseUrl()
    const ws = new WebSocket(terminalWsUrl(token, apiBaseUrl))
    ws.binaryType = "arraybuffer"
    wsRef.current = ws

    // Timeout de handshake: se o servidor não responder, o spinner não fica
    // infinito (lição de 2026-12-09: upgrade WS num origin sem proxy pendura).
    connectTimeoutRef.current = setTimeout(() => {
      if (wsRef.current === ws && ws.readyState !== WebSocket.OPEN) {
        setErrorMessage(
          "O terminal não respondeu. Confirma que o backend está a correr e tenta reconectar."
        )
        ws.close()
      }
    }, 8_000)

    ws.onmessage = (event) => {
      if (connectTimeoutRef.current) {
        clearTimeout(connectTimeoutRef.current)
        connectTimeoutRef.current = null
      }
      if (typeof event.data === "string") {
        let message: { type?: string; message?: string; container?: string }
        try {
          message = JSON.parse(event.data)
        } catch {
          return
        }
        if (message.type === "ready") {
          setState("ready")
          setContainerName(message.container ?? null)
          if (term) term.options.disableStdin = false
          term?.focus()
          fitAndResize()
          // Keep-alive contra proxies (NGINX fecha ligações silenciosas)
          pingTimerRef.current = setInterval(() => sendControl({ type: "ping" }), PING_INTERVAL_MS)
        } else if (message.type === "error") {
          setState("error")
          setErrorMessage(message.message ?? "Erro desconhecido no terminal.")
        }
        // "pong" — sem ação necessária
        return
      }
      // Frame binário → output do terminal
      term?.write(new Uint8Array(event.data as ArrayBuffer))
    }

    ws.onclose = () => {
      if (wsRef.current !== ws) return // substituída por nova ligação
      wsRef.current = null
      if (connectTimeoutRef.current) {
        clearTimeout(connectTimeoutRef.current)
        connectTimeoutRef.current = null
      }
      if (pingTimerRef.current) {
        clearInterval(pingTimerRef.current)
        pingTimerRef.current = null
      }
      if (term) term.options.disableStdin = true
      // Se um frame "error" já definiu o estado/mensagem, preservar; caso
      // contrário, queda de ligação → offer de reconexão manual.
      setState((current) => (current === "error" ? current : "closed"))
      setErrorMessage((current) => current ?? "Ligação ao terminal perdida.")
    }

    ws.onerror = () => {
      // onclose segue-se a onerror; o estado é decidido no onclose
    }
  }, [getToken, teardown, fitAndResize, sendControl])

  // Montagem: cria o terminal xterm uma vez e liga automaticamente.
  useEffect(() => {
    const container = containerRef.current
    if (!container || termRef.current) return

    const term = new Terminal({
      convertEol: false,
      cursorBlink: true,
      fontFamily:
        "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
      fontSize: 13,
      scrollback: 5000,
      theme: {
        background: cssVar("--terminal-bg", "#0d1117"),
        foreground: cssVar("--terminal-text", "#c9d1d9"),
        cursor: cssVar("--terminal-prompt", "#3fb950"),
        cursorAccent: cssVar("--terminal-bg", "#0d1117"),
        selectionBackground: cssVar("--terminal-bar", "#21262d"),
      },
    })
    const fit = new FitAddon()
    term.loadAddon(fit)
    term.open(container)
    fit.fit()

    const encoder = new TextEncoder()
    term.onData((data) => {
      const ws = wsRef.current
      if (ws && ws.readyState === WebSocket.OPEN) {
        // stdin tem de ir como frame binário (texto é reservado a controlo)
        ws.send(encoder.encode(data))
      }
    })

    termRef.current = term
    fitRef.current = fit

    const observer = new ResizeObserver(() => fitAndResize())
    observer.observe(container)

    void connect()

    return () => {
      observer.disconnect()
      teardown()
      term.dispose()
      termRef.current = null
      fitRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const statusLabel: Record<SessionState, string> = {
    idle: "A preparar…",
    connecting: "A ligar à sandbox…",
    ready: "Sandbox ativa",
    error: "Erro",
    closed: "Sessão terminada",
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Barra de título estilo macOS — tokens --terminal-* */}
      <div className="flex items-center gap-3 border-b border-border bg-terminal-bar px-4 py-2">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="h-3 w-3 rounded-full bg-terminal-dot-red" />
          <span className="h-3 w-3 rounded-full bg-terminal-dot-amber" />
          <span className="h-3 w-3 rounded-full bg-terminal-dot-green" />
        </div>
        <span className="font-mono text-xs text-terminal-text/80">
          aluno@linuxdecamoes: ~
          {containerName ? (
            <span className="ml-2 text-terminal-text/50">({containerName})</span>
          ) : null}
        </span>
        <div className="flex-1" />
        <StatusPill state={state} label={statusLabel[state]} />
        {state !== "ready" && state !== "connecting" && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => void connect()}
            className="h-7 gap-1.5 px-2.5 text-xs"
          >
            <RefreshCw className="h-3 w-3" />
            Reconectar
          </Button>
        )}
      </div>

      {/* Faixa de erro (tokens, sem cores inline) */}
      {errorMessage && state !== "ready" && (
        <div
          role="alert"
          className="flex items-center gap-2 border-b border-border bg-terminal-bar px-4 py-2 text-xs text-terminal-text"
        >
          <TriangleAlert className="h-3.5 w-3.5 shrink-0 text-terminal-dot-amber" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Terminal */}
      <div className="relative min-h-0 flex-1 bg-terminal-bg p-2">
        <div ref={containerRef} className="h-full w-full" aria-label="Terminal Linux sandbox" />
        {state === "connecting" && (
          <div className="absolute inset-0 flex items-center justify-center bg-terminal-bg/80">
            <div className="flex items-center gap-2 text-sm text-terminal-text">
              <Loader2 className="h-4 w-4 animate-spin" />
              A criar a tua sandbox Linux…
            </div>
          </div>
        )}
        {state === "idle" && (
          <div className="absolute inset-0 flex items-center justify-center bg-terminal-bg/80">
            <div className="flex items-center gap-2 text-sm text-terminal-text">
              <PlugZap className="h-4 w-4" />
              A preparar o terminal…
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function StatusPill({ state, label }: { state: SessionState; label: string }) {
  const dotClass =
    state === "ready"
      ? "bg-terminal-dot-green"
      : state === "error"
        ? "bg-terminal-dot-red"
        : "bg-terminal-dot-amber"
  return (
    <span className="flex items-center gap-1.5 rounded-full border border-border px-2.5 py-0.5 text-[11px] text-terminal-text/80">
      <span className={`h-1.5 w-1.5 rounded-full ${dotClass}`} aria-hidden="true" />
      {label}
    </span>
  )
}