type StreakCardProps = {
  streak?: number
  /** Dias ISO (YYYY-MM-DD) com atividade real nos últimos 30 dias. */
  studyDates?: string[]
}

const TIMELINE_X = [8, 24, 40, 56, 72, 88] as const
const TODAY_X = 96

/** Data local em ISO (YYYY-MM-DD) — mesma convenção do backend. */
function isoDay(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${d.getFullYear()}-${m}-${day}`
}

/**
 * Cartão Sequência (Bento): a timeline reflete DIAS REAIS de estudo
 * (quizzes + tarefas de lab verificadas), vindos de `study_dates` —
 * nenhum dot hardcoded nem presumido. O número grande é o streak
 * consecutivo calculado no backend a partir das mesmas datas.
 */
export function StreakCard({ streak = 0, studyDates = [] }: StreakCardProps) {
  const active = new Set(studyDates)
  const todayActive = active.has(isoDay(new Date()))

  // 6 dots = dias hoje-6 … hoje-1; o círculo "hoje" fecha a janela de 7 dias.
  const dots = TIMELINE_X.map((_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (TIMELINE_X.length - i))
    return active.has(isoDay(d))
  })

  return (
    <div className="surface-static relative flex h-full flex-col justify-between p-6 lg:p-8">
      <div className="corner-tick corner-tick--tl" />
      <div className="corner-tick corner-tick--br" />
      <span className="card-tag" aria-hidden="true">SEQ-06</span>

      <div>
        <h2 className="text-xl lg:text-2xl font-bold text-foreground">
          Sequência
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Dias consecutivos de estudo
        </p>
      </div>

      <div className="mt-6 flex items-center gap-4">
        <svg
          width="100%"
          height="30"
          viewBox="0 0 104 30"
          className="flex-1"
          role="img"
          aria-label={`Sequência atual: ${streak} dias. ${
            todayActive ? "Estudou hoje." : "Ainda não estudou hoje."
          }`}
        >
          <line x1="2" y1="15" x2="100" y2="15" stroke="var(--border)" strokeWidth="1" strokeDasharray="2 3" />
          {TIMELINE_X.map((x, i) => (
            <circle
              key={x}
              cx={x}
              cy={15}
              r={3}
              fill={dots[i] ? "var(--primary)" : "var(--muted)"}
            />
          ))}
          <circle
            cx={TODAY_X}
            cy={15}
            r={4}
            fill={todayActive ? "var(--primary)" : "var(--card)"}
            stroke="var(--coral)"
            strokeWidth={2}
          />
        </svg>

        <div className="shrink-0 text-right">
          <p className="text-2xl font-extrabold tabular-nums text-foreground">{streak}</p>
          <p className="text-xs text-muted-foreground">dias</p>
        </div>
      </div>
    </div>
  )
}