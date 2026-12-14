import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/features/auth/session";
import { api } from "@/shared/api/server";
import { getLang } from "@/shared/lib/i18n/server";
import { dict } from "@/shared/lib/i18n/dict";
import { dayKey, formatTime, hallName, movieTitle } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { Poster, PosterCarousel3D } from "@/features/movies";
import { buttonVariants } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { ArrowRight, CubeIcon, RadioIcon, TicketIcon } from "@/shared/ui/icons";
import type { Movie, Session } from "@/shared/api/types";

// Landing page: hero with a 3D poster carousel, three feature cards, and tonight's showtimes.
export default async function LandingPage() {
  const lang = await getLang();
  const t = dict[lang];
  // the landing page is for guests: logged-in users go straight to the movies
  if (await getUser()) redirect("/movies");

  const [movies, sessions] = await Promise.all([api<Movie[]>("/movies"), api<Session[]>("/sessions?upcoming=1")]);
  const bookable = sessions.filter((s) => s.bookable);

  // next bookable showtime of each movie (sessions come sorted by time)
  const next = new Map<number, Session>();
  for (const s of bookable) if (!next.has(s.movieId)) next.set(s.movieId, s);

  // carousel: movies on sale, best rated first
  const onSale = movies.filter((m) => next.has(m.id)).sort((a, b) => b.rating - a.rating).slice(0, 7);

  // strip: today's showtimes, grouped by movie (or the next day with shows when today is over)
  const today = dayKey(new Date().toISOString());
  const tonight = bookable.filter((s) => dayKey(s.startsAt) === today);
  const strip = tonight.length ? tonight : bookable.filter((s) => bookable[0] && dayKey(s.startsAt) === dayKey(bookable[0].startsAt));
  const byMovie = new Map<number, Session[]>();
  for (const s of strip) byMovie.set(s.movieId, [...(byMovie.get(s.movieId) ?? []), s]);

  return (
    <main className="relative overflow-hidden">
      <div className="pointer-events-none absolute -top-32 right-[-10%] h-[620px] w-[760px] rounded-full bg-primary/12 blur-[140px]" />

      <div className="relative mx-auto max-w-7xl px-4">
        {/* hero */}
        <section className="grid items-center gap-10 py-12 md:py-16 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">{t.heroKicker}</p>
            <h1 className="mt-4 text-4xl font-extrabold uppercase leading-[1.02] tracking-tight sm:text-5xl lg:text-6xl">
              {t.heroHeadline}
            </h1>
            <p className="mt-5 max-w-md text-base leading-relaxed text-muted-foreground">{t.heroSub}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/movies#showtimes" className={buttonVariants({ size: "lg" })}>
                <TicketIcon className="size-5" /> {t.getTicketsNow}
              </Link>
              <Link href="/movies" className={buttonVariants({ size: "lg", variant: "glass" })}>
                {t.exploreShowtimes}
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              <Badge variant="muted"><RadioIcon className="size-3" /> Dolby Atmos</Badge>
              <Badge variant="muted">IMAX</Badge>
              <Badge variant="muted">3D</Badge>
            </div>
          </div>

          <PosterCarousel3D
            items={onSale.map((m) => ({
              movie: m,
              title: movieTitle(m, lang),
              tag: next.get(m.id)!.format.toUpperCase(),
              href: `/movies/${m.id}`,
            }))}
          />
        </section>

        {/* features */}
        <section className="grid gap-4 md:grid-cols-3">
          <Feature icon={<RadioIcon className="size-5" />} title={t.featAtmosTitle} text={t.featAtmosText} />
          <Feature icon={<CubeIcon className="size-5" />} title={t.featSeatsTitle} text={t.featSeatsText} />
          <Feature icon={<TicketIcon className="size-5" />} title={t.featWalletTitle} text={t.featWalletText} />
        </section>

        {/* tonight */}
        <section className="py-12">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="flex items-center gap-3 text-xl font-bold">
              <span className="size-2 rounded-full bg-primary shadow-[0_0_10px] shadow-primary" /> {tonight.length ? t.nowShowingTonight : t.nextShowtimes}
            </h2>
            <Link href="/movies" className="flex items-center gap-1.5 text-sm text-primary hover:underline">
              {t.viewAllShowtimes} <ArrowRight className="size-4" />
            </Link>
          </div>

          {byMovie.size === 0 && <p className="text-muted-foreground">{t.noSessions}</p>}
          <div className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2">
            {[...byMovie.values()].map((list) => {
              const m = list[0].movie!;
              const title = movieTitle(m, lang);
              return (
                <div key={m.id} className="flex w-[300px] shrink-0 snap-start gap-3 rounded-xl border bg-card p-3 transition hover:border-white/20">
                  <Link href={`/movies/${m.id}`} className="w-16 shrink-0">
                    <Poster movie={m} title={title} className="aspect-[3/4] rounded-md" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link href={`/movies/${m.id}`} className="block truncate text-sm font-semibold hover:text-primary">{title}</Link>
                    <p className="truncate text-[11px] text-muted-foreground">{list[0].hall && hallName(list[0].hall, lang)} • {list[0].format}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {list.slice(0, 4).map((s) => (
                        <Link key={s.id} href={`/booking/${s.id}`} className={cn("rounded-md border px-2 py-1 text-xs font-medium transition hover:border-primary hover:bg-primary/10")}>
                          {formatTime(s.startsAt)}
                        </Link>
                      ))}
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
    <div className="rounded-xl border bg-card p-5">
      <span className="grid size-10 place-items-center rounded-lg border border-primary/30 bg-primary/10 text-primary">{icon}</span>
      <h3 className="mt-4 text-base font-semibold">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
    </div>
  );
}
