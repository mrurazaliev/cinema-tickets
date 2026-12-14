import { api } from "@/shared/api/server";
import { getT } from "@/shared/lib/i18n/server";
import { deleteHall, saveHall } from "@/features/admin/actions";
import { ErrorBox, Field, Modal, ModalFooter, PageHeader, RowActions, input } from "@/features/admin/components/admin-ui";
import { HallBadge } from "@/features/halls";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import type { Hall } from "@/shared/api/types";

type Props = { searchParams: Promise<{ edit?: string; modal?: string; error?: string; q?: string; moved?: string; cancelled?: string }> };

export default async function AdminHallsPage({ searchParams }: Props) {
  const { edit, modal, error, q, moved, cancelled } = await searchParams;
  const t = await getT();
  const halls = (await api<Hall[]>("/halls")).filter((h) => !q || `${h.name} ${h.features}`.toLowerCase().includes(q.toLowerCase()));
  const current = halls.find((h) => h.id === Number(edit));
  const open = modal === "new" || current;

  return (
    <>
      <PageHeader t={t} title={t.cinemaHalls} subtitle={t.hallsSubtitle} section={t.halls_} base="/admin/halls" q={q} createLabel={t.addHall} />
      <ErrorBox error={error} />
      {(moved || cancelled) && (
        <p className="mb-4 rounded-lg border border-gold/40 bg-gold/10 p-3 text-sm text-gold">
          {t.hallChanged.replace("{moved}", moved ?? "0").replace("{cancelled}", cancelled ?? "0")}
        </p>
      )}
      <Table>
        <TableHeader>
          <tr>
            <TableHead>#</TableHead>
            <TableHead>{t.hall}</TableHead>
            <TableHead>{t.capacity}</TableHead>
            <TableHead>{t.features}</TableHead>
            <TableHead>{t.status}</TableHead>
            <TableHead className="text-right">{t.actions}</TableHead>
          </tr>
        </TableHeader>
        <TableBody>
          {halls.map((h) => (
            <TableRow key={h.id}>
              <TableCell>{String(h.id).padStart(2, "0")}</TableCell>
              <TableCell className="font-medium">{h.name}</TableCell>
              <TableCell className="text-xs">{h.rows * h.seatsPerRow} {t.seats_} ({h.rows} × {h.seatsPerRow})</TableCell>
              <TableCell className="max-w-64 truncate text-xs text-muted-foreground">{h.features}</TableCell>
              <TableCell><HallBadge status={h.status} t={t} full /></TableCell>
              <TableCell><RowActions id={h.id} editHref={`/admin/halls?edit=${h.id}`} onDelete={deleteHall} /></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {open && (
        <Modal title={current ? `${t.editItem}: ${current.name}` : t.addHall} closeHref="/admin/halls">
          <form action={saveHall}>
            {current && <input type="hidden" name="id" value={current.id} />}
            <div className="grid grid-cols-2 gap-4 p-5">
              <Field label={t.hall} className="col-span-2"><input name="name" required defaultValue={current?.name} className={input} /></Field>
              <Field label={t.rows}><input name="rows" type="number" min="1" max="26" required defaultValue={current?.rows ?? 10} className={input} /></Field>
              <Field label={t.seatsPerRow}><input name="seatsPerRow" type="number" min="1" max="30" required defaultValue={current?.seatsPerRow ?? 14} className={input} /></Field>
              <Field label={t.status} className="col-span-2">
                <select name="status" defaultValue={current?.status ?? "normal"} className={input}>
                  <option value="normal">{t.status_normal}</option>
                  <option value="luxury">{t.status_luxury} (×1.5)</option>
                  <option value="wip">{t.status_wip} — {t.bookingClosed}</option>
                </select>
              </Field>
              <Field label={t.features} className="col-span-2"><input name="features" defaultValue={current?.features} placeholder="Dolby Atmos • Recliners" className={input} /></Field>
            </div>
            <ModalFooter cancelHref="/admin/halls" cancel={t.cancelEdit} submit={current ? t.save : t.create} />
          </form>
        </Modal>
      )}
    </>
  );
}
