import fs from "node:fs"
import path from "node:path"
import type { MetadataRoute } from "next"
import { manuals } from "@/lib/manuals"

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://linuxdecamoes.com"

// Datas reais geradas por scripts/content-dates.sh (git log por página
// estática e por manual; os tópicos herdam a data do manual). Sem o ficheiro
// omitimos lastModified em vez de usar a data do build — que faria o Google
// reconsiderar as 124 URLs em cada deploy.
type ContentDates = {
  static?: Record<string, string>
  manuals?: Record<string, string>
}

function loadContentDates(): ContentDates {
  try {
    const file = path.join(process.cwd(), "src/lib/content-dates.json")
    return JSON.parse(fs.readFileSync(file, "utf8")) as ContentDates
  } catch {
    return {}
  }
}

type SitemapEntry = MetadataRoute.Sitemap[number]

function entry(
  url: string,
  changeFrequency: SitemapEntry["changeFrequency"],
  priority: number,
  lastModified?: string,
): SitemapEntry {
  return {
    url,
    ...(lastModified ? { lastModified } : {}),
    changeFrequency,
    priority,
  }
}

export default function sitemap(): MetadataRoute.Sitemap {
  const dates = loadContentDates()

  const staticRoutes: MetadataRoute.Sitemap = [
    entry(SITE_URL, "weekly", 1, dates.static?.["/"]),
    entry(`${SITE_URL}/sobre`, "monthly", 0.8, dates.static?.["/sobre"]),
    entry(`${SITE_URL}/manuals`, "weekly", 0.9, dates.static?.["/manuals"]),
    entry(`${SITE_URL}/changelog`, "weekly", 0.5, dates.static?.["/changelog"]),
  ]

  const manualRoutes: MetadataRoute.Sitemap = manuals.map((manual) =>
    entry(
      `${SITE_URL}/manuals/${manual.code}`,
      "weekly",
      0.7,
      dates.manuals?.[manual.code],
    ),
  )

  const topicRoutes: MetadataRoute.Sitemap = manuals.flatMap((manual) =>
    manual.topics.map((topic) =>
      entry(
        `${SITE_URL}/manuals/${manual.code}/${topic.slug}`,
        "monthly",
        0.6,
        dates.manuals?.[manual.code],
      ),
    ),
  )

  return [...staticRoutes, ...manualRoutes, ...topicRoutes]
}
