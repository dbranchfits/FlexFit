import { SignJWT, jwtVerify } from "jose";

export const COOKIE = "ff_session";

/**
 * Signing key for login cookies. Uses AUTH_SECRET if set; otherwise derives one from the
 * database connection string (which contains the DB password and is never sent to browsers),
 * so the app works with a single DATABASE_URL setting.
 */
let cached: Uint8Array | null = null;
async function key() {
  if (cached) return cached;
  const secret = process.env.AUTH_SECRET;
  if (secret) return (cached = new TextEncoder().encode(secret));
  const base = process.env.DATABASE_URL || process.env.POSTGRES_PRISMA_URL || process.env.POSTGRES_URL || "dev-only-secret";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("flexfit-session:" + base));
  return (cached = new Uint8Array(digest));
}

export type SessionPayload = { userId: string; orgId: string; role: string };

export async function signSession(p: SessionPayload) {
  return new SignJWT(p).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("14d").sign(await key());
}

export async function verifySession(token?: string): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, await key());
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}
