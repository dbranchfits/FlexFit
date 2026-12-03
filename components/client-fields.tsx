import { Field } from "@/components/ui";

type C = { firstName?: string; lastName?: string; email?: string | null; phone?: string | null; status?: string; source?: string | null; goals?: string | null; notes?: string | null; trainerId?: string | null };

export function ClientFields({ c = {}, trainers }: { c?: C; trainers: { id: string; name: string }[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="First name"><input name="firstName" defaultValue={c.firstName} required className="input" /></Field>
      <Field label="Last name"><input name="lastName" defaultValue={c.lastName} required className="input" /></Field>
      <Field label="Email"><input name="email" type="email" defaultValue={c.email ?? ""} className="input" /></Field>
      <Field label="Phone"><input name="phone" defaultValue={c.phone ?? ""} className="input" /></Field>
      <Field label="Status">
        <select name="status" defaultValue={c.status ?? "ACTIVE"} className="input">
          <option value="LEAD">Lead</option><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option>
        </select>
      </Field>
      <Field label="Assigned trainer">
        <select name="trainerId" defaultValue={c.trainerId ?? ""} className="input">
          <option value="">None</option>{trainers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </Field>
      <Field label="Lead source" className="sm:col-span-2"><input name="source" defaultValue={c.source ?? ""} className="input" placeholder="Instagram, referral, walk-in…" /></Field>
      <Field label="Goals" className="sm:col-span-2"><textarea name="goals" defaultValue={c.goals ?? ""} rows={2} className="input" /></Field>
      <Field label="Notes (injuries, preferences…)" className="sm:col-span-2"><textarea name="notes" defaultValue={c.notes ?? ""} rows={3} className="input" /></Field>
    </div>
  );
}
