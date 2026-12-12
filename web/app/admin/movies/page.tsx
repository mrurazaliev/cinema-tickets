import { api } from "@/shared/api/server";
import { getLang } from "@/shared/lib/i18n/server";
import { dict, type Dict } from "@/shared/lib/i18n/dict";
import { dayKey, formatDate, formatTime } from "@/shared/lib/format";
import { createMovieWithShowtime, deleteMovie, saveMovie } from "@/features/admin/actions";
import { ErrorBox, Field, Modal, ModalFooter, PageHeader, Pagination, RowActions, StatusPill, input } from "@/features/admin/components/admin-ui";
import { Poster } from "@/features/movies";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { UploadIcon } from "@/shared/ui/icons";
import type { Genre, Hall, Movie, Session } from "@/shared/api/types";
import Link from "next/link";
import { cn } from "@/shared/lib/utils";
import { genreLabel, movieGenreText } from "@/shared/lib/format";

const AGES = ["0+", "6+", "12+", "16+", "18+"];
const PAGE = 6;

type Props = { searchParams: Promise<{ edit?: string; modal?: string; error?: string; q?: string; page?: string; genre?: string }> };

// checkboxes for the movie's genres (sent as genreIds)
function GenreField({ t, genres, lang, value = [] }: { t: Dict; genres: Genre[]; lang: "ru" | "tj" | "en"; value?: number[] }) {
  return (
    <Field label={t.genre} className="col-span-2">
      <div className="flex flex-wrap gap-2">
        {genres.map((g) => (
          <label key={g.id} className="flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs has-[:checked]:border-primary has-[:checked]:bg-primary/10">
            <input type="checkbox" name="genreIds" value={g.id} defaultChecked={value.includes(g.id)} className="accent-primary" /> {genreLabel(g, lang)}
          </label>
        ))}
      </div>
    </Field>
  );
}

function PosterField({ t, value }: { t: Dict; value?: string }) {
  return (
    <Field label={t.posterImage} className="col-span-2 sm:col-span-1">
      <label className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed text-xs text-muted-foreground hover:border-primary/60">
        <UploadIcon className="size-4" /> {t.uploadPoster}
        <input type="file" name="posterFile" accept="image/*" className="sr-only" />
      </label>
      <input name="poster" defaultValue={value} placeholder={t.orPosterUrl} className={`${input} mt-2 h-8 text-xs`} />
    </Field>
  );
}

export default async function AdminMoviesPage({ searchParams }: Props) {
  const { edit, modal, error, q, page: pageParam, genre } = await searchParams;
  const lang = await getLang();
  const t = dict[lang];
  const [movies, sessions, halls, genres] = await Promise.all([api<Movie[]>("/movies"), api<Session[]>("/sessions?upcoming=1"), api<Hall[]>("/halls"), api<Genre[]>("/genres")]);

  const filtered = movies.filter(
    (m) =>
      (!q || `${m.title} ${m.titleRu} ${m.genre} ${m.description} ${m.descriptionRu} ${m.director} ${m.cast}`.toLowerCase().includes(q.toLowerCase())) &&
      (!genre || (m.genreIds ?? []).includes(Number(genre))),
  );
  const page = Math.max(1, Number(pageParam) || 1);
  const rows = filtered.slice((page - 1) * PAGE, page * PAGE);
  const current = movies.find((m) => m.id === Number(edit));
  const today = dayKey(new Date().toISOString());

  return (
    <>
      <PageHeader t={t} title={t.moviesShowtimes} subtitle={t.adminSubtitle} section={t.moviesShowtimes} base="/admin/movies" q={q} createLabel={t.createNew} />
      <ErrorBox error={error} />

      {/* genre filter */}
      <div className="mb-4 flex flex-wrap gap-2 text-xs">
        {[{ id: 0, label: t.all }, ...genres.map((g) => ({ id: g.id, label: genreLabel(g, lang) }))].map((g) => (
          <Link
            key={g.id}
            href={`/admin/movies?${new URLSearchParams({ ...(q && { q }), ...(g.id && { genre: String(g.id) }) })}`}
            className={cn("rounded-full border px-3 py-1", (Number(genre) || 0) === g.id ? "border-primary bg-primary/10 text-foreground" : "text-muted-foreground hover:text-foreground")}
          >
            {g.label}
          </Link>
        ))}
      </div>

      <Table>
        <TableHeader>
          <tr>
            <TableHead>{t.movie}</TableHead>
            <TableHead>{t.halls_}</TableHead>
            <TableHead>{t.showtimes}</TableHead>
            <TableHead>{t.soldUpcoming}</TableHead>
            <TableHead>{t.basePrice}</TableHead>
            <TableHead>{t.status}</TableHead>
            <TableHead className="text-right">{t.actions}</TableHead>
          </tr>
        </TableHeader>
        <TableBody>
          {rows.map((m) => {
            const own = sessions.filter((s) => s.movieId === m.id);
            const hallIds = [...new Set(own.map((s) => s.hallId))];
            // next day with shows: each time once, with its hall ("10:30 · H6")
            const firstDay = own[0] ? dayKey(own[0].startsAt) : today;
            const times = [...new Set(own.filter((s) => dayKey(s.startsAt) === firstDay).map((s) => `${formatTime(s.startsAt)} · ${t.hallShort}${s.hallId}`))].slice(0, 4);
            const seats = own.reduce((sum, s) => sum + (s.hall ? s.hall.rows * s.hall.seatsPerRow : 0), 0);
            const taken = own.reduce((sum, s) => sum + s.takenSeats.length, 0);
            const sold = seats ? Math.round((taken / seats) * 100) : 0;
            return (
              <TableRow key={m.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="w-10 shrink-0"><Poster movie={m} className="rounded" /></div>
                    <div>
                      <p className="font-medium">{m.title}</p>
                      <p className="text-xs text-muted-foreground">{movieGenreText(m, genres, lang).replaceAll(" • ", " / ")}</p>
                      {m.trailer ? (
                        <a href={`https://www.youtube.com/watch?v=${m.trailer}`} target="_blank" rel="noreferrer" className="text-xs text-primary hover:underline">▶ {t.watchTrailer}</a>
                      ) : (
                        <Link href={`/admin/movies?edit=${m.id}`} className="text-xs text-muted-foreground hover:text-foreground">+ {t.trailerLink}</Link>
                      )}
                      <p className="text-xs text-muted-foreground">{m.duration} {t.min}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {hallIds.map((id) => (
                      <span key={id} title={halls.find((h) => h.id === id)?.name} className="rounded-full border px-2 py-0.5 text-xs">{t.hallShort}{id}</span>
                    ))}
                  </div>
                </TableCell>
                <TableCell className="text-xs">
                  {times.length ? (
                    <>
                      <p className="mb-1 text-muted-foreground">{firstDay === today ? t.today : formatDate(own[0].startsAt, lang)}</p>
                      <div className="flex max-w-56 flex-wrap gap-1">{times.map((x) => <span key={x} className="rounded border px-1.5 py-0.5">{x}</span>)}</div>
                    </>
                  ) : "—"}
                </TableCell>
                <TableCell className="text-xs">
                  <p>{own.length} {t.showsWord}</p>
                  <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-accent"><div className="h-full bg-primary" style={{ width: `${sold}%` }} /></div>
                  <p className="mt-0.5 text-muted-foreground">{sold}% {t.soldWord}</p>
                </TableCell>
                <TableCell>{own[0]?.price ?? "—"} TJS</TableCell>
                <TableCell><StatusPill ok={own.length > 0}>{own.length ? t.active : t.noShows}</StatusPill></TableCell>
                <TableCell><RowActions id={m.id} editHref={`/admin/movies?edit=${m.id}`} onDelete={deleteMovie} /></TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <div className="-mt-px rounded-b-xl border bg-card">
        <Pagination t={t} page={page} pageSize={PAGE} total={filtered.length} href={(p) => `/admin/movies?page=${p}${q ? `&q=${q}` : ""}${genre ? `&genre=${genre}` : ""}`} />
      </div>

      {modal === "new" && (
        <Modal title={t.addMovieShowtime} subtitle={t.addMovieSub} closeHref="/admin/movies">
          <form action={createMovieWithShowtime}>
            <div className="grid grid-cols-2 gap-4 p-5">
              <Field label={t.movieTitle} className="col-span-2 sm:col-span-1"><input name="title" required placeholder="e.g. Interstellar" className={input} /></Field>
              <GenreField t={t} genres={genres} lang={lang} />
              <Field label={`${t.duration} (${t.min})`}><input name="duration" type="number" min="1" defaultValue={120} className={input} /></Field>
              <Field label={t.hall}>
                <select name="hallId" className={input}>
                  {halls.filter((h) => h.status !== "wip").map((h) => <option key={h.id} value={h.id}>{t.hall} {h.id} ({h.name})</option>)}
                </select>
              </Field>
              <Field label={t.date}><input name="date" type="date" defaultValue={today} className={input} /></Field>
              <Field label={t.showtime}><input name="time" type="time" defaultValue="19:30" className={input} /></Field>
              <Field label={`${t.ticketPrice} (TJS)`}><input name="price" type="number" min="0" defaultValue={50} className={input} /></Field>
              <Field label={t.year}><input name="year" type="number" defaultValue={2026} className={input} /></Field>
              <PosterField t={t} />
              <Field label={t.ageRestriction} className="col-span-2 sm:col-span-1">
                <select name="ageLimit" defaultValue="12+" className={input}>{AGES.map((a) => <option key={a}>{a}</option>)}</select>
              </Field>
            </div>
            <ModalFooter cancelHref="/admin/movies" cancel={t.cancelEdit} submit={t.createMovieShowtime} />
          </form>
        </Modal>
      )}

      {current && (
        <Modal title={`${t.editItem}: ${current.title}`} closeHref="/admin/movies">
          <form action={saveMovie}>
            <input type="hidden" name="id" value={current.id} />
            <div className="grid max-h-[65vh] grid-cols-2 gap-4 overflow-y-auto p-5">
              <Field label={t.movieTitle}><input name="title" required defaultValue={current.title} className={input} /></Field>
              <Field label={t.titleRu}><input name="titleRu" defaultValue={current.titleRu} className={input} /></Field>
              <GenreField t={t} genres={genres} lang={lang} value={current.genreIds} />
              <Field label={`${t.duration} (${t.min})`}><input name="duration" type="number" defaultValue={current.duration} className={input} /></Field>
              <Field label={t.year}><input name="year" type="number" defaultValue={current.year} className={input} /></Field>
              <Field label={t.rating}><input name="rating" type="number" step="0.1" min="0" max="10" defaultValue={current.rating} className={input} /></Field>
              <Field label={t.ageRestriction}>
                <select name="ageLimit" defaultValue={current.ageLimit} className={input}>{AGES.map((a) => <option key={a}>{a}</option>)}</select>
              </Field>
              <Field label={t.director}><input name="director" defaultValue={current.director} className={input} /></Field>
              <Field label={t.cast} className="col-span-2"><input name="cast" defaultValue={current.cast} className={input} /></Field>
              <Field label={t.trailerLink} className="col-span-2"><input name="trailer" defaultValue={current.trailer ? `https://www.youtube.com/watch?v=${current.trailer}` : ""} placeholder="https://www.youtube.com/watch?v=..." className={input} /></Field>
              <PosterField t={t} value={current.poster} />
              <Field label={t.description} className="col-span-2"><textarea name="description" rows={2} defaultValue={current.description} className={`${input} h-auto py-2`} /></Field>
              <Field label={t.descriptionRu} className="col-span-2"><textarea name="descriptionRu" rows={2} defaultValue={current.descriptionRu} className={`${input} h-auto py-2`} /></Field>
            </div>
            <ModalFooter cancelHref="/admin/movies" cancel={t.cancelEdit} submit={t.save} />
          </form>
        </Modal>
      )}
    </>
  );
}
