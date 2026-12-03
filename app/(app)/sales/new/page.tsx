import { createSale } from "@/app/actions";
import { ActionForm, Submit } from "@/components/form";
import { Field, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { BILLING, isoDay, money } from "@/lib/format";

export const metadata = { title: "New sale" };

export default async function NewSale({ searchParams }: { searchParams: Promise<{ client?: string }> }) {
  const u = await requireUser();
  const { client } = await searchParams;
  const [clients, products, staff] = await Promise.all([
    db.client.findMany({ where: { orgId: u.orgId, OR: [{ status: { not: "INACTIVE" } }, ...(client ? [{ id: client }] : [])] }, orderBy: [{ lastName: "asc" }] }),
    db.product.findMany({ where: { orgId: u.orgId, active: true }, orderBy: [{ type: "asc" }, { priceCents: "asc" }] }),
    db.user.findMany({ where: { orgId: u.orgId, active: true }, orderBy: { name: "asc" } }),
  ]);
  return (
    <>
      <PageHeader title="New sale" subtitle="Record a sale and its first payment. Card processing isn't connected yet, so take payment at your terminal." />
      <ActionForm action={createSale} className="card max-w-2xl p-6">
        {client && <input type="hidden" name="returnTo" value="client" />}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Client" className="sm:col-span-2">
            <select name="clientId" defaultValue={client ?? ""} required className="input">
              <option value="" disabled>Choose a client…</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.firstName} {c.lastName}{c.status === "LEAD" ? " (lead)" : ""}</option>)}
            </select>
          </Field>
          <Field label="Product" className="sm:col-span-2">
            <select name="productId" required defaultValue="" className="input">
              <option value="" disabled>Choose a product…</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.name} · {money(p.priceCents, u.org.currency)} {BILLING[p.billing].toLowerCase()}</option>)}
            </select>
          </Field>
          <Field label="Price override ($)"><input name="price" type="number" step="0.01" min="0" className="input" placeholder="Leave blank for list price" /></Field>
          <Field label="Start date"><input name="startsAt" type="date" defaultValue={isoDay(new Date())} className="input" /></Field>
          <Field label="Payment method">
            <select name="method" className="input"><option value="CARD">Card</option><option value="CASH">Cash</option><option value="BANK">Bank transfer</option><option value="OTHER">Other</option></select>
          </Field>
          <Field label="Sold by (commission)">
            <select name="soldById" defaultValue={u.id} className="input">{staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
          </Field>
        </div>
        <div className="mt-6"><Submit>Complete sale</Submit></div>
      </ActionForm>
    </>
  );
}
