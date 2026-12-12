import Link from "next/link";
import { notFound } from "next/navigation";
import { apiOrNull } from "@/shared/api/server";
import { getUser } from "@/features/auth";
import { getLang } from "@/shared/lib/i18n/server";
import { dict } from "@/shared/lib/i18n/dict";
import { formatDate, formatTime } from "@/shared/lib/format";
import { Poster } from "@/features/movies";
import { HallBadge } from "@/features/halls";
import { SeatMap } from "@/features/sessions";
import { buttonVariants } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import type { Session } from "@/shared/api/types";

export default async function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lang = await getLang();
  const t = dict[lang];

  const session = await apiOrNull<Session>(`/sessions/${id}`);
  if (!session || !session.movie || !session.hall) notFound();
  const user = await getUser();
  const { movie, hall } = session;

  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      <Link href={`/movies/${movie.id}`} className={buttonVariants({ variant: "ghost", size: "sm" })}>
        {t.back}
      </Link>

      <Card className="mt-4 flex flex-wrap items-center gap-5 p-4">
        <div className="w-20 shrink-0">
          <Poster movie={movie} className="p-1.5 [&>span:not(:first-child)]:hidden" />
        </div>
        <div className="space-y-2">
          <h1 className="font-display text-3xl font-bold uppercase">{movie.title}</h1>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="font-display text-xl text-primary">{formatTime(session.startsAt)}</span>
            <span className="text-muted-foreground">{formatDate(session.startsAt, lang)}</span>
            <Link href={`/halls/${hall.id}`} className="underline-offset-4 hover:underline">{hall.name}</Link>
            <HallBadge status={hall.status} t={t} />
          </div>
        </div>
        <div className="ml-auto text-right">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">{t.price}</p>
          <p className="font-display text-3xl font-bold text-primary">
            {session.finalPrice} <span className="text-base">{t.somoni}</span>
          </p>
          {hall.status === "luxury" && <p className="text-xs text-amber-300">{t.luxuryNote}</p>}
        </div>
      </Card>

      <div className="mt-6">
        {hall.status === "wip" ? (
          <Card className="border-red-500/30 bg-red-500/5 p-10 text-center text-red-300">
            🚧 {t.closed}. {t.wipNote}.
          </Card>
        ) : !session.bookable ? (
          <Card className="p-10 text-center text-muted-foreground">{t.started}</Card>
        ) : (
          <SeatMap initial={session} t={t} loggedIn={!!user} />
        )}
      </div>
    </main>
  );
}
