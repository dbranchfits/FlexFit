import { db } from "./db";

export type PayrollLine = {
  userId: string; name: string; role: string; payType: string;
  hours: number; sessions: number; salesCents: number;
  baseCents: number; commissionCents: number; totalCents: number;
};

/**
 * Payroll for a date range [from, to):
 *  HOURLY      -> logged hours x hourly rate
 *  PER_SESSION -> completed (or no-show) sessions they trained x per-session rate
 *  SALARY      -> yearly salary prorated by days in the period
 *  + commission % on payments collected for sales they made in the period.
 */
export async function computePayroll(orgId: string, from: Date, to: Date): Promise<PayrollLine[]> {
  const staff = await db.user.findMany({ where: { orgId }, orderBy: { name: "asc" } });
  const [time, sessions, payments] = await Promise.all([
    db.timeEntry.findMany({ where: { orgId, date: { gte: from, lt: to } } }),
    db.trainingSession.findMany({ where: { orgId, startsAt: { gte: from, lt: to }, status: { in: ["COMPLETED", "NO_SHOW"] } } }),
    db.payment.findMany({ where: { orgId, paidAt: { gte: from, lt: to } }, include: { sale: true } }),
  ]);
  const days = (to.getTime() - from.getTime()) / 86400000;

  return staff
    .map((u) => {
      const hours = time.filter((t) => t.userId === u.id).reduce((a, t) => a + t.hours, 0);
      const sess = sessions.filter((s) => s.trainerId === u.id).length;
      const salesCents = payments.filter((p) => p.sale?.soldById === u.id).reduce((a, p) => a + p.amountCents, 0);
      let baseCents = 0;
      if (u.payType === "HOURLY") baseCents = Math.round(hours * u.payRateCents);
      if (u.payType === "PER_SESSION") baseCents = sess * u.payRateCents;
      if (u.payType === "SALARY") baseCents = Math.round((u.payRateCents * days) / 365);
      const commissionCents = Math.round((salesCents * u.commissionPct) / 100);
      return {
        userId: u.id, name: u.name, role: u.role, payType: u.payType,
        hours, sessions: sess, salesCents, baseCents, commissionCents, totalCents: baseCents + commissionCents,
      };
    })
    .filter((l) => l.totalCents > 0 || l.hours > 0 || l.sessions > 0);
}
