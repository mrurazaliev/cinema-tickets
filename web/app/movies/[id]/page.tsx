import Link from "next/link";
import { notFound } from "next/navigation";
import { api, apiOrNull } from "@/shared/api/server";
import { getLang } from "@/shared/lib/i18n/server";
import { dict } from "@/shared/lib/i18n/dict";
import { cn } from "@/shared/lib/utils";
import { Poster, posterGradient } from "@/features/movies";
import { SessionCard } from "@/features/sessions";
import { buttonVariants } from "@/shared/ui/button";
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
    <main className="mx-auto max-w-7xl px-4 py-6">
      <Link href="/" className={buttonVariants({ variant: "ghost", size: "sm" })}>
        {t.back}
      </Link>

      <section className={cn("relative mt-4 overflow-hidden rounded-2xl border bg-gradient-to-br", posterGradient(movie))}>
        <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" />
        <div className="relative grid gap-8 p-6 md:grid-cols-[240px_1fr] md:p-10">
          <Poster movie={movie} className="shadow-2xl ring-1 ring-white/10" />
          <div className="space-y-5">
            <h1 className="font-display text-5xl font-bold uppercase leading-none">{movie.title}</h1>
            <dl className="grid max-w-md grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
              {info.map(([label, value]) => (
                <div key={String(label)} className="contents">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="font-medium">{value}</dd>
                </div>
              ))}
            </dl>
            <div>
              <h2 className="mb-1 font-display text-lg uppercase tracking-wide text-primary">{t.about}</h2>
              <p className="max-w-2xl text-foreground/80">{movie.description}</p>
            </div>
          </div>
        </div>
      </section>

      <h2 className="mb-4 mt-10 font-display text-2xl font-bold uppercase tracking-wide">{t.sessions}</h2>
      {sessions.length === 0 && <p className="text-muted-foreground">{t.noSessions}</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sessions.map((s) => (
          <SessionCard key={s.id} session={s} t={t} lang={lang} />
        ))}
      </div>
    </main>
  );
}
