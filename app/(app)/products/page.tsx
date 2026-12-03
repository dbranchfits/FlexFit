import { saveProduct, toggleProduct } from "@/app/actions";
import { ActionForm, Submit } from "@/components/form";
import { Badge, Field, PageHeader } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { BILLING, PRODUCT_TYPES, money } from "@/lib/format";

export const metadata = { title: "Products" };

type P = { id?: string; name?: string; type?: string; priceCents?: number; billing?: string; sessionCount?: number | null; durationDays?: number | null; description?: string | null };

function ProductFields({ p = {} }: { p?: P }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {p.id && <input type="hidden" name="id" value={p.id} />}
      <Field label="Name" className="sm:col-span-2"><input name="name" defaultValue={p.name} required className="input" /></Field>
      <Field label="Type">
        <select name="type" defaultValue={p.type ?? "MEMBERSHIP"} className="input">{Object.entries(PRODUCT_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      </Field>
      <Field label="Price ($)"><input name="price" type="number" step="0.01" min="0" defaultValue={p.priceCents != null ? p.priceCents / 100 : ""} required className="input" /></Field>
      <Field label="Billing (memberships)">
        <select name="billing" defaultValue={p.billing ?? "MONTHLY"} className="input"><option value="MONTHLY">Monthly</option><option value="ANNUAL">Annual</option><option value="ONE_TIME">One-time</option></select>
      </Field>
      <Field label="Sessions included"><input name="sessionCount" type="number" min="1" defaultValue={p.sessionCount ?? ""} className="input" placeholder="For packs" /></Field>
      <Field label="Valid for (days)"><input name="durationDays" type="number" min="1" defaultValue={p.durationDays ?? ""} className="input" placeholder="Blank = no expiry" /></Field>
      <Field label="Description"><input name="description" defaultValue={p.description ?? ""} className="input" /></Field>
    </div>
  );
}

export default async function Products() {
  const u = await requireAdmin();
  const products = await db.product.findMany({ where: { orgId: u.orgId }, include: { _count: { select: { sales: true } } }, orderBy: [{ active: "desc" }, { type: "asc" }, { priceCents: "asc" }] });
  return (
    <>
      <PageHeader title="Products" subtitle="Memberships, session packs, packages and drop-ins you sell." />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          {products.map((p) => (
            <details key={p.id} className={`card group ${p.active ? "" : "opacity-60"}`}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5">
                <div>
                  <div className="font-medium">{p.name} {!p.active && <Badge value="INACTIVE" label="Archived" />}</div>
                  <div className="mt-1 text-sm text-slate-500">
                    {PRODUCT_TYPES[p.type]}{p.sessionCount ? ` · ${p.sessionCount} sessions` : ""}{p.durationDays ? ` · valid ${p.durationDays} days` : ""} · {p._count.sales} sold
                  </div>
                </div>
                <div className="text-right"><div className="font-semibold tabular-nums">{money(p.priceCents, u.org.currency)}</div><div className="text-xs text-slate-500">{BILLING[p.billing]}</div></div>
              </summary>
              <div className="border-t border-slate-100 p-5">
                <ActionForm action={saveProduct}><ProductFields p={p} /><div className="mt-4 flex gap-2"><Submit>Save</Submit></div></ActionForm>
                <form action={toggleProduct} className="mt-2"><input type="hidden" name="id" value={p.id} /><button className="btn-ghost btn-sm">{p.active ? "Archive (stop selling)" : "Restore"}</button></form>
              </div>
            </details>
          ))}
        </div>
        <ActionForm action={saveProduct} resetOnOk className="card h-fit p-5">
          <h2 className="mb-4 font-semibold">New product</h2>
          <ProductFields />
          <div className="mt-4"><Submit>Add product</Submit></div>
        </ActionForm>
      </div>
    </>
  );
}
