"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ClockIcon, StarIcon } from "@/shared/ui/icons";
import { cn } from "@/shared/lib/utils";
import { TiltCard } from "./tilt-card";
import type { Movie } from "@/shared/api/types";

type Item = { movie: Movie; title: string; duration: string };

// "Now showing" carousel: big posters, counter, arrows
export function NowShowing({ items, title }: { items: Item[]; title: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  function step() {
    const el = ref.current;
    const card = el?.firstElementChild as HTMLElement | null;
    return card ? card.offsetWidth + 20 : 0;
  }

  function scroll(dir: number) {
    ref.current?.scrollBy({ left: dir * step(), behavior: "smooth" });
  }

  function onScroll() {
    const el = ref.current;
    if (el && step()) setIndex(Math.min(items.length - 1, Math.round(el.scrollLeft / step())));
  }

  const arrow = "grid size-8 place-items-center rounded-full border transition";

  return (
    <section>
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-xl font-bold">{title}</h2>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-muted-foreground">
            <b className="text-foreground">{index + 1}</b> / {items.length}
          </span>
          <button onClick={() => scroll(-1)} aria-label="Previous" className={cn(arrow, "hover:border-foreground/40")}>
            <ChevronLeft className="size-4" />
          </button>
          <button onClick={() => scroll(1)} aria-label="Next" className={cn(arrow, "border-primary bg-primary text-white hover:brightness-110")}>
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>

      <div className="relative">
        <button onClick={() => scroll(-1)} aria-label="Previous" className="absolute -left-4 top-1/2 z-10 hidden size-9 -translate-y-1/2 place-items-center rounded-full bg-primary/40 backdrop-blur hover:bg-primary/70 md:grid">
          <ChevronLeft className="size-4" />
        </button>
        <div ref={ref} onScroll={onScroll} className="no-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto px-1 py-3">
          {items.map(({ movie, title, duration }, i) => (
            <TiltCard key={movie.id} className="w-[72%] shrink-0 snap-start rounded-xl sm:w-[calc((100%-3.75rem)/4.25)]">
            <Link
              href={`/movies/${movie.id}`}
              className={cn(
                "group relative block aspect-[3/4] overflow-hidden rounded-xl border transition",
                i === index ? "border-primary/80 shadow-[0_0_30px_-6px_rgb(225_29_72/0.7)]" : "hover:border-primary/50",
              )}
            >
              {movie.poster ? (
                <img src={movie.poster} alt={title} className="absolute inset-0 size-full object-cover transition duration-500 group-hover:scale-105" />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-b from-rose-800 to-zinc-950" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 space-y-1 p-3">
                <p className="truncate text-sm font-bold uppercase">{title}</p>
                <p className="truncate text-xs text-white/60">{movie.genre.replace(" • ", " / ")}</p>
                <div className="flex items-center gap-3 pt-1 text-xs">
                  <span className="flex items-center gap-1 font-semibold">
                    <StarIcon className="size-3.5 text-gold" /> {movie.rating.toFixed(1)}
                  </span>
                  <span className="flex items-center gap-1 text-white/70">
                    <ClockIcon className="size-3.5" /> {duration}
                  </span>
                  <span className="ml-auto rounded border border-white/25 px-1.5 py-0.5 text-[10px]">{movie.ageLimit}</span>
                </div>
              </div>
            </Link>
            </TiltCard>
          ))}
        </div>
        <button onClick={() => scroll(1)} aria-label="Next" className="absolute -right-4 top-1/2 z-10 hidden size-9 -translate-y-1/2 place-items-center rounded-full bg-primary/40 backdrop-blur hover:bg-primary/70 md:grid">
          <ChevronRight className="size-4" />
        </button>
      </div>
    </section>
  );
}
