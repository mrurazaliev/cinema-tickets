"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { cancelBooking } from "../actions";
import { TicketFace, type TicketData } from "./ticket-face";
import { Button } from "@/shared/ui/button";
import { ChevronLeft, ChevronRight, DownloadIcon, WalletIcon } from "@/shared/ui/icons";
import { cn } from "@/shared/lib/utils";
import type { Dict } from "@/shared/lib/i18n/dict";

type View = "stack" | "carousel";

// My Tickets: 1) a wallet-style 3D stack, 2) click -> a 3D carousel, 3) tap the middle ticket -> it flips to the receipt
export function TicketWallet({ tickets, t }: { tickets: TicketData[]; t: Dict }) {
  const [view, setView] = useState<View>("stack");
  const [active, setActive] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const n = tickets.length;
  const current = tickets[active];

  const go = (dir: number) => {
    setFlipped(false);
    setActive((a) => Math.max(0, Math.min(n - 1, a + dir)));
  };

  useEffect(() => {
    if (view !== "carousel") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "Escape") flipped ? setFlipped(false) : setView("stack");
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  return (
    <div>
      <p className="mb-2 flex items-center justify-between text-sm text-muted-foreground">
        <span>{view === "stack" ? t.clickStackHint : t.tapFlipHint}</span>
        {view === "carousel" && (
          <button type="button" onClick={() => { setView("stack"); setFlipped(false); }} className="rounded-md px-2 py-1 text-xs font-medium hover:bg-accent hover:text-foreground">
            {t.collapseStack}
          </button>
        )}
      </p>

      <div className="relative" style={{ perspective: 1400 }}>
        <motion.div
          className="preserve-3d relative mx-auto h-[320px] sm:h-[340px]"
          onPanEnd={(_, info) => view === "carousel" && Math.abs(info.offset.x) > 60 && go(info.offset.x < 0 ? 1 : -1)}
        >
          {tickets.map((ticket, i) => {
            const offset = i - active;
            const abs = Math.abs(offset);
            const front = offset === 0;
            // stack: the active ticket in front, the next ones peek out above it
            const stackDepth = i < active ? n : i - active;
            const target =
              view === "stack"
                ? { x: "-50%", y: -Math.min(stackDepth, 3) * 28, z: -stackDepth * 40, rotateX: stackDepth ? 6 : 0, rotateY: 0, scale: 1 - Math.min(stackDepth, 3) * 0.05, opacity: stackDepth > 3 ? 0 : 1 }
                : { x: `${-50 + offset * 78}%`, y: 0, z: -abs * 160, rotateX: 0, rotateY: offset * -30, scale: front ? 1 : 0.86, opacity: abs > 2 ? 0 : 1 - abs * 0.2 };

            return (
              <motion.div
                key={ticket.id}
                className="preserve-3d absolute left-1/2 top-14 w-[min(640px,92vw)] cursor-pointer"
                style={{ zIndex: view === "stack" ? n - stackDepth : 10 - abs, pointerEvents: (view === "stack" ? stackDepth > 3 : abs > 2) ? "none" : "auto" }}
                initial={false}
                animate={target}
                transition={{ type: "spring", stiffness: 150, damping: 22, delay: view === "carousel" ? abs * 0.03 : 0 }}
                onClick={() => {
                  if (view === "stack") return setView("carousel");
                  if (!front) {
                    setFlipped(false);
                    return setActive(i);
                  }
                  setFlipped((f) => !f);
                }}
              >
                {/* the flipping card: front = ticket, back = order details */}
                <motion.div
                  className="preserve-3d relative"
                  initial={false}
                  animate={{ rotateY: front && flipped && view === "carousel" ? 180 : 0 }}
                  transition={{ type: "spring", stiffness: 120, damping: 18 }}
                >
                  <div className={cn("backface-hidden rounded-2xl transition-shadow duration-500", front ? "shadow-[0_0_0_1px_rgb(225_29_72/0.65),0_0_44px_-6px_rgb(225_29_72/0.55),0_30px_60px_-25px_black]" : "shadow-[0_25px_50px_-20px_black]")}>
                    <TicketFace ticket={ticket} t={t} dim={!front && view === "carousel"} />
                  </div>
                  <div className="backface-hidden absolute inset-0" style={{ transform: "rotateY(180deg)" }}>
                    <TicketBack ticket={ticket} t={t} />
                  </div>
                </motion.div>
              </motion.div>
            );
          })}
        </motion.div>

        {view === "carousel" && n > 1 && (
          <>
            <button type="button" aria-label="Previous" disabled={active === 0} onClick={() => go(-1)} className="absolute left-0 top-1/2 z-20 grid size-11 -translate-y-1/2 place-items-center rounded-full border bg-card/80 backdrop-blur hover:border-primary/60 disabled:opacity-30">
              <ChevronLeft className="size-5" />
            </button>
            <button type="button" aria-label="Next" disabled={active === n - 1} onClick={() => go(1)} className="absolute right-0 top-1/2 z-20 grid size-11 -translate-y-1/2 place-items-center rounded-full border bg-card/80 backdrop-blur hover:border-primary/60 disabled:opacity-30">
              <ChevronRight className="size-5" />
            </button>
          </>
        )}
      </div>

      <AnimatePresence>
        {view === "carousel" && n > 1 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-4 flex justify-center gap-1.5">
            {tickets.map((ticket, i) => (
              <button
                key={ticket.id}
                type="button"
                aria-label={`${i + 1}`}
                onClick={() => { setFlipped(false); setActive(i); }}
                className={cn("h-1.5 rounded-full transition-all", i === active ? "w-6 bg-primary" : "w-1.5 bg-white/25 hover:bg-white/50")}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* bottom action bar for the ticket in front */}
      {current && (
        <div className="mx-auto mt-8 w-fit max-w-full rounded-xl border bg-card px-4 py-3 text-center">
          <p className="text-xs text-muted-foreground">
            {current.paid ? t.bookingConfirmed : t.bookingReserved} • {current.hallLabel} • {current.format} • {t.order} #{current.code} • {t.totalPrice}: {current.total} TJS
          </p>
          <div className="mt-2.5 flex flex-wrap justify-center gap-2">
            <Button variant="outline" size="sm" disabled title={t.walletSoon} aria-describedby="wallet-note">
              <WalletIcon className="size-4" /> {t.addToWallet}
            </Button>
            <a href={`/tickets/${current.id}/receipt`} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-2 rounded-md border px-3 text-xs font-semibold hover:bg-accent">
              <DownloadIcon className="size-4" /> {t.downloadReceipt}
            </a>
          </div>
          <p id="wallet-note" className="mt-2 text-[10px] text-muted-foreground/70">{t.walletSoon}</p>
        </div>
      )}
    </div>
  );
}

// back of the ticket: the receipt, with pay / cancel when allowed
function TicketBack({ ticket, t }: { ticket: TicketData; t: Dict }) {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-white/10 bg-surface p-5 text-sm shadow-[0_0_0_1px_rgb(225_29_72/0.5),0_0_40px_-8px_rgb(225_29_72/0.5)]">
      <div className="mb-3 flex items-center justify-between">
        <p className="font-semibold">{t.orderDetails}</p>
        <span className="font-mono text-xs text-muted-foreground">#{ticket.code}</span>
      </div>
      <div className="grid flex-1 grid-cols-2 gap-x-6 gap-y-1.5 overflow-hidden text-xs sm:text-sm">
        <div className="space-y-1">
          {ticket.lines.map((l) => (
            <p key={l.label} className="flex justify-between gap-3">
              <span className="text-muted-foreground">{l.label}</span>
              <span className="font-medium">{l.price} TJS</span>
            </p>
          ))}
          <p className="flex justify-between gap-3 border-t border-dashed pt-1.5 font-semibold">
            <span>{t.totalPrice}</span>
            <span>{ticket.total} TJS</span>
          </p>
        </div>
        <div className="space-y-1 text-muted-foreground">
          <p><span className="text-foreground">{ticket.contact}</span></p>
          <p>{ticket.phone}</p>
          <p>{t.payStatus}: <span className="text-foreground">{ticket.paymentLabel}</span></p>
          <p>{t.bookedOn}: {ticket.bookedOn}</p>
        </div>
      </div>
      {(ticket.canPay || ticket.canCancel) && (
        <div className="mt-3 flex gap-2" onClick={(e) => e.stopPropagation()}>
          {ticket.canPay && (
            <Link href={`/checkout?booking=${ticket.id}`} className="btn-tactile inline-flex h-8 items-center rounded-md bg-primary px-3 text-xs font-semibold text-white">
              {t.payNow} {ticket.total} TJS
            </Link>
          )}
          {ticket.canCancel && (
            <form action={cancelBooking}>
              <input type="hidden" name="id" value={ticket.id} />
              <button className="h-8 rounded-md border px-3 text-xs font-semibold text-rose-400 hover:bg-accent">{t.cancel}</button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
