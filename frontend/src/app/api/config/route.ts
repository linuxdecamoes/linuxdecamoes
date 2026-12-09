import { NextResponse } from "next/server";

/**
 * Configuração em runtime para o cliente (Terminal Lab e futuros WS).
 *
 * As vars NEXT_PUBLIC_* são inlined no bundle no BUILD; num container
 * construído sem build args chega ao browser como `undefined`. Esta rota
 * lê as envs em RUNTIME (o env_file do compose injeta-as no contentor) e
 * entrega-as ao cliente já autenticado pelo mesmo origin.
 *
 - `API_BASE_URL`: base pública da API (ex.: http://localhost:8000 em dev).
 - fallback `NEXT_PUBLIC_API_URL` (leitura indirecta para não ser inlined).
 - vazio ⇒ same-origin (produção via NGINX, que faz proxy de /api/ → 8000).
 */
export const dynamic = "force-dynamic";

export async function GET() {
  const direct = process.env.API_BASE_URL;
  // Leitura indirecta: evita o inline estático do compilador Next.
  const key = "NEXT_PUBLIC_API_URL";
  const fallback = (process.env as Record<string, string | undefined>)[key];
  const apiBaseUrl = (direct || fallback || "").trim();
  return NextResponse.json({ apiBaseUrl });
}