import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { api, apiOrNull } from "@/shared/api/server";
import { getUser } from "@/features/auth";
import { guestBookings } from "@/shared/api/guest";
import { getLang } from "@/shared/lib/i18n/server";
import { dict } from "@/shared/lib/i18n/dict";
import { formatDate, formatTime, hallName, isVipSeat, movieTitle, rowLetter } from "@/shared/lib/format";
import { PaymentForm } from "@/features/sessions";
import { Poster } from "@/features/movies";
import type { Booking, Session } from "@/shared/api/types";

// Step 2 of booking: order summary + payment method
export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ session?: string; seats?: string; booking?: string }> }) {
  const params = await searchParams;
  // no login needed: guests book with name + phone only
  const user = await getUser();
  if (user?.role === "admin") redirect("/admin");
  const lang = await getLang();
  const t = dict[lang];

  // paying a reservation from My tickets (?booking=id), or new seats from the seat map (?session=&seats=)
  const reservation = params.booking ? (user ? await api<Booking[]>("/bookings/my") : await guestBookings()).find((b) => b.id === Number(params.booking)) : undefined;
  if (params.booking && (!reservation || reservation.payment || reservation.status !== "active")) redirect("/tickets");
  const session = reservation ? reservation.session : await apiOrNull<Session>(`/sessions/${params.session}`);
  if (!session?.movie || !session.hall) notFound();
  const seats = reservation ? reservation.seats : (params.seats ?? "").split(",").filter((s) => /^\d+-\d+$/.test(s));
  if (seats.length === 0) redirect(`/booking/${session.id}`);

  const { movie, hall } = session;
  const title = movieTitle(movie, lang);
  const priceOf = (seat: string) => (isVipSeat(hall, Number(seat.split("-")[0])) ? session.vipPrice : session.price);
  const total = seats.reduce((sum, seat) => sum + priceOf(seat), 0);

  return (
    <main className="mx-auto grid max-w-5xl gap-6 px-4 py-8 lg:grid-cols-[1fr_360px]">
      <section className="rounded-2xl border bg-card p-6">
        <Link href={`/booking/${session.id}`} className="text-sm text-muted-foreground hover:text-foreground">← {t.selectedSeats}</Link>
        <h1 className="mb-6 mt-2 text-2xl font-bold">{t.payment}</h1>
        <PaymentForm sessionId={session.id} seats={seats} total={reservation?.total ?? total} t={t} bookingId={reservation?.id} contact={{ name: user?.name ?? "", phone: user?.phone ?? "" }} guest={!user} />
      </section>

      <aside className="h-fit space-y-4 rounded-2xl border bg-card p-6">
        <p className="font-semibold">{t.orderSummary}</p>
        <div className="flex gap-4">
          <div className="w-16 shrink-0"><Poster movie={movie} title={title} className="rounded-md" /></div>
          <div className="space-y-1 text-sm">
            <p className="font-bold">{title}</p>
            <p className="text-muted-foreground">{hallName(hall, lang)} • {session.format}</p>
            <p className="text-muted-foreground">{formatDate(session.startsAt, lang)}, {formatTime(session.startsAt)}</p>
          </div>
        </div>
        <div className="space-y-1 border-y border-dashed py-4 text-sm">
          {seats.map((seat) => {
            const [row, num] = seat.split("-").map(Number);
            return (
              <p key={seat} className="flex justify-between">
                <span>{t.row} {rowLetter(row)} • {t.seat} {num}{isVipSeat(hall, row) ? " • VIP" : ""}</span>
                <span>{priceOf(seat)} TJS</span>
              </p>
            );
          })}
        </div>
        <p className="flex items-center justify-between">
          <span className="font-semibold">{t.totalPrice}</span>
          <span className="text-2xl font-bold">{total} TJS</span>
        </p>
      </aside>
    </main>
  );
}
