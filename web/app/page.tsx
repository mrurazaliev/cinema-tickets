import Link from "next/link";
import { api } from "@/shared/api/server";
import { getLang } from "@/shared/lib/i18n/server";
import { dict } from "@/shared/lib/i18n/dict";
import { dayKey, formatDate, formatTime } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { Poster, posterGradient } from "@/features/movies";
import { SessionCard } from "@/features/sessions";
import { HallBadge } from "@/features/halls";
import { buttonVariants } from "@/shared/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import type { Hall, Movie, Session } from "@/shared/api/types";

export default async function HomePage({ searchParams }: { searchParams: Promise<{ day?: string }> }) {
  const { day } = await searchParams;
  const lang = await getLang();
  const t = dict[lang];

  const [movies, sessions, halls] = await Promise.all([
    api<Movie[]>("/movies"),
    api<Session[]>("/sessions?upcoming=1"),
    api<Hall[]>("/halls"),
  ]);

  const days = [...new Set(sessions.map((s) => dayKey(s.startsAt)))];
  const shown = day ? sessions.filter((s) => dayKey(s.startsAt) === day) : sessions;

  // hero: the next showtime that can be booked
  const next = sessions.find((s) => s.bookable && s.movie);
  const hero = next?.movie ?? movies[0];

  return (
    <main className="mx-auto max-w-7xl space-y-10 px-4 py-6">
      {/* hero banner */}
      {hero && (
        <section className={cn("relative overflow-hidden rounded-2xl border bg-gradient-to-br", posterGradient(hero))}>
          <div className="absolute inset-0 bg-[linear-gradient(90deg,var(--background)_15%,transparent_75%)]" />
          <div className="relative grid items-center gap-8 p-6 md:grid-cols-[1fr_200px] md:p-10">
            <div className="max-w-xl space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-primary">{t.newMovies}</p>
              <h1 className="font-display text-5xl font-bold uppercase leading-none md:text-6xl">{hero.title}</h1>
              <p className="text-sm text-muted-foreground">
                ⭐ {hero.rating} · {hero.year} · {hero.genre} · {hero.duration} {t.min} · {hero.ageLimit}
              </p>
              <p className="text-foreground/80">{hero.description}</p>
              <div className="flex flex-wrap gap-3 pt-2">
                {next && (
                  <Link href={`/sessions/${next.id}`} className={buttonVariants({ size: "lg" })}>
                    🎟 {t.buyTicket} · {formatTime(next.startsAt)}
                  </Link>
                )}
                <Link href={`/movies/${hero.id}`} className={buttonVariants({ size: "lg", variant: "outline" })}>
                  {t.about}
                </Link>
              </div>
            </div>
            <Poster movie={hero} className="hidden shadow-2xl ring-1 ring-white/10 md:flex" />
          </div>
        </section>
      )}

      {/* movie strip */}
      <section>
        <h2 className="mb-4 font-display text-2xl font-bold uppercase tracking-wide">{t.movies}</h2>
        <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-2">
          {movies.map((m) => (
            <Link key={m.id} href={`/movies/${m.id}`} className="group w-36 shrink-0">
              <Poster movie={m} className="transition duration-300 group-hover:scale-[1.03] group-hover:ring-2 group-hover:ring-primary" />
              <p className="mt-2 truncate text-sm font-medium group-hover:text-primary">{m.title}</p>
              <p className="text-xs text-muted-foreground">
                {m.year}, {m.genre}
              </p>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-[1fr_300px]">
        {/* tickets (sessions) */}
        <section>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <h2 className="mr-3 font-display text-2xl font-bold uppercase tracking-wide">{t.sessions}</h2>
            <Link href="/" className={buttonVariants({ size: "sm", variant: !day ? "default" : "secondary" })}>
              {t.allDays}
            </Link>
            {days.map((d) => (
              <Link key={d} href={`/?day=${d}`} className={buttonVariants({ size: "sm", variant: day === d ? "default" : "secondary" })}>
                {formatDate(`${d}T12:00:00+05:00`, lang)}
              </Link>
            ))}
          </div>

          {shown.length === 0 && <p className="text-muted-foreground">{t.noSessions}</p>}

          <div className="grid gap-4 sm:grid-cols-2">
            {shown.map((s) => (
              <SessionCard key={s.id} session={s} t={t} lang={lang} />
            ))}
          </div>
        </section>

        {/* halls */}
        <aside className="lg:sticky lg:top-24 lg:h-fit">
          <Card>
            <CardHeader>
              <CardTitle className="font-display uppercase tracking-wide">{t.halls}</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="divide-y">
                {halls.map((h) => (
                  <li key={h.id} className="flex items-center justify-between py-3">
                    <Link href={`/halls/${h.id}`} className="font-medium hover:text-primary">
                      {h.name}
                    </Link>
                    <HallBadge status={h.status} t={t} />
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </aside>
      </div>
    </main>
  );
}
