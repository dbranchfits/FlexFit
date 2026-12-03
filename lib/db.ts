import { PrismaClient } from "@prisma/client";

/**
 * The only required setting is DATABASE_URL (Supabase "Connect" string).
 * Also accepts POSTGRES_PRISMA_URL / POSTGRES_URL from Vercel's Supabase integration.
 * Supabase's transaction pooler (port 6543) needs pgbouncer=true for Prisma, so add it if missing.
 */
export function databaseUrl() {
  let url = process.env.DATABASE_URL || process.env.POSTGRES_PRISMA_URL || process.env.POSTGRES_URL || "";
  if (url.includes(":6543") && !url.includes("pgbouncer=true")) url += (url.includes("?") ? "&" : "?") + "pgbouncer=true";
  return url;
}

const g = globalThis as unknown as { prisma?: PrismaClient };
export const db = g.prisma ?? new PrismaClient({ datasourceUrl: databaseUrl() });
if (process.env.NODE_ENV !== "production") g.prisma = db;
