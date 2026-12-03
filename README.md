# FlexFit — CRM for gyms and personal trainers

A multi-business web app (each gym or trainer signs up and gets private data) for:

- **Clients**: profiles, leads, goals, notes, assigned trainer, check-ins, purchase and payment history
- **Sales**: monthly/annual memberships, session packs, packages and drop-ins; renewals due; session credits tracked automatically
- **Schedule**: book trainer sessions; mark done / no-show / cancelled (credits are used from the client's pack)
- **Staff & hours**: owners, managers, trainers, front desk; hourly, per-session, salary and commission pay; hour logging
- **Revenue & payroll**: revenue by month and product type, recurring revenue, payroll for any pay period

Branding lives in `lib/brand.ts`.

## Run locally

```bash
npm install
cp .env.example .env      # set AUTH_SECRET to a long random string
npm run db:push           # creates the local SQLite database
npm run db:seed           # optional demo gym: owner@demo.gym / demo1234
npm run dev               # http://localhost:3000
```

## Going to production (Vercel + Supabase)

1. In `prisma/schema.prisma` change `provider = "sqlite"` to `provider = "postgresql"`.
2. Set `DATABASE_URL` (Supabase connection string) and `AUTH_SECRET` in Vercel.
3. Run `npx prisma db push` against the production database, then deploy.

## Known limits of this first version

- Payments are recorded manually. Card processing and automatic membership billing (Stripe) are not connected.
- Subscription billing for FlexFit's own customers (the pricing plans on the landing page) is not built; plan prices are placeholders.
- No password reset email, client-facing booking portal, or SMS/email reminders yet.
