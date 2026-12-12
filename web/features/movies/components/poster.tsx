"use client";

import { useState } from "react";
import type { Movie } from "@/shared/api/types";
import { cn } from "@/shared/lib/utils";

const colors = [
  "from-rose-700 via-red-950 to-zinc-950",
  "from-sky-700 via-blue-950 to-zinc-950",
  "from-violet-700 via-purple-950 to-zinc-950",
  "from-emerald-700 via-teal-950 to-zinc-950",
];

// Poster photo, or a dark gradient card with the title when the movie has no poster (or it fails to load)
export function Poster({ movie, className, title }: { movie: Movie; className?: string; title?: string }) {
  const [failed, setFailed] = useState(false);
  if (movie.poster && !failed) {
    return <img src={movie.poster} alt={title ?? movie.title} loading="lazy" onError={() => setFailed(true)} className={cn("aspect-[2/3] w-full rounded-lg bg-card object-cover", className)} />;
  }

  return (
    <div className={cn("flex aspect-[2/3] w-full items-end overflow-hidden rounded-lg bg-gradient-to-b p-2", colors[movie.id % colors.length], className)}>
      <span className="line-clamp-3 text-xs font-bold uppercase leading-tight text-white">{title ?? movie.title}</span>
    </div>
  );
}
