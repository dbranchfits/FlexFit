import Link from "next/link";
import { notFound } from "next/navigation";
import { cancelSale, checkIn, deleteClient, recordRenewal, updateClient } from "@/app/actions";
import { ClientFields } from "@/components/client-fields";
import { ActionForm, ConfirmButton, Submit } from "@/components/form";
import { Badge, ButtonLink, Empty, Initials } from "@/components/ui";
import { isAdmin, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { BILLING, fmtDate, fmtDateTime, money } from "@/lib/format";

export default async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser();
  const { id } = await params;
  const c = await db.client.findFirst({
    where: { id, orgId: u.orgId },
    include: {
      trainer: true,
      sales: { include: { product: true, soldBy: true }, orderBy: { startsAt: "desc" } },
      sessions: { include: { trainer: true }, orderBy: { startsAt: "desc" }, take: 15 },
      checkIns: { orderBy: { at: "desc" }, take: 10 },
      payments: { orderBy: { paidAt: "desc" } },
    },
  });
  if (!c) notFound();
  const trainers = await db.user.findMany({ where: { orgId: u.orgId, active: true }, orderBy: { name: "asc" } });
  const cur = u.org.currency;
  const lifetime = c.payments.reduce((a, p) => a + p.amountCents, 0);
  const credits = c.sales.filter((s) => s.status === "ACTIVE" && s.sessionsTotal).reduce((a, s) => a + (s.sessionsTotal! - s.sessionsUsed), 0);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Initials name={`${c.firstName} ${c.lastName}`} />
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{c.firstName} {c.lastName}</h1>
            <div className="mt-1 flex items-center gap-2 text-sm text-slate-500"><Badge value={c.status} /> Client since {fmtDate(c.createdAt)}</div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <form action={checkIn}><input type="hidden" name="clientId" value={c.id} /><button className="btn-secondary">Check in</button></form>
          <ButtonLink href={`/schedule?client=${c.id}`} variant="secondary">Book session</ButtonLink>
          <ButtonLink href={`/sales/new?client=${c.id}`}>Sell</ButtonLink>
        </div>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="card p-4"><div className="label">Lifetime value</div><div className="text-xl font-semibold">{money(lifetime, cur)}</div></div>
        <div className="card p-4"><div className="label">Session credits left</div><div className="text-xl font-semibold">{credits}</div></div>
        <div className="card p-4"><div className="label">Last check-in</div><div className="text-xl font-semibold">{c.checkIns[0] ? fmtDateTime(c.checkIns[0].at) : "Never"}</div></div>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <section className="card">
            <div className="border-b border-slate-200 px-5 py-4"><h2 className="font-semibold">Memberships & packages</h2></div>
            {c.sales.length === 0 ? <Empty title="Nothing purchased yet"><Link href={`/sales/new?client=${c.id}`} className="text-brand-700">Make a sale</Link></Empty> : (
              <ul className="divide-y divide-slate-100">
                {c.sales.map((s) => (
                  <li key={s.id} className="px-5 py-4 text-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-medium">{s.product.name} <Badge value={s.status} /></div>
                        <div className="mt-1 text-slate-500">
                          {money(s.priceCents, cur)} {BILLING[s.billing].toLowerCase()} · started {fmtDate(s.startsAt)}
                          {s.expiresAt && ` · expires ${fmtDate(s.expiresAt)}`}
                          {s.nextBillingAt && s.status === "ACTIVE" && ` · next bill ${fmtDate(s.nextBillingAt)}`}
                        </div>
                        {s.sessionsTotal && (
                          <div className="mt-2 flex items-center gap-2">
                            <div className="h-2 w-40 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-brand-500" style={{ width: `${(s.sessionsUsed / s.sessionsTotal) * 100}%` }} /></div>
                            <span className="text-xs text-slate-500">{s.sessionsUsed} of {s.sessionsTotal} used</span>
                          </div>
                        )}
                      </div>
                      {s.status === "ACTIVE" && (
                        <div className="flex shrink-0 gap-2">
                          {s.billing !== "ONE_TIME" && <form action={recordRenewal}><input type="hidden" name="saleId" value={s.id} /><button className="btn-secondary btn-sm">Record payment</button></form>}
                          <form action={cancelSale}><input type="hidden" name="saleId" value={s.id} /><button className="btn-ghost btn-sm text-rose-600">Cancel</button></form>
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card">
            <div className="border-b border-slate-200 px-5 py-4"><h2 className="font-semibold">Training sessions</h2></div>
            {c.sessions.length === 0 ? <Empty title="No sessions yet" /> : (
              <table className="table"><tbody>
                {c.sessions.map((s) => (
                  <tr key={s.id}><td>{fmtDateTime(s.startsAt)}</td><td className="text-slate-500">{s.trainer?.name ?? "—"}</td><td className="text-right"><Badge value={s.status} /></td></tr>
                ))}
              </tbody></table>
            )}
          </section>

          <section className="card">
            <div className="border-b border-slate-200 px-5 py-4"><h2 className="font-semibold">Payments</h2></div>
            {c.payments.length === 0 ? <Empty title="No payments yet" /> : (
              <table className="table"><tbody>
                {c.payments.map((p) => (
                  <tr key={p.id}><td>{fmtDate(p.paidAt)}</td><td className="text-slate-500">{p.method.toLowerCase()}</td><td className="text-right tabular-nums">{money(p.amountCents, cur)}</td></tr>
                ))}
              </tbody></table>
            )}
          </section>
        </div>

        <div className="lg:col-span-2">
          <ActionForm action={updateClient} className="card p-5">
            <h2 className="mb-4 font-semibold">Profile</h2>
            <input type="hidden" name="id" value={c.id} />
            <ClientFields c={c} trainers={trainers} />
            <div className="mt-5"><Submit>Save changes</Submit></div>
          </ActionForm>
          {isAdmin(u.role) && (
            <form action={deleteClient} className="mt-4 text-right">
              <input type="hidden" name="id" value={c.id} />
              <ConfirmButton message="Delete this client and all their sales, sessions and payments? This can't be undone." className="text-xs text-slate-400 hover:text-rose-600">Delete client and their history</ConfirmButton>
            </form>
          )}
        </div>
      </div>
    </>
  );
}
