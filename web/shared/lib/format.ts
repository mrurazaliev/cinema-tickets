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

// "1-5" -> "A5"
export function rowLetter(row: number) {
  return String.fromCharCode(64 + row);
}

export function seatName(seat: string) {
  const [row, num] = seat.split("-").map(Number);
  return `${rowLetter(row)}${num}`;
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

// Names and features of the halls, translated (words we don't know stay as they are)
const hallWords: Record<string, { ru: string; tj: string }> = {
  "IMAX Theater": { ru: "Зал IMAX", tj: "Толори IMAX" },
  "Main Screen": { ru: "Главный зал", tj: "Толори асосӣ" },
  "VIP Lounge": { ru: "VIP-зал", tj: "Толори VIP" },
  "Screen 4": { ru: "Зал 4", tj: "Толори 4" },
  "Dolby Cinema": { ru: "Dolby Cinema", tj: "Dolby Cinema" },
  "Sound Refurbishment": { ru: "Ремонт звука", tj: "Таъмири садо" },
  "4K Laser Projection": { ru: "4K лазерная проекция", tj: "Проексияи лазерии 4K" },
  "Recliners": { ru: "Кресла-реклайнеры", tj: "Курсиҳои реклайнер" },
  "Digital Laser": { ru: "Цифровой лазер", tj: "Лазери рақамӣ" },
  "7.1 Surround": { ru: "Объёмный звук 7.1", tj: "Садои 7.1" },
  "Ultra Recline": { ru: "Ультра-реклайнеры", tj: "Курсиҳои ултра" },
  "Dine-In": { ru: "Еда в зале", tj: "Хӯрок дар толор" },
  "Standard Projection": { ru: "Стандартная проекция", tj: "Проексияи стандартӣ" },
  "Stereo": { ru: "Стерео", tj: "Стерео" },
  "Premium Seats": { ru: "Премиум-кресла", tj: "Курсиҳои премиум" },
  "Booking closed": { ru: "Продажа закрыта", tj: "Фурӯш баста" },
  "Sound system upgrade": { ru: "Обновление звука", tj: "Навсозии садо" },
};

function translateWord(text: string, lang: Lang) {
  return lang === "en" ? text : hallWords[text.trim()]?.[lang] ?? text.trim();
}

export function hallName(hall: { name: string }, lang: Lang) {
  return translateWord(hall.name, lang);
}

export function hallFeatures(hall: { features?: string }, lang: Lang) {
  return (hall.features ?? "").split("•").map((f) => translateWord(f, lang)).join(" • ");
}

// genre name in the chosen language (falls back to the English name)
export function genreLabel(genre: { name: string; nameRu?: string; nameTj?: string }, lang: Lang) {
  return (lang === "ru" ? genre.nameRu : lang === "tj" ? genre.nameTj : "") || genre.name;
}

// the movie's genres as text in the chosen language ("Фантастика • Приключения")
export function movieGenreText(movie: { genre: string; genreIds?: number[] }, genres: { id: number; name: string; nameRu?: string; nameTj?: string }[], lang: Lang) {
  const list = genres.filter((g) => movie.genreIds?.includes(g.id));
  return list.length ? list.map((g) => genreLabel(g, lang)).join(" • ") : movie.genre;
}

// "Зал 2 • Главный зал", but just "Зал 4" when the name already carries the number (no "Зал 4 • Зал 4")
export function hallLabel(hall: { id: number; name: string }, lang: Lang, hallWord: string, sep = " • ") {
  const name = hallName(hall, lang);
  return new RegExp(`(^|\\D)0*${hall.id}(\\D|$)`).test(name) ? name : `${hallWord} ${hall.id}${sep}${name}`;
}
