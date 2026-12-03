import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { COOKIE, signSession, verifySession } from "./session";

export const ADMIN_ROLES = ["OWNER", "MANAGER"];

export async function startSession(user: { id: string; orgId: string; role: string }) {
  const token = await signSession({ userId: user.id, orgId: user.orgId, role: user.role });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 14,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

/** Current signed-in user with their organization. Redirects to /login if not signed in. */
export async function requireUser() {
  const s = await verifySession((await cookies()).get(COOKIE)?.value);
  if (!s) redirect("/login");
  const user = await db.user.findUnique({ where: { id: s.userId }, include: { org: true } });
  if (!user || !user.active) redirect("/login");
  return user;
}

/** Owners and managers only (staff, payroll, reports, settings). */
export async function requireAdmin() {
  const user = await requireUser();
  if (!ADMIN_ROLES.includes(user.role)) redirect("/dashboard");
  return user;
}

export const isAdmin = (role: string) => ADMIN_ROLES.includes(role);
