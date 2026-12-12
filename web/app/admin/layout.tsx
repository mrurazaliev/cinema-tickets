import { requireAdmin } from "@/features/auth";
import { getLang } from "@/shared/lib/i18n/server";
import { dict, LANGS } from "@/shared/lib/i18n/dict";
import { logout, setLang } from "@/features/auth/actions";
import { Logo } from "@/shared/ui/logo";
import { SidebarLinks } from "@/features/admin/components/sidebar-links";
import { LogoutIcon } from "@/shared/ui/icons";
import { cn } from "@/shared/lib/utils";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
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
        <form action={setLang} className="mx-3 mb-3 flex rounded-lg border p-0.5 text-[11px] font-semibold">
          {LANGS.map((l) => (
            <button key={l} name="lang" value={l} className={cn("flex-1 rounded-md py-1 uppercase", l === lang ? "bg-accent" : "text-muted-foreground")}>
              {l}
            </button>
          ))}
        </form>
        <div className="flex items-center gap-3 border-t p-4">
          <span className="grid size-9 place-items-center rounded-full bg-accent text-sm font-semibold">{user.name.slice(0, 2).toUpperCase()}</span>
          <div className="min-w-0 flex-1 text-sm">
            <p className="truncate font-medium">{user.name}</p>
            <p className="text-xs text-muted-foreground">Admin</p>
          </div>
          <form action={logout}>
            <button aria-label={t.logout} className="text-muted-foreground hover:text-foreground">
              <LogoutIcon className="size-4" />
            </button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6 md:px-8">{children}</main>
    </div>
  );
}
