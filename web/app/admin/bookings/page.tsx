import { api } from "@/shared/api/server";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { getLang } from "@/shared/lib/i18n/server";
import { dict } from "@/shared/lib/i18n/dict";
import { formatDate, formatTime } from "@/shared/lib/format";
import { deleteBooking } from "@/features/admin/actions";
import { ErrorBox, RowActions } from "@/features/admin/components/admin-ui";
import type { Booking } from "@/shared/api/types";

export default async function AdminBookingsPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const lang = await getLang();
  const t = dict[lang];
  const bookings = await api<Booking[]>("/bookings");

  return (
    <>
      <ErrorBox error={error} />
      {bookings.length === 0 && <p className="text-muted-foreground">—</p>}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead >#</TableHead>
            <TableHead>{t.user}</TableHead>
            <TableHead>{t.movie}</TableHead>
            <TableHead>{t.hall}</TableHead>
            <TableHead>{t.time}</TableHead>
            <TableHead>{t.seats}</TableHead>
            <TableHead>{t.total}</TableHead>
            <TableHead className="text-right">{t.actions}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {bookings.map((b) => (
            <TableRow key={b.id}>
              <TableCell >{b.id}</TableCell>
              <TableCell>
                {b.user?.name} <span className="text-muted-foreground">{b.user?.email}</span>
              </TableCell>
              <TableCell>{b.session.movie?.title}</TableCell>
              <TableCell>{b.session.hall?.name}</TableCell>
              <TableCell>
                <b>{formatTime(b.session.startsAt)}</b> {formatDate(b.session.startsAt, lang)}
              </TableCell>
              <TableCell>{b.seats.join(", ")}</TableCell>
              <TableCell>
                {b.total} {t.somoni}
              </TableCell>
              <TableCell >
                <RowActions t={t} id={b.id} onDelete={deleteBooking} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </>
  );
}
