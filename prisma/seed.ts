// Demo data: one gym ("Iron Valley Fitness") with staff, products, clients, sales, sessions and hours.
// Login: owner@demo.gym / demo1234 (also coach.maya@demo.gym, trainer view).
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
const day = 86400000;

async function main() {
  await db.organization.deleteMany({ where: { users: { some: { email: "owner@demo.gym" } } } });
  const pw = await bcrypt.hash("demo1234", 10);
  const org = await db.organization.create({ data: { name: "Iron Valley Fitness" } });
  const o = { orgId: org.id };

  const mk = (name: string, email: string, role: string, payType: string, rate: number, commissionPct = 0) =>
    db.user.create({ data: { ...o, name, email, role, payType, payRateCents: rate, commissionPct, passwordHash: pw } });
  const owner = await mk("Jordan Reyes", "owner@demo.gym", "OWNER", "NONE", 0);
  const maya = await mk("Maya Chen", "coach.maya@demo.gym", "TRAINER", "PER_SESSION", 3500, 10);
  const andre = await mk("Andre Williams", "andre@demo.gym", "TRAINER", "PER_SESSION", 3000, 10);
  const priya = await mk("Priya Patel", "priya@demo.gym", "MANAGER", "SALARY", 4800000, 2);
  const sam = await mk("Sam Ortiz", "sam@demo.gym", "FRONT_DESK", "HOURLY", 1800, 3);
  const trainers = [maya, andre];
  const sellers = [maya, andre, priya, sam];

  const P = (name: string, type: string, price: number, extra: object = {}) => db.product.create({ data: { ...o, name, type, priceCents: price, ...extra } });
  const basic = await P("Basic Membership", "MEMBERSHIP", 4900, { billing: "MONTHLY", description: "Open gym access" });
  const prem = await P("Premium Membership", "MEMBERSHIP", 8900, { billing: "MONTHLY", description: "Open gym + classes" });
  const annual = await P("Annual Membership", "MEMBERSHIP", 49900, { billing: "ANNUAL" });
  const pt10 = await P("10 PT Sessions", "SESSION_PACK", 65000, { sessionCount: 10, durationDays: 120 });
  const pt5 = await P("5 PT Sessions", "SESSION_PACK", 35000, { sessionCount: 5, durationDays: 60 });
  const kick = await P("New Member Kickstart", "PACKAGE", 19900, { sessionCount: 3, durationDays: 30, description: "1 month membership + 3 PT sessions" });
  await P("Drop-in Day Pass", "DROP_IN", 2000, { durationDays: 1 });

  const first = ["Ava","Liam","Noah","Emma","Mia","Ethan","Zoe","Lucas","Chloe","Mason","Aria","Leo","Nora","Elijah","Ivy","Caleb","Layla","Owen","Maya","Isaac","Ruby","Jaxon","Stella","Miles","Hazel","Kai","Aurora","Ezra","Violet","Theo","Naomi","Gabe","Jade","Marcus","Tessa","Dante"];
  const last = ["Johnson","Garcia","Brown","Davis","Martinez","Lopez","Wilson","Anderson","Thomas","Moore","Jackson","Lee","Harris","Clark","Lewis","Walker","Young","King"];
  const goalsList = ["Lose 15 lbs before summer", "Build strength, first powerlifting meet", "Improve mobility after knee surgery", "Run a half marathon", "General fitness and energy", "Gain muscle"];
  const now = Date.now();

  for (let i = 0; i < 110; i++) {
    const r = rnd(); const status = r < 0.8 ? "ACTIVE" : r < 0.9 ? "LEAD" : "INACTIVE";
    const joined = new Date(now - Math.floor(rnd() * 180 + 5) * day);
    const trainer = rnd() < 0.4 ? pick(trainers) : null;
    const c = await db.client.create({ data: { ...o, firstName: first[i % first.length], lastName: pick(last), email: `${first[i % first.length].toLowerCase()}${i}@example.com`, phone: `(555) 01${String(i % 100).padStart(2, "0")}-${1000 + i}`, status, source: pick(["Instagram", "Referral", "Walk-in", "Google", "Facebook ad"]), goals: pick(goalsList), trainerId: trainer?.id, createdAt: joined } });
    if (status !== "ACTIVE") continue;

    // Membership with monthly payments since join date.
    const mem = pick([basic, basic, prem, prem, annual]);
    const seller = pick(sellers);
    const months = mem.billing === "ANNUAL" ? 1 : Math.max(1, Math.floor((now - joined.getTime()) / (30.4 * day)) + 1);
    const pays = Array.from({ length: months }, (_, m) => { const d = new Date(joined); d.setMonth(d.getMonth() + m * (mem.billing === "ANNUAL" ? 12 : 1)); return d; }).filter((d) => d.getTime() <= now);
    const next = new Date(pays[pays.length - 1]); next.setMonth(next.getMonth() + (mem.billing === "ANNUAL" ? 12 : 1));
    // A few memberships are behind by a cycle so "payment due" shows up.
    const behind = rnd() < 0.12 && pays.length > 1;
    if (behind) { pays.pop(); next.setMonth(next.getMonth() - 1); }
    await db.sale.create({ data: { ...o, clientId: c.id, productId: mem.id, soldById: seller.id, priceCents: mem.priceCents, billing: mem.billing, startsAt: joined, nextBillingAt: next,
      payments: { create: pays.map((paidAt) => ({ ...o, clientId: c.id, amountCents: mem.priceCents, paidAt, method: pick(["CARD", "CARD", "CARD", "CASH", "BANK"]) })) } } });

    // Check-ins
    const visits = Math.floor(rnd() * 12);
    for (let v = 0; v < visits; v++) await db.checkIn.create({ data: { ...o, clientId: c.id, at: new Date(now - Math.floor(rnd() * 30) * day - Math.floor(rnd() * 12) * 3600000) } });

    // PT clients get a pack + past and upcoming sessions.
    if (trainer) {
      const pack = pick([pt10, pt5, kick]);
      const bought = new Date(Math.max(joined.getTime(), now - Math.floor(rnd() * 50 + 10) * day));
      const sale = await db.sale.create({ data: { ...o, clientId: c.id, productId: pack.id, soldById: trainer.id, priceCents: pack.priceCents, startsAt: bought, expiresAt: new Date(bought.getTime() + pack.durationDays! * day), sessionsTotal: pack.sessionCount,
        payments: { create: { ...o, clientId: c.id, amountCents: pack.priceCents, paidAt: bought } } } });
      const total = pack.sessionCount!;
      const past = Math.min(total, Math.floor(rnd() * (total + 1)));
      let used = 0;
      for (let s = 0; s < past; s++) {
        const t = new Date(bought.getTime() + (s + 1) * 4 * day); if (t.getTime() > now - day) break;
        t.setHours(pick([6, 7, 9, 12, 17, 18]), 0, 0, 0);
        const st = rnd() < 0.9 ? "COMPLETED" : "NO_SHOW"; used++;
        await db.trainingSession.create({ data: { ...o, clientId: c.id, trainerId: trainer.id, saleId: sale.id, startsAt: t, status: st } });
      }
      await db.sale.update({ where: { id: sale.id }, data: { sessionsUsed: used } });
      for (let s = 0; s < Math.min(2, total - used); s++) {
        const t = new Date(now + (Math.floor(rnd() * 6) + 1 + s * 7) * day); t.setHours(pick([6, 7, 9, 12, 17, 18]), 0, 0, 0);
        await db.trainingSession.create({ data: { ...o, clientId: c.id, trainerId: trainer.id, saleId: sale.id, startsAt: t } });
      }
    }
  }

  // Drop-ins and front desk hours.
  const someone = await db.client.findFirst({ where: { ...o, status: "LEAD" } });
  for (let i = 0; i < 12 && someone; i++) {
    const d = new Date(now - Math.floor(rnd() * 150) * day);
    const dropIn = await db.product.findFirstOrThrow({ where: { ...o, type: "DROP_IN" } });
    await db.sale.create({ data: { ...o, clientId: someone.id, productId: dropIn.id, soldById: sam.id, priceCents: 2000, startsAt: d, expiresAt: new Date(d.getTime() + day), status: "EXPIRED", payments: { create: { ...o, clientId: someone.id, amountCents: 2000, paidAt: d, method: "CASH" } } } });
  }
  for (let i = 0; i < 30; i++) {
    const d = new Date(now - i * day); if (d.getDay() === 0) continue;
    await db.timeEntry.create({ data: { ...o, userId: sam.id, date: d, hours: pick([6, 7, 8, 8, 4.5]), note: "Front desk" } });
  }
  console.log(`Seeded ${org.name}. Log in as ${owner.email} / demo1234`);
}

main().finally(() => db.$disconnect());
