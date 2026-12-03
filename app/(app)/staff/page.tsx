import { logHours, saveStaff } from "@/app/actions";
import { ActionForm, Submit } from "@/components/form";
import { Badge, Field, Initials, PageHeader } from "@/components/ui";
import { isAdmin, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PAY_TYPES, ROLES, fmtDate, isoDay, money } from "@/lib/format";

export const metadata = { title: "Staff & hours" };

type S = { id?: string; name?: string; email?: string; phone?: string | null; role?: string; payType?: string; payRateCents?: number; commissionPct?: number; active?: boolean };

function StaffFields({ s = {}, canOwner }: { s?: S; canOwner: boolean }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {s.id && <input type="hidden" name="id" value={s.id} />}
      <Field label="Name"><input name="name" defaultValue={s.name} required className="input" /></Field>
      <Field label="Email (login)"><input name="email" type="email" defaultValue={s.email} required className="input" /></Field>
      <Field label="Phone"><input name="phone" defaultValue={s.phone ?? ""} className="input" /></Field>
      <Field label="Role"><select name="role" defaultValue={s.role ?? "TRAINER"} className="input">{Object.entries(ROLES).filter(([k]) => canOwner || k !== "OWNER").map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
      <Field label="Pay type"><select name="payType" defaultValue={s.payType ?? "HOURLY"} className="input">{Object.entries(PAY_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
      <Field label="Pay rate ($)"><input name="payRate" type="number" step="0.01" min="0" defaultValue={s.payRateCents != null ? s.payRateCents / 100 : ""} className="input" placeholder="Per hour / session / year" /></Field>
      <Field label="Commission on sales (%)"><input name="commissionPct" type="number" step="0.1" min="0" max="100" defaultValue={s.commissionPct ?? 0} className="input" /></Field>
      <Field label={s.id ? "New password (optional)" : "Temporary password"}><input name="password" type="password" minLength={8} required={!s.id} className="input" autoComplete="new-password" /></Field>
      {s.id && <Field label="Status"><select name="active" defaultValue={s.active === false ? "off" : "on"} className="input"><option value="on">Active</option><option value="off">Deactivated (no login)</option></select></Field>}
    </div>
  );
}

export default async function Staff() {
  const u = await requireUser();
  const admin = isAdmin(u.role);
  const since = new Date(Date.now() - 14 * 86400000);
  const [staff, hours] = await Promise.all([
    db.user.findMany({ where: { orgId: u.orgId, ...(admin ? {} : { id: u.id }) }, include: { _count: { select: { clients: true } } }, orderBy: [{ active: "desc" }, { name: "asc" }] }),
    db.timeEntry.findMany({ where: { orgId: u.orgId, date: { gte: since }, ...(admin ? {} : { userId: u.id }) }, include: { user: true }, orderBy: { date: "desc" } }),
  ]);
  const cur = u.org.currency;
  const rate = (s: (typeof staff)[number]) =>
    s.payType === "NONE" ? "—" : `${money(s.payRateCents, cur)}${s.payType === "HOURLY" ? "/hr" : s.payType === "PER_SESSION" ? "/session" : "/yr"}${s.commissionPct ? ` + ${s.commissionPct}%` : ""}`;

  return (
    <>
      <PageHeader title={admin ? "Staff & hours" : "My hours"} subtitle={admin ? "Your team, their roles and how they're paid." : undefined} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          {admin && staff.map((s) => (
            <details key={s.id} className={`card ${s.active ? "" : "opacity-60"}`}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4">
                <div className="flex items-center gap-3"><Initials name={s.name} />
                  <div><div className="font-medium">{s.name} {!s.active && <Badge value="INACTIVE" />}</div><div className="text-xs text-slate-500">{ROLES[s.role]} · {s._count.clients} clients · {s.email}</div></div></div>
                <div className="text-right text-sm"><div className="tabular-nums">{rate(s)}</div><div className="text-xs text-slate-500">{PAY_TYPES[s.payType]}</div></div>
              </summary>
              <div className="border-t border-slate-100 p-4"><ActionForm action={saveStaff}><StaffFields s={s} canOwner={u.role === "OWNER"} /><div className="mt-4"><Submit>Save</Submit></div></ActionForm></div>
            </details>
          ))}
          <section className="card">
            <div className="border-b border-slate-200 px-5 py-4"><h2 className="font-semibold">Hours logged (last 14 days)</h2></div>
            {hours.length === 0 ? <div className="px-5 py-6 text-sm text-slate-500">No hours logged.</div> : (
              <table className="table"><tbody>
                {hours.map((h) => <tr key={h.id}><td>{fmtDate(h.date)}</td><td>{h.user.name}</td><td className="text-slate-500">{h.note}</td><td className="text-right tabular-nums">{h.hours} h</td></tr>)}
              </tbody></table>
            )}
          </section>
        </div>
        <div className="space-y-6">
          <ActionForm action={logHours} resetOnOk className="card p-5">
            <h2 className="mb-4 font-semibold">Log hours</h2>
            <div className="space-y-3">
              {admin && <Field label="Staff member"><select name="userId" defaultValue={u.id} className="input">{staff.filter((s) => s.active).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>}
              <Field label="Date"><input name="date" type="date" defaultValue={isoDay(new Date())} className="input" /></Field>
              <Field label="Hours"><input name="hours" type="number" step="0.25" min="0.25" max="24" required className="input" /></Field>
              <Field label="Note"><input name="note" className="input" placeholder="Front desk, open shift…" /></Field>
              <Submit className="btn-primary w-full">Log hours</Submit>
            </div>
          </ActionForm>
          {admin && (
            <ActionForm action={saveStaff} resetOnOk className="card p-5">
              <h2 className="mb-4 font-semibold">Add staff member</h2>
              <StaffFields canOwner={u.role === "OWNER"} />
              <div className="mt-4"><Submit>Add staff</Submit></div>
            </ActionForm>
          )}
        </div>
      </div>
    </>
  );
}
