import Link from "next/link";
import { requireAdmin } from "@/features/auth";
import { logout } from "@/features/auth/actions";
import { getLang } from "@/shared/lib/i18n/server";
import { dict } from "@/shared/lib/i18n/dict";
import { Logo } from "@/shared/ui/logo";
import { LangSwitcher } from "@/shared/layout/header";
import { SidebarLinks } from "@/features/admin/components/sidebar-links";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const lang = await getLang();
  const t = dict[lang];
  const labels = { movies: t.movies, genres: t.genres, halls: t.halls_, sessions: t.showtimes, bookings: t.bookings, site: t.viewSite };

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r bg-card/60 md:flex">
        <div className="flex h-16 items-center gap-2 border-b px-4">
          <Logo />
          <span className="rounded-md border border-primary/40 bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-rose-300">{t.admin}</span>
        </div>
        <SidebarLinks labels={labels} />
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur-xl md:px-8">
          <div className="md:hidden"><Logo /></div>
          <div className="ml-auto flex items-center gap-3">
            <LangSwitcher lang={lang} />
            <span className="hidden text-sm text-muted-foreground sm:inline">{user.name}</span>
            <form action={logout}>
              <button className="rounded-md px-2 py-1 text-sm text-rose-400 hover:bg-accent">{t.logout}</button>
            </form>
          </div>
        </header>
        {/* phones: sections as a scrollable row */}
        <div className="border-b md:hidden">
          <SidebarLinks labels={labels} horizontal />
        </div>
        <main className="px-4 py-6 md:px-8">{children}</main>
      </div>
    </div>
  );
}
