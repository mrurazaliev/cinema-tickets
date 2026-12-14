import { getLang } from "@/shared/lib/i18n/server";
import { formatTime, hallLabel, hallFeatures, movieTitle } from "@/shared/lib/format";
import Link from "next/link";
import { api } from "@/shared/api/server";
import { getUser } from "@/features/auth";
import { getT } from "@/shared/lib/i18n/server";
import { HallBadge, HallPreview, HallTour } from "@/features/halls";
import { Poster } from "@/features/movies";
import { buttonVariants } from "@/shared/ui/button";
import { LinkMenu } from "@/shared/ui/menu";
import { FilterIcon, PlusIcon, SearchIcon, SeatIcon } from "@/shared/ui/icons";
import { cn } from "@/shared/lib/utils";
import type { Hall, Session } from "@/shared/api/types";

type Props = { searchParams: Promise<{ q?: string; status?: string }> };

export default async function HallsPage({ searchParams }: Props) {
  const { q, status } = await searchParams;
  const t = await getT();
  const lang = await getLang();
  const [all, user, sessions] = await Promise.all([
    api<Hall[]>("/halls"),
    getUser(),
    api<Session[]>("/sessions?recent=1").catch(() => [] as Session[]),
  ]);
  const isAdmin = user?.role === "admin";

  const halls = all.filter(
    (h) => (!q || `${h.name} ${h.features}`.toLowerCase().includes(q.toLowerCase())) && (!status || h.status === status),
  );
  // what each hall shows: the movie on now, otherwise the next one
  const now = Date.now();
  const playing = new Map<number, { session: Session; now: boolean }>();
  for (const s of [...sessions].sort((a, b) => a.startsAt.localeCompare(b.startsAt))) {
    if (!s.movie || playing.has(s.hallId)) continue;
    const start = new Date(s.startsAt).getTime();
    if (start + s.movie.duration * 60_000 < now) continue;
    playing.set(s.hallId, { session: s, now: start <= now });
  }

  const statusLabel = status ? t[`status_${status as Hall["status"]}`] : t.allStatuses;

  return (
    <main className="mx-auto max-w-7xl px-4 py-8">
      <nav className="mb-4 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">{t.home}</Link> / <span className="text-foreground">{t.cinemaHalls}</span>
      </nav>

      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-3 text-3xl font-bold tracking-tight md:text-4xl">
            {t.cinemaHalls}
            <span className="rounded-full border px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
              {all.length} {t.hallsTotal}
            </span>
          </h1>
          <p className="mt-2 text-muted-foreground">{t.manageHalls}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <form className="relative">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input name="q" defaultValue={q} placeholder={t.searchHalls} className="h-9 w-56 rounded-lg border bg-card pl-9 pr-3 text-sm outline-none focus:border-primary/60" />
            {status && <input type="hidden" name="status" value={status} />}
          </form>
          <LinkMenu
            label={<span className="flex items-center gap-1.5"><FilterIcon className="size-3.5" /> {statusLabel}</span>}
            options={[
              { href: "/halls", label: t.allStatuses },
              ...(["normal", "luxury", "wip"] as const).map((s) => ({ href: `/halls?status=${s}`, label: t[`status_${s}`], active: s === status })),
            ]}
          />
          {isAdmin && (
            <Link href="/admin/halls?modal=new" className={cn(buttonVariants({ variant: "secondary", size: "sm" }), "bg-foreground text-background hover:bg-foreground/90")}>
              <PlusIcon className="size-4" /> {t.addHall}
            </Link>
          )}
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {halls.map((h) => (
          <div key={h.id} className={cn("flex flex-col gap-4 rounded-2xl border bg-card p-5 transition hover:border-white/15", h.status === "luxury" && "border-gold/25", h.status === "wip" && "opacity-80")}>
            <div className="space-y-2">
              <h2 className="text-base font-semibold">
                {hallLabel(h, lang, t.hall, " — ")}
              </h2>
              <HallBadge status={h.status} t={t} />
            </div>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <SeatIcon className="size-4" /> {h.rows * h.seatsPerRow} {t.seats_} • {h.rows} × {h.seatsPerRow} {t.grid}
            </p>
            <HallTour
              hall={h}
              title={hallLabel(h, lang, t.hall)}
              movie={playing.get(h.id)?.session.movie ? { title: movieTitle(playing.get(h.id)!.session.movie!, lang), poster: playing.get(h.id)!.session.movie!.poster } : undefined}
              t={t}
            >
              <HallPreview
                hall={h}
                label={h.name.includes("IMAX") ? "IMAX SCREEN" : h.status === "luxury" ? "VIP SCREEN" : t.screen.toUpperCase()}
                note={h.status === "wip" ? t.underMaintenance : undefined}
              />
            </HallTour>
            {(() => {
              const p = playing.get(h.id);
              if (!p?.session.movie) return null;
              return (
                <Link href={`/booking/${p.session.id}`} className="flex items-center gap-3 rounded-xl border bg-background/40 p-2 transition hover:border-primary/40">
                  <Poster movie={p.session.movie} title={movieTitle(p.session.movie, lang)} className="w-10 shrink-0 rounded-md" />
                  <span className="min-w-0">
                    <span className="block text-[11px] uppercase tracking-wide text-muted-foreground">
                      {p.now ? t.nowInHall : `${t.nextInHall} • ${formatTime(p.session.startsAt)}`}
                    </span>
                    <span className="block truncate text-sm font-semibold">{movieTitle(p.session.movie, lang)}</span>
                  </span>
                </Link>
              );
            })()}
            <p className="text-sm text-muted-foreground">{hallFeatures(h, lang)}</p>
            <p className="text-sm text-muted-foreground">{h.status === "luxury" ? t.luxuryTier : h.status === "wip" ? t.bookingClosed : t.standardPricing}</p>
            <div className="mt-auto grid grid-cols-2 gap-2">
              <Link href={`/halls/${h.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                {h.status === "wip" ? t.viewDetails : t.viewLayout}
              </Link>
              {isAdmin ? (
                <Link href={`/admin/halls?edit=${h.id}`} className={buttonVariants({ variant: "secondary", size: "sm" })}>
                  {t.manage}
                </Link>
              ) : h.status === "wip" ? (
                // WIP: booking closed, the button is off
                <span aria-disabled className={cn(buttonVariants({ variant: "secondary", size: "sm" }), "pointer-events-none text-zinc-500")}>{t.bookingClosed}</span>
              ) : (
                <Link href={`/halls/${h.id}#showtimes`} className={buttonVariants({ size: "sm" })}>
                  {t.buyTickets}
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
