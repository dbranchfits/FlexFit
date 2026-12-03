import Link from "next/link";
import { recordRenewal } from "@/app/actions";
import { Badge, ButtonLink, Empty, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PRODUCT_TYPES, fmtDate, money } from "@/lib/format";

export const metadata = { title: "Sales" };

export default async function Sales() {
  const u = await requireUser();
  const now = new Date();
  const [sales, due] = await Promise.all([
    db.sale.findMany({ where: { orgId: u.orgId }, include: { client: true, product: true, soldBy: true }, orderBy: { startsAt: "desc" }, take: 100 }),
    db.sale.findMany({ where: { orgId: u.orgId, status: "ACTIVE", nextBillingAt: { lte: now } }, include: { client: true, product: true }, orderBy: { nextBillingAt: "asc" } }),
  ]);
  const cur = u.org.currency;
  return (
    <>
      <PageHeader title="Sales" subtitle="Every membership, pack and drop-in sold." actions={<ButtonLink href="/sales/new">New sale</ButtonLink>} />
      {due.length > 0 && (
        <section className="card mb-6 border-amber-200">
          <div className="border-b border-amber-100 bg-amber-50 px-5 py-3 text-sm font-medium text-amber-800">{due.length} membership payment{due.length > 1 ? "s" : ""} due</div>
          <ul className="divide-y divide-slate-100">
            {due.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                <div><Link href={`/clients/${s.clientId}`} className="font-medium hover:underline">{s.client.firstName} {s.client.lastName}</Link> · {s.product.name} <span className="text-slate-500">due {fmtDate(s.nextBillingAt)}</span></div>
                <form action={recordRenewal} className="flex items-center gap-2"><input type="hidden" name="saleId" value={s.id} />
                  <span className="tabular-nums">{money(s.priceCents, cur)}</span><button className="btn-secondary btn-sm">Record payment</button></form>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="card overflow-x-auto">
        {sales.length === 0 ? <Empty title="No sales yet" /> : (
          <table className="table">
            <thead><tr><th>Date</th><th>Client</th><th>Product</th><th>Sold by</th><th>Status</th><th className="text-right">Price</th></tr></thead>
            <tbody>
              {sales.map((s) => (
                <tr key={s.id}>
                  <td className="whitespace-nowrap text-slate-600">{fmtDate(s.startsAt)}</td>
                  <td><Link href={`/clients/${s.clientId}`} className="font-medium hover:underline">{s.client.firstName} {s.client.lastName}</Link></td>
                  <td>{s.product.name}<div className="text-xs text-slate-500">{PRODUCT_TYPES[s.product.type]}</div></td>
                  <td className="text-slate-600">{s.soldBy?.name ?? "—"}</td>
                  <td><Badge value={s.status} /></td>
                  <td className="text-right tabular-nums">{money(s.priceCents, cur)}{s.billing !== "ONE_TIME" && <span className="text-xs text-slate-500">/{s.billing === "MONTHLY" ? "mo" : "yr"}</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
