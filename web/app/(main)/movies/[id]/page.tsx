import Link from "next/link";
import { notFound } from "next/navigation";
import { api, apiOrNull } from "@/shared/api/server";
import { getLang } from "@/shared/lib/i18n/server";
import { dict } from "@/shared/lib/i18n/dict";
import { dayKey, formatDuration, formatTime, movieDescription, movieTitle, TIME_ZONE, hallName, hallFeatures, genreLabel } from "@/shared/lib/format";
import { Poster, TrailerButton } from "@/features/movies";
import { ShareButton } from "@/shared/ui/share-button";
import { Badge } from "@/shared/ui/badge";
import { HallBadge } from "@/features/halls";
import { getUser } from "@/features/auth/session";

import { buttonVariants } from "@/shared/ui/button";
import { ArrowRight, CalendarIcon, ClockIcon, StarIcon } from "@/shared/ui/icons";
import type { Genre, Movie, Session } from "@/shared/api/types";

const locales = { ru: "ru-RU", tj: "tg-TJ", en: "en-GB" };

export default async function MoviePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lang = await getLang();
  const t = dict[lang];

  const movie = await apiOrNull<Movie>(`/movies/${id}`);
  if (!movie) notFound();
  const sessions = (await api<Session[]>(`/sessions?movieId=${id}&upcoming=1`)).filter((s) => s.bookable);

  const title = movieTitle(movie, lang);
  const today = dayKey(new Date().toISOString());
  const formats = [...new Set(sessions.map((s) => s.format))].slice(0, 2);
  const allGenres = await api<Genre[]>("/genres");
  const genres = allGenres.filter((g) => movie.genreIds?.includes(g.id)).map((g) => genreLabel(g, lang));

  const isAdmin = (await getUser())?.role === "admin";
  const tomorrow = dayKey(new Date(Date.now() + 86400000).toISOString());

  // day -> its sessions (already sorted by time)
  const days = new Map<string, Session[]>();
  for (const s of sessions) days.set(dayKey(s.startsAt), [...(days.get(dayKey(s.startsAt)) ?? []), s]);
  const dayTitle = (d: string) => {
    const date = new Intl.DateTimeFormat(locales[lang], { month: "short", day: "numeric", timeZone: TIME_ZONE }).format(new Date(`${d}T12:00:00+05:00`));
    const name = d === today ? t.today : d === tomorrow ? t.tomorrow : new Intl.DateTimeFormat(locales[lang], { weekday: "long", timeZone: TIME_ZONE }).format(new Date(`${d}T12:00:00+05:00`));
    return `${name}, ${date}`;
  };

  return (
    <main>
      {/* hero: blurred poster as the backdrop, fading into the page (no video player) */}
      <section className="relative overflow-hidden border-b">
        {movie.poster && <img src={movie.poster} alt="" className="absolute inset-0 size-full scale-125 object-cover opacity-35 blur-3xl" />}
        <div className="absolute inset-0 bg-gradient-to-b from-background/30 via-background/75 to-background" />
        <div className="absolute inset-0 bg-gradient-to-r from-background/80 via-transparent to-transparent" />
        <div className="relative mx-auto max-w-6xl px-4 py-8 md:py-12">
          <nav className="mb-6 flex flex-wrap gap-2 text-xs text-muted-foreground">
            <Link href="/movies" className="hover:text-foreground">{t.movies}</Link>/
            <span className="text-foreground">{title}</span>
          </nav>

          <div className="grid gap-8 md:grid-cols-[280px_1fr] md:gap-10">
            <Poster movie={movie} title={title} className="mx-auto aspect-[3/4] w-56 rounded-xl border border-white/10 shadow-[0_30px_80px_-20px_black,0_0_50px_-15px_rgb(225_29_72/0.5)] md:w-full" />
            <div className="space-y-5 self-center">
              <div className="flex flex-wrap gap-2">
                <Badge variant="primary">{t.nowInTheaters}</Badge>
                {formats.map((f) => <Badge key={f}>{f}</Badge>)}
                <Badge variant="muted">{movie.ageLimit}</Badge>
              </div>
              <h1 className="text-3xl font-extrabold tracking-tight md:text-5xl">{title}</h1>
              <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <span>{movie.year}</span>
                <span className="flex items-center gap-1 font-semibold text-foreground"><StarIcon className="size-4 text-gold" /> {movie.rating.toFixed(1)}</span>
                <span className="flex items-center gap-1"><ClockIcon className="size-4" /> {formatDuration(movie.duration)}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {genres.map((g) => <Badge key={g} variant="muted" className="rounded-full px-2.5 text-xs font-medium">{g}</Badge>)}
              </div>
              <p className="max-w-2xl text-[15px] leading-relaxed text-foreground/85">{movieDescription(movie, lang)}</p>
              <p className="text-xs text-muted-foreground">
                {t.director}: {movie.director}
                {movie.cast && <> &nbsp;|&nbsp; {t.cast}: {movie.cast}</>}
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                {sessions[0] && !isAdmin && (
                  <a href="#showtimes" className={buttonVariants({ size: "lg" })}>
                    {t.selectSeats} <ArrowRight className="size-4" />
                  </a>
                )}
                {movie.trailer && <TrailerButton videoId={movie.trailer} title={title} t={t} />}
                <ShareButton label={t.shareTicket.split(" ")[0]} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* showtimes grouped by date */}
      <section id="showtimes" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-10">
        <h2 className="mb-6 text-2xl font-bold">{t.showtimesTickets}</h2>
        {sessions.length === 0 && <p className="rounded-xl border bg-card p-8 text-center text-muted-foreground">{t.noSessions}</p>}

        {[...days.entries()].map(([d, list]) => (
          <div key={d} className="mb-8">
            <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-muted-foreground">
              <CalendarIcon className="size-4 text-primary" /> {dayTitle(d)}
            </p>
            <div className="divide-y overflow-hidden rounded-xl border bg-card">
              {list.map((s) => (
                <div key={s.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 transition hover:bg-surface">
                  <span className="w-16 text-xl font-bold tabular-nums">{formatTime(s.startsAt)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{s.hall && hallName(s.hall, lang)} <span className="text-muted-foreground">• {s.format}</span></p>
                    <p className="truncate text-xs text-muted-foreground">{s.hall && hallFeatures(s.hall, lang)}</p>
                  </div>
                  {s.hall && <HallBadge status={s.hall.status} t={t} short prefix={`${t.hall} ${s.hallId}`} />}
                  <span className="w-24 text-right font-semibold">{s.finalPrice} TJS</span>
                  {!isAdmin && (
                    <Link href={`/booking/${s.id}`} className={buttonVariants({ size: "sm" })}>
                      {t.selectSeats}
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}
