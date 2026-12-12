import Link from "next/link";
import { Poster } from "@/features/movies";
import { HallBadge } from "@/features/halls";
import { formatDate, formatTime } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import type { Session } from "@/shared/api/types";
import type { Dict, Lang } from "@/shared/lib/i18n/dict";

// One "ticket" on the main page: movie + hall + time + price, drawn like a paper ticket
export function SessionCard({ session, t, lang }: { session: Session; t: Dict; lang: Lang }) {
  const { movie, hall } = session;
  if (!movie || !hall) return null;

  return (
    <Link
      href={`/sessions/${session.id}`}
      className={cn(
        "group relative flex overflow-hidden rounded-xl border bg-card transition duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-[0_10px_40px_-12px_var(--primary)]",
        !session.bookable && "opacity-50 grayscale hover:translate-y-0 hover:shadow-none",
      )}
    >
      <div className="flex flex-1 gap-3 p-3">
        <div className="w-16 shrink-0">
          <Poster movie={movie} className="rounded-md p-1 [&>span:not(:first-child)]:hidden" />
        </div>
        <div className="min-w-0 space-y-1.5">
          <p className="truncate font-semibold group-hover:text-primary">{movie.title}</p>
          <p className="text-xs text-muted-foreground">
            {formatDate(session.startsAt, lang)} · {hall.name}
          </p>
          <HallBadge status={hall.status} t={t} />
        </div>
      </div>

      {/* perforated edge with two half-circle notches */}
      <div className="relative w-px border-l border-dashed border-border">
        <span className="absolute -left-2 -top-2 size-4 rounded-full bg-background" />
        <span className="absolute -bottom-2 -left-2 size-4 rounded-full bg-background" />
      </div>

      <div className="flex w-24 shrink-0 flex-col items-center justify-center gap-1 p-3 text-center">
        <span className="font-display text-2xl font-bold tracking-wide">{formatTime(session.startsAt)}</span>
        <span className="text-sm font-semibold text-primary">
          {session.finalPrice} {t.somoni}
        </span>
      </div>
    </Link>
  );
}
