"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { useSeats } from "../seats-store";
import { useSessionQuery } from "../api";
import { queryKeys } from "@/shared/api/queryKeys";
import { bookTicket } from "../actions";
import { seatLabel } from "@/shared/lib/format";
import type { Session } from "@/shared/api/types";
import { Button, buttonVariants } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { cn } from "@/shared/lib/utils";
import type { Dict } from "@/shared/lib/i18n/dict";

export function SeatMap({ initial, t, loggedIn }: { initial: Session; t: Dict; loggedIn: boolean }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const { data: session } = useSessionQuery(initial);

  const { sessionId, seats, toggle, clear } = useSeats();
  const hall = session.hall!;
  const selected = sessionId === session.id ? seats.filter((s) => !session.takenSeats.includes(s)) : [];
  const total = selected.length * session.finalPrice;

  function book() {
    setError("");
    startTransition(async () => {
      const res = await bookTicket(session.id, selected);
      if (res.error) {
        setError(res.error);
        queryClient.invalidateQueries({ queryKey: queryKeys.sessions.detail(session.id) });
        return;
      }
      clear();
      router.push("/my-tickets?booked=1");
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <Card className="overflow-x-auto bg-[radial-gradient(ellipse_at_top,oklch(0.8_0.16_75/10%),transparent_60%)] p-6 md:p-10">
        {/* curved glowing screen */}
        <div className="mx-auto mb-2 h-10 w-3/4 rounded-[50%] border-t-4 border-primary shadow-[0_-12px_30px_-8px_var(--primary)]" />
        <p className="mb-8 text-center text-xs uppercase tracking-[0.4em] text-muted-foreground">{t.screen}</p>

        <div className="mx-auto w-fit space-y-2">
          {Array.from({ length: hall.rows }, (_, r) => (
            <div key={r} className="flex items-center gap-1.5">
              <span className="w-6 text-right text-xs text-muted-foreground">{r + 1}</span>
              {Array.from({ length: hall.seatsPerRow }, (_, s) => {
                const seat = `${r + 1}-${s + 1}`;
                const isTaken = session.takenSeats.includes(seat);
                const isSelected = selected.includes(seat);
                return (
                  <button
                    key={seat}
                    type="button"
                    title={seatLabel(seat, t.row, t.seat)}
                    disabled={isTaken || !session.bookable}
                    onClick={() => toggle(session.id, seat)}
                    className={cn(
                      "size-7 rounded-t-lg rounded-b-sm text-[10px] font-semibold transition",
                      isTaken && "cursor-not-allowed bg-zinc-800 text-zinc-600",
                      isSelected && "scale-110 bg-primary text-primary-foreground shadow-[0_0_14px_var(--primary)]",
                      !isTaken && !isSelected && "bg-zinc-600/60 text-zinc-300 hover:bg-primary/60 hover:text-primary-foreground",
                    )}
                  >
                    {s + 1}
                  </button>
                );
              })}
              <span className="w-6 text-xs text-muted-foreground">{r + 1}</span>
            </div>
          ))}
        </div>

        <div className="mt-8 flex justify-center gap-5 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5"><i className="size-3 rounded bg-zinc-600/60" /> {t.free}</span>
          <span className="flex items-center gap-1.5"><i className="size-3 rounded bg-primary" /> {t.selected}</span>
          <span className="flex items-center gap-1.5"><i className="size-3 rounded bg-zinc-800" /> {t.taken}</span>
        </div>
      </Card>

      <Card className="h-fit space-y-4 p-5 lg:sticky lg:top-24">
        <h3 className="font-display text-lg uppercase tracking-wide">🎟 {t.selected}</h3>
        {selected.length === 0 && <p className="text-sm text-muted-foreground">{t.chooseSeats}</p>}
        <ul className="space-y-2 text-sm">
          {selected.map((seat) => (
            <li key={seat} className="flex justify-between rounded-md bg-accent/50 px-3 py-2">
              <span>{seatLabel(seat, t.row, t.seat)}</span>
              <span className="font-semibold">{session.finalPrice} {t.somoni}</span>
            </li>
          ))}
        </ul>
        <p className="flex items-baseline justify-between border-t border-dashed pt-4">
          <span className="text-muted-foreground">{t.total}</span>
          <span className="font-display text-3xl font-bold text-primary">{total} {t.somoni}</span>
        </p>

        {error && <p className="rounded-md bg-destructive/10 p-2 text-sm text-destructive">{error}</p>}

        {loggedIn ? (
          <Button size="lg" className="w-full" onClick={book} disabled={pending || selected.length === 0}>
            {pending ? t.booking : t.book}
          </Button>
        ) : (
          <Link href={`/login?next=/sessions/${session.id}`} className={buttonVariants({ size: "lg", variant: "secondary", className: "w-full" })}>
            {t.loginToBook}
          </Link>
        )}
      </Card>
    </div>
  );
}
