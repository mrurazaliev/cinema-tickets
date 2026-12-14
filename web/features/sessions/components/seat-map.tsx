"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { useSeats } from "../seats-store";
import { useSessionQuery } from "../api";
import { SeatView } from "./seat-view";
import { blocks } from "../hall-layout";

import type { HallControl, SeatHover } from "./hall-3d";

// the 3D hall is heavy (three.js): loaded on the client only
const Hall3D = dynamic(() => import("./hall-3d"), { ssr: false });
import { formatDuration, isVipSeat, rowLetter } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { Poster } from "@/features/movies";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { ArrowLeft, ArrowRight, CheckIcon, FocusIcon, XIcon, ZoomInIcon, ZoomOutIcon } from "@/shared/ui/icons";
import type { Session } from "@/shared/api/types";
import type { Dict } from "@/shared/lib/i18n/dict";

// the hall is drawn as a floor tilted away from the viewer, the screen standing up at the far end
const TILT = 42;
const PERSPECTIVE = 1100;
const ROW_LIFT = 2.5; // px of translateZ per row: back rows sit higher, like an amphitheatre
const ZOOM_MIN = 0.6;
const ZOOM_MAX = 2.4;

type Props = { initial: Session; t: Dict; title: string; when: string; hallLabel: string };
type Hover = { seat: string; x: number; y: number };

export function SeatMap({ initial, t, title, when, hallLabel }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const { data: session } = useSessionQuery(initial);
  const { sessionId, seats, toggle } = useSeats();

  const hall = session.hall!;
  const movie = session.movie!;
  const luxury = hall.status === "luxury";
  const selected = sessionId === session.id ? seats.filter((s) => !session.takenSeats.includes(s)) : [];
  const rowOf = (seat: string) => Number(seat.split("-")[0]);
  // gold is only for the VIP rows (last 2); a luxury hall charges x1.5 for every seat but stays dark
  const vipRow = (row: number) => hall.rows >= 6 && row > hall.rows - 2;
  const priceOf = (seat: string) => (isVipSeat(hall, rowOf(seat)) ? session.vipPrice : session.price);
  const kindOf = (row: number) => (vipRow(row) ? "VIP" : luxury ? t.status_luxury : t.standard);
  const total = selected.reduce((sum, s) => sum + priceOf(s), 0);
  const imax = session.format.includes("IMAX");
  const seatsPerRow = hall.seatsPerRow;

  // zoom and drag; phones start closer so seats are big enough to tap
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const startZoom = () => (window.innerWidth < 640 ? 1.7 : 1);
  useEffect(() => setZoom(startZoom()), []);
  // the real 3D hall; the drawn CSS hall stays as a fallback where WebGL doesn't work
  const [use3d, setUse3d] = useState(true);
  // the 3D hall zooms itself (buttons, wheel, two fingers, pinch); the buttons talk to it through this
  const hall3d = useRef<HallControl | null>(null);
  const zoomStep = (dir: 1 | -1) => {
    if (use3d) hall3d.current?.zoomBy(dir > 0 ? 1.25 : 0.8);
    else setZoom((z) => (dir > 0 ? Math.min(ZOOM_MAX, +(z + 0.2).toFixed(2)) : Math.max(ZOOM_MIN, +(z - 0.2).toFixed(2))));
  };
  const recenter = () => {
    if (use3d) hall3d.current?.reset();
    setZoom(startZoom());
    setPan({ x: 0, y: 0 });
  };

  // fit the whole hall into the box, centred, with some room around it.
  // The tilted floor and the standing screen are measured as drawn, then divided by the scale in use.
  const boxRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const view = useRef({ fit: 1, zoom: 1, pan: { x: 0, y: 0 }, shift: { x: 0, y: 0 } });
  const [fit, setFit] = useState(1);
  const [shift, setShift] = useState({ x: 0, y: 0 });
  view.current = { fit, zoom, pan, shift };
  const measure = useCallback(() => {
    const box = boxRef.current;
    const scene = sceneRef.current;
    if (!box || !scene) return;
    const b = box.getBoundingClientRect();
    const parts = [...scene.querySelectorAll<HTMLElement>("[data-bound]")].map((el) => el.getBoundingClientRect());
    if (!parts.length) return;
    const left = Math.min(...parts.map((r) => r.left));
    const right = Math.max(...parts.map((r) => r.right));
    const top = Math.min(...parts.map((r) => r.top));
    const bottom = Math.max(...parts.map((r) => r.bottom));
    const { fit: f, zoom: z, pan: p, shift: c } = view.current;
    const s = f * z;
    const w = (right - left) / s;
    const h = (bottom - top) / s;
    // where the drawing's centre sits now, relative to the box centre, without pan and shift
    const kx = ((left + right) / 2 - (b.left + b.width / 2) - p.x) / s - c.x;
    const ky = ((top + bottom) / 2 - (b.top + b.height / 2) - p.y) / s - c.y;
    const nextFit = Math.min(1.25, (b.width - 32) / w, (b.height - 40) / h);
    if (Math.abs(nextFit - f) > 0.01) setFit(nextFit);
    if (Math.abs(kx + c.x) > 1 || Math.abs(ky + c.y) > 1) setShift({ x: -kx, y: -ky });
  }, []);
  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (boxRef.current) ro.observe(boxRef.current);
    return () => ro.disconnect();
  }, [measure, hall.rows, seatsPerRow]);

  // drag to move (only when the press starts off a seat)
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  function onPointerDown(e: React.PointerEvent) {
    if ((e.target as HTMLElement).closest("button")) return;
    setHover(null);
    drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }
  function onPointerMove(e: React.PointerEvent) {
    const d = drag.current;
    if (d) setPan({ x: d.px + e.clientX - d.x, y: d.py + e.clientY - d.y });
  }
  const endDrag = () => (drag.current = null);

  // small badge above the hovered seat; the view from the seat lives in the order panel
  const [hover, setHover] = useState<Hover | null>(null);
  function showBadge(seat: string, el: HTMLElement) {
    const b = boxRef.current!.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    setHover({ seat, x: r.left + r.width / 2 - b.left, y: r.top - b.top });
  }
  useEffect(() => setHover(null), [zoom, pan.x, pan.y]);
  const focus = hover?.seat ?? selected.at(-1) ?? null;

  // "sit down": picking a seat opens the hall from that seat, on the whole screen
  const [pov, setPovState] = useState<string | null>(null);
  const [fakeFull, setFakeFull] = useState(false); // phones without the Fullscreen API (iPhone): a fixed overlay instead
  function enterFull() {
    const box = boxRef.current;
    if (!box || document.fullscreenElement) return;
    if (box.requestFullscreen && document.fullscreenEnabled) box.requestFullscreen({ navigationUI: "hide" }).catch(() => setFakeFull(true));
    else setFakeFull(true);
  }
  function exitFull() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    setFakeFull(false);
  }
  function setPov(seat: string | null) {
    if (seat && use3d) enterFull(); // called right in the click, so the browser allows it
    if (!seat) exitFull();
    setPovState(seat);
  }
  // leaving full screen (Esc, the phone's back gesture) also leaves the seat
  useEffect(() => {
    const onChange = () => {
      if (!document.fullscreenElement) setPovState(null);
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);
  useEffect(() => {
    if (!fakeFull) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPov(null);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fakeFull]);
  function pick(seat: string, el: HTMLElement) {
    const wasPicked = selected.includes(seat);
    toggle(session.id, seat);
    if (wasPicked || !use3d) showBadge(seat, el);
    else {
      setHover(null);
      setPov(seat);
    }
  }
  // a tap on a seat inside the 3D hall: free seat -> pick it and move there, own seat -> move there
  function povSeat(seat: string) {
    if (session.takenSeats.includes(seat)) return;
    if (!selected.includes(seat)) toggle(session.id, seat);
    setPov(seat);
  }

  // the ticket shown on the big screen once you sit down
  const ticketFor = (seat: string) => ({
    admit: "ADMIT ONE",
    title,
    seat: `${t.row} ${rowLetter(rowOf(seat))} • ${t.seat} ${seat.split("-")[1]}`,
    when,
    hall: hallLabel,
    price: `${priceOf(seat)} TJS`,
  });
  const onHover3d = useCallback((h: SeatHover) => setHover(h), []);
  const onFail3d = useCallback(() => setUse3d(false), []);

  function confirm() {
    startTransition(() => router.push(`/checkout?session=${session.id}&seats=${selected.join(",")}`));
  }

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="min-w-0 overflow-hidden rounded-2xl border border-white/10 bg-[#121216] p-5">
        {/* the hall */}
        <div
          ref={boxRef}
          onPointerDown={use3d ? undefined : onPointerDown}
          onPointerMove={use3d ? undefined : onPointerMove}
          onPointerUp={use3d ? undefined : endDrag}
          onPointerCancel={use3d ? undefined : endDrag}
          onPointerLeave={() => !use3d && !drag.current && setHover(null)}
          className={cn(
            "relative h-[440px] cursor-grab touch-none select-none overflow-hidden rounded-xl bg-[radial-gradient(ellipse_at_50%_0%,#1a1a21,#0b0b0e_70%)] active:cursor-grabbing sm:h-[560px] [&:fullscreen]:rounded-none",
            fakeFull && "fixed inset-0 z-[100] h-[100dvh] rounded-none sm:h-[100dvh]",
          )}
        >
          {/* legend and controls sit on top of the hall, so they never scroll away from it.
              In 3D the screen with the poster is at the top, so the legend goes to the bottom there. */}
          <div className={cn("pointer-events-none absolute right-0 top-0 z-10 flex gap-2 p-3 [&_button]:pointer-events-auto", pov && use3d && "hidden")}>
            <div className="flex rounded-lg border bg-background/90 p-0.5 backdrop-blur">
              <IconBtn label={t.zoomIn} onClick={() => zoomStep(1)}><ZoomInIcon className="size-4" /></IconBtn>
              <IconBtn label={t.zoomOut} onClick={() => zoomStep(-1)}><ZoomOutIcon className="size-4" /></IconBtn>
            </div>
            <button type="button" onClick={recenter} className="flex h-9 items-center gap-1.5 rounded-lg border bg-background/90 px-3 text-xs font-semibold backdrop-blur hover:bg-accent">
              <FocusIcon className="size-3.5" /> {t.recenter}
            </button>
          </div>
          <div
            className={cn(
              "pointer-events-none absolute inset-x-0 z-10 flex flex-wrap gap-1.5 p-3 text-[11px]",
              use3d ? "bottom-0 bg-gradient-to-t from-[#0b0b0e] via-[#0b0b0e]/70 to-transparent pt-8" : "top-0 pr-44 bg-gradient-to-b from-[#0b0b0e] via-[#0b0b0e]/80 to-transparent pb-6",
              pov && use3d && "hidden",
            )}
          >
            <Legend className={use3d ? "border-[#7a2a37] bg-[#5e1f2a]" : "border-white/15 bg-[#1C1C22]"} label={t.standard} />
            <Legend className={use3d ? "border-amber-500/60 bg-[#8a6424]" : "border-amber-500/50 bg-amber-500/15"} label="VIP" />
            <Legend className="border-[#FB7185] bg-[#E11D48] shadow-[0_0_8px_rgba(225,29,72,0.65)]" label={t.selected} />
            <Legend className="border-white/10 bg-zinc-800/70 opacity-40" label={t.taken} />
            {luxury && <Badge variant="gold" className="text-[11px]">{t.luxuryNote}</Badge>}
          </div>
          {use3d && (
            <>
              <p className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">{t.loadingHall}</p>
              <Hall3D
                rows={hall.rows}
                seatsPerRow={seatsPerRow}
                taken={session.takenSeats}
                selected={selected}
                vipRow={vipRow}
                imax={imax}
                title={title}
                view={pov}
                poster={movie.poster ? `/api/poster?src=${encodeURIComponent(movie.poster)}` : undefined}
                startZoom={typeof window !== "undefined" && window.innerWidth < 640 ? 1.3 : 1}
                control={hall3d}
                ticket={ticketFor}
                onPick={povSeat}
                onHover={onHover3d}
                onFail={onFail3d}
              />
            </>
          )}
          {!use3d && (
          <div
            className="absolute left-1/2 top-1/2"
            style={{
              transform: `translate(-50%, -50%) translate(${pan.x}px, ${pan.y}px) scale(${fit * zoom}) translate(${shift.x}px, ${shift.y}px)`,
              perspective: PERSPECTIVE,
            }}
          >
            <div ref={sceneRef} className="preserve-3d relative px-6 pb-8" style={{ transform: `rotateX(${TILT}deg)` }}>
              {/* floor */}
              <div data-bound className="absolute inset-0 rounded-3xl border border-white/[0.06] bg-[linear-gradient(180deg,#16161c,#0e0e12)] shadow-[0_30px_60px_rgba(0,0,0,0.55)]" />

              {/* the screen stands up at the far end: the tilt is turned back, so it faces the viewer */}
              <div className="preserve-3d relative mx-auto h-24 w-[86%]">
                <div data-bound className="absolute inset-x-0 bottom-0 h-28" style={{ transformOrigin: "bottom", transform: `rotateX(-${TILT}deg)` }}>
                  <div className="absolute inset-x-[-6%] -bottom-2 h-32 bg-[radial-gradient(ellipse_at_center,rgba(186,230,253,0.4),transparent_68%)]" />
                  {/* curved screen: the top bows up, the bottom bows the same way, like a wide arc */}
                  <svg viewBox="0 0 600 90" preserveAspectRatio="none" className="absolute inset-x-0 bottom-4 h-20 w-full overflow-visible">
                    <defs>
                      <linearGradient id="screen-fill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#ffffff" />
                        <stop offset="0.6" stopColor="#e0f2fe" />
                        <stop offset="1" stopColor="#bae6fd" stopOpacity="0.85" />
                      </linearGradient>
                    </defs>
                    <path d="M6 30 Q300 -8 594 30 L590 84 Q300 52 10 84 Z" fill="url(#screen-fill)" />
                  </svg>
                  <span className="absolute inset-x-0 bottom-[46px] text-center text-[11px] font-bold tracking-[0.5em] text-zinc-500">{imax ? "IMAX" : t.screen.toUpperCase()}</span>
                </div>
                {/* light from the screen falling on the first rows */}
                <div className="pointer-events-none absolute inset-x-[-6%] top-full h-56 bg-[radial-gradient(ellipse_at_top,rgba(186,230,253,0.16),transparent_70%)]" />
              </div>

              <div className="preserve-3d relative mt-10 space-y-2.5">
                {Array.from({ length: hall.rows }, (_, r) => {
                  const row = r + 1;
                  const letter = rowLetter(row);
                  const vip = vipRow(row);
                  let n = 0;
                  return (
                    <div key={r} className="preserve-3d flex items-center justify-center gap-6" style={{ transform: `translateZ(${r * ROW_LIFT}px)` }}>
                      <span className="w-4 text-center text-[11px] font-semibold text-zinc-500">{letter}</span>
                      {blocks(seatsPerRow).map((count, b) => (
                        <div key={b} className="flex gap-2">
                          {Array.from({ length: count }, () => {
                            n += 1;
                            const seat = `${row}-${n}`;
                            const num = n;
                            const taken = session.takenSeats.includes(seat);
                            const picked = selected.includes(seat);
                            return (
                              <Seat
                                key={seat}
                                label={`${t.row} ${letter} • ${t.seat} ${num}${vip ? " • VIP" : ""}`}
                                tone={taken ? "taken" : picked ? "picked" : vip ? "vip" : "free"}
                                onPick={(el) => pick(seat, el)}
                                onHover={(el) => showBadge(seat, el)}
                              />
                            );
                          })}
                        </div>
                      ))}
                      <span className="w-4 text-center text-[11px] font-semibold text-zinc-500">{letter}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          )}

          {/* small badge above the seat, never takes the pointer */}
          {hover && (
            <div
              className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-full border border-white/15 bg-zinc-900/85 px-2.5 py-1 text-[11px] font-semibold shadow-lg backdrop-blur"
              style={{ left: `clamp(84px, ${hover.x}px, calc(100% - 84px))`, top: Math.max(30, hover.y - 6) }}
            >
              {t.row} {rowLetter(rowOf(hover.seat))} • {t.seat} {hover.seat.split("-")[1]} • <span className={vipRow(rowOf(hover.seat)) ? "text-amber-400" : undefined}>{priceOf(hover.seat)} TJS</span>
            </div>
          )}

          {pov && use3d && (
            <div className="pointer-events-none absolute inset-0 z-30">
              <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
                <div className="rounded-xl border border-white/10 bg-zinc-900/80 px-3 py-2 text-xs backdrop-blur">
                  <p className="font-semibold">{t.row} {rowLetter(rowOf(pov))} • {t.seat} {pov.split("-")[1]}</p>
                  <p className={cn("mt-0.5", vipRow(rowOf(pov)) ? "text-amber-400" : "text-muted-foreground")}>{kindOf(rowOf(pov))} • {priceOf(pov)} TJS</p>
                </div>
                <button type="button" onClick={() => setPov(null)} className="pointer-events-auto flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-zinc-900/80 px-3 text-xs font-semibold backdrop-blur hover:bg-zinc-800">
                  <ArrowLeft className="size-3.5" /> {t.backToMap}
                </button>
              </div>
              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 p-3">
                {selected.includes(pov) ? (
                  <button type="button" onClick={() => { toggle(session.id, pov); setPov(null); }} className="pointer-events-auto flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-zinc-900/80 px-3 text-xs font-semibold backdrop-blur hover:bg-zinc-800">
                    <XIcon className="size-3.5" /> {t.removeSeat}
                  </button>
                ) : (
                  <Button size="sm" className="pointer-events-auto" onClick={() => toggle(session.id, pov)}>
                    <CheckIcon className="size-3.5" /> {t.pickThisSeat}
                  </Button>
                )}
                {selected.length > 0 && (
                  <Button size="lg" className="pointer-events-auto" onClick={() => { exitFull(); confirm(); }} disabled={pending}>
                    {t.confirmBooking} • {total} TJS <ArrowRight className="size-4" />
                  </Button>
                )}
                <p className="text-center text-[11px] text-white/60">{t.povHint}</p>
              </div>
            </div>
          )}

          {!pov && (
            <p className={cn("pointer-events-none absolute hidden whitespace-nowrap text-[11px] text-muted-foreground/70 sm:block", use3d ? "bottom-4 right-4 hidden lg:block" : "bottom-2.5 left-1/2 -translate-x-1/2")}>
              {use3d ? t.hallHint : t.dragHint}
            </p>
          )}
        </div>
      </div>

      {/* order */}
      <aside className="h-fit w-full min-w-0 space-y-5 rounded-2xl border bg-card p-6 lg:sticky lg:top-24">
        <div className="flex items-center justify-between gap-2">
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
              return (
                <div key={seat} className="flex items-center justify-between gap-2 rounded-lg border bg-surface px-3 py-2 text-sm">
                  <span className="min-w-0">
                    {t.row} {rowLetter(row)}, {t.seat} {num} <span className={cn("text-xs", vipRow(row) ? "text-amber-400" : "text-muted-foreground")}>• {kindOf(row)}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2 font-semibold">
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
              {luxury ? <><span>{t.status_luxury}</span><span>{session.vipPrice} TJS</span></> : <><span>{t.standard} / VIP</span><span>{session.price} / {session.vipPrice} TJS</span></>}
            </p>
          )}
        </div>

        {/* view from the hovered seat, or the last picked one */}
        {focus && (
          <div>
            <p className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
              <span>{t.viewFromSeat}</span>
              <span className="font-medium text-foreground">{t.row} {rowLetter(rowOf(focus))} • {t.seat} {focus.split("-")[1]}</span>
            </p>
            <SeatView
              x={seatsPerRow > 1 ? (Number(focus.split("-")[1]) - 1) / (seatsPerRow - 1) : 0.5}
              depth={hall.rows > 1 ? (rowOf(focus) - 1) / (hall.rows - 1) : 0}
              rowsInFront={rowOf(focus) - 1}
              imax={imax}
            />
            {use3d && <Button variant="outline" size="sm" className="mt-2 w-full" onClick={() => setPov(focus)}>
              {t.openSeatView}
            </Button>}
          </div>
        )}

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

type Tone = "free" | "vip" | "picked" | "taken";

const toneClass: Record<Tone, string> = {
  free: "bg-[#1C1C22] border-white/15 text-zinc-400 hover:border-white/50",
  vip: "bg-amber-500/15 border-amber-500/50 text-amber-400 hover:border-amber-400",
  picked: "bg-[#E11D48] border-[#FB7185] text-white shadow-[0_0_14px_rgba(225,29,72,0.65)]",
  taken: "bg-zinc-800/70 border-white/10 text-zinc-400 opacity-40 cursor-not-allowed",
};

// a seat seen from behind: backrest on top, armrests on the sides, a darker lower edge for depth
function Seat({ label, tone, onPick, onHover }: { label: string; tone: Tone; onPick: (el: HTMLElement) => void; onHover: (el: HTMLElement) => void }) {
  const taken = tone === "taken";
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={tone === "picked"}
      disabled={taken}
      onClick={(e) => onPick(e.currentTarget)}
      onPointerEnter={(e) => e.pointerType === "mouse" && onHover(e.currentTarget)}
      className={cn(
        "relative grid h-8 w-7 place-items-center rounded-t-[9px] rounded-b-[4px] border border-b-2 !border-b-black/50 transition-[border-color,box-shadow,background-color] duration-150",
        toneClass[tone],
      )}
    >
      {/* seat cushion line under the backrest */}
      <span className="pointer-events-none absolute inset-x-1 top-[58%] h-px rounded-full bg-current opacity-40" />
      {/* armrests */}
      <span className="pointer-events-none absolute -left-[2px] bottom-[3px] h-3 w-[2px] rounded-full bg-current opacity-30" />
      <span className="pointer-events-none absolute -right-[2px] bottom-[3px] h-3 w-[2px] rounded-full bg-current opacity-30" />
      {taken && <span className="pointer-events-none text-[10px] leading-none">×</span>}
    </button>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5 rounded-full border bg-background px-2.5 py-1 font-medium">
      <i className={cn("h-3 w-2.5 rounded-t-[4px] rounded-b-[2px] border", className)} /> {label}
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
