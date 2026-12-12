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
