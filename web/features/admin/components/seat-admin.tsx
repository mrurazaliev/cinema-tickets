"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { blockSeats, freeSeats } from "../actions";
import { rowLetter, isVipSeat } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import type { Hall } from "@/shared/api/types";
import type { Dict } from "@/shared/lib/i18n/dict";

type Props = { sessionId: number; hall: Hall; owners: Record<string, string>; t: Dict };

// Admin seat map: pick free seats to block, or taken seats to free
export function SeatAdmin({ sessionId, hall, owners, t }: Props) {
  const router = useRouter();
  const [picked, setPicked] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const pickedFree = picked.filter((s) => !owners[s]);
  const pickedTaken = picked.filter((s) => owners[s]);
  const toggle = (seat: string) => setPicked((list) => (list.includes(seat) ? list.filter((s) => s !== seat) : [...list, seat]));

  function run(action: typeof blockSeats, seats: string[]) {
    setError("");
    startTransition(async () => {
      const res = await action(sessionId, seats);
      if (res.error) return setError(res.error);
      setPicked([]);
      router.refresh();
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <div className="overflow-x-auto rounded-xl border bg-card p-6">
        <div className="mx-auto mb-6 h-1.5 w-3/4 rounded-[50%/100%_100%_0_0] bg-cyan-400/80" />
        <div className="mx-auto w-fit space-y-1.5">
          {Array.from({ length: hall.rows }, (_, r) => (
            <div key={r} className="flex items-center gap-1.5">
              <span className="w-4 text-xs text-muted-foreground">{rowLetter(r + 1)}</span>
              {Array.from({ length: hall.seatsPerRow }, (_, n) => {
                const seat = `${r + 1}-${n + 1}`;
                const owner = owners[seat];
                const on = picked.includes(seat);
                return (
                  <button
                    key={seat}
                    onClick={() => toggle(seat)}
                    title={`${rowLetter(r + 1)}${n + 1}${owner ? ` • ${t.bookedBy}: ${owner}` : ""}`}
                    className={cn(
                      "size-6 rounded text-[9px] font-medium transition",
                      on ? "bg-primary text-white ring-2 ring-primary/50" : owner ? "bg-zinc-900 text-zinc-600 line-through ring-1 ring-zinc-700 hover:bg-zinc-800" : isVipSeat(hall, r + 1) ? "border border-gold/60 bg-gold/15 text-gold hover:bg-gold/30" : "bg-zinc-600 text-zinc-200 hover:bg-zinc-500",
                    )}
                  >
                    {n + 1}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <div className="mt-6 flex justify-center gap-5 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5"><i className="size-3 rounded bg-zinc-600" /> {t.free_}</span>
          <span className="flex items-center gap-1.5"><i className="size-3 rounded border border-gold/60 bg-gold/15" /> VIP</span>
          <span className="flex items-center gap-1.5"><i className="size-3 rounded bg-zinc-900 ring-1 ring-zinc-700" /> {t.taken}</span>
          <span className="flex items-center gap-1.5"><i className="size-3 rounded bg-primary" /> {t.selected}</span>
        </div>
      </div>

      <div className="h-fit space-y-4 rounded-xl border bg-card p-5">
        <p className="text-sm text-muted-foreground">{t.seatControlHint}</p>
        {pickedTaken.length > 0 && (
          <ul className="max-h-40 space-y-1 overflow-y-auto text-xs">
            {pickedTaken.map((s) => (
              <li key={s} className="flex justify-between gap-2">
                <span>{rowLetter(Number(s.split("-")[0]))}{s.split("-")[1]}</span>
                <span className="truncate text-muted-foreground">{owners[s]}</span>
              </li>
            ))}
          </ul>
        )}
        {error && <p className="rounded-md bg-primary/10 p-2 text-sm text-primary">{error}</p>}
        <Button className="w-full" disabled={pending || pickedFree.length === 0} onClick={() => run(blockSeats, pickedFree)}>
          {t.blockSeats} ({pickedFree.length})
        </Button>
        <Button variant="outline" className="w-full" disabled={pending || pickedTaken.length === 0} onClick={() => run(freeSeats, pickedTaken)}>
          {t.freeSeatsBtn} ({pickedTaken.length})
        </Button>
      </div>
    </div>
  );
}
