import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { BookOpen, Terminal } from "lucide-react";
import { TerminalSession } from "@/components/lab/terminal-session";
import { manuals } from "@/lib/manuals";

/**
 * /lab — Terminal Lab (Fase 7): sandbox Linux efémera por utilizador.
 * O terminal em si é um Client Component (TerminalSession) que liga via
 * WebSocket ao backend; a página é um Server Component com gating Clerk.
 */
export default async function LabPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  return (
    <div className="flex h-[calc(100vh-3.5rem)]">
      {/* Sidebar — contexto dos manuais LPI */}
      <aside className="hidden w-64 flex-col border-r border-border bg-card md:flex">
        <div className="border-b border-border p-4">
          <h2 className="flex items-center gap-2 font-semibold text-foreground">
            <Terminal className="h-4 w-4 text-primary" />
            Laboratório
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Pratica os comandos dos manuais num terminal Linux real.
          </p>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-4">
          <p className="mb-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Manuais Linux
          </p>
          {manuals.map((manual) => (
            <Link
              key={manual.code}
              href={`/manuals/${manual.code}`}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent/50 hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
            >
              <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {manual.code} — {manual.title}
              </span>
            </Link>
          ))}
        </nav>
        <div className="border-t border-border p-4">
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Cada sessão recebe um contentor Linux efémero e isolado, limpo
            automaticamente após 30 minutos de inatividade.
          </p>
        </div>
      </aside>

      {/* Área principal — terminal sandbox */}
      <main className="min-w-0 flex-1">
        <TerminalSession />
      </main>
    </div>
  );
}