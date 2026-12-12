import Link from "next/link";
import { api } from "@/shared/api/server";
import { getT } from "@/shared/lib/i18n/server";
import { HallBadge } from "@/features/halls";
import { Card } from "@/shared/ui/card";
import { cn } from "@/shared/lib/utils";
import type { Hall } from "@/shared/api/types";

const glow = {
  normal: "hover:border-emerald-500/40",
  luxury: "hover:border-amber-400/50 bg-[linear-gradient(135deg,oklch(0.8_0.16_75/8%),transparent_50%)]",
  wip: "hover:border-red-500/40 opacity-75",
};

export default async function HallsPage() {
  const t = await getT();
  const halls = await api<Hall[]>("/halls");

  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      <h1 className="mb-6 font-display text-4xl font-bold uppercase tracking-wide">{t.halls}</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {halls.map((h) => (
          <Link key={h.id} href={`/halls/${h.id}`}>
            <Card className={cn("h-full space-y-3 p-6 transition hover:-translate-y-0.5", glow[h.status])}>
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-bold uppercase">{h.name}</h2>
                <HallBadge status={h.status} t={t} />
              </div>
              <p className="text-sm text-muted-foreground">
                {t.rows}: {h.rows} · {t.seatsPerRow}: {h.seatsPerRow} · {t.seats}: {h.rows * h.seatsPerRow}
              </p>
              {h.status === "luxury" && <p className="text-sm text-amber-300">★ {t.luxuryNote}</p>}
              {h.status === "wip" && <p className="text-sm text-red-300">⚠ {t.wipNote}</p>}
            </Card>
          </Link>
        ))}
      </div>
    </main>
  );
}
