import QRCode from "qrcode";
import { formatTime, hallName, isVipSeat, movieGenreText, movieTitle, rowLetter, seatName, TIME_ZONE } from "@/shared/lib/format";
import type { Dict, Lang } from "@/shared/lib/i18n/dict";
import type { Booking, Genre } from "@/shared/api/types";
import type { TicketData } from "./components/ticket-face";

const locales = { ru: "ru-RU", tj: "tg-TJ", en: "en-GB" };
const PAID_ONLINE = ["card", "alif", "dc"];

export const bookingCode = (b: Booking) => `KN-${String(b.id).padStart(4, "0")}-${String(b.seats.length).padStart(2, "0")}`;

// seat moved / booking cancelled because the admin made the hall smaller
export function noticeText(b: Booking, t: Dict) {
  if (!b.notice) return "";
  const from = b.notice.from.map(seatName).join(", ");
  const to = (b.notice.to ?? []).map(seatName).join(", ");
  return (b.notice.type === "hall-moved" ? t.noticeMoved : t.noticeCancelled).replace("{from}", from).replace("{to}", to);
}

// Booking -> what the ticket card shows (translated, QR made here on the server)
export async function toTicket(b: Booking, t: Dict, lang: Lang, genres: Genre[]): Promise<TicketData> {
  const s = b.session;
  const movie = s.movie!;
  const hall = s.hall!;
  const code = bookingCode(b);
  const fmt = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locales[lang], { ...o, timeZone: TIME_ZONE }).format(new Date(iso));
  const when = (iso: string) => `${fmt(iso, { weekday: "short", month: "short", day: "numeric" })} • ${formatTime(iso)}`;
  const upcoming = b.status === "active" && new Date(s.startsAt).getTime() > Date.now();
  const hasQr = b.status === "active" && !!b.payment;
  const paymentLabel = b.payment ? ({ card: t.payCard, alif: t.payAlif, dc: t.payDc, cash: t.payAtCinema } as Record<string, string>)[b.payment] : t.notPaid;

  const status =
    b.status === "cancelled" ? t.cancelled
    : b.status === "expired" ? t.expired
    : !b.payment ? `${t.notPaid}${b.expiresAt ? ` • ${t.reservedUntil} ${when(b.expiresAt)}` : ""}`
    : b.payment === "cash" ? t.payAtCinema
    : `${t.paidBy}: ${paymentLabel}`;

  return {
    id: b.id,
    code,
    movie,
    title: movieTitle(movie, lang),
    meta: `${movieGenreText(movie, genres, lang)} • ${s.format}`,
    when: when(s.startsAt),
    hallLabel: `${t.hall} ${hall.id} • ${hallName(hall, lang)}`,
    format: s.format,
    seatBadges: b.seats.map((seat) => {
      const [row, num] = seat.split("-").map(Number);
      return `${t.row} ${rowLetter(row)} • ${t.seat} ${num}`;
    }),
    qr: hasQr ? await QRCode.toString(`KINO|${code}|${s.id}|${b.seats.join(",")}`, { type: "svg", margin: 1, color: { dark: "#000", light: "#fff" } }) : null,
    paid: !!b.payment,
    status,
    statusTone: b.status !== "active" ? "muted" : !b.payment || b.payment === "cash" ? "gold" : "primary",
    notice: b.notice ? noticeText(b, t) : undefined,
    total: b.total,
    lines: b.seats.map((seat) => {
      const row = Number(seat.split("-")[0]);
      const vip = isVipSeat(hall, row);
      return { label: `${seatName(seat)}${vip ? " • VIP" : ""}`, price: vip ? s.vipPrice : s.price };
    }),
    contact: b.name || "—",
    phone: b.phone || "",
    paymentLabel,
    bookedOn: fmt(b.createdAt, { day: "numeric", month: "short", year: "numeric" }),
    canPay: upcoming && !b.payment,
    // paid online: can't be cancelled; cash and reservations can, until the show
    canCancel: upcoming && !PAID_ONLINE.includes(b.payment ?? ""),
  };
}
