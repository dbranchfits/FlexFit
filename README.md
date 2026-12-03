# FlexFit — CRM for gyms and personal trainers

A multi-business web app (each gym or trainer signs up and gets private data) for:

- **Clients**: profiles, leads, goals, notes, assigned trainer, check-ins, purchase and payment history
- **Sales**: monthly/annual memberships, session packs, packages and drop-ins; renewals due; session credits tracked automatically
- **Schedule**: book trainer sessions; mark done / no-show / cancelled (credits are used from the client's pack)
- **Staff & hours**: owners, managers, trainers, front desk; hourly, per-session, salary and commission pay; hour logging
- **Revenue & payroll**: revenue by month and product type, recurring revenue, payroll for any pay period

Branding lives in `lib/brand.ts`.

## Setup

The app uses Postgres (Supabase). Copy `.env.example` to `.env` and fill in your Supabase connection strings and an `AUTH_SECRET`, then:

```bash
npm install
npx prisma db push        # creates the tables in Supabase
npm run db:seed           # optional demo gym: owner@demo.gym / demo1234
npm run dev               # http://localhost:3000
```

## Deploying on Vercel

Import the GitHub repo in Vercel and add `DATABASE_URL`, `DIRECT_URL` and `AUTH_SECRET` as environment variables. Create the tables once before the first deploy, either by pasting `prisma/setup.sql` into the Supabase SQL Editor or by running `npx prisma db push`. If you change the schema later, regenerate `setup.sql` with `npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script`.

## Known limits of this first version

- Payments are recorded manually. Card processing and automatic membership billing (Stripe) are not connected.
- Subscription billing for FlexFit's own customers (the pricing plans on the landing page) is not built; plan prices are placeholders.
- No password reset email, client-facing booking portal, or SMS/email reminders yet.
