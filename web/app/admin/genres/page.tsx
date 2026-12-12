import { api } from "@/shared/api/server";
import { getT } from "@/shared/lib/i18n/server";
import { deleteGenre, saveGenre } from "@/features/admin/actions";
import { ErrorBox, Field, Modal, ModalFooter, PageHeader, RowActions, input } from "@/features/admin/components/admin-ui";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import type { Genre, Movie } from "@/shared/api/types";

type Props = { searchParams: Promise<{ edit?: string; modal?: string; error?: string; q?: string }> };

export default async function AdminGenresPage({ searchParams }: Props) {
  const { edit, modal, error, q } = await searchParams;
  const t = await getT();
  const [all, movies] = await Promise.all([api<Genre[]>("/genres"), api<Movie[]>("/movies")]);
  const genres = all.filter((g) => !q || `${g.name} ${g.nameRu} ${g.nameTj}`.toLowerCase().includes(q.toLowerCase()));
  const current = all.find((g) => g.id === Number(edit));
  const count = (id: number) => movies.filter((m) => m.genreIds?.includes(id)).length;

  return (
    <>
      <PageHeader t={t} title={t.genres} subtitle={t.genresSubtitle} section={t.genres} base="/admin/genres" q={q} createLabel={t.addGenre} />
      <ErrorBox error={error} />
      <Table>
        <TableHeader>
          <tr>
            <TableHead>#</TableHead>
            <TableHead>{t.nameEn}</TableHead>
            <TableHead>{t.nameRu}</TableHead>
            <TableHead>{t.nameTj}</TableHead>
            <TableHead>{t.moviesCount}</TableHead>
            <TableHead className="text-right">{t.actions}</TableHead>
          </tr>
        </TableHeader>
        <TableBody>
          {genres.map((g) => (
            <TableRow key={g.id}>
              <TableCell>{g.id}</TableCell>
              <TableCell className="font-medium">{g.name}</TableCell>
              <TableCell>{g.nameRu}</TableCell>
              <TableCell>{g.nameTj}</TableCell>
              <TableCell>{count(g.id)}</TableCell>
              <TableCell><RowActions id={g.id} editHref={`/admin/genres?edit=${g.id}`} onDelete={deleteGenre} /></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {(modal === "new" || current) && (
        <Modal title={current ? `${t.editItem}: ${current.name}` : t.addGenre} closeHref="/admin/genres">
          <form action={saveGenre}>
            {current && <input type="hidden" name="id" value={current.id} />}
            <div className="grid gap-4 p-5">
              <Field label={t.nameEn}><input name="name" required defaultValue={current?.name} placeholder="Horror" className={input} /></Field>
              <Field label={t.nameRu}><input name="nameRu" defaultValue={current?.nameRu} placeholder="Ужасы" className={input} /></Field>
              <Field label={t.nameTj}><input name="nameTj" defaultValue={current?.nameTj} placeholder="Даҳшатнок" className={input} /></Field>
            </div>
            <ModalFooter cancelHref="/admin/genres" cancel={t.cancelEdit} submit={current ? t.save : t.create} />
          </form>
        </Modal>
      )}
    </>
  );
}
