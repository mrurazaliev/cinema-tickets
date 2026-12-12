import Link from "next/link";
import { notFound } from "next/navigation";
import { api, apiOrNull } from "@/shared/api/server";
import { getLang } from "@/shared/lib/i18n/server";
import { dict } from "@/shared/lib/i18n/dict";
import { HallBadge } from "@/features/halls";
import { SessionCard } from "@/features/sessions";
import { buttonVariants } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import type { Hall, Session } from "@/shared/api/types";

export default async function HallPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lang = await getLang();
  const t = dict[lang];

  const hall = await apiOrNull<Hall>(`/halls/${id}`);
  if (!hall) notFound();
  const sessions = await api<Session[]>(`/sessions?hallId=${id}&upcoming=1`);

  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      <Link href="/halls" className={buttonVariants({ variant: "ghost", size: "sm" })}>
        {t.back}
      </Link>

      <Card className="mt-4 grid gap-8 p-6 md:grid-cols-[1fr_auto] md:p-8">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <h1 className="font-display text-4xl font-bold uppercase">{hall.name}</h1>
            <HallBadge status={hall.status} t={t} />
          </div>
          <p className="text-muted-foreground">
            {t.rows}: {hall.rows} · {t.seatsPerRow}: {hall.seatsPerRow} · {t.seats}: {hall.rows * hall.seatsPerRow}
          </p>
          {hall.status === "luxury" && <p className="text-amber-300">★ {t.luxuryNote}</p>}
          {hall.status === "wip" && <p className="text-red-300">🚧 {t.closed}. {t.wipNote}.</p>}
        </div>

        {/* small preview of the seats */}
        <div className="w-fit space-y-1 rounded-lg bg-background/50 p-4">
          <div className="mx-auto mb-3 h-1 w-3/4 rounded-full bg-primary/70" />
          {Array.from({ length: hall.rows }, (_, r) => (
            <div key={r} className="flex gap-1">
              {Array.from({ length: hall.seatsPerRow }, (_, s) => (
                <span key={s} className="size-3 rounded-sm bg-zinc-600/60" />
              ))}
            </div>
          ))}
        </div>
      </Card>

      <h2 className="mb-4 mt-10 font-display text-2xl font-bold uppercase tracking-wide">{t.hallSessions}</h2>
      {sessions.length === 0 && <p className="text-muted-foreground">{t.noSessions}</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sessions.map((s) => (
          <SessionCard key={s.id} session={s} t={t} lang={lang} />
        ))}
      </div>
    </main>
  );
}
