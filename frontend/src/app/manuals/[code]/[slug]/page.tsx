import { notFound } from "next/navigation"
import type { Metadata } from "next"
import Link from "next/link"
import { ChevronRight } from "lucide-react"
import { getManual, manuals } from "@/lib/manuals"
import type { TocItem } from "@/lib/topic-loader"
import { ReadingProgress } from "@/components/manuals/reading-progress"
import { TopicToc } from "@/components/manuals/topic-toc"
import { TopicMeta } from "@/components/manuals/topic-meta"
import { PrevNextNav } from "@/components/manuals/prev-next-nav"
import { getMdxTopics } from "@/lib/mdx-auto-register"

// Auto-descoberta: todos os .mdx em content/manuals/ são registados aqui.
const mdxTopics = getMdxTopics()

// Títulos encurtados apenas para a tag <title> (meta D6: ≤ 60 chars com o
// template «%s — Linux de Camões»). O H1 da página mantém o título completo.
const SHORT_TITLES: Record<string, string> = {
  "010/a-evolucao-do-linux-e-sistemas-operacionais-populares": "Evolução do Linux e sistemas operacionais",
  "010/entendendo-o-software-open-source-e-suas-licencas": "Software open source e licenças",
  "010/gerenciando-permissoes-e-donos-de-arquivos": "Permissões e donos de ficheiros",
  "010/seguranca-basica-e-identificacao-de-tipos-de-usuarios": "Segurança básica e tipos de utilizadores",
  "010/usando-a-linha-de-comando-para-conseguir-ajuda": "Ajuda na linha de comando",
  "020/022-1-criptografia-e-pki": "Criptografia e chaves públicas (PKI)",
  "020/025-2-confidencialidade-da-informacao": "Confidencialidade e comunicação segura",
  "030/031-1-nocoes-basicas-de-desenvolvimento-de-software": "Noções de desenvolvimento de software",
  "030/034-3-estruturas-de-controle-e-funcoes-do-javascript": "Estruturas de controlo em JavaScript",
  "030/034-4-manipulacao-de-conteudo-e-estilo-de-websites-com-javascript": "Manipulação de conteúdo com JavaScript",
  "030/a-semantica-do-html-e-a-hierarquia-de-documentos": "Semântica do HTML e hierarquia",
  "030/referencias-e-recursos-incorporados-do-html": "Recursos incorporados do HTML",
  "050/052-1-conceitos-de-licencas-de-software-de-codigo-aberto": "Licenças de software de código aberto",
  "050/054-1-modelos-de-negocios-para-desenvolvimento-de-software": "Modelos de negócios de software",
  "050/054-2-modelos-de-negocios-para-prestadores-de-servicos": "Negócios para prestadores de serviços",
  "101/101-1-determinar-e-definir-configuracoes-de-hardware": "Configurações de hardware",
  "101/101-3-alterar-niveis-de-execucao-destinos-de-energia": "Níveis de execução e destinos de energia",
  "101/104-2-manutencao-da-integridade-de-sistemas-de-arquivos": "Integridade de sistemas de ficheiros",
  "101/104-5-controlar-permissoes-e-propriedades-de-arquivos": "Permissões e propriedades de ficheiros",
  "101/104-6-criar-e-alterar-links-simbolicos-e-hardlinks": "Links simbólicos e hardlinks",
  "102/107-1-administrar-contas-de-utilizador-grupos-e-ficheiros-de-sistema": "Administrar contas, grupos e ficheiros",
  "102/107-2-automatizar-e-agendar-tarefas-administrativas": "Tarefas administrativas agendadas",
}

// Pré-gera todas as páginas de tópico no build.
export function generateStaticParams() {
  return manuals.flatMap((manual) =>
    manual.topics.map((topic) => ({ code: manual.code, slug: topic.slug })),
  )
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string; slug: string }>
}): Promise<Metadata> {
  const { code, slug } = await params
  const manual = getManual(code)

  if (!manual) {
    return { title: "Tópico não encontrado" }
  }

  const topic = manual.topics.find((t) => t.slug === slug)
  if (!topic) {
    return { title: "Tópico não encontrado" }
  }

  const mdxKey = `${code}/${slug}`
  const mdxEntry = mdxTopics[mdxKey]
  const tags = mdxEntry?.meta?.tags ?? []
  const levelLabel = manual.level === "essentials" ? "Linux Essentials" : "LPIC-1"
  // Title tag encurtado (sem prefixos numéricos/T## e com mapa curto) para
  // ficar <= 60 chars com o template do layout
  const seoTitle =
    SHORT_TITLES[mdxKey] ??
    topic.title.replace(/^(?:(?:T\d+|\d{3}\.\d+)\s*—?\s*)+/, "")

  return {
    title: seoTitle,
    description: `"${seoTitle}" — estuda este tópico do manual ${manual.code} (${levelLabel}): teoria, comandos reais e exercícios resolvidos em português europeu.`,
    keywords: [
      "Linux", "LPI", levelLabel, manual.code, topic.title,
      "tópicos Linux", "estudo Linux", "certificação", "PT-PT",
      ...tags,
    ],
    robots: { index: true, follow: true },
    alternates: { canonical: `/manuals/${code}/${slug}` },
    openGraph: {
      title: `${topic.title} — ${manual.title}`,
      description: `"${topic.title}" — tópico do manual ${manual.code} (${levelLabel}), com teoria, comandos reais e exercícios resolvidos em português europeu.`,
      type: "article",
      locale: "pt_PT",
      images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: topic.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${topic.title} — ${manual.title}`,
      description: `Tópico do manual ${manual.code} de ${levelLabel}.`,
      images: ["/opengraph-image"],
    },
  }
}

export default async function TopicPage({
  params,
}: {
  params: Promise<{ code: string; slug: string }>
}) {
  const { code, slug } = await params
  const manual = getManual(code)

  if (!manual) {
    notFound()
  }

  const topicIndex = manual.topics.findIndex((t) => t.slug === slug)
  if (topicIndex === -1) {
    notFound()
  }

  const topic = manual.topics[topicIndex]
  const prev = topicIndex > 0 ? manual.topics[topicIndex - 1] : undefined
  const next =
    topicIndex < manual.topics.length - 1
      ? manual.topics[topicIndex + 1]
      : undefined

  const mdxKey = `${code}/${slug}`
  const mdxEntry = mdxTopics[mdxKey]

  if (!mdxEntry) {
    notFound()
  }

  const MDXContent = mdxEntry.Component
  const headings: TocItem[] = mdxEntry.toc
  const frontmatter = {
    ...mdxEntry.meta,
    title: topic.title,
  }

  const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://linuxdecamoes.com"
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Manuais",
        item: `${SITE_URL}/manuals`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: manual.title,
        item: `${SITE_URL}/manuals/${code}`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: topic.title,
        item: `${SITE_URL}/manuals/${code}/${slug}`,
      },
    ],
  }

  return (
    <>
      <ReadingProgress />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <div className="mx-auto max-w-7xl px-4 py-8 2xl:max-w-[1600px] 2xl:px-6">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:shadow-lg"
        >
          Saltar para o conteúdo
        </a>

        {/* Breadcrumb */}
        <nav
          aria-label="Caminho de navegação"
          className="mb-8 flex items-center gap-2 text-sm text-muted-foreground"
        >
          <Link href="/manuals" className="transition-colors hover:text-foreground">
            Manuais
          </Link>
          <ChevronRight className="h-3 w-3" aria-hidden />
          <Link
            href={`/manuals/${code}`}
            className="transition-colors hover:text-foreground"
          >
            {manual.title}
          </Link>
        </nav>

        {/* 3-zone grid */}
        <div className="grid gap-8 lg:grid-cols-[14rem_minmax(0,1fr)] xl:grid-cols-[14rem_minmax(0,1fr)_16rem]">
          {/* TOC (sticky esquerda) */}
          <TopicToc headings={headings} />

          {/* Conteúdo central */}
          <article
            id="main-content"
            className="min-w-0"
            tabIndex={-1}
          >
            <div className="border border-border bg-card p-6 sm:p-8 lg:p-10">
              <MDXContent />
            </div>

            {/* Prev/Next — sempre no final do conteúdo */}
            <div className="mt-12 border-t border-border pt-8">
              <PrevNextNav prev={prev} next={next} manualCode={code} />
            </div>
          </article>

          {/* Meta (sticky direita) */}
          <TopicMeta
            frontmatter={frontmatter}
            manualCode={code}
            topicSlug={slug}
            topicTitle={topic.title}
          />
        </div>
      </div>
    </>
  )
}
