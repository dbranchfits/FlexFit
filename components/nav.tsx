"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/dashboard", label: "Dashboard", d: "M3 12l9-9 9 9M5 10v10h14V10" },
  { href: "/clients", label: "Clients", d: "M16 14a4 4 0 10-8 0M12 10a3 3 0 100-6 3 3 0 000 6M4 20h16" },
  { href: "/schedule", label: "Schedule", d: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" },
  { href: "/sales", label: "Sales", d: "M4 7h16l-2 10H6zM9 21a1 1 0 100-2 1 1 0 000 2M17 21a1 1 0 100-2 1 1 0 000 2" },
  { href: "/products", label: "Products", d: "M4 7l8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4M12 11v10", admin: true },
  { href: "/staff", label: "Staff & hours", d: "M9 11a3 3 0 100-6 3 3 0 000 6M3 20a6 6 0 0112 0M17 11a2.5 2.5 0 100-5M21 20a5 5 0 00-4-4.9" },
  { href: "/reports", label: "Revenue & payroll", d: "M4 20V10M10 20V4M16 20v-7M22 20H2", admin: true },
  { href: "/settings", label: "Settings", d: "M12 15a3 3 0 100-6 3 3 0 000 6M19 12a7 7 0 00-.1-1l2-1.6-2-3.4-2.4 1a7 7 0 00-1.7-1L14.5 3h-5l-.4 2.6a7 7 0 00-1.7 1l-2.4-1-2 3.4 2 1.6a7 7 0 000 2l-2 1.6 2 3.4 2.4-1a7 7 0 001.7 1l.4 2.4h5l.4-2.6a7 7 0 001.7-1l2.4 1 2-3.4-2-1.6c.1-.3.1-.6.1-1", admin: true },
];

export function Nav({ admin }: { admin: boolean }) {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto px-3 lg:flex-col lg:overflow-visible">
      {ITEMS.filter((i) => admin || !i.admin).map((i) => {
        const on = path === i.href || path.startsWith(i.href + "/");
        return (
          <Link key={i.href} href={i.href}
            className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${on ? "bg-white/10 text-white" : "text-slate-400 hover:bg-white/5 hover:text-white"}`}>
            <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={i.d} /></svg>
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}
