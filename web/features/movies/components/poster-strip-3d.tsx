"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { Poster } from "./poster";
import { StarIcon, TicketIcon } from "@/shared/ui/icons";
import { cn } from "@/shared/lib/utils";
import type { Movie } from "@/shared/api/types";

export type StripItem = { movie: Movie; title: string; genre: string; bookHref: string };

const spring = { type: "spring", stiffness: 260, damping: 24 } as const;

// Look of a poster by its distance (z pushes it back in depth: in 3D, zIndex alone doesn't decide what's in front)
// from the active one (|offset| 3+ looks like 2).
function pose(offset: number) {
  const abs = Math.min(Math.abs(offset), 2);
  if (abs === 0) return { scale: 1.1, rotateY: 0, opacity: 1, zIndex: 30, z: 0 };
  if (abs === 1) return { scale: 0.88, rotateY: offset < 0 ? 18 : -18, opacity: 0.8, zIndex: 20, z: -90 };
  return { scale: 0.76, rotateY: offset < 0 ? 28 : -28, opacity: 0.55, zIndex: 10, z: -180 };
}

// Home hero: 5 posters in a 3D row. The one under the mouse comes forward (activeIndex = hovered ?? center),
// the others turn away. The active one leans a little toward the cursor and shows title, genre, rating
// and "Buy ticket". A click on a poster opens the movie, "Buy ticket" goes straight to the seat choice.
export function PosterStrip3D({ items, buyLabel }: { items: StripItem[]; buyLabel: string }) {
  const shown = items.slice(0, 5);
  const center = Math.floor((shown.length - 1) / 2);
  const [hovered, setHovered] = useState<number | null>(null);
  const active = hovered ?? center;

  if (!shown.length) return null;

  return (
    <div className="relative" style={{ perspective: 1200 }} onMouseLeave={() => setHovered(null)}>
      <div className="preserve-3d relative mx-auto flex h-[400px] items-center justify-center sm:h-[460px]">
        {shown.map((item, i) => {
          const p = pose(i - active);
          return (
            <motion.div
              key={item.movie.id}
              // the slot stays put (so the mouse never loses the card), only the look changes
              className="absolute top-[54%] w-[34%] max-w-[210px] sm:w-[24%]"
              style={{ left: `${50 + (i - center) * 19}%`, x: "-50%", y: "-50%", zIndex: p.zIndex }}
              initial={false}
              animate={{ scale: p.scale, rotateY: p.rotateY, opacity: p.opacity, z: p.z }}
              transition={spring}
              onMouseEnter={() => setHovered(i)}
            >
              <Card item={item} active={i === active} buyLabel={buyLabel} />
            </motion.div>
          );
        })}
      </div>
      {/* soft crimson light on the floor */}
      <div className="pointer-events-none absolute inset-x-[20%] bottom-6 h-16 rounded-[50%] bg-primary/20 blur-3xl" />
    </div>
  );
}

function Card({ item, active, buyLabel }: { item: StripItem; active: boolean; buyLabel: string }) {
  const ref = useRef<HTMLDivElement>(null);
  // ±4° lean toward the cursor, only on the active card
  const tiltX = useSpring(useMotionValue(0), { stiffness: 220, damping: 20 });
  const tiltY = useSpring(useMotionValue(0), { stiffness: 220, damping: 20 });

  function onMove(e: React.PointerEvent) {
    const el = ref.current;
    if (!el || !active || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    tiltY.set(((e.clientX - r.left) / r.width - 0.5) * 8);
    tiltX.set(-((e.clientY - r.top) / r.height - 0.5) * 8);
  }
  function reset() {
    tiltX.set(0);
    tiltY.set(0);
  }

  return (
    <motion.div ref={ref} onPointerMove={onMove} onPointerLeave={reset} style={{ rotateX: tiltX, rotateY: tiltY }} className="preserve-3d">
      <div
        className={cn(
          "relative overflow-hidden rounded-xl border transition-[border-color,box-shadow] duration-300",
          active ? "border-rose-500/70 shadow-[0_0_35px_rgba(225,29,72,0.45)]" : "border-white/10 shadow-2xl",
        )}
      >
        <Link href={`/movies/${item.movie.id}`} tabIndex={active ? 0 : -1} aria-label={item.title} className="block">
          <Poster movie={item.movie} title={item.title} className="aspect-[2/3] rounded-none" />
        </Link>
        {/* title, genre, rating and Buy ticket fade in on the active card */}
        <div
          className={cn(
            "absolute inset-x-0 bottom-0 space-y-1.5 bg-gradient-to-t from-black via-black/85 to-transparent p-3 pt-10 transition-all duration-300",
            active ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0",
          )}
        >
          <p className="truncate text-xs font-bold uppercase leading-tight sm:text-sm">{item.title}</p>
          <p className="flex items-center gap-2 text-[11px] text-white/70">
            <span className="flex items-center gap-1 font-semibold text-white">
              <StarIcon className="size-3 text-gold" /> {item.movie.rating.toFixed(1)}
            </span>
            <span className="truncate">{item.genre}</span>
          </p>
          <Link
            href={item.bookHref}
            tabIndex={active ? 0 : -1}
            className="mt-1 flex h-8 items-center justify-center gap-1 whitespace-nowrap rounded-lg bg-primary px-2 text-[11px] font-semibold sm:gap-1.5 sm:text-xs text-white transition hover:brightness-110"
          >
            <TicketIcon className="size-3.5" /> {buyLabel}
          </Link>
        </div>
      </div>
      {/* mirror reflection on the floor */}
      <div
        aria-hidden
        className="pointer-events-none mt-1.5 h-20 -scale-y-100 overflow-hidden rounded-xl opacity-15 [mask-image:linear-gradient(to_top,black,transparent_75%)]"
      >
        <Poster movie={item.movie} title={item.title} className="aspect-[2/3] rounded-none" />
      </div>
    </motion.div>
  );
}
