import Link from "next/link";
import { notFound } from "next/navigation";
import { api, apiOrNull } from "@/shared/api/server";
import { getUser } from "@/features/auth";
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

  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      {/* breadcrumb bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b pb-4 text-sm">
        <nav className="flex flex-wrap items-center gap-2 text-muted-foreground">
          <Link href="/showtimes" className="hover:text-foreground">{t.movies}</Link>
          <span>/</span>
          <Link href={`/movies/${movie.id}`} className="hover:text-foreground">{title}</Link>
          <span>/</span>
          <span className="font-semibold text-foreground">{t.bookSeats}</span>
        </nav>
        <p className="text-muted-foreground">
          {hallName(hall, lang)} • {isToday ? t.today : formatDate(session.startsAt, lang)}, {formatTime(session.startsAt)} • {formatDuration(movie.duration)}
        </p>
      </div>

      {hall.status === "wip" ? (
        <Card className="border-primary/30 bg-primary/5 p-10 text-center text-primary">🚧 {t.closed}. {t.wipNote}.</Card>
      ) : !session.bookable ? (
        <Card className="p-10 text-center text-muted-foreground">{t.started}</Card>
      ) : (
        <SeatMap initial={{ ...session, movie: { ...movie, genre: movieGenreText(movie, await api<Genre[]>("/genres"), lang) } }} t={t} title={title} when={`${isToday ? t.today : formatDate(session.startsAt, lang)} • ${formatTime(session.startsAt)}`} loggedIn={!!user} />
      )}
    </main>
  );
}
