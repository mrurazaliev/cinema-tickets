import Link from "next/link";
import { api } from "@/shared/api/server";
import { guestBookings } from "@/shared/api/guest";
import { getUser } from "@/features/auth";
import { getLang } from "@/shared/lib/i18n/server";
import { dict } from "@/shared/lib/i18n/dict";
import { movieTitle } from "@/shared/lib/format";
import { TicketFace, TicketWallet } from "@/features/bookings";
import { toTicket } from "@/features/bookings/tickets";
import { LinkTabs } from "@/shared/ui/tabs";
import { buttonVariants } from "@/shared/ui/button";
import { SearchIcon } from "@/shared/ui/icons";
import type { Booking, Genre } from "@/shared/api/types";

type Tab = "upcoming" | "past" | "cancelled";
type Props = { searchParams: Promise<{ booked?: string; reserved?: string; tab?: string; q?: string }> };

export default async function MyTicketsPage({ searchParams }: Props) {
  const { booked, reserved, tab: tabParam, q } = await searchParams;
  const tab: Tab = tabParam === "past" || tabParam === "cancelled" ? tabParam : "upcoming";
  const lang = await getLang();
  const t = dict[lang];
  const user = await getUser();
  // logged in: the account's bookings; guest: the bookings made in this browser
  const [all, genres] = await Promise.all([user ? api<Booking[]>("/bookings/my") : guestBookings(), api<Genre[]>("/genres")]);

  const now = Date.now();
  const groups: Record<Tab, Booking[]> = {
    // soonest show first
    upcoming: all.filter((b) => b.status === "active" && new Date(b.session.startsAt).getTime() > now).sort((a, b) => a.session.startsAt.localeCompare(b.session.startsAt)),
    past: all.filter((b) => b.status === "active" && new Date(b.session.startsAt).getTime() <= now),
    cancelled: all.filter((b) => b.status !== "active"), // cancelled + expired reservations
  };
  const changed = all.filter((b) => b.notice && new Date(b.session.startsAt).getTime() > now);
  const list = groups[tab].filter((b) => !q || movieTitle(b.session.movie!, lang).toLowerCase().includes(q.toLowerCase()));
  const tickets = await Promise.all(list.map((b) => toTicket(b, t, lang, genres)));

  return (
    <main className="mx-auto max-w-6xl overflow-x-clip px-4 py-8">
      <h1 className="text-3xl font-bold tracking-tight md:text-4xl">{t.myTickets}</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {groups.upcoming.length} {t.upcomingScreenings}
      </p>

      <div className="mt-6 space-y-3">
        {reserved && <p className="rounded-xl border border-gold/40 bg-gold/10 p-4 text-sm text-gold">✓ {t.reservedMsg}</p>}
        {booked && <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">✓ {t.booked}</p>}
        {changed.length > 0 && <p className="rounded-xl border border-primary/40 bg-primary/10 p-4 text-sm text-rose-300">⚠ {t.noticeBanner}</p>}
        {!user && (
          <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">
            {t.guestTicketsNote} <Link href="/login?next=/tickets" className="font-medium text-primary hover:underline">{t.signIn}</Link>
          </p>
        )}
      </div>

      <div className="my-6 flex flex-wrap items-center justify-between gap-3">
        <LinkTabs
          items={(["upcoming", "past", "cancelled"] as const).map((key) => ({
            href: `/tickets?tab=${key}`,
            label: `${{ upcoming: t.upcoming, past: t.past, cancelled: t.cancelled }[key]}${key !== "cancelled" ? ` (${groups[key].length})` : ""}`,
            active: tab === key,
          }))}
        />
        <form className="relative">
          <input type="hidden" name="tab" value={tab} />
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input name="q" defaultValue={q} placeholder={t.searchTickets} className="h-10 w-60 rounded-lg border bg-card pl-9 pr-3 text-sm outline-none focus:border-primary/60" />
        </form>
      </div>

      {tickets.length === 0 && (
        <div className="rounded-2xl border bg-card p-10 text-center">
          <p className="text-muted-foreground">{t.noTickets}</p>
          <Link href="/movies" className={buttonVariants({ className: "mt-4" })}>{t.getTicketsNow}</Link>
        </div>
      )}

      {/* hall changes on upcoming tickets */}
      {tab === "upcoming" && tickets.some((x) => x.notice) && (
        <ul className="mb-4 space-y-2">
          {tickets.filter((x) => x.notice).map((x) => (
            <li key={x.id} className="rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 text-xs text-rose-300">⚠ #{x.code}: {x.notice}</li>
          ))}
        </ul>
      )}

      {tab === "upcoming" && tickets.length > 0 ? (
        <TicketWallet tickets={tickets} t={t} />
      ) : (
        <ul className="mx-auto max-w-[640px] space-y-4">
          {tickets.map((ticket) => (
            <li key={ticket.id} className="opacity-70">
              <TicketFace ticket={ticket} t={t} />
              {ticket.notice && <p className="mt-1 text-xs text-rose-300">⚠ {ticket.notice}</p>}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
