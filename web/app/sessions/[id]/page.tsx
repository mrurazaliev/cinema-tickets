import Link from "next/link";
import { notFound } from "next/navigation";
import { apiOrNull } from "@/shared/api/server";
import { getUser } from "@/features/auth";
import { getLang } from "@/shared/lib/i18n/server";
import { dict } from "@/shared/lib/i18n/dict";
import { formatDate, formatTime } from "@/shared/lib/format";
import { Poster } from "@/features/movies";
import { HallBadge } from "@/features/halls";
import { SeatMap } from "@/features/sessions";
import type { Session } from "@/shared/api/types";

export default async function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lang = await getLang();
  const t = dict[lang];

  const session = await apiOrNull<Session>(`/sessions/${id}`);
  if (!session || !session.movie || !session.hall) notFound();
  const user = await getUser();
  const { movie, hall } = session;

  return (
    <main className="mx-auto max-w-6xl px-4 py-6">
      <Link href={`/movies/${movie.id}`} className="text-sm underline">
        {t.back}
      </Link>

      <div className="mt-4 flex gap-4 rounded-lg bg-white p-4 shadow-sm">
        <div className="w-24 shrink-0">
          <Poster movie={movie} />
        </div>
        <div className="space-y-1">
          <h1 className="text-2xl font-bold">{movie.title}</h1>
          <p className="text-lg">
            <b>{formatTime(session.startsAt)}</b>, {formatDate(session.startsAt, lang)}
          </p>
          <p className="flex items-center gap-2">
            <Link href={`/halls/${hall.id}`} className="underline">{hall.name}</Link>
            <HallBadge status={hall.status} t={t} />
          </p>
          <p>
            {t.price}: <b>{session.finalPrice} {t.somoni}</b>
            {hall.status === "luxury" && <span className="ml-2 text-sm text-amber-700">({t.luxuryNote})</span>}
          </p>
        </div>
      </div>

      <div className="mt-6">
        {hall.status === "wip" ? (
          <p className="rounded-lg bg-red-50 p-6 text-center text-red-700">🚧 {t.closed}. {t.wipNote}.</p>
        ) : !session.bookable ? (
          <p className="rounded-lg bg-gray-100 p-6 text-center text-gray-600">{t.started}</p>
        ) : (
          <SeatMap initial={session} t={t} loggedIn={!!user} />
        )}
      </div>
    </main>
  );
}
