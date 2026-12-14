import Link from "next/link";
import { notFound } from "next/navigation";
import { api, apiOrNull } from "@/shared/api/server";
import { getUser } from "@/features/auth";
import { Badge } from "@/shared/ui/badge";
import { HallBadge } from "@/features/halls";
import { getLang } from "@/shared/lib/i18n/server";
import { dict } from "@/shared/lib/i18n/dict";
import { dayKey, formatDate, formatDuration, formatTime, movieTitle, hallName, hallFeatures, movieGenreText } from "@/shared/lib/format";
import { SeatMap } from "@/features/sessions";
import { Card } from "@/shared/ui/card";
import type { Genre, Session } from "@/shared/api/types";

export default async function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lang = await getLang();
  const t = dict[lang];

  const session = await apiOrNull<Session>(`/sessions/${id}`);
  if (!session || !session.movie || !session.hall) notFound();
  const user = await getUser();
  const { movie, hall } = session;
  const title = movieTitle(movie, lang);
  const isToday = dayKey(session.startsAt) === dayKey(new Date().toISOString());

  const when = `${isToday ? t.today : formatDate(session.startsAt, lang)} • ${formatTime(session.startsAt)}`;
  const hallLabel = `${t.hall} ${hall.id} • ${hallName(hall, lang)}`;

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <nav className="mb-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Link href="/movies" className="hover:text-foreground">{t.movies}</Link>/
        <Link href={`/movies/${movie.id}`} className="hover:text-foreground">{title}</Link>/
        <span className="text-foreground">{t.selectSeats}</span>
      </nav>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex flex-wrap items-center gap-3 text-2xl font-bold uppercase md:text-3xl">
            {title}
            <span className="flex gap-1.5 normal-case">
              <Badge>{session.format}</Badge>
              <Badge variant="muted">{movie.ageLimit}</Badge>
              <Badge variant="muted">{formatDuration(movie.duration)}</Badge>
            </span>
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{when} • {hallLabel}</p>
        </div>
        <HallBadge status={hall.status} t={t} />
      </div>

      {hall.status === "wip" ? (
        <Card className="p-10 text-center text-muted-foreground">🚧 {t.closed}. {t.wipNote}.</Card>
      ) : !session.bookable ? (
        <Card className="p-10 text-center text-muted-foreground">{t.started}</Card>
      ) : user?.role === "admin" ? (
        <Card className="p-10 text-center text-muted-foreground"><Link href={`/admin/sessions/${session.id}`} className="text-primary hover:underline">{t.admin} →</Link></Card>
      ) : (
        <SeatMap initial={{ ...session, movie: { ...movie, genre: movieGenreText(movie, await api<Genre[]>("/genres"), lang) } }} t={t} title={title} when={when} hallLabel={hallLabel} />
      )}
    </main>
  );
}
