import Link from "next/link";
import { requireAdmin } from "@/features/auth";
import { buttonVariants } from "@/shared/ui/button";
import { getT } from "@/shared/lib/i18n/server";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const t = await getT();

  const tabs = [
    ["/admin/movies", t.movies],
    ["/admin/halls", t.halls],
    ["/admin/sessions", t.sessions],
    ["/admin/bookings", t.bookings],
  ];

  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      <h1 className="mb-6 font-display text-4xl font-bold uppercase tracking-wide">{t.admin}</h1>
      <nav className="mb-6 flex flex-wrap gap-2 border-b pb-4">
        {tabs.map(([href, label]) => (
          <Link key={href} href={href} className={buttonVariants({ variant: "secondary" })}>
            {label}
          </Link>
        ))}
      </nav>
      {children}
    </main>
  );
}
