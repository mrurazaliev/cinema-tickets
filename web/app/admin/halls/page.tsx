import { api } from "@/shared/api/server";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { getT } from "@/shared/lib/i18n/server";
import { saveHall, deleteHall } from "@/features/admin/actions";
import { ErrorBox, Field, FormBox, RowActions, SaveButton, input } from "@/features/admin/components/admin-ui";
import { HallBadge } from "@/features/halls";
import type { Hall } from "@/shared/api/types";

type Props = { searchParams: Promise<{ edit?: string; error?: string }> };

export default async function AdminHallsPage({ searchParams }: Props) {
  const { edit, error } = await searchParams;
  const t = await getT();
  const halls = await api<Hall[]>("/halls");
  const current = halls.find((h) => h.id === Number(edit));

  return (
    <>
      <ErrorBox error={error} />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead >#</TableHead>
              <TableHead>{t.hall}</TableHead>
              <TableHead>{t.rows}</TableHead>
              <TableHead>{t.seatsPerRow}</TableHead>
              <TableHead>{t.status}</TableHead>
              <TableHead className="text-right">{t.actions}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {halls.map((h) => (
              <TableRow key={h.id} className={h.id === current?.id ? "bg-primary/10" : ""}>
                <TableCell >{h.id}</TableCell>
                <TableCell>{h.name}</TableCell>
                <TableCell>{h.rows}</TableCell>
                <TableCell>{h.seatsPerRow}</TableCell>
                <TableCell><HallBadge status={h.status} t={t} /></TableCell>
                <TableCell >
                  <RowActions t={t} id={h.id} editHref={`/admin/halls?edit=${h.id}`} onDelete={deleteHall} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        <FormBox t={t} editing={!!current} listHref="/admin/halls">
          <form key={current?.id ?? "new"} action={saveHall} className="space-y-2">
            {current && <input type="hidden" name="id" value={current.id} />}
            <Field label={t.hall}><input name="name" required defaultValue={current?.name} className={input} /></Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label={t.rows}><input name="rows" type="number" min="1" max="30" required defaultValue={current?.rows ?? 8} className={input} /></Field>
              <Field label={t.seatsPerRow}><input name="seatsPerRow" type="number" min="1" max="30" required defaultValue={current?.seatsPerRow ?? 10} className={input} /></Field>
            </div>
            <Field label={t.status}>
              <select name="status" defaultValue={current?.status ?? "normal"} className={input}>
                <option value="normal">{t.status_normal}</option>
                <option value="wip">{t.status_wip}</option>
                <option value="luxury">{t.status_luxury}</option>
              </select>
            </Field>
            <SaveButton t={t} editing={!!current} />
          </form>
        </FormBox>
      </div>
    </>
  );
}
