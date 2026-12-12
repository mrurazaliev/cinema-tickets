import Link from "next/link";
import { notFound } from "next/navigation";
import { api, apiOrNull } from "@/shared/api/server";
import { getLang } from "@/shared/lib/i18n/server";
import { dict } from "@/shared/lib/i18n/dict";
import { formatDate, formatTime, hallName, movieTitle } from "@/shared/lib/format";
import { SeatAdmin } from "@/features/admin/components/seat-admin";
import { HallBadge } from "@/features/halls";
import { ChevronLeft } from "@/shared/ui/icons";
import type { Booking, Session } from "@/shared/api/types";

// Admin: seat map of one showtime, block or free seats
export default async function AdminSeatsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lang = await getLang();
  const t = dict[lang];
  const session = await apiOrNull<Session>(`/sessions/${id}`);
  if (!session?.hall || !session.movie) notFound();

  // seat -> who booked it
  const bookings = (await api<Booking[]>("/bookings")).filter((b) => b.sessionId === session.id && b.status !== "cancelled");
  const owners: Record<string, string> = {};
  for (const b of bookings) for (const seat of b.seats) owners[seat] = `${b.user?.name ?? "—"} (#${b.id})`;

  return (
    <>
      <Link href="/admin/sessions" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft className="size-4" /> {t.backToShowtimes}
      </Link>
      <h1 className="text-3xl font-bold tracking-tight">{t.seatControl}: {movieTitle(session.movie, lang)}</h1>
      <p className="mb-6 mt-1 flex flex-wrap items-center gap-2 text-muted-foreground">
        {hallName(session.hall, lang)} <HallBadge status={session.hall.status} t={t} /> • {formatDate(session.startsAt, lang)}, {formatTime(session.startsAt)} •{" "}
        {session.takenSeats.length} / {session.hall.rows * session.hall.seatsPerRow}
      </p>
      <SeatAdmin sessionId={session.id} hall={session.hall} owners={owners} t={t} />
    </>
  );
}
