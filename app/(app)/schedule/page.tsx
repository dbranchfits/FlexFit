import Link from "next/link";
import { bookSession, setSessionStatus } from "@/app/actions";
import { ActionForm, Submit } from "@/components/form";
import { Badge, Empty, Field, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata = { title: "Schedule" };

const startOfWeek = (d: Date) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };

export default async function Schedule({ searchParams }: { searchParams: Promise<{ week?: string; client?: string; trainer?: string }> }) {
  const u = await requireUser();
  const sp = await searchParams;
  const offset = parseInt(sp.week ?? "0") || 0;
  const from = startOfWeek(new Date()); from.setDate(from.getDate() + offset * 7);
  const to = new Date(from); to.setDate(to.getDate() + 7);
  const trainerFilter = sp.trainer ?? (u.role === "TRAINER" ? u.id : "");

  const [sessions, clients, staff] = await Promise.all([
    db.trainingSession.findMany({
      where: { orgId: u.orgId, startsAt: { gte: from, lt: to }, ...(trainerFilter && { trainerId: trainerFilter }) },
      include: { client: true, trainer: true, sale: { include: { product: true } } }, orderBy: { startsAt: "asc" },
    }),
    db.client.findMany({ where: { orgId: u.orgId, OR: [{ status: { not: "INACTIVE" } }, ...(sp.client ? [{ id: sp.client }] : [])] }, orderBy: { lastName: "asc" } }),
    db.user.findMany({ where: { orgId: u.orgId, active: true, role: { in: ["OWNER", "MANAGER", "TRAINER"] } }, orderBy: { name: "asc" } }),
  ]);
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(from); d.setDate(d.getDate() + i); return d; });
  const q = (w: number) => `/schedule?week=${w}${trainerFilter ? `&trainer=${trainerFilter}` : ""}`;
  const label = `${from.toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${new Date(to.getTime() - 1).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;
  const defaultTime = new Date(); defaultTime.setHours(defaultTime.getHours() + 1, 0, 0, 0);
  const localIso = new Date(defaultTime.getTime() - defaultTime.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

  return (
    <>
      <PageHeader title="Schedule" subtitle={label} actions={
        <div className="flex items-center gap-2">
          <form className="flex items-center gap-2"><input type="hidden" name="week" value={offset} />
            <select name="trainer" defaultValue={trainerFilter} className="input w-44"><option value="">All trainers</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
            <button className="btn-secondary">Filter</button></form>
          <Link href={q(offset - 1)} className="btn-secondary">←</Link><Link href={q(0)} className="btn-secondary">This week</Link><Link href={q(offset + 1)} className="btn-secondary">→</Link>
        </div>} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {days.map((d) => {
            const list = sessions.filter((s) => s.startsAt.toDateString() === d.toDateString());
            const isToday = d.toDateString() === new Date().toDateString();
            return (
              <section key={d.toISOString()} className={`card ${isToday ? "ring-2 ring-brand-200" : ""}`}>
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-2.5">
                  <h2 className="text-sm font-semibold">{d.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}{isToday && <span className="ml-2 text-brand-600">Today</span>}</h2>
                  <span className="text-xs text-slate-500">{list.length} session{list.length === 1 ? "" : "s"}</span>
                </div>
                {list.length === 0 ? <div className="px-5 py-3 text-sm text-slate-400">No sessions</div> : (
                  <ul className="divide-y divide-slate-100">
                    {list.map((s) => (
                      <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm">
                        <div className="flex items-center gap-4">
                          <div className="w-16 font-medium tabular-nums">{s.startsAt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</div>
                          <div>
                            <Link href={`/clients/${s.clientId}`} className="font-medium hover:underline">{s.client.firstName} {s.client.lastName}</Link>
                            <div className="text-xs text-slate-500">{s.trainer?.name ?? "No trainer"} · {s.durationMin} min · {s.sale ? s.sale.product.name : "Unpaid"}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge value={s.status} />
                          {s.status === "SCHEDULED" ? (
                            <>
                              {[["COMPLETED", "Done"], ["NO_SHOW", "No-show"], ["CANCELLED", "Cancel"]].map(([v, l]) => (
                                <form key={v} action={setSessionStatus}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="status" value={v} /><button className="btn-secondary btn-sm">{l}</button></form>
                              ))}
                            </>
                          ) : (
                            <form action={setSessionStatus}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="status" value="SCHEDULED" /><button className="btn-ghost btn-sm">Undo</button></form>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
        <ActionForm action={bookSession} resetOnOk className="card h-fit p-5 lg:sticky lg:top-6">
          <h2 className="mb-4 font-semibold">Book a session</h2>
          {clients.length === 0 ? <Empty title="Add a client first" /> : (
            <div className="space-y-3">
              <Field label="Client"><select name="clientId" defaultValue={sp.client ?? ""} required className="input"><option value="" disabled>Choose…</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.firstName} {c.lastName}</option>)}</select></Field>
              <Field label="Trainer"><select name="trainerId" defaultValue={u.role === "TRAINER" ? u.id : ""} className="input"><option value="">Unassigned</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
              <Field label="Date & time"><input name="startsAt" type="datetime-local" defaultValue={localIso} required className="input" /></Field>
              <Field label="Length"><select name="durationMin" defaultValue="60" className="input"><option value="30">30 min</option><option value="45">45 min</option><option value="60">60 min</option><option value="90">90 min</option></select></Field>
              <Field label="Notes"><input name="notes" className="input" /></Field>
              <Submit className="btn-primary w-full">Book session</Submit>
            </div>
          )}
        </ActionForm>
      </div>
    </>
  );
}
