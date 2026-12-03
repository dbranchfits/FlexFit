import { PageHeader, Stat } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { PAY_TYPES, PRODUCT_TYPES, ROLES, isoDay, money } from "@/lib/format";
import { computePayroll } from "@/lib/payroll";

export const metadata = { title: "Revenue & payroll" };

export default async function Reports({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  const u = await requireAdmin();
  const sp = await searchParams;
  const now = new Date();
  // Default pay period: the last 14 days including today.
  const defTo = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const defFrom = new Date(defTo.getTime() - 14 * 86400000);
  const from = sp.from ? new Date(sp.from + "T00:00:00") : defFrom;
  const toInclusive = sp.to ? new Date(sp.to + "T00:00:00") : new Date(defTo.getTime() - 86400000);
  const to = new Date(toInclusive.getTime() + 86400000);
  const cur = u.org.currency;

  const sixAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const [monthly, periodPayments, payroll, activeRecurring] = await Promise.all([
    db.payment.findMany({ where: { orgId: u.orgId, paidAt: { gte: sixAgo } }, select: { paidAt: true, amountCents: true } }),
    db.payment.findMany({ where: { orgId: u.orgId, paidAt: { gte: from, lt: to } }, include: { sale: { include: { product: true } } } }),
    computePayroll(u.orgId, from, to),
    db.sale.findMany({ where: { orgId: u.orgId, status: "ACTIVE", billing: { in: ["MONTHLY", "ANNUAL"] } } }),
  ]);

  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
    const total = monthly.filter((p) => p.paidAt.getFullYear() === d.getFullYear() && p.paidAt.getMonth() === d.getMonth()).reduce((a, p) => a + p.amountCents, 0);
    return { label: d.toLocaleDateString("en-US", { month: "short" }), total };
  });
  const max = Math.max(1, ...months.map((m) => m.total));
  const revenue = periodPayments.reduce((a, p) => a + p.amountCents, 0);
  const byType = Object.keys(PRODUCT_TYPES).map((t) => ({ t, total: periodPayments.filter((p) => p.sale?.product.type === t).reduce((a, p) => a + p.amountCents, 0) })).filter((x) => x.total > 0);
  const payrollTotal = payroll.reduce((a, l) => a + l.totalCents, 0);
  const mrr = activeRecurring.reduce((a, s) => a + (s.billing === "ANNUAL" ? Math.round(s.priceCents / 12) : s.priceCents), 0);

  return (
    <>
      <PageHeader title="Revenue & payroll" subtitle="Collected payments and what you owe your team for the selected period." actions={
        <form className="flex flex-wrap items-end gap-2">
          <label><span className="label">From</span><input type="date" name="from" defaultValue={isoDay(from)} className="input" /></label>
          <label><span className="label">To</span><input type="date" name="to" defaultValue={isoDay(toInclusive)} className="input" /></label>
          <button className="btn-secondary">Update</button>
        </form>} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Revenue in period" value={money(revenue, cur)} hint={`${periodPayments.length} payments`} />
        <Stat label="Payroll in period" value={money(payrollTotal, cur)} />
        <Stat label="Net after payroll" value={money(revenue - payrollTotal, cur)} />
        <Stat label="Recurring revenue" value={`${money(mrr, cur)}/mo`} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="card p-5 lg:col-span-2">
          <h2 className="font-semibold">Revenue by month</h2>
          <div className="mt-6 flex h-48 items-end gap-3">
            {months.map((m) => (
              <div key={m.label} className="flex flex-1 flex-col items-center gap-2">
                <div className="text-xs tabular-nums text-slate-500">{money(m.total, cur)}</div>
                <div className="w-full rounded-t-md bg-brand-500" style={{ height: `${Math.max(2, (m.total / max) * 140)}px` }} />
                <div className="text-xs text-slate-600">{m.label}</div>
              </div>
            ))}
          </div>
        </section>
        <section className="card p-5">
          <h2 className="font-semibold">Revenue by product type</h2>
          <ul className="mt-4 space-y-3">
            {byType.length === 0 && <li className="text-sm text-slate-500">No payments in this period.</li>}
            {byType.map((x) => (
              <li key={x.t}>
                <div className="flex justify-between text-sm"><span>{PRODUCT_TYPES[x.t]}</span><span className="tabular-nums">{money(x.total, cur)}</span></div>
                <div className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand-500" style={{ width: `${(x.total / Math.max(1, revenue)) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="card mt-6 overflow-x-auto">
        <div className="border-b border-slate-200 px-5 py-4"><h2 className="font-semibold">Payroll</h2>
          <p className="text-xs text-slate-500">Hourly staff are paid from logged hours, per-session trainers from completed and no-show sessions, salaries prorated by day. Commission is on payments collected for sales they made.</p></div>
        <table className="table">
          <thead><tr><th>Staff</th><th>Pay type</th><th className="text-right">Hours</th><th className="text-right">Sessions</th><th className="text-right">Base pay</th><th className="text-right">Commission</th><th className="text-right">Total</th></tr></thead>
          <tbody>
            {payroll.length === 0 && <tr><td colSpan={7} className="text-center text-slate-500">No payroll in this period.</td></tr>}
            {payroll.map((l) => (
              <tr key={l.userId}>
                <td><div className="font-medium">{l.name}</div><div className="text-xs text-slate-500">{ROLES[l.role]}</div></td>
                <td className="text-slate-600">{PAY_TYPES[l.payType]}</td>
                <td className="text-right tabular-nums">{l.hours || "—"}</td>
                <td className="text-right tabular-nums">{l.sessions || "—"}</td>
                <td className="text-right tabular-nums">{money(l.baseCents, cur)}</td>
                <td className="text-right tabular-nums">{money(l.commissionCents, cur)}<div className="text-xs text-slate-500">on {money(l.salesCents, cur)}</div></td>
                <td className="text-right font-semibold tabular-nums">{money(l.totalCents, cur)}</td>
              </tr>
            ))}
            {payroll.length > 0 && <tr className="bg-slate-50"><td colSpan={6} className="font-semibold">Total</td><td className="text-right font-semibold tabular-nums">{money(payrollTotal, cur)}</td></tr>}
          </tbody>
        </table>
      </section>
    </>
  );
}
