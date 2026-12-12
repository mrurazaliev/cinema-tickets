import Link from "next/link";
import { Poster } from "@/features/movies/components/poster";
import { HallBadge } from "@/features/halls/components/hall-badge";
import { formatDate, formatTime } from "@/shared/lib/format";
import type { Session } from "@/shared/api/types";
import type { Dict, Lang } from "@/shared/lib/i18n/dict";

// One "ticket" on the main page: movie + hall + time + price
export function SessionCard({ session, t, lang }: { session: Session; t: Dict; lang: Lang }) {
  const { movie, hall } = session;
  if (!movie || !hall) return null;

  return (
    <Link
      href={`/sessions/${session.id}`}
      className={`group block overflow-hidden rounded-lg border bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
        session.bookable ? "" : "opacity-60"
      }`}
    >
      <Poster movie={movie} className="rounded-none" />
      <div className="space-y-1 p-3">
        <p className="font-semibold leading-tight group-hover:text-amber-600">{movie.title}</p>
        <p className="text-xs text-gray-500">
          {movie.year}, {movie.genre}
        </p>
        <div className="flex items-center justify-between border-t border-dashed pt-2">
          <div>
            <p className="text-lg font-bold">{formatTime(session.startsAt)}</p>
            <p className="text-xs text-gray-500">{formatDate(session.startsAt, lang)}</p>
          </div>
          <div className="text-right">
            <p className="font-semibold">
              {session.finalPrice} {t.somoni}
            </p>
            <p className="text-xs text-gray-500">{hall.name}</p>
          </div>
        </div>
        <HallBadge status={hall.status} t={t} />
      </div>
    </Link>
  );
}
