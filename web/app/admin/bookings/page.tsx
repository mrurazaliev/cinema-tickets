import { api } from "@/shared/api/server";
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
      {bookings.length === 0 && <p className="text-gray-500">—</p>}
      <table className="w-full overflow-hidden rounded-lg bg-white text-sm shadow-sm">
        <thead className="bg-gray-50 text-left">
          <tr>
            <th className="p-3">#</th>
            <th>{t.user}</th>
            <th>{t.movie}</th>
            <th>{t.hall}</th>
            <th>{t.time}</th>
            <th>{t.seats}</th>
            <th>{t.total}</th>
            <th className="p-3 text-right">{t.actions}</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {bookings.map((b) => (
            <tr key={b.id}>
              <td className="p-3">{b.id}</td>
              <td>
                {b.user?.name} <span className="text-gray-400">{b.user?.email}</span>
              </td>
              <td>{b.session.movie?.title}</td>
              <td>{b.session.hall?.name}</td>
              <td>
                <b>{formatTime(b.session.startsAt)}</b> {formatDate(b.session.startsAt, lang)}
              </td>
              <td>{b.seats.join(", ")}</td>
              <td>
                {b.total} {t.somoni}
              </td>
              <td className="p-3">
                <RowActions t={t} id={b.id} onDelete={deleteBooking} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
