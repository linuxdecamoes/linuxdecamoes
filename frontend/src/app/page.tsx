import type { Metadata } from "next"
import { LandingHeader } from "@/components/landing-header"
import { LandingFooter } from "@/components/landing-footer"
import { HeroSection } from "@/components/hero-section"
import { LearnSection } from "@/components/learn-section"
import { PracticeSection } from "@/components/practice-section"
import { CertifySection } from "@/components/certify-section"
import { CommunitySection } from "@/components/community-section"
import { manuals } from "@/lib/manuals"

export const metadata: Metadata = {
  // absolute: a rota raiz não herda o template do layout (comportamento Next 16)
  title: { absolute: "Linux de Camões — Aprende Linux em português" },
  description:
    "Plataforma open-source de aprendizagem de Linux em português europeu: conteúdo original, quizzes SM-2, IA com fontes e laboratório no browser — do zero à certificação.",
  openGraph: {
    title: "Linux de Camões — Aprende Linux em português",
    description:
      "A plataforma de aprendizagem de Linux em português europeu, feita para qualquer pessoa que queira aprender Linux, do zero ou até à certificação.",
    type: "website",
  },
}

async function getStats() {
  // Contagens vêm do manifesto (fonte de verdade commitada): pedir ao backend
  // aqui gravava zeros no build (o backend não existe durante o docker build)
  // e os cartões de estatísticas ficavam ausentes na home até à 1ª regeração.
  const githubResult = await fetch(
    "https://api.github.com/repos/linuxdecamoes/linuxdecamoes",
    {
      headers: { Accept: "application/vnd.github+json" },
      next: { revalidate: 3600 },
    },
  )
    .then((res) => (res.ok ? res.json() : null))
    .catch(() => null)

  return {
    totalManuais: manuals.length,
    totalTopicos: manuals.reduce((sum, m) => sum + m.topics.length, 0),
    stars: githubResult ? (githubResult.stargazers_count as number) : null,
  }
}

export default async function Home() {
  const stats = await getStats()

  return (
    <div className="flex min-h-screen flex-col">
      <LandingHeader />

      <main className="flex-1">
        <HeroSection />
        <LearnSection />
        <PracticeSection />
        <CertifySection
          totalManuais={stats.totalManuais}
          totalTopicos={stats.totalTopicos}
          stars={stats.stars}
        />
        <CommunitySection />
      </main>

      <LandingFooter />
    </div>
  )
}
