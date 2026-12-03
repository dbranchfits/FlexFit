import { createClient } from "@/app/actions";
import { ClientFields } from "@/components/client-fields";
import { ActionForm, Submit } from "@/components/form";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata = { title: "Add client" };

export default async function NewClient() {
  const u = await requireUser();
  const trainers = await db.user.findMany({ where: { orgId: u.orgId, active: true }, orderBy: { name: "asc" } });
  return (
    <>
      <PageHeader title="Add client" />
      <ActionForm action={createClient} className="card max-w-3xl p-6">
        <ClientFields trainers={trainers} c={{ trainerId: u.role === "TRAINER" ? u.id : null }} />
        <div className="mt-6"><Submit>Save client</Submit></div>
      </ActionForm>
    </>
  );
}
