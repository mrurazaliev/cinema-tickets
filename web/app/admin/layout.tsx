import { requireAdmin } from "@/features/auth";
import { getLang } from "@/shared/lib/i18n/server";
import { dict } from "@/shared/lib/i18n/dict";
import { Logo } from "@/shared/ui/logo";
import { SidebarLinks } from "@/features/admin/components/sidebar-links";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const lang = await getLang();
  const t = dict[lang];

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col border-r bg-background md:flex">
        <div className="flex items-center gap-2 border-b px-4 py-4">
          <Logo />
          <span className="text-sm font-semibold">Admin</span>
          <span className="ml-auto rounded-full border px-1.5 text-[10px] text-muted-foreground">v2</span>
        </div>
        <SidebarLinks labels={{ movies: t.movies, genres: t.genres, halls: t.halls_, sessions: t.showtimes, bookings: t.bookings, site: t.home }} />
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6 md:px-8">{children}</main>
    </div>
  );
}
