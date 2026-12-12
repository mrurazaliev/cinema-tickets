import { api } from "@/shared/api/server";
import { getLang } from "@/shared/lib/i18n/server";
import { dict } from "@/shared/lib/i18n/dict";
import { formatDate, formatTime, toInputDate } from "@/shared/lib/format";
import { saveSession, deleteSession } from "@/features/admin/actions";
import { ErrorBox, Field, FormBox, RowActions, SaveButton, input } from "@/features/admin/components/admin-ui";
import { HallBadge } from "@/features/halls";
import type { Hall, Movie, Session } from "@/shared/api/types";

type Props = { searchParams: Promise<{ edit?: string; error?: string }> };

export default async function AdminSessionsPage({ searchParams }: Props) {
  const { edit, error } = await searchParams;
  const lang = await getLang();
  const t = dict[lang];
  const [sessions, movies, halls] = await Promise.all([
    api<Session[]>("/sessions"),
    api<Movie[]>("/movies"),
    api<Hall[]>("/halls"),
  ]);
  const current = sessions.find((s) => s.id === Number(edit));

  return (
    <>
      <ErrorBox error={error} />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <table className="h-fit w-full overflow-hidden rounded-lg bg-white text-sm shadow-sm">
          <thead className="bg-gray-50 text-left">
            <tr>
              <th className="p-3">#</th>
              <th>{t.movie}</th>
              <th>{t.hall}</th>
              <th>{t.time}</th>
              <th>{t.price}</th>
              <th>{t.seats}</th>
              <th className="p-3 text-right">{t.actions}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {sessions.map((s) => (
              <tr key={s.id} className={s.id === current?.id ? "bg-amber-50" : ""}>
                <td className="p-3">{s.id}</td>
                <td>{s.movie?.title}</td>
                <td className="space-x-1">
                  <span>{s.hall?.name}</span>
                  {s.hall && <HallBadge status={s.hall.status} t={t} />}
                </td>
                <td>
                  <b>{formatTime(s.startsAt)}</b> {formatDate(s.startsAt, lang)}
                </td>
                <td>
                  {s.finalPrice} {t.somoni}
                </td>
                <td>
                  {s.takenSeats.length}/{s.hall ? s.hall.rows * s.hall.seatsPerRow : 0}
                </td>
                <td className="p-3">
                  <RowActions t={t} id={s.id} editHref={`/admin/sessions?edit=${s.id}`} onDelete={deleteSession} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <FormBox t={t} editing={!!current} listHref="/admin/sessions">
          <form key={current?.id ?? "new"} action={saveSession} className="space-y-2">
            {current && <input type="hidden" name="id" value={current.id} />}
            <Field label={t.movie}>
              <select name="movieId" required defaultValue={current?.movieId} className={input}>
                {movies.map((m) => (
                  <option key={m.id} value={m.id}>{m.title}</option>
                ))}
              </select>
            </Field>
            <Field label={t.hall}>
              <select name="hallId" required defaultValue={current?.hallId} className={input}>
                {halls.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name} ({t[`status_${h.status}`]})
                  </option>
                ))}
              </select>
            </Field>
            <Field label={`${t.startsAt} (Dushanbe)`}>
              <input name="startsAt" type="datetime-local" required defaultValue={current ? toInputDate(current.startsAt) : undefined} className={input} />
            </Field>
            <Field label={`${t.basePrice}, ${t.somoni}`}>
              <input name="price" type="number" min="0" required defaultValue={current?.price ?? 40} className={input} />
            </Field>
            <p className="text-xs text-gray-500">{t.luxuryNote}</p>
            <SaveButton t={t} editing={!!current} />
          </form>
        </FormBox>
      </div>
    </>
  );
}
