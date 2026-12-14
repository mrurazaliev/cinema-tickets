import { api } from "@/shared/api/server";
import { getLang } from "@/shared/lib/i18n/server";
import { dict } from "@/shared/lib/i18n/dict";
import { formatDate, formatTime, seatName } from "@/shared/lib/format";
import { deleteBooking } from "@/features/admin/actions";
import { ErrorBox, PageHeader, Pagination, RowActions, StatusPill } from "@/features/admin/components/admin-ui";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import type { Booking } from "@/shared/api/types";

const PAGE = 15;

export default async function AdminBookingsPage({ searchParams }: { searchParams: Promise<{ error?: string; q?: string; page?: string }> }) {
  const { error, q, page: pageParam } = await searchParams;
  const lang = await getLang();
  const t = dict[lang];
  const all = await api<Booking[]>("/bookings");
  // hide the generated "box office" sales unless searched
  const bookings = all.filter((b) => (q ? `${b.name} ${b.phone} ${b.user?.name} ${b.user?.email} ${b.session.movie?.title}`.toLowerCase().includes(q.toLowerCase()) : b.userId !== 3));
  const page = Math.max(1, Number(pageParam) || 1);
  const rows = bookings.slice((page - 1) * PAGE, page * PAGE);

  return (
    <>
      <PageHeader t={t} title={t.bookings} subtitle={t.adminSubtitle} section={t.bookings} base="/admin/bookings" q={q} />
      <ErrorBox error={error} />
      <Table>
        <TableHeader>
          <tr>
            <TableHead>#</TableHead>
            <TableHead>{t.user}</TableHead>
            <TableHead>{t.movie}</TableHead>
            <TableHead>{t.time}</TableHead>
            <TableHead>{t.seats}</TableHead>
            <TableHead>{t.total}</TableHead>
            <TableHead>{t.status}</TableHead>
            <TableHead className="text-right">{t.actions}</TableHead>
          </tr>
        </TableHeader>
        <TableBody>
          {rows.map((b) => (
            <TableRow key={b.id}>
              <TableCell>{b.id}</TableCell>
              <TableCell>
                {b.name || b.user?.name} <span className="text-xs text-muted-foreground">{b.phone || b.user?.phone} • {b.userId ? b.user?.email : t.guest}</span>
              </TableCell>
              <TableCell>{b.session.movie?.title} <span className="text-xs text-muted-foreground">• {b.session.hall?.name}</span></TableCell>
              <TableCell><b>{formatTime(b.session.startsAt)}</b> <span className="text-muted-foreground">{formatDate(b.session.startsAt, lang)}</span></TableCell>
              <TableCell className="max-w-48 truncate text-xs">{b.seats.map(seatName).join(", ")}</TableCell>
              <TableCell>{b.total} TJS</TableCell>
              <TableCell className="space-x-1"><StatusPill ok={b.status === "active"}>{b.status === "cancelled" ? t.cancelled : b.status === "expired" ? t.expired : t.active}</StatusPill>{b.status === "active" && !b.payment && <StatusPill ok={false}>{t.notPaid}</StatusPill>}{b.status === "active" && b.payment === "cash" && <StatusPill ok={false}>{t.payAtCinema}</StatusPill>}</TableCell>
              <TableCell><RowActions id={b.id} onDelete={deleteBooking} /></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <div className="-mt-px rounded-b-xl border bg-card">
        <Pagination t={t} page={page} pageSize={PAGE} total={bookings.length} href={(p) => `/admin/bookings?page=${p}${q ? `&q=${q}` : ""}`} />
      </div>
    </>
  );
}
