import { saveSettings } from "@/app/actions";
import { ActionForm, Submit } from "@/components/form";
import { Field, PageHeader } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Settings" };

export default async function Settings() {
  const u = await requireAdmin();
  return (
    <>
      <PageHeader title="Settings" />
      <ActionForm action={saveSettings} className="card max-w-xl p-6">
        <div className="space-y-4">
          <Field label="Business name"><input name="name" defaultValue={u.org.name} required className="input" /></Field>
          <Field label="Currency"><select name="currency" defaultValue={u.org.currency} className="input">{["USD", "CAD", "GBP", "EUR", "AUD"].map((c) => <option key={c}>{c}</option>)}</select></Field>
        </div>
        <div className="mt-6"><Submit>Save settings</Submit></div>
      </ActionForm>
      <div className="card mt-6 max-w-xl p-6">
        <h2 className="font-semibold">Online payments</h2>
        <p className="mt-1 text-sm text-slate-500">Card payments and automatic membership billing (Stripe) aren&apos;t connected yet. For now, record payments taken at your terminal.</p>
      </div>
    </>
  );
}
