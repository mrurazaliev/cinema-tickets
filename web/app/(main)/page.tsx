import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/features/auth/session";
import { api } from "@/shared/api/server";
import { getLang } from "@/shared/lib/i18n/server";
import { dict } from "@/shared/lib/i18n/dict";
import { formatTime, movieTitle, movieGenreText } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { Poster } from "@/features/movies";
import { buttonVariants } from "@/shared/ui/button";
import { ArrowRight, RadioIcon, SeatIcon, StarIcon, TicketIcon } from "@/shared/ui/icons";
import type { Genre, Hall, Movie, Session } from "@/shared/api/types";

// Landing page: hero with the three top-rated movies on sale, features, and a short "now showing" row.
export default async function LandingPage() {
  const lang = await getLang();
  const t = dict[lang];
  // the landing page is for guests: logged-in users go straight to the showtimes
  const user = await getUser();
  if (user) redirect("/showtimes");

  const [movies, sessions, halls, genres] = await Promise.all([
    api<Movie[]>("/movies"),
    api<Session[]>("/sessions?upcoming=1"),
    api<Hall[]>("/halls"),
    api<Genre[]>("/genres"),
  ]);

  // next bookable showtime of each movie (sessions come sorted by time)
  const next = new Map<number, Session>();
  for (const s of sessions) if (s.bookable && !next.has(s.movieId)) next.set(s.movieId, s);

  const onSale = movies.filter((m) => next.has(m.id));
  const top = [...onSale].sort((a, b) => b.rating - a.rating);
  const [center, left, right] = top;
  const avgRating = movies.length ? (movies.reduce((sum, m) => sum + m.rating, 0) / movies.length).toFixed(1) : "0";
  const row = onSale.slice(0, 5);

  const bookHref = (m: Movie) => (next.get(m.id) ? `/sessions/${next.get(m.id)!.id}` : `/movies/${m.id}`);

  return (
    <main className="relative overflow-hidden">
      {/* crimson glow behind the hero */}
      <div className="pointer-events-none absolute -top-40 right-[-10%] h-[640px] w-[760px] rounded-full bg-primary/15 blur-[140px]" />
      <div className="pointer-events-none absolute left-[-15%] top-20 h-[420px] w-[520px] rounded-full bg-primary/5 blur-[120px]" />

      <div className="relative mx-auto max-w-6xl px-4">
        {/* hero */}
        <section className="grid items-center gap-12 py-14 md:py-20 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border bg-card/80 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <TicketIcon className="size-3.5 text-primary" /> {t.landingBadge}
            </span>
            <h1 className="mt-6 text-5xl font-extrabold leading-[1.05] tracking-tight md:text-6xl">
              {t.heroTitle1} <span className="text-primary">{t.heroTitle2}</span>
            </h1>
            <p className="mt-6 max-w-lg text-base leading-relaxed text-muted-foreground md:text-lg">{t.heroText}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/showtimes" className={cn(buttonVariants({ size: "lg" }), "gap-2 shadow-lg shadow-primary/30")}>
                {t.exploreMovies} <ArrowRight className="size-4" />
              </Link>
              <Link href="/halls" className={buttonVariants({ size: "lg", variant: "outline" })}>
                {t.exploreHalls}
              </Link>
            </div>
            <p className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <StarIcon className="size-3.5 text-gold" />
              <span>{avgRating} ({movies.length} {t.moviesWord})</span>
              <span>•</span>
              <span>{halls.length} {t.cinemaHalls}</span>
              <span>•</span>
              <span>{t.contactlessEntry}</span>
            </p>
          </div>

          {/* fanned posters */}
          {center && (
            <div className="relative mx-auto aspect-[5/4] w-full max-w-[500px]">
              {left && (
                <FanCard movie={left} title={movieTitle(left, lang)} className="left-[2%] top-[9%] w-[38%] -rotate-[9deg]" tag={t.nowBooking} tagClass="bg-primary text-white" rating={left.rating} ratingPos="-left-6 top-[52%]" />
              )}
              {right && (
                <FanCard movie={right} title={movieTitle(right, lang)} className="right-[2%] top-[9%] w-[38%] rotate-[9deg]" tag={(next.get(right.id)?.format ?? "2D").toUpperCase()} rating={right.rating} ratingPos="-right-5 top-[40%]" />
              )}
              <FanCard
                movie={center}
                title={movieTitle(center, lang)}
                className="left-1/2 top-0 z-10 w-[44%] -translate-x-1/2 shadow-[0_0_60px_-10px] shadow-primary/60"
                tag={(next.get(center.id)?.format ?? "2D").toUpperCase()}
                time={formatTime(next.get(center.id)!.startsAt)}
              />

              {/* small seat-map and ticket cards */}
              <div className="absolute bottom-[14%] left-0 z-20 hidden rounded-lg border bg-card/90 p-2 shadow-xl backdrop-blur sm:block">
                <div className="grid grid-cols-4 gap-1">
                  {Array.from({ length: 8 }, (_, i) => (
                    <span key={i} className={cn("size-2.5 rounded-[3px]", i === 5 || i === 6 ? "bg-primary" : "bg-foreground/20")} />
                  ))}
                </div>
              </div>
              <div className="absolute bottom-[24%] right-0 z-20 hidden h-9 w-20 rotate-[8deg] items-center gap-1.5 rounded-lg border bg-card/90 px-2 shadow-xl backdrop-blur sm:flex">
                <span className="h-4 w-1 rounded bg-foreground/20" />
                <span className="flex-1 space-y-1">
                  <span className="block h-1 rounded bg-foreground/25" />
                  <span className="block h-1 w-2/3 rounded bg-foreground/15" />
                </span>
              </div>
            </div>
          )}
        </section>

        {/* features */}
        <section className="grid gap-4 md:grid-cols-3">
          <Feature icon={<RadioIcon className="size-5" />} title={t.featAtmosTitle} text={t.featAtmosText} />
          <Feature icon={<SeatIcon className="size-5" />} title={t.featSeatsTitle} text={t.featSeatsText} />
          <Feature icon={<TicketIcon className="size-5" />} title={t.featQrTitle} text={t.featQrText} />
        </section>

        {/* now showing */}
        <section className="py-12">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="flex items-center gap-3 text-xl font-bold">
              <span className="size-2 rounded-full bg-primary shadow-[0_0_10px] shadow-primary" /> {t.nowShowing}
            </h2>
            <Link href="/showtimes" className="flex items-center gap-1.5 text-sm text-primary hover:underline">
              {t.viewAll} ({onSale.length}) <ArrowRight className="size-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
            {row.map((m) => {
              const title = movieTitle(m, lang);
              return (
                <div key={m.id} className="flex gap-3 rounded-xl border bg-card p-3 transition hover:border-foreground/20">
                  <Link href={`/movies/${m.id}`} className="w-14 shrink-0">
                    <Poster movie={m} title={title} className="rounded-md" />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <Link href={`/movies/${m.id}`} className="line-clamp-2 text-sm font-semibold leading-snug hover:text-primary">{title}</Link>
                    <span className="mt-0.5 truncate text-[11px] text-muted-foreground">{movieGenreText(m, genres, lang)}</span>
                    <span className="text-[11px] text-muted-foreground">{next.get(m.id)?.format ?? "2D"}</span>
                    <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                      <span className="flex items-center gap-1 text-xs font-semibold">
                        <StarIcon className="size-3.5 text-gold" /> {m.rating}
                      </span>
                      <Link href={bookHref(m)} className="rounded-md bg-primary px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-primary/90">
                        {t.bookNow}
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <p className="pb-8 text-center text-xs text-muted-foreground/60">
          {t.posterCredit} · <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer" className="underline">themoviedb.org</a>
        </p>
      </div>
    </main>
  );
}

function Feature({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="rounded-xl border bg-card/70 p-5 backdrop-blur">
      <h3 className="flex items-center gap-3 font-semibold">
        <span className="text-primary">{icon}</span> {title}
      </h3>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{text}</p>
    </div>
  );
}

function FanCard({
  movie, title, className, tag, tagClass, rating, ratingPos, time,
}: {
  movie: Movie; title: string; className: string; tag: string; tagClass?: string; rating?: number; ratingPos?: string; time?: string;
}) {
  return (
    <Link href={`/movies/${movie.id}`} className={cn("group absolute block rounded-xl border border-white/10 bg-card p-1 shadow-2xl transition hover:-translate-y-1", className)}>
      <Poster movie={movie} title={title} className="rounded-lg" />
      <span className={cn("absolute right-3 top-3 max-w-[85%] truncate whitespace-nowrap rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide", tagClass ?? "bg-black/70 text-white backdrop-blur")}>{tag}</span>
      {rating !== undefined && (
        <span className={cn("absolute flex items-center gap-1 whitespace-nowrap rounded-md border bg-card/95 px-2 py-1 text-[11px] font-semibold shadow-lg", ratingPos)}>
          <StarIcon className="size-3 text-gold" /> {rating}
        </span>
      )}
      {time && (
        <span className="absolute -bottom-3 left-1/2 flex -translate-x-1/2 items-center whitespace-nowrap gap-1 rounded-md border bg-card/95 px-2 py-1 text-[11px] font-semibold shadow-lg">
          <StarIcon className="size-3 text-gold" /> {movie.rating} · {time}
        </span>
      )}
    </Link>
  );
}
