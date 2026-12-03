import { SignJWT, jwtVerify } from "jose";

export const COOKIE = "ff_session";
const key = () => new TextEncoder().encode(process.env.AUTH_SECRET || "dev-only-secret");

export type SessionPayload = { userId: string; orgId: string; role: string };

export async function signSession(p: SessionPayload) {
  return new SignJWT(p).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("14d").sign(key());
}

export async function verifySession(token?: string): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}
