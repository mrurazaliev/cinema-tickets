"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Poster } from "./poster";
import { ChevronLeft, ChevronRight, StarIcon } from "@/shared/ui/icons";
import { cn } from "@/shared/lib/utils";
import type { Movie } from "@/shared/api/types";

type Item = { movie: Movie; title: string; tag: string; href: string };

// Landing hero: posters standing on a curved 3D arc. The front one faces you with a crimson rim light,
// the others turn away into depth. Turns by itself every few seconds; arrows, dots and clicks move it.
export function PosterCarousel3D({ items }: { items: Item[] }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = items.length;

  useEffect(() => {
    if (paused || n < 2) return;
    const timer = setInterval(() => setActive((a) => (a + 1) % n), 4500);
    return () => clearInterval(timer);
  }, [paused, n]);

  if (n === 0) return null;
  const go = (dir: number) => setActive((a) => (a + dir + n) % n);

  return (
    <div className="relative" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="relative mx-auto h-[360px] w-full sm:h-[420px]" style={{ perspective: 1100 }}>
        <div className="preserve-3d absolute inset-0">
          {items.map((item, i) => {
            // shortest way round the circle: -2..2 around the active poster
            let offset = i - active;
            if (offset > n / 2) offset -= n;
            if (offset < -n / 2) offset += n;
            const abs = Math.abs(offset);
            const front = offset === 0;
            return (
              <motion.div
                key={item.movie.id}
                className="absolute left-1/2 top-1/2 w-[46%] max-w-[220px] cursor-pointer sm:w-[38%]"
                initial={false}
                animate={{
                  x: `${-50 + offset * 62}%`,
                  y: "-50%",
                  z: -abs * 150,
                  rotateY: offset * -32,
                  opacity: abs > 2 ? 0 : 1 - abs * 0.18,
                }}
                transition={{ type: "spring", stiffness: 120, damping: 20 }}
                style={{ zIndex: 10 - abs, pointerEvents: abs > 2 ? "none" : "auto" }}
                onClick={() => !front && setActive(i)}
              >
                <Link
                  href={item.href}
                  onClick={(e) => !front && e.preventDefault()}
                  tabIndex={front ? 0 : -1}
                  className={cn(
                    "relative block overflow-hidden rounded-xl border transition-shadow duration-500",
                    front ? "border-primary/70 shadow-[0_0_0_1px_rgb(225_29_72/0.5),0_0_50px_-6px_rgb(225_29_72/0.6),0_30px_60px_-20px_black]" : "border-white/10 shadow-2xl brightness-75",
                  )}
                >
                  <Poster movie={item.movie} title={item.title} className="aspect-[3/4] rounded-none" />
                  {/* rim light along the edges */}
                  {front && <span className="pointer-events-none absolute inset-0 rounded-xl bg-[linear-gradient(120deg,rgb(225_29_72/0.25),transparent_35%,transparent_70%,rgb(225_29_72/0.2))]" />}
                </Link>
                {front && (
                  <>
                    <span className="absolute -left-3 top-4 rounded-md border bg-card/95 px-2 py-1 text-xs font-bold shadow-lg backdrop-blur">{item.tag}</span>
                    <span className="absolute -bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-md border bg-card/95 px-2.5 py-1 text-xs font-semibold shadow-lg backdrop-blur">
                      <StarIcon className="size-3.5 text-gold" /> {item.movie.rating.toFixed(1)}
                    </span>
                  </>
                )}
              </motion.div>
            );
          })}
        </div>
        {/* floor reflection glow */}
        <div className="pointer-events-none absolute inset-x-[15%] bottom-0 h-16 rounded-[50%] bg-primary/25 blur-3xl" />
      </div>

      <button type="button" onClick={() => go(-1)} aria-label="Previous" className="absolute left-0 top-1/2 z-20 grid size-11 -translate-y-1/2 place-items-center rounded-full border bg-card/80 backdrop-blur hover:border-primary/60">
        <ChevronLeft className="size-5" />
      </button>
      <button type="button" onClick={() => go(1)} aria-label="Next" className="absolute right-0 top-1/2 z-20 grid size-11 -translate-y-1/2 place-items-center rounded-full border bg-card/80 backdrop-blur hover:border-primary/60">
        <ChevronRight className="size-5" />
      </button>

      <div className="mt-6 flex justify-center gap-1.5">
        {items.map((item, i) => (
          <button
            key={item.movie.id}
            type="button"
            aria-label={item.title}
            onClick={() => setActive(i)}
            className={cn("h-1.5 rounded-full transition-all", i === active ? "w-6 bg-primary" : "w-1.5 bg-white/25 hover:bg-white/50")}
          />
        ))}
      </div>
    </div>
  );
}
