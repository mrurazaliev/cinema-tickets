import Link from "next/link";
import { getUser } from "@/features/auth/session";
import { api } from "@/shared/api/server";
import { getLang } from "@/shared/lib/i18n/server";
import { dict } from "@/shared/lib/i18n/dict";
import { dayKey, formatDuration, formatTime, movieTitle, TIME_ZONE, hallName, genreLabel, movieGenreText } from "@/shared/lib/format";
import { NowShowing, Poster, PosterStrip3D } from "@/features/movies";
import { HallBadge } from "@/features/halls";
import { buttonVariants } from "@/shared/ui/button";
import { LinkMenu } from "@/shared/ui/menu";
import { LinkTabs } from "@/shared/ui/tabs";
import { CalendarIcon, RadioIcon, SearchIcon, TicketIcon } from "@/shared/ui/icons";
import { Badge } from "@/shared/ui/badge";
import type { Hall, Movie, Session, Genre } from "@/shared/api/types";

type Params = { day?: string; hall?: string; format?: string; sort?: string; q?: string; genre?: string };
const FORMATS = ["IMAX", "3D", "2D", "Dolby"];
const locales = { ru: "ru-RU", tj: "tg-TJ", en: "en-GB" };

// Home page: hero with the 3D poster row, now-showing carousel, then every showtime as a ticket card with filters
export default async function MoviesPage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const lang = await getLang();
  const t = dict[lang];
  const isAdmin = (await getUser())?.role === "admin";

  const [allMovies, sessions, halls, genres] = await Promise.all([
    api<Movie[]>("/movies"),
    api<Session[]>("/sessions?upcoming=1"),
    api<Hall[]>("/halls"),
    api<Genre[]>("/genres"),
  ]);

  // search looks in titles, plot (both languages), genre, director and cast; genre comes from the menu
  const query = params.q?.trim().toLowerCase();
  const pickedGenre = genres.find((g) => g.id === Number(params.genre));
  const movies = allMovies.filter(
    (m) =>
      (!query || [m.title, m.titleRu, m.genre, m.description, m.descriptionRu, m.director, m.cast].some((x) => x?.toLowerCase().includes(query))) &&
      (!pickedGenre || (m.genreIds ?? []).includes(pickedGenre.id)),
  );
  const ids = new Set(movies.map((m) => m.id));
  const bookable = sessions.filter((s) => s.bookable && ids.has(s.movieId));
  // the carousel shows movies that have showtimes
  const onSale = movies.filter((m) => bookable.some((s) => s.movieId === m.id));

  // date tabs: All / Today / Tomorrow
  const now = new Date();
  const today = dayKey(now.toISOString());
  const tomorrow = dayKey(new Date(now.getTime() + 86400000).toISOString());
  const day = params.day === "today" || params.day === "tomorrow" ? params.day : "all";

  let list = bookable.filter((s) => day === "all" || dayKey(s.startsAt) === (day === "today" ? today : tomorrow));
  if (params.hall) list = list.filter((s) => s.hallId === Number(params.hall));
  if (params.format) list = list.filter((s) => (s.format ?? "2D").includes(params.format!));
  if (params.sort === "price") list = [...list].sort((a, b) => a.finalPrice - b.finalPrice);
  list = list.slice(0, 36);

  const link = (change: Partial<Params>) => {
    const next = { ...params, ...change };
    const qs = Object.entries(next).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v!)}`).join("&");
    return `${qs ? `/?${qs}` : "/"}#showtimes`;
  };

  const when = (s: Session) => {
    const d = dayKey(s.startsAt);
    const label = d === today ? t.today : d === tomorrow ? t.tomorrow : new Intl.DateTimeFormat(locales[lang], { weekday: "short", day: "numeric", month: "short", timeZone: TIME_ZONE }).format(new Date(s.startsAt));
    return `${label} • ${formatTime(s.startsAt)}`;
  };
  // hero row: 5 best-rated movies on sale; "Buy ticket" opens the seat choice of the next show
  const nextShow = new Map<number, Session>();
  for (const s of bookable) if (!nextShow.has(s.movieId)) nextShow.set(s.movieId, s);
  const hero = [...onSale].sort((a, b) => b.rating - a.rating).slice(0, 5);

  const pickedHall = halls.find((h) => h.id === Number(params.hall));

  return (
    <main className="relative mx-auto max-w-7xl space-y-12 px-4 py-8">
      <div className="pointer-events-none absolute -top-32 right-[-10%] -z-10 h-[620px] w-[760px] rounded-full bg-primary/12 blur-[140px]" />
      <section className="grid items-center gap-8 lg:grid-cols-[1fr_1.25fr]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">{t.heroKicker}</p>
          <h1 className="mt-4 text-4xl font-extrabold uppercase leading-[1.02] tracking-tight sm:text-5xl lg:text-6xl">{t.heroBigScreen}</h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-muted-foreground">{t.heroSub}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="#showtimes" className={buttonVariants({ size: "lg" })}>
              <TicketIcon className="size-5" /> {t.getTicketsNow}
            </Link>
            <Link href="/halls" className={buttonVariants({ size: "lg", variant: "glass" })}>{t.halls}</Link>
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            <Badge variant="muted"><RadioIcon className="size-3" /> Dolby Atmos</Badge>
            <Badge variant="muted">IMAX</Badge>
            <Badge variant="muted">3D</Badge>
          </div>
        </div>
        <PosterStrip3D
          buyLabel={t.buyTicket}
          items={hero.map((m) => ({
            movie: m,
            title: movieTitle(m, lang),
            genre: movieGenreText(m, genres, lang).replace(" • ", " / "),
            bookHref: `/booking/${nextShow.get(m.id)!.id}`,
          }))}
        />
      </section>

      <NowShowing
        title={t.nowShowing}
        items={onSale.map((movie) => ({ movie: { ...movie, genre: movieGenreText(movie, genres, lang) }, title: movieTitle(movie, lang), duration: formatDuration(movie.duration) }))}
      />

      <section id="showtimes" className="scroll-mt-20">
        <h2 className="mb-4 text-2xl font-bold">{t.showtimesTickets}</h2>
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <LinkTabs
            items={[
              { href: link({ day: undefined }), label: t.all, active: day === "all" },
              { href: link({ day: "today" }), label: t.today, active: day === "today" },
              { href: link({ day: "tomorrow" }), label: t.tomorrow, active: day === "tomorrow" },
            ]}
          />

          <form action="/" className="relative min-w-52 flex-1 sm:max-w-64">
            {Object.entries(params).filter(([k, v]) => k !== "q" && v).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input name="q" defaultValue={params.q} placeholder={t.searchMovies} className="h-10 w-full rounded-lg border bg-card pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus:border-primary/60" />
          </form>

          <div className="flex flex-wrap gap-2 lg:ml-auto">
            <LinkMenu
              label={<span><span className="text-muted-foreground">{t.hallFilter}:</span> {pickedHall ? hallName(pickedHall, lang) : t.all}</span>}
              options={[{ href: link({ hall: undefined }), label: t.allHalls }, ...halls.filter((h) => h.status !== "wip").map((h) => ({ href: link({ hall: String(h.id) }), label: hallName(h, lang), active: String(h.id) === params.hall }))]}
            />
            <LinkMenu
              label={<span><span className="text-muted-foreground">{t.format}:</span> {params.format ?? t.all}</span>}
              options={[{ href: link({ format: undefined }), label: t.all }, ...FORMATS.map((f) => ({ href: link({ format: f }), label: f, active: f === params.format }))]}
            />
            <LinkMenu
              label={<span><span className="text-muted-foreground">{t.genre}:</span> {pickedGenre ? genreLabel(pickedGenre, lang) : t.all}</span>}
              options={[{ href: link({ genre: undefined }), label: t.all }, ...genres.map((g) => ({ href: link({ genre: String(g.id) }), label: genreLabel(g, lang), active: g === pickedGenre }))]}
            />
            <LinkMenu
              label={<span><span className="text-muted-foreground">{t.sort}:</span> {params.sort === "price" ? t.price : t.time}</span>}
              options={[{ href: link({ sort: undefined }), label: t.time }, { href: link({ sort: "price" }), label: t.price }]}
            />
          </div>
        </div>

        {list.length === 0 && <p className="rounded-xl border bg-card p-8 text-center text-muted-foreground">{t.noSessions}</p>}

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {list.map((s) => {
            const movie = s.movie!;
            const title = movieTitle(movie, lang);
            return (
              <div key={s.id} className="group flex gap-4 rounded-xl border bg-card p-3 transition hover:border-white/15 hover:bg-surface">
                <Link href={`/movies/${movie.id}`} className="w-20 shrink-0">
                  <Poster movie={movie} title={title} className="aspect-[3/4] rounded-md" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <Link href={`/movies/${movie.id}`} className="truncate text-base font-semibold hover:text-primary">{title}</Link>
                  <div className="flex flex-wrap gap-1.5">
                    {s.hall && <HallBadge status={s.hall.status} t={t} short prefix={`${t.hall} ${s.hallId}`} />}
                    <span className="rounded-md border px-1.5 py-0.5 text-[11px] font-semibold text-muted-foreground">{s.format ?? "2D"}</span>
                  </div>
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <CalendarIcon className="size-3.5" /> {when(s)}
                  </span>
                  <div className="mt-auto flex items-center justify-between pt-1">
                    <span className="text-lg font-bold">{s.finalPrice} <span className="text-xs font-medium text-muted-foreground">TJS</span></span>
                    {!isAdmin && <Link href={`/booking/${s.id}`} className={buttonVariants({ size: "sm" })}>{t.buy}</Link>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <p className="text-center text-xs text-muted-foreground/60">
        {t.posterCredit} · <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer" className="underline">themoviedb.org</a>
      </p>
    </main>
  );
}
