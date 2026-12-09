"use client"

/**
 * LabTasks — Assistente de tarefas do Terminal Lab (D13).
 *
 * Catálogo de tarefas verificáveis por objectivo LPI: o aluno lê o enunciado,
 * pratica no terminal sandbox e clica «Verificar tarefa» — o backend corre o
 * comando de validação NA sandbox do aluno e devolve o resultado. O progresso
 * é persistido na BD (lab_task_progress) e sobrevive a sessões.
 *
 * Os dados iniciais (catálogo + progresso) chegam por props do Server
 * Component da página /lab (fetch server-side com o JWT Clerk); as acções
 * interactivas (verificar/tentar de novo) são event handlers no cliente.
 *
 * Norma 01: zero cores hardcoded — apenas tokens OKLCH existentes.
 * Spec: docs/superpowers/specs/2026-12-09-lab-tarefas-verificaveis-design.md
 */

import { useState } from "react"
import { useAuth } from "@clerk/nextjs"
import Link from "next/link"
import {
  BookOpen,
  Check,
  CircleDashed,
  Loader2,
  RotateCcw,
  TriangleAlert,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import type {
  LabCheckResult,
  LabTasksResponse,
} from "@/lib/api"

/** Base pública da API lida em runtime (mesmo padrão do TerminalSession). */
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

type LabTasksProps = {
  initial: LabTasksResponse | null
  initialError: string | null
}

export function LabTasks({ initial, initialError }: LabTasksProps) {
  const { getToken } = useAuth()
  const [data, setData] = useState<LabTasksResponse | null>(initial)
  const [error, setError] = useState<string | null>(initialError)
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const [checking, setChecking] = useState(false)
  const [result, setResult] = useState<LabCheckResult | null>(null)

  /** Repete o fetch do catálogo (estado inicial veio com erro). */
  const retry = async () => {
    setLoading(true)
    setError(null)
    try {
      const token = await getToken()
      if (!token) throw new Error("Sem sessão.")
      const base = await fetchApiBaseUrl()
      const res = await fetch(`${base}/api/lab/tasks`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      })
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { detail?: string } | null
        throw new Error(body?.detail ?? `Erro ${res.status}`)
      }
      setData((await res.json()) as LabTasksResponse)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro desconhecido.")
    } finally {
      setLoading(false)
    }
  }

  const verify = async (taskId: string) => {
    setChecking(true)
    setResult(null)
    setError(null)
    try {
      const token = await getToken()
      if (!token) throw new Error("Sem sessão.")
      const base = await fetchApiBaseUrl()
      const res = await fetch(`${base}/api/lab/tasks/${taskId}/check`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      })
      const body = (await res.json().catch(() => null)) as
        | (LabCheckResult & { detail?: string })
        | null
      if (!res.ok || !body) {
        throw new Error(body?.detail ?? `Erro ${res.status}`)
      }
      setResult(body)
      // sincroniza o estado global (progresso persistido na BD)
      setData((prev) =>
        prev
          ? {
              ...prev,
              objectives: prev.objectives.map((o) => ({
                ...o,
                tasks: o.tasks.map((t) =>
                  t.id === taskId
                    ? { ...t, completed: body.passed || t.completed, attempts: t.attempts + 1 }
                    : t,
                ),
              })),
              summary: body.summary,
            }
          : prev,
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro desconhecido.")
    } finally {
      setChecking(false)
    }
  }

  if (loading && !data) {
    return (
      <div className="flex h-full items-center justify-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        A carregar as tarefas do laboratório…
      </div>
    )
  }

  if (!data) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
        <TriangleAlert className="h-5 w-5 text-destructive" aria-hidden="true" />
        <p className="text-sm text-muted-foreground">
          {error ?? "Não foi possível carregar as tarefas do laboratório."}
        </p>
        <Button variant="outline" size="sm" onClick={() => void retry()}>
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Tentar novamente
        </Button>
      </div>
    )
  }

  const { summary } = data
  const pct = summary.total > 0 ? Math.round((summary.completed / summary.total) * 100) : 0

  return (
    <div className="flex h-full flex-col">
      {/* Cabeçalho + progresso global */}
      <div className="border-b border-border p-4">
        <h2 className="font-semibold text-foreground">Assistente de tarefas</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Resolve cada tarefa no terminal e verifica — o progresso fica guardado.
        </p>
        <div className="mt-3">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              {summary.completed} de {summary.total} tarefas verificadas
            </span>
            <span className="font-mono">{pct}%</span>
          </div>
          <div
            className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-secondary"
            role="progressbar"
            aria-valuenow={summary.completed}
            aria-valuemin={0}
            aria-valuemax={summary.total}
            aria-label="Progresso das tarefas do laboratório"
          >
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Lista de objectivos e tarefas */}
      <div className="flex-1 space-y-6 overflow-y-auto p-4">
        {data.objectives.map((objective) => (
          <section key={objective.key}>
            <div className="mb-2">
              <h3 className="text-sm font-semibold text-foreground">{objective.title}</h3>
              <p className="mt-0.5 text-xs text-muted-foreground">{objective.description}</p>
              <Link
                href={`/manuals/${objective.topic.code}/${objective.topic.slug}`}
                className="mt-1 inline-flex items-center gap-1 text-xs text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary"
              >
                <BookOpen className="h-3 w-3" aria-hidden="true" />
                Estudar o tópico no manual
              </Link>
            </div>
            <ul className="space-y-1.5">
              {objective.tasks.map((task) => {
                const isOpen = selected === task.id
                return (
                  <li key={task.id}>
                    <button
                      onClick={() => {
                        setSelected(isOpen ? null : task.id)
                        setResult(null)
                      }}
                      aria-expanded={isOpen}
                      className={`flex w-full items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-primary ${
                        isOpen
                          ? "border-primary bg-accent/40 text-foreground"
                          : "border-border bg-card text-foreground hover:bg-accent/50"
                      }`}
                    >
                      {task.completed ? (
                        <Check className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                      ) : (
                        <CircleDashed
                          className="h-4 w-4 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                      )}
                      <span className="min-w-0 flex-1 truncate">{task.title}</span>
                      {task.attempts > 0 && !task.completed && (
                        <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                          {task.attempts}×
                        </span>
                      )}
                      <span className="sr-only">
                        {task.completed ? "verificada" : "por verificar"}
                      </span>
                    </button>

                    {isOpen && (
                      <div className="mt-1.5 rounded-lg border border-border bg-secondary/40 p-3">
                        <p className="text-sm leading-relaxed text-foreground">{task.prompt}</p>
                        <p className="mt-2 rounded-md bg-terminal-bg px-2.5 py-1.5 font-mono text-xs text-terminal-text">
                          💡 {task.hint}
                        </p>
                        <div className="mt-3 flex items-center gap-2">
                          <Button
                            size="sm"
                            disabled={checking}
                            onClick={() => void verify(task.id)}
                          >
                            {checking ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                            ) : (
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            Verificar tarefa
                          </Button>
                          {error && (
                            <span className="text-xs text-destructive" role="alert">
                              {error}
                            </span>
                          )}
                        </div>

                        {result && result.task_id === task.id && (
                          <div aria-live="polite" className="mt-3">
                            {result.passed ? (
                              <p className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                                <Check className="h-4 w-4 text-primary" aria-hidden="true" />
                                Tarefa verificada — bem feito!
                              </p>
                            ) : (
                              <div>
                                <p className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                                  <TriangleAlert
                                    className="h-4 w-4 text-destructive"
                                    aria-hidden="true"
                                  />
                                  Ainda não — a sandbox devolveu exit {result.exit_code}.
                                </p>
                                {result.output_tail && (
                                  <pre className="mt-2 max-h-32 overflow-auto rounded-md bg-terminal-bg p-2.5 font-mono text-xs text-terminal-text">
                                    {result.output_tail}
                                  </pre>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}