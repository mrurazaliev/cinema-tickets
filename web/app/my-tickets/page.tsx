import Link from "next/link";
import { api } from "@/shared/api/server";
import { requireUser } from "@/features/auth";
import { getLang } from "@/shared/lib/i18n/server";
import { dict } from "@/shared/lib/i18n/dict";
import { formatDate, formatTime, seatLabel } from "@/shared/lib/format";
import { cancelBooking } from "@/features/bookings/actions";
import type { Booking } from "@/shared/api/types";

export default async function MyTicketsPage({ searchParams }: { searchParams: Promise<{ booked?: string }> }) {
  await requireUser();
  const { booked } = await searchParams;
  const lang = await getLang();
  const t = dict[lang];
  const bookings = await api<Booking[]>("/bookings/my");

  return (
    <main className="mx-auto max-w-3xl px-4 py-6">
      <h1 className="mb-4 text-2xl font-bold">{t.myTickets}</h1>
      {booked && <p className="mb-4 rounded bg-green-100 p-3 text-green-800">✅ {t.booked}</p>}
      {bookings.length === 0 && <p className="text-gray-500">{t.noTickets}</p>}

      <ul className="space-y-3">
        {bookings.map((b) => (
          <li key={b.id} className="flex flex-wrap items-center gap-4 rounded-lg border-l-4 border-amber-400 bg-white p-4 shadow-sm">
            <div className="flex-1">
              <Link href={`/movies/${b.session.movieId}`} className="text-lg font-bold hover:underline">
                {b.session.movie?.title}
              </Link>
              <p>
                <b>{formatTime(b.session.startsAt)}</b>, {formatDate(b.session.startsAt, lang)} · {b.session.hall?.name}
              </p>
              <p className="text-sm text-gray-600">{b.seats.map((s) => seatLabel(s, t.row, t.seat)).join("; ")}</p>
            </div>
            <p className="text-lg font-bold">
              {b.total} {t.somoni}
            </p>
            <form action={cancelBooking}>
              <input type="hidden" name="id" value={b.id} />
              <button className="rounded border px-3 py-1 text-sm text-red-600 hover:bg-red-50">{t.cancel}</button>
            </form>
          </li>
        ))}
      </ul>
    </main>
  );
}
