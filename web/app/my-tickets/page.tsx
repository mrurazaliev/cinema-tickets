import Link from "next/link";
import { api } from "@/shared/api/server";
import { requireUser } from "@/features/auth";
import { getLang } from "@/shared/lib/i18n/server";
import { dict } from "@/shared/lib/i18n/dict";
import { formatDate, formatTime, seatLabel } from "@/shared/lib/format";
import { cancelBooking } from "@/features/bookings/actions";
import { Poster } from "@/features/movies";
import { Button } from "@/shared/ui/button";
import type { Booking } from "@/shared/api/types";

export default async function MyTicketsPage({ searchParams }: { searchParams: Promise<{ booked?: string }> }) {
  await requireUser();
  const { booked } = await searchParams;
  const lang = await getLang();
  const t = dict[lang];
  const bookings = await api<Booking[]>("/bookings/my");

  return (
    <main className="mx-auto max-w-4xl px-4 py-6">
      <h1 className="mb-6 font-display text-4xl font-bold uppercase tracking-wide">{t.myTickets}</h1>
      {booked && (
        <p className="mb-6 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-emerald-300">✓ {t.booked}</p>
      )}
      {bookings.length === 0 && <p className="text-muted-foreground">{t.noTickets}</p>}

      <ul className="space-y-4">
        {bookings.map((b) => (
          <li key={b.id} className="flex overflow-hidden rounded-xl border bg-card">
            <div className="flex flex-1 gap-4 p-4">
              {b.session.movie && (
                <div className="w-16 shrink-0">
                  <Poster movie={b.session.movie} className="p-1 [&>span:not(:first-child)]:hidden" />
                </div>
              )}
              <div className="space-y-1">
                <Link href={`/movies/${b.session.movieId}`} className="font-display text-xl font-bold uppercase hover:text-primary">
                  {b.session.movie?.title}
                </Link>
                <p className="text-sm">
                  <span className="font-display text-lg text-primary">{formatTime(b.session.startsAt)}</span>{" "}
                  <span className="text-muted-foreground">
                    {formatDate(b.session.startsAt, lang)} · {b.session.hall?.name}
                  </span>
                </p>
                <p className="text-sm text-muted-foreground">{b.seats.map((s) => seatLabel(s, t.row, t.seat)).join(" · ")}</p>
              </div>
            </div>

            <div className="relative w-px border-l border-dashed">
              <span className="absolute -left-2 -top-2 size-4 rounded-full bg-background" />
              <span className="absolute -bottom-2 -left-2 size-4 rounded-full bg-background" />
            </div>

            <div className="flex w-36 flex-col items-center justify-center gap-2 p-4">
              <span className="font-display text-2xl font-bold">
                {b.total} <span className="text-sm">{t.somoni}</span>
              </span>
              <span className="text-[10px] uppercase tracking-widest text-muted-foreground">#{String(b.id).padStart(6, "0")}</span>
              <form action={cancelBooking}>
                <input type="hidden" name="id" value={b.id} />
                <Button variant="destructive" size="sm">{t.cancel}</Button>
              </form>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
