import Link from "next/link";
import { Logo } from "@/components/ui";
import { BRAND } from "@/lib/brand";

const FEATURES = [
  { t: "Client management", d: "Profiles, goals, notes, assigned trainers, check-ins and full purchase history for every member and lead." },
  { t: "Sell anything", d: "Recurring memberships, personal training session packs, bundles and drop-ins, with credits tracked automatically." },
  { t: "Trainer scheduling", d: "Book sessions, mark them complete or no-show, and pull credits from the client's package as you go." },
  { t: "Staff & roles", d: "Owners, managers, trainers and front desk each get the access they need, and nothing they don't." },
  { t: "Revenue reporting", d: "Monthly revenue, recurring revenue, best-selling products and upcoming renewals at a glance." },
  { t: "Payroll built in", d: "Hourly, per-session, salary and commission pay calculated for any pay period in one click." },
];

const PLANS = [
  { name: "Solo Trainer", price: 29, d: "For independent personal trainers", f: ["Up to 50 clients", "Session packs & scheduling", "Revenue reports"] },
  { name: "Studio", price: 79, d: "For boutique studios and small gyms", f: ["Unlimited clients", "Up to 10 staff", "Payroll & commission", "Memberships & renewals"], featured: true },
  { name: "Gym", price: 149, d: "For full-service gyms", f: ["Everything in Studio", "Unlimited staff", "Priority support"] },
];

export default function Landing() {
  return (
    <div className="bg-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Logo />
        <nav className="flex items-center gap-2">
          <Link href="#features" className="btn-ghost hidden sm:inline-flex">Features</Link>
          <Link href="#pricing" className="btn-ghost hidden sm:inline-flex">Pricing</Link>
          <Link href="/login" className="btn-ghost">Log in</Link>
          <Link href="/signup" className="btn-primary">Start free trial</Link>
        </nav>
      </header>

      <section className="bg-gradient-to-b from-white to-brand-50/60">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-20 lg:grid-cols-2">
          <div>
            <span className="rounded-full bg-brand-100 px-3 py-1 text-xs font-semibold text-brand-700">Built for gyms & personal trainers</span>
            <h1 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl">Run your whole fitness business from one desk.</h1>
            <p className="mt-5 text-lg text-slate-600">
              {BRAND.product} brings clients, memberships, training sessions, staff, revenue and payroll together, so you spend less time on spreadsheets and more time on the floor.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/signup" className="btn-primary px-5 py-3 text-base">Start your 14-day free trial</Link>
              <Link href="/login" className="btn-secondary px-5 py-3 text-base">See the demo gym</Link>
            </div>
            <p className="mt-3 text-xs text-slate-500">No credit card required.</p>
          </div>
          <div className="card overflow-hidden p-0 shadow-xl">
            <div className="flex items-center gap-1.5 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-300" /><span className="h-2.5 w-2.5 rounded-full bg-amber-300" /><span className="h-2.5 w-2.5 rounded-full bg-emerald-300" />
            </div>
            <div className="grid grid-cols-2 gap-3 p-5">
              {[["Active clients", "142"], ["Revenue this month", "$18,420"], ["Recurring revenue", "$9,310/mo"], ["Sessions this week", "86"]].map(([l, v]) => (
                <div key={l} className="rounded-lg border border-slate-200 p-4">
                  <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{l}</div>
                  <div className="mt-1 text-xl font-semibold">{v}</div>
                </div>
              ))}
              <div className="col-span-2 rounded-lg border border-slate-200 p-4">
                <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Revenue, last 6 months</div>
                <div className="mt-3 flex h-24 items-end gap-2">
                  {[45, 58, 52, 70, 78, 92].map((h, i) => <div key={i} className="flex-1 rounded-t bg-brand-500" style={{ height: `${h}%` }} />)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="text-3xl font-bold tracking-tight">Everything a gym needs. Nothing it doesn&apos;t.</h2>
        <p className="mt-3 max-w-2xl text-slate-600">Replace the patchwork of spreadsheets, booking apps and payroll calculators with one system your whole team can use.</p>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.t} className="card p-6">
              <div className="mb-3 h-9 w-9 rounded-lg bg-brand-100" />
              <h3 className="font-semibold">{f.t}</h3>
              <p className="mt-2 text-sm text-slate-600">{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="pricing" className="bg-slate-50">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <h2 className="text-center text-3xl font-bold tracking-tight">Simple pricing that grows with you</h2>
          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            {PLANS.map((p) => (
              <div key={p.name} className={`card p-7 ${p.featured ? "ring-2 ring-brand-500" : ""}`}>
                {p.featured && <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-brand-600">Most popular</div>}
                <h3 className="text-lg font-semibold">{p.name}</h3>
                <p className="text-sm text-slate-500">{p.d}</p>
                <div className="mt-4"><span className="text-4xl font-bold">${p.price}</span><span className="text-slate-500">/month</span></div>
                <ul className="mt-5 space-y-2 text-sm text-slate-700">{p.f.map((x) => <li key={x}>✓ {x}</li>)}</ul>
                <Link href="/signup" className={`mt-6 w-full ${p.featured ? "btn-primary" : "btn-secondary"}`}>Start free trial</Link>
              </div>
            ))}
          </div>
          <p className="mt-6 text-center text-xs text-slate-500">Plan prices are placeholders.</p>
        </div>
      </section>

      <footer className="border-t border-slate-200">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-sm text-slate-500">
          <Logo />
          <span>© {new Date().getFullYear()} {BRAND.company}</span>
        </div>
      </footer>
    </div>
  );
}
