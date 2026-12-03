"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { endSession, requireAdmin, requireUser, startSession } from "@/lib/auth";
import { str, toCents } from "@/lib/format";

export type FormState = { error?: string; ok?: string } | undefined;

const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86400000);
const addMonths = (d: Date, n: number) => { const x = new Date(d); x.setMonth(x.getMonth() + n); return x; };

/* ---------- Auth ---------- */

export async function signup(_: FormState, fd: FormData): Promise<FormState> {
  const business = str(fd.get("business"));
  const name = str(fd.get("name"));
  const email = str(fd.get("email"))?.toLowerCase();
  const password = String(fd.get("password") ?? "");
  const kind = fd.get("kind") === "TRAINER" ? "TRAINER" : "GYM";
  if (!business || !name || !email) return { error: "Please fill in every field." };
  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  if (await db.user.findUnique({ where: { email } })) return { error: "An account with that email already exists." };

  const org = await db.organization.create({
    data: {
      name: business, kind,
      users: { create: { name, email, passwordHash: await bcrypt.hash(password, 10), role: "OWNER", payType: "NONE" } },
      // Starter catalog so a new account isn't empty; editable under Products.
      products: {
        create: [
          { name: "Monthly Membership", type: "MEMBERSHIP", priceCents: 4900, billing: "MONTHLY" },
          { name: "10 PT Sessions", type: "SESSION_PACK", priceCents: 60000, sessionCount: 10, durationDays: 90 },
          { name: "Drop-in Class", type: "DROP_IN", priceCents: 2000, durationDays: 1 },
        ],
      },
    },
    include: { users: true },
  });
  await startSession(org.users[0]);
  redirect("/dashboard");
}

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const email = str(fd.get("email"))?.toLowerCase() ?? "";
  const user = await db.user.findUnique({ where: { email } });
  if (!user || !user.active || !(await bcrypt.compare(String(fd.get("password") ?? ""), user.passwordHash))) {
    return { error: "Email or password is incorrect." };
  }
  await startSession(user);
  redirect("/dashboard");
}

export async function logout() {
  await endSession();
  redirect("/login");
}

/* ---------- Clients ---------- */

function clientData(fd: FormData) {
  return {
    firstName: str(fd.get("firstName")) ?? "",
    lastName: str(fd.get("lastName")) ?? "",
    email: str(fd.get("email")),
    phone: str(fd.get("phone")),
    status: str(fd.get("status")) ?? "ACTIVE",
    source: str(fd.get("source")),
    goals: str(fd.get("goals")),
    notes: str(fd.get("notes")),
    trainerId: str(fd.get("trainerId")),
  };
}

async function assertTrainer(orgId: string, trainerId: string | null) {
  if (trainerId && !(await db.user.findFirst({ where: { id: trainerId, orgId } }))) throw new Error("Invalid trainer");
}

export async function createClient(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser();
  const data = clientData(fd);
  if (!data.firstName || !data.lastName) return { error: "First and last name are required." };
  await assertTrainer(u.orgId, data.trainerId);
  const c = await db.client.create({ data: { ...data, orgId: u.orgId } });
  redirect(`/clients/${c.id}`);
}

export async function updateClient(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser();
  const id = String(fd.get("id"));
  const data = clientData(fd);
  if (!data.firstName || !data.lastName) return { error: "First and last name are required." };
  await assertTrainer(u.orgId, data.trainerId);
  await db.client.updateMany({ where: { id, orgId: u.orgId }, data });
  revalidatePath(`/clients/${id}`);
  return { ok: "Saved." };
}

export async function deleteClient(fd: FormData) {
  const u = await requireAdmin();
  await db.client.deleteMany({ where: { id: String(fd.get("id")), orgId: u.orgId } });
  redirect("/clients");
}

export async function checkIn(fd: FormData) {
  const u = await requireUser();
  const client = await db.client.findFirst({ where: { id: String(fd.get("clientId")), orgId: u.orgId } });
  if (!client) return;
  await db.checkIn.create({ data: { orgId: u.orgId, clientId: client.id } });
  revalidatePath(`/clients/${client.id}`);
  revalidatePath("/dashboard");
}

/* ---------- Products ---------- */

export async function saveProduct(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireAdmin();
  const id = str(fd.get("id"));
  const type = String(fd.get("type"));
  const data = {
    name: str(fd.get("name")) ?? "",
    type,
    priceCents: toCents(fd.get("price")),
    billing: type === "MEMBERSHIP" ? String(fd.get("billing") || "MONTHLY") : "ONE_TIME",
    sessionCount: fd.get("sessionCount") ? parseInt(String(fd.get("sessionCount"))) || null : null,
    durationDays: fd.get("durationDays") ? parseInt(String(fd.get("durationDays"))) || null : null,
    description: str(fd.get("description")),
    active: fd.get("active") !== "off",
  };
  if (!data.name) return { error: "Name is required." };
  if (data.priceCents < 0) return { error: "Price can't be negative." };
  if (id) await db.product.updateMany({ where: { id, orgId: u.orgId }, data });
  else await db.product.create({ data: { ...data, orgId: u.orgId } });
  revalidatePath("/products");
  return { ok: id ? "Product updated." : "Product added." };
}

export async function toggleProduct(fd: FormData) {
  const u = await requireAdmin();
  const p = await db.product.findFirst({ where: { id: String(fd.get("id")), orgId: u.orgId } });
  if (p) await db.product.update({ where: { id: p.id }, data: { active: !p.active } });
  revalidatePath("/products");
}

/* ---------- Sales & payments ---------- */

export async function createSale(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser();
  const [client, product] = await Promise.all([
    db.client.findFirst({ where: { id: String(fd.get("clientId")), orgId: u.orgId } }),
    db.product.findFirst({ where: { id: String(fd.get("productId")), orgId: u.orgId } }),
  ]);
  if (!client || !product) return { error: "Choose a client and a product." };
  const priceCents = fd.get("price") ? toCents(fd.get("price")) : product.priceCents;
  const startsAt = fd.get("startsAt") ? new Date(String(fd.get("startsAt")) + "T12:00:00") : new Date();
  const soldById = str(fd.get("soldById")) ?? u.id;
  await assertTrainer(u.orgId, soldById);

  let expiresAt: Date | null = product.durationDays ? addDays(startsAt, product.durationDays) : null;
  let nextBillingAt: Date | null = null;
  if (product.billing === "MONTHLY") nextBillingAt = addMonths(startsAt, 1);
  if (product.billing === "ANNUAL") { nextBillingAt = addMonths(startsAt, 12); expiresAt = null; }

  await db.sale.create({
    data: {
      orgId: u.orgId, clientId: client.id, productId: product.id, soldById, priceCents,
      billing: product.billing, startsAt, expiresAt, nextBillingAt, sessionsTotal: product.sessionCount,
      payments: { create: { orgId: u.orgId, clientId: client.id, amountCents: priceCents, method: String(fd.get("method") || "CARD"), paidAt: startsAt } },
    },
  });
  if (client.status !== "ACTIVE") await db.client.update({ where: { id: client.id }, data: { status: "ACTIVE" } });
  revalidatePath("/sales");
  redirect(fd.get("returnTo") === "client" ? `/clients/${client.id}` : "/sales");
}

/** Records the next recurring charge on a membership and advances its billing date. */
export async function recordRenewal(fd: FormData) {
  const u = await requireUser();
  const sale = await db.sale.findFirst({ where: { id: String(fd.get("saleId")), orgId: u.orgId } });
  if (!sale || sale.billing === "ONE_TIME" || sale.status !== "ACTIVE") return;
  const paidAt = sale.nextBillingAt ?? new Date();
  await db.$transaction([
    db.payment.create({ data: { orgId: u.orgId, saleId: sale.id, clientId: sale.clientId, amountCents: sale.priceCents, method: String(fd.get("method") || "CARD"), paidAt } }),
    db.sale.update({ where: { id: sale.id }, data: { nextBillingAt: addMonths(paidAt, sale.billing === "ANNUAL" ? 12 : 1) } }),
  ]);
  revalidatePath("/sales");
  revalidatePath(`/clients/${sale.clientId}`);
  revalidatePath("/dashboard");
}

export async function cancelSale(fd: FormData) {
  const u = await requireUser();
  const sale = await db.sale.findFirst({ where: { id: String(fd.get("saleId")), orgId: u.orgId } });
  if (!sale) return;
  await db.sale.update({ where: { id: sale.id }, data: { status: "CANCELLED", nextBillingAt: null } });
  revalidatePath("/sales");
  revalidatePath(`/clients/${sale.clientId}`);
}

/* ---------- Schedule ---------- */

export async function bookSession(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser();
  const client = await db.client.findFirst({ where: { id: String(fd.get("clientId")), orgId: u.orgId } });
  if (!client) return { error: "Choose a client." };
  const trainerId = str(fd.get("trainerId"));
  await assertTrainer(u.orgId, trainerId);
  const when = String(fd.get("startsAt") ?? "");
  if (!when) return { error: "Pick a date and time." };
  // Attach to the client's active session pack with credits left, if any.
  const packs = await db.sale.findMany({
    where: { orgId: u.orgId, clientId: client.id, status: "ACTIVE", sessionsTotal: { not: null } },
    orderBy: { startsAt: "asc" },
  });
  const pack = packs.find((p) => p.sessionsUsed < (p.sessionsTotal ?? 0));
  await db.trainingSession.create({
    data: {
      orgId: u.orgId, clientId: client.id, trainerId, saleId: pack?.id,
      startsAt: new Date(when), durationMin: parseInt(String(fd.get("durationMin") || "60")) || 60, notes: str(fd.get("notes")),
    },
  });
  revalidatePath("/schedule");
  revalidatePath(`/clients/${client.id}`);
  return { ok: pack ? "Booked. It will use a credit from their session pack." : "Booked. No session pack credits found, so it's unpaid." };
}

/** Marks a session's outcome. Completed and no-show sessions use one pack credit. */
export async function setSessionStatus(fd: FormData) {
  const u = await requireUser();
  const s = await db.trainingSession.findFirst({ where: { id: String(fd.get("id")), orgId: u.orgId } });
  const status = String(fd.get("status"));
  if (!s || !["SCHEDULED", "COMPLETED", "NO_SHOW", "CANCELLED"].includes(status)) return;
  const used = (x: string) => x === "COMPLETED" || x === "NO_SHOW";
  const delta = (used(status) ? 1 : 0) - (used(s.status) ? 1 : 0);
  await db.$transaction(async (tx) => {
    await tx.trainingSession.update({ where: { id: s.id }, data: { status } });
    if (s.saleId && delta !== 0) await tx.sale.update({ where: { id: s.saleId }, data: { sessionsUsed: { increment: delta } } });
  });
  revalidatePath("/schedule");
  revalidatePath(`/clients/${s.clientId}`);
  revalidatePath("/dashboard");
}

/* ---------- Staff ---------- */

export async function saveStaff(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireAdmin();
  const id = str(fd.get("id"));
  const email = str(fd.get("email"))?.toLowerCase();
  const data = {
    name: str(fd.get("name")) ?? "",
    phone: str(fd.get("phone")),
    role: String(fd.get("role") || "TRAINER"),
    payType: String(fd.get("payType") || "HOURLY"),
    payRateCents: toCents(fd.get("payRate")),
    commissionPct: parseFloat(String(fd.get("commissionPct") || "0")) || 0,
    active: fd.get("active") !== "off",
  };
  if (!data.name || !email) return { error: "Name and email are required." };
  if (data.role === "OWNER" && u.role !== "OWNER") return { error: "Only the owner can add another owner." };
  const clash = await db.user.findUnique({ where: { email } });
  if (clash && clash.id !== id) return { error: "That email is already used by another account." };
  const password = String(fd.get("password") ?? "");
  if (!id && password.length < 8) return { error: "Set a temporary password of at least 8 characters." };
  const passwordHash = password ? await bcrypt.hash(password, 10) : undefined;

  if (id) {
    if (id === u.id && (data.role !== u.role || !data.active)) return { error: "You can't change your own role or deactivate yourself." };
    await db.user.updateMany({ where: { id, orgId: u.orgId }, data: { ...data, email, ...(passwordHash && { passwordHash }) } });
  } else {
    await db.user.create({ data: { ...data, email, passwordHash: passwordHash!, orgId: u.orgId } });
  }
  revalidatePath("/staff");
  return { ok: id ? "Staff member updated." : "Staff member added. Share their email and temporary password with them." };
}

export async function logHours(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser();
  // Staff can log their own hours; admins can log for anyone.
  const userId = ["OWNER", "MANAGER"].includes(u.role) ? String(fd.get("userId") || u.id) : u.id;
  await assertTrainer(u.orgId, userId);
  const hours = parseFloat(String(fd.get("hours") || "0"));
  if (!(hours > 0 && hours <= 24)) return { error: "Hours must be between 0 and 24." };
  await db.timeEntry.create({
    data: { orgId: u.orgId, userId, hours, date: new Date(String(fd.get("date")) + "T12:00:00"), note: str(fd.get("note")) },
  });
  revalidatePath("/staff");
  return { ok: "Hours logged." };
}

/* ---------- Settings ---------- */

export async function saveSettings(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireAdmin();
  const name = str(fd.get("name"));
  if (!name) return { error: "Business name is required." };
  await db.organization.update({ where: { id: u.orgId }, data: { name, currency: String(fd.get("currency") || "USD") } });
  revalidatePath("/", "layout");
  return { ok: "Settings saved." };
}
