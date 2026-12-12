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
    <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
      <div className="overflow-x-auto rounded-lg bg-neutral-900 p-6">
        <div className="mx-auto mb-8 h-2 w-2/3 rounded-full bg-amber-300 shadow-[0_6px_20px_rgba(252,211,77,0.6)]" />
        <p className="-mt-6 mb-6 text-center text-xs uppercase tracking-widest text-neutral-400">{t.screen}</p>

        <div className="mx-auto w-fit space-y-2">
          {Array.from({ length: hall.rows }, (_, r) => (
            <div key={r} className="flex items-center gap-1.5">
              <span className="w-6 text-right text-xs text-neutral-500">{r + 1}</span>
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
                    className={`h-7 w-7 rounded-t-lg text-[10px] font-semibold ${
                      isTaken
                        ? "cursor-not-allowed bg-neutral-600 text-neutral-500"
                        : isSelected
                          ? "bg-amber-400 text-black"
                          : "bg-emerald-500 text-white hover:bg-emerald-400"
                    }`}
                  >
                    {s + 1}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className="mt-6 flex justify-center gap-4 text-xs text-neutral-300">
          <span className="flex items-center gap-1"><i className="h-3 w-3 rounded bg-emerald-500" /> {t.free}</span>
          <span className="flex items-center gap-1"><i className="h-3 w-3 rounded bg-amber-400" /> {t.selected}</span>
          <span className="flex items-center gap-1"><i className="h-3 w-3 rounded bg-neutral-600" /> {t.taken}</span>
        </div>
      </div>

      <div className="h-fit space-y-3 rounded-lg bg-white p-4 shadow-sm">
        {selected.length === 0 && <p className="text-sm text-gray-500">{t.chooseSeats}</p>}
        <ul className="space-y-1 text-sm">
          {selected.map((seat) => (
            <li key={seat} className="flex justify-between">
              <span>{seatLabel(seat, t.row, t.seat)}</span>
              <span>{session.finalPrice} {t.somoni}</span>
            </li>
          ))}
        </ul>
        <p className="flex justify-between border-t pt-2 font-bold">
          <span>{t.total}</span>
          <span>{total} {t.somoni}</span>
        </p>

        {error && <p className="text-sm text-red-600">{error}</p>}

        {loggedIn ? (
          <button
            onClick={book}
            disabled={pending || selected.length === 0}
            className="w-full rounded bg-amber-400 py-2 font-semibold disabled:opacity-50"
          >
            {pending ? t.booking : t.book}
          </button>
        ) : (
          <Link href={`/login?next=/sessions/${session.id}`} className="block rounded bg-neutral-900 py-2 text-center text-white">
            {t.loginToBook}
          </Link>
        )}
      </div>
    </div>
  );
}
