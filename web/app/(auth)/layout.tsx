import { getLang } from "@/shared/lib/i18n/server";
import { Logo } from "@/shared/ui/logo";
import { LangSwitcher } from "@/shared/layout/header";

// login / register: own small header and a 420px card over a soft crimson glow
export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  return (
    <>
      <header className="border-b">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
          <Logo />
          <LangSwitcher lang={lang} />
        </div>
      </header>
      <main className="relative grid min-h-[calc(100vh-4rem)] place-items-center overflow-hidden px-4 py-10">
        <div className="pointer-events-none absolute left-1/2 top-1/2 size-[680px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgb(225_29_72/0.22),transparent_65%)]" />
        <div className="relative w-full max-w-[420px] rounded-2xl border bg-card p-8 shadow-[0_0_60px_-25px_rgb(225_29_72/0.5)]">{children}</div>
      </main>
    </>
  );
}
