import Link from "next/link";
import QRCode from "qrcode";
import { api } from "@/shared/api/server";
import { getUser } from "@/features/auth";
import { guestBookings } from "@/shared/api/guest";
import { getLang } from "@/shared/lib/i18n/server";
import { dict } from "@/shared/lib/i18n/dict";
import { formatTime, movieTitle, rowLetter, seatName, TIME_ZONE, hallName, hallFeatures } from "@/shared/lib/format";
import { cancelBooking } from "@/features/bookings/actions";
import { Poster } from "@/features/movies";
import { SearchIcon } from "@/shared/ui/icons";
import { cn } from "@/shared/lib/utils";
import type { Booking } from "@/shared/api/types";

const locales = { ru: "ru-RU", tj: "tg-TJ", en: "en-GB" };
type Tab = "upcoming" | "past" | "cancelled";

// "2-14", "2-15" -> [{ row: "B", seats: "14, 15" }]
function groupSeats(seats: string[]) {
  const rows = new Map<number, number[]>();
  for (const s of seats) {
    const [r, n] = s.split("-").map(Number);
    rows.set(r, [...(rows.get(r) ?? []), n]);
  }
  return [...rows.entries()].map(([r, nums]) => ({ row: rowLetter(r), seats: nums.sort((a, b) => a - b).map((n) => String(n).padStart(2, "0")).join(", ") }));
}

const bookingCode = (b: Booking) => `KN-${String(b.id).padStart(4, "0")}-${String(b.seats.length).padStart(2, "0")}`;

type Props = { searchParams: Promise<{ booked?: string; reserved?: string; tab?: string; q?: string }> };

export default async function MyTicketsPage({ searchParams }: Props) {
  const user = await getUser();
  const { booked, reserved, tab: tabParam, q } = await searchParams;
  const tab: Tab = tabParam === "past" || tabParam === "cancelled" ? tabParam : "upcoming";
  const lang = await getLang();
  const t = dict[lang];
  // logged in: the account's bookings; guest: the bookings made in this browser
  const all = user ? await api<Booking[]>("/bookings/my") : await guestBookings();

  const now = Date.now();
  const groups: Record<Tab, Booking[]> = {
    upcoming: all.filter((b) => b.status === "active" && new Date(b.session.startsAt).getTime() > now),
    past: all.filter((b) => b.status === "active" && new Date(b.session.startsAt).getTime() <= now),
    cancelled: all.filter((b) => b.status !== "active"), // cancelled + expired reservations
  };
  // seats moved / booking cancelled because the hall was changed
  const changed = all.filter((b) => b.notice && new Date(b.session.startsAt).getTime() > now);
  const noticeText = (b: Booking) => {
    if (!b.notice) return "";
    const from = b.notice.from.map(seatName).join(", ");
    const to = (b.notice.to ?? []).map(seatName).join(", ");
    return (b.notice.type === "hall-moved" ? t.noticeMoved : t.noticeCancelled).replace("{from}", from).replace("{to}", to);
  };
  const list = groups[tab].filter((b) => !q || movieTitle(b.session.movie!, lang).toLowerCase().includes(q.toLowerCase()));

  const qrs = await Promise.all(
    list.map((b) => QRCode.toString(`KINO|${bookingCode(b)}|${b.session.id}|${b.seats.join(",")}`, { type: "svg", margin: 1, color: { dark: "#000", light: "#fff" } })),
  );

  const when = (iso: string) =>
    `${new Intl.DateTimeFormat(locales[lang], { weekday: "short", month: "short", day: "numeric", timeZone: TIME_ZONE }).format(new Date(iso))} • ${formatTime(iso)}`;

  const tabs: [Tab, string][] = [["upcoming", t.upcoming], ["past", t.past], ["cancelled", t.cancelled]];

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="mb-6 flex items-center gap-3 text-3xl font-bold">
        {t.myTickets}
        <span className="rounded-full border px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
          {groups.upcoming.length} {t.upcoming.toLowerCase()}
        </span>
      </h1>

      {reserved && <p className="mb-6 rounded-xl border border-gold/40 bg-gold/10 p-4 text-gold">✓ {t.reservedMsg}</p>}
      {changed.length > 0 && <p className="mb-6 rounded-xl border border-primary/40 bg-primary/10 p-4 text-primary">⚠ {t.noticeBanner}</p>}
      {booked && <p className="mb-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-emerald-300">✓ {t.booked}</p>}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-lg border bg-card p-1 text-sm">
          {tabs.map(([key, label]) => (
            <Link key={key} href={`/tickets?tab=${key}`} className={cn("rounded-md px-3 py-1.5", tab === key ? "bg-accent font-medium" : "text-muted-foreground hover:text-foreground")}>
              {label}
              {key !== "cancelled" && ` (${groups[key].length})`}
            </Link>
          ))}
        </div>
        <form className="relative">
          <input type="hidden" name="tab" value={tab} />
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input name="q" defaultValue={q} placeholder={t.searchTickets} className="h-9 w-60 rounded-lg border bg-card pl-9 pr-3 text-sm outline-none focus:border-primary/60" />
        </form>
      </div>

      {list.length === 0 && <p className="text-muted-foreground">{t.noTickets}</p>}

      <ul className="space-y-4">
        {list.map((b, i) => {
          const s = b.session;
          const movie = s.movie!;
          const title = movieTitle(movie, lang);
          const rows = groupSeats(b.seats);
          const code = bookingCode(b);
          return (
            <li key={b.id} className={cn("flex flex-col overflow-hidden rounded-2xl border bg-card sm:flex-row", tab !== "upcoming" && "opacity-60")}>
              <div className="flex flex-1 gap-5 p-5">
                <div className="w-24 shrink-0">
                  <Poster movie={movie} title={title} className="rounded-lg" />
                </div>
                <div className="min-w-0 space-y-3">
                  <span className="inline-block rounded bg-gold/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-gold">{t.admitOne}</span>
                  <Link href={`/movies/${movie.id}`} className="block text-xl font-bold hover:text-primary">
                    {title} ({s.format})
                  </Link>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="rounded-md border px-2 py-1">{t.hall} {s.hallId} • {s.hall && hallName(s.hall, lang)}</span>
                    <span className="rounded-md border px-2 py-1">{when(s.startsAt)}</span>
                    {rows.map((r) => (
                      <span key={r.row} className="rounded-md border px-2 py-1">{t.rowWord} {r.row} • {t.seatsWord} {r.seats}</span>
                    ))}
                    {b.seats.length > 2 && <span className="rounded-md border px-2 py-1">{b.seats.length} {t.tickets_}</span>}
                    {b.status === "expired" ? (
                      <span className="rounded-md border px-2 py-1 font-semibold">{t.expired}</span>
                    ) : b.payment === "cash" ? (
                      <span className="rounded-md border border-gold/50 bg-gold/10 px-2 py-1 font-semibold text-gold">{t.payAtCinema}</span>
                    ) : b.payment ? (
                      <span className="rounded-md border px-2 py-1">
                        {t.paidBy}: {{ card: t.payCard, alif: t.payAlif, dc: t.payDc }[b.payment]}
                      </span>
                    ) : (
                      <span className="rounded-md border border-gold/50 bg-gold/10 px-2 py-1 font-semibold text-gold">
                        {t.notPaid}
                        {b.expiresAt && b.status === "active" && ` • ${t.reservedUntil} ${when(b.expiresAt)}`}
                      </span>
                    )}
                  </div>
                  {b.notice && <p className="rounded-md border border-primary/40 bg-primary/10 px-3 py-2 text-xs text-primary">⚠ {noticeText(b)}</p>}
                  <div className="flex flex-wrap items-center gap-4 border-t pt-3 text-xs text-muted-foreground">
                    <span>
                      {t.bookingId.toUpperCase()}: <b className="text-foreground">#{code}</b>
                    </span>
                    <span>{b.total} TJS</span>
                    {tab === "upcoming" && !b.payment && (
                      <Link href={`/checkout?booking=${b.id}`} className="rounded-md bg-primary px-3 py-1 font-semibold text-white hover:brightness-110">
                        {t.payNow} {b.total} TJS
                      </Link>
                    )}
                    {/* paid online: can't be cancelled; cash and reservations can, until the show */}
                    {tab === "upcoming" && (!b.payment || b.payment === "cash") && (
                      <form action={cancelBooking}>
                        <input type="hidden" name="id" value={b.id} />
                        <button className="text-primary hover:underline">{t.cancel}</button>
                      </form>
                    )}
                  </div>
                </div>
              </div>

              {/* perforated edge */}
              <div className="relative hidden w-px border-l-2 border-dashed sm:block">
                <span className="absolute -left-3 -top-3 size-6 rounded-full border bg-background" />
                <span className="absolute -bottom-3 -left-3 size-6 rounded-full border bg-background" />
              </div>

              <div className="flex w-full flex-col items-center justify-center gap-2 border-t border-dashed p-5 text-center sm:w-56 sm:border-t-0">
                {b.payment ? (
                  <>
                    <div className="size-20 overflow-hidden rounded-md bg-white p-1 [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: qrs[i] }} />
                    <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{t.scanAtEntrance}</p>
                  </>
                ) : (
                  <p className="grid size-20 place-items-center rounded-md border border-dashed p-2 text-[10px] text-muted-foreground">{t.payToGetQr}</p>
                )}
                <p className="text-xs font-bold uppercase">
                  {t.hall} {s.hallId} • {rows.map((r) => `${t.rowWord} ${r.row} • ${t.seatsWord} ${r.seats}`).join(" / ")}
                </p>
                <p className="text-[10px] text-muted-foreground">BOOKING: {code}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
