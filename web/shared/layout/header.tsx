import Link from "next/link";
import { getUser } from "@/features/auth/session";
import { getLang } from "@/shared/lib/i18n/server";
import { dict, LANGS } from "@/shared/lib/i18n/dict";
import { logout, setLang } from "@/features/auth/actions";
import { Dropdown } from "@/shared/ui/dropdown";
import { buttonVariants } from "@/shared/ui/button";
import { Logo } from "@/shared/ui/logo";
import { cn } from "@/shared/lib/utils";
import { NavLinks } from "./nav-links";
import { MobileMenu } from "./mobile-menu";

// RU / TJ / EN segmented switcher (a form, so it works before the page's JS loads)
export function LangSwitcher({ lang, className }: { lang: string; className?: string }) {
  return (
    <form action={setLang} className={cn("flex items-center rounded-full border bg-card p-0.5 text-xs font-semibold", className)}>
      {LANGS.map((l) => (
        <button
          key={l}
          name="lang"
          value={l}
          aria-pressed={l === lang}
          className={cn("min-w-9 rounded-full px-2.5 py-1 uppercase transition", l === lang ? "bg-surface text-foreground ring-1 ring-white/10" : "text-muted-foreground hover:text-foreground")}
        >
          {l}
        </button>
      ))}
    </form>
  );
}

export async function Header() {
  const user = await getUser();
  const lang = await getLang();
  const t = dict[lang];

  // My Tickets: guests too (guest bookings live in this browser), but not the admin
  const links = [
    { href: "/movies", label: t.movies },
    { href: "/halls", label: t.halls },
    ...(user?.role !== "admin" ? [{ href: "/tickets", label: t.myTickets }] : []),
    ...(user?.role === "admin" ? [{ href: "/admin", label: t.admin }] : []),
  ];

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-8 px-4">
        <Logo />
        <NavLinks links={links} />

        <div className="ml-auto flex items-center gap-3">
          <LangSwitcher lang={lang} className="hidden sm:flex" />

          {user ? (
            <div className="hidden md:block">
              <Dropdown
                triggerClassName="grid size-9 cursor-pointer place-items-center rounded-full bg-gradient-to-br from-zinc-600 to-zinc-800 text-sm font-bold ring-2 ring-white/10 transition hover:ring-primary/60"
                trigger={user.name.slice(0, 1).toUpperCase()}
              >
                <div className="w-56 rounded-xl border bg-popover p-1.5 text-sm shadow-2xl">
                  <div className="px-3 py-2">
                    <p className="truncate font-medium">{user.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                  </div>
                  <div className="my-1 h-px bg-border" />
                  {user.role === "admin" ? (
                    <Link href="/admin" className="block rounded-md px-3 py-2 hover:bg-accent">{t.admin}</Link>
                  ) : (
                    <Link href="/tickets" className="block rounded-md px-3 py-2 hover:bg-accent">{t.myTickets}</Link>
                  )}
                  <form action={logout}>
                    <button className="w-full rounded-md px-3 py-2 text-left text-rose-400 hover:bg-accent">{t.logout}</button>
                  </form>
                </div>
              </Dropdown>
            </div>
          ) : (
            <Link href="/login" className={cn(buttonVariants({ size: "sm" }), "hidden md:inline-flex")}>
              {t.signIn}
            </Link>
          )}

          <MobileMenu
            links={links}
            user={user && { name: user.name, email: user.email }}
            labels={{ menu: t.menu, signIn: t.signIn, logout: t.logout }}
            langSwitcher={<LangSwitcher lang={lang} className="w-fit" />}
            logoutAction={logout}
          />
        </div>
      </div>
    </header>
  );
}
