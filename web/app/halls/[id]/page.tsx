import Link from "next/link";
import { notFound } from "next/navigation";
import { api, apiOrNull } from "@/shared/api/server";
import { getLang } from "@/shared/lib/i18n/server";
import { dict } from "@/shared/lib/i18n/dict";
import { HallBadge } from "@/features/halls";
import { SessionCard } from "@/features/sessions";
import type { Hall, Session } from "@/shared/api/types";

export default async function HallPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lang = await getLang();
  const t = dict[lang];

  const hall = await apiOrNull<Hall>(`/halls/${id}`);
  if (!hall) notFound();
  const sessions = await api<Session[]>(`/sessions?hallId=${id}&upcoming=1`);

  return (
    <main className="mx-auto max-w-6xl px-4 py-6">
      <Link href="/halls" className="text-sm underline">
        {t.back}
      </Link>

      <div className="mt-4 rounded-lg bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold">{hall.name}</h1>
          <HallBadge status={hall.status} t={t} />
        </div>
        <p className="mt-2 text-gray-600">
          {t.rows}: {hall.rows} · {t.seatsPerRow}: {hall.seatsPerRow} · {t.seats}: {hall.rows * hall.seatsPerRow}
        </p>
        {hall.status === "luxury" && <p className="text-amber-700">{t.luxuryNote}</p>}
        {hall.status === "wip" && <p className="text-red-700">🚧 {t.closed}. {t.wipNote}.</p>}

        {/* small preview of the seats */}
        <div className="mt-4 w-fit space-y-1">
          {Array.from({ length: hall.rows }, (_, r) => (
            <div key={r} className="flex gap-1">
              {Array.from({ length: hall.seatsPerRow }, (_, s) => (
                <span key={s} className="h-3 w-3 rounded-sm bg-gray-300" />
              ))}
            </div>
          ))}
        </div>
      </div>

      <h2 className="mb-4 mt-8 text-lg font-bold">{t.hallSessions}</h2>
      {sessions.length === 0 && <p className="text-gray-500">{t.noSessions}</p>}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
        {sessions.map((s) => (
          <SessionCard key={s.id} session={s} t={t} lang={lang} />
        ))}
      </div>
    </main>
  );
}
