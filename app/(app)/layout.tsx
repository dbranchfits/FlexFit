import { logout } from "@/app/actions";
import { Nav } from "@/components/nav";
import { Logo } from "@/components/ui";
import { isAdmin, requireUser } from "@/lib/auth";
import { ROLES } from "@/lib/format";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="min-h-screen lg:flex">
      <aside className="bg-ink-900 lg:fixed lg:inset-y-0 lg:flex lg:w-60 lg:flex-col">
        <div className="flex items-center justify-between px-5 py-4 lg:py-6"><Logo dark /></div>
        <div className="mx-5 mb-4 hidden rounded-lg bg-white/5 px-3 py-2 lg:block">
          <div className="truncate text-sm font-medium text-white">{user.org.name}</div>
          <div className="text-xs text-slate-400">{user.org.kind === "TRAINER" ? "Personal training" : "Gym"}</div>
        </div>
        <div className="pb-3 lg:flex-1"><Nav admin={isAdmin(user.role)} /></div>
        <div className="hidden border-t border-white/10 px-5 py-4 lg:block">
          <div className="truncate text-sm text-white">{user.name}</div>
          <div className="text-xs text-slate-400">{ROLES[user.role]}</div>
          <form action={logout}><button className="mt-2 text-xs text-slate-400 hover:text-white">Log out</button></form>
        </div>
      </aside>
      <main className="flex-1 lg:pl-60">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">{children}</div>
      </main>
    </div>
  );
}
