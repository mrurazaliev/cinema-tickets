import Link from "next/link";
import { requireAdmin } from "@/features/auth";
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
    <main className="mx-auto max-w-6xl px-4 py-6">
      <h1 className="mb-4 text-2xl font-bold">{t.admin}</h1>
      <nav className="mb-6 flex gap-2">
        {tabs.map(([href, label]) => (
          <Link key={href} href={href} className="rounded bg-white px-4 py-2 text-sm font-medium shadow-sm hover:bg-amber-100">
            {label}
          </Link>
        ))}
      </nav>
      {children}
    </main>
  );
}
