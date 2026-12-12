import type { Movie } from "@/shared/api/types";
import { cn } from "@/shared/lib/utils";

const colors = [
  "from-rose-700 via-red-900 to-zinc-950",
  "from-sky-600 via-blue-900 to-zinc-950",
  "from-violet-600 via-purple-950 to-zinc-950",
  "from-emerald-600 via-teal-900 to-zinc-950",
  "from-amber-500 via-orange-900 to-zinc-950",
  "from-indigo-500 via-slate-800 to-zinc-950",
];

// Shows the poster image, or a dark gradient card with the title when there is no image
export function Poster({ movie, className }: { movie: Movie; className?: string }) {
  if (movie.poster) {
    return <img src={movie.poster} alt={movie.title} className={cn("aspect-[2/3] w-full rounded-lg object-cover", className)} />;
  }

  return (
    <div
      className={cn(
        "relative flex aspect-[2/3] w-full flex-col justify-end overflow-hidden rounded-lg bg-gradient-to-b p-3",
        colors[movie.id % colors.length],
        className,
      )}
    >
      <span className="absolute right-2 top-2 rounded bg-black/50 px-1.5 py-0.5 text-[10px] font-bold">{movie.ageLimit}</span>
      <span className="text-[10px] uppercase tracking-widest text-white/60">{movie.genre}</span>
      <span className="font-display text-lg font-bold uppercase leading-tight text-white">{movie.title}</span>
    </div>
  );
}

export function posterGradient(movie: Movie) {
  return colors[movie.id % colors.length];
}
