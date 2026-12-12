import Link from "next/link";
import { getUser } from "@/features/auth/session";
import { getLang } from "@/shared/lib/i18n/server";
import { dict, LANGS } from "@/shared/lib/i18n/dict";
import { logout, setLang } from "@/features/auth/actions";
import { Button, buttonVariants } from "@/shared/ui/button";
import { cn } from "@/shared/lib/utils";

export async function Header() {
  const user = await getUser();
  const lang = await getLang();
  const t = dict[lang];

  const links = [
    { href: "/", label: t.movies, show: true },
    { href: "/halls", label: t.halls, show: true },
    { href: "/my-tickets", label: t.myTickets, show: !!user },
    { href: "/admin", label: t.admin, show: user?.role === "admin" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4">
        <Link href="/" className="flex items-center gap-2 font-display text-2xl font-bold uppercase tracking-wide">
          <span className="grid size-8 place-items-center rounded-md bg-primary text-base text-primary-foreground">K</span>
          <span>{t.brand}</span>
        </Link>

        <nav className="hidden gap-1 md:flex">
          {links
            .filter((l) => l.show)
            .map((l) => (
              <Link key={l.href} href={l.href} className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "text-muted-foreground hover:text-foreground")}>
                {l.label}
              </Link>
            ))}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <form action={setLang} className="flex rounded-md border p-0.5">
            {LANGS.map((l) => (
              <button
                key={l}
                name="lang"
                value={l}
                className={cn(
                  "rounded px-2 py-1 text-xs font-semibold uppercase transition",
                  l === lang ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {l}
              </button>
            ))}
          </form>

          {user ? (
            <>
              <span className="hidden text-sm text-muted-foreground sm:inline">{user.name}</span>
              <form action={logout}>
                <Button variant="secondary" size="sm">{t.logout}</Button>
              </form>
            </>
          ) : (
            <Link href="/login" className={buttonVariants({ size: "sm" })}>
              {t.login}
            </Link>
          )}
        </div>
      </div>

      {/* mobile nav */}
      <nav className="flex gap-1 overflow-x-auto px-4 pb-2 md:hidden">
        {links
          .filter((l) => l.show)
          .map((l) => (
            <Link key={l.href} href={l.href} className={buttonVariants({ variant: "ghost", size: "sm" })}>
              {l.label}
            </Link>
          ))}
      </nav>
    </header>
  );
}
