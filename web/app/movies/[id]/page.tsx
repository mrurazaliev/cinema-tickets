import Link from "next/link";
import { notFound } from "next/navigation";
import { api, apiOrNull } from "@/shared/api/server";
import { getLang } from "@/shared/lib/i18n/server";
import { dict } from "@/shared/lib/i18n/dict";
import { Poster } from "@/features/movies";
import { SessionCard } from "@/features/sessions";
import type { Movie, Session } from "@/shared/api/types";

export default async function MoviePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lang = await getLang();
  const t = dict[lang];

  const movie = await apiOrNull<Movie>(`/movies/${id}`);
  if (!movie) notFound();
  const sessions = await api<Session[]>(`/sessions?movieId=${id}&upcoming=1`);

  const info = [
    [t.rating, `⭐ ${movie.rating}`],
    [t.year, movie.year],
    [t.genre, movie.genre],
    [t.duration, `${movie.duration} ${t.min}`],
    [t.age, movie.ageLimit],
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 py-6">
      <Link href="/" className="text-sm underline">
        {t.back}
      </Link>

      <div className="mt-4 grid gap-6 rounded-lg bg-white p-6 shadow-sm md:grid-cols-[220px_1fr]">
        <Poster movie={movie} />
        <div>
          <h1 className="text-3xl font-bold">{movie.title}</h1>
          <table className="mt-4 text-sm">
            <tbody>
              {info.map(([label, value]) => (
                <tr key={String(label)}>
                  <td className="py-1 pr-6 font-semibold">{label}:</td>
                  <td>{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <h2 className="mt-6 text-lg font-bold">{t.about}</h2>
          <p className="text-gray-700">{movie.description}</p>
        </div>
      </div>

      <h2 className="mb-4 mt-8 text-lg font-bold">{t.sessions}</h2>
      {sessions.length === 0 && <p className="text-gray-500">{t.noSessions}</p>}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
        {sessions.map((s) => (
          <SessionCard key={s.id} session={s} t={t} lang={lang} />
        ))}
      </div>
    </main>
  );
}
