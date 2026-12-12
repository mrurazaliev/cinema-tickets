import { api } from "@/shared/api/server";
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
        <table className="h-fit w-full overflow-hidden rounded-lg bg-white text-sm shadow-sm">
          <thead className="bg-gray-50 text-left">
            <tr>
              <th className="p-3">#</th>
              <th>{t.hall}</th>
              <th>{t.rows}</th>
              <th>{t.seatsPerRow}</th>
              <th>{t.status}</th>
              <th className="p-3 text-right">{t.actions}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {halls.map((h) => (
              <tr key={h.id} className={h.id === current?.id ? "bg-amber-50" : ""}>
                <td className="p-3">{h.id}</td>
                <td>{h.name}</td>
                <td>{h.rows}</td>
                <td>{h.seatsPerRow}</td>
                <td><HallBadge status={h.status} t={t} /></td>
                <td className="p-3">
                  <RowActions t={t} id={h.id} editHref={`/admin/halls?edit=${h.id}`} onDelete={deleteHall} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>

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
