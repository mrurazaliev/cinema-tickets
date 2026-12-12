import Link from "next/link";
import { api } from "@/shared/api/server";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { getT } from "@/shared/lib/i18n/server";
import { saveMovie, deleteMovie } from "@/features/admin/actions";
import { ErrorBox, Field, FormBox, RowActions, SaveButton, input } from "@/features/admin/components/admin-ui";
import type { Movie } from "@/shared/api/types";

type Props = { searchParams: Promise<{ edit?: string; error?: string }> };

export default async function AdminMoviesPage({ searchParams }: Props) {
  const { edit, error } = await searchParams;
  const t = await getT();
  const movies = await api<Movie[]>("/movies");
  const current = movies.find((m) => m.id === Number(edit));

  return (
    <>
      <ErrorBox error={error} />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead >#</TableHead>
              <TableHead>{t.title}</TableHead>
              <TableHead>{t.genre}</TableHead>
              <TableHead>{t.year}</TableHead>
              <TableHead>{t.rating}</TableHead>
              <TableHead className="text-right">{t.actions}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {movies.map((m) => (
              <TableRow key={m.id} className={m.id === current?.id ? "bg-primary/10" : ""}>
                <TableCell >{m.id}</TableCell>
                <TableCell>
                  <Link href={`/movies/${m.id}`} className="font-medium hover:text-primary">{m.title}</Link>
                </TableCell>
                <TableCell>{m.genre}</TableCell>
                <TableCell>{m.year}</TableCell>
                <TableCell>{m.rating}</TableCell>
                <TableCell >
                  <RowActions t={t} id={m.id} editHref={`/admin/movies?edit=${m.id}`} onDelete={deleteMovie} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        <FormBox t={t} editing={!!current} listHref="/admin/movies">
          {/* key resets the form when switching between items */}
          <form key={current?.id ?? "new"} action={saveMovie} className="space-y-2">
            {current && <input type="hidden" name="id" value={current.id} />}
            <Field label={t.title}><input name="title" required defaultValue={current?.title} className={input} /></Field>
            <Field label={t.genre}><input name="genre" defaultValue={current?.genre} className={input} /></Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label={t.year}><input name="year" type="number" defaultValue={current?.year ?? 2026} className={input} /></Field>
              <Field label={`${t.duration}, ${t.min}`}><input name="duration" type="number" defaultValue={current?.duration ?? 90} className={input} /></Field>
              <Field label={t.age}><input name="ageLimit" defaultValue={current?.ageLimit ?? "12+"} className={input} /></Field>
              <Field label={t.rating}><input name="rating" type="number" step="0.1" min="0" max="10" defaultValue={current?.rating ?? 7} className={input} /></Field>
            </div>
            <Field label={t.poster}><input name="poster" type="url" defaultValue={current?.poster} className={input} /></Field>
            <Field label={t.description}><textarea name="description" rows={3} defaultValue={current?.description} className={input} /></Field>
            <SaveButton t={t} editing={!!current} />
          </form>
        </FormBox>
      </div>
    </>
  );
}
