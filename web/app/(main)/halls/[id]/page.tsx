import { getUser } from "@/features/auth/session";
import Link from "next/link";
import { notFound } from "next/navigation";
import { api, apiOrNull } from "@/shared/api/server";
import { getLang } from "@/shared/lib/i18n/server";
import { dict } from "@/shared/lib/i18n/dict";
import { dayKey, formatDuration, formatTime, isVipSeat, movieTitle, rowLetter, TIME_ZONE, hallLabel, hallName, hallFeatures, genreLabel } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { HallBadge } from "@/features/halls";
import { Poster } from "@/features/movies";
import { buttonVariants } from "@/shared/ui/button";
import { ChevronLeft, ScreenIcon, SeatIcon, StarIcon, WrenchIcon } from "@/shared/ui/icons";
import type { Hall, Session, Genre } from "@/shared/api/types";

const locales = { ru: "ru-RU", tj: "tg-TJ", en: "en-GB" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ day?: string }> };

export default async function HallPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { day } = await searchParams;
  const lang = await getLang();
  const t = dict[lang];
  const isAdmin = (await getUser())?.role === "admin";

  const [hall, genres] = await Promise.all([apiOrNull<Hall>(`/halls/${id}`), api<Genre[]>("/genres")]);
  if (!hall) notFound();
  const sessions = (await api<Session[]>(`/sessions?hallId=${id}&upcoming=1`)).filter((s) => s.bookable || hall.status === "wip");

  const today = dayKey(new Date().toISOString());
  const days = [...new Set(sessions.map((s) => dayKey(s.startsAt)))].slice(0, 5);
  const current = day && days.includes(day) ? day : days[0];
  const list = sessions.filter((s) => dayKey(s.startsAt) === current);
  const todayCount = sessions.filter((s) => dayKey(s.startsAt) === today).length;
  const next = sessions[0];

  // movie -> its showtimes that day
  const byMovie = new Map<number, Session[]>();
  for (const s of list) byMovie.set(s.movieId, [...(byMovie.get(s.movieId) ?? []), s]);

  const fmt = (d: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locales[lang], { ...o, timeZone: TIME_ZONE }).format(new Date(`${d}T12:00:00+05:00`));
  const small = hall.seatsPerRow > 10;

  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      <Link href="/halls" className={buttonVariants({ variant: "outline", size: "sm" })}>
        <ChevronLeft className="size-4" /> {t.backToHalls}
      </Link>
      <nav className="my-4 text-sm text-muted-foreground">
        <Link href="/halls" className="hover:text-foreground">{t.halls}</Link> / <span className="text-foreground">{hallLabel(hall, lang, t.hall, " ")}</span>
      </nav>

      {hall.status === "wip" && (
        <div role="status" className="mb-6 flex items-start gap-3 rounded-xl border border-zinc-700 bg-zinc-900/80 p-4 text-sm">
          <WrenchIcon className="mt-0.5 size-5 shrink-0 text-zinc-400" />
          <div>
            <p className="font-semibold">{t.underMaintenance}</p>
            <p className="text-muted-foreground">{t.maintenance}. {t.bookingClosed}.</p>
          </div>
        </div>
      )}

      <section className="grid gap-8 rounded-2xl border bg-card p-6 lg:grid-cols-[1fr_380px] lg:p-8">
        <div className="space-y-4">
          <span className="inline-block rounded-full border px-2.5 py-0.5 text-[11px] uppercase tracking-wide text-muted-foreground">
            {hall.status === "luxury" ? t.premiumHall : t.standardHall} • {t.screen} {hall.id}
          </span>
          <h1 className="flex flex-wrap items-center gap-3 text-3xl font-bold md:text-4xl">
            {hallLabel(hall, lang, t.hall, ": ")}
            <HallBadge status={hall.status} t={t} />
          </h1>
          <div className="flex flex-wrap gap-2 text-sm">
            <span className="flex items-center gap-2 rounded-lg border px-3 py-1.5">
              <SeatIcon className="size-4 text-muted-foreground" /> {t.capacity}: {hall.rows * hall.seatsPerRow} {t.seats_} ({hall.rows}×{hall.seatsPerRow})
            </span>
            <span className="flex items-center gap-2 rounded-lg border px-3 py-1.5">
              <ScreenIcon className="size-4 text-muted-foreground" /> {t.features}: {hallFeatures(hall, lang)}
            </span>
          </div>
          <p className="max-w-2xl text-muted-foreground">
            {hall.status === "wip" ? t.maintenance : hall.status === "luxury" ? t.luxuryTier : t.standardPricing}
          </p>

          {/* quick facts, so the left side isn't empty next to the seat map */}
          <div className="grid gap-3 pt-2 sm:grid-cols-2">
            <div className="rounded-xl border bg-background/40 p-4">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">{t.nextShowtime}</p>
              {next ? (
                <Link href={`/movies/${next.movieId}`} className="mt-1 block font-semibold hover:text-primary">
                  {next.movie && movieTitle(next.movie, lang)}
                  <span className="block text-sm font-normal text-muted-foreground">{dayKey(next.startsAt) === today ? t.today : fmt(dayKey(next.startsAt), { weekday: "short", day: "numeric", month: "short" })}, {formatTime(next.startsAt)}</span>
                </Link>
              ) : (
                <p className="mt-1 text-sm text-muted-foreground">{t.noSessions}</p>
              )}
            </div>
            <div className="rounded-xl border bg-background/40 p-4">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">{t.freeSeatsNext}</p>
              <p className="mt-1 text-2xl font-bold">{next ? hall.rows * hall.seatsPerRow - next.takenSeats.length : "—"} <span className="text-sm font-normal text-muted-foreground">/ {hall.rows * hall.seatsPerRow}</span></p>
            </div>
            <div className="rounded-xl border bg-background/40 p-4">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">{t.showsToday}</p>
              <p className="mt-1 text-2xl font-bold">{todayCount}</p>
            </div>
            <div className="rounded-xl border bg-background/40 p-4">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">{t.regularTicket} / {t.vipTicket}</p>
              <p className="mt-1 text-2xl font-bold">{next ? (hall.status === "luxury" ? `${next.vipPrice}` : `${next.price} / ${next.vipPrice}`) : "—"} <span className="text-sm font-normal text-muted-foreground">TJS</span></p>
            </div>
          </div>
        </div>

        {/* live seat preview of the next showtime */}
        <div className="rounded-xl border bg-background/50 p-4">
          <div className="mx-auto h-1.5 w-3/4 rounded-[50%/100%_100%_0_0] bg-gold/80 shadow-[0_4px_20px_rgb(245_158_11/0.5)]" />
          <p className="mb-3 mt-1 text-center text-[10px] tracking-widest text-gold">[ {t.screen.toUpperCase()} ]</p>
          <div className="mx-auto w-fit space-y-1">
            {Array.from({ length: hall.rows }, (_, r) => (
              <div key={r} className="flex items-center gap-1">
                <span className="w-3 text-[9px] text-muted-foreground">{rowLetter(r + 1)}</span>
                {Array.from({ length: hall.seatsPerRow }, (_, s) => {
                  const seat = `${r + 1}-${s + 1}`;
                  const taken = next?.takenSeats.includes(seat);
                  const vip = isVipSeat(hall, r + 1) && hall.status !== "luxury";
                  return (
                    <span
                      key={s}
                      className={cn(
                        "grid place-items-center rounded-[3px] font-medium",
                        small ? "size-2.5" : "h-4 w-6 text-[8px]",
                        taken ? "bg-primary/40 text-primary" : vip || hall.status === "luxury" ? "border border-gold/60 bg-gold/20 text-gold" : "bg-zinc-600 text-zinc-300",
                      )}
                    >
                      {!small && `${rowLetter(r + 1)}${s + 1}`}
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="mt-3 flex justify-center gap-4 text-[10px] text-muted-foreground">
            <span className="flex items-center gap-1"><i className="size-2 rounded-full bg-zinc-400" /> {t.available}</span>
            <span className="flex items-center gap-1"><i className="size-2 rounded-full bg-primary" /> {t.reserved}</span>
            <span className="flex items-center gap-1"><i className="size-2 rounded-full bg-gold" /> {t.vipRecliner}</span>
          </div>
        </div>
      </section>

      <div id="showtimes" className="mb-4 mt-10 flex scroll-mt-20 flex-wrap items-center gap-3">
        <h2 className="text-xl font-bold">{t.upcomingInHall}</h2>
        <span className="rounded-full border px-2.5 py-0.5 text-xs text-muted-foreground">
          {todayCount} {t.screeningsToday}
        </span>
      </div>
      <div className="mb-5 flex flex-wrap gap-2">
        {days.map((d) => (
          <Link
            key={d}
            href={`/halls/${hall.id}?day=${d}#showtimes`}
            className={cn("rounded-lg border px-3 py-1.5 text-sm", d === current ? "border-primary/60 bg-primary/15" : "hover:border-foreground/30")}
          >
            {d === today ? t.today : fmt(d, { weekday: "short" })}, {fmt(d, { month: "short", day: "numeric" })}
          </Link>
        ))}
      </div>

      {list.length === 0 && <p className="text-muted-foreground">{hall.status === "wip" ? t.bookingClosed : t.noSessions}</p>}

      <div className="grid gap-4 lg:grid-cols-2">
        {[...byMovie.values()].map((items) => {
          const movie = items[0].movie!;
          const title = movieTitle(movie, lang);
          return (
            <div key={movie.id} className="flex items-center gap-4 rounded-xl border bg-card p-4">
              <Link href={`/movies/${movie.id}`} className="w-16 shrink-0">
                <Poster movie={movie} title={title} className="rounded-md" />
              </Link>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold uppercase">{title}</p>
                <p className="text-xs text-muted-foreground">
                  {genres.filter((g) => movie.genreIds?.includes(g.id)).map((g) => genreLabel(g, lang)).join(" • ")} • {formatDuration(movie.duration)} • {movie.ageLimit}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {items.map((s) => (
                    <Link key={s.id} href={`/booking/${s.id}`} className="rounded-md border px-2.5 py-1 text-xs hover:border-primary">
                      {formatTime(s.startsAt)}
                    </Link>
                  ))}
                </div>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-2 sm:flex-row sm:items-center">
                <span className="font-bold">{items[0].finalPrice} TJS</span>
                {items[0].bookable && !isAdmin && (
                  <Link href={`/booking/${items[0].id}`} className={buttonVariants({ size: "sm" })}>{t.buyTickets}</Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}
