import Link from "next/link";
import { getUser } from "@/features/auth/session";
import { getLang } from "@/shared/lib/i18n/server";
import { dict, LANGS } from "@/shared/lib/i18n/dict";
import { logout, setLang } from "@/features/auth/actions";

export async function Header() {
  const user = await getUser();
  const lang = await getLang();
  const t = dict[lang];

  return (
    <header className="bg-neutral-900 text-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-3">
        <Link href="/" className="text-xl font-bold text-amber-400">
          🎬 {t.brand}
        </Link>

        <nav className="flex gap-4 text-sm">
          <Link href="/" className="hover:text-amber-400">{t.movies}</Link>
          <Link href="/halls" className="hover:text-amber-400">{t.halls}</Link>
          {user && <Link href="/my-tickets" className="hover:text-amber-400">{t.myTickets}</Link>}
          {user?.role === "admin" && <Link href="/admin" className="hover:text-amber-400">{t.admin}</Link>}
        </nav>

        <div className="ml-auto flex items-center gap-3 text-sm">
          <form action={setLang} className="flex overflow-hidden rounded border border-neutral-700">
            {LANGS.map((l) => (
              <button
                key={l}
                name="lang"
                value={l}
                className={`px-2 py-1 uppercase ${l === lang ? "bg-amber-400 text-black" : "hover:bg-neutral-800"}`}
              >
                {l}
              </button>
            ))}
          </form>

          {user ? (
            <>
              <span className="text-neutral-400">{user.name}</span>
              <form action={logout}>
                <button className="rounded bg-neutral-800 px-3 py-1 hover:bg-neutral-700">{t.logout}</button>
              </form>
            </>
          ) : (
            <Link href="/login" className="rounded bg-amber-400 px-3 py-1 font-semibold text-black">
              {t.login}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
