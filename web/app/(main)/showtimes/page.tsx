import { getUser } from "@/features/auth/session";
import Link from "next/link";
import { api } from "@/shared/api/server";
import { getLang } from "@/shared/lib/i18n/server";
import { dict } from "@/shared/lib/i18n/dict";
import { dayKey, formatDuration, formatTime, movieTitle, TIME_ZONE, hallName, hallFeatures, genreLabel, movieGenreText } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { NowShowing, Poster } from "@/features/movies";
import { buttonVariants } from "@/shared/ui/button";
import { LinkMenu } from "@/shared/ui/menu";
import { ClockIcon } from "@/shared/ui/icons";
import type { Hall, Movie, Session, Genre } from "@/shared/api/types";

type Params = { day?: string; hall?: string; format?: string; sort?: string; q?: string; genre?: string };
const FORMATS = ["IMAX", "3D", "2D", "Dolby"];
const locales = { ru: "ru-RU", tj: "tg-TJ", en: "en-GB" };

export default async function ShowtimesPage({ searchParams }: { searchParams: Promise<Params> }) {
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

  const query = params.q?.trim().toLowerCase();
  // search looks in titles, plot (both languages), genre, director and cast; genre comes from the menu
  const pickedGenre = genres.find((g) => g.id === Number(params.genre));
  const movies = allMovies.filter(
    (m) =>
      (!query || [m.title, m.titleRu, m.genre, m.description, m.descriptionRu, m.director, m.cast].some((x) => x?.toLowerCase().includes(query))) &&
      (!pickedGenre || (m.genreIds ?? []).includes(pickedGenre.id)),
  );
  const ids = new Set(movies.map((m) => m.id));

  // filters: day, hall, format, sort
  const today = dayKey(new Date().toISOString());
  const bookable = sessions.filter((s) => s.bookable && ids.has(s.movieId));
  const days = [...new Set(bookable.map((s) => dayKey(s.startsAt)))].slice(0, 5);
  const day = params.day === "all" ? "all" : params.day && days.includes(params.day) ? params.day : days[0];

  let list = bookable.filter((s) => day === "all" || dayKey(s.startsAt) === day);
  if (params.hall) list = list.filter((s) => s.hallId === Number(params.hall));
  if (params.format) list = list.filter((s) => (s.format ?? "2D").includes(params.format!));
  if (params.sort === "price") list = [...list].sort((a, b) => a.finalPrice - b.finalPrice);
  list = list.slice(0, 24);

  const link = (change: Partial<Params>) => {
    const next = { ...params, ...change };
    const qs = Object.entries(next).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v!)}`).join("&");
    return qs ? `/showtimes?${qs}` : "/showtimes";
  };

  const fmt = (d: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locales[lang], { ...o, timeZone: TIME_ZONE }).format(new Date(`${d}T12:00:00+05:00`));
  const dayName = (d: string, i: number) =>
    `${d === today ? t.today : i === 1 && days[0] === today ? t.tomorrow : fmt(d, { weekday: "short" })}, ${fmt(d, { month: "short", day: "numeric" })}`;
  const timeLabel = (s: Session) => `${dayKey(s.startsAt) === today ? t.today : fmt(dayKey(s.startsAt), { weekday: "short", day: "numeric" })} • ${formatTime(s.startsAt)}`;

  const pickedHall = halls.find((h) => h.id === Number(params.hall));

  return (
    <main className="mx-auto max-w-6xl space-y-12 px-4 py-8">
      <NowShowing
        title={t.nowShowing}
        items={movies.map((movie) => ({ movie: { ...movie, genre: movieGenreText(movie, genres, lang) }, title: movieTitle(movie, lang), duration: formatDuration(movie.duration) }))}
      />

      <section>
        <h2 className="mb-4 text-xl font-bold">{t.showtimesTickets}</h2>
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <Link href={link({ day: "all" })} className={cn("rounded-full border px-3 py-1 text-xs", day === "all" ? "border-primary bg-primary text-white" : "hover:border-foreground/30")}>
            {t.all}
          </Link>
          {days.map((d, i) => (
            <Link
              key={d}
              href={link({ day: d })}
              className={cn("rounded-full border px-3 py-1 text-xs", day === d ? "border-primary bg-primary font-semibold text-white" : "hover:border-foreground/30")}
            >
              {dayName(d, i)}
            </Link>
          ))}

          <div className="ml-auto flex flex-wrap gap-2">
            <LinkMenu
              label={<span><span className="text-muted-foreground">{t.genre}:</span> {pickedGenre ? genreLabel(pickedGenre, lang) : t.all}</span>}
              options={[{ href: link({ genre: undefined }), label: t.all }, ...genres.map((g) => ({ href: link({ genre: String(g.id) }), label: genreLabel(g, lang), active: g === pickedGenre }))]}
            />
            <LinkMenu
              label={pickedHall ? hallName(pickedHall, lang) : t.allHalls}
              options={[{ href: link({ hall: undefined }), label: t.allHalls }, ...halls.filter((h) => h.status !== "wip").map((h) => ({ href: link({ hall: String(h.id) }), label: hallName(h, lang), active: String(h.id) === params.hall }))]}
            />
            <LinkMenu
              label={<span><span className="text-muted-foreground">{t.format}:</span> {params.format ?? "IMAX, 3D, 2D"}</span>}
              options={[{ href: link({ format: undefined }), label: t.all }, ...FORMATS.map((f) => ({ href: link({ format: f }), label: f, active: f === params.format }))]}
            />
            <LinkMenu
              label={<span><span className="text-muted-foreground">{t.sort}:</span> {params.sort === "price" ? t.price : t.time}</span>}
              options={[{ href: link({ sort: undefined }), label: t.time }, { href: link({ sort: "price" }), label: t.price }]}
            />
          </div>
        </div>

        {list.length === 0 && <p className="text-muted-foreground">{t.noSessions}</p>}

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {list.map((s) => {
            const movie = s.movie!;
            const title = movieTitle(movie, lang);
            const tag = s.hall?.status === "luxury" && !(s.format ?? "2D").includes("IMAX") ? `VIP • ${t.hall} ${s.hallId}` : `${s.format ?? "2D"} • ${t.hall} ${s.hallId}`;
            return (
              <div key={s.id} className="flex gap-4 rounded-xl border bg-card p-3 transition hover:border-foreground/20">
                <Link href={`/movies/${movie.id}`} className="w-16 shrink-0">
                  <Poster movie={movie} title={title} className="rounded-md" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <Link href={`/movies/${movie.id}`} className="truncate text-sm font-bold uppercase hover:text-primary">{title}</Link>
                  <span className="mt-1 w-fit rounded border px-1.5 py-0.5 text-[10px] text-muted-foreground">{tag}</span>
                  <span className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <ClockIcon className="size-3.5" /> {timeLabel(s)}
                  </span>
                  <div className="mt-auto flex items-center justify-between pt-2">
                    <span className="text-lg font-bold">{s.finalPrice} TJS</span>
                    {!isAdmin && <Link href={`/sessions/${s.id}`} className={buttonVariants({ size: "sm" })}>{t.buyTicket}</Link>}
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
