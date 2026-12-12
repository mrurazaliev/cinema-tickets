import type { Lang } from "./i18n/dict";

const locales: Record<Lang, string> = { ru: "ru-RU", tj: "tg-TJ", en: "en-GB" };
export const TIME_ZONE = "Asia/Dushanbe";

export function formatTime(iso: string) {
  return new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit", timeZone: TIME_ZONE }).format(new Date(iso));
}

export function formatDate(iso: string, lang: Lang) {
  return new Intl.DateTimeFormat(locales[lang], { day: "numeric", month: "long", weekday: "short", timeZone: TIME_ZONE }).format(new Date(iso));
}

// "2026-12-12" in Dushanbe time, used to group sessions by day
export function dayKey(iso: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(new Date(iso));
}

// value for <input type="datetime-local"> in Dushanbe time
export function toInputDate(iso: string) {
  const d = new Date(new Date(iso).getTime() + 5 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 16);
}

// "1-5" -> row 1, seat 5
export function seatLabel(seat: string, rowWord: string, seatWord: string) {
  const [row, num] = seat.split("-");
  return `${rowWord} ${row}, ${seatWord} ${num}`;
}

// "1-5" -> "A5"
export function rowLetter(row: number) {
  return String.fromCharCode(64 + row);
}

export function seatName(seat: string) {
  const [row, num] = seat.split("-").map(Number);
  return `${rowLetter(row)}${num}`;
}

// "Hall 01 • IMAX Theater"
export function hallLabel(hall: { id: number; name: string }) {
  return `Hall ${String(hall.id).padStart(2, "0")} • ${hall.name}`;
}

// 166 -> "2h 46m"
export function formatDuration(min: number) {
  return `${Math.floor(min / 60)}h ${String(min % 60).padStart(2, "0")}m`;
}

// movie title / description in the current language (TJ uses Russian text)
export function movieTitle(movie: { title: string; titleRu?: string }, lang: Lang) {
  return lang !== "en" && movie.titleRu ? movie.titleRu : movie.title;
}

export function movieDescription(movie: { description: string; descriptionRu?: string }, lang: Lang) {
  return lang !== "en" && movie.descriptionRu ? movie.descriptionRu : movie.description;
}

// same rule as the server: luxury hall = all VIP, normal hall = last 2 rows VIP
export function isVipSeat(hall: { status: string; rows: number }, row: number) {
  return hall.status === "luxury" || (hall.rows >= 6 && row > hall.rows - 2);
}
