import Link from "next/link";
import { api } from "@/shared/api/server";
import { getLang } from "@/shared/lib/i18n/server";
import { dict } from "@/shared/lib/i18n/dict";
import { formatDate, formatTime, toInputDate } from "@/shared/lib/format";
import { deleteSession, saveSession } from "@/features/admin/actions";
import { ErrorBox, Field, Modal, ModalFooter, PageHeader, Pagination, RowActions, input } from "@/features/admin/components/admin-ui";
import { HallBadge } from "@/features/halls";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import type { Hall, Movie, Session } from "@/shared/api/types";

const FORMATS = ["2D", "3D", "IMAX 2D", "IMAX 3D", "Dolby 2D"];
const PAGE = 15;

type Props = { searchParams: Promise<{ edit?: string; modal?: string; error?: string; q?: string; page?: string }> };

export default async function AdminSessionsPage({ searchParams }: Props) {
  const { edit, modal, error, q, page: pageParam } = await searchParams;
  const lang = await getLang();
  const t = dict[lang];
  const [all, movies, halls] = await Promise.all([api<Session[]>("/sessions?upcoming=1"), api<Movie[]>("/movies"), api<Hall[]>("/halls")]);

  const sessions = all.filter((s) => !q || `${s.movie?.title} ${s.hall?.name}`.toLowerCase().includes(q.toLowerCase()));
  const page = Math.max(1, Number(pageParam) || 1);
  const rows = sessions.slice((page - 1) * PAGE, page * PAGE);
  const current = all.find((s) => s.id === Number(edit));
  const open = modal === "new" || current;

  return (
    <>
      <PageHeader t={t} title={t.showtimes} subtitle={t.adminSubtitle} section={t.showtimes} base="/admin/sessions" q={q} createLabel={t.createNew} />
      <ErrorBox error={error} />
      <Table>
        <TableHeader>
          <tr>
            <TableHead>#</TableHead>
            <TableHead>{t.movie}</TableHead>
            <TableHead>{t.hall}</TableHead>
            <TableHead>{t.time}</TableHead>
            <TableHead>{t.format}</TableHead>
            <TableHead>{t.price}</TableHead>
            <TableHead>{t.capacity}</TableHead>
            <TableHead className="text-right">{t.actions}</TableHead>
          </tr>
        </TableHeader>
        <TableBody>
          {rows.map((s) => (
            <TableRow key={s.id}>
              <TableCell>{s.id}</TableCell>
              <TableCell className="font-medium">{s.movie?.title}</TableCell>
              <TableCell>
                <span className="mr-2">{s.hall?.name}</span>
                {s.hall && <HallBadge status={s.hall.status} t={t} />}
              </TableCell>
              <TableCell><b>{formatTime(s.startsAt)}</b> <span className="text-muted-foreground">{formatDate(s.startsAt, lang)}</span></TableCell>
              <TableCell className="text-xs">{s.format}{s.subtitles ? " • SUB" : ""}</TableCell>
              <TableCell>{s.finalPrice} TJS</TableCell>
              <TableCell className="text-xs">
                <Link href={`/admin/sessions/${s.id}`} className="rounded-md border px-2 py-1 hover:border-primary hover:text-primary">
                  {s.takenSeats.length} / {s.hall ? s.hall.rows * s.hall.seatsPerRow : 0} • {t.seatControl}
                </Link>
              </TableCell>
              <TableCell><RowActions id={s.id} editHref={`/admin/sessions?edit=${s.id}&page=${page}`} onDelete={deleteSession} /></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <div className="-mt-px rounded-b-xl border bg-card">
        <Pagination t={t} page={page} pageSize={PAGE} total={sessions.length} href={(p) => `/admin/sessions?page=${p}${q ? `&q=${q}` : ""}`} />
      </div>

      {open && (
        <Modal title={current ? t.editItem : t.createNew} closeHref="/admin/sessions">
          <form action={saveSession}>
            {current && <input type="hidden" name="id" value={current.id} />}
            <div className="grid grid-cols-2 gap-4 p-5">
              <Field label={t.movie} className="col-span-2">
                <select name="movieId" required defaultValue={current?.movieId} className={input}>
                  {movies.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
                </select>
              </Field>
              <Field label={t.hall} className="col-span-2">
                <select name="hallId" required defaultValue={current?.hallId} className={input}>
                  {halls.map((h) => <option key={h.id} value={h.id}>{h.name} ({t[`status_${h.status}`]})</option>)}
                </select>
              </Field>
              <Field label={`${t.startsAt} (Dushanbe)`}>
                <input name="startsAt" type="datetime-local" required defaultValue={current ? toInputDate(current.startsAt) : undefined} className={input} />
              </Field>
              <Field label={`${t.basePrice}, TJS`}><input name="price" type="number" min="0" required defaultValue={current?.price ?? 50} className={input} /></Field>
              <Field label={t.format}>
                <select name="format" defaultValue={current?.format ?? "2D"} className={input}>{FORMATS.map((f) => <option key={f}>{f}</option>)}</select>
              </Field>
              <label className="flex items-center gap-2 self-end pb-2 text-sm">
                <input type="checkbox" name="subtitles" defaultChecked={current?.subtitles} className="size-4 accent-primary" /> {t.subtitlesLabel}
              </label>
              <p className="col-span-2 text-xs text-gold">★ {t.luxuryNote} · VIP</p>
            </div>
            <ModalFooter cancelHref="/admin/sessions" cancel={t.cancelEdit} submit={current ? t.save : t.create} />
          </form>
        </Modal>
      )}
    </>
  );
}
