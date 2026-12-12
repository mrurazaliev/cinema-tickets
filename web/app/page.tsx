import Link from "next/link";
import { api } from "@/shared/api/server";
import { getLang } from "@/shared/lib/i18n/server";
import { dict } from "@/shared/lib/i18n/dict";
import { dayKey, formatDate } from "@/shared/lib/format";
import { Poster } from "@/features/movies";
import { SessionCard } from "@/features/sessions";
import { HallBadge } from "@/features/halls";
import type { Hall, Movie, Session } from "@/shared/api/types";

export default async function HomePage({ searchParams }: { searchParams: Promise<{ day?: string }> }) {
  const { day } = await searchParams;
  const lang = await getLang();
  const t = dict[lang];

  const [movies, sessions, halls] = await Promise.all([
    api<Movie[]>("/movies"),
    api<Session[]>("/sessions?upcoming=1"),
    api<Hall[]>("/halls"),
  ]);

  const days = [...new Set(sessions.map((s) => dayKey(s.startsAt)))];
  const shown = day ? sessions.filter((s) => dayKey(s.startsAt) === day) : sessions;

  return (
    <main className="mx-auto max-w-6xl px-4 py-6">
      {/* top: movie strip */}
      <section className="rounded-lg bg-white p-4 shadow-sm">
        <h2 className="mb-3 text-lg font-bold">{t.newMovies}</h2>
        <div className="flex gap-4 overflow-x-auto pb-2">
          {movies.map((m) => (
            <Link key={m.id} href={`/movies/${m.id}`} className="w-32 shrink-0 hover:opacity-90">
              <Poster movie={m} />
              <p className="mt-1 text-sm font-medium leading-tight">{m.title}</p>
              <p className="text-xs text-gray-500">
                {m.year}, {m.genre}
              </p>
            </Link>
          ))}
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_280px]">
        {/* bottom: tickets (sessions) */}
        <section>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <h2 className="mr-2 text-lg font-bold">{t.sessions}</h2>
            <Link href="/" className={`rounded px-3 py-1 text-sm ${!day ? "bg-neutral-900 text-white" : "bg-white"}`}>
              {t.allDays}
            </Link>
            {days.map((d) => (
              <Link
                key={d}
                href={`/?day=${d}`}
                className={`rounded px-3 py-1 text-sm ${day === d ? "bg-neutral-900 text-white" : "bg-white"}`}
              >
                {formatDate(`${d}T12:00:00+05:00`, lang)}
              </Link>
            ))}
          </div>

          {shown.length === 0 && <p className="text-gray-500">{t.noSessions}</p>}

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {shown.map((s) => (
              <SessionCard key={s.id} session={s} t={t} lang={lang} />
            ))}
          </div>
        </section>

        {/* side: halls */}
        <aside className="h-fit rounded-lg bg-white p-4 shadow-sm">
          <h2 className="mb-3 text-lg font-bold">{t.halls}</h2>
          <ul className="divide-y">
            {halls.map((h) => (
              <li key={h.id} className="flex items-center justify-between py-2">
                <Link href={`/halls/${h.id}`} className="hover:text-amber-600">
                  {h.name}
                </Link>
                <HallBadge status={h.status} t={t} />
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </main>
  );
}
