import Link from "next/link";
import { api } from "@/shared/api/server";
import { getT } from "@/shared/lib/i18n/server";
import { HallBadge } from "@/features/halls";
import type { Hall } from "@/shared/api/types";

export default async function HallsPage() {
  const t = await getT();
  const halls = await api<Hall[]>("/halls");

  return (
    <main className="mx-auto max-w-6xl px-4 py-6">
      <h1 className="mb-4 text-2xl font-bold">{t.halls}</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {halls.map((h) => (
          <Link key={h.id} href={`/halls/${h.id}`} className="rounded-lg bg-white p-5 shadow-sm hover:shadow-md">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">{h.name}</h2>
              <HallBadge status={h.status} t={t} />
            </div>
            <p className="mt-2 text-sm text-gray-600">
              {t.rows}: {h.rows} · {t.seatsPerRow}: {h.seatsPerRow} · {t.seats}: {h.rows * h.seatsPerRow}
            </p>
            {h.status === "luxury" && <p className="mt-1 text-sm text-amber-700">{t.luxuryNote}</p>}
            {h.status === "wip" && <p className="mt-1 text-sm text-red-700">{t.wipNote}</p>}
          </Link>
        ))}
      </div>
    </main>
  );
}
