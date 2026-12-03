import Link from "next/link";
import { Badge, PageHeader, Stat, Empty, ButtonLink } from "@/components/ui";
import { requireUser, isAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { fmtDate, fmtDateTime, money } from "@/lib/format";

export const metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const u = await requireUser();
  const orgId = u.orgId;
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const weekEnd = new Date(now.getTime() + 7 * 86400000);
  const in14 = new Date(now.getTime() + 14 * 86400000);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const trainerOnly = u.role === "TRAINER" ? { trainerId: u.id } : {};

  const [activeClients, leads, monthPayments, recurring, upcoming, renewals, checkInsToday, lowPacks] = await Promise.all([
    db.client.count({ where: { orgId, status: "ACTIVE" } }),
    db.client.count({ where: { orgId, status: "LEAD" } }),
    db.payment.aggregate({ where: { orgId, paidAt: { gte: monthStart } }, _sum: { amountCents: true } }),
    db.sale.findMany({ where: { orgId, status: "ACTIVE", billing: { in: ["MONTHLY", "ANNUAL"] } } }),
    db.trainingSession.findMany({
      where: { orgId, status: "SCHEDULED", startsAt: { gte: now, lt: weekEnd }, ...trainerOnly },
      include: { client: true, trainer: true }, orderBy: { startsAt: "asc" }, take: 8,
    }),
    db.sale.findMany({
      where: { orgId, status: "ACTIVE", nextBillingAt: { lte: in14 } },
      include: { client: true, product: true }, orderBy: { nextBillingAt: "asc" }, take: 6,
    }),
    db.checkIn.count({ where: { orgId, at: { gte: today } } }),
    db.sale.findMany({ where: { orgId, status: "ACTIVE", sessionsTotal: { not: null } }, include: { client: true, product: true } }),
  ]);
  const mrr = recurring.reduce((a, s) => a + (s.billing === "ANNUAL" ? Math.round(s.priceCents / 12) : s.priceCents), 0);
  const running = lowPacks.filter((s) => (s.sessionsTotal ?? 0) - s.sessionsUsed <= 2).slice(0, 6);
  const cur = u.org.currency;

  return (
    <>
      <PageHeader title={`Hi, ${u.name.split(" ")[0]}`} subtitle={now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
        actions={<><ButtonLink href="/clients/new" variant="secondary">Add client</ButtonLink><ButtonLink href="/sales/new">New sale</ButtonLink></>} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Active clients" value={String(activeClients)} hint={`${leads} open leads`} />
        {isAdmin(u.role) && <Stat label="Revenue this month" value={money(monthPayments._sum.amountCents ?? 0, cur)} />}
        {isAdmin(u.role) && <Stat label="Recurring revenue" value={`${money(mrr, cur)}/mo`} hint={`${recurring.length} active memberships`} />}
        <Stat label="Check-ins today" value={String(checkInsToday)} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <section className="card lg:col-span-3">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h2 className="font-semibold">Upcoming sessions</h2><Link href="/schedule" className="text-sm text-brand-700">View schedule</Link>
          </div>
          {upcoming.length === 0 ? <Empty title="Nothing booked this week" /> : (
            <ul className="divide-y divide-slate-100">
              {upcoming.map((s) => (
                <li key={s.id} className="flex items-center justify-between px-5 py-3 text-sm">
                  <div><Link href={`/clients/${s.clientId}`} className="font-medium hover:underline">{s.client.firstName} {s.client.lastName}</Link>
                    <div className="text-slate-500">with {s.trainer?.name ?? "unassigned"} · {s.durationMin} min</div></div>
                  <div className="text-right text-slate-600">{fmtDateTime(s.startsAt)}</div>
                </li>
              ))}
            </ul>
          )}
        </section>
        <div className="space-y-6 lg:col-span-2">
          <section className="card">
            <div className="border-b border-slate-200 px-5 py-4"><h2 className="font-semibold">Renewals due (next 14 days)</h2></div>
            {renewals.length === 0 ? <Empty title="No renewals due" /> : (
              <ul className="divide-y divide-slate-100">
                {renewals.map((s) => (
                  <li key={s.id} className="flex items-center justify-between px-5 py-3 text-sm">
                    <div><Link href={`/clients/${s.clientId}`} className="font-medium hover:underline">{s.client.firstName} {s.client.lastName}</Link><div className="text-slate-500">{s.product.name}</div></div>
                    <div className="text-right"><div className="tabular-nums">{money(s.priceCents, cur)}</div><div className={`text-xs ${s.nextBillingAt! < now ? "text-rose-600" : "text-slate-500"}`}>{fmtDate(s.nextBillingAt)}</div></div>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="card">
            <div className="border-b border-slate-200 px-5 py-4"><h2 className="font-semibold">Packs running low</h2></div>
            {running.length === 0 ? <Empty title="Everyone has sessions left" /> : (
              <ul className="divide-y divide-slate-100">
                {running.map((s) => (
                  <li key={s.id} className="flex items-center justify-between px-5 py-3 text-sm">
                    <Link href={`/clients/${s.clientId}`} className="font-medium hover:underline">{s.client.firstName} {s.client.lastName}</Link>
                    <Badge value={(s.sessionsTotal ?? 0) - s.sessionsUsed === 0 ? "CANCELLED" : "NO_SHOW"} label={`${(s.sessionsTotal ?? 0) - s.sessionsUsed} left`} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
