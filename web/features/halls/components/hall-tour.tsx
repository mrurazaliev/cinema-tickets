"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import type { HallControl } from "@/features/sessions/components/hall-3d";
import { rowLetter } from "@/shared/lib/format";
import { ArrowLeft, CubeIcon, FocusIcon, XIcon, ZoomInIcon, ZoomOutIcon } from "@/shared/ui/icons";
import type { Hall } from "@/shared/api/types";
import type { Dict } from "@/shared/lib/i18n/dict";

const Hall3D = dynamic(() => import("@/features/sessions/components/hall-3d"), { ssr: false });

const noSeats: string[] = [];
const noop = () => {};

// The hall card's seat drawing; a click opens the same 3D hall as on booking, on the whole screen:
// turn it, zoom it, tap any chair to sit in it and look at the screen.
// The screen shows the movie playing in this hall now (or next), like on booking.
export function HallTour({ hall, title, movie, t, children }: {
  hall: Hall;
  title: string;
  movie?: { title: string; poster?: string };
  t: Dict;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [seat, setSeat] = useState<string | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const control = useRef<HallControl | null>(null);
  const vipRow = useCallback((row: number) => hall.rows >= 6 && row > hall.rows - 2, [hall.rows]);
  const ticket = useCallback(() => ({ admit: "", title, seat: "", when: "", hall: "", price: "" }), [title]);

  function show() {
    setOpen(true);
    setSeat(null);
    // ask for real full screen right in the click; the overlay covers the page anyway
    requestAnimationFrame(() => boxRef.current?.requestFullscreen?.({ navigationUI: "hide" }).catch(() => {}));
  }
  function close() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onFull = () => !document.fullscreenElement && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFull);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFull);
    };
  }, [open]);

  return (
    <>
      <button type="button" onClick={show} className="group relative block w-full text-left" aria-label={t.open3d}>
        {children}
        <span className="pointer-events-none absolute inset-0 grid place-items-center rounded-xl bg-black/0 transition group-hover:bg-black/45">
          <span className="flex items-center gap-1.5 rounded-full border border-white/15 bg-zinc-900/90 px-3 py-1.5 text-xs font-semibold opacity-0 shadow-lg transition group-hover:opacity-100">
            <CubeIcon className="size-3.5" /> {t.open3d}
          </span>
        </span>
      </button>
      {open &&
        createPortal(
          <div ref={boxRef} className="fixed inset-0 z-[100] h-[100dvh] touch-none select-none bg-[#07070a]">
            <p className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">{t.loadingHall}</p>
            <Hall3D
              rows={hall.rows}
              seatsPerRow={hall.seatsPerRow}
              taken={noSeats}
              selected={noSeats}
              vipRow={vipRow}
              imax={hall.name.includes("IMAX")}
              title={movie?.title ?? title}
              poster={movie?.poster ? `/api/poster?src=${encodeURIComponent(movie.poster)}` : undefined}
              view={seat}
              control={control}
              showTicket={false}
              ticket={ticket}
              onPick={setSeat}
              onHover={noop}
              onFail={close}
            />
            <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-start justify-between gap-2 bg-gradient-to-b from-black/70 to-transparent p-3 pb-8">
              <div className="rounded-xl border border-white/10 bg-zinc-900/80 px-3 py-2 text-sm backdrop-blur">
                <p className="font-semibold">{title}</p>
                <p className="text-xs text-muted-foreground">
                  {seat ? `${t.row} ${rowLetter(Number(seat.split("-")[0]))} • ${t.seat} ${seat.split("-")[1]}` : `${hall.rows * hall.seatsPerRow} ${t.seats_}`}
                </p>
              </div>
              <div className="pointer-events-auto flex gap-2">
                {seat ? (
                  <button type="button" onClick={() => setSeat(null)} className="flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-zinc-900/80 px-3 text-xs font-semibold backdrop-blur hover:bg-zinc-800">
                    <ArrowLeft className="size-3.5" /> {t.backToMap}
                  </button>
                ) : (
                  <div className="flex rounded-lg border border-white/10 bg-zinc-900/80 p-0.5 backdrop-blur">
                    <TourBtn label={t.zoomIn} onClick={() => control.current?.zoomBy(1.25)}><ZoomInIcon className="size-4" /></TourBtn>
                    <TourBtn label={t.zoomOut} onClick={() => control.current?.zoomBy(0.8)}><ZoomOutIcon className="size-4" /></TourBtn>
                    <TourBtn label={t.recenter} onClick={() => control.current?.reset()}><FocusIcon className="size-4" /></TourBtn>
                  </div>
                )}
                <button type="button" onClick={close} aria-label={t.close} className="grid size-9 place-items-center rounded-lg border border-white/10 bg-zinc-900/80 backdrop-blur hover:bg-zinc-800">
                  <XIcon className="size-4" />
                </button>
              </div>
            </div>
            <p className="pointer-events-none absolute inset-x-0 bottom-3 px-4 text-center text-[11px] text-white/60">{seat ? t.povHint : t.tourHint}</p>
          </div>,
          document.body,
        )}
    </>
  );
}

function TourBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className="grid size-8 place-items-center rounded-md text-zinc-300 hover:bg-white/10 hover:text-white">
      {children}
    </button>
  );
}
