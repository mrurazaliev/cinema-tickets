import { getLang } from "@/shared/lib/i18n/server";
import { LANGS } from "@/shared/lib/i18n/dict";
import { setLang } from "@/features/auth/actions";
import { Logo } from "@/shared/ui/logo";
import { cn } from "@/shared/lib/utils";

// login / register: own small header and a glowing card in the middle
export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  return (
    <>
      <header className="border-b">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
          <Logo tagline />
          <form action={setLang} className="flex rounded-lg border bg-card p-0.5 text-xs font-semibold">
            {LANGS.map((l) => (
              <button key={l} name="lang" value={l} className={cn("rounded-md px-3 py-1.5 uppercase", l === lang ? "bg-accent" : "text-muted-foreground hover:text-foreground")}>
                {l}
              </button>
            ))}
          </form>
        </div>
      </header>
      <main className="relative grid min-h-[calc(100vh-4rem)] place-items-center overflow-hidden px-4 py-10">
        <div className="pointer-events-none absolute left-1/2 top-1/2 size-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgb(225_29_72/0.28),transparent_65%)]" />
        <div className="relative w-full max-w-md rounded-2xl border bg-card p-8 shadow-[0_0_80px_-20px_rgb(225_29_72/0.5)]">{children}</div>
      </main>
    </>
  );
}
