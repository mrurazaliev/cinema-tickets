import Link from "next/link";
import { getUser } from "@/features/auth/session";
import { getLang } from "@/shared/lib/i18n/server";
import { dict, LANGS } from "@/shared/lib/i18n/dict";
import { logout, setLang } from "@/features/auth/actions";
import { buttonVariants } from "@/shared/ui/button";
import { Logo } from "@/shared/ui/logo";
import { SearchIcon } from "@/shared/ui/icons";
import { cn } from "@/shared/lib/utils";
import { NavLinks } from "./nav-links";
import { BellIcon } from "@/shared/ui/icons";

export async function Header() {
  const user = await getUser();
  const lang = await getLang();
  const t = dict[lang];

  const links = [
    { href: "/", label: t.movies, show: true },
    { href: "/halls", label: t.halls, show: true },
    { href: "/my-tickets", label: t.myTickets, show: !!user && user.role !== "admin" },
    { href: "/admin", label: t.admin, show: user?.role === "admin" },
  ].filter((l) => l.show);

  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-8 px-4">
        <Logo />

        <NavLinks links={links.slice(0, 3)} />

        <form action="/" className="relative ml-auto hidden w-72 lg:block">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            name="q"
            placeholder={t.searchPlot}
            defaultValue=""
            className="h-9 w-full rounded-lg border bg-card pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus:border-primary/60"
          />
        </form>

        <form action={setLang} className="ml-auto flex items-center rounded-lg border bg-card p-0.5 text-xs font-semibold lg:ml-0">
          {LANGS.map((l, i) => (
            <span key={l} className="flex items-center">
              {i > 0 && <span className="h-3 w-px bg-border" />}
              <button
                name="lang"
                value={l}
                className={cn("rounded-md px-2.5 py-1 uppercase transition", l === lang ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground")}
              >
                {l}
              </button>
            </span>
          ))}
        </form>

        <Link href={user ? "/my-tickets" : "/login"} aria-label="Notifications" className="relative hidden size-9 place-items-center rounded-full border text-muted-foreground hover:text-foreground sm:grid">
          <BellIcon className="size-4" />
          {user && <span className="absolute right-2 top-2 size-1.5 rounded-full bg-primary" />}
        </Link>

        {user ? (
          <details className="group relative">
            <summary className="relative grid size-9 cursor-pointer list-none place-items-center rounded-full bg-gradient-to-br from-zinc-600 to-zinc-800 text-sm font-bold ring-2 ring-border">
              {user.name.slice(0, 1).toUpperCase()}
                          </summary>
            <div className="absolute right-0 mt-2 w-48 rounded-xl border bg-popover p-1.5 text-sm shadow-2xl">
              <p className="px-3 py-2 text-xs text-muted-foreground">{user.email}</p>
              {links.slice(2).map((l) => (
                <Link key={l.href} href={l.href} className="block rounded-md px-3 py-2 hover:bg-accent">
                  {l.label}
                </Link>
              ))}
              <form action={logout}>
                <button className="w-full rounded-md px-3 py-2 text-left text-destructive hover:bg-accent">{t.logout}</button>
              </form>
            </div>
          </details>
        ) : (
          <Link href="/login" className={buttonVariants({ size: "sm" })}>
            {t.login}
          </Link>
        )}
      </div>

      <nav className="flex gap-5 overflow-x-auto px-4 pb-3 text-sm text-muted-foreground md:hidden">
        {links.map((l) => (
          <Link key={l.href} href={l.href}>{l.label}</Link>
        ))}
      </nav>
    </header>
  );
}
