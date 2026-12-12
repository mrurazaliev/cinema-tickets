import Link from "next/link";
import { notFound } from "next/navigation";
import { api, apiOrNull } from "@/shared/api/server";
import { getLang } from "@/shared/lib/i18n/server";
import { dict } from "@/shared/lib/i18n/dict";
import { dayKey, formatDuration, formatTime, movieDescription, movieTitle, TIME_ZONE, hallName, hallFeatures, genreLabel } from "@/shared/lib/format";
import { Poster, TrailerButton } from "@/features/movies";
import { ShareButton } from "@/shared/ui/share-button";

import { buttonVariants } from "@/shared/ui/button";
import { ArrowRight, CheckIcon, StarIcon } from "@/shared/ui/icons";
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

  // day -> hall -> sessions
  const days = new Map<string, Map<number, Session[]>>();
  for (const s of sessions) {
    const d = dayKey(s.startsAt);
    if (!days.has(d)) days.set(d, new Map());
    const byHall = days.get(d)!;
    byHall.set(s.hallId, [...(byHall.get(s.hallId) ?? []), s]);
  }
  const dayTitle = (d: string) => {
    const date = new Intl.DateTimeFormat(locales[lang], { month: "short", day: "numeric", timeZone: TIME_ZONE }).format(new Date(`${d}T12:00:00+05:00`));
    const name = d === today ? t.today : new Intl.DateTimeFormat(locales[lang], { weekday: "long", timeZone: TIME_ZONE }).format(new Date(`${d}T12:00:00+05:00`));
    return `${name}, ${date}`.toUpperCase();
  };

  return (
    <main>
      {/* hero with blurred poster backdrop */}
      <section className="relative overflow-hidden border-b">
        {movie.poster && <img src={movie.poster} alt="" className="absolute inset-0 size-full scale-110 object-cover opacity-30 blur-2xl" />}
        <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/70 to-background" />
        <div className="relative mx-auto max-w-5xl px-4 py-8">
          <nav className="mb-6 flex flex-wrap gap-2 text-xs text-muted-foreground">
            <Link href="/" className="hover:text-foreground">{t.home}</Link>/
            <Link href="/showtimes" className="hover:text-foreground">{t.movies}</Link>/
            <span>{genres[0]}</span>/
            <span className="text-foreground">{title}</span>
          </nav>

          <div className="grid gap-8 md:grid-cols-[220px_1fr]">
            <Poster movie={movie} title={title} className="mx-auto w-52 rounded-lg shadow-2xl md:w-full" />
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
                <span className="rounded-md bg-primary px-2 py-1 uppercase text-white">{t.nowInTheaters}</span>
                {formats.map((f) => (
                  <span key={f} className="rounded-md border bg-background/50 px-2 py-1">{f}</span>
                ))}
              </div>
              <h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">{title}</h1>
              <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                {movie.year} • {movie.ageLimit} • {formatDuration(movie.duration)} •
                <span className="flex items-center gap-1 text-foreground">
                  {movie.rating.toFixed(1)} <StarIcon className="size-3.5 text-gold" /> TMDB
                </span>
              </p>
              <div className="flex flex-wrap gap-2">
                {genres.map((g) => (
                  <span key={g} className="rounded-full border px-2.5 py-0.5 text-xs">{g}</span>
                ))}
              </div>
              <p className="max-w-2xl leading-relaxed text-foreground/85">{movieDescription(movie, lang)}</p>
              <p className="text-xs text-muted-foreground">
                {t.director}: {movie.director}
                {movie.cast && <> &nbsp;|&nbsp; {t.cast}: {movie.cast}</>}
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                {sessions[0] && (
                  <a href="#showtimes" className={buttonVariants()}>
                    <CheckIcon className="size-4" /> {t.bookingOpen}
                  </a>
                )}
                {movie.trailer && <TrailerButton videoId={movie.trailer} title={title} t={t} />}
                <ShareButton label={t.shareTicket.split(" ")[0]} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* showtimes grouped by day and hall */}
      <section id="showtimes" className="mx-auto max-w-5xl px-4 py-10">
        <h2 className="text-xl font-bold">{t.showtimesTickets}</h2>
        <p className="mb-6 text-sm text-muted-foreground">KINO • Dushanbe</p>
        {sessions.length === 0 && <p className="text-muted-foreground">{t.noSessions}</p>}

        {[...days.entries()].map(([d, byHall]) => (
          <div key={d} className="mb-6">
            <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground">{dayTitle(d)}</p>
            <div className="space-y-2">
              {[...byHall.values()].map((list) => {
                const hall = list[0].hall!;
                return (
                  <div key={hall.id} className="flex flex-wrap items-center gap-4 rounded-xl border bg-card p-4">
                    <div className="w-52">
                      <p className="text-sm">
                        <span className="mr-2 rounded bg-accent px-1.5 py-0.5 text-[10px] font-bold uppercase">{list[0].format}</span>
                        ({hallName(hall, lang)})
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">{hallFeatures(hall, lang)}</p>
                    </div>
                    <div className="flex flex-1 flex-wrap gap-2">
                      {list.map((s) => (
                        <Link key={s.id} href={`/sessions/${s.id}`} className="rounded-lg border px-3 py-1 text-center transition hover:border-primary hover:bg-primary/10">
                          <span className="block text-sm font-medium">{formatTime(s.startsAt)}</span>
                          <span className="block text-[10px] text-muted-foreground">({s.finalPrice} TJS)</span>
                        </Link>
                      ))}
                    </div>
                    <Link href={`/sessions/${list[0].id}`} className={buttonVariants({ size: "sm" })}>
                      {t.selectSeats} <ArrowRight className="size-3.5" />
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}
