import Link from "next/link";
import { Badge, ButtonLink, Empty, Initials, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { fmtDate } from "@/lib/format";

export const metadata = { title: "Clients" };

export default async function Clients({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const u = await requireUser();
  const { q = "", status = "" } = await searchParams;
  const clients = await db.client.findMany({
    where: {
      orgId: u.orgId,
      ...(status && { status }),
      ...(q && { OR: [{ firstName: { contains: q, mode: "insensitive" as const } }, { lastName: { contains: q, mode: "insensitive" as const } }, { email: { contains: q, mode: "insensitive" as const } }, { phone: { contains: q, mode: "insensitive" as const } }] }),
    },
    include: {
      trainer: true,
      sales: { where: { status: "ACTIVE" }, include: { product: true } },
      checkIns: { orderBy: { at: "desc" }, take: 1 },
    },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  });

  const tabs = [["", "All"], ["ACTIVE", "Active"], ["LEAD", "Leads"], ["INACTIVE", "Inactive"]];
  return (
    <>
      <PageHeader title="Clients" subtitle={`${clients.length} ${status ? status.toLowerCase() : ""} clients`} actions={<ButtonLink href="/clients/new">Add client</ButtonLink>} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex rounded-lg border border-slate-200 bg-white p-1">
          {tabs.map(([v, l]) => (
            <Link key={v} href={`/clients?status=${v}&q=${encodeURIComponent(q)}`} className={`rounded-md px-3 py-1.5 text-sm ${status === v ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}>{l}</Link>
          ))}
        </div>
        <form className="flex-1"><input type="hidden" name="status" value={status} />
          <input name="q" defaultValue={q} placeholder="Search name, email or phone…" className="input max-w-sm" />
        </form>
      </div>
      <div className="card overflow-x-auto">
        {clients.length === 0 ? <Empty title="No clients found">Add your first client to get started.</Empty> : (
          <table className="table">
            <thead><tr><th>Client</th><th>Status</th><th>Plan</th><th>Trainer</th><th>Last visit</th></tr></thead>
            <tbody>
              {clients.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td><Link href={`/clients/${c.id}`} className="flex items-center gap-3"><Initials name={`${c.firstName} ${c.lastName}`} />
                    <div><div className="font-medium">{c.firstName} {c.lastName}</div><div className="text-xs text-slate-500">{c.email ?? c.phone ?? ""}</div></div></Link></td>
                  <td><Badge value={c.status} /></td>
                  <td className="text-slate-600">{c.sales.map((s) => s.product.name).join(", ") || "—"}</td>
                  <td className="text-slate-600">{c.trainer?.name ?? "—"}</td>
                  <td className="text-slate-600">{fmtDate(c.checkIns[0]?.at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
