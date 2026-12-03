# FlexFit — CRM for gyms and personal trainers

A multi-business web app (each gym or trainer signs up and gets private data) for:

- **Clients**: profiles, leads, goals, notes, assigned trainer, check-ins, purchase and payment history
- **Sales**: monthly/annual memberships, session packs, packages and drop-ins; renewals due; session credits tracked automatically
- **Schedule**: book trainer sessions; mark done / no-show / cancelled (credits are used from the client's pack)
- **Staff & hours**: owners, managers, trainers, front desk; hourly, per-session, salary and commission pay; hour logging
- **Revenue & payroll**: revenue by month and product type, recurring revenue, payroll for any pay period

Branding lives in `lib/brand.ts`.

## Setup

The only setting the app needs is `DATABASE_URL` (a Postgres connection string). Database tables are created automatically when the app starts. `AUTH_SECRET` is optional; if it's missing, a login-signing key is derived from `DATABASE_URL`.

```bash
npm install
cp .env.example .env      # set DATABASE_URL
npm run build && npm start
npm run db:seed           # optional demo gym: owner@demo.gym / demo1234
```

## Hosting on Railway (app + database in one place)

1. New Project > Deploy from GitHub repo > FlexFit.
2. In the same project: Create > Database > PostgreSQL.
3. In the FlexFit service: Variables > add `DATABASE_URL` = `${{Postgres.DATABASE_URL}}`.
4. In the FlexFit service: Settings > Networking > Generate Domain.

## Known limits of this first version

- Payments are recorded manually. Card processing and automatic membership billing (Stripe) are not connected.
- Subscription billing for FlexFit's own customers (the pricing plans on the landing page) is not built; plan prices are placeholders.
- No password reset email, client-facing booking portal, or SMS/email reminders yet.
