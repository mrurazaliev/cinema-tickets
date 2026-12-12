"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { useSeats } from "../seats-store";
import { useSessionQuery } from "../api";
import { bookTicket } from "../actions";
import { queryKeys } from "@/shared/api/queryKeys";
import { formatDuration, isVipSeat, rowLetter } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { Poster } from "@/features/movies";
import { Button, buttonVariants } from "@/shared/ui/button";
import { ArrowRight, CheckIcon, CrownIcon, XIcon } from "@/shared/ui/icons";
import type { Session } from "@/shared/api/types";
import type { Dict } from "@/shared/lib/i18n/dict";

// split a row into left block, middle block, right block (two aisles)
function blocks(n: number) {
  const side = n >= 14 ? Math.round(n * 0.3) : n >= 10 ? 3 : 0;
  if (!side) return [n];
  return [side, n - side * 2, side];
}

type Props = { initial: Session; t: Dict; title: string; when: string; loggedIn: boolean };

export function SeatMap({ initial, t, title, when, loggedIn }: Props) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const { data: session } = useSessionQuery(initial);

  const { sessionId, seats, toggle, clear } = useSeats();
  const hall = session.hall!;
  const movie = session.movie!;
  const selected = sessionId === session.id ? seats.filter((s) => !session.takenSeats.includes(s)) : [];
  const rowOf = (seat: string) => Number(seat.split("-")[0]);
  const vipSelected = selected.filter((s) => isVipSeat(hall, rowOf(s)));
  const regularSelected = selected.length - vipSelected.length;
  const total = regularSelected * session.price + vipSelected.length * session.vipPrice;
  const imax = session.format.includes("IMAX");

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
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="overflow-x-auto rounded-2xl border bg-card/60 p-6 md:p-8">
        <h1 className="text-2xl font-bold">{t.selectYourSeats}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {hall.name} • {t.hall} {hall.id} • {session.format}
        </p>

        {/* glowing curved screen */}
        <div className="relative mx-auto mt-8 h-14 w-[92%]">
          <div className="absolute inset-x-0 top-0 h-8 rounded-[50%/100%_100%_0_0] bg-gradient-to-b from-cyan-50 to-cyan-200/70 shadow-[0_18px_60px_-10px_rgb(165_243_252/0.55)] [clip-path:polygon(0_0,100%_0,96%_100%,4%_100%)]" />
          <div className="absolute inset-x-[8%] top-8 h-16 bg-[radial-gradient(ellipse_at_top,rgb(165_243_252/0.12),transparent_70%)]" />
        </div>
        <p className="mb-8 text-center text-xs tracking-[0.35em] text-muted-foreground">{imax ? "CURVED IMAX SCREEN" : t.screen.toUpperCase()}</p>

        <div className="mx-auto w-fit space-y-1.5">
          {Array.from({ length: hall.rows }, (_, r) => {
            const row = r + 1;
            const letter = rowLetter(row);
            const vip = isVipSeat(hall, row);
            let n = 0;
            return (
              <div key={r} className="flex items-center gap-5">
                <span className="w-4 text-center text-xs text-muted-foreground">{letter}</span>
                {blocks(hall.seatsPerRow).map((count, b) => (
                  <div key={b} className="flex gap-1.5">
                    {Array.from({ length: count }, () => {
                      n += 1;
                      const seat = `${row}-${n}`;
                      const taken = session.takenSeats.includes(seat);
                      const picked = selected.includes(seat);
                      return (
                        <button
                          key={seat}
                          type="button"
                          title={`${t.row} ${letter} • ${t.seat} ${n}${vip ? " • VIP" : ""}`}
                          disabled={taken}
                          onClick={() => toggle(session.id, seat)}
                          className={cn(
                            "grid size-7 place-items-center rounded-md text-[11px] font-medium transition",
                            taken && "cursor-not-allowed bg-zinc-900 text-zinc-700",
                            picked && "bg-primary text-white shadow-[0_0_14px_rgb(225_29_72/0.75)]",
                            !taken && !picked && !vip && "bg-zinc-700/80 text-zinc-200 hover:bg-zinc-500",
                            !taken && !picked && vip && "bg-gold text-amber-950 hover:brightness-110",
                          )}
                        >
                          {picked ? <CheckIcon className="size-3.5" /> : taken ? <span className="size-1 rounded-full bg-zinc-600" /> : vip ? <CrownIcon className="size-3.5" /> : n}
                        </button>
                      );
                    })}
                  </div>
                ))}
                <span className="w-4 text-center text-xs text-muted-foreground">{letter}</span>
              </div>
            );
          })}
        </div>

        <div className="mx-auto mt-8 flex w-fit flex-wrap justify-center gap-5 rounded-lg border px-4 py-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5"><i className="size-3 rounded bg-zinc-700" /> {t.free_}</span>
          <span className="flex items-center gap-1.5"><i className="size-3 rounded bg-zinc-900 ring-1 ring-zinc-700" /> {t.taken}</span>
          <span className="flex items-center gap-1.5"><i className="size-3 rounded bg-primary" /> {t.selected}</span>
          <span className="flex items-center gap-1.5"><i className="size-3 rounded bg-gold" /> VIP</span>
        </div>
      </div>

      <div className="h-fit space-y-5 rounded-2xl border bg-card p-6 lg:sticky lg:top-24">
        <div className="flex gap-4 border-b pb-5">
          <div className="w-20 shrink-0">
            <Poster movie={movie} title={title} className="rounded-md" />
          </div>
          <div className="space-y-1">
            <p className="text-lg font-bold leading-tight">{title}</p>
            <p className="text-sm text-muted-foreground">
              {session.format} • {movie.ageLimit} • {formatDuration(movie.duration)}
            </p>
            <p className="text-sm text-muted-foreground">{movie.genre.replace(" • ", " / ")}</p>
          </div>
        </div>

        <div className="space-y-2 border-b pb-5">
          <p>{hall.name} • {t.hall} {hall.id}</p>
          <p>{when}</p>
        </div>

        <div className="border-b pb-5">
          <p className="mb-3 font-semibold">
            {t.selectedSeats} ({selected.length})
          </p>
          {selected.length === 0 && <p className="text-sm text-muted-foreground">{t.chooseSeats}</p>}
          <div className="flex flex-wrap gap-2">
            {selected.map((seat) => {
              const [row, num] = seat.split("-").map(Number);
              return (
                <button
                  key={seat}
                  onClick={() => toggle(session.id, seat)}
                  className="flex items-center gap-1.5 rounded-md border border-primary/60 bg-primary/10 px-2 py-1 text-xs"
                >
                  {t.row} {rowLetter(row)} • {t.seat} {num} <XIcon className="size-3 text-primary" />
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 border-b border-dashed pb-5 text-sm">
          {regularSelected > 0 && (
            <p className="flex justify-between">
              <span>{regularSelected}× {t.regularTicket}</span>
              <span>— {regularSelected * session.price} TJS</span>
            </p>
          )}
          {vipSelected.length > 0 && (
            <p className="flex justify-between">
              <span>{vipSelected.length}× {t.vipTicket}</span>
              <span>— {vipSelected.length * session.vipPrice} TJS</span>
            </p>
          )}
          {selected.length === 0 && (
            <p className="flex justify-between text-muted-foreground">
              <span>{t.regularTicket} / VIP</span>
              <span>{session.price} / {session.vipPrice} TJS</span>
            </p>
          )}
        </div>

        <p className="flex items-center justify-between">
          <span className="font-semibold">{t.totalPrice}</span>
          <span className="text-2xl font-bold">{total} TJS</span>
        </p>

        {error && <p className="rounded-md bg-primary/10 p-2 text-sm text-primary">{error}</p>}

        {loggedIn ? (
          <Button size="lg" className="w-full" onClick={book} disabled={pending || selected.length === 0}>
            {pending ? t.booking : t.confirmBooking} <ArrowRight className="size-4" />
          </Button>
        ) : (
          <Link href={`/login?next=/sessions/${session.id}`} className={buttonVariants({ size: "lg", className: "w-full" })}>
            {t.loginToBook}
          </Link>
        )}
        <p className="text-center text-xs text-muted-foreground">{t.cancelNote}</p>
      </div>
    </div>
  );
}
