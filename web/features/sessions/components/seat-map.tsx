"use client";

import { useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useSeats } from "../seats-store";
import { useSessionQuery } from "../api";
import { SeatView } from "./seat-view";
import { formatDuration, isVipSeat, rowLetter } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { Poster } from "@/features/movies";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { ArrowRight, CrownIcon, CubeIcon, FocusIcon, GridIcon, XIcon, ZoomInIcon, ZoomOutIcon } from "@/shared/ui/icons";
import type { Session } from "@/shared/api/types";
import type { Dict } from "@/shared/lib/i18n/dict";

// split a row into left block, middle block, right block (two aisles)
function blocks(n: number) {
  const side = n >= 14 ? Math.round(n * 0.3) : n >= 10 ? 3 : 0;
  if (!side) return [n];
  return [side, n - side * 2, side];
}

type Mode = "2d" | "3d";
type Props = { initial: Session; t: Dict; title: string; when: string; hallLabel: string };

const ZOOM_MIN = 0.5;
const ZOOM_MAX = 2;

export function SeatMap({ initial, t, title, when, hallLabel }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const { data: session } = useSessionQuery(initial);
  const { sessionId, seats, toggle } = useSeats();

  const hall = session.hall!;
  const movie = session.movie!;
  const selected = sessionId === session.id ? seats.filter((s) => !session.takenSeats.includes(s)) : [];
  const rowOf = (seat: string) => Number(seat.split("-")[0]);
  const priceOf = (seat: string) => (isVipSeat(hall, rowOf(seat)) ? session.vipPrice : session.price);
  const total = selected.reduce((sum, s) => sum + priceOf(s), 0);
  const imax = session.format.includes("IMAX");

  // view: 3D by default (remembered), zoom and drag
  const [mode, setMode] = useState<Mode>("3d");
  useEffect(() => {
    const saved = localStorage.getItem("seat-map-mode");
    if (saved === "2d" || saved === "3d") setMode(saved);
    // phones: start closer, so seats are big enough to tap (drag to look around)
    if (window.innerWidth < 640) setZoom(1.6);
  }, []);
  const switchMode = (m: Mode) => {
    setMode(m);
    localStorage.setItem("seat-map-mode", m);
  };
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const recenter = () => {
    setZoom(window.innerWidth < 640 ? 1.6 : 1);
    setPan({ x: 0, y: 0 });
  };

  // fit the hall into the box on small screens
  const boxRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(1);
  useLayoutEffect(() => {
    const measure = () => {
      const box = boxRef.current;
      const content = contentRef.current;
      if (box && content) setFit(Math.min(1, (box.clientWidth - 24) / content.offsetWidth));
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (boxRef.current) ro.observe(boxRef.current);
    return () => ro.disconnect();
  }, [mode, hall.seatsPerRow]);

  // drag to move (only when the press starts off a seat)
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  function onPointerDown(e: React.PointerEvent) {
    if ((e.target as HTMLElement).closest("button")) return;
    drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }
  function onPointerMove(e: React.PointerEvent) {
    const d = drag.current;
    if (d) setPan({ x: d.px + e.clientX - d.x, y: d.py + e.clientY - d.y });
  }
  const endDrag = () => (drag.current = null);

  // tooltip for the hovered (or last picked) seat
  const [hover, setHover] = useState<{ seat: string; x: number; y: number } | null>(null);
  function showTip(seat: string, el: HTMLElement) {
    const box = boxRef.current!.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    setHover({ seat, x: r.left + r.width / 2 - box.left, y: r.top - box.top });
  }
  // the popover is hidden when nothing is hovered, unless a seat was just picked
  useEffect(() => setHover(null), [mode, zoom, pan.x, pan.y]);

  function confirm() {
    startTransition(() => router.push(`/checkout?session=${session.id}&seats=${selected.join(",")}`));
  }

  const is3d = mode === "3d";
  const seatsPerRow = hall.seatsPerRow;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="min-w-0 overflow-hidden rounded-2xl border bg-card">
        {/* controls */}
        <div className="flex flex-wrap items-center gap-2 border-b p-3">
          <div className="mr-auto flex flex-wrap gap-1.5 text-[11px]">
            <Legend className="bg-zinc-600" label={t.standard} />
            <Legend className="bg-gold" label="VIP" />
            <Legend className="bg-primary shadow-[0_0_8px_var(--primary)]" label={t.selected} />
            <Legend className="bg-zinc-900 ring-1 ring-zinc-700" label={t.taken} />
          </div>
          <div role="tablist" className="flex rounded-lg border bg-background p-0.5 text-xs font-semibold">
            {(["2d", "3d"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => switchMode(m)}
                className={cn("flex h-8 items-center gap-1.5 rounded-md px-3 transition", mode === m ? "bg-surface text-foreground ring-1 ring-white/10" : "text-muted-foreground hover:text-foreground")}
              >
                {m === "2d" ? <GridIcon className="size-3.5" /> : <CubeIcon className="size-3.5" />} {m === "2d" ? t.map2d : t.map3d}
              </button>
            ))}
          </div>
          <div className="flex rounded-lg border bg-background p-0.5">
            <IconBtn label={t.zoomIn} onClick={() => setZoom((z) => Math.min(ZOOM_MAX, +(z + 0.2).toFixed(2)))}><ZoomInIcon className="size-4" /></IconBtn>
            <IconBtn label={t.zoomOut} onClick={() => setZoom((z) => Math.max(ZOOM_MIN, +(z - 0.2).toFixed(2)))}><ZoomOutIcon className="size-4" /></IconBtn>
          </div>
          <button type="button" onClick={recenter} className="flex h-9 items-center gap-1.5 rounded-lg border bg-background px-3 text-xs font-semibold hover:bg-accent">
            <FocusIcon className="size-3.5" /> {t.recenter}
          </button>
        </div>

        {/* the hall */}
        <div
          ref={boxRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onPointerLeave={() => !drag.current && setHover(null)}
          className={cn(
            "relative h-[400px] cursor-grab touch-none select-none overflow-hidden active:cursor-grabbing sm:h-[540px]",
            is3d ? "bg-[radial-gradient(ellipse_at_50%_20%,#17171d,#09090b_70%)]" : "bg-background/40",
          )}
          style={{ perspective: is3d ? 1300 : undefined }}
        >
          <div className="absolute left-1/2 top-1/2" style={{ transform: `translate(-50%, -50%) translate(${pan.x}px, ${pan.y}px) scale(${fit * zoom})` }}>
            <motion.div
              ref={contentRef}
              className="preserve-3d relative px-8 pb-10 pt-4"
              initial={false}
              animate={is3d ? { rotateX: 52, rotateZ: -10, y: 20 } : { rotateX: 0, rotateZ: 0, y: 0 }}
              transition={{ type: "spring", stiffness: 90, damping: 18 }}
            >
              {/* floor of the hall (3D only) */}
              {is3d && <div className="absolute inset-0 -z-10 rounded-3xl border border-white/5 bg-[linear-gradient(180deg,#141419,#0d0d11)] shadow-[0_40px_80px_rgba(0,0,0,0.6)]" style={{ transform: "translateZ(-2px)" }} />}

              {/* glowing curved screen; in 3D it stands up at the front of the hall */}
              <div className="preserve-3d relative mx-auto mb-10 h-10 w-[88%]">
                <div
                  className="absolute inset-x-0 bottom-0 flex h-12 items-center justify-center rounded-[50%/100%_100%_10%_10%] bg-gradient-to-b from-white to-cyan-100/80 text-[11px] font-bold tracking-[0.4em] text-zinc-500 shadow-[0_0_60px_rgb(186_230_253/0.55)]"
                  style={{ transformOrigin: "bottom", transform: is3d ? "rotateX(-80deg)" : "scaleY(0.25)" }}
                >
                  {is3d && (imax ? "IMAX SCREEN" : t.screen.toUpperCase())}
                </div>
                <div className="absolute inset-x-[6%] top-full h-20 bg-[radial-gradient(ellipse_at_top,rgb(186_230_253/0.14),transparent_70%)]" />
              </div>
              {!is3d && <p className="-mt-8 mb-8 text-center text-xs tracking-[0.35em] text-muted-foreground">{imax ? "IMAX SCREEN" : t.screen.toUpperCase()}</p>}

              <div className="preserve-3d space-y-2">
                {Array.from({ length: hall.rows }, (_, r) => {
                  const row = r + 1;
                  const letter = rowLetter(row);
                  const vip = isVipSeat(hall, row);
                  // tiered floor: every row a step higher, VIP rows of a normal hall on a raised platform
                  const lift = is3d ? r * 5 + (vip && hall.status !== "luxury" ? 14 : 0) : 0;
                  let n = 0;
                  return (
                    <div key={r} className="preserve-3d relative flex items-center gap-5" style={{ transform: `translateZ(${lift}px)` }}>
                      {is3d && <div className={cn("absolute -inset-x-3 -inset-y-1 -z-10 rounded-md", vip ? "bg-gold/[0.07]" : "bg-white/[0.025]")} style={{ transform: "translateZ(-1px)" }} />}
                      <span className="w-4 text-center text-xs font-semibold text-muted-foreground">{letter}</span>
                      {blocks(seatsPerRow).map((count, b) => (
                        <div key={b} className="preserve-3d flex gap-1.5">
                          {Array.from({ length: count }, () => {
                            n += 1;
                            const seat = `${row}-${n}`;
                            const taken = session.takenSeats.includes(seat);
                            const picked = selected.includes(seat);
                            return (
                              <button
                                key={seat}
                                type="button"
                                aria-label={`${t.row} ${letter} • ${t.seat} ${n}${vip ? " • VIP" : ""}`}
                                aria-pressed={picked}
                                disabled={taken}
                                onClick={(e) => {
                                  toggle(session.id, seat);
                                  showTip(seat, e.currentTarget);
                                }}
                                onPointerEnter={(e) => e.pointerType === "mouse" && showTip(seat, e.currentTarget)}
                                className={cn(
                                  "preserve-3d relative grid size-7 place-items-center rounded-md text-[10px] font-semibold transition-colors",
                                  taken && "cursor-not-allowed bg-zinc-900 text-zinc-700",
                                  picked && "bg-primary text-white shadow-[0_0_16px_rgb(225_29_72/0.8)]",
                                  !taken && !picked && !vip && "bg-zinc-600 text-zinc-200 hover:bg-zinc-400",
                                  !taken && !picked && vip && "bg-gold text-amber-950 hover:brightness-110",
                                )}
                              >
                                {/* backrest: stands up on the side away from the screen (3D only) */}
                                {is3d && (
                                  <span
                                    className={cn(
                                      "pointer-events-none absolute inset-x-0 bottom-0 h-4 rounded-t-md",
                                      taken ? "bg-zinc-800" : picked ? "bg-rose-500 shadow-[0_0_14px_rgb(225_29_72/0.9)]" : vip ? "bg-amber-400" : "bg-zinc-500",
                                    )}
                                    style={{ transformOrigin: "bottom", transform: "rotateX(-75deg)" }}
                                  />
                                )}
                                {!is3d && (picked ? "✓" : taken ? "" : vip ? <CrownIcon className="size-3" /> : n)}
                              </button>
                            );
                          })}
                        </div>
                      ))}
                      <span className="w-4 text-center text-xs font-semibold text-muted-foreground">{letter}</span>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </div>

          {/* glass popover with the seat, price and the view from it */}
          <AnimatePresence>
            {hover && (
              <SeatTip
                key={hover.seat}
                hover={hover}
                t={t}
                vip={isVipSeat(hall, rowOf(hover.seat))}
                price={priceOf(hover.seat)}
                picked={selected.includes(hover.seat)}
                rows={hall.rows}
                seatsPerRow={seatsPerRow}
                imax={imax}
                onClose={() => setHover(null)}
              />
            )}
          </AnimatePresence>

          <p className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap text-[11px] text-muted-foreground/70">{t.dragHint}</p>
        </div>
      </div>

      {/* summary */}
      <aside className="h-fit space-y-5 rounded-2xl border bg-card p-6 lg:sticky lg:top-24">
        <div className="flex items-center justify-between">
          <p className="text-lg font-semibold">{t.bookingSummary}</p>
          <Badge variant="muted">{session.format}</Badge>
        </div>
        <div className="flex gap-4 rounded-xl border bg-surface p-3">
          <div className="w-16 shrink-0">
            <Poster movie={movie} title={title} className="aspect-[3/4] rounded-md" />
          </div>
          <div className="min-w-0 space-y-1 text-sm">
            <p className="truncate font-semibold">{title}</p>
            <p className="text-muted-foreground">{hallLabel}</p>
            <p className="text-muted-foreground">{when}</p>
            <p className="text-xs text-muted-foreground">{movie.ageLimit} • {formatDuration(movie.duration)}</p>
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm font-semibold">{t.selectedSeats} ({selected.length})</p>
          {selected.length === 0 && <p className="text-sm text-muted-foreground">{t.chooseSeats}</p>}
          <div className="space-y-1.5">
            {selected.map((seat) => {
              const [row, num] = seat.split("-").map(Number);
              const vip = isVipSeat(hall, row);
              return (
                <div key={seat} className="flex items-center justify-between rounded-lg border bg-surface px-3 py-2 text-sm">
                  <span>
                    {t.row} {rowLetter(row)}, {t.seat} {num} <span className={cn("text-xs", vip ? "text-gold" : "text-muted-foreground")}>• {vip ? "VIP" : t.standard}</span>
                  </span>
                  <span className="flex items-center gap-2 font-semibold">
                    {priceOf(seat)} TJS
                    <button type="button" aria-label="Remove" onClick={() => toggle(session.id, seat)} className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground">
                      <XIcon className="size-3.5" />
                    </button>
                  </span>
                </div>
              );
            })}
          </div>
          {selected.length === 0 && (
            <p className="mt-3 flex justify-between text-xs text-muted-foreground">
              <span>{t.standard} / VIP</span>
              <span>{session.price} / {session.vipPrice} TJS</span>
            </p>
          )}
        </div>

        <p className="flex items-center justify-between border-t border-dashed pt-4">
          <span className="font-semibold">{t.totalPrice}</span>
          <span className="text-2xl font-bold">{total} TJS</span>
        </p>

        <Button size="lg" className="w-full" onClick={confirm} disabled={pending || selected.length === 0}>
          {pending ? t.booking : t.confirmBooking} {total > 0 && `• ${total} TJS`} <ArrowRight className="size-4" />
        </Button>
        <p className="text-center text-xs text-muted-foreground">{t.cancelNote}</p>
      </aside>
    </div>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5 rounded-full border bg-background px-2.5 py-1 font-medium">
      <i className={cn("size-2.5 rounded-[3px]", className)} /> {label}
    </span>
  );
}

function IconBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground">
      {children}
    </button>
  );
}

type TipProps = {
  hover: { seat: string; x: number; y: number };
  t: Dict;
  vip: boolean;
  price: number;
  picked: boolean;
  rows: number;
  seatsPerRow: number;
  imax: boolean;
  onClose: () => void;
};

function SeatTip({ hover, t, vip, price, picked, rows, seatsPerRow, imax, onClose }: TipProps) {
  const [row, num] = hover.seat.split("-").map(Number);
  // keep the card inside the box: below the seat when it's near the top
  const below = hover.y < 230;
  return (
    <motion.div
      initial={{ opacity: 0, y: below ? -6 : 6, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.15 }}
      className="pointer-events-auto absolute z-20 w-60 rounded-xl border border-white/15 bg-zinc-900/70 p-3 shadow-2xl backdrop-blur-xl"
      style={{ left: `clamp(8px, ${hover.x - 120}px, calc(100% - 248px))`, top: below ? hover.y + 40 : hover.y - 10, translate: below ? undefined : "0 -100%" }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="mb-2 flex items-center justify-between">
        <p className="text-sm font-semibold">{t.row} {rowLetter(row)} • {t.seat} {num}</p>
        <button type="button" aria-label="Close" onClick={onClose} className="rounded p-0.5 text-muted-foreground hover:text-foreground">
          <XIcon className="size-3.5" />
        </button>
      </div>
      <div className="mb-2 flex items-center justify-between">
        <Badge variant={vip ? "gold" : "muted"}>{vip ? <><CrownIcon className="size-3" /> VIP</> : t.standard}</Badge>
        <span className="text-sm font-bold">{price} TJS</span>
      </div>
      <SeatView x={seatsPerRow > 1 ? (num - 1) / (seatsPerRow - 1) : 0.5} depth={rows > 1 ? (row - 1) / (rows - 1) : 0} rowsInFront={row - 1} imax={imax} />
      <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
        <span>{t.viewFromSeat}</span>
        {picked && <Badge variant="primary" className="text-[10px]">{t.selected}</Badge>}
      </div>
    </motion.div>
  );
}
