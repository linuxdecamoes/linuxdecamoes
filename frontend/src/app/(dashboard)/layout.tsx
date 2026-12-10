import type { Metadata } from "next"

// /dashboard/* e /lab exigem autenticação e não têm valor de pesquisa.
// noindex explícito (além do robots.txt Disallow) para o sinal ser
// inequívoco e o GSC deixar de as reportar como «bloqueadas» em massa.
// Pass-through: não altera nenhuma renderização.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
